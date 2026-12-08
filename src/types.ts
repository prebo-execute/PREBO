export interface User {
  id: string;
  email: string;
  display_name: string;
  role: 'admin' | 'user';
  phone?: string | null;
  phone_verified?: boolean;
  created_at: string;
}

export interface Opportunity {
  type: 'funding' | 'launch' | 'market_gap' | 'hiring' | 'acquisition' | 'regulation_shift';
  idea: string;
  confidence: number;
}

export interface StoryCluster {
  id: string;
  title: string;
  dek: string;
  summary: string;
  why_it_matters: string;
  category: 'world' | 'markets' | 'business' | 'ai' | 'startups' | 'other';
  importance: number;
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
  created_at: string;
  is_saved?: boolean;
  engagement?: {
    likesCount: number;
    averageRating: number;
    ratingsCount: number;
    commentsCount: number;
    solutionsCount: number;
    userLiked: boolean;
    userRating: number | null;
  };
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

export interface AlertRule {
  id: string;
  user_id: string;
  min_importance: number;
  categories: string[];
  keywords: string[];
  quiet_hours_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
  timezone: string;
  email_enabled: boolean;
  whatsapp_enabled: boolean;
  max_alerts_per_hour: number;
  digest_mode: 'instant' | 'hourly' | 'daily';
  updated_at: string;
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

export interface SourceHealth {
  id: string;
  name: string;
  enabled: boolean;
  last_success: string | null;
  consecutive_failures: number;
  healthy: boolean;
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

export interface ExecutiveBriefingPillar {
  title: string;
  category: 'world' | 'markets' | 'business' | 'ai' | 'startups' | 'other';
  headline: string;
  strategicImplication: string;
  urgency: 'critical' | 'high' | 'moderate';
}

export interface ExecutiveBriefing {
  id: string;
  date: string;
  headlineSummary: string;
  executiveSummary: string;
  strategicPillars: ExecutiveBriefingPillar[];
  marketOutlook: {
    sentiment: 'bullish' | 'bearish' | 'neutral' | 'divergent';
    summary: string;
    keyRisk: string;
  };
  actionableInsights: string[];
  totalStoriesAnalyzed: number;
  generatedWith: 'gemini-4-hydrogen' | 'gemini-3.8-flash' | 'heuristic-engine';
  generatedAt: string;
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

export interface WhatsAppStatus {
  twilio_configured: boolean;
  meta_configured: boolean;
  gemini_configured: boolean;
  twilio_webhook_url: string;
  meta_webhook_url: string;
  total_sessions: number;
  total_problems_indexed: number;
}

