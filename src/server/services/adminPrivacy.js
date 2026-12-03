import 'server-only';
import { randomUUID } from 'node:crypto';
import { getAdminClient, STORAGE_BUCKET } from '../supabase';
import { ApiError } from '../errors';

export async function anonymiseRegistration(registrationId) {
  const sb = getAdminClient();
  const { data: registration, error } = await sb
    .from('registrations')
    .select('id,reference,profile_id,email,photo_path,id_proof_path')
    .eq('id', registrationId)
    .maybeSingle();
  if (error) throw new ApiError(500, 'Could not load runner for deletion.', error);
  if (!registration) throw new ApiError(404, 'Registration not found.');

  let profileId = registration.profile_id;
  if (!profileId) {
    const { data: profile, error: profileError } = await sb.from('profiles')
      .select('id')
      .eq('email', registration.email)
      .maybeSingle();
    if (profileError) throw new ApiError(500, 'Could not load linked runner profile.', profileError);
    profileId = profile?.id || null;
  }
  let deleteProfile = false;
  if (profileId) {
    const [linkedByProfile, linkedByEmail] = await Promise.all([
      sb.from('registrations')
        .select('id')
        .eq('profile_id', profileId)
        .neq('id', registrationId)
        .limit(1),
      sb.from('registrations')
        .select('id')
        .eq('email', registration.email)
        .neq('id', registrationId)
        .limit(1),
    ]);
    if (linkedByProfile.error) throw new ApiError(500, 'Could not check linked runner registrations.', linkedByProfile.error);
    if (linkedByEmail.error) throw new ApiError(500, 'Could not check linked runner registrations.', linkedByEmail.error);
    deleteProfile = !linkedByProfile.data?.length && !linkedByEmail.data?.length;
  }

  const { data: family, error: familyLoadError } = await sb.from('family_members')
    .select('id,photo_path')
    .eq('registration_id', registrationId);
  if (familyLoadError) throw new ApiError(500, 'Could not load family documents.', familyLoadError);

  const paths = [...new Set([
    registration.photo_path,
    registration.id_proof_path,
    ...(family || []).map((member) => member.photo_path),
  ].filter(Boolean))];
  if (paths.length) {
    const { error: removeError } = await sb.storage.from(STORAGE_BUCKET).remove(paths);
    if (removeError) throw new ApiError(500, 'Could not remove runner documents.', removeError);
  }

  if (deleteProfile) {
    const { error: profileDeleteError } = await sb.from('profiles').delete().eq('id', profileId);
    if (profileDeleteError) throw new ApiError(500, 'Could not remove the unshared runner profile.', profileDeleteError);
  }

  const suffix = registrationId.replaceAll('-', '').slice(0, 12);
  const { data, error: updateError } = await sb.from('registrations').update({
    profile_id: null,
    access_token: randomUUID(),
    full_name: `Anonymised Runner ${suffix}`,
    bib_name: null,
    gender: 'unspecified',
    date_of_birth: '1900-01-01',
    blood_group: 'unknown',
    nationality: 'unknown',
    email: `deleted-${suffix}@anonymised.invalid`,
    mobile: '0000000000',
    alt_mobile: null,
    emergency_name: 'Anonymised',
    emergency_mobile: '0000000000',
    emergency_relationship: 'Anonymised',
    address_line1: 'Anonymised',
    society_name: null,
    pincode: '000000',
    city: 'Anonymised',
    state: 'Anonymised',
    photo_path: '',
    id_proof_path: '',
    community: null,
    medical: {},
    running: {},
    declarations: {},
    internal_notes: null,
    updated_at: new Date().toISOString(),
  }).eq('id', registrationId)
    .select('id,reference,status,full_name')
    .single();
  if (updateError) throw new ApiError(500, 'Could not anonymise runner record.', updateError);

  const { error: familyUpdateError } = await sb.from('family_members').update({
    full_name: 'Anonymised Member',
    relationship: 'Anonymised',
    date_of_birth: '1900-01-01',
    gender: 'unspecified',
    bib_name: null,
    photo_path: null,
  }).eq('registration_id', registrationId);
  if (familyUpdateError) throw new ApiError(500, 'Runner was anonymised, but family member data could not be anonymised.', familyUpdateError);
  return data;
}
