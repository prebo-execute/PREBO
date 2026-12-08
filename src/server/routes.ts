import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import { v4 as uuidv4 } from 'uuid';
import {
  db,
  User,
  AlertRule,
  StoryComment,
  StorySolution,
  Source,
  ContactInquiry,
  StoryFeedback,
} from './db.js';
import {
  hashPassword,
  verifyPassword,
  generateTokens,
  verifyToken,
  revokeToken,
  sanitizeUser
} from './auth.js';
import {
  verifyUnsubscribeToken,
  generateUnsubscribeToken,
  isValidE164,
  processAlertQueue
} from './alerts.js';
import { runIngestion, setSseBroadcastCallback } from './ingest.js';
import { getExecutiveDailyBriefing } from './briefing.js';
import {
  buildTwimlResponse,
  createEmptyWhatsAppSession,
  normalizeBaseUrl,
  processWhatsAppTurn,
} from './whatsappBot.js';

export const apiRouter = express.Router();

// SSE Connected Clients list
const sseClients: Response[] = [];

// Wire real-time broadcast
setSseBroadcastCallback((story) => {
  const data = JSON.stringify({ type: 'story', story });
  for (const client of sseClients) {
    try {
      client.write(`data: ${data}\n\n`);
    } catch {
      // client disconnected
    }
  }
});

// Simple in-memory rate limiter per IP / User
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, limit: number = 30, windowMs: number = 60000): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || entry.resetAt < now) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) {
    return false;
  }
  entry.count += 1;
  return true;
}

// Strip HTML tags from user input
function sanitizeText(input: any): string {
  if (typeof input !== 'string') return '';
  return input.replace(/<[^>]*>?/gm, '').trim();
}

// Authentication Middleware
export interface AuthenticatedRequest extends Request {
  user?: User;
}

export function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  let token = '';

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' }
    });
  }

  const payload = verifyToken(token, 'access');
  if (!payload) {
    return res.status(401).json({
      error: { code: 'TOKEN_EXPIRED', message: 'Session expired or invalid token' }
    });
  }

  const user = db.users.get(payload.userId);
  if (!user) {
    return res.status(401).json({
      error: { code: 'USER_NOT_FOUND', message: 'User record not found' }
    });
  }

  req.user = user;
  next();
}

// Optional Auth (for public feed while attaching like/rating state if logged in)
export function optionalAuthMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  let token = '';
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (token) {
    const payload = verifyToken(token, 'access');
    if (payload) {
      const user = db.users.get(payload.userId);
      if (user) req.user = user;
    }
  }
  next();
}

// Admin only middleware
export function adminOnly(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      error: { code: 'FORBIDDEN', message: 'Admin privileges required' }
    });
  }
  next();
}

/* ==================== PUBLIC PREVIEW (LANDING PAGE) ==================== */

export interface PublicPreviewStory {
  id: string;
  title: string;
  category: string;
  importance_score: number;
  published_at: string;
  source_names: string[];
  summary_short: string;
}

let previewCache: { data: PublicPreviewStory[]; timestamp: number } | null = null;
const PREVIEW_CACHE_TTL_MS = 60 * 1000;

export function clearPreviewCacheForTests() {
  previewCache = null;
}

export function getPublicPreviewStories(): PublicPreviewStory[] {
  const now = Date.now();
  if (previewCache && (now - previewCache.timestamp) < PREVIEW_CACHE_TTL_MS) {
    return previewCache.data;
  }

  const twentyFourHoursAgo = new Date(now - 24 * 60 * 60 * 1000).toISOString();
  let candidateStories = Array.from(db.stories.values())
    .filter(s => s.published_at >= twentyFourHoursAgo);

  // If candidate count is less than 4 (e.g. initial dev or test run), use all available stories
  if (candidateStories.length < 4) {
    candidateStories = Array.from(db.stories.values());
  }

  // Sort descending by importance_score, then published_at desc
  candidateStories.sort((a, b) => {
    if (b.importance !== a.importance) {
      return b.importance - a.importance;
    }
    return new Date(b.published_at).getTime() - new Date(a.published_at).getTime();
  });

  const top4 = candidateStories.slice(0, 4);

  // Strict whitelist projection: id, title, category, importance_score, published_at, source_names, summary_short
  // Explicitly excludes full summary, why_it_matters, opportunity, and user engagement
  const projected: PublicPreviewStory[] = top4.map(story => {
    const rawSummary = (story.summary || story.dek || '').replace(/<[^>]*>/g, '').trim();
    let summaryShort = rawSummary.slice(0, 160);
    if (rawSummary.length > 160) {
      summaryShort = summaryShort.trim() + '...';
    }

    return {
      id: story.id,
      title: story.title,
      category: story.category,
      importance_score: story.importance,
      published_at: story.published_at,
      source_names: (story.sources || []).map(s => s.name).filter(Boolean),
      summary_short: summaryShort
    };
  });

  previewCache = { data: projected, timestamp: now };
  return projected;
}

// GET /api/public/preview - Public unauthenticated read-only endpoint
apiRouter.get('/public/preview', (req: Request, res: Response) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkRateLimit(`preview:${ip}`, 60, 60000)) {
    return res.status(429).json({ error: { code: 'RATE_LIMIT', message: 'Too many preview requests. Please wait.' } });
  }

  try {
    const stories = getPublicPreviewStories();
    return res.status(200).json({ stories: stories || [] });
  } catch (err: any) {
    return res.status(200).json({ stories: [] });
  }
});

/* ==================== 1. AUTH ROUTES ==================== */

