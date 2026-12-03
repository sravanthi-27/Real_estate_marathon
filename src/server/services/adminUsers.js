import 'server-only';
import { randomBytes } from 'node:crypto';
import { getAdminClient } from '../supabase';
import { ApiError } from '../errors';
import { createAdminPassword, verifyAdminPassword } from '../admin/auth';

export async function listAdminUsers() {
  const { data, error } = await getAdminClient()
    .from('admin_users')
    .select('id,email,full_name,role,is_active,must_change_password,totp_confirmed,failed_attempts,locked_until,last_login_at,created_at')
    .order('created_at', { ascending: false });
  if (error) throw new ApiError(500, 'Could not load admin users.', error);
  return data || [];
}

export async function inviteAdminUser({ email, fullName, role }) {
  const temporaryPassword = randomBytes(18).toString('base64url');
  const credential = await createAdminPassword(temporaryPassword);
  const sb = getAdminClient();
  const { data, error } = await sb.from('admin_users').insert({
    email: email.toLowerCase(),
    full_name: fullName,
    role,
    password_salt: credential.passwordSalt,
    password_hash: credential.passwordHash,
    is_active: true,
    must_change_password: true,
  }).select('id,email,full_name,role,is_active,must_change_password,totp_confirmed,created_at').single();
  if (error?.code === '23505') throw new ApiError(409, 'An admin with this email already exists.');
  if (error) throw new ApiError(500, 'Could not invite administrator.', error);
  return { user: data, temporaryPassword };
}

export async function updateAdminUser(id, input, actingAdminId) {
  const sb = getAdminClient();
  const fields = {};
  if (input.role) fields.role = input.role;
  if (typeof input.isActive === 'boolean') fields.is_active = input.isActive;
  if (!Object.keys(fields).length) throw new ApiError(400, 'No permitted user changes provided.');
  const { data: before, error: loadError } = await sb.from('admin_users')
    .select('id,email,full_name,role,is_active,must_change_password,totp_confirmed')
    .eq('id', id)
    .maybeSingle();
  if (loadError) throw new ApiError(500, 'Could not load admin user.', loadError);
  if (!before) throw new ApiError(404, 'Admin user not found.');
  if (id === actingAdminId && (input.isActive === false || (input.role && input.role !== before.role))) {
    throw new ApiError(409, 'You cannot deactivate or change your own super admin account.');
  }
  if (before.role === 'super_admin' && before.is_active
    && ((input.role && input.role !== 'super_admin') || input.isActive === false)) {
    const { count, error: countError } = await sb.from('admin_users')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'super_admin')
      .eq('is_active', true);
    if (countError) throw new ApiError(500, 'Could not verify active super admins.', countError);
    if (count <= 1) throw new ApiError(409, 'The last active super admin cannot be demoted or deactivated.');
  }
  const { data, error } = await sb.from('admin_users').update(fields).eq('id', id)
    .select('id,email,full_name,role,is_active,must_change_password,totp_confirmed').single();
  if (error?.code === '23514' && error.message?.includes('last_active_super_admin')) {
    throw new ApiError(409, 'The last active super admin cannot be demoted or deactivated.');
  }
  if (error) throw new ApiError(500, 'Could not update administrator.', error);
  if (fields.is_active === false) {
    const { error: sessionError } = await sb.from('admin_sessions').delete().eq('admin_id', id);
    if (sessionError) throw new ApiError(500, 'Account was deactivated, but sessions could not be cleared.', sessionError);
  }
  return { before, after: data };
}

export async function forceLogoutAdmin(id) {
  const { error } = await getAdminClient().from('admin_sessions').delete().eq('admin_id', id);
  if (error) throw new ApiError(500, 'Could not end the user sessions.', error);
}

