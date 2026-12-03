export const ADMIN_IDLE_SESSION_MS = 30 * 60 * 1000;
export const ADMIN_ABSOLUTE_SESSION_MS = 8 * 60 * 60 * 1000;
export const ADMIN_FAILED_ATTEMPTS_LIMIT = 5;
export const ADMIN_LOCKOUT_MS = 15 * 60 * 1000;

export function isAdminSessionExpired({ expiresAt, lastSeenAt }, now = Date.now()) {
  const absoluteExpiry = new Date(expiresAt).getTime();
  const lastSeen = new Date(lastSeenAt || expiresAt).getTime();
  return !Number.isFinite(absoluteExpiry)
    || !Number.isFinite(lastSeen)
    || absoluteExpiry <= now
    || lastSeen < now - ADMIN_IDLE_SESSION_MS;
}

export function getAdminLoginFailureState(failedAttempts, now = Date.now()) {
  const attempts = Number(failedAttempts || 0) + 1;
  return {
    failedAttempts: attempts,
    lockedUntil: attempts >= ADMIN_FAILED_ATTEMPTS_LIMIT
      ? new Date(now + ADMIN_LOCKOUT_MS).toISOString()
      : null,
  };
}
