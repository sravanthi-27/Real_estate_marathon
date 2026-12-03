import 'server-only';
import { getAdminClient } from '../supabase';
import { ApiError } from '../errors';
import { maskEmail, maskMobile } from '@/lib/privacy';

export async function searchAdminCheckins(query, role) {
  const sb = getAdminClient();
  const term = String(query || '').trim();
  if (!term) return [];
  const createRegistrationQuery = () => sb
    .from('registrations')
    .select('id,reference,status,full_name,email,mobile,category,bib_number,photo_path,family_members(id,full_name,category,bib_number)')
    .in('status', ['confirmed', 'pending_payment', 'cancelled']);
  let registrations;

  if (/^\d+$/.test(term)) {
    const numericBib = Number(term);
    const bibFitsDatabaseInteger = Number.isSafeInteger(numericBib) && numericBib <= 2147483647;
    const [runnerMatches, familyMatches] = await Promise.all([
      (bibFitsDatabaseInteger
        ? createRegistrationQuery().or(`bib_number.eq.${numericBib},mobile.ilike.%${term}%`)
        : createRegistrationQuery().ilike('mobile', `%${term}%`)).limit(30),
      bibFitsDatabaseInteger
        ? sb.from('family_members').select('registration_id').eq('bib_number', numericBib).limit(30)
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (runnerMatches.error) throw new ApiError(500, 'Could not search registrations.', runnerMatches.error);
    if (familyMatches.error) throw new ApiError(500, 'Could not search family bibs.', familyMatches.error);
    const ids = [...new Set([
      ...(runnerMatches.data || []).map((registration) => registration.id),
      ...(familyMatches.data || []).map((member) => member.registration_id),
    ])].slice(0, 30);
    if (ids.length) {
      const { data, error } = await createRegistrationQuery().in('id', ids).limit(30);
      if (error) throw new ApiError(500, 'Could not load matching registrations.', error);
      registrations = data;
    } else {
      registrations = [];
    }
  } else if (/^REM-/i.test(term)) {
    const { data, error } = await createRegistrationQuery().ilike('reference', `%${term.replace(/[,%()\\_*]/g, ' ')}%`).limit(30);
    if (error) throw new ApiError(500, 'Could not search registrations.', error);
    registrations = data;
  } else {
    const { data, error } = await createRegistrationQuery().ilike('full_name', `%${term.replace(/[,%()\\_*]/g, ' ')}%`).limit(30);
    if (error) throw new ApiError(500, 'Could not search registrations.', error);
    registrations = data;
  }
  if (!registrations?.length) return [];

  const registrationIds = registrations.map((registration) => registration.id);
  const { data: checkins, error: checkinError } = await sb
    .from('checkins')
    .select('id,registration_id,family_member_id,kit_collected_at,checked_in_at,collected_by_name,kit_collected_by_name,checked_in_by_name')
    .in('registration_id', registrationIds);
  if (checkinError) throw new ApiError(500, 'Could not load check-in details.', checkinError);

  const byPerson = new Map((checkins || []).map((row) => [
    `${row.registration_id}:${row.family_member_id || 'primary'}`,
    row,
  ]));
  return registrations.map((registration) => {
    const primary = byPerson.get(`${registration.id}:primary`);
    return {
      id: registration.id,
      reference: registration.reference,
      name: registration.full_name,
      status: registration.status,
      email: role === 'volunteer' ? maskEmail(registration.email) : registration.email,
      mobile: role === 'volunteer' ? maskMobile(registration.mobile) : registration.mobile,
      category: registration.category,
      bibNumber: registration.bib_number,
      ...(role === 'volunteer' ? {} : { photoPath: registration.photo_path }),
      primary: {
        key: `primary:${registration.id}`,
        familyMemberId: null,
        name: registration.full_name,
        category: registration.category,
        bibNumber: registration.bib_number,
        kitCollectedAt: primary?.kit_collected_at || null,
        checkedInAt: primary?.checked_in_at || null,
        collectedByName: primary?.collected_by_name || null,
        kitCollectedByName: primary?.kit_collected_by_name || primary?.collected_by_name || null,
        checkedInByName: primary?.checked_in_by_name || primary?.collected_by_name || null,
      },
      family: (registration.family_members || []).map((member) => {
        const checkin = byPerson.get(`${registration.id}:${member.id}`);
        return {
          key: `family:${member.id}`,
          familyMemberId: member.id,
          name: member.full_name,
          category: member.category,
          bibNumber: member.bib_number,
          kitCollectedAt: checkin?.kit_collected_at || null,
          checkedInAt: checkin?.checked_in_at || null,
          collectedByName: checkin?.collected_by_name || null,
          kitCollectedByName: checkin?.kit_collected_by_name || checkin?.collected_by_name || null,
          checkedInByName: checkin?.checked_in_by_name || checkin?.collected_by_name || null,
        };
      }),
    };
  });
}

async function loadCheckinRecord(sb, registrationId, familyMemberId) {
  let query = sb.from('checkins').select('*').eq('registration_id', registrationId);
  query = familyMemberId
    ? query.eq('family_member_id', familyMemberId)
    : query.is('family_member_id', null);
  const { data, error } = await query.maybeSingle();
  if (error) throw new ApiError(500, 'Could not load existing check-in.', error);
  return data;
}

export async function markAdminCheckin({ registrationId, familyMemberId = null, action, admin }) {
  const sb = getAdminClient();
  if (!['kit', 'checkin'].includes(action)) throw new ApiError(400, 'Unknown check-in action.');
  const { data: registration, error: registrationError } = await sb
    .from('registrations')
    .select('id,bib_number,status')
    .eq('id', registrationId)
    .maybeSingle();
  if (registrationError) throw new ApiError(500, 'Could not load registration.', registrationError);
  if (!registration) throw new ApiError(404, 'Registration not found.');
  if (registration.status !== 'confirmed') throw new ApiError(409, 'Only confirmed registrations can be checked in or collect a kit.');

  let bibNumber = registration.bib_number;
  if (familyMemberId) {
    const { data: member, error: memberError } = await sb
      .from('family_members')
      .select('id,bib_number')
      .eq('id', familyMemberId)
      .eq('registration_id', registrationId)
      .maybeSingle();
    if (memberError) throw new ApiError(500, 'Could not load family member.', memberError);
    if (!member) throw new ApiError(404, 'Family member not found.');
    bibNumber = member.bib_number;
  }
  if (!bibNumber) throw new ApiError(409, 'No bib number is assigned.');

  const existing = await loadCheckinRecord(sb, registrationId, familyMemberId);
  const timestampField = action === 'kit' ? 'kit_collected_at' : 'checked_in_at';
  if (existing?.[timestampField]) return { duplicate: true, record: existing };

  const fields = {
    [timestampField]: new Date().toISOString(),
    [action === 'kit' ? 'kit_collected_by_name' : 'checked_in_by_name']: admin.name,
    collected_by_name: admin.name,
    admin_id: admin.id,
  };
  if (existing) {
    let update = sb.from('checkins').update(fields).eq('id', existing.id).is(timestampField, null);
    const { data, error } = await update.select('*').maybeSingle();
    if (error) throw new ApiError(500, 'Could not update check-in.', error);
    if (data) return { duplicate: false, record: data };
    const current = await loadCheckinRecord(sb, registrationId, familyMemberId);
    if (!current) throw new ApiError(409, 'Check-in record changed. Search again before retrying.');
    if (current[timestampField]) return { duplicate: true, record: current };
    throw new ApiError(409, 'Check-in could not be saved. Search again before retrying.');
  }

  const { data, error } = await sb.from('checkins').insert({
    registration_id: registrationId,
    family_member_id: familyMemberId,
    bib_number: bibNumber,
    admin_id: admin.id,
    collected_by_name: admin.name,
    ...fields,
  }).select('*').single();
  if (error?.code === '23505') {
    const current = await loadCheckinRecord(sb, registrationId, familyMemberId);
    if (current?.[timestampField]) return { duplicate: true, record: current };
    if (current) {
      const { data: updated, error: updateError } = await sb.from('checkins')
        .update(fields)
        .eq('id', current.id)
        .is(timestampField, null)
        .select('*')
        .maybeSingle();
      if (updateError) throw new ApiError(500, 'Could not update check-in.', updateError);
      if (updated) return { duplicate: false, record: updated };
      const latest = await loadCheckinRecord(sb, registrationId, familyMemberId);
      if (latest?.[timestampField]) return { duplicate: true, record: latest };
      if (!latest) throw new ApiError(409, 'Check-in record changed. Search again before retrying.');
    }
  }
  if (error) throw new ApiError(500, 'Could not record check-in.', error);
  return { duplicate: false, record: data };
}
