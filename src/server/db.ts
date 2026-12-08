import fs from 'node:fs';
import path from 'node:path';
import { v4 as uuidv4 } from 'uuid';
import { MongoClient, Db } from 'mongodb';
import { synthesizeCleanSummary } from './summaryCleaner.js';

export interface User {
  id: string;
  email: string;
  password_hash: string;
  display_name: string;
  role: 'admin' | 'user';
  phone?: string;
  phone_verified?: boolean;
  refresh_token_hash?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Source {
  id: string;
  name: string;
  url: string;
  type: 'rss' | 'atom' | 'api' | 'scrape';
  category_hint: string;
  trust_weight: number; // 0.5 to 1.5
  enabled: boolean;
  poll_interval: number; // minutes
  last_success?: string | null;
  consecutive_failures: number;
  created_at: string;
}

export interface Article {
  id: string;
  source_id: string;
  title: string;
  url: string;
  canonical_url: string;
  published_at: string;
  raw_summary: string;
  image_url: string | null;
  language: string;
  content_hash: string;
  created_at: string;
}

export interface Opportunity {
  type: 'funding' | 'launch' | 'market_gap' | 'hiring' | 'acquisition' | 'regulation_shift';
  idea: string;
  confidence: number; // 0.0 - 1.0
}

export interface StoryCluster {
  id: string;
  title: string;
  dek: string;
  summary: string;
  why_it_matters: string;
  category: 'world' | 'markets' | 'business' | 'ai' | 'startups' | 'other';
  importance: number; // 1-10
  urgency: 'breaking' | 'today' | 'evergreen';
  sentiment: 'positive' | 'neutral' | 'negative';
  tags: string[];
  opportunity: Opportunity | null;
  image_url: string | null;
  reference_url: string;
  source_ids: string[];
  sources: Array<{ name: string; url: string; published_at?: string }>;
  related_links: Array<{ title: string; url: string; source: string }>;
  published_at: string;
  content_hash: string;
  created_at: string;
  updated_at: string;
}

export interface AlertRule {
  id: string;
  user_id: string;
  min_importance: number; // default 8
  categories: string[];
  keywords: string[];
  quiet_hours_enabled: boolean;
  quiet_hours_start: string; // e.g. "22:00"
  quiet_hours_end: string; // e.g. "07:00"
  timezone: string; // e.g. "America/New_York" or "UTC"
  email_enabled: boolean;
  whatsapp_enabled: boolean;
  max_alerts_per_hour: number; // default 5
  digest_mode: 'instant' | 'hourly' | 'daily';
  updated_at: string;
}

export interface AlertQueueItem {
  id: string;
  user_id: string;
  story_id: string;
  channel: 'email' | 'whatsapp';
  status: 'pending' | 'sent' | 'failed' | 'skipped';
  retries: number;
  error?: string | null;
  provider_message_id?: string | null;
  scheduled_for: string;
  created_at: string;
  sent_at?: string | null;
}

export interface AlertLogItem {
  id: string;
  user_id: string;
  story_id: string;
  channel: 'email' | 'whatsapp';
  status: 'sent' | 'failed' | 'skipped';
  error?: string | null;
  headline: string;
  importance: number;
  sent_at: string;
}

export interface StoryLike {
  id: string;
  user_id: string;
  story_id: string;
  created_at: string;
}

export interface StoryRating {
  id: string;
  user_id: string;
  story_id: string;
  rating: number; // 1-5
  updated_at: string;
}

export interface StoryComment {
  id: string;
  story_id: string;
  user_id: string;
  display_name: string;
  body: string;
  created_at: string;
}

export interface StorySolution {
  id: string;
  story_id: string;
  user_id: string;
  display_name: string;
  title: string;
  preview: string;
  body: string;
  created_at: string;
}

export interface IngestionRun {
  id: string;
  started_at: string;
  finished_at: string;
  duration_ms: number;
  fetched_count: number;
  new_count: number;
  deduped_count: number;
  enriched_count: number;
  failed_count: number;
  errors: string[];
}

export interface LLMUsage {
  id: string;
  date: string; // YYYY-MM-DD
  calls_count: number;
  total_tokens: number;
  total_cost_usd: number;
}

export interface WatchlistItem {
  id: string;
  user_id: string;
  keyword: string;
  category?: string;
  created_at: string;
}

export interface SavedItem {
  id: string;
  user_id: string;
  story_id: string;
  created_at: string;
}

export interface ContactInquiry {
  id: string;
  email: string;
  message: string;
  recipient: string;
  created_at: string;
  status: 'received' | 'forwarded' | 'logged';
}

export interface WhatsAppUserProfile {
  problems: string;
  sectors: string;
  skills: string;
  passions: string;
  summary?: string;
  extractedTags: string[];
}

export interface WhatsAppMatchedProblem {
  storyId: string;
  title: string;
  briefDescription: string;
  domainTags: string[];
  problemLink: string;
  category: string;
  importance: number;
  relevanceScore: number;
  matchReason: string;
  sources: string[];
}

export interface WhatsAppMessage {
  id: string;
  role: 'user' | 'assistant';
  body: string;
  timestamp: string;
  matchedProblems?: WhatsAppMatchedProblem[];
}

export type WhatsAppStep =
  | 'welcome'
  | 'ask_problems'
  | 'ask_sectors'
  | 'ask_skills'
  | 'ask_passions'
  | 'completed';

export interface WhatsAppSession {
  id: string;
  phone: string;
  displayName: string;
  channel: 'simulator' | 'twilio' | 'meta';
  step: WhatsAppStep;
  profile: WhatsAppUserProfile;
  messages: WhatsAppMessage[];
  matchedProblems: WhatsAppMatchedProblem[];
  poweredByAI?: boolean;
  created_at: string;
  updated_at: string;
}

export interface StoryFeedback {
  id: string;
  story_id: string;
  user_id: string;
  signal: 'not_important' | 'helpful';
  reason?: string;
  created_at: string;
}

class PreboDatabase {
  private mongoClient: MongoClient | null = null;
  private mongoDb: Db | null = null;
  private useMongo: boolean = false;
  private filePath: string;

