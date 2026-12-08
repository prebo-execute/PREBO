import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { StoryCluster } from './db.js';
import {
  buildTwimlResponse,
  createEmptyWhatsAppSession,
  escapeXml,
  extractProfileKeywords,
  formatWhatsAppTop5Response,
  matchTopProblemsDeterministic,
  processWhatsAppTurn,
} from './whatsappBot.js';
import {
  GEMINI_TEXT_MODEL,
  handleGeminiError,
  isGeminiQuotaCoolingDown,
  resetGeminiQuotaState,
} from './geminiClient.js';

const MOCK_STORIES: StoryCluster[] = [
  {
    id: 'story-upi-b2b-settlement',
    title: 'UPI B2B Settlement Delays Create Working-Capital Gaps for Indian SMBs',
    dek: 'Delayed invoice settlement slows Indian B2B supply chains.',
    summary: 'Cross-border and domestic B2B suppliers in India face 45-day reconciliation gaps despite instant UPI consumer rails.',
    why_it_matters: 'Founders building automated invoice financing and real-time UPI reconciliation can capture high-margin SME volume.',
    category: 'startups',
    importance: 9,
    urgency: 'breaking',
    sentiment: 'positive',
    tags: ['FinTech', 'UPI', 'India', 'B2B Payments'],
    opportunity: {
      type: 'market_gap',
      idea: 'Build an API-first UPI B2B reconciliation and instant working-capital credit layer for Indian distributors.',
      confidence: 0.91,
    },
    image_url: null,
    reference_url: 'https://example.com/upi',
    source_ids: ['s1'],
    sources: [{ name: 'Inc42', url: 'https://example.com/upi' }, { name: 'Economic Times', url: 'https://example.com/et' }],
    related_links: [],
    published_at: new Date().toISOString(),
    content_hash: 'h1',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'story-llm-inference-latency',
    title: 'Enterprise AI Teams Struggle With High GPU Inference Latency Costs',
    dek: 'Inference bills overtake model training budgets.',
    summary: 'Mid-market engineering teams report 3x cloud spend overruns from unoptimized LLM agent loops in production.',
    why_it_matters: 'Inference routing and quantization tooling are becoming mandatory line items for AI infrastructure budgets.',
    category: 'ai',
    importance: 9,
    urgency: 'today',
    sentiment: 'neutral',
    tags: ['AI', 'LLM', 'GPU', 'Cloud Infrastructure'],
    opportunity: {
      type: 'launch',
      idea: 'Offer a drop-in semantic cache and small-model router that cuts LLM API latency by 60%.',
      confidence: 0.88,
    },
    image_url: null,
    reference_url: 'https://example.com/llm',
    source_ids: ['s2'],
    sources: [{ name: 'Hacker News', url: 'https://example.com/llm' }],
    related_links: [],
    published_at: new Date().toISOString(),
    content_hash: 'h2',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'story-rbi-fintech-compliance',
    title: 'RBI Tightens Digital Lending Compliance & Audit Trail Rules for FinTechs',
    dek: 'New digital lending guardrails raise compliance bar.',
    summary: 'Indian digital lenders must now provide real-time borrower consent ledgers and automated statutory reporting.',
    why_it_matters: 'Compliance-as-code startups can become default infrastructure for early-stage lending platforms.',
    category: 'markets',
    importance: 8,
    urgency: 'today',
    sentiment: 'neutral',
    tags: ['RBI', 'FinTech', 'Lending', 'Compliance'],
    opportunity: {
      type: 'regulation_shift',
      idea: 'Launch an automated RBI consent & audit ledger SDK for Indian FinTech startups.',
      confidence: 0.85,
    },
    image_url: null,
    reference_url: 'https://example.com/rbi',
    source_ids: ['s3'],
    sources: [{ name: 'Mint', url: 'https://example.com/rbi' }],
    related_links: [],
    published_at: new Date().toISOString(),
    content_hash: 'h3',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'story-grid-battery-storage',
    title: 'Industrial Solar Grids Face Peak-Hour Battery Storage Bottlenecks',
    dek: 'Grid curtailment spikes without commercial battery dispatch.',
    summary: 'Commercial parks across western India lose 18% of daytime solar generation due to lack of smart storage.',
    why_it_matters: 'Grid-aware energy storage orchestration unlocks immediate industrial power cost savings.',
    category: 'world',
    importance: 8,
    urgency: 'evergreen',
    sentiment: 'positive',
    tags: ['Climate', 'Solar', 'Energy Storage', 'Grid'],
    opportunity: {
      type: 'market_gap',
      idea: 'Deploy software-managed battery storage leases for industrial microgrids.',
      confidence: 0.8,
    },
    image_url: null,
    reference_url: 'https://example.com/solar',
    source_ids: ['s4'],
    sources: [{ name: 'Reuters', url: 'https://example.com/solar' }],
    related_links: [],
    published_at: new Date().toISOString(),
    content_hash: 'h4',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'story-saas-seed-funding',
    title: 'Seed-Stage B2B SaaS Founders Shift Focus to Capital-Efficient GTM',
    dek: 'Investors prioritize net dollar retention over burn.',
    summary: 'Indian SaaS startups targeting global enterprise buyers are replacing large SDR teams with signal-based outbound.',
    why_it_matters: 'Founders with high-signal buyer intent tools close enterprise deals 2x faster with leaner teams.',
    category: 'startups',
    importance: 8,
    urgency: 'today',
    sentiment: 'positive',
    tags: ['SaaS', 'Startups', 'Venture Capital', 'GTM'],
    opportunity: {
      type: 'funding',
      idea: 'Build a precision opportunity radar for B2B SaaS founders selling into mid-market accounts.',
      confidence: 0.84,
    },
    image_url: null,
    reference_url: 'https://example.com/saas',
    source_ids: ['s5'],
    sources: [{ name: 'TechCrunch', url: 'https://example.com/saas' }],
    related_links: [],
    published_at: new Date().toISOString(),
    content_hash: 'h5',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'story-biotech-diagnostics',
    title: 'Rural Clinical Diagnostics Networks Face Cold-Chain Tracking Failures',
    dek: 'Sample spoilage slows turnaround in tier-3 clinics.',
    summary: 'Diagnostic labs lose up to 12% of biological samples in transit due to temperature excursions.',
    why_it_matters: 'IoT cold-chain telemetry reduces test rework and accelerates rural healthcare delivery.',
    category: 'business',
    importance: 7,
    urgency: 'evergreen',
    sentiment: 'negative',
    tags: ['Healthcare', 'Biotech', 'Logistics'],
    opportunity: {
      type: 'market_gap',
      idea: 'Offer low-cost cold-chain sensors with WhatsApp excursion alerts for diagnostic labs.',
      confidence: 0.78,
    },
    image_url: null,
    reference_url: 'https://example.com/bio',
    source_ids: ['s6'],
    sources: [{ name: 'Stat News', url: 'https://example.com/bio' }],
    related_links: [],
    published_at: new Date().toISOString(),
    content_hash: 'h6',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

describe('WhatsApp AI Problem Matching & Automation Engine', () => {
  beforeEach(() => {
    resetGeminiQuotaState();
    // Ensure deterministic unit tests never make live network calls
    delete process.env.GEMINI_API_KEY;
  });

  it('extracts domain keywords and expands relevant synonyms', () => {
    const kws = extractProfileKeywords({
      problems: 'Solving UPI B2B payment delays',
      sectors: 'Indian FinTech and SaaS',
      skills: 'Product strategy',
      passions: 'Founding startups',
      extractedTags: [],
    });

    assert.ok(kws.includes('upi'));
    assert.ok(kws.includes('fintech'));
    assert.ok(kws.includes('startups'));
  });

  it('ranks domain-aligned Top 5 problems with all required fields and direct links', () => {
    const matched = matchTopProblemsDeterministic(
      MOCK_STORIES,
      {
        problems: 'B2B payment delays and RBI lending compliance for Indian SMBs',
        sectors: 'FinTech, UPI, Startups',
        skills: 'Payments product and growth',
        passions: 'Building Indian financial infrastructure',
        extractedTags: [],
      },
      'https://prebo.app',
      5
    );

    assert.equal(matched.length, 5);
    // Top match must be the UPI FinTech problem
    assert.equal(matched[0].storyId, 'story-upi-b2b-settlement');

    for (const p of matched) {
      assert.ok(p.title.length > 5, 'Title must be non-empty');
      assert.ok(p.briefDescription.length > 15, 'Brief description must be non-empty');
      assert.ok(p.domainTags.length >= 1 && p.domainTags.length <= 4, 'Domain tags required');
      assert.equal(p.problemLink, `https://prebo.app/stories/${encodeURIComponent(p.storyId)}`);
    }
  });

  it('walks through the full 4-question WhatsApp discovery flow and delivers Top 5 problems', async () => {
    const session = createEmptyWhatsAppSession('whatsapp:+919876543210', 'Aarav', 'simulator');
    const baseUrl = 'https://prebo.app';

    // Greeting -> Question 1
    const t0 = await processWhatsAppTurn(session, 'Hi', MOCK_STORIES, baseUrl);
    assert.equal(t0.session.step, 'ask_problems');
    assert.ok(t0.replyText.includes('Step 1 of 4'));

    // Answer Q1 -> Question 2
    const t1 = await processWhatsAppTurn(t0.session, 'Reducing LLM GPU latency and inference costs', MOCK_STORIES, baseUrl);
    assert.equal(t1.session.step, 'ask_sectors');
    assert.ok(t1.replyText.includes('Step 2 of 4'));

    // Answer Q2 -> Question 3
    const t2 = await processWhatsAppTurn(t1.session, 'AI infrastructure and developer tools', MOCK_STORIES, baseUrl);
    assert.equal(t2.session.step, 'ask_skills');
    assert.ok(t2.replyText.includes('Step 3 of 4'));

    // Answer Q3 -> Question 4
    const t3 = await processWhatsAppTurn(t2.session, 'ML engineering and distributed systems', MOCK_STORIES, baseUrl);
    assert.equal(t3.session.step, 'ask_passions');
    assert.ok(t3.replyText.includes('Step 4 of 4'));

    // Answer Q4 -> Top 5 Personalised Problems
    const t4 = await processWhatsAppTurn(t3.session, 'Building fast AI agent automation', MOCK_STORIES, baseUrl);
    assert.equal(t4.session.step, 'completed');
    assert.equal(t4.matchedProblems?.length, 5);
    assert.equal(t4.matchedProblems?.[0].storyId, 'story-llm-inference-latency');
    assert.ok(t4.replyText.includes('*PREBO | Personalised Top 5 Problems*'));
    assert.ok(t4.replyText.includes('https://prebo.app/stories/story-llm-inference-latency'));

    // Follow-up: reply "1" for deep dive
    const t5 = await processWhatsAppTurn(t4.session, '1', MOCK_STORIES, baseUrl);
    assert.ok(t5.replyText.includes('*PREBO Deep-Dive | #1'));
    assert.ok(t5.replyText.includes('Opportunity Radar'));

    // Restart command resets cleanly to Question 1
    const t6 = await processWhatsAppTurn(t5.session, 'restart', MOCK_STORIES, baseUrl);
    assert.equal(t6.session.step, 'ask_problems');
    assert.equal(t6.session.matchedProblems.length, 0);
  });

  it('formats WhatsApp responses cleanly and escapes TwiML XML safely', () => {
    const matched = matchTopProblemsDeterministic(
      MOCK_STORIES,
      { problems: 'AI', sectors: 'AI', skills: 'ML', passions: 'AI', extractedTags: [] },
      'https://prebo.app',
      5
    );
    const formatted = formatWhatsAppTop5Response('Meera', {
      problems: 'AI',
      sectors: 'AI',
      skills: 'ML',
      passions: 'AI',
      extractedTags: ['ai'],
    }, matched, 'Strong AI systems focus.');

    assert.ok(formatted.includes('*1. '));
    assert.ok(formatted.includes('*5. '));
    assert.ok(formatted.includes('Tags: #'));
    assert.ok(formatted.includes('Link: https://prebo.app/stories/'));

    const twiml = buildTwimlResponse('Check <A & B> "now" & \'fast\'');
    assert.ok(twiml.includes('&lt;A &amp; B&gt; &quot;now&quot; &amp; &apos;fast&apos;'));
    assert.equal(escapeXml('<script>'), '&lt;script&gt;');
  });
});

describe('Gemini Client Quota Circuit Breaker', () => {
  beforeEach(() => {
    resetGeminiQuotaState();
  });

  it('uses active gemini-4-hydrogen model and activates cooldown on 429 RESOURCE_EXHAUSTED', () => {
    assert.equal(GEMINI_TEXT_MODEL, 'gemini-4-hydrogen');
    assert.equal(isGeminiQuotaCoolingDown(), false);

    const quotaErr = {
      status: 429,
      message: '{"error":{"code":429,"status":"RESOURCE_EXHAUSTED","details":[{"retryDelay":"300s"}]}}',
    };
    const isQuota = handleGeminiError('TEST', quotaErr);
    assert.equal(isQuota, true);
    assert.equal(isGeminiQuotaCoolingDown(), true);

    resetGeminiQuotaState();
    assert.equal(isGeminiQuotaCoolingDown(), false);
  });
});
