import { NextResponse } from 'next/server';
import { route } from '@/server/http';
import { logoutAdmin } from '@/server/admin/auth';
import { requireCsrf, requirePermission } from '@/server/admin/rbac';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = route(async (req) => {
  requireCsrf(req);
  await requirePermission(req, 'self:read');
  await logoutAdmin(req.cookies.get('rem-admin-session')?.value);
  const response = NextResponse.json({ ok: true, data: { signedOut: true } });
  response.cookies.set('rem-admin-session', '', {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });
  return response;
});
