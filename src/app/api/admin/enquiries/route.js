import { route, ok, readJson } from '@/server/http';
import { requirePermission, requireCsrf } from '@/server/admin/rbac';
import { listAdminEnquiries, listEnquiryAssignees, updateAdminEnquiry } from '@/server/services/adminEnquiries';
import { enquiryAuditSnapshot, writeAudit } from '@/server/admin/audit';
import { ApiError } from '@/server/errors';
import { ENQUIRY_TYPES } from '@/lib/validation/enquiry';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async (req) => {
  await requirePermission(req, 'enquiries:manage');
  const p = new URL(req.url).searchParams;
  if (p.get('assignees') === '1') {
    return ok(await listEnquiryAssignees());
  }
  const filters = z.object({
    type: z.enum(ENQUIRY_TYPES).optional(),
    status: z.enum(['new', 'in_progress', 'resolved', 'spam']).optional(),
    search: z.string().trim().max(120).default(''),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(25),
  }).parse({
    type: p.get('type') || undefined,
    status: p.get('status') || undefined,
    search: p.get('search') || '',
    page: p.get('page') || undefined,
    limit: p.get('limit') || undefined,
  });
  return ok(await listAdminEnquiries(filters));
});

export const PATCH = route(async (req) => {
  requireCsrf(req);
  const session = await requirePermission(req, 'enquiries:manage');
  const p = new URL(req.url).searchParams;
  const id = p.get('id');
  if (!id) throw new ApiError(400, 'Enquiry id is required.');
  const input = z.object({
    status: z.enum(['new', 'in_progress', 'resolved', 'spam']).optional(),
    assignedTo: z.string().uuid().nullable().optional(),
    internalNotes: z.string().max(5000).optional(),
  }).parse(await readJson(req));
  const result = await updateAdminEnquiry(id, input, session.admin.id);
  await writeAudit({
    req,
    adminId: session.admin.id,
    action: 'enquiry.update',
    entityType: 'enquiry',
    entityId: id,
    before: enquiryAuditSnapshot(result.before),
    after: enquiryAuditSnapshot(result.after),
  });
  return ok(result.after);
});
