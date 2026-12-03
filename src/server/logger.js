import 'server-only';
import { randomUUID } from 'node:crypto';

const requestIds = new WeakMap();

export function getRequestId(req) {
  if (!req || typeof req !== 'object') return randomUUID();
  const existing = requestIds.get(req);
  if (existing) return existing;
  const requestId = randomUUID();
  requestIds.set(req, requestId);
  return requestId;
}

export function logStructuredError({ requestId, event, code = 'INTERNAL_ERROR', status = 500, provider, error }) {
  console.error(JSON.stringify({
    timestamp: new Date().toISOString(),
    level: 'error',
    event,
    requestId: requestId || randomUUID(),
    status,
    code,
    provider,
    errorType: error?.name || undefined,
  }));
}

export function logStructuredWarning({ requestId, event, status, method, durationMs }) {
  console.warn(JSON.stringify({
    timestamp: new Date().toISOString(),
    level: 'warn',
    event,
    requestId: requestId || randomUUID(),
    status,
    method,
    durationMs,
  }));
}
