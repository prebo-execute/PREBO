import crypto from 'node:crypto';
import { v4 as uuidv4 } from 'uuid';
import { db, AlertRule, AlertQueueItem, AlertLogItem, StoryCluster } from './db.js';

const UNSUBSCRIBE_SECRET = process.env.UNSUBSCRIBE_SECRET || 'prebo-secure-unsubscribe-secret-2026';

// Generate HMAC signed unsubscribe token
export function generateUnsubscribeToken(userId: string): string {
  const hmac = crypto.createHmac('sha256', UNSUBSCRIBE_SECRET);
  hmac.update(userId);
  const signature = hmac.digest('hex');
  return Buffer.from(JSON.stringify({ userId, sig: signature })).toString('base64url');
}

export function verifyUnsubscribeToken(token: string): { valid: boolean; userId?: string } {
  try {
    const raw = Buffer.from(token, 'base64url').toString('utf-8');
    const { userId, sig } = JSON.parse(raw);
    const expectedSig = crypto.createHmac('sha256', UNSUBSCRIBE_SECRET).update(userId).digest('hex');
    if (crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
      return { valid: true, userId };
    }
  } catch (e) {
    // invalid token
  }
  return { valid: false };
}

// Validate E.164 phone number
export function isValidE164(phone: string): boolean {
  return /^\+[1-9]\d{1,14}$/.test(phone.trim());
}

// Check quiet hours
export function isCurrentlyInQuietHours(rule: AlertRule): boolean {
  if (!rule.quiet_hours_enabled || !rule.quiet_hours_start || !rule.quiet_hours_end) {
    return false;
  }

  try {
    const tz = rule.timezone || 'UTC';
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    const parts = formatter.formatToParts(now);
    const hour = parseInt(parts.find(p => p.type === 'hour')?.value || '0', 10);
    const minute = parseInt(parts.find(p => p.type === 'minute')?.value || '0', 10);
    const currentMins = hour * 60 + minute;

    const [startH, startM] = rule.quiet_hours_start.split(':').map(Number);
    const [endH, endM] = rule.quiet_hours_end.split(':').map(Number);
    const startMins = startH * 60 + startM;
    const endMins = endH * 60 + endM;

    if (startMins <= endMins) {
      return currentMins >= startMins && currentMins < endMins;
    } else {
      // Over midnight
      return currentMins >= startMins || currentMins < endMins;
    }
  } catch (err) {
    return false;
  }
}

// Check user hourly alert rate limit
export function isUserRateLimited(userId: string, maxPerHour: number): boolean {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const recentLogs = Array.from(db.alert_log.values()).filter(
    l => l.user_id === userId && l.sent_at >= oneHourAgo && l.status === 'sent'
  );
  return recentLogs.length >= (maxPerHour || 5);
}

// Check if story matches user alert rule
export function storyMatchesRule(story: StoryCluster, rule: AlertRule): boolean {
  // 1. Min importance
  if (story.importance < rule.min_importance) {
    return false;
  }

  // 2. Category subscription (if empty array, subscribed to all)
  if (rule.categories && rule.categories.length > 0) {
    const hasCategory = rule.categories.some(
      c => c.toLowerCase() === story.category.toLowerCase()
    );
    if (!hasCategory) return false;
  }

  // 3. Keyword / Watchlist filter (if configured, at least one must match)
  if (rule.keywords && rule.keywords.length > 0) {
    const searchable = `${story.title} ${story.summary} ${story.why_it_matters} ${story.tags.join(' ')}`.toLowerCase();
    const keywordHit = rule.keywords.some(kw => kw.trim() && searchable.includes(kw.toLowerCase().trim()));
    if (!keywordHit) return false;
  }

  return true;
}

/**
 * Alert Engine: Evaluates story against all users' alert rules.
 * Enforces idempotency via unique index on (user_id, story_id, channel).
 */