export async function resetAdminTotp(id) {
  const sb = getAdminClient();
  const { data: before, error: loadError } = await sb.from('admin_users')
    .select('id,email,full_name,role,totp_confirmed')
    .eq('id', id)
    .maybeSingle();
  if (loadError) throw new ApiError(500, 'Could not load admin 2FA state.', loadError);
  if (!before) throw new ApiError(404, 'Admin user not found.');
  const { error: sessionError } = await sb.from('admin_sessions').delete().eq('admin_id', id);
  if (sessionError) throw new ApiError(500, 'Could not end sessions before resetting 2FA.', sessionError);
  const { data, error } = await sb.from('admin_users').update({
    totp_secret_enc: null,
    totp_confirmed: false,
    totp_recovery_codes_hashes: [],
  }).eq('id', id).select('id,email,full_name,role,totp_confirmed').single();
  if (error) throw new ApiError(500, 'Could not reset 2FA.', error);
  return { before, after: data };
}

export async function resetAdminPassword(id) {
  const sb = getAdminClient();
  const { data: before, error: loadError } = await sb.from('admin_users')
    .select('id,email,full_name,role,is_active,must_change_password')
    .eq('id', id)
    .maybeSingle();
  if (loadError) throw new ApiError(500, 'Could not load admin user.', loadError);
  if (!before) throw new ApiError(404, 'Admin user not found.');
  const temporaryPassword = randomBytes(18).toString('base64url');
  const credential = await createAdminPassword(temporaryPassword);
  const { error: sessionError } = await sb.from('admin_sessions').delete().eq('admin_id', id);
  if (sessionError) throw new ApiError(500, 'Could not end sessions before resetting password.', sessionError);
  const { data: after, error } = await sb.from('admin_users').update({
    password_salt: credential.passwordSalt,
    password_hash: credential.passwordHash,
    must_change_password: true,
    failed_attempts: 0,
    locked_until: null,
  }).eq('id', id)
    .select('id,email,full_name,role,is_active,must_change_password')
    .single();
  if (error) throw new ApiError(500, 'Could not reset admin password.', error);
  return { before, after, temporaryPassword };
}

export async function changeOwnPassword(adminId, currentPassword, newPassword, currentSessionId) {
  if (newPassword.length < 12) throw new ApiError(400, 'Password must be at least 12 characters.');
  if (newPassword === currentPassword) throw new ApiError(400, 'The new password must differ from the current password.');
  const sb = getAdminClient();
  const { data: admin, error } = await sb.from('admin_users').select('password_salt,password_hash').eq('id', adminId).maybeSingle();
  if (error || !admin) throw new ApiError(500, 'Could not load account.');
  const credential = await createAdminPassword(newPassword);
  if (!(await verifyAdminPassword(currentPassword, admin.password_salt, admin.password_hash))) {
    throw new ApiError(401, 'Current password is incorrect.');
  }
  if (await verifyAdminPassword(newPassword, admin.password_salt, admin.password_hash)) {
    throw new ApiError(400, 'The new password must differ from the current password.');
  }
  const { error: updateError } = await sb.from('admin_users').update({
    password_salt: credential.passwordSalt,
    password_hash: credential.passwordHash,
    must_change_password: false,
  }).eq('id', adminId);
  if (updateError) throw new ApiError(500, 'Could not update password.', updateError);
  const { error: sessionError } = await sb.from('admin_sessions')
    .delete()
    .eq('admin_id', adminId)
    .neq('id', currentSessionId);
  if (sessionError) throw new ApiError(500, 'Password changed, but other sessions could not be ended.', sessionError);
}

export async function listOwnSessions(adminId) {
  const now = new Date().toISOString();
  const idleCutoff = new Date(Date.now() - 30 * 60 * 1000).toISOString();
  const { data, error } = await getAdminClient()
    .from('admin_sessions')
    .select('id,ip,user_agent,last_seen_at,expires_at,created_at')
    .eq('admin_id', adminId)
    .gt('expires_at', now)
    .gt('last_seen_at', idleCutoff)
    .order('last_seen_at', { ascending: false });
  if (error) throw new ApiError(500, 'Could not load sessions.', error);
  return data || [];
}
