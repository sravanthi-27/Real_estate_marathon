import { route, ok } from '@/server/http';
import { requirePermission } from '@/server/admin/rbac';
import { getAdminClient } from '@/server/supabase';
import { ApiError } from '@/server/errors';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async (req) => {
  const session = await requirePermission(req, 'payments:read');
  const p = new URL(req.url).searchParams;
  const filters = z.object({
    status: z.enum(['created', 'paid', 'failed', 'refunded']).optional(),
    method: z.enum(['upi', 'card', 'netbanking', 'manual']).optional(),
    from: z.string().date().optional(),
    to: z.string().date().optional(),
    queue: z.enum(['stuck_failed']).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(25),
  }).parse({
    status: p.get('status') || undefined,
    method: p.get('method') || undefined,
    from: p.get('from') || undefined,
    to: p.get('to') || undefined,
    queue: p.get('queue') || undefined,
    page: p.get('page') || undefined,
    limit: p.get('limit') || undefined,
  });
  if (filters.from && filters.to && filters.from > filters.to) throw new ApiError(400, 'The start date must be before the end date.');
  const offset = (filters.page - 1) * filters.limit;
  let query = getAdminClient()
    .from('payments')
    .select('*,registrations(id,reference,full_name,status,category)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + filters.limit - 1);
  if (filters.status) query = query.eq('status', filters.status);
  if (filters.method) query = query.eq('method', filters.method);
  if (filters.from) query = query.gte('created_at', `${filters.from}T00:00:00.000Z`);
  if (filters.to) query = query.lt('created_at', new Date(new Date(`${filters.to}T00:00:00.000Z`).getTime() + 86400000).toISOString());
  if (filters.queue) {
    const cutoff = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    query = query.or(`status.eq.failed,and(status.eq.created,created_at.lt.${cutoff})`);
  }
  const { data, count, error } = await query;
  if (error) throw new ApiError(500, 'Could not load payments.', error);
  const { data: statusCounts, error: countError } = await getAdminClient().rpc('admin_payment_status_counts');
  if (countError) throw new ApiError(500, 'Could not load payment status counts.', countError);
  return ok({
    rows: data || [],
    total: count || 0,
    page: filters.page,
    limit: filters.limit,
    statusCounts: statusCounts || {},
    canRefund: session.admin.role === 'super_admin',
    canManualConfirm: session.admin.role === 'super_admin',
  });
});