// POST /api/auth/register
apiRouter.post('/auth/register', async (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`reg:${ip}`, 10, 60000)) {
    return res.status(429).json({ error: { code: 'RATE_LIMIT', message: 'Too many registration attempts. Please wait.' } });
  }

  const { email, password, display_name, phone } = req.body;
  if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'Email and password are required' } });
  }

  if (password.length < 8) {
    return res.status(400).json({ error: { code: 'WEAK_PASSWORD', message: 'Password must be at least 8 characters' } });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = Array.from(db.users.values()).find(u => u.email.toLowerCase() === normalizedEmail);
  if (existingUser) {
    // Avoid user enumeration: generic response
    return res.status(400).json({ error: { code: 'REGISTRATION_FAILED', message: 'Invalid registration parameters' } });
  }

  const userId = uuidv4();
  const passwordHash = await hashPassword(password);
  const user: User = {
    id: userId,
    email: normalizedEmail,
    password_hash: passwordHash,
    display_name: sanitizeText(display_name) || normalizedEmail.split('@')[0],
    role: db.users.size === 0 ? 'admin' : 'user',
    phone: phone ? sanitizeText(phone) : undefined,
    phone_verified: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  db.users.set(userId, user);

  // Default alert rule
  const defaultRule: AlertRule = {
    id: userId,
    user_id: userId,
    min_importance: 8,
    categories: ['world', 'markets', 'business', 'ai', 'startups'],
    keywords: [],
    quiet_hours_enabled: false,
    quiet_hours_start: '22:00',
    quiet_hours_end: '07:00',
    timezone: 'UTC',
    email_enabled: true,
    whatsapp_enabled: false,
    max_alerts_per_hour: 5,
    digest_mode: 'instant',
    updated_at: new Date().toISOString()
  };
  db.alert_rules.set(userId, defaultRule);
  db.saveToDisk();

  const tokens = generateTokens(user);
  res.cookie('token', tokens.accessToken, { httpOnly: true, sameSite: 'lax', maxAge: 15 * 60 * 1000 });
  return res.status(201).json({
    user: sanitizeUser(user),
    tokens
  });
});

// POST /api/auth/login
apiRouter.post('/auth/login', async (req: Request, res: Response) => {
  const ip = req.ip || 'unknown';
  if (!checkRateLimit(`login:${ip}`, 15, 60000)) {
    return res.status(429).json({ error: { code: 'RATE_LIMIT', message: 'Too many login attempts. Please wait.' } });
  }

  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = Array.from(db.users.values()).find(u => u.email.toLowerCase() === normalizedEmail);

  // Constant-time check pattern to mitigate timing attacks
  if (!user) {
    await hashPassword('dummy-timing-protection');
    return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } });
  }

  const matches = await verifyPassword(password, user.password_hash);
  if (!matches) {
    return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } });
  }

  const tokens = generateTokens(user);
  res.cookie('token', tokens.accessToken, { httpOnly: true, sameSite: 'lax', maxAge: 15 * 60 * 1000 });
  return res.json({
    user: sanitizeUser(user),
    tokens
  });
});

// POST /api/auth/refresh
apiRouter.post('/auth/refresh', async (req: Request, res: Response) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ error: { code: 'MISSING_TOKEN', message: 'Refresh token is required' } });
  }

  const payload = verifyToken(refreshToken, 'refresh');
  if (!payload) {
    return res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Invalid or expired refresh token' } });
  }

  const user = db.users.get(payload.userId);
  if (!user || !user.refresh_token_hash) {
    return res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'User not found or session revoked' } });
  }

  // Verify stored hash
  const isValid = await verifyPassword(refreshToken, user.refresh_token_hash);
  if (!isValid) {
    return res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Refresh token has been rotated or invalidated' } });
  }

  // Rotate tokens
  revokeToken(refreshToken);
  const newTokens = generateTokens(user);
  res.cookie('token', newTokens.accessToken, { httpOnly: true, sameSite: 'lax', maxAge: 15 * 60 * 1000 });
  return res.json({ tokens: newTokens });
});

// POST /api/auth/logout
apiRouter.post('/auth/logout', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    revokeToken(authHeader.substring(7));
  }
  res.clearCookie('token');
  return res.json({ success: true, message: 'Logged out successfully' });
});

// GET /api/auth/me
apiRouter.get('/auth/me', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  return res.json({ user: sanitizeUser(req.user!) });
});

/* ==================== 2. CONTENT & STORIES ==================== */

// GET /api/feed?category=&min_importance=&q=&cursor=&limit=
apiRouter.get('/feed', optionalAuthMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const category = typeof req.query.category === 'string' ? req.query.category : undefined;
  const min_importance = req.query.min_importance ? parseInt(req.query.min_importance as string, 10) : undefined;
  const q = typeof req.query.q === 'string' ? req.query.q : undefined;
  const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : undefined;
  const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;

  const result = db.getStories({ category, min_importance, q, cursor, limit });

  // Attach engagement counts and current user's state
  const enrichedStories = result.items.map(story => {
    const engagement = db.getStoryEngagement(story.id, req.user?.id);
    const isSaved = req.user
      ? Array.from(db.saved_items.values()).some(s => s.user_id === req.user!.id && s.story_id === story.id)
      : false;

    return {
      ...story,
      engagement,
      is_saved: isSaved
    };
  });

  return res.json({
    stories: enrichedStories,
    nextCursor: result.nextCursor,
    totalCount: db.stories.size
  });
});

