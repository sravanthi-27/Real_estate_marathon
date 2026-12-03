import 'server-only';
import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { z } from 'zod';
import { ApiError } from '../errors';
import { getAdminClient } from '../supabase';
import { getClientIp } from '../rateLimit';
import { decryptSecret, hashRecoveryCode, verifyTotp } from './totp';
import {
  ADMIN_ABSOLUTE_SESSION_MS,
  isAdminSessionExpired,
} from '@/lib/adminAuthPolicy';

const scrypt = promisify(scryptCallback);

const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(128),
});
const loginChallengeSchema = z.object({
  challengeToken: z.string().min(32).max(128),
  code: z.string().trim().min(6).max(64),
});

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

async function passwordHash(password, salt) {
  return (await scrypt(password, salt, 64)).toString('hex');
}

export async function createAdminPassword(password) {
  if (password.length < 12) throw new ApiError(400, 'Password must be at least 12 characters.');
  const salt = randomBytes(16).toString('hex');
  return { passwordSalt: salt, passwordHash: await passwordHash(password, salt) };
}

async function verifyPassword(password, salt, expectedHash) {
  try {
    const actual = Buffer.from(await passwordHash(password, salt), 'hex');
    const expected = Buffer.from(expectedHash, 'hex');
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export async function verifyAdminPassword(password, salt, expectedHash) {
  return verifyPassword(password, salt, expectedHash);
}

async function createLoginChallenge(sb, admin) {
  const { error: expiredError } = await sb.from('admin_login_challenges')
    .delete()
    .lt('expires_at', new Date().toISOString());
  if (expiredError) throw new ApiError(500, 'Could not clear expired login challenges.', expiredError);
  const { error: clearError } = await sb.from('admin_login_challenges').delete().eq('admin_id', admin.id);
  if (clearError) throw new ApiError(500, 'Could not start two-factor verification.', clearError);
  const challengeToken = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  const { error } = await sb.from('admin_login_challenges').insert({
    admin_id: admin.id,
    token_hash: hashToken(challengeToken),
    expires_at: expiresAt,
  });
  if (error) throw new ApiError(500, 'Could not start two-factor verification.', error);
  return { requiresTotp: true, challengeToken, expiresAt };
}

async function createAdminSession(sb, admin, req) {
  const now = new Date().toISOString();
  const { error: updateError } = await sb.from('admin_users')
    .update({ failed_attempts: 0, locked_until: null, last_login_at: now })
    .eq('id', admin.id);
  if (updateError) throw new ApiError(500, 'Could not update sign-in status.', updateError);

  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + ADMIN_ABSOLUTE_SESSION_MS).toISOString();
  const { error: deleteError } = await sb.from('admin_sessions').delete().eq('admin_id', admin.id);
  if (deleteError) throw new ApiError(500, 'Could not rotate your session.', deleteError);
  const { error: sessionError } = await sb.from('admin_sessions').insert({
    admin_id: admin.id,
    token_hash: hashToken(token),
    ip: getClientIp(req),
    user_agent: req.headers.get('user-agent'),
    expires_at: expiresAt,
    last_seen_at: now,
  });
  if (sessionError) throw new ApiError(500, 'Could not start your session. Please try again.', sessionError);

  return {
    token,
    expiresAt,
    admin: {
      id: admin.id,
      email: admin.email,
      name: admin.full_name,
      role: admin.role,
      mustChangePassword: admin.must_change_password,
      totpConfirmed: admin.totp_confirmed,
    },
  };
}

async function completeAdminLogin(input, req) {
  const { challengeToken, code } = loginChallengeSchema.parse(input);
  const sb = getAdminClient();
  const { data: challenge, error } = await sb.from('admin_login_challenges')
    .select('id,expires_at,admin_users(id,email,full_name,role,is_active,must_change_password,totp_secret_enc,totp_confirmed,totp_recovery_codes_hashes)')
    .eq('token_hash', hashToken(challengeToken))
    .maybeSingle();
  const admin = challenge?.admin_users;
  const genericError = new ApiError(401, 'Authenticator or recovery code is incorrect.');
  if (error) throw new ApiError(500, 'Could not verify two-factor login.', error);
  if (!challenge || !admin?.is_active || !admin.totp_confirmed || !admin.totp_secret_enc
    || new Date(challenge.expires_at).getTime() <= Date.now()) {
    if (challenge) {
      const { error: deleteError } = await sb.from('admin_login_challenges').delete().eq('id', challenge.id);
      if (deleteError) throw new ApiError(500, 'Could not clear expired login challenge.', deleteError);
    }
    throw genericError;
  }

  let valid = verifyTotp(decryptSecret(admin.totp_secret_enc), code);
  if (!valid) {
    const codeHash = hashRecoveryCode(code);
    const { data: consumed, error: consumeError } = await sb.rpc('consume_admin_recovery_code', {
      p_admin_id: admin.id,
      p_code_hash: codeHash,
    });
    if (consumeError) throw new ApiError(500, 'Could not verify recovery code.', consumeError);
    valid = consumed === true;
  }
  if (!valid) {
    const { error: attemptError } = await sb.rpc('record_admin_login_challenge_failure', {
      p_challenge_id: challenge.id,
    });
    if (attemptError) throw new ApiError(500, 'Could not record two-factor attempt.', attemptError);
    throw genericError;
  }

  const { data: consumedChallenge, error: consumeChallengeError } = await sb.from('admin_login_challenges')
    .delete()
    .eq('id', challenge.id)
    .select('id')
    .maybeSingle();
  if (consumeChallengeError) throw new ApiError(500, 'Could not complete two-factor login.', consumeChallengeError);
  if (!consumedChallenge) throw genericError;
  return createAdminSession(sb, admin, req);
}

export async function loginAdmin(input, req) {
  if (input?.challengeToken) return completeAdminLogin(input, req);
  const { email, password } = loginSchema.parse(input);
  const sb = getAdminClient();
  const { data: admin, error } = await sb
    .from('admin_users')
    .select('id,email,full_name,role,password_salt,password_hash,is_active,failed_attempts,locked_until,must_change_password,totp_secret_enc,totp_confirmed')
    .eq('email', email.toLowerCase())
    .maybeSingle();
  if (error) throw new ApiError(500, 'Could not sign you in. Please try again.', error);

  if (admin?.locked_until && new Date(admin.locked_until).getTime() > Date.now()) {
    throw new ApiError(401, 'Email or password is incorrect.');
  }
  if (!admin || !admin.is_active || !(await verifyPassword(password, admin.password_salt, admin.password_hash))) {
    if (admin) {
      const { error: attemptError } = await sb.rpc('record_admin_login_failure', { p_admin_id: admin.id });
      if (attemptError) throw new ApiError(500, 'Could not record sign-in attempt.', attemptError);
    }
    throw new ApiError(401, 'Email or password is incorrect.');
  }

  if (admin.totp_confirmed) {
    if (!admin.totp_secret_enc) throw new ApiError(401, 'Email or password is incorrect.');
    return createLoginChallenge(sb, admin);
  }
  return createAdminSession(sb, admin, req);
}

export async function getAdminSession(token) {
  if (!token || token.length > 128) return null;
  const sb = getAdminClient();
  const { data, error } = await sb
    .from('admin_sessions')
    .select('id,expires_at,last_seen_at,admin_users(id,email,full_name,role,is_active,must_change_password,totp_confirmed)')
    .eq('token_hash', hashToken(token))
    .maybeSingle();
  if (error) throw new ApiError(500, 'Could not verify your session.', error);
  if (!data?.admin_users?.is_active) return null;
  if (isAdminSessionExpired({ expiresAt: data.expires_at, lastSeenAt: data.last_seen_at })) return null;
  const lastSeenAt = new Date(data.last_seen_at || 0).getTime();
  if (!Number.isFinite(lastSeenAt) || Date.now() - lastSeenAt >= 60 * 1000) {
    const { error: seenError } = await sb.from('admin_sessions')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('id', data.id);
    if (seenError) throw new ApiError(500, 'Could not refresh your session.', seenError);
  }
  return {
    sessionId: data.id,
    admin: {
      id: data.admin_users.id,
      email: data.admin_users.email,
      name: data.admin_users.full_name,
      role: data.admin_users.role,
      mustChangePassword: data.admin_users.must_change_password,
      totpConfirmed: data.admin_users.totp_confirmed,
    },
  };
}

export async function logoutAdmin(token) {
  if (!token) return;
  const { error } = await getAdminClient().from('admin_sessions').delete().eq('token_hash', hashToken(token));
  if (error) throw new ApiError(500, 'Could not sign out.', error);
}