  // In-memory tables (also persisted to disk file for restarts)
  public users: Map<string, User> = new Map();
  public sources: Map<string, Source> = new Map();
  public articles: Map<string, Article> = new Map();
  public stories: Map<string, StoryCluster> = new Map();
  public alert_rules: Map<string, AlertRule> = new Map();
  public alert_queue: Map<string, AlertQueueItem> = new Map();
  public alert_log: Map<string, AlertLogItem> = new Map();
  public watchlist_items: Map<string, WatchlistItem> = new Map();
  public saved_items: Map<string, SavedItem> = new Map();
  public ingestion_runs: Map<string, IngestionRun> = new Map();
  public llm_usage: Map<string, LLMUsage> = new Map();
  public story_likes: Map<string, StoryLike> = new Map();
  public story_ratings: Map<string, StoryRating> = new Map();
  public story_comments: Map<string, StoryComment> = new Map();
  public story_solutions: Map<string, StorySolution> = new Map();
  public contact_inquiries: Map<string, ContactInquiry> = new Map();
  public whatsapp_sessions: Map<string, WhatsAppSession> = new Map();
  public story_feedback: Map<string, StoryFeedback> = new Map();

  constructor() {
    this.filePath = path.resolve(process.cwd(), '.prebo_data_store.json');
    this.loadFromDisk();
  }

  public async init() {
    const mongoUrl = process.env.MONGO_URL;
    const dbName = process.env.DB_NAME || 'prebo';

    if (mongoUrl && mongoUrl.startsWith('mongodb')) {
      try {
        console.log(`[DB] Attempting connection to MongoDB at ${mongoUrl.split('@').pop()}...`);
        this.mongoClient = new MongoClient(mongoUrl, { serverSelectionTimeoutMS: 2500 });
        await this.mongoClient.connect();
        this.mongoDb = this.mongoClient.db(dbName);
        this.useMongo = true;
        console.log('[DB] Connected successfully to MongoDB!');
        await this.ensureMongoIndexes();
      } catch (err: any) {
        console.warn(`[DB] MongoDB connection failed (${err.message}). Seamlessly operating with local indexed persistent document store.`);
        this.useMongo = false;
      }
    } else {
      console.log('[DB] No external MONGO_URL configured. Using local embedded persistent document store.');
    }
  }