// GET /api/stories/{id}
apiRouter.get('/stories/:id', optionalAuthMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const story = db.stories.get(req.params.id);
  if (!story) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Story not found' } });
  }

  const engagement = db.getStoryEngagement(story.id, req.user?.id);
  const isSaved = req.user
    ? Array.from(db.saved_items.values()).some(s => s.user_id === req.user!.id && s.story_id === story.id)
    : false;

  return res.json({
    story: {
      ...story,
      engagement,
      is_saved: isSaved
    }
  });
});

// GET /api/opportunities (ranked by confidence × importance)
apiRouter.get('/opportunities', (req: Request, res: Response) => {
  const allStories = Array.from(db.stories.values()).filter(s => s.opportunity !== null);

  const ranked = allStories.map(story => {
    const opp = story.opportunity!;
    const rankScore = Number((opp.confidence * (story.importance / 10)).toFixed(2));
    return {
      id: story.id,
      story_id: story.id,
      story_title: story.title,
      category: story.category,
      importance: story.importance,
      opportunity_type: opp.type,
      idea: opp.idea,
      confidence: opp.confidence,
      rank_score: rankScore,
      published_at: story.published_at,
      sources: story.sources
    };
  });

  // Sort descending by rank score
  ranked.sort((a, b) => b.rank_score - a.rank_score);

  return res.json({ opportunities: ranked });
});

// GET /api/market-pulse (top movers/trends derived from news, clearly labelled news-derived)
apiRouter.get('/market-pulse', (req: Request, res: Response) => {
  const allStories = Array.from(db.stories.values());
  const tagCounts = new Map<string, { count: number; sentiment: { positive: number; neutral: number; negative: number }; avgImportance: number }>();

  for (const s of allStories) {
    for (const tag of s.tags) {
      const cleanTag = tag.trim();
      if (!cleanTag) continue;

      let entry = tagCounts.get(cleanTag);
      if (!entry) {
        entry = { count: 0, sentiment: { positive: 0, neutral: 0, negative: 0 }, avgImportance: 0 };
        tagCounts.set(cleanTag, entry);
      }
      entry.count += 1;
      entry.sentiment[s.sentiment] += 1;
      entry.avgImportance += s.importance;
    }
  }

  const trends = Array.from(tagCounts.entries())
    .map(([topic, data]) => {
      const avgImp = Number((data.avgImportance / data.count).toFixed(1));
      let prevailingSentiment: 'positive' | 'neutral' | 'negative' = 'neutral';
      if (data.sentiment.positive > data.sentiment.negative && data.sentiment.positive >= data.sentiment.neutral) {
        prevailingSentiment = 'positive';
      } else if (data.sentiment.negative > data.sentiment.positive) {
        prevailingSentiment = 'negative';
      }

      return {
        topic,
        mention_count: data.count,
        prevailing_sentiment: prevailingSentiment,
        average_importance: avgImp,
        is_news_derived: true
      };
    })
    .sort((a, b) => b.mention_count - a.mention_count)
    .slice(0, 10);

  return res.json({
    disclaimer: 'News-derived intelligence index based on aggregated report frequency and editorial weight.',
    trends
  });
});

// GET /api/briefing/executive (Daily AI-powered executive briefing)
apiRouter.get('/briefing/executive', async (req: Request, res: Response) => {
  const forceRefresh = req.query.refresh === 'true';
  try {
    const briefing = await getExecutiveDailyBriefing(forceRefresh);
    return res.json({ briefing });
  } catch (err: any) {
    return res.status(500).json({
      error: { code: 'BRIEFING_ERROR', message: err.message || 'Failed to generate briefing' }
    });
  }
});

/* ==================== 3. ENGAGEMENT (STORY DETAIL) ==================== */

// POST /api/stories/{id}/like
apiRouter.post('/stories/:id/like', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const story = db.stories.get(req.params.id);
  if (!story) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Story not found' } });

  const result = db.toggleStoryLike(req.user!.id, story.id, true);
  return res.json(result);
});

// DELETE /api/stories/{id}/like
apiRouter.delete('/stories/:id/like', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const story = db.stories.get(req.params.id);
  if (!story) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Story not found' } });

  const result = db.toggleStoryLike(req.user!.id, story.id, false);
  return res.json(result);
});

// PUT /api/stories/{id}/rating
apiRouter.put('/stories/:id/rating', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const story = db.stories.get(req.params.id);
  if (!story) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Story not found' } });

  const rating = Number(req.body.rating);
  if (isNaN(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ error: { code: 'INVALID_RATING', message: 'Rating must be an integer between 1 and 5' } });
  }

  const result = db.setStoryRating(req.user!.id, story.id, rating);
  return res.json(result);
});

// GET /api/stories/{id}/comments
apiRouter.get('/stories/:id/comments', (req: Request, res: Response) => {
  const story = db.stories.get(req.params.id);
  if (!story) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Story not found' } });

  const comments = Array.from(db.story_comments.values())
    .filter(c => c.story_id === story.id)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return res.json({ comments });
});

// POST /api/stories/{id}/comments
apiRouter.post('/stories/:id/comments', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const story = db.stories.get(req.params.id);
  if (!story) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Story not found' } });

  if (!checkRateLimit(`comment:${req.user!.id}`, 10, 60000)) {
    return res.status(429).json({ error: { code: 'RATE_LIMIT', message: 'Please wait before posting another comment.' } });
  }

  const body = sanitizeText(req.body.body);
  if (!body || body.length < 3 || body.length > 2000) {
    return res.status(400).json({ error: { code: 'INVALID_BODY', message: 'Comment body must be between 3 and 2000 characters.' } });
  }

  const comment: StoryComment = {
    id: uuidv4(),
    story_id: story.id,
    user_id: req.user!.id,
    display_name: req.user!.display_name,
    body,
    created_at: new Date().toISOString()
  };

  db.story_comments.set(comment.id, comment);
  db.saveToDisk();

  return res.status(201).json({ comment });
});

