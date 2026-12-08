import { Type } from '@google/genai';
import { v4 as uuidv4 } from 'uuid';
import {
  StoryCluster,
  WhatsAppMatchedProblem,
  WhatsAppMessage,
  WhatsAppSession,
  WhatsAppUserProfile,
} from './db.js';
import {
  GEMINI_TEXT_MODEL,
  getGeminiClient,
  handleGeminiError,
  isGeminiQuotaCoolingDown,
} from './geminiClient.js';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'about', 'what',
  'which', 'would', 'could', 'should', 'have', 'been', 'being', 'more', 'most',
  'very', 'also', 'like', 'want', 'work', 'working', 'interested', 'solving',
  'problems', 'challenges', 'sectors', 'industries', 'domains', 'skills', 'fields',
  'passionate', 'explore', 'really', 'looking', 'areas', 'good', 'strong', 'help',
  'using', 'build', 'building', 'make', 'making', 'over', 'some', 'many', 'such',
  'their', 'there', 'where', 'when', 'your', 'our', 'are', 'was', 'were', 'will',
]);

const DOMAIN_SYNONYMS: Record<string, string[]> = {
  ai: ['ai', 'llm', 'genai', 'machine learning', 'ml', 'agent', 'agents', 'model', 'gpu', 'inference', 'chip', 'chips', 'semiconductor', 'nvidia', 'openai', 'gemini', 'neural', 'automation', 'foundation'],
  fintech: ['fintech', 'payments', 'payment', 'upi', 'banking', 'bank', 'credit', 'lending', 'defi', 'crypto', 'treasury', 'wealth', 'rbi', 'sebi', 'financial', 'finance', 'insurtech'],
  startups: ['startup', 'startups', 'founder', 'founders', 'venture', 'vc', 'seed', 'series', 'angel', 'unicorn', 'saas', 'b2b', 'gtm', 'incubator', 'accelerator', 'india', 'indian'],
  markets: ['market', 'markets', 'stocks', 'equity', 'equities', 'macro', 'fed', 'inflation', 'rates', 'bond', 'bonds', 'ipo', 'trading', 'yield', 'gdp', 'currency', 'rupee'],
  business: ['enterprise', 'business', 'revenue', 'margin', 'supply', 'logistics', 'retail', 'commerce', 'ecommerce', 'm&a', 'acquisition', 'enterprise', 'cloud', 'cybersecurity', 'security'],
  climate: ['climate', 'energy', 'solar', 'grid', 'ev', 'battery', 'batteries', 'carbon', 'green', 'clean', 'power', 'renewable', 'sustainability'],
  healthcare: ['health', 'healthcare', 'biotech', 'pharma', 'medical', 'clinical', 'diagnostics', 'hospital', 'longevity'],
  policy: ['policy', 'regulation', 'regulatory', 'antitrust', 'compliance', 'tariff', 'tariffs', 'geopolitics', 'trade', 'privacy', 'governance'],
};

const CATEGORY_BOOST_TERMS: Record<string, string[]> = {
  ai: ['ai', 'ml', 'llm', 'agent', 'gpu', 'chip', 'compute', 'deep tech', 'automation', 'software', 'developer', 'devtools'],
  startups: ['startup', 'founder', 'vc', 'venture', 'seed', 'angel', 'saas', 'b2b', 'india', 'growth', 'product'],
  markets: ['market', 'finance', 'fintech', 'macro', 'trading', 'invest', 'investor', 'capital', 'stocks', 'ipo', 'rates', 'crypto'],
  business: ['enterprise', 'business', 'operations', 'supply', 'cloud', 'cybersecurity', 'commerce', 'retail', 'b2b', 'logistics'],
  world: ['policy', 'regulation', 'climate', 'energy', 'geopolitics', 'trade', 'tariff', 'global', 'government', 'infrastructure'],
};

