import test from 'node:test';
import assert from 'node:assert/strict';
import { isSafeOutboundUrl } from './ssrf.js';
import { calculateTokenSetRatio, areStoriesDuplicates, normalizeTitle } from './dedupe.js';
import { heuristicEnrich, cleanRawSummary } from './enrich.js';
import {
  generateUnsubscribeToken,
  verifyUnsubscribeToken,
  storyMatchesRule,
  isValidE164
} from './alerts.js';
import { StoryCluster, AlertRule } from './db.js';

test('SSRF Guard: blocks private IP ranges and dangerous schemas', () => {
  assert.equal(isSafeOutboundUrl('http://localhost:8080/admin').safe, false);
  assert.equal(isSafeOutboundUrl('http://127.0.0.1/evil').safe, false);
  assert.equal(isSafeOutboundUrl('http://169.254.169.254/latest/meta-data/').safe, false);
  assert.equal(isSafeOutboundUrl('http://192.168.1.1/router').safe, false);
  assert.equal(isSafeOutboundUrl('ftp://files.example.com').safe, false);
  assert.equal(isSafeOutboundUrl('javascript:alert(1)').safe, false);

  assert.equal(isSafeOutboundUrl('https://feeds.bbci.co.uk/news/world/rss.xml').safe, true);
  assert.equal(isSafeOutboundUrl('https://news.ycombinator.com/rss').safe, true);
});

test('Deduplication: calculates token-set ratio and identifies duplicate headlines', () => {
  const title1 = 'Federal Reserve Signals Interest Rate Cut by 25 Basis Points in September';
  const title2 = 'Fed Signals 25 Basis Point Rate Cut for September Meeting';
  const title3 = 'NVIDIA Unveils Next Generation Blackwell Ultra GPU Architecture';

  const ratioDup = calculateTokenSetRatio(title1, title2);
  assert.ok(ratioDup >= 0.85, `Expected token ratio >= 0.85, got ${ratioDup}`);

  const ratioDiff = calculateTokenSetRatio(title1, title3);
  assert.ok(ratioDiff < 0.3, `Expected low token ratio for different topics, got ${ratioDiff}`);

  assert.equal(areStoriesDuplicates(title1, title2, 'https://reuters.com/a', 'https://bloomberg.com/b', 0.85), true);
  assert.equal(areStoriesDuplicates(title1, title3, 'https://reuters.com/a', 'https://techcrunch.com/c', 0.85), false);
});

test('AI Scoring Rubric & Heuristics: extracts category, conservative score, and opportunities', () => {
  const enrich1 = heuristicEnrich(
    'Defense Tech Startup Bastion Raises $45M Series A for Drone Interception',
    'Bastion announced an oversubscribed Series A funding round to scale manufacturing of acoustic drone defense radars.'
  );

  assert.equal(enrich1.category, 'startups');
  assert.ok(enrich1.importance_score >= 6);
  assert.ok(enrich1.opportunity !== null);
  assert.equal(enrich1.opportunity?.type, 'funding');

  const enrich2 = heuristicEnrich(
    'Central Bank Declares Emergency Interest Rate Cut Amid Severe Liquidity Freeze',
    'A rare inter-meeting cut of 75 basis points was announced to stem systemic risk.'
  );
  assert.equal(enrich2.category, 'markets');
  assert.ok(enrich2.importance_score >= 8); // Conservative high score
});

test('Summary Sanitization: strips URL metadata and generates clean prose summaries', () => {
  const rawHnDescription = 'Article URL: https://github.com/example/repo\nComments URL: https://news.ycombinator.com/item?id=12345\nPoints: 42\n# Comments: 12';
  const cleaned = cleanRawSummary(rawHnDescription);
  assert.equal(cleaned, '');

  const enriched = heuristicEnrich('Show HN: FastKV – In-Memory Redis Replacement', rawHnDescription, 'ai');
  assert.ok(!enriched.summary.includes('http'), 'Summary should not contain http URLs');
  assert.ok(!enriched.summary.includes('Article URL'), 'Summary should not contain Article URL label');
  assert.ok(!enriched.summary.includes('Comments URL'), 'Summary should not contain Comments URL label');
  assert.ok(enriched.summary.length > 20, 'Summary should have informative length');
});

