import { route, ok } from '@/server/http';
import { requirePermission, requireCsrf } from '@/server/admin/rbac';
import { getAdminClient } from '@/server/supabase';
import { ApiError } from '@/server/errors';
import { writeAudit } from '@/server/admin/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = route(async (req) => {
  requireCsrf(req);
  const session = await requirePermission(req, 'checkin');
  const { error } = await getAdminClient().from('admin_sessions')
    .delete()
    .eq('admin_id', session.admin.id)
    .neq('id', session.sessionId);
  if (error) throw new ApiError(500, 'Could not end other sessions.', error);
  await writeAudit({ req, adminId: session.admin.id, action: 'admin_account.logout_other_sessions', entityType: 'admin_user', entityId: session.admin.id });
  return ok({ signedOutOthers: true });
});