export const DISCOVERY_PROMPTS = {
  welcomeAndQ1: (displayName: string) =>
    `*PREBO | AI Problem Discovery*\n\nWelcome${displayName ? `, ${displayName}` : ''}! I'll match you with the *Top 5 live problems & opportunities* on PREBO tailored to your background.\n\n*Step 1 of 4 — Problems to Solve*\nWhat types of problems or challenges are you most interested in solving?\n_(e.g. B2B payment friction, enterprise AI latency, supply-chain bottlenecks, or early-stage distribution gaps)_`,

  q2Sectors:
    `Got it — great focus.\n\n*Step 2 of 4 — Sectors & Domains*\nWhich sectors, industries, or domains are you most interested in?\n_(e.g. Indian FinTech, AI Infrastructure, Enterprise SaaS, Climate & Energy, Capital Markets, or Healthcare)_`,

  q3Skills:
    `Noted.\n\n*Step 3 of 4 — Skills & Expertise*\nWhat subjects, skills, or professional fields are you strongest in?\n_(e.g. full-stack engineering, ML/LLMs, product strategy, angel investing, growth, or regulatory compliance)_`,

  q4Passions:
    `Almost done!\n\n*Step 4 of 4 — Passions & Exploration*\nWhat areas of work are you genuinely passionate about or eager to explore next?\n_(e.g. building developer tools, founding a seed-stage company, deep-tech research, or backing operators)_`,
};

export function normalizeBaseUrl(rawUrl?: string): string {
  const fallback = process.env.FRONTEND_ORIGIN || 'http://localhost:3000';
  const target = (rawUrl || fallback).trim().replace(/\/+$/, '');
  return target || 'http://localhost:3000';
}

export function createEmptyWhatsAppSession(
  phone: string,
  displayName: string = 'Founder',
  channel: 'simulator' | 'twilio' | 'meta' = 'simulator',
  sessionId?: string
): WhatsAppSession {
  const now = new Date().toISOString();
  return {
    id: sessionId || uuidv4(),
    phone: phone.trim() || 'whatsapp:+919876543210',
    displayName: displayName.trim() || 'Founder',
    channel,
    step: 'welcome',
    profile: {
      problems: '',
      sectors: '',
      skills: '',
      passions: '',
      extractedTags: [],
    },
    messages: [],
    matchedProblems: [],
    created_at: now,
    updated_at: now,
  };
}

