import 'server-only';
import { getAdminClient } from '../supabase';
import { ApiError } from '../errors';
import { sendRegistrationEmail } from './mailer';

export async function getRegistrationDashboard() {
  const sb = getAdminClient();
  const { data, error } = await sb.rpc('admin_dashboard', { p_now: new Date().toISOString() });
  if (error) throw new ApiError(500, 'Could not load dashboard data.', error);
  const dashboard = data || {};
  const { data: settings } = await sb
    .from('event_settings')
    .select('capacity')
    .eq('id', 1)
    .maybeSingle();
  return {
    confirmed: dashboard.confirmed || 0,
    revenuePaise: dashboard.revenuePaise || 0,
    pending: dashboard.pending || 0,
    today: dashboard.today || 0,
    categoryCounts: dashboard.categoryCounts || {},
    tshirtCounts: dashboard.tshirtCounts || {},
    registrationSeries: dashboard.registrationSeries || [],
    pendingOlderThan24h: dashboard.pendingOlderThan24h || [],
    capacity: settings?.capacity || {},
  };
}

export async function listAdminRegistrations({ page = 1, limit = 25, search = '', status = '', category = '', from = '', to = '', tshirt = '', community = '', sort = 'created_at', direction = 'desc' }) {
  const sb = getAdminClient();
  const safeLimit = Math.min(Math.max(Number(limit) || 25, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  let query = sb
    .from('registrations')
    .select('id,reference,status,full_name,email,mobile,category,tshirt_size,bib_name,bib_number,amount_paise,community,created_at', { count: 'exact' });

  if (status) query = query.eq('status', status);
  if (category) query = query.eq('category', category);
  if (tshirt) query = query.eq('tshirt_size', tshirt);
  if (from) query = query.gte('created_at', new Date(from).toISOString());
  if (to) query = query.lte('created_at', new Date(`${to}T23:59:59.999Z`).toISOString());
  if (community) query = query.ilike('community->>communityName', `%${community}%`);
  if (search) {
    const term = search.replaceAll(',', ' ').trim();
    const bib = /^\d+$/.test(term) ? Number(term) : null;
    if (bib) {
      query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,mobile.ilike.%${term}%,reference.ilike.%${term}%,bib_number.eq.${bib}`);
    } else {
      query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,mobile.ilike.%${term}%,reference.ilike.%${term}%`);
    }
  }

  const allowedSorts = new Set(['created_at', 'full_name', 'status', 'category', 'bib_number', 'reference']);
  const safeSort = allowedSorts.has(sort) ? sort : 'created_at';
  const safeDirection = direction === 'asc';
  const { data, count, error } = await query
    .order(safeSort, { ascending: safeDirection })
    .range((safePage - 1) * safeLimit, safePage * safeLimit - 1);
  if (error) throw new ApiError(500, 'Could not load registrations.', error);
  return { rows: data || [], page: safePage, limit: safeLimit, total: count || 0 };
}

export async function getAdminRegistration(id) {
  const sb = getAdminClient();
  const { data, error } = await sb
    .from('registrations')
    .select('*,family_members(*),payments(*)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new ApiError(500, 'Could not load registration.', error);
  if (!data) throw new ApiError(404, 'Registration not found.');

  return {
    ...data,
    documentPaths: [data.photo_path, data.id_proof_path].filter(Boolean),
  };
}

export async function updateAdminRegistration(id, input) {
  const sb = getAdminClient();
  const fields = {};
  if (typeof input.tshirtSize === 'string') fields.tshirt_size = input.tshirtSize;
  if (typeof input.bibName === 'string') fields.bib_name = input.bibName || null;
  if (typeof input.mobile === 'string') fields.mobile = input.mobile;
  if (typeof input.altMobile === 'string') fields.alt_mobile = input.altMobile || null;
  if (typeof input.emergencyMobile === 'string') fields.emergency_mobile = input.emergencyMobile;
  if (!Object.keys(fields).length) throw new ApiError(400, 'No permitted fields were provided.');
  fields.updated_at = new Date().toISOString();
  const { data: before } = await sb.from('registrations').select('*').eq('id', id).maybeSingle();
  const { data, error } = await sb.from('registrations').update(fields).eq('id', id).select('*').single();
  if (error) throw new ApiError(500, 'Could not update registration.', error);
  return { before, after: data };
}

export async function cancelAdminRegistration(id, reason, cancelledBy, requestId) {
  const sb = getAdminClient();
  const { data: before, error: loadError } = await sb.from('registrations').select('*').eq('id', id).maybeSingle();
  if (loadError) throw new ApiError(500, 'Could not load registration before cancellation.', loadError);
  if (!before) throw new ApiError(404, 'Registration not found.');
  const { data, error } = await sb.from('registrations').update({
    status: 'cancelled',
    cancelled_at: new Date().toISOString(),
    cancel_reason: reason,
    cancelled_by: cancelledBy,
    updated_at: new Date().toISOString(),
  }).eq('id', id).neq('status', 'cancelled').select('*').maybeSingle();
  if (error) throw new ApiError(500, 'Could not cancel registration.', error);
  if (!data) {
    const { data: current, error: currentError } = await sb.from('registrations')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (currentError) throw new ApiError(500, 'Could not reload registration after cancellation.', currentError);
    if (!current) throw new ApiError(404, 'Registration not found.');
    return { before, after: current, emailStatus: null };
  }
  let emailStatus = null;
  const mail = await sendRegistrationEmail({ registration: before, kind: 'cancelled', requestId });
  emailStatus = mail.sent ? 'sent' : mail.reason;
  return { before, after: data, emailStatus };
}