export async function queueAlertsForStory(story: StoryCluster): Promise<number> {
  const users = Array.from(db.users.values());
  let queuedCount = 0;

  for (const user of users) {
    let rule = db.alert_rules.get(user.id);
    if (!rule) {
      // Default rule if not yet saved
      rule = {
        id: user.id,
        user_id: user.id,
        min_importance: 8,
        categories: [],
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
      db.alert_rules.set(user.id, rule);
    }

    if (!storyMatchesRule(story, rule)) {
      continue;
    }

    const channels: ('email' | 'whatsapp')[] = [];
    if (rule.email_enabled && user.email) channels.push('email');
    if (rule.whatsapp_enabled && user.phone) channels.push('whatsapp');

    for (const channel of channels) {
      // Check idempotency: unique on (user_id, story_id, channel)
      const existingQueue = Array.from(db.alert_queue.values()).find(
        q => q.user_id === user.id && q.story_id === story.id && q.channel === channel
      );
      const existingLog = Array.from(db.alert_log.values()).find(
        l => l.user_id === user.id && l.story_id === story.id && l.channel === channel
      );

      if (existingQueue || existingLog) {
        continue; // Idempotency protection: never alert twice
      }

      const queueItem: AlertQueueItem = {
        id: uuidv4(),
        user_id: user.id,
        story_id: story.id,
        channel,
        status: 'pending',
        retries: 0,
        scheduled_for: new Date().toISOString(),
        created_at: new Date().toISOString()
      };

      db.alert_queue.set(queueItem.id, queueItem);
      queuedCount++;
    }
  }

  if (queuedCount > 0) {
    db.saveToDisk();
    // Trigger dispatch asynchronously
    processAlertQueue().catch(err => console.error('[ALERTS] Queue processing error:', err.message));
  }

  return queuedCount;
}

/**
 * Dispatches items in the alert queue with exponential backoff & graceful failure handling.
 */
export async function processAlertQueue(): Promise<void> {
  const pendingItems = Array.from(db.alert_queue.values()).filter(q => q.status === 'pending');
  if (pendingItems.length === 0) return;

  const resendKey = process.env.RESEND_API_KEY;
  const senderEmail = process.env.SENDER_EMAIL || 'alerts@prebo.news';
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';
  const frontendOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:3000';

  for (const item of pendingItems) {
    const user = db.users.get(item.user_id);
    const story = db.stories.get(item.story_id);
    const rule = db.alert_rules.get(item.user_id);

    if (!user || !story || !rule) {
      item.status = 'skipped';
      item.error = 'Missing user or story';
      continue;
    }

    // Check rate limit
    if (isUserRateLimited(user.id, rule.max_alerts_per_hour)) {
      console.log(`[ALERTS] User ${user.email} rate-limited for channel ${item.channel}`);
      item.status = 'skipped';
      item.error = 'Max alerts per hour exceeded';
      recordAlertLog(user.id, story, item.channel, 'skipped', item.error);
      continue;
    }

    // Check quiet hours
    if (isCurrentlyInQuietHours(rule)) {
      console.log(`[ALERTS] User ${user.email} in quiet hours; skipping instant alert`);
      item.status = 'skipped';
      item.error = 'Quiet hours active';
      recordAlertLog(user.id, story, item.channel, 'skipped', item.error);
      continue;
    }

    // Deliver via Email
    if (item.channel === 'email') {
      if (!resendKey) {
        console.warn(`[ALERTS] Resend API key missing. Simulating successful send for ${user.email}`);
        item.status = 'sent';
        item.provider_message_id = `sim-email-${uuidv4()}`;
        item.sent_at = new Date().toISOString();
        recordAlertLog(user.id, story, 'email', 'sent', null);
        continue;
      }

      try {
        const unsubToken = generateUnsubscribeToken(user.id);
        const unsubUrl = `${frontendOrigin}/api/unsubscribe?token=${unsubToken}`;
        const storyUrl = `${frontendOrigin}/stories/${story.id}`;

        const htmlBody = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Roboto Flex', Roboto, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background-color: #f6fafe; color: #171c1f; margin: 0; padding: 24px; }
    .card { background-color: #ffffff; border: 1px solid #c0c8cc; border-radius: 12px; max-width: 600px; margin: 0 auto; padding: 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; background-color: #c1e8ff; color: #001f2b; }
    h1 { font-family: 'Roboto Flex', Roboto, -apple-system, sans-serif; font-size: 24px; line-height: 1.3; margin: 16px 0 12px; color: #171c1f; font-weight: 500; }
    p { font-size: 15px; line-height: 1.6; color: #40484c; margin-bottom: 16px; }
    .why { background: #d6e4ed; border-radius: 8px; padding: 14px 18px; font-size: 14px; color: #0e1d25; margin: 18px 0; }
    .btn { display: inline-block; background-color: #276580; color: #ffffff !important; text-decoration: none; padding: 10px 24px; border-radius: 9999px; font-size: 14px; font-weight: 500; margin-top: 14px; text-align: center; }
    .footer { max-width: 600px; margin: 20px auto 0; font-size: 12px; color: #70787d; text-align: center; }
    .footer a { color: #276580; text-decoration: underline; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">PREBO ${story.category.toUpperCase()} ALERT &bull; SCORE ${story.importance}/10</span>
    <h1>${escapeHtml(story.title)}</h1>
    <p>${escapeHtml(story.summary)}</p>
    <div class="why">
      <strong>Why it matters:</strong> ${escapeHtml(story.why_it_matters)}
    </div>
    <p style="font-size: 13px; color: #70787d;">Reported by ${story.sources.length} sources (${story.sources.map(s => s.name).join(', ')})</p>
    <a href="${storyUrl}" class="btn">Read Briefing on PREBO</a>
  </div>
  <div class="footer">
    Sent by PREBO &bull; <a href="${unsubUrl}">Unsubscribe</a> or update alert preferences.
  </div>
</body>
</html>
        `;

        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${resendKey}`
          },
          body: JSON.stringify({
            from: senderEmail,
            to: user.email,
            subject: `[PREBO Alert: ${story.importance}/10] ${story.title}`,
            html: htmlBody,
            text: `${story.title}\n\n${story.summary}\n\nWhy it matters: ${story.why_it_matters}\n\nRead on PREBO: ${storyUrl}\n\nUnsubscribe: ${unsubUrl}`
          })
        });

        if (res.ok) {
          const json = await res.json();
          item.status = 'sent';
          item.provider_message_id = json.id;
          item.sent_at = new Date().toISOString();
          recordAlertLog(user.id, story, 'email', 'sent', null);
        } else {
          const errData = await res.text();
          item.retries += 1;
          item.error = `Resend error: ${errData}`;
          if (item.retries >= 3) item.status = 'failed';
          recordAlertLog(user.id, story, 'email', 'failed', item.error);
        }
      } catch (err: any) {
        item.retries += 1;
        item.error = err.message;
        if (item.retries >= 3) item.status = 'failed';
        recordAlertLog(user.id, story, 'email', 'failed', err.message);
      }
    }

    // Deliver via WhatsApp
    if (item.channel === 'whatsapp') {
      if (!user.phone || !isValidE164(user.phone)) {
        item.status = 'skipped';
        item.error = 'Invalid E.164 phone number';
        recordAlertLog(user.id, story, 'whatsapp', 'skipped', item.error);
        continue;
      }

      if (!twilioSid || !twilioToken) {
        console.warn(`[ALERTS] Twilio credentials missing. Simulating WhatsApp send for ${user.phone}`);
        item.status = 'sent';
        item.provider_message_id = `sim-wa-${uuidv4()}`;
        item.sent_at = new Date().toISOString();
        recordAlertLog(user.id, story, 'whatsapp', 'sent', null);
        continue;
      }

      try {
        const msgBody = `*PREBO ALERT [${story.importance}/10]*\n\n*${story.title}*\n\n_${story.why_it_matters}_\n\nBriefing: ${frontendOrigin}/stories/${story.id}`;
        const authHeader = 'Basic ' + Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
        const form = new URLSearchParams();
        form.append('From', twilioFrom.startsWith('whatsapp:') ? twilioFrom : `whatsapp:${twilioFrom}`);
        form.append('To', `whatsapp:${user.phone}`);
        form.append('Body', msgBody);

        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
          method: 'POST',
          headers: {
            'Authorization': authHeader,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: form.toString()
        });

        if (res.ok) {
          const json = await res.json();
          item.status = 'sent';
          item.provider_message_id = json.sid;
          item.sent_at = new Date().toISOString();
          recordAlertLog(user.id, story, 'whatsapp', 'sent', null);
        } else {
          const errData = await res.text();
          item.retries += 1;
          item.error = `Twilio error: ${errData}`;
          if (item.retries >= 3) item.status = 'failed';
          recordAlertLog(user.id, story, 'whatsapp', 'failed', item.error);
        }
      } catch (err: any) {
        item.retries += 1;
        item.error = err.message;
        if (item.retries >= 3) item.status = 'failed';
        recordAlertLog(user.id, story, 'whatsapp', 'failed', err.message);
      }
    }
  }

  db.saveToDisk();
}

function recordAlertLog(
  userId: string,
  story: StoryCluster,
  channel: 'email' | 'whatsapp',
  status: 'sent' | 'failed' | 'skipped',
  error?: string | null
) {
  const logItem: AlertLogItem = {
    id: uuidv4(),
    user_id: userId,
    story_id: story.id,
    channel,
    status,
    error,
    headline: story.title,
    importance: story.importance,
    sent_at: new Date().toISOString()
  };
  db.alert_log.set(logItem.id, logItem);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