export function extractProfileKeywords(profile: WhatsAppUserProfile): string[] {
  const combined = [profile.problems, profile.sectors, profile.skills, profile.passions]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (!combined.trim()) return [];

  const tokens = combined
    .replace(/[^a-z0-9+#&/\-\s]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

  const expanded = new Set<string>(tokens);

  for (const [domain, synonyms] of Object.entries(DOMAIN_SYNONYMS)) {
    if (synonyms.some((syn) => combined.includes(syn))) {
      expanded.add(domain);
      for (const syn of synonyms.slice(0, 6)) {
        expanded.add(syn);
      }
    }
  }

  return Array.from(expanded).slice(0, 32);
}

function buildStorySearchCorpus(story: StoryCluster): string {
  return [
    story.title,
    story.dek,
    story.summary,
    story.why_it_matters,
    story.category,
    ...(story.tags || []),
    story.opportunity?.type || '',
    story.opportunity?.idea || '',
  ]
    .join(' ')
    .toLowerCase();
}

export function scoreStoryForProfile(
  story: StoryCluster,
  profile: WhatsAppUserProfile
): { score: number; matchedTerms: string[]; reason: string } {
  const keywords = extractProfileKeywords(profile);
  const corpus = buildStorySearchCorpus(story);
  const titleLower = story.title.toLowerCase();
  const tagsLower = (story.tags || []).map((t) => t.toLowerCase());
  const oppLower = (story.opportunity?.idea || '').toLowerCase();
  const profileLower = `${profile.problems} ${profile.sectors} ${profile.skills} ${profile.passions}`.toLowerCase();

  let score = story.importance * 1.4; // Quality baseline (1.4 - 14)
  if (story.opportunity) {
    score += 3 + (story.opportunity.confidence || 0.5) * 4;
  }

  const matchedTerms: string[] = [];

  for (const kw of keywords) {
    if (kw.length < 2) continue;
    let termHit = false;
    if (titleLower.includes(kw)) {
      score += 7;
      termHit = true;
    }
    if (tagsLower.some((t) => t.includes(kw) || kw.includes(t))) {
      score += 6;
      termHit = true;
    }
    if (oppLower.includes(kw)) {
      score += 5;
      termHit = true;
    }
    if (!termHit && corpus.includes(kw)) {
      score += 2.5;
      termHit = true;
    }
    if (termHit && !matchedTerms.includes(kw)) {
      matchedTerms.push(kw);
    }
  }

  // Category alignment boost
  const catTerms = CATEGORY_BOOST_TERMS[story.category] || [];
  const catHits = catTerms.filter((t) => profileLower.includes(t));
  if (catHits.length > 0) {
    score += Math.min(12, catHits.length * 4);
    for (const hit of catHits) {
      if (!matchedTerms.includes(hit)) matchedTerms.push(hit);
    }
  }

  // Recency mild tiebreaker (within 72h)
  const ageHours = Math.max(0, (Date.now() - new Date(story.published_at).getTime()) / 3600000);
  if (ageHours < 72) {
    score += Math.max(0, 3 - ageHours / 24);
  }

  const topMatches = matchedTerms.slice(0, 3);
  const reason =
    topMatches.length > 0
      ? `Matches your focus on ${topMatches.join(', ')} (${story.category.toUpperCase()}).`
      : `High-signal ${story.category.toUpperCase()} challenge ranked ${story.importance}/10 on PREBO.`;

  return {
    score: Number(score.toFixed(2)),
    matchedTerms: topMatches,
    reason,
  };
}

function buildCleanDomainTags(story: StoryCluster, matchedTerms: string[]): string[] {
  const tags: string[] = [];
  const pushTag = (raw: string) => {
    const cleaned = raw.trim().replace(/^#+/, '');
    if (!cleaned || cleaned.length > 26) return;
    if (!tags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      tags.push(cleaned);
    }
  };

  const categoryLabelMap: Record<string, string> = {
    ai: 'AI & DeepTech',
    startups: 'Startups & VC',
    markets: 'Capital Markets',
    business: 'Enterprise',
    world: 'Policy & Macro',
    other: 'Emerging Tech',
  };
  pushTag(categoryLabelMap[story.category] || story.category);

  for (const tag of story.tags || []) {
    pushTag(tag);
  }
  if (story.opportunity?.type) {
    pushTag(story.opportunity.type.replace(/_/g, ' '));
  }
  for (const term of matchedTerms) {
    if (term.length >= 3) {
      pushTag(term.charAt(0).toUpperCase() + term.slice(1));
    }
  }

  return tags.slice(0, 4);
}

function buildBriefDescription(story: StoryCluster): string {
  const base = (story.summary || story.dek || '').trim();
  const angle = story.opportunity?.idea?.trim() || story.why_it_matters?.trim() || '';
  const combined = angle && !base.toLowerCase().includes(angle.toLowerCase().slice(0, 24))
    ? `${base} Challenge: ${angle}`
    : base;

  if (combined.length <= 220) return combined;
  return combined.slice(0, 217).replace(/\s+\S*$/, '') + '...';
}

export function matchTopProblemsDeterministic(
  stories: StoryCluster[],
  profile: WhatsAppUserProfile,
  baseUrl: string,
  limit: number = 5
): WhatsAppMatchedProblem[] {
  const cleanBase = normalizeBaseUrl(baseUrl);
  const scored = stories.map((story) => {
    const result = scoreStoryForProfile(story, profile);
    return { story, ...result };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.story.importance !== a.story.importance) return b.story.importance - a.story.importance;
    return new Date(b.story.published_at).getTime() - new Date(a.story.published_at).getTime();
  });

  const maxScore = Math.max(1, scored[0]?.score || 1);
  return scored.slice(0, limit).map((item, idx) => {
    const normalizedRelevance = Math.min(
      99,
      Math.max(68, Math.round((item.score / maxScore) * 96) - idx)
    );
    return {
      storyId: item.story.id,
      title: item.story.title,
      briefDescription: buildBriefDescription(item.story),
      domainTags: buildCleanDomainTags(item.story, item.matchedTerms),
      problemLink: `${cleanBase}/stories/${encodeURIComponent(item.story.id)}`,
      category: item.story.category,
      importance: item.story.importance,
      relevanceScore: normalizedRelevance,
      matchReason: item.reason,
      sources: (item.story.sources || []).map((s) => s.name).filter(Boolean).slice(0, 3),
    };
  });
}

export async function matchTopProblemsWithAI(
  stories: StoryCluster[],
  profile: WhatsAppUserProfile,
  baseUrl: string
): Promise<{
  problems: WhatsAppMatchedProblem[];
  aiSummary: string;
  poweredByAI: boolean;
}> {
  const cleanBase = normalizeBaseUrl(baseUrl);
  const deterministicTop = matchTopProblemsDeterministic(stories, profile, cleanBase, 15);
  const fallbackTop5 = deterministicTop.slice(0, 5);

  const defaultSummary = `Matched for your focus on ${profile.sectors || 'high-impact domains'} using your strengths in ${profile.skills || 'strategy & execution'}.`;

  if (fallbackTop5.length === 0) {
    return {
      problems: [],
      aiSummary: defaultSummary,
      poweredByAI: false,
    };
  }

  const ai = getGeminiClient();
  if (!ai || isGeminiQuotaCoolingDown()) {
    return {
      problems: fallbackTop5,
      aiSummary: defaultSummary,
      poweredByAI: false,
    };
  }

  const storyById = new Map(stories.map((s) => [s.id, s]));
  const catalogContext = deterministicTop.map((candidate) => {
    const raw = storyById.get(candidate.storyId);
    return {
      storyId: candidate.storyId,
      title: candidate.title,
      category: candidate.category,
      importance: candidate.importance,
      summary: raw?.summary || candidate.briefDescription,
      whyItMatters: raw?.why_it_matters || '',
      opportunityIdea: raw?.opportunity?.idea || '',
      tags: raw?.tags || candidate.domainTags,
    };
  });

  const prompt = `You are the PREBO AI Problem-Matching Concierge for WhatsApp.
Analyze the user's discovery answers and select the TOP 5 most relevant problems from the provided PREBO catalog.

USER DISCOVERY PROFILE:
1. Problems / challenges they want to solve: ${profile.problems}
2. Sectors / industries / domains of interest: ${profile.sectors}
3. Subjects / skills / professional strengths: ${profile.skills}
4. Passions / areas they want to explore: ${profile.passions}

PREBO PROBLEM CATALOG (select EXACTLY 5 unique storyIds from this list only):
${JSON.stringify(catalogContext, null, 2)}

Instructions:
- Rank the 5 problems from strongest match (#1) to #5.
- Rewrite each title only slightly if needed to highlight the core problem clearly (keep it recognizable and concise, under 95 chars).
- Write a crisp 1-2 sentence briefDescription explaining the real-world problem and challenge involved (under 210 chars).
- Provide 3-4 concise domainTags (e.g. "FinTech", "AI Infrastructure", "Enterprise SaaS").
- Provide a 1-sentence matchReason explaining why it fits this specific user's skills & passions.
- Provide a 1-sentence profileInsight summarizing what makes this user's profile unique.
- Use ONLY storyIds present in the catalog above.`;

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_TEXT_MODEL,
      contents: prompt,
      config: {
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            profileInsight: { type: Type.STRING },
            matches: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  storyId: { type: Type.STRING },
                  title: { type: Type.STRING },
                  briefDescription: { type: Type.STRING },
                  domainTags: { type: Type.ARRAY, items: { type: Type.STRING } },
                  matchReason: { type: Type.STRING },
                  relevanceScore: { type: Type.INTEGER },
                },
                required: ['storyId', 'title', 'briefDescription', 'domainTags', 'matchReason', 'relevanceScore'],
              },
            },
          },
          required: ['profileInsight', 'matches'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    const rawMatches: any[] = Array.isArray(parsed.matches) ? parsed.matches : [];
    const seen = new Set<string>();
    const validated: WhatsAppMatchedProblem[] = [];

    for (const m of rawMatches) {
      if (!m || typeof m.storyId !== 'string' || seen.has(m.storyId)) continue;
      const sourceStory = storyById.get(m.storyId);
      if (!sourceStory) continue;
      seen.add(m.storyId);

      const cleanTags = Array.isArray(m.domainTags)
        ? m.domainTags.map((t: any) => String(t).trim()).filter(Boolean).slice(0, 4)
        : buildCleanDomainTags(sourceStory, []);

      validated.push({
        storyId: sourceStory.id,
        title: String(m.title || sourceStory.title).trim().slice(0, 120),
        briefDescription: String(m.briefDescription || buildBriefDescription(sourceStory)).trim().slice(0, 240),
        domainTags: cleanTags.length > 0 ? cleanTags : buildCleanDomainTags(sourceStory, []),
        problemLink: `${cleanBase}/stories/${encodeURIComponent(sourceStory.id)}`,
        category: sourceStory.category,
        importance: sourceStory.importance,
        relevanceScore: Math.max(70, Math.min(99, Number(m.relevanceScore) || 90)),
        matchReason: String(m.matchReason || '').trim() || `Aligns with your ${profile.sectors || sourceStory.category} profile.`,
        sources: (sourceStory.sources || []).map((s) => s.name).filter(Boolean).slice(0, 3),
      });

      if (validated.length >= 5) break;
    }

    // Pad from deterministicTop if AI returned fewer than 5 valid catalog items
    for (const fallback of fallbackTop5) {
      if (validated.length >= 5) break;
      if (!seen.has(fallback.storyId)) {
        seen.add(fallback.storyId);
        validated.push(fallback);
      }
    }

    return {
      problems: validated.slice(0, 5),
      aiSummary: String(parsed.profileInsight || defaultSummary).trim(),
      poweredByAI: true,
    };
  } catch (err: any) {
    handleGeminiError('WHATSAPP-AI', err);
    return {
      problems: fallbackTop5,
      aiSummary: defaultSummary,
      poweredByAI: false,
    };
  }
}

