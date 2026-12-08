import { Type } from '@google/genai';
import { db, StoryCluster } from './db.js';
import { ExecutiveBriefing, ExecutiveBriefingPillar } from '../types.js';
import { getGeminiClient, GEMINI_TEXT_MODEL, isGeminiQuotaCoolingDown, handleGeminiError } from './geminiClient.js';

let cachedBriefing: { briefing: ExecutiveBriefing; timestamp: number } | null = null;
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

/**
 * Generate high-level heuristic briefing as a robust baseline and fallback.
 */
function generateHeuristicBriefing(stories: StoryCluster[]): ExecutiveBriefing {
  const topStories = [...stories].sort((a, b) => b.importance - a.importance);
  const now = new Date();

  // Find standout stories by category
  const worldStory = topStories.find(s => s.category === 'world') || topStories[0];
  const marketStory = topStories.find(s => s.category === 'markets' || s.category === 'business') || topStories[1] || topStories[0];
  const techStory = topStories.find(s => s.category === 'ai' || s.category === 'startups') || topStories[2] || topStories[0];

  const pillars: ExecutiveBriefingPillar[] = [
    {
      title: 'Geopolitical & Institutional Pressure',
      category: worldStory ? worldStory.category : 'world',
      headline: worldStory ? worldStory.title : 'Global regulatory and institutional restructuring accelerates.',
      strategicImplication: worldStory ? worldStory.why_it_matters : 'Heightened operational scrutiny across cross-border operations and capital flows.',
      urgency: worldStory && worldStory.importance >= 8 ? 'critical' : 'high',
    },
    {
      title: 'Market Capital Realignment',
      category: marketStory ? marketStory.category : 'markets',
      headline: marketStory ? marketStory.title : 'Liquidity redistribution across sovereign and commercial assets.',
      strategicImplication: marketStory ? marketStory.why_it_matters : 'Shifting yield horizons require automated balance-sheet risk adjustments.',
      urgency: marketStory && marketStory.importance >= 8 ? 'high' : 'moderate',
    },
    {
      title: 'AI Compute & Agentic Architecture',
      category: techStory ? techStory.category : 'ai',
      headline: techStory ? techStory.title : 'Enterprise infrastructure transitions toward autonomous agent execution and edge models.',
      strategicImplication: techStory ? techStory.why_it_matters : 'Early adopters gain asymmetric efficiency in continuous workflow automation.',
      urgency: 'high',
    },
  ];

  // Derive market outlook from story sentiments
  const positiveCount = topStories.filter(s => s.sentiment === 'positive').length;
  const negativeCount = topStories.filter(s => s.sentiment === 'negative').length;
  const outlookSentiment =
    positiveCount > negativeCount * 1.5 ? 'bullish' :
    negativeCount > positiveCount * 1.5 ? 'bearish' :
    Math.abs(positiveCount - negativeCount) <= 2 ? 'neutral' : 'divergent';

  const actionableInsights = [
    'Stress-test cross-border operational dependencies against rising sovereign regulatory scrutiny.',
    'Reallocate tech budgets toward autonomous workflow agent pipelines with local telemetry isolation.',
    'Hedge interest-rate and liquidity exposure as institutional portfolios absorb macroeconomic policy shifts.',
  ];

  return {
    id: `briefing-${now.toISOString().split('T')[0]}`,
    date: now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
    headlineSummary: 'Global institutional realignments and tech acceleration demand disciplined capital allocation and agentic infrastructure readiness.',
    executiveSummary: `Analysis of ${stories.length} real-time intelligence feeds reveals strategic divergences between monetary policy tightening and rapid private-sector automation adoption. Decision-makers must prioritize operational agility and defensive collateral management.`,
    strategicPillars: pillars,
    marketOutlook: {
      sentiment: outlookSentiment,
      summary: `Cross-asset sentiment is currently ${outlookSentiment}. Institutional participants are selectively backing high-conviction automation and infrastructure plays while de-risking broad-market exposure.`,
      keyRisk: 'Sudden liquidity tightening or regulatory intervention across sovereign borders.',
    },
    actionableInsights,
    totalStoriesAnalyzed: stories.length,
    generatedWith: 'heuristic-engine',
    generatedAt: now.toISOString(),
  };
}

/**
 * Fetch or generate the AI-powered Executive Briefing.
 * Uses @google/genai with model 'gemini-3.8-flash' when GEMINI_API_KEY is configured,
 * with seamless graceful fallback to the analytical heuristic engine.
 */
