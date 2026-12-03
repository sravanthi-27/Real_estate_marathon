export function registrationAuditSnapshot(registration, changedFields = []) {
  if (!registration) return null;
  return {
    id: registration.id,
    reference: registration.reference,
    status: registration.status,
    category: registration.category,
    bibNumber: registration.bib_number,
    tshirtSize: registration.tshirt_size,
    cancelledAt: registration.cancelled_at,
    changedFields,
  };
}

export function enquiryAuditSnapshot(enquiry) {
  if (!enquiry) return null;
  return {
    id: enquiry.id,
    type: enquiry.type,
    status: enquiry.status,
    assignedTo: enquiry.assigned_to,
    handledBy: enquiry.handled_by,
    resolvedAt: enquiry.resolved_at,
  };
}

export function checkinAuditSnapshot(checkin) {
  if (!checkin) return null;
  return {
    id: checkin.id,
    registrationId: checkin.registration_id,
    familyMemberId: checkin.family_member_id,
    bibNumber: checkin.bib_number,
    kitCollectedAt: checkin.kit_collected_at,
    checkedInAt: checkin.checked_in_at,
    adminId: checkin.admin_id,
  };
}
