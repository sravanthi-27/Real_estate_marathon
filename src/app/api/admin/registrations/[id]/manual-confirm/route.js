import { route, ok, readJson } from '@/server/http';
import { requirePermission, requireCsrf } from '@/server/admin/rbac';
import { manuallyConfirmPayment } from '@/server/services/payments';
import { registrationAuditSnapshot, writeAudit } from '@/server/admin/audit';
import { z } from 'zod';
import { getRequestId } from '@/server/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = route(async (req, { params }) => {
  requireCsrf(req);
  const session = await requirePermission(req, 'registrations:manual_confirm');
  const input = z.object({
    reason: z.string().trim().min(3).max(500),
    reference: z.string().trim().min(3).max(160),
  }).parse(await readJson(req));
  const result = await manuallyConfirmPayment(params.id, input.reference, getRequestId(req));
  await writeAudit({
    req,
    adminId: session.admin.id,
    action: 'registration.manual_confirm',
    entityType: 'registration',
    entityId: params.id,
    after: {
      registration: registrationAuditSnapshot(result.registration),
      payment: {
        id: result.payment.id,
        status: result.payment.status,
        provider: result.payment.provider,
        method: result.payment.method,
        amountPaise: result.payment.amount_paise,
      },
    },
    reason: input.reason,
  });
  return ok(result);
});
