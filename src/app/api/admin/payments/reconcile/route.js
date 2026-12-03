import { route, ok } from '@/server/http';
import { requirePermission, requireCsrf } from '@/server/admin/rbac';
import { reconcilePayments } from '@/server/services/payments';
import { writeAudit } from '@/server/admin/audit';
import { getRequestId } from '@/server/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = route(async (req) => {
  requireCsrf(req);
  const session = await requirePermission(req, 'payments:reconcile');
  const result = await reconcilePayments(getRequestId(req), 5);
  await writeAudit({ req, adminId: session.admin.id, action: 'payments.reconcile', entityType: 'payments', after: result });
  return ok(result);
});