export function formatWhatsAppTop5Response(
  displayName: string,
  profile: WhatsAppUserProfile,
  problems: WhatsAppMatchedProblem[],
  aiSummary: string
): string {
  const header = `*PREBO | Personalised Top 5 Problems*\nHello ${displayName || 'there'} — based on your profile:\n_${aiSummary}_`;

  if (problems.length === 0) {
    return `${header}\n\nWe are currently refreshing our problem intelligence feed. Please type *"restart"* in a moment to re-run your personalised match.`;
  }

  const blocks = problems.slice(0, 5).map((p, idx) => {
    const tagsFormatted = p.domainTags.map((t) => `#${t.replace(/\s+/g, '')}`).join('  ');
    const sourcesLine = p.sources.length > 0 ? `\nSources: ${p.sources.join(', ')}` : '';
    return [
      `*${idx + 1}. ${p.title}* (${p.relevanceScore}% match)`,
      `${p.briefDescription}`,
      `Tags: ${tagsFormatted}${sourcesLine}`,
      `Link: ${p.problemLink}`,
    ].join('\n');
  });

  const footer = [
    `────────────────────`,
    `Reply with *1–5* for an Opportunity Radar deep-dive on any problem, or reply *"restart"* to explore a new domain.`,
    `— *PREBO Intelligence*`,
  ].join('\n');

  return `${header}\n\n${blocks.join('\n\n')}\n\n${footer}`;
}

