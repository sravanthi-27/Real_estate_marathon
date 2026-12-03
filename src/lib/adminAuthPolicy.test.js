import { describe, expect, it } from 'vitest';
import {
  ADMIN_ABSOLUTE_SESSION_MS,
  ADMIN_IDLE_SESSION_MS,
  ADMIN_LOCKOUT_MS,
  getAdminLoginFailureState,
  isAdminSessionExpired,
} from './adminAuthPolicy';

describe('admin session and password lockout policy', () => {
  const now = Date.parse('2027-01-01T00:00:00.000Z');

  it('expires sessions after idle or absolute timeout', () => {
    expect(isAdminSessionExpired({
      expiresAt: new Date(now + ADMIN_ABSOLUTE_SESSION_MS).toISOString(),
      lastSeenAt: new Date(now - ADMIN_IDLE_SESSION_MS - 1).toISOString(),
    }, now)).toBe(true);
    expect(isAdminSessionExpired({
      expiresAt: new Date(now).toISOString(),
      lastSeenAt: new Date(now).toISOString(),
    }, now)).toBe(true);
    expect(isAdminSessionExpired({
      expiresAt: new Date(now + ADMIN_ABSOLUTE_SESSION_MS).toISOString(),
      lastSeenAt: new Date(now).toISOString(),
    }, now)).toBe(false);
  });

  it('locks an account for 15 minutes on its fifth failed password attempt', () => {
    expect(getAdminLoginFailureState(3, now)).toEqual({ failedAttempts: 4, lockedUntil: null });
    expect(getAdminLoginFailureState(4, now)).toEqual({
      failedAttempts: 5,
      lockedUntil: new Date(now + ADMIN_LOCKOUT_MS).toISOString(),
    });
  });
});
