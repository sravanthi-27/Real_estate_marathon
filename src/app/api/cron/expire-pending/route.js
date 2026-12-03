import { route, ok } from '@/server/http';
import { getAdminClient } from '@/server/supabase';
import { ApiError } from '@/server/errors';
import { sendRegistrationEmail } from '@/server/services/mailer';
import { getRequestId } from '@/server/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const BATCH_SIZE = 100;

export const GET = route(async (req) => {
  const auth = req.headers.get('authorization');
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    throw new ApiError(401, 'Unauthorized');
  }
  const sb = getAdminClient();
  const { data: settings, error: settingsError } = await sb.from('event_settings')
    .select('pending_hold_minutes')
    .eq('id', 1)
    .maybeSingle();
  if (settingsError) throw new ApiError(500, 'Could not load pending-payment settings.', settingsError);
  const holdMinutes = settings?.pending_hold_minutes || 30;
  const cutoff = new Date(Date.now() - holdMinutes * 60 * 1000).toISOString();
  const { data: cancelledRegistrations, error } = await sb.rpc('expire_pending_registrations', {
    p_cutoff: cutoff,
    p_limit: BATCH_SIZE,
  });
  if (error) throw new ApiError(500, 'Could not expire pending registrations.', error);
  if (!cancelledRegistrations?.length) return ok({ cancelled: 0 });

  const requestId = getRequestId(req);
  for (let offset = 0; offset < cancelledRegistrations.length; offset += 5) {
    await Promise.all(cancelledRegistrations.slice(offset, offset + 5).map((registration) =>
      sendRegistrationEmail({ registration, kind: 'cancelled', requestId })));
  }
  return ok({ cancelled: cancelledRegistrations.length });
});
