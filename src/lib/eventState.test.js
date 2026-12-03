import { describe, expect, it } from 'vitest';
import { getEventState } from './eventState';

describe('getEventState', () => {
  it('honours forced closed before dates', () => {
    expect(getEventState({
      now: '2027-01-01T00:00:00Z',
      eventStart: '2027-03-07T05:00:00+05:30',
      registrationOverride: 'force_closed',
    })).toBe('closed');
  });

  it('returns upcoming before registration opens', () => {
    expect(getEventState({
      now: '2027-01-01T00:00:00Z',
      eventStart: '2027-03-07T05:00:00+05:30',
      registrationOpenAt: '2027-02-01T00:00:00Z',
      registrationOverride: 'auto',
    })).toBe('upcoming');
  });

  it('returns open inside the registration window', () => {
    expect(getEventState({
      now: '2027-02-10T00:00:00Z',
      eventStart: '2027-03-07T05:00:00+05:30',
      registrationOpenAt: '2027-02-01T00:00:00Z',
      registrationCloseAt: '2027-03-01T00:00:00Z',
      registrationOverride: 'auto',
    })).toBe('open');
  });

  it('returns completed after event day', () => {
    expect(getEventState({
      now: '2027-03-09T00:00:00Z',
      eventStart: '2027-03-07T05:00:00+05:30',
      registrationOverride: 'auto',
    })).toBe('completed');
  });

  it('supports settings and now arguments', () => {
    expect(getEventState({
      event_start: '2027-03-07T05:00:00+05:30',
      registration_override: 'force_closed',
    }, '2027-01-01T00:00:00Z')).toBe('closed');
  });
});
