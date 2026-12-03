import { route, ok, readJson } from '@/server/http';
import { requirePermission, requireCsrf } from '@/server/admin/rbac';
import { refundPaidPayment } from '@/server/services/payments';
import { writeAudit } from '@/server/admin/audit';
import { getAdminClient } from '@/server/supabase';
import { ApiError } from '@/server/errors';
import { z } from 'zod';
import { getRequestId } from '@/server/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = route(async (req, { params }) => {
  requireCsrf(req);
  const session = await requirePermission(req, 'registrations:refund');
  const { reason } = z.object({ reason: z.string().trim().min(3).max(500) }).parse(await readJson(req));
  const { data: before, error } = await getAdminClient().from('payments').select('*').eq('id', params.id).maybeSingle();
  if (error) throw new ApiError(500, 'Could not load payment before refund.', error);
  const payment = await refundPaidPayment(params.id, reason, session.admin.id, getRequestId(req));
  await writeAudit({ req, adminId: session.admin.id, action: 'payment.refund', entityType: 'payment', entityId: params.id, before, after: payment, reason });
  return ok(payment);
});
