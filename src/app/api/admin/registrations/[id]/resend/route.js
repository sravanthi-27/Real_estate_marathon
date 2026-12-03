import { route, ok } from '@/server/http';
import { requirePermission, requireCsrf } from '@/server/admin/rbac';
import { getAdminClient } from '@/server/supabase';
import { sendRegistrationEmail } from '@/server/services/mailer';
import { writeAudit } from '@/server/admin/audit';
import { getRequestId } from '@/server/logger';
import { ApiError } from '@/server/errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = route(async (req, { params }) => {
  requireCsrf(req);
  const session = await requirePermission(req, 'registrations:edit');
  const sb = getAdminClient();
  const { data: registration, error } = await sb
    .from('registrations')
    .select('reference,full_name,email,status')
    .eq('id', params.id)
    .maybeSingle();
  if (error) throw new ApiError(500, 'Could not load registration for confirmation email.', error);
  if (!registration) throw new ApiError(404, 'Registration not found.');
  if (registration.status !== 'confirmed') throw new ApiError(409, 'Only confirmed registrations can receive confirmation emails.');
  const mail = await sendRegistrationEmail({
    registration,
    kind: 'confirmed',
    requestId: getRequestId(req),
  });
  await writeAudit({
    req,
    adminId: session.admin.id,
    action: 'registration.resend_confirmation',
    entityType: 'registration',
    entityId: params.id,
    after: { emailSent: mail.sent },
  });
  return ok({ emailStatus: mail.sent ? 'sent' : mail.reason });
});
