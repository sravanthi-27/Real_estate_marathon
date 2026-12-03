import { describe, expect, it } from 'vitest';
import { countCategoryCapacity, isCategorySoldOut } from './capacity';

const now = new Date('2027-02-01T00:00:00.000Z');

describe('registration capacity counting', () => {
  it('counts confirmed runners, active holds, and family members by category', () => {
    const used = countCategoryCapacity({
      category: '5k',
      now,
      pendingHoldMinutes: 30,
      registrations: [
        { category: '5k', status: 'confirmed' },
        { category: '5k', status: 'pending_payment', created_at: '2027-01-31T23:45:00.000Z' },
        { category: '5k', status: 'pending_payment', created_at: '2027-01-31T23:00:00.000Z' },
        { category: '3k', status: 'confirmed' },
      ],
      familyMembers: [
        { category: '5k', registrations: { status: 'confirmed' } },
        { category: '5k', registrations: { status: 'pending_payment', created_at: '2027-01-31T23:40:00.000Z' } },
        { category: '5k', registrations: { status: 'pending_payment', created_at: '2027-01-31T23:00:00.000Z' } },
      ],
    });

    expect(used).toBe(4);
    expect(isCategorySoldOut(4, used)).toBe(true);
    expect(isCategorySoldOut(5, used)).toBe(false);
  });

  it('does not count pending payments older than the configured hold', () => {
    expect(countCategoryCapacity({
      category: '10k',
      now,
      pendingHoldMinutes: 20,
      registrations: [
        { category: '10k', status: 'pending_payment', created_at: '2027-01-31T23:39:59.999Z' },
      ],
    })).toBe(0);
  });
});
