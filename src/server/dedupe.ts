// Title normalization and Token-Set similarity ratio calculation

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of',
  'with', 'by', 'from', 'up', 'about', 'into', 'over', 'after', 'is', 'are',
  'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does',
  'did', 'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might',
  'must', 'it', 'its', 'this', 'that', 'these', 'those', 'as', 'if', 'per'
]);

function stemWord(word: string): string {
  if (word.length <= 3) return word;
  if (word.endsWith('ing') && word.length > 5) return word.slice(0, -3);
  if (word.endsWith('ed') && word.length > 4) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss') && word.length > 3) return word.slice(0, -1);
  return word;
}

export function normalizeTitle(title: string): string {
  if (!title) return '';
  return title
    .toLowerCase()
    .replace(/\bfed\b/g, 'federal reserve')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractTokens(normalizedTitle: string): Set<string> {
  const words = normalizedTitle.split(' ');
  const tokens = new Set<string>();
  for (const word of words) {
    if (word.length > 2 && !STOP_WORDS.has(word)) {
      tokens.add(stemWord(word));
    }
  }
  return tokens;
}

/**
 * Calculates Token-Set Ratio between two titles.
 * Returns score between 0.0 and 1.0.
 */
export function calculateTokenSetRatio(titleA: string, titleB: string): number {
  const normA = normalizeTitle(titleA);
  const normB = normalizeTitle(titleB);

  if (normA === normB && normA.length > 0) return 1.0;

  const tokensA = extractTokens(normA);
  const tokensB = extractTokens(normB);

  if (tokensA.size === 0 || tokensB.size === 0) return 0.0;

  let matchCount = 0;
  for (const tA of tokensA) {
    for (const tB of tokensB) {
      if (tA === tB || (tA.length > 4 && tB.startsWith(tA)) || (tB.length > 4 && tA.startsWith(tB))) {
        matchCount++;
        break;
      }
    }
  }

  const minTokens = Math.min(tokensA.size, tokensB.size);
  const maxTokens = Math.max(tokensA.size, tokensB.size);

  const overlap = matchCount / minTokens;
  const jaccard = matchCount / (tokensA.size + tokensB.size - matchCount);

  // Blended ratio: high overlap when one is a summarized version of another
  return Number((overlap * 0.75 + jaccard * 0.25).toFixed(3));
}

export function areStoriesDuplicates(
  titleA: string,
  titleB: string,
  urlA: string,
  urlB: string,
  threshold: number = 0.8
): boolean {
  if (urlA && urlB && urlA.trim() === urlB.trim()) {
    return true;
  }
  const ratio = calculateTokenSetRatio(titleA, titleB);
  return ratio >= threshold;
}
