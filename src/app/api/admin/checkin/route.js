import { route, ok, readJson } from '@/server/http';
import { requirePermission, requireCsrf } from '@/server/admin/rbac';
import { markAdminCheckin } from '@/server/services/adminCheckins';
import { checkinAuditSnapshot, writeAudit } from '@/server/admin/audit';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = route(async (req) => {
  requireCsrf(req);
  const session = await requirePermission(req, 'checkin');
  const input = z.object({
    registrationId: z.string().uuid(),
    familyMemberId: z.string().uuid().nullable().optional(),
    action: z.enum(['kit', 'checkin']),
  }).parse(await readJson(req));
  const result = await markAdminCheckin({ ...input, admin: session.admin });
  if (!result.duplicate) {
    await writeAudit({
      req,
      adminId: session.admin.id,
      action: `checkin.${input.action}`,
      entityType: 'checkin',
      entityId: result.record.id,
      after: checkinAuditSnapshot(result.record),
    });
  }
  return ok(result);
});
