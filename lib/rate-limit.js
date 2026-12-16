const buckets = global._rpRateLimitBuckets || new Map();
global._rpRateLimitBuckets = buckets;

export function checkRateLimit(key, { limit = 20, windowMs = 60_000 } = {}) {
  const now = Date.now();
  const entry = buckets.get(key) || [];
  const valid = entry.filter((ts) => now - ts < windowMs);

  if (valid.length >= limit) {
    buckets.set(key, valid);
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - valid[0])) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  valid.push(now);
  buckets.set(key, valid);

  if (buckets.size > 5000) {
    for (const [k, list] of buckets.entries()) {
      if (list.length === 0 || now - list[list.length - 1] > 300_000) {
        buckets.delete(k);
      }
    }
  }

  return { allowed: true, remaining: Math.max(0, limit - valid.length), retryAfterSec: 0 };
}
