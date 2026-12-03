import { route, ok } from '@/server/http';
import { getAdminSession } from '@/server/admin/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async (req) => {
  const token = req.cookies.get('rem-admin-session')?.value;
  const session = await getAdminSession(token);
  if (!session) return ok({ signedIn: false }, 401);
  return ok({ signedIn: true, admin: session.admin });
});