  private async ensureMongoIndexes() {
    if (!this.mongoDb) return;
    try {
      await this.mongoDb.collection('articles').createIndex({ canonical_url: 1 }, { unique: true });
      await this.mongoDb.collection('articles').createIndex({ content_hash: 1 });
      await this.mongoDb.collection('stories').createIndex({ published_at: -1 });
      await this.mongoDb.collection('stories').createIndex({ category: 1, importance: -1 });
      await this.mongoDb.collection('alert_queue').createIndex({ user_id: 1, story_id: 1, channel: 1 }, { unique: true });
      await this.mongoDb.collection('sources').createIndex({ enabled: 1 });
      await this.mongoDb.collection('story_likes').createIndex({ user_id: 1, story_id: 1 }, { unique: true });
      await this.mongoDb.collection('story_ratings').createIndex({ user_id: 1, story_id: 1 }, { unique: true });
      await this.mongoDb.collection('story_comments').createIndex({ story_id: 1, created_at: -1 });
      await this.mongoDb.collection('story_solutions').createIndex({ story_id: 1, created_at: -1 });
      console.log('[DB] MongoDB indexes ensured.');
    } catch (e: any) {
      console.warn('[DB] Error ensuring MongoDB indexes:', e.message);
    }
  }

  private loadFromDisk() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        for (const [key, list] of Object.entries(parsed)) {
          if (Array.isArray(list) && (this as any)[key] instanceof Map) {
            const map = (this as any)[key] as Map<string, any>;
            map.clear();
            for (const item of list) {
              if (item.id) map.set(item.id, item);
            }
          }
        }
        // Sanitize any legacy stories that had raw URLs or feed metadata in place of summaries
        let cleanedLegacyCount = 0;
        for (const [id, story] of this.stories.entries()) {
          if (story.summary && (story.summary.includes('http') || story.summary.includes('Article URL') || story.summary.includes('Comments URL') || story.summary.includes('Points:'))) {
            story.summary = synthesizeCleanSummary(story.title, story.summary, story.category);
            story.dek = story.summary.split('.')[0] + '.';
            this.stories.set(id, story);
            cleanedLegacyCount++;
          }
        }
        if (cleanedLegacyCount > 0) {
          console.log(`[DB] Cleaned ${cleanedLegacyCount} legacy stories with raw URL summaries.`);
          this.saveToDisk();
        }

