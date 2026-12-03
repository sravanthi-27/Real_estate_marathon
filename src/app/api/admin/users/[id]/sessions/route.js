import { route, ok } from '@/server/http';
import { requirePermission, requireCsrf } from '@/server/admin/rbac';
import { forceLogoutAdmin } from '@/server/services/adminUsers';
import { writeAudit } from '@/server/admin/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const DELETE = route(async (req, { params }) => {
  requireCsrf(req);
  const session = await requirePermission(req, 'users:manage');
  await forceLogoutAdmin(params.id);
  await writeAudit({ req, adminId: session.admin.id, action: 'admin_user.force_logout', entityType: 'admin_user', entityId: params.id });
  return ok({ signedOut: true });
});