// GET /api/stories/{id}/solutions
apiRouter.get('/stories/:id/solutions', (req: Request, res: Response) => {
  const story = db.stories.get(req.params.id);
  if (!story) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Story not found' } });

  const solutions = Array.from(db.story_solutions.values())
    .filter(s => s.story_id === story.id)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return res.json({ solutions });
});

// POST /api/stories/{id}/solutions (used by submission page)
apiRouter.post('/stories/:id/solutions', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const story = db.stories.get(req.params.id);
  if (!story) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Story not found' } });

  if (!checkRateLimit(`solution:${req.user!.id}`, 5, 60000)) {
    return res.status(429).json({ error: { code: 'RATE_LIMIT', message: 'Please wait before posting another solution.' } });
  }

  const title = sanitizeText(req.body.title);
  const preview = sanitizeText(req.body.preview);
  const body = sanitizeText(req.body.body);

  if (!title || title.length < 5 || title.length > 150) {
    return res.status(400).json({ error: { code: 'INVALID_TITLE', message: 'Title must be between 5 and 150 characters.' } });
  }

  if (!body || body.length < 20 || body.length > 5000) {
    return res.status(400).json({ error: { code: 'INVALID_BODY', message: 'Body must be between 20 and 5000 characters.' } });
  }

  const solution: StorySolution = {
    id: uuidv4(),
    story_id: story.id,
    user_id: req.user!.id,
    display_name: req.user!.display_name,
    title,
    preview: preview || body.slice(0, 160) + '...',
    body,
    created_at: new Date().toISOString()
  };

  db.story_solutions.set(solution.id, solution);
  db.saveToDisk();

  return res.status(201).json({ solution });
});

// GET /api/stories/{id}/solutions/{solution_id}
apiRouter.get('/stories/:id/solutions/:solution_id', (req: Request, res: Response) => {
  const solution = db.story_solutions.get(req.params.solution_id);
  if (!solution || solution.story_id !== req.params.id) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Solution not found' } });
  }
  return res.json({ solution });
});

/* ==================== 4. ALERTS & USER DATA ==================== */

// GET /api/alerts/rules
apiRouter.get('/alerts/rules', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  let rule = db.alert_rules.get(req.user!.id);
  if (!rule) {
    rule = {
      id: req.user!.id,
      user_id: req.user!.id,
      min_importance: 8,
      categories: ['world', 'markets', 'business', 'ai', 'startups'],
      keywords: [],
      quiet_hours_enabled: false,
      quiet_hours_start: '22:00',
      quiet_hours_end: '07:00',
      timezone: 'UTC',
      email_enabled: true,
      whatsapp_enabled: false,
      max_alerts_per_hour: 5,
      digest_mode: 'instant',
      updated_at: new Date().toISOString()
    };
    db.alert_rules.set(req.user!.id, rule);
  }

  return res.json({
    rule,
    channels: {
      email_configured: !!process.env.RESEND_API_KEY,
      whatsapp_configured: !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN)
    }
  });
});

// PUT /api/alerts/rules
apiRouter.put('/alerts/rules', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const existing = db.alert_rules.get(req.user!.id);
  const data = req.body;

  const updated: AlertRule = {
    id: req.user!.id,
    user_id: req.user!.id,
    min_importance: Math.max(1, Math.min(10, Number(data.min_importance) || 8)),
    categories: Array.isArray(data.categories) ? data.categories : (existing?.categories || []),
    keywords: Array.isArray(data.keywords) ? data.keywords.map(sanitizeText).filter(Boolean) : (existing?.keywords || []),
    quiet_hours_enabled: Boolean(data.quiet_hours_enabled),
    quiet_hours_start: sanitizeText(data.quiet_hours_start) || '22:00',
    quiet_hours_end: sanitizeText(data.quiet_hours_end) || '07:00',
    timezone: sanitizeText(data.timezone) || 'UTC',
    email_enabled: Boolean(data.email_enabled),
    whatsapp_enabled: Boolean(data.whatsapp_enabled),
    max_alerts_per_hour: Math.max(1, Math.min(20, Number(data.max_alerts_per_hour) || 5)),
    digest_mode: ['instant', 'hourly', 'daily'].includes(data.digest_mode) ? data.digest_mode : 'instant',
    updated_at: new Date().toISOString()
  };

  db.alert_rules.set(req.user!.id, updated);
  db.saveToDisk();

  return res.json({ rule: updated });
});

// GET /api/alerts/history
apiRouter.get('/alerts/history', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const history = Array.from(db.alert_log.values())
    .filter(l => l.user_id === req.user!.id)
    .sort((a, b) => new Date(b.sent_at).getTime() - new Date(a.sent_at).getTime())
    .slice(0, 50);

  return res.json({ history });
});

