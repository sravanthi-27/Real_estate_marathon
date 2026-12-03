function toTimestamp(value) {
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : Number.NaN;
}

function isCapacityActive(record, cutoff) {
  if (record.status === 'confirmed') return true;
  return record.status === 'pending_payment' && toTimestamp(record.created_at) >= cutoff;
}

export function countCategoryCapacity({
  category,
  registrations = [],
  familyMembers = [],
  pendingHoldMinutes = 30,
  now = Date.now(),
}) {
  const nowTimestamp = toTimestamp(now);
  const cutoff = nowTimestamp - pendingHoldMinutes * 60 * 1000;
  const registrationsUsed = registrations.filter((registration) =>
    registration.category === category && isCapacityActive(registration, cutoff)).length;
  const familyUsed = familyMembers.filter((member) => {
    if (member.category !== category) return false;
    const registration = Array.isArray(member.registrations) ? member.registrations[0] : member.registrations;
    return registration && isCapacityActive({
      status: registration.status,
      created_at: registration.created_at,
    }, cutoff);
  }).length;
  return registrationsUsed + familyUsed;
}

export function isCategorySoldOut(capacity, used) {
  return Number(capacity) <= used;
}
