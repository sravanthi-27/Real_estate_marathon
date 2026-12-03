import 'server-only';
import { ApiError } from '../errors';
import { getAdminClient } from '../supabase';
import { PRICING } from '@/lib/pricing';
import { EVENT } from '@/config/site';
import { getEventState } from '@/lib/eventState';

export async function getEventSettings({ includeConfirmedCounts = false } = {}) {
  const sb = getAdminClient();
  const { data, error } = await sb
    .from('event_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();
  if (error) throw new ApiError(500, 'Could not load event settings.', error);
  let confirmedByCategory = {};
  if (includeConfirmedCounts && data) {
    const { data: counts, error: countsError } = await sb.rpc('admin_confirmed_category_counts');
    if (countsError) throw new ApiError(500, 'Could not load confirmed category counts.', countsError);
    confirmedByCategory = counts || {};
  }
  if (!data) {
    const fallback = {
      eventStart: EVENT.startISO,
      registrationOpenAt: null,
      registrationCloseAt: null,
      registrationOverride: 'auto',
      capacity: { '3k': 1000, '5k': 1000, '10k': 1000, '21k': 500 },
      pricing: PRICING,
      pendingHoldMinutes: 30,
      idProofRetentionDays: 90,
      announcement: null,
      announcementActive: false,
      maintenanceMode: false,
    };
    return { ...fallback, confirmedByCategory };
  }
  return {
    eventStart: data.event_start,
    registrationOpenAt: data.registration_open_at,
    registrationCloseAt: data.registration_close_at,
    registrationOverride: data.registration_override,
    capacity: data.capacity || {},
    pricing: { ...PRICING, ...(data.pricing || {}) },
    pendingHoldMinutes: data.pending_hold_minutes || 30,
    idProofRetentionDays: data.id_proof_retention_days || 90,
    announcement: data.announcement,
    announcementActive: data.announcement_active,
    maintenanceMode: data.maintenance_mode,
    confirmedByCategory,
  };
}

export async function getPublicEventState() {
  const settings = await getEventSettings();
  const serverNow = new Date().toISOString();
  const registrationState = getEventState({
    now: serverNow,
    eventStart: settings.eventStart,
    registrationOpenAt: settings.registrationOpenAt,
    registrationCloseAt: settings.registrationCloseAt,
    registrationOverride: settings.registrationOverride,
  });

  const soldOutCategories = [];
  if (settings.capacity) {
    const sb = getAdminClient();
    const { data: usedByCategory, error } = await sb.rpc('public_category_capacity', { p_now: serverNow });
    if (error) throw new ApiError(500, 'Could not load category capacity.', error);
    for (const [category, capacity] of Object.entries(settings.capacity)) {
      if (Number(capacity) <= Number(usedByCategory?.[category] || 0)) soldOutCategories.push(category);
    }
  }

  return {
    eventStart: settings.eventStart,
    registrationOpenAt: settings.registrationOpenAt,
    registrationCloseAt: settings.registrationCloseAt,
    registrationState,
    pricing: settings.pricing,
    announcement: settings.announcementActive ? settings.announcement : null,
    serverNow,
    soldOutCategories,
  };
}

export async function assertRegistrationAllowed(category) {
  const settings = await getEventSettings();
  if (settings.maintenanceMode) throw new ApiError(503, 'Registration is temporarily unavailable.');
  const state = getEventState({
    now: new Date(),
    eventStart: settings.eventStart,
    registrationOpenAt: settings.registrationOpenAt,
    registrationCloseAt: settings.registrationCloseAt,
    registrationOverride: settings.registrationOverride,
  });
  if (state !== 'open') throw new ApiError(409, 'Registration is not open right now.');

  const sb = getAdminClient();
  const { data, error } = await sb.rpc('reserve_capacity', { p_category: category });
  if (error) throw new ApiError(500, 'Could not verify category capacity.', error);
  if (!data) throw new ApiError(409, 'This category is sold out.');
  return settings;
}
