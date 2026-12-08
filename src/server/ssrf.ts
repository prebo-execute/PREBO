import { URL } from 'node:url';

// SSRF Protection: Blocks private IP ranges, local addresses, and non-http(s) protocols
const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  '169.254.169.254', // AWS/GCP metadata
  'metadata.google.internal',
  'metadata',
]);

const PRIVATE_IP_REGEX = /^(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|127\.\d{1,3}\.\d{1,3}\.\d{1,3}|169\.254\.\d{1,3}\.\d{1,3})$/;

export function isSafeOutboundUrl(rawUrl: string): { safe: boolean; reason?: string } {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { safe: false, reason: 'Empty or invalid URL' };
  }

  try {
    const parsed = new URL(rawUrl.trim());

    // Protocol check
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { safe: false, reason: `Unsupported protocol ${parsed.protocol}` };
    }

    const hostname = parsed.hostname.toLowerCase();

    // Blocked hostnames check
    if (BLOCKED_HOSTNAMES.has(hostname) || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
      return { safe: false, reason: 'Target hostname is in restricted local namespace' };
    }

    // IP address checks
    if (PRIVATE_IP_REGEX.test(hostname)) {
      return { safe: false, reason: 'Target resolves to private or loopback IP range' };
    }

    return { safe: true };
  } catch (err) {
    return { safe: false, reason: 'Malformed URL' };
  }
}