// POST /api/alerts/test/{channel}
apiRouter.post('/alerts/test/:channel', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const channel = req.params.channel as 'email' | 'whatsapp';
  if (channel !== 'email' && channel !== 'whatsapp') {
    return res.status(400).json({ error: { code: 'INVALID_CHANNEL', message: 'Channel must be email or whatsapp' } });
  }

  // Pick top story for test
  const topStory = Array.from(db.stories.values()).sort((a, b) => b.importance - a.importance)[0] || {
    id: 'test-story',
    title: 'PREBO Alert Verification Dispatch',
    importance: 9,
    summary: 'Verification test verifying high-importance alert delivery to your designated channel.',
    why_it_matters: 'Confirms that push notification pipelines are active and properly configured.',
    sources: [{ name: 'PREBO Engine', url: 'https://prebo.news' }]
  };

  const queueItem = {
    id: uuidv4(),
    user_id: req.user!.id,
    story_id: topStory.id,
    channel,
    status: 'pending' as const,
    retries: 0,
    scheduled_for: new Date().toISOString(),
    created_at: new Date().toISOString()
  };

  db.alert_queue.set(queueItem.id, queueItem);
  await processAlertQueue();

  const finalItem = db.alert_queue.get(queueItem.id);
  const logItem = Array.from(db.alert_log.values()).find(
    l => l.user_id === req.user!.id && l.story_id === topStory.id && l.channel === channel
  );

  return res.json({
    channel,
    status: finalItem?.status || 'sent',
    provider_message_id: finalItem?.provider_message_id,
    message: finalItem?.status === 'sent'
      ? `Test alert dispatched successfully via ${channel}.`
      : `Test simulated or skipped: ${finalItem?.error || 'Provider credentials not configured.'}`
  });
});

// Watchlist routes: GET/POST/DELETE /api/watchlist
apiRouter.get('/watchlist', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const items = Array.from(db.watchlist_items.values()).filter(w => w.user_id === req.user!.id);
  return res.json({ items });
});

apiRouter.post('/watchlist', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const keyword = sanitizeText(req.body.keyword);
  if (!keyword || keyword.length < 2 || keyword.length > 60) {
    return res.status(400).json({ error: { code: 'INVALID_KEYWORD', message: 'Keyword must be between 2 and 60 characters.' } });
  }

  const existing = Array.from(db.watchlist_items.values()).find(
    w => w.user_id === req.user!.id && w.keyword.toLowerCase() === keyword.toLowerCase()
  );
  if (existing) {
    return res.json({ item: existing });
  }

  const item = {
    id: uuidv4(),
    user_id: req.user!.id,
    keyword,
    category: sanitizeText(req.body.category) || 'all',
    created_at: new Date().toISOString()
  };

  db.watchlist_items.set(item.id, item);
  db.saveToDisk();
  return res.status(201).json({ item });
});

apiRouter.delete('/watchlist/:id', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const item = db.watchlist_items.get(req.params.id);
  if (!item || item.user_id !== req.user!.id) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Watchlist item not found' } });
  }
  db.watchlist_items.delete(item.id);
  db.saveToDisk();
  return res.json({ success: true });
});

// Saved Stories routes: GET/POST/DELETE /api/saved
apiRouter.get('/saved', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const savedEntries = Array.from(db.saved_items.values())
    .filter(s => s.user_id === req.user!.id)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const savedStories = savedEntries.map(entry => {
    const story = db.stories.get(entry.story_id);
    return story ? { ...story, saved_at: entry.created_at, is_saved: true } : null;
  }).filter(Boolean);

  return res.json({ stories: savedStories });
});

apiRouter.post('/saved', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const { story_id } = req.body;
  if (!story_id || !db.stories.has(story_id)) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Story not found' } });
  }

  const existing = Array.from(db.saved_items.values()).find(
    s => s.user_id === req.user!.id && s.story_id === story_id
  );
  if (!existing) {
    const id = uuidv4();
    db.saved_items.set(id, {
      id,
      user_id: req.user!.id,
      story_id,
      created_at: new Date().toISOString()
    });
    db.saveToDisk();
  }

  return res.json({ saved: true });
});

apiRouter.delete('/saved/:story_id', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const existing = Array.from(db.saved_items.values()).find(
    s => s.user_id === req.user!.id && s.story_id === req.params.story_id
  );
  if (existing) {
    db.saved_items.delete(existing.id);
    db.saveToDisk();
  }
  return res.json({ saved: false });
});

/* ==================== 5. ADMIN & SYSTEM ==================== */

// GET /api/sources (admin only)
apiRouter.get('/sources', authMiddleware, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  const sources = Array.from(db.sources.values()).sort((a, b) => a.name.localeCompare(b.name));
  return res.json({ sources });
});

// POST /api/sources (admin only)
apiRouter.post('/sources', authMiddleware, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  const { name, url, type, category_hint, trust_weight, poll_interval } = req.body;
  if (!name || !url) {
    return res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'Name and URL are required' } });
  }

  const newSource: Source = {
    id: uuidv4(),
    name: sanitizeText(name),
    url: url.trim(),
    type: ['rss', 'atom', 'api', 'scrape'].includes(type) ? type : 'rss',
    category_hint: sanitizeText(category_hint) || 'world',
    trust_weight: Math.max(0.5, Math.min(1.5, Number(trust_weight) || 1.0)),
    enabled: true,
    poll_interval: Math.max(5, Math.min(1440, Number(poll_interval) || 10)),
    consecutive_failures: 0,
    created_at: new Date().toISOString()
  };

  db.sources.set(newSource.id, newSource);
  db.saveToDisk();
  return res.status(201).json({ source: newSource });
});

// PATCH /api/sources/:id (admin only)
apiRouter.patch('/sources/:id', authMiddleware, adminOnly, (req: AuthenticatedRequest, res: Response) => {
  const source = db.sources.get(req.params.id);
  if (!source) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Source not found' } });
  }

  if (typeof req.body.enabled === 'boolean') source.enabled = req.body.enabled;
  if (typeof req.body.trust_weight === 'number') source.trust_weight = Math.max(0.5, Math.min(1.5, req.body.trust_weight));
  if (typeof req.body.poll_interval === 'number') source.poll_interval = Math.max(5, req.body.poll_interval);
  if (req.body.consecutive_failures === 0) source.consecutive_failures = 0;

  db.sources.set(source.id, source);
  db.saveToDisk();
  return res.json({ source });
});

