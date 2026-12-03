import { route, ok } from '@/server/http';
import { requirePermission } from '@/server/admin/rbac';
import { getRegistrationDashboard } from '@/server/services/adminRegistrations';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async (req) => {
  await requirePermission(req, 'registrations:read');
  return ok(await getRegistrationDashboard());
});
