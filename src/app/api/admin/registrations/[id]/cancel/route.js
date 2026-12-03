import { route, ok, readJson } from '@/server/http';
import { requirePermission, requireCsrf } from '@/server/admin/rbac';
import { cancelAdminRegistration } from '@/server/services/adminRegistrations';
import { registrationAuditSnapshot, writeAudit } from '@/server/admin/audit';
import { getRequestId } from '@/server/logger';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = route(async (req, { params }) => {
  requireCsrf(req);
  const session = await requirePermission(req, 'registrations:cancel');
  const { reason } = z.object({ reason: z.string().trim().min(3).max(500) }).parse(await readJson(req));
  const result = await cancelAdminRegistration(params.id, reason, session.admin.id, getRequestId(req));
  await writeAudit({
    req,
    adminId: session.admin.id,
    action: 'registration.cancel',
    entityType: 'registration',
    entityId: params.id,
    before: registrationAuditSnapshot(result.before),
    after: registrationAuditSnapshot(result.after),
    reason,
  });
  return ok({ ...result.after, emailStatus: result.emailStatus });
});
