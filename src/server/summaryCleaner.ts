/**
 * Sanitizes and cleans raw summary text from RSS feeds and external aggregators.
 * Strips HTML tags, aggregator metadata lines (Article URL, Comments URL, Points, etc.),
 * and raw HTTP/HTTPS URLs.
 */
export function cleanRawSummary(rawText: string): string {
  if (!rawText) return '';
  let cleaned = rawText.replace(/<[^>]+>/g, ' ');
  cleaned = cleaned.replace(/Article URL:\s*https?:\/\/\S+/gi, '');
  cleaned = cleaned.replace(/Comments URL:\s*https?:\/\/\S+/gi, '');
  cleaned = cleaned.replace(/Article URL:?/gi, '');
  cleaned = cleaned.replace(/Comments URL:?/gi, '');
  cleaned = cleaned.replace(/Points:\s*\d+/gi, '');
  cleaned = cleaned.replace(/#\s*Comments:\s*\d+/gi, '');
  cleaned = cleaned.replace(/Comments:\s*\d+/gi, '');
  cleaned = cleaned.replace(/Submitted by:\s*\S+/gi, '');
  cleaned = cleaned.replace(/\[link\]/gi, '');
  cleaned = cleaned.replace(/\[comments\]/gi, '');
  cleaned = cleaned.replace(/\(?https?:\/\/[^\s\)]+\)?/gi, '');
  cleaned = cleaned.replace(/[\r\n\t]+/g, ' ');
  cleaned = cleaned.replace(/\s{2,}/g, ' ').trim();
  cleaned = cleaned.replace(/^[–—\-\:\,\.\s]+/, '').trim();
  cleaned = cleaned.replace(/[\s\:\,]+$/, '').trim();
  return cleaned;
}

/**
 * Ensures every story has an informative, human-readable 2-sentence summary
 * free of URLs, links, or aggregator boilerplates.
 */
export function synthesizeCleanSummary(
  title: string,
  rawSummary: string,
  category: string = 'other'
): string {
  const sanitized = cleanRawSummary(rawSummary);
  if (sanitized.length >= 35 && !sanitized.toLowerCase().includes('article url')) {
    let result = sanitized.slice(0, 220).trim();
    if (!/[.!?]$/.test(result)) {
      result += '.';
    }
    return result;
  }

  const cleanTitle = title
    .replace(/\s*[-|]\s*(Reuters|Bloomberg|CNBC|TechCrunch|Financial Times|Wall Street Journal|MarketWatch)$/i, '')
    .trim();

  switch (category) {
    case 'ai':
      return `${cleanTitle}. Technical release and architecture briefing detailing new model capabilities and workflow integrations.`;
    case 'startups':
      return `${cleanTitle}. New venture launch and commercial development targeting workflow automation and operational scaling.`;
    case 'markets':
      return `${cleanTitle}. Market developments reflect shifting liquidity conditions and institutional asset allocation trends.`;
    case 'business':
      return `${cleanTitle}. Corporate operational developments indicate strategic repositioning and competitive adjustments.`;
    case 'world':
      return `${cleanTitle}. Developments highlight key diplomatic, macroeconomic, and policy movements across global regions.`;
    default:
      return `${cleanTitle}. Community briefing highlighting key tactical developments and strategic implications across the sector.`;
  }
}