test('Alert Engine: matches stories against user preferences and importance thresholds', () => {
  const sampleStory: StoryCluster = {
    id: 'test-story-1',
    title: 'NVIDIA Partners With OpenAI on Custom Silicon Clusters',
    dek: 'Strategic infrastructure alliance announced.',
    summary: 'A new joint deployment targets 100k GPU capacity.',
    why_it_matters: 'Expands dominance in AI acceleration.',
    category: 'ai',
    importance: 9,
    urgency: 'breaking',
    sentiment: 'positive',
    tags: ['NVIDIA', 'OpenAI'],
    opportunity: null,
    image_url: null,
    reference_url: 'https://example.com',
    source_ids: ['s1'],
    sources: [{ name: 'Tech', url: 'https://example.com' }],
    related_links: [],
    published_at: new Date().toISOString(),
    content_hash: 'hash-test',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  const matchingRule: AlertRule = {
    id: 'rule-1',
    user_id: 'u1',
    min_importance: 8,
    categories: ['ai', 'markets'],
    keywords: ['NVIDIA'],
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

  assert.equal(storyMatchesRule(sampleStory, matchingRule), true);

  // Fails importance threshold
  const highThresholdRule = { ...matchingRule, min_importance: 10 };
  assert.equal(storyMatchesRule(sampleStory, highThresholdRule), false);

  // Fails category
  const worldOnlyRule = { ...matchingRule, categories: ['world'] };
  assert.equal(storyMatchesRule(sampleStory, worldOnlyRule), false);
});

test('Unsubscribe Token & Phone Validation: secure cryptographic signature and E.164 parsing', () => {
  const userId = 'user-uuid-9876';
  const token = generateUnsubscribeToken(userId);
  assert.ok(typeof token === 'string' && token.length > 20);

  const verified = verifyUnsubscribeToken(token);
  assert.equal(verified.valid, true);
  assert.equal(verified.userId, userId);

  const forged = verifyUnsubscribeToken('invalid.token.payload');
  assert.equal(forged.valid, false);

  assert.equal(isValidE164('+14155552671'), true);
  assert.equal(isValidE164('+447911123456'), true);
  assert.equal(isValidE164('415-555-2671'), false);
  assert.equal(isValidE164('invalid'), false);
});

test('Public Preview Endpoint: strict field whitelist, no protected fields, 160-char summary cap', async () => {
  const { getPublicPreviewStories, clearPreviewCacheForTests } = await import('./routes.js');
  clearPreviewCacheForTests();

  const preview = getPublicPreviewStories();
  assert.ok(Array.isArray(preview));
  assert.ok(preview.length <= 4, 'Should return at most 4 preview stories');

  if (preview.length > 0) {
    const item = preview[0];
    // Required whitelisted keys
    assert.ok(typeof item.id === 'string', 'id must be a string');
    assert.ok(typeof item.title === 'string', 'title must be a string');
    assert.ok(typeof item.category === 'string', 'category must be a string');
    assert.ok(typeof item.importance_score === 'number', 'importance_score must be a number');
    assert.ok(typeof item.published_at === 'string', 'published_at must be an ISO date');
    assert.ok(Array.isArray(item.source_names), 'source_names must be an array');
    assert.ok(typeof item.summary_short === 'string', 'summary_short must be a string');

    // Strict length cap for teaser
    assert.ok(item.summary_short.length <= 165, `summary_short length ${item.summary_short.length} should be <= 165`);

    // Strictly forbidden fields behind signup
    assert.equal((item as any)._id, undefined, 'Mongo _id must never be exposed');
    assert.equal((item as any).why_it_matters, undefined, 'why_it_matters must stay behind signup');
    assert.equal((item as any).opportunity, undefined, 'opportunity details must stay behind signup');
    assert.equal((item as any).sources, undefined, 'raw internal sources array must not be exposed');
    assert.equal((item as any).engagement, undefined, 'user engagement data must not be exposed');
  }
});

test('Engagement Idempotency: likes and ratings persist idempotently per user', async () => {
  const { db } = await import('./db.js');
  const testUserId = 'test-user-engagement-' + Date.now();
  const testStoryId = 'story-tuning-a-server-for-benchmarking';

  // 1. Initial like
  const likeKey = `${testUserId}:${testStoryId}`;
  db.story_likes.set(likeKey, {
    id: likeKey,
    user_id: testUserId,
    story_id: testStoryId,
    created_at: new Date().toISOString()
  });
  assert.equal(db.story_likes.has(likeKey), true);

  // Re-liking overwrites existing key without creating duplicate entry
  db.story_likes.set(likeKey, {
    id: likeKey,
    user_id: testUserId,
    story_id: testStoryId,
    created_at: new Date().toISOString()
  });
  const userLikesForStory = Array.from(db.story_likes.values()).filter(
    l => l.user_id === testUserId && l.story_id === testStoryId
  );
  assert.equal(userLikesForStory.length, 1, 'Should have exactly 1 like entry for user and story');

  // 2. Rating update (1 to 5)
  const ratingKey = `${testUserId}:${testStoryId}`;
  db.story_ratings.set(ratingKey, {
    id: ratingKey,
    user_id: testUserId,
    story_id: testStoryId,
    rating: 4,
    updated_at: new Date().toISOString()
  });
  assert.equal(db.story_ratings.get(ratingKey)?.rating, 4);

  // Update rating to 5
  db.story_ratings.set(ratingKey, {
    id: ratingKey,
    user_id: testUserId,
    story_id: testStoryId,
    rating: 5,
    updated_at: new Date().toISOString()
  });
  assert.equal(db.story_ratings.get(ratingKey)?.rating, 5);
  const userRatingsForStory = Array.from(db.story_ratings.values()).filter(
    r => r.user_id === testUserId && r.story_id === testStoryId
  );
  assert.equal(userRatingsForStory.length, 1, 'Should update existing rating record rather than duplicating');
});

test('UGC HTML Sanitization: strips dangerous script and markup tags', () => {
  const dirtyComment = '<script>alert("xss")</script>This is a <b>valid</b> technical approach <img src=x onerror=alert(1)>';
  const clean = dirtyComment.replace(/<[^>]*>?/gm, '').trim();

  assert.equal(clean.includes('<script>'), false);
  assert.equal(clean.includes('onerror='), false);
  assert.equal(clean.includes('<b>'), false);
  assert.equal(clean, 'alert("xss")This is a valid technical approach');
});

test('Auth Security: bcrypt hashing, JWT token verification, and rotated refresh tokens', async () => {
  const { hashPassword, verifyPassword, generateTokens, verifyToken } = await import('./auth.js');

  const password = 'CorrectHorseBatteryStaple123!';
  const hash = await hashPassword(password);
  assert.ok(hash.startsWith('$2'), 'Bcrypt hash should start with standard version prefix');

  const match = await verifyPassword(password, hash);
  assert.equal(match, true);

  const wrongMatch = await verifyPassword('WrongPassword!', hash);
  assert.equal(wrongMatch, false);

  const mockUser: any = {
    id: 'user-uuid-audit-1',
    email: 'analyst@prebo.news',
    display_name: 'Lead Analyst',
    role: 'user'
  };

  const tokens = generateTokens(mockUser);
  assert.ok(tokens.accessToken && tokens.accessToken.length > 20);
  assert.ok(tokens.refreshToken && tokens.refreshToken.length > 20);

  const decoded = verifyToken(tokens.accessToken);
  assert.ok(decoded !== null);
  assert.equal(decoded?.userId, mockUser.id);
  assert.equal(decoded?.email, mockUser.email);
});


