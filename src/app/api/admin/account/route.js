import { route, ok, readJson } from '@/server/http';
import { requirePermission, requireCsrf } from '@/server/admin/rbac';
import { changeOwnPassword, listOwnSessions } from '@/server/services/adminUsers';
import { writeAudit } from '@/server/admin/audit';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async (req) => {
  const session = await requirePermission(req, 'checkin');
  const sessions = await listOwnSessions(session.admin.id);
  return ok({
    sessions,
    security: {
      role: session.admin.role,
      mustChangePassword: session.admin.mustChangePassword,
      totpConfirmed: session.admin.totpConfirmed,
      requiresTotp: session.admin.role === 'super_admin' && !session.admin.totpConfirmed,
    },
  });
});

export const PATCH = route(async (req) => {
  requireCsrf(req);
  const session = await requirePermission(req, 'checkin');
  const input = z.object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(12).max(128),
  }).parse(await readJson(req));
  await changeOwnPassword(session.admin.id, input.currentPassword, input.newPassword, session.sessionId);
  await writeAudit({ req, adminId: session.admin.id, action: 'admin_account.password_change', entityType: 'admin_user', entityId: session.admin.id });
  return ok({ changed: true });
});