        console.log(`[DB] Loaded persistent store with ${this.stories.size} stories, ${this.sources.size} sources.`);
      }
    } catch (err: any) {
      console.error('[DB] Failed to load local store:', err.message);
    }
  }

  public saveToDisk() {
    try {
      const serialized: Record<string, any[]> = {};
      const keys = [
        'users', 'sources', 'articles', 'stories', 'alert_rules', 'alert_queue',
        'alert_log', 'watchlist_items', 'saved_items', 'ingestion_runs',
        'llm_usage', 'story_likes', 'story_ratings', 'story_comments', 'story_solutions',
        'contact_inquiries', 'whatsapp_sessions', 'story_feedback'
      ];
      for (const k of keys) {
        serialized[k] = Array.from(((this as any)[k] as Map<string, any>).values());
      }
      fs.writeFileSync(this.filePath, JSON.stringify(serialized, null, 2), 'utf-8');
    } catch (err: any) {
      console.error('[DB] Failed to persist data to disk:', err.message);
    }
  }

  // Helper query methods with projections and indexing semantics
  public getStories(options: {
    category?: string;
    min_importance?: number;
    q?: string;
    cursor?: string; // ISO string published_at cursor
    limit?: number;
  }): { items: StoryCluster[]; nextCursor: string | null } {
    let items = Array.from(this.stories.values());

    if (options.category && options.category.toLowerCase() !== 'all') {
      const cat = options.category.toLowerCase();
      items = items.filter(s => s.category.toLowerCase() === cat);
    }

    if (options.min_importance && options.min_importance > 1) {
      items = items.filter(s => s.importance >= options.min_importance!);
    }

    if (options.q && options.q.trim()) {
      const term = options.q.toLowerCase().trim();
      items = items.filter(s =>
        s.title.toLowerCase().includes(term) ||
        s.summary.toLowerCase().includes(term) ||
        s.why_it_matters.toLowerCase().includes(term) ||
        s.tags.some(t => t.toLowerCase().includes(term))
      );
    }

    // Sort descending by published_at
    items.sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime());

    // Cursor pagination (based on published_at)
    if (options.cursor) {
      const cursorTime = new Date(options.cursor).getTime();
      items = items.filter(s => new Date(s.published_at).getTime() < cursorTime);
    }

    const limit = Math.min(options.limit || 20, 50);
    const pageItems = items.slice(0, limit);
    const nextCursor = pageItems.length === limit ? pageItems[pageItems.length - 1].published_at : null;

    return { items: pageItems, nextCursor };
  }

  public getStoryEngagement(storyId: string, currentUserId?: string) {
    const likes = Array.from(this.story_likes.values()).filter(l => l.story_id === storyId);
    const ratings = Array.from(this.story_ratings.values()).filter(r => r.story_id === storyId);
    const commentsCount = Array.from(this.story_comments.values()).filter(c => c.story_id === storyId).length;
    const solutionsCount = Array.from(this.story_solutions.values()).filter(s => s.story_id === storyId).length;

    const avgRating = ratings.length > 0
      ? Number((ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length).toFixed(1))
      : 0;

    let userLiked = false;
    let userRating: number | null = null;

    if (currentUserId) {
      userLiked = likes.some(l => l.user_id === currentUserId);
      const r = ratings.find(item => item.user_id === currentUserId);
      if (r) userRating = r.rating;
    }

    return {
      likesCount: likes.length,
      averageRating: avgRating,
      ratingsCount: ratings.length,
      commentsCount,
      solutionsCount,
      userLiked,
      userRating
    };
  }

  // Idempotent like
  public toggleStoryLike(userId: string, storyId: string, like: boolean): { liked: boolean; count: number } {
    const existing = Array.from(this.story_likes.values()).find(
      l => l.user_id === userId && l.story_id === storyId
    );

    if (like && !existing) {
      const id = uuidv4();
      this.story_likes.set(id, {
        id,
        user_id: userId,
        story_id: storyId,
        created_at: new Date().toISOString()
      });
    } else if (!like && existing) {
      this.story_likes.delete(existing.id);
    }

    this.saveToDisk();
    const count = Array.from(this.story_likes.values()).filter(l => l.story_id === storyId).length;
    return { liked: like, count };
  }

  // Idempotent rating
  public setStoryRating(userId: string, storyId: string, rating: number): { rating: number; averageRating: number; count: number } {
    const clampedRating = Math.max(1, Math.min(5, Math.round(rating)));
    const existing = Array.from(this.story_ratings.values()).find(
      r => r.user_id === userId && r.story_id === storyId
    );

    if (existing) {
      existing.rating = clampedRating;
      existing.updated_at = new Date().toISOString();
      this.story_ratings.set(existing.id, existing);
    } else {
      const id = uuidv4();
      this.story_ratings.set(id, {
        id,
        user_id: userId,
        story_id: storyId,
        rating: clampedRating,
        updated_at: new Date().toISOString()
      });
    }

    this.saveToDisk();
    const ratings = Array.from(this.story_ratings.values()).filter(r => r.story_id === storyId);
    const avg = Number((ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length).toFixed(1));

    return { rating: clampedRating, averageRating: avg, count: ratings.length };
  }
}

export const db = new PreboDatabase();
