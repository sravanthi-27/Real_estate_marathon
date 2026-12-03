export function getEventState(settingsOrFields, nowValue) {
  const settings = nowValue !== undefined
    ? settingsOrFields
    : (settingsOrFields || {});
  const now = nowValue !== undefined ? nowValue : settings.now;
  const eventStart = settings.eventStart ?? settings.event_start;
  const registrationOpenAt = settings.registrationOpenAt ?? settings.registration_open_at;
  const registrationCloseAt = settings.registrationCloseAt ?? settings.registration_close_at;
  const registrationOverride = settings.registrationOverride ?? settings.registration_override ?? 'auto';
  if (registrationOverride === 'force_open') return 'open';
  if (registrationOverride === 'force_closed') return 'closed';

  const nowMs = new Date(now).getTime();
  const openMs = registrationOpenAt ? new Date(registrationOpenAt).getTime() : null;
  const closeMs = registrationCloseAt ? new Date(registrationCloseAt).getTime() : null;
  const eventMs = new Date(eventStart).getTime();

  if (openMs && nowMs < openMs) return 'upcoming';
  if (closeMs && nowMs > closeMs) {
    return nowMs >= eventMs + 24 * 60 * 60 * 1000 ? 'completed' : (nowMs >= eventMs ? 'event_day' : 'closed');
  }
  if (!openMs && nowMs < eventMs) return 'upcoming';
  if (eventMs && nowMs >= eventMs + 24 * 60 * 60 * 1000) return 'completed';
  if (eventMs && nowMs >= eventMs) return 'event_day';
  return 'open';
}
