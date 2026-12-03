import { route, ok, readJson } from '@/server/http';
import { requirePermission, requireCsrf } from '@/server/admin/rbac';
import { anonymiseRegistration } from '@/server/services/adminPrivacy';
import { writeAudit } from '@/server/admin/audit';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = route(async (req, { params }) => {
  requireCsrf(req);
  const session = await requirePermission(req, 'registrations:cancel');
  if (session.admin.role !== 'super_admin') throw new (await import('@/server/errors')).ApiError(403, 'Only Super Admin can delete runner data.');
  const { reason } = z.object({ reason: z.string().trim().min(3).max(500) }).parse(await readJson(req));
  const result = await anonymiseRegistration(params.id);
  await writeAudit({
    req,
    adminId: session.admin.id,
    action: 'registration.anonymise',
    entityType: 'registration',
    entityId: params.id,
    after: result,
    reason,
  });
  return ok(result);
});
