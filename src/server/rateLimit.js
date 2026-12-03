import 'server-only';
import { createHash } from 'node:crypto';
import { ApiError } from './errors';

const hits = new Map();
const redisScript = [
  "local count = redis.call('INCR', KEYS[1])",
  "if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end",
  "return {count, redis.call('PTTL', KEYS[1])}",
].join('\n');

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
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const key = clientKey(req, bucket);
  if (!url || !token) {
    if (process.env.NODE_ENV === 'production') {
      throw new ApiError(503, 'Distributed rate limiting is not configured.');
    }
    enforceMemoryRateLimit(key, limit, windowMs);
    return;
  }

  const redisKey = `rate-limit:${key}`;
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(['EVAL', redisScript, '1', redisKey, String(windowMs)]),
      cache: 'no-store',
    });
  } catch (error) {
    throw new ApiError(503, 'Rate limiting service is unavailable.', error);
  }
  if (!response.ok) throw new ApiError(503, 'Rate limiting service is unavailable.');

  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    throw new ApiError(503, 'Rate limiting service returned an invalid response.', error);
  }
  const count = Number(payload?.result?.[0]);
  if (!Number.isInteger(count) || count < 1) {
    throw new ApiError(503, 'Rate limiting service returned an invalid response.');
  }
  if (count > limit) throw new ApiError(429, 'Too many requests. Please try again in a few minutes.');
}
