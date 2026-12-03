import { describe, expect, it } from 'vitest';
import { PERMISSIONS } from './admin';

describe('admin permission matrix', () => {
  it('allows only super admins to refund', () => {
    expect(PERMISSIONS['registrations:refund']).toEqual(['super_admin']);
  });

  it('allows all roles on check-in', () => {
    expect(PERMISSIONS.checkin).toEqual(['super_admin', 'admin', 'volunteer']);
  });

  it('does not allow volunteer exports or settings', () => {
    expect(PERMISSIONS['exports:read']).not.toContain('volunteer');
    expect(PERMISSIONS.event_settings).not.toContain('volunteer');
  });
});
