import { route, ok, readJson } from '@/server/http';
import { requirePermission, requireCsrf } from '@/server/admin/rbac';
import { listAdminUsers, inviteAdminUser, updateAdminUser } from '@/server/services/adminUsers';
import { writeAudit } from '@/server/admin/audit';
import { ApiError } from '@/server/errors';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async (req) => {
  await requirePermission(req, 'users:manage');
  return ok(await listAdminUsers());
});

export const POST = route(async (req) => {
  requireCsrf(req);
  const session = await requirePermission(req, 'users:manage');
  const input = z.object({
    email: z.string().trim().email().max(160),
    fullName: z.string().trim().min(2).max(120),
    role: z.enum(['super_admin', 'admin', 'volunteer']),
  }).parse(await readJson(req));
  const result = await inviteAdminUser(input);
  await writeAudit({ req, adminId: session.admin.id, action: 'admin_user.invite', entityType: 'admin_user', entityId: result.user.id, after: result.user });
  return ok(result, 201);
});

export const PATCH = route(async (req) => {
  requireCsrf(req);
  const session = await requirePermission(req, 'users:manage');
  const p = new URL(req.url).searchParams;
  const id = p.get('id');
  if (!id) throw new ApiError(400, 'User id is required.');
  const input = z.object({
    role: z.enum(['super_admin', 'admin', 'volunteer']).optional(),
    isActive: z.boolean().optional(),
  }).parse(await readJson(req));
  const result = await updateAdminUser(id, input, session.admin.id);
  await writeAudit({ req, adminId: session.admin.id, action: 'admin_user.update', entityType: 'admin_user', entityId: id, before: result.before, after: result.after });
  return ok(result.after);
});
