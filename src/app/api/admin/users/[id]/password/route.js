import { route, ok } from '@/server/http';
import { requirePermission, requireCsrf } from '@/server/admin/rbac';
import { resetAdminPassword } from '@/server/services/adminUsers';
import { writeAudit } from '@/server/admin/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = route(async (req, { params }) => {
  requireCsrf(req);
  const session = await requirePermission(req, 'users:manage');
  const result = await resetAdminPassword(params.id);
  await writeAudit({
    req,
    adminId: session.admin.id,
    action: 'admin_user.reset_password',
    entityType: 'admin_user',
    entityId: params.id,
    before: result.before,
    after: result.after,
  });
  return ok({ user: result.after, temporaryPassword: result.temporaryPassword });
});
