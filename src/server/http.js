import 'server-only';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { ApiError } from './errors';
import { enforceRateLimit } from './rateLimit';
import { issuesToErrors } from '@/lib/validation/utils';
import { getRequestId, logStructuredError, logStructuredWarning } from './logger';

export const ok = (data, status = 200) => NextResponse.json({ ok: true, data }, { status });

export function errorResponse(e, requestId) {
  if (e instanceof ZodError) {
    return NextResponse.json({ ok: false, error: 'Please check the highlighted fields.', fieldErrors: issuesToErrors(e.issues) }, { status: 422 });
  }
  if (e instanceof ApiError) {
    if (e.status >= 500) {
      logStructuredError({ requestId, event: 'api.request_failed', status: e.status, code: 'API_ERROR', error: e.details });
    }
    return NextResponse.json({ ok: false, error: e.message }, { status: e.status });
  }
  logStructuredError({ requestId, event: 'api.unhandled_error', error: e });
  return NextResponse.json({ ok: false, error: 'Something went wrong. Please try again.' }, { status: 500 });
}

/** Wraps a route handler: rate-limit + uniform error handling. */
export function route(handler, { bucket, limit = 20, windowMs = 10 * 60 * 1000 } = {}) {
  return async (req, ctx) => {
    const requestId = getRequestId(req);
    const startedAt = Date.now();
    let response;
    try {
      if (bucket) await enforceRateLimit(req, bucket, limit, windowMs);
      response = await handler(req, ctx);
    } catch (e) {
      response = errorResponse(e, requestId);
    }
    response.headers.set('x-request-id', requestId);
    const durationMs = Date.now() - startedAt;
    if (durationMs >= 2500) {
      logStructuredWarning({
        requestId,
        event: 'api.slow_request',
        status: response.status,
        method: req.method,
        durationMs,
      });
    }
    return response;
  };
}

export async function readJson(req) {
  try {
    return await req.json();
  } catch {
    throw new ApiError(400, 'Invalid request body');
  }
}