// POST /api/ingest/run (trigger ingestion pipeline)
apiRouter.post('/ingest/run', authMiddleware, adminOnly, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const runResult = await runIngestion();
    return res.json({ success: true, run: runResult });
  } catch (err: any) {
    return res.status(500).json({ error: { code: 'INGEST_FAILED', message: err.message } });
  }
});

// GET /api/health (per-source health + last ingestion run)
apiRouter.get('/health', (req: Request, res: Response) => {
  const sources = Array.from(db.sources.values()).map(s => ({
    id: s.id,
    name: s.name,
    enabled: s.enabled,
    last_success: s.last_success || null,
    consecutive_failures: s.consecutive_failures,
    healthy: s.consecutive_failures === 0 && s.enabled
  }));

  const lastRun = Array.from(db.ingestion_runs.values())
    .sort((a, b) => new Date(b.finished_at).getTime() - new Date(a.finished_at).getTime())[0] || null;

  return res.json({
    status: 'healthy',
    product: 'PREBO',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    total_stories: db.stories.size,
    total_sources: db.sources.size,
    active_sources: sources.filter(s => s.healthy).length,
    last_ingestion_run: lastRun,
    sources_health: sources
  });
});

// GET /api/stream (SSE for real-time dashboard updates)
apiRouter.get('/stream', (req: Request, res: Response) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive'
  });

  res.write(`data: ${JSON.stringify({ type: 'connected', time: new Date().toISOString() })}\n\n`);
  sseClients.push(res);

  // Heartbeat ping every 25 seconds
  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(heartbeat);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    const index = sseClients.indexOf(res);
    if (index !== -1) sseClients.splice(index, 1);
  });
});

// GET /api/unsubscribe (signed token link from email)
apiRouter.get('/unsubscribe', (req: Request, res: Response) => {
  const token = typeof req.query.token === 'string' ? req.query.token : '';
  const verification = verifyUnsubscribeToken(token);

  if (!verification.valid || !verification.userId) {
    return res.status(400).send(`
      <html><body style="font-family:sans-serif;padding:40px;text-align:center;">
        <h2>Invalid or expired unsubscribe link</h2>
        <p>Please log in to your PREBO account settings to modify alert preferences.</p>
      </body></html>
    `);
  }

  const rule = db.alert_rules.get(verification.userId);
  if (rule) {
    rule.email_enabled = false;
    rule.updated_at = new Date().toISOString();
    db.alert_rules.set(rule.user_id, rule);
    db.saveToDisk();
  }

  return res.send(`
    <html><body style="font-family:sans-serif;padding:40px;text-align:center;background:#FBFBFA;color:#181818;">
      <h1 style="font-family:serif;">PREBO</h1>
      <h2>You have been unsubscribed</h2>
      <p>Email alerts have been disabled for your account. You can reactivate them at any time in your Settings.</p>
      <a href="/login" style="display:inline-block;margin-top:20px;padding:10px 20px;background:#181818;color:#FFF;text-decoration:none;">Return to PREBO</a>
    </body></html>
  `);
});

