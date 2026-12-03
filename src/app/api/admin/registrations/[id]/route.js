import { route, ok, readJson } from '@/server/http';
import { requirePermission, requireCsrf } from '@/server/admin/rbac';
import { getAdminRegistration, updateAdminRegistration, cancelAdminRegistration } from '@/server/services/adminRegistrations';
import { registrationAuditSnapshot, writeAudit } from '@/server/admin/audit';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async (req, { params }) => {
  await requirePermission(req, 'registrations:read');
  return ok(await getAdminRegistration(params.id));
});

export const PATCH = route(async (req, { params }) => {
  requireCsrf(req);
  const session = await requirePermission(req, 'registrations:edit');
  const input = z.object({
    tshirtSize: z.string().optional(),
    bibName: z.string().max(80).optional(),
    mobile: z.string().min(8).max(20).optional(),
    altMobile: z.string().min(8).max(20).optional(),
    emergencyMobile: z.string().min(8).max(20).optional(),
    reason: z.string().trim().min(3).max(500),
  }).parse(await readJson(req));
  const result = await updateAdminRegistration(params.id, input);
  const changedFields = Object.keys(input).filter((field) => field !== 'reason');
  await writeAudit({
    req,
    adminId: session.admin.id,
    action: 'registration.update',
    entityType: 'registration',
    entityId: params.id,
    before: registrationAuditSnapshot(result.before, changedFields),
    after: registrationAuditSnapshot(result.after, changedFields),
    reason: input.reason,
  });
  return ok(result.after);
});
