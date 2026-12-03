import 'server-only';
import { getAdminClient } from '../supabase';
import { getClientIp } from '../rateLimit';
import { ApiError } from '../errors';
export {
  checkinAuditSnapshot,
  enquiryAuditSnapshot,
  registrationAuditSnapshot,
} from '@/lib/adminAudit';

export async function writeAudit({ req, adminId, action, entityType, entityId, before, after, reason }) {
  const { error } = await getAdminClient().from('audit_logs').insert({
    admin_id: adminId,
    action,
    entity_type: entityType,
    entity_id: entityId ? String(entityId) : null,
    before: before || null,
    after: after || null,
    reason,
    ip: req ? getClientIp(req) : null,
  });
  if (error) throw new ApiError(500, 'Could not write the audit log.', error);
}

export const logAudit = writeAudit;
