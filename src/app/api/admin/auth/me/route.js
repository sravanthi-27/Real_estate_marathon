import { route, ok } from '@/server/http';
import { requirePermission } from '@/server/admin/rbac';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async (req) => {
  const session = await requirePermission(req, 'self:read');
  return ok({ signedIn: true, admin: session.admin });
});
