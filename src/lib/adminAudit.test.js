import { describe, expect, it } from 'vitest';
import { checkinAuditSnapshot, enquiryAuditSnapshot, registrationAuditSnapshot } from './adminAudit';

describe('admin audit snapshots', () => {
  it('keeps registration audit fields but omits participant PII and documents', () => {
    const snapshot = registrationAuditSnapshot({
      id: 'registration-id',
      reference: 'REM-2027-00001',
      status: 'confirmed',
      category: '5k',
      bib_number: 21001,
      tshirt_size: 'M',
      full_name: 'Runner Name',
      email: 'runner@example.com',
      mobile: '1234567890',
      medical: { allergies: 'private' },
      id_proof_path: 'private/id.jpg',
    }, ['mobile']);

    expect(snapshot).toEqual({
      id: 'registration-id',
      reference: 'REM-2027-00001',
      status: 'confirmed',
      category: '5k',
      bibNumber: 21001,
      tshirtSize: 'M',
      cancelledAt: undefined,
      changedFields: ['mobile'],
    });
    expect(JSON.stringify(snapshot)).not.toContain('runner@example.com');
    expect(JSON.stringify(snapshot)).not.toContain('private');
  });

  it('keeps enquiry workflow state but omits submitted content and contact fields', () => {
    const snapshot = enquiryAuditSnapshot({
      id: 'enquiry-id',
      type: 'contact',
      status: 'resolved',
      assigned_to: 'admin-id',
      handled_by: 'admin-id',
      resolved_at: '2026-11-30T00:00:00.000Z',
      name: 'Runner Name',
      email: 'runner@example.com',
      phone: '1234567890',
      message: 'private message',
      payload: { address: 'private address' },
    });

    expect(snapshot).toEqual({
      id: 'enquiry-id',
      type: 'contact',
      status: 'resolved',
      assignedTo: 'admin-id',
      handledBy: 'admin-id',
      resolvedAt: '2026-11-30T00:00:00.000Z',
    });
    expect(JSON.stringify(snapshot)).not.toContain('runner@example.com');
    expect(JSON.stringify(snapshot)).not.toContain('private');
  });

  it('omits collector names from check-in audit events', () => {
    const snapshot = checkinAuditSnapshot({
      id: 'checkin-id',
      registration_id: 'registration-id',
      family_member_id: null,
      bib_number: 21001,
      checked_in_at: '2026-11-30T00:00:00.000Z',
      admin_id: 'admin-id',
      collected_by_name: 'Admin Name',
      checked_in_by_name: 'Admin Name',
    });

    expect(snapshot).toMatchObject({
      id: 'checkin-id',
      registrationId: 'registration-id',
      bibNumber: 21001,
      adminId: 'admin-id',
    });
    expect(JSON.stringify(snapshot)).not.toContain('Admin Name');
  });
});