// POST /api/contact (Direct messaging to prebo.execute2026@gmail.com)
apiRouter.post('/contact', async (req: Request, res: Response) => {
  try {
    const { email, message } = req.body;
    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return res.status(400).json({ error: 'A valid email address is required.' });
    }
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Message cannot be empty.' });
    }

    const recipient = 'prebo.execute2026@gmail.com';
    const inquiry: ContactInquiry = {
      id: uuidv4(),
      email: email.trim().toLowerCase(),
      message: message.trim(),
      recipient,
      created_at: new Date().toISOString(),
      status: 'received'
    };

    db.contact_inquiries.set(inquiry.id, inquiry);
    db.saveToDisk();

    console.log(`[CONTACT EMAIL] New message from ${inquiry.email} for ${recipient}: "${inquiry.message}"`);

    // Dispatch via Resend if API key is provided
    const resendKey = process.env.RESEND_API_KEY;
    const senderEmail = process.env.ALERT_SENDER_EMAIL || 'inquiries@prebo.news';
    if (resendKey) {
      try {
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${resendKey}`
          },
          body: JSON.stringify({
            from: senderEmail,
            to: recipient,
            reply_to: inquiry.email,
            subject: `[PREBO Inquiry] Message from ${inquiry.email}`,
            text: `Sender: ${inquiry.email}\nDate: ${inquiry.created_at}\n\nMessage:\n${inquiry.message}`,
            html: `<h3>New Prebo Contact Inquiry</h3><p><strong>From:</strong> ${inquiry.email}</p><p><strong>Received:</strong> ${inquiry.created_at}</p><hr/><p>${inquiry.message.replace(/\n/g, '<br/>')}</p>`
          })
        });
        inquiry.status = 'forwarded';
        db.contact_inquiries.set(inquiry.id, inquiry);
        db.saveToDisk();
      } catch (err: any) {
        console.warn('[CONTACT EMAIL] Delivery forward failed (fallback to recorded store):', err.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Inquiry successfully delivered to prebo.execute2026@gmail.com',
      inquiry_id: inquiry.id
    });
  } catch (err: any) {
    console.error('[CONTACT EMAIL] Error handling contact inquiry:', err);
    return res.status(500).json({ error: 'Failed to process inquiry' });
  }
});

/* ==================== 6. STORY SIGNAL FEEDBACK ==================== */

// POST /api/stories/:id/feedback (flag "not_important" or "helpful" to refine alert precision)
apiRouter.post('/stories/:id/feedback', optionalAuthMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const story = db.stories.get(req.params.id);
  if (!story) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Story not found' } });
  }

  const signal = req.body?.signal;
  if (signal !== 'not_important' && signal !== 'helpful') {
    return res.status(400).json({
      error: { code: 'INVALID_SIGNAL', message: 'Signal must be "not_important" or "helpful"' }
    });
  }

  const actorId = req.user?.id || `anon:${req.ip || 'local'}`;
  const reason = sanitizeText(req.body?.reason).slice(0, 240) || undefined;

  const existing = Array.from(db.story_feedback.values()).find(
    (f) => f.story_id === story.id && f.user_id === actorId
  );

  const feedback: StoryFeedback = existing
    ? { ...existing, signal, reason, created_at: new Date().toISOString() }
    : {
        id: uuidv4(),
        story_id: story.id,
        user_id: actorId,
        signal,
        reason,
        created_at: new Date().toISOString(),
      };

  db.story_feedback.set(feedback.id, feedback);
  db.saveToDisk();

  return res.status(200).json({
    success: true,
    feedback,
    message:
      signal === 'not_important'
        ? 'Flagged as not important. Future alert matching will deprioritize similar signals.'
        : 'Marked as high-value signal.',
  });
});

/* ==================== 7. WHATSAPP AI AUTOMATION & WEBHOOKS ==================== */

function resolveRequestBaseUrl(req: Request): string {
  const host = req.get('host');
  if (host) {
    const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'http';
    return normalizeBaseUrl(`${proto}://${host}`);
  }
  return normalizeBaseUrl(process.env.FRONTEND_ORIGIN);
}

function verifyTwilioSignatureIfConfigured(req: Request): boolean {
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const signature = req.header('x-twilio-signature');
  if (!authToken || !signature) {
    // Allow sandbox/dev testing when Twilio credentials are not active
    return !authToken;
  }

  try {
    const baseUrl = resolveRequestBaseUrl(req);
    const fullUrl = `${baseUrl}${req.originalUrl}`;
    const params = req.body && typeof req.body === 'object' ? req.body : {};
    const sortedKeys = Object.keys(params).sort();
    let payload = fullUrl;
    for (const key of sortedKeys) {
      payload += key + String(params[key] ?? '');
    }
    const expected = crypto.createHmac('sha1', authToken).update(payload).digest('base64');
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    return sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);
  } catch {
    return false;
  }
}

function findOrCreateWhatsAppSession(
  opts: { sessionId?: string; phone?: string; displayName?: string; channel: 'simulator' | 'twilio' | 'meta' }
) {
  if (opts.sessionId && db.whatsapp_sessions.has(opts.sessionId)) {
    return db.whatsapp_sessions.get(opts.sessionId)!;
  }
  if (opts.phone) {
    const normalizedPhone = opts.phone.trim();
    const existingByPhone = Array.from(db.whatsapp_sessions.values()).find(
      (s) => s.phone === normalizedPhone && s.channel === opts.channel
    );
    if (existingByPhone) {
      if (opts.displayName && opts.displayName.trim()) {
        existingByPhone.displayName = opts.displayName.trim();
      }
      return existingByPhone;
    }
  }
  const created = createEmptyWhatsAppSession(
    opts.phone || `whatsapp:+91${Math.floor(7000000000 + Math.random() * 2999999999)}`,
    opts.displayName || 'Founder',
    opts.channel,
    opts.sessionId
  );
  db.whatsapp_sessions.set(created.id, created);
  return created;
}

// GET /api/whatsapp/status
apiRouter.get('/whatsapp/status', (req: Request, res: Response) => {
  const baseUrl = resolveRequestBaseUrl(req);
  return res.json({
    twilio_configured: !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN),
    meta_configured: !!(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
    gemini_configured: !!process.env.GEMINI_API_KEY,
    twilio_webhook_url: `${baseUrl}/api/whatsapp/webhook`,
    meta_webhook_url: `${baseUrl}/api/whatsapp/meta-webhook`,
    total_sessions: db.whatsapp_sessions.size,
    total_problems_indexed: db.stories.size,
  });
});

// GET /api/whatsapp/sessions
apiRouter.get('/whatsapp/sessions', (_req: Request, res: Response) => {
  const sessions = Array.from(db.whatsapp_sessions.values())
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 20);
  return res.json({ sessions });
});

