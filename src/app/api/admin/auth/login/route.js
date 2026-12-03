import { NextResponse } from 'next/server';
import { route, readJson } from '@/server/http';
import { loginAdmin } from '@/server/admin/auth';
import { requireCsrf } from '@/server/admin/rbac';
import { adminLoginSchema } from '@/lib/validation/admin';
import { enforceRateLimit } from '@/server/rateLimit';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = route(async (req) => {
  requireCsrf(req);
  const input = z.union([
    adminLoginSchema,
    z.object({
      challengeToken: z.string().min(32).max(128),
      code: z.string().trim().min(6).max(64),
    }),
  ]).parse(await readJson(req));
  if ('challengeToken' in input) await enforceRateLimit(req, 'admin-2fa-verify', 5, 15 * 60 * 1000);
  const result = await loginAdmin(input, req);
  if (result.requiresTotp) {
    return NextResponse.json({ ok: true, data: { requiresTotp: true, challengeToken: result.challengeToken, expiresAt: result.expiresAt } });
  }
  const response = NextResponse.json({ ok: true, data: { signedIn: true, admin: result.admin } });
  response.cookies.set('rem-admin-session', result.token, {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/',
    expires: new Date(result.expiresAt),
  });
  return response;
}, { bucket: 'admin-login', limit: 10, windowMs: 15 * 60 * 1000 });
