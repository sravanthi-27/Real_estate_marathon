import { route, ok } from '@/server/http';
import { requirePermission } from '@/server/admin/rbac';
import { getAdminClient } from '@/server/supabase';
import { ApiError } from '@/server/errors';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
});

export const GET = route(async (req) => {
  await requirePermission(req, 'audit:read');
  const params = new URL(req.url).searchParams;
  const filters = z.object({
    adminId: z.string().uuid().optional(),
    action: z.string().trim().max(120).optional(),
    entity: z.string().trim().max(120).optional(),
    from: dateSchema.optional(),
    to: dateSchema.optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(25),
  }).parse({
    adminId: params.get('adminId') || undefined,
    action: params.get('action') || undefined,
    entity: params.get('entity') || undefined,
    from: params.get('from') || undefined,
    to: params.get('to') || undefined,
    page: params.get('page') || undefined,
    pageSize: params.get('pageSize') || undefined,
  });
  if (filters.from && filters.to && filters.from > filters.to) {
    throw new ApiError(400, 'The start date must be on or before the end date.');
  }

  let query = getAdminClient()
    .from('audit_logs')
    .select('id,admin_id,action,entity_type,entity_id,before,after,reason,ip,created_at,admin_users(full_name,email,role)', { count: 'exact' })
    .order('created_at', { ascending: false });
  if (filters.adminId) query = query.eq('admin_id', filters.adminId);
  if (filters.action) query = query.ilike('action', `%${filters.action}%`);
  if (filters.entity) query = query.ilike('entity_type', `%${filters.entity}%`);
  if (filters.from) query = query.gte('created_at', `${filters.from}T00:00:00.000Z`);
  if (filters.to) {
    const end = new Date(`${filters.to}T00:00:00.000Z`);
    end.setUTCDate(end.getUTCDate() + 1);
    query = query.lt('created_at', end.toISOString());
  }
  const start = (filters.page - 1) * filters.pageSize;
  const { data, error, count } = await query.range(start, start + filters.pageSize - 1);
  if (error) throw new ApiError(500, 'Could not load audit log.', error);
  return ok({ items: data || [], total: count || 0, page: filters.page, pageSize: filters.pageSize });
});
