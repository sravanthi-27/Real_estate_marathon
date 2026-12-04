import 'server-only';
import { createHash } from 'node:crypto';
import { ApiError } from './errors';
import { getAdminClient } from './supabase';

const hits = new Map();

export function getClientIp(req) {
  const fwd = req.headers.get('x-forwarded-for');
  return (fwd ? fwd.split(',')[0].trim() : req.headers.get('x-real-ip')) || 'unknown';
}

function clientKey(req, bucket) {
  const ipHash = createHash('sha256').update(getClientIp(req)).digest('hex');
  return `${bucket}:${ipHash}`;
}

function enforceMemoryRateLimit(key, limit, windowMs) {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.reset <= now) {
    hits.set(key, { count: 1, reset: now + windowMs });
  } else {
    entry.count += 1;
    if (entry.count > limit) throw new ApiError(429, 'Too many requests. Please try again in a few minutes.');
  }
  if (hits.size > 5000) {
    for (const [currentKey, value] of hits) if (value.reset <= now) hits.delete(currentKey);
  }
}

export async function enforceRateLimit(req, bucket, limit, windowMs) {
  const key = clientKey(req, bucket);
  if (process.env.NODE_ENV !== 'production') {
    enforceMemoryRateLimit(key, limit, windowMs);
    return;
  }

  const { data: count, error } = await getAdminClient().rpc('consume_api_rate_limit', {
    p_key: key,
    p_window_ms: windowMs,
  });
  if (error) throw new ApiError(503, 'Rate limiting service is unavailable.', error);
  if (!Number.isInteger(count) || count < 1) {
    throw new ApiError(503, 'Rate limiting service returned an invalid response.');
  }
  if (count > limit) throw new ApiError(429, 'Too many requests. Please try again in a few minutes.');
}
