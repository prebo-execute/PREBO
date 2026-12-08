import { GoogleGenAI } from '@google/genai';

export const GEMINI_TEXT_MODEL = 'gemini-4-hydrogen';

let sharedClient: GoogleGenAI | null = null;
let cachedApiKey: string | undefined;
let quotaBlockedUntilMs = 0;
let lastQuotaWarningLoggedMs = 0;

/**
 * Returns a configured server-side @google/genai client when GEMINI_API_KEY is available.
 * Never exposes keys to the browser and always sets the required User-Agent header.
 */
export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  if (!sharedClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    sharedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return sharedClient;
}

/**
 * Checks whether background/optional Gemini calls should temporarily skip calling
 * upstream due to a recent 429 RESOURCE_EXHAUSTED quota response.
 */
export function isGeminiQuotaCoolingDown(nowMs: number = Date.now()): boolean {
  return nowMs < quotaBlockedUntilMs;
}

/**
 * Inspects an upstream Gemini error. If it is a 429 / RESOURCE_EXHAUSTED quota error,
 * activates a cooldown period so background workers stop hammering the API and flooding logs.
 */
export function handleGeminiError(context: string, err: unknown, nowMs: number = Date.now()): boolean {
  let message = '';
  let statusCode: number | undefined;
  if (err instanceof Error) {
    message = err.message;
    statusCode = (err as any).status ?? (err as any).code;
  } else if (err && typeof err === 'object') {
    const obj = err as Record<string, unknown>;
    statusCode = typeof obj.status === 'number' ? obj.status : typeof obj.code === 'number' ? obj.code : undefined;
    message = typeof obj.message === 'string' ? obj.message : JSON.stringify(obj);
  } else {
    message = String(err ?? '');
  }

  const isQuotaError =
    statusCode === 429 ||
    message.includes('429') ||
    message.includes('RESOURCE_EXHAUSTED') ||
    message.toLowerCase().includes('quota');

  if (isQuotaError) {
    // Parse retryDelay if provided (e.g. "retryDelay":"58686s" or "retry in 60s"), clamp between 5m and 1h
    const retryMatch = message.match(/retryDelay["']?\s*:\s*["']?(\d+)s/i);
    const parsedSeconds = retryMatch ? parseInt(retryMatch[1], 10) : 900;
    const cooldownSeconds = Math.max(300, Math.min(3600, Number.isFinite(parsedSeconds) ? parsedSeconds : 900));
    quotaBlockedUntilMs = nowMs + cooldownSeconds * 1000;

    // Log at most once every 5 minutes to prevent log storms
    if (nowMs - lastQuotaWarningLoggedMs > 5 * 60 * 1000) {
      lastQuotaWarningLoggedMs = nowMs;
      console.warn(
        `[${context}] Gemini quota limit reached (429). Pausing automated Gemini calls for ${Math.round(cooldownSeconds / 60)}m and using deterministic fallback.`
      );
    }
    return true;
  }

  console.warn(`[${context}] Gemini call failed:`, message.slice(0, 240));
  return false;
}

/**
 * Resets quota cooldown state (primarily for unit testing).
 */
export function resetGeminiQuotaState(): void {
  quotaBlockedUntilMs = 0;
  lastQuotaWarningLoggedMs = 0;
}