export async function getExecutiveDailyBriefing(forceRefresh = false): Promise<ExecutiveBriefing> {
  const now = Date.now();

  if (!forceRefresh && cachedBriefing && now - cachedBriefing.timestamp < CACHE_TTL_MS) {
    return cachedBriefing.briefing;
  }

  const allStories = Array.from(db.stories.values());
  if (allStories.length === 0) {
    const emptyBriefing = generateHeuristicBriefing([]);
    cachedBriefing = { briefing: emptyBriefing, timestamp: now };
    return emptyBriefing;
  }

  // Select top 15 most significant and recent stories for context
  const topStories = [...allStories]
    .sort((a, b) => b.importance - a.importance || new Date(b.published_at).getTime() - new Date(a.published_at).getTime())
    .slice(0, 15);

  const ai = getGeminiClient();

  if (ai && !isGeminiQuotaCoolingDown()) {
    try {
      const storySummaries = topStories.map((s, idx) =>
        `[Item ${idx + 1}] Category: ${s.category.toUpperCase()} | Score: ${s.importance}/10 | Sentiment: ${s.sentiment}\nHeadline: ${s.title}\nSummary: ${s.summary}\nWhy it matters: ${s.why_it_matters}`
      ).join('\n\n');

      const prompt = `Review the following ${topStories.length} curated intelligence items from today's feeds and synthesize a concise, high-value Executive Briefing for leadership:\n\n${storySummaries}`;

      const response = await ai.models.generateContent({
        model: GEMINI_TEXT_MODEL,
        contents: prompt,
        config: {
          systemInstruction: `You are the Principal Intelligence Strategist at PREBO. Your task is to extract clear, high-level strategic intelligence from incoming world news, market shifts, business trends, AI advances, and startup opportunities. Write with crisp executive clarity: authoritative, non-hype, decision-oriented, and structured. Avoid buzzwords.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headlineSummary: {
                type: Type.STRING,
                description: 'A single overarching sentence synthesizing today\'s primary global strategic theme.',
              },
              executiveSummary: {
                type: Type.STRING,
                description: 'A 2-3 sentence strategic executive synthesis explaining macro causes and structural effects.',
              },
              strategicPillars: {
                type: Type.ARRAY,
                description: 'Three key pillars representing the most critical thematic developments.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING, description: 'Short theme title, e.g. "Geopolitical Risk Realignment"' },
                    category: { type: Type.STRING, description: 'world, markets, business, ai, or startups' },
                    headline: { type: Type.STRING, description: 'Core event or development' },
                    strategicImplication: { type: Type.STRING, description: 'What this means for strategy and operations' },
                    urgency: { type: Type.STRING, description: 'critical, high, or moderate' },
                  },
                  required: ['title', 'category', 'headline', 'strategicImplication', 'urgency'],
                },
              },
              marketOutlook: {
                type: Type.OBJECT,
                properties: {
                  sentiment: { type: Type.STRING, description: 'bullish, bearish, neutral, or divergent' },
                  summary: { type: Type.STRING, description: 'Assessment of capital, asset valuations, and risk appetites' },
                  keyRisk: { type: Type.STRING, description: 'The single most pressing downside vulnerability to monitor' },
                },
                required: ['sentiment', 'summary', 'keyRisk'],
              },
              actionableInsights: {
                type: Type.ARRAY,
                description: '3 direct, concrete operational recommendations for founders, executives, and investors.',
                items: { type: Type.STRING },
              },
            },
            required: ['headlineSummary', 'executiveSummary', 'strategicPillars', 'marketOutlook', 'actionableInsights'],
          },
        },
      });

      const text = response.text;
      if (text) {
        const parsed = JSON.parse(text);
        const currentDate = new Date();
        const briefing: ExecutiveBriefing = {
          id: `briefing-${currentDate.toISOString().split('T')[0]}-${now}`,
          date: currentDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
          headlineSummary: parsed.headlineSummary,
          executiveSummary: parsed.executiveSummary,
          strategicPillars: (parsed.strategicPillars || []).map((p: any) => ({
            title: p.title || 'Strategic Development',
            category: (['world', 'markets', 'business', 'ai', 'startups'].includes(p.category) ? p.category : 'business') as any,
            headline: p.headline || '',
            strategicImplication: p.strategicImplication || '',
            urgency: (['critical', 'high', 'moderate'].includes(p.urgency) ? p.urgency : 'high') as any,
          })),
          marketOutlook: {
            sentiment: (['bullish', 'bearish', 'neutral', 'divergent'].includes(parsed.marketOutlook?.sentiment)
              ? parsed.marketOutlook.sentiment
              : 'divergent') as any,
            summary: parsed.marketOutlook?.summary || '',
            keyRisk: parsed.marketOutlook?.keyRisk || '',
          },
          actionableInsights: parsed.actionableInsights || [],
          totalStoriesAnalyzed: allStories.length,
          generatedWith: GEMINI_TEXT_MODEL,
          generatedAt: currentDate.toISOString(),
        };

        cachedBriefing = { briefing, timestamp: now };
        return briefing;
      }
    } catch (err: unknown) {
      handleGeminiError('BRIEFING', err);
    }
  }

  // Fallback to high-quality deterministic heuristic synthesis
  const heuristic = generateHeuristicBriefing(allStories);
  cachedBriefing = { briefing: heuristic, timestamp: now };
  return heuristic;
}
