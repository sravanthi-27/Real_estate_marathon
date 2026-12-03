import { route, ok } from '@/server/http';
import { requirePermission } from '@/server/admin/rbac';
import { listAdminRegistrations } from '@/server/services/adminRegistrations';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async (req) => {
  await requirePermission(req, 'registrations:read');
  const p = new URL(req.url).searchParams;
  return ok(await listAdminRegistrations(Object.fromEntries(p)));
});