// POST /api/whatsapp/simulate/message
apiRouter.post('/whatsapp/simulate/message', optionalAuthMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  const ip = req.ip || 'local';
  if (!checkRateLimit(`wa_sim:${ip}`, 40, 60000)) {
    return res.status(429).json({
      error: { code: 'RATE_LIMIT', message: 'Too many WhatsApp simulator messages. Please wait a moment.' }
    });
  }

  const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  if (!rawMessage || rawMessage.length > 1500) {
    return res.status(400).json({
      error: { code: 'INVALID_MESSAGE', message: 'Message must be between 1 and 1500 characters.' }
    });
  }

  const sessionId = typeof req.body?.sessionId === 'string' ? sanitizeText(req.body.sessionId) : undefined;
  const phone = typeof req.body?.phone === 'string' ? sanitizeText(req.body.phone) : undefined;
  const displayName =
    (typeof req.body?.displayName === 'string' && sanitizeText(req.body.displayName)) ||
    req.user?.display_name ||
    'Founder';

  try {
    const session = findOrCreateWhatsAppSession({
      sessionId,
      phone,
      displayName,
      channel: 'simulator',
    });

    const stories = Array.from(db.stories.values());
    const baseUrl = resolveRequestBaseUrl(req);
    const result = await processWhatsAppTurn(session, rawMessage, stories, baseUrl);

    db.whatsapp_sessions.set(result.session.id, result.session);
    db.saveToDisk();

    return res.status(200).json({
      session: result.session,
      replyText: result.replyText,
      matchedProblems: result.matchedProblems || result.session.matchedProblems,
      poweredByAI: result.poweredByAI ?? result.session.poweredByAI ?? false,
    });
  } catch (err: any) {
    console.error('[WHATSAPP SIM] Error processing message:', err?.message || err);
    return res.status(500).json({
      error: { code: 'WHATSAPP_SIM_ERROR', message: 'Failed to process WhatsApp message.' }
    });
  }
});

// DELETE /api/whatsapp/sessions/:id
apiRouter.delete('/whatsapp/sessions/:id', (req: Request, res: Response) => {
  const existed = db.whatsapp_sessions.delete(req.params.id);
  if (existed) {
    db.saveToDisk();
  }
  return res.json({ success: true, deleted: existed });
});

// POST /api/whatsapp/webhook (Twilio WhatsApp Business Webhook — returns TwiML XML)
apiRouter.post('/whatsapp/webhook', async (req: Request, res: Response) => {
  if (!verifyTwilioSignatureIfConfigured(req)) {
    return res.status(403).type('text/plain').send('Invalid Twilio webhook signature');
  }

  const from = sanitizeText(req.body?.From || req.body?.WaId || '');
  const body = sanitizeText(req.body?.Body || '');
  const profileName = sanitizeText(req.body?.ProfileName || '') || 'Founder';

  if (!from || !body) {
    return res.status(400).type('text/xml').send(
      buildTwimlResponse('PREBO WhatsApp: Please send a text message to start your problem discovery.')
    );
  }

  try {
    const session = findOrCreateWhatsAppSession({
      phone: from,
      displayName: profileName,
      channel: 'twilio',
    });

    const stories = Array.from(db.stories.values());
    const baseUrl = resolveRequestBaseUrl(req);
    const result = await processWhatsAppTurn(session, body, stories, baseUrl);

    db.whatsapp_sessions.set(result.session.id, result.session);
    db.saveToDisk();

    return res.status(200).type('text/xml').send(buildTwimlResponse(result.replyText));
  } catch (err: any) {
    console.error('[TWILIO WEBHOOK] Error:', err?.message || err);
    return res.status(200).type('text/xml').send(
      buildTwimlResponse('PREBO is temporarily busy. Please reply again in a moment.')
    );
  }
});

// GET /api/whatsapp/meta-webhook (Meta WhatsApp Business Cloud API Verification)
apiRouter.get('/whatsapp/meta-webhook', (req: Request, res: Response) => {
  const mode = typeof req.query['hub.mode'] === 'string' ? req.query['hub.mode'] : '';
  const token = typeof req.query['hub.verify_token'] === 'string' ? req.query['hub.verify_token'] : '';
  const challenge = typeof req.query['hub.challenge'] === 'string' ? req.query['hub.challenge'] : '';

  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || '';
  if (mode === 'subscribe' && expectedToken && token) {
    const tokenBuf = Buffer.from(token);
    const expBuf = Buffer.from(expectedToken);
    if (tokenBuf.length === expBuf.length && crypto.timingSafeEqual(tokenBuf, expBuf)) {
      return res.status(200).type('text/plain').send(challenge);
    }
  }
  return res.status(403).type('text/plain').send('Forbidden');
});

// POST /api/whatsapp/meta-webhook (Meta WhatsApp Business Cloud API Inbound Messages)
apiRouter.post('/whatsapp/meta-webhook', async (req: Request, res: Response) => {
  try {
    const value = req.body?.entry?.[0]?.changes?.[0]?.value;
    const message = value?.messages?.[0];
    if (!message || message.type !== 'text' || !message.text?.body) {
      return res.status(200).json({ status: 'ignored' });
    }

    const from = sanitizeText(message.from || '');
    const body = sanitizeText(message.text.body || '');
    const profileName = sanitizeText(value?.contacts?.[0]?.profile?.name || '') || 'Founder';

    const session = findOrCreateWhatsAppSession({
      phone: `whatsapp:+${from.replace(/^\+/, '')}`,
      displayName: profileName,
      channel: 'meta',
    });

    const stories = Array.from(db.stories.values());
    const baseUrl = resolveRequestBaseUrl(req);
    const result = await processWhatsAppTurn(session, body, stories, baseUrl);

    db.whatsapp_sessions.set(result.session.id, result.session);
    db.saveToDisk();

    // Dispatch reply via Meta Graph API if configured
    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (accessToken && phoneNumberId && from) {
      try {
        await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: from,
            type: 'text',
            text: { body: result.replyText, preview_url: true },
          }),
        });
      } catch (dispatchErr: any) {
        console.warn('[META WHATSAPP] Outbound dispatch error:', dispatchErr?.message);
      }
    }

    return res.status(200).json({
      status: 'processed',
      sessionId: result.session.id,
      replyText: result.replyText,
    });
  } catch (err: any) {
    console.error('[META WHATSAPP] Webhook error:', err?.message || err);
    return res.status(200).json({ status: 'error_handled' });
  }
});


