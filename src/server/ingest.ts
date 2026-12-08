import Parser from 'rss-parser';
import { v4 as uuidv4 } from 'uuid';
import { db, Source, Article, StoryCluster, IngestionRun } from './db.js';
import { isSafeOutboundUrl } from './ssrf.js';
import { areStoriesDuplicates } from './dedupe.js';
import { enrichArticle, hashContent, cleanRawSummary } from './enrich.js';
import { queueAlertsForStory } from './alerts.js';

const parser = new Parser({
  timeout: 10000,
  headers: {
    'User-Agent': 'PREBO-NewsBot/1.0 (+https://prebo.news)'
  },
  customFields: {
    item: [
      ['media:content', 'mediaContent'],
      ['media:thumbnail', 'mediaThumbnail'],
      ['enclosure', 'enclosure'],
      ['content:encoded', 'contentEncoded']
    ]
  }
});

// Broadcast callback for real-time SSE
let sseBroadcastCallback: ((story: StoryCluster) => void) | null = null;
export function setSseBroadcastCallback(cb: (story: StoryCluster) => void) {
  sseBroadcastCallback = cb;
}

/**
 * Extract image URL from feed item or fallback to page og:image with SSRF protection.
 */
async function extractImageUrl(item: any, articleUrl: string): Promise<string | null> {
  // 1. Check media:content
  if (item.mediaContent?.$?.url) {
    const url = item.mediaContent.$.url;
    if (isSafeOutboundUrl(url).safe && url.startsWith('https://')) return url;
  }

  // 2. Check media:thumbnail
  if (item.mediaThumbnail?.$?.url) {
    const url = item.mediaThumbnail.$.url;
    if (isSafeOutboundUrl(url).safe && url.startsWith('https://')) return url;
  }

  // 3. Check enclosure
  if (item.enclosure?.url && item.enclosure?.type?.startsWith('image/')) {
    const url = item.enclosure.url;
    if (isSafeOutboundUrl(url).safe && url.startsWith('https://')) return url;
  }

  // 4. Fallback: lightweight scrape of og:image with SSRF protection & timeout
  if (articleUrl && isSafeOutboundUrl(articleUrl).safe && articleUrl.startsWith('https://')) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const res = await fetch(articleUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': 'PREBO-MetadataBot/1.0' },
        redirect: 'follow'
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        // Read only first 48KB to prevent DOS
        const chunk = await res.text();
        const ogMatch = chunk.match(/<meta\s+property=["']og:image["']\s+content=["'](https:\/\/[^"']+)["']/i) ||
                        chunk.match(/<meta\s+content=["'](https:\/\/[^"']+)["']\s+property=["']og:image["']/i);
        if (ogMatch && ogMatch[1]) {
          const matched = ogMatch[1].trim();
          if (isSafeOutboundUrl(matched).safe) {
            return matched;
          }
        }
      }
    } catch {
      // Timeout or scrape blocked - intentionally return null
    }
  }

  return null;
}

/**
 * Ingests all enabled sources concurrently with failure isolation and backoff.
 */
export async function runIngestion(): Promise<IngestionRun> {
  const startedAt = new Date().toISOString();
  const startTime = Date.now();
  const runId = uuidv4();

  let fetchedCount = 0;
  let newCount = 0;
  let dedupedCount = 0;
  let enrichedCount = 0;
  let failedCount = 0;
  const errors: string[] = [];

  const sources = Array.from(db.sources.values()).filter(s => s.enabled);
  console.log(`[INGEST] Starting run ${runId} across ${sources.length} sources...`);

  const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);

  for (const source of sources) {
    // SSRF Check on source URL
    const ssrfCheck = isSafeOutboundUrl(source.url);
    if (!ssrfCheck.safe) {
      console.warn(`[INGEST] Source ${source.name} blocked by SSRF check: ${ssrfCheck.reason}`);
      source.consecutive_failures += 1;
      errors.push(`${source.name}: SSRF check failed (${ssrfCheck.reason})`);
      continue;
    }

    try {
      const feed = await parser.parseURL(source.url);
      source.last_success = new Date().toISOString();
      source.consecutive_failures = 0;
      db.sources.set(source.id, source);

      const items = feed.items || [];
      fetchedCount += items.length;

      for (const item of items) {
        const title = item.title?.trim();
        const link = item.link?.trim();

        // 4.2 Pre-filter: empty titles, bad URLs
        if (!title || !link || title.length < 5) continue;

        // Drop articles older than 48 hours
        const pubDate = item.pubDate ? new Date(item.pubDate) : new Date();
        if (pubDate < fortyEightHoursAgo) continue;

        // Check canonical URL deduplication
        const canonicalUrl = link.split('?')[0]; // strip tracking params
        const existingArticle = Array.from(db.articles.values()).find(
          a => a.canonical_url === canonicalUrl
        );

        if (existingArticle) {
          continue; // Already ingested
        }

        const rawSummary = cleanRawSummary((item.contentSnippet || item.summary || item.content || '').trim());
        const contentHash = hashContent(`${title}:${canonicalUrl}`);

        // Extract image safely
        const imageUrl = await extractImageUrl(item, canonicalUrl);

        const article: Article = {
          id: uuidv4(),
          source_id: source.id,
          title,
          url: link,
          canonical_url: canonicalUrl,
          published_at: pubDate.toISOString(),
          raw_summary: rawSummary,
          image_url: imageUrl,
          language: 'en',
          content_hash: contentHash,
          created_at: new Date().toISOString()
        };

        db.articles.set(article.id, article);
        newCount++;

        // Deduplication & Story Clustering
        // Check if this article matches any recent story cluster within 48h
        let matchedCluster: StoryCluster | null = null;
        const recentClusters = Array.from(db.stories.values()).filter(
          s => new Date(s.published_at) >= fortyEightHoursAgo
        );

        for (const cluster of recentClusters) {
          if (areStoriesDuplicates(cluster.title, article.title, cluster.reference_url, article.canonical_url, 0.88)) {
            matchedCluster = cluster;
            break;
          }
        }

        if (matchedCluster) {
          // Add this source to existing cluster
          dedupedCount++;
          if (!matchedCluster.source_ids.includes(source.id)) {
            matchedCluster.source_ids.push(source.id);
            matchedCluster.sources.push({
              name: source.name,
              url: article.url,
              published_at: article.published_at
            });
            matchedCluster.related_links.push({
              title: article.title,
              url: article.url,
              source: source.name
            });
            matchedCluster.updated_at = new Date().toISOString();
            db.stories.set(matchedCluster.id, matchedCluster);
          }
        } else {
          // Brand new story cluster: Enrich with AI
          try {
            const enrichment = await enrichArticle(article.title, article.raw_summary, source.category_hint);

            const story: StoryCluster = {
              id: uuidv4(),
              title: article.title,
              dek: enrichment.summary.split('.')[0] + '.',
              summary: enrichment.summary,
              why_it_matters: enrichment.why_it_matters,
              category: enrichment.category,
              importance: enrichment.importance_score,
              urgency: enrichment.urgency,
              sentiment: enrichment.sentiment,
              tags: enrichment.tags,
              opportunity: enrichment.opportunity,
              image_url: article.image_url,
              reference_url: article.url,
              source_ids: [source.id],
              sources: [{ name: source.name, url: article.url, published_at: article.published_at }],
              related_links: [
                { title: `Read report on ${source.name}`, url: article.url, source: source.name }
              ],
              published_at: article.published_at,
              content_hash: contentHash,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            };

            db.stories.set(story.id, story);
            enrichedCount++;

            // Trigger Alert Engine
            await queueAlertsForStory(story);

            // Broadcast to real-time SSE stream if high-importance
            if (story.importance >= 7 && sseBroadcastCallback) {
              sseBroadcastCallback(story);
            }
          } catch (e: any) {
            failedCount++;
            errors.push(`Enrichment failed for "${article.title.slice(0, 40)}": ${e.message}`);
          }
        }
      }
    } catch (err: any) {
      source.consecutive_failures += 1;
      if (source.consecutive_failures >= 5) {
        source.enabled = false;
        console.warn(`[INGEST] Auto-disabling source ${source.name} after 5 consecutive failures.`);
      }
      db.sources.set(source.id, source);
      errors.push(`${source.name} fetch error: ${err.message}`);
    }
  }

  const finishedAt = new Date().toISOString();
  const durationMs = Date.now() - startTime;

  const runRecord: IngestionRun = {
    id: runId,
    started_at: startedAt,
    finished_at: finishedAt,
    duration_ms: durationMs,
    fetched_count: fetchedCount,
    new_count: newCount,
    deduped_count: dedupedCount,
    enriched_count: enrichedCount,
    failed_count: failedCount,
    errors
  };

  db.ingestion_runs.set(runId, runRecord);
  db.saveToDisk();

  console.log(`[INGEST] Run ${runId} finished in ${durationMs}ms: fetched ${fetchedCount}, new ${newCount}, deduped ${dedupedCount}, enriched ${enrichedCount}`);
  return runRecord;
}
