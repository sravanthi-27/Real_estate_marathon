import 'server-only';
import { route, ok } from '@/server/http';
import { getAdminClient, STORAGE_BUCKET } from '@/server/supabase';
import { ApiError } from '@/server/errors';
import { EVENT } from '@/config/site';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DAY_MS = 24 * 60 * 60 * 1000;
const BATCH_SIZE = 500;
const MAX_BATCHES = 10;

export const GET = route(async (req) => {
  const auth = req.headers.get('authorization');
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    throw new ApiError(401, 'Unauthorized');
  }

  const sb = getAdminClient();
  const { data: settings, error: settingsError } = await sb.from('event_settings')
    .select('event_start,id_proof_retention_days')
    .eq('id', 1)
    .maybeSingle();
  if (settingsError) throw new ApiError(500, 'Could not load ID-proof retention settings.', settingsError);
  const eventStart = settings?.event_start || EVENT.startISO;
  const retentionDays = settings?.id_proof_retention_days || 90;
  const eligibleAt = new Date(new Date(eventStart).getTime() + (retentionDays + 1) * DAY_MS);
  if (!Number.isFinite(eligibleAt.getTime())) throw new ApiError(500, 'The configured event date is invalid.');
  if (Date.now() < eligibleAt.getTime()) {
    return ok({ deleted: 0, eligibleAt: eligibleAt.toISOString() });
  }

  let deleted = 0;
  let batches = 0;
  while (batches < MAX_BATCHES) {
    const { data: rows, error } = await sb.from('registrations')
      .select('id,id_proof_path')
      .not('id_proof_path', 'is', null)
      .neq('id_proof_path', '')
      .order('id')
      .limit(BATCH_SIZE);
    if (error) throw new ApiError(500, 'Could not load ID proofs for retention cleanup.', error);
    if (!rows?.length) break;

    const paths = [...new Set(rows.map(({ id_proof_path: path }) => path).filter(Boolean))];
    const { error: storageError } = await sb.storage.from(STORAGE_BUCKET).remove(paths);
    if (storageError) throw new ApiError(500, 'Could not delete expired ID proofs.', storageError);
    const { data: updated, error: updateError } = await sb.rpc('clear_expired_id_proof_paths', {
      p_rows: rows.map(({ id, id_proof_path: path }) => ({ id, path })),
    });
    if (updateError) throw new ApiError(500, 'Could not clear expired ID-proof references.', updateError);
    deleted += Number(updated || 0);
    batches += 1;
  }
  const { data: remaining, error: remainingError } = await sb.from('registrations')
    .select('id')
    .not('id_proof_path', 'is', null)
    .neq('id_proof_path', '')
    .limit(1);
  if (remainingError) throw new ApiError(500, 'Could not check for remaining ID proofs.', remainingError);
  return ok({ deleted, eligibleAt: eligibleAt.toISOString(), hasMore: Boolean(remaining?.length) });
});
