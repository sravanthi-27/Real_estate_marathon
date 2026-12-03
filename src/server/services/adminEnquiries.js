import 'server-only';
import { getAdminClient } from '../supabase';
import { ApiError } from '../errors';

export async function countNewContactEnquiries() {
  const { count, error } = await getAdminClient()
    .from('enquiries')
    .select('id', { count: 'exact', head: true })
    .eq('type', 'contact')
    .eq('status', 'new');
  if (error) throw new ApiError(500, 'Could not load new enquiry notifications.', error);
  return count || 0;
}

export async function listAdminEnquiries({ type = '', status = '', search = '', page = 1, limit = 25 }) {
  const sb = getAdminClient();
  const safeLimit = Math.min(Math.max(Number(limit) || 25, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  let query = sb
    .from('enquiries')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false });
  if (type) query = query.eq('type', type);
  if (status) query = query.eq('status', status);
  const term = String(search).trim().replace(/[,%()\\_*"']/g, ' ').trim();
  if (term) query = query.or(`name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%,subject.ilike.%${term}%,organisation.ilike.%${term}%`);
  const { data, count, error } = await query.range((safePage - 1) * safeLimit, safePage * safeLimit - 1);
  if (error) throw new ApiError(500, 'Could not load enquiries.', error);
  return { rows: data || [], page: safePage, limit: safeLimit, total: count || 0 };
}

export async function listEnquiryAssignees() {
  const { data, error } = await getAdminClient()
    .from('admin_users')
    .select('id,full_name,role')
    .eq('is_active', true)
    .in('role', ['super_admin', 'admin'])
    .order('full_name');
  if (error) throw new ApiError(500, 'Could not load enquiry assignees.', error);
  return data || [];
}

export async function updateAdminEnquiry(id, input, adminId) {
  const sb = getAdminClient();
  const fields = {};
  if (input.status) fields.status = input.status;
  if (input.assignedTo !== undefined) fields.assigned_to = input.assignedTo;
  if (typeof input.internalNotes === 'string') fields.internal_notes = input.internalNotes;
  if (!Object.keys(fields).length) throw new ApiError(400, 'No enquiry changes provided.');
  if (input.assignedTo) {
    const { data: assignee, error: assigneeError } = await sb.from('admin_users')
      .select('id,role,is_active')
      .eq('id', input.assignedTo)
      .maybeSingle();
    if (assigneeError) throw new ApiError(500, 'Could not validate enquiry assignee.', assigneeError);
    if (!assignee || !assignee.is_active || !['admin', 'super_admin'].includes(assignee.role)) {
      throw new ApiError(400, 'Enquiries can only be assigned to an active admin.');
    }
  }
  const { data: before, error: loadError } = await sb.from('enquiries').select('*').eq('id', id).maybeSingle();
  if (loadError) throw new ApiError(500, 'Could not load enquiry before updating.', loadError);
  if (!before) throw new ApiError(404, 'Enquiry not found.');
  if (input.status && input.status !== before.status) {
    const allowed = {
      new: ['in_progress'],
      in_progress: ['resolved', 'spam'],
      resolved: [],
      spam: [],
    };
    if (!allowed[before.status]?.includes(input.status)) {
      throw new ApiError(409, `Cannot move an enquiry from ${before.status} to ${input.status}.`);
    }
    if (input.status === 'resolved') fields.resolved_at = new Date().toISOString();
  }
  fields.handled_by = adminId;
  const { data, error } = await sb.from('enquiries').update(fields).eq('id', id).select('*').single();
  if (error) throw new ApiError(500, 'Could not update enquiry.', error);
  return { before, after: data };
}