export function formatProblemDeepDive(
  index: number,
  problem: WhatsAppMatchedProblem,
  story?: StoryCluster
): string {
  const lines = [
    `*PREBO Deep-Dive | #${index} ${problem.title}*`,
    ``,
    `*The Challenge:* ${problem.briefDescription}`,
  ];

  if (story?.why_it_matters) {
    lines.push(``, `*Why It Matters:* ${story.why_it_matters}`);
  }
  if (story?.opportunity?.idea) {
    lines.push(
      ``,
      `*Opportunity Radar (${story.opportunity.type.replace(/_/g, ' ')}):* ${story.opportunity.idea}`
    );
  }
  if (problem.matchReason) {
    lines.push(``, `*Why This Fits You:* ${problem.matchReason}`);
  }
  lines.push(
    ``,
    `*Domain Tags:* ${problem.domainTags.join(' • ')}`,
    `*Sources:* ${problem.sources.length > 0 ? problem.sources.join(', ') : 'PREBO Verified Feeds'}`,
    `*Problem Link:* ${problem.problemLink}`,
    ``,
    `_Reply with another number (1–5) or type "restart" for a new personalised discovery._`
  );

  return lines.join('\n');
}

export function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildTwimlResponse(message: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<Response>\n  <Message>${escapeXml(message)}</Message>\n</Response>`;
}

export async function processWhatsAppTurn(
  session: WhatsAppSession,
  incomingText: string,
  stories: StoryCluster[],
  baseUrl: string
): Promise<{
  replyText: string;
  session: WhatsAppSession;
  matchedProblems?: WhatsAppMatchedProblem[];
  poweredByAI?: boolean;
}> {
  const text = incomingText.replace(/<[^>]*>?/gm, '').trim();
  const lower = text.toLowerCase();
  const now = new Date().toISOString();

  const userMsg: WhatsAppMessage = {
    id: uuidv4(),
    role: 'user',
    body: text,
    timestamp: now,
  };
  session.messages.push(userMsg);

  const isResetCommand = ['restart', 'reset', 'new', 'start over', '/start', 'menu'].includes(lower);
  if (isResetCommand) {
    session.step = 'ask_problems';
    session.profile = {
      problems: '',
      sectors: '',
      skills: '',
      passions: '',
      extractedTags: [],
    };
    session.matchedProblems = [];
    const replyText = DISCOVERY_PROMPTS.welcomeAndQ1(session.displayName);
    session.messages.push({
      id: uuidv4(),
      role: 'assistant',
      body: replyText,
      timestamp: new Date().toISOString(),
    });
    session.updated_at = new Date().toISOString();
    return { replyText, session };
  }

  let replyText = '';
  let matchedProblems: WhatsAppMatchedProblem[] | undefined;
  let poweredByAI: boolean | undefined;

  if (session.step === 'welcome') {
    session.step = 'ask_problems';
    replyText = DISCOVERY_PROMPTS.welcomeAndQ1(session.displayName);
  } else if (session.step === 'ask_problems') {
    session.profile.problems = text;
    session.profile.extractedTags = extractProfileKeywords(session.profile).slice(0, 12);
    session.step = 'ask_sectors';
    replyText = DISCOVERY_PROMPTS.q2Sectors;
  } else if (session.step === 'ask_sectors') {
    session.profile.sectors = text;
    session.profile.extractedTags = extractProfileKeywords(session.profile).slice(0, 12);
    session.step = 'ask_skills';
    replyText = DISCOVERY_PROMPTS.q3Skills;
  } else if (session.step === 'ask_skills') {
    session.profile.skills = text;
    session.profile.extractedTags = extractProfileKeywords(session.profile).slice(0, 12);
    session.step = 'ask_passions';
    replyText = DISCOVERY_PROMPTS.q4Passions;
  } else if (session.step === 'ask_passions') {
    session.profile.passions = text;
    session.profile.extractedTags = extractProfileKeywords(session.profile).slice(0, 12);

    const matchResult = await matchTopProblemsWithAI(stories, session.profile, baseUrl);
    session.profile.summary = matchResult.aiSummary;
    session.matchedProblems = matchResult.problems;
    session.poweredByAI = matchResult.poweredByAI;
    session.step = 'completed';

    matchedProblems = matchResult.problems;
    poweredByAI = matchResult.poweredByAI;
    replyText = formatWhatsAppTop5Response(
      session.displayName,
      session.profile,
      matchResult.problems,
      matchResult.aiSummary
    );
  } else {
    // Completed state: handle 1-5 deep dive or treat free-text as a refined query
    const numMatch = lower.match(/^#?([1-5])$/);
    if (numMatch && session.matchedProblems.length > 0) {
      const idx = parseInt(numMatch[1], 10);
      const chosen = session.matchedProblems[idx - 1];
      if (chosen) {
        const story = stories.find((s) => s.id === chosen.storyId);
        replyText = formatProblemDeepDive(idx, chosen, story);
      } else {
        replyText = `Please reply with a number between *1* and *${session.matchedProblems.length}*, or type *"restart"* for a new discovery.`;
      }
    } else {
      // Refine existing profile with the follow-up message and re-match Top 5
      session.profile.passions = `${session.profile.passions}; ${text}`.slice(0, 500);
      session.profile.extractedTags = extractProfileKeywords(session.profile).slice(0, 12);
      const matchResult = await matchTopProblemsWithAI(stories, session.profile, baseUrl);
      session.profile.summary = matchResult.aiSummary;
      session.matchedProblems = matchResult.problems;
      session.poweredByAI = matchResult.poweredByAI;
      matchedProblems = matchResult.problems;
      poweredByAI = matchResult.poweredByAI;
      replyText = formatWhatsAppTop5Response(
        session.displayName,
        session.profile,
        matchResult.problems,
        matchResult.aiSummary
      );
    }
  }

  session.messages.push({
    id: uuidv4(),
    role: 'assistant',
    body: replyText,
    timestamp: new Date().toISOString(),
    matchedProblems,
  });

  // Cap conversation memory at 40 messages per session
  if (session.messages.length > 40) {
    session.messages = session.messages.slice(-40);
  }
  session.updated_at = new Date().toISOString();

  return { replyText, session, matchedProblems, poweredByAI };
}
