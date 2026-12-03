import { NextResponse } from 'next/server';
import { route, ok } from '@/server/http';
import { ApiError } from '@/server/errors';
import { requirePermission } from '@/server/admin/rbac';
import { getAdminClient } from '@/server/supabase';
import { writeAudit } from '@/server/admin/audit';
import { z } from 'zod';
import { escapeCsvCell } from '@/lib/csv';
import { getRequestId, logStructuredError } from '@/server/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const EXPORT_PAGE_SIZE = 500;
const encoder = new TextEncoder();

function csvRow(row) {
  return `${row.map(escapeCsvCell).join(',')}\r\n`;
}

export const GET = route(async (req) => {
  const session = await requirePermission(req, 'exports:read');
  const params = new URL(req.url).searchParams;
  const filters = z.object({
    search: z.string().trim().max(120).default(''),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(25),
    format: z.enum(['csv']).optional(),
  }).parse({
    search: params.get('search') || '',
    page: params.get('page') || undefined,
    limit: params.get('limit') || undefined,
    format: params.get('format') || undefined,
  });
  const sb = getAdminClient();
  const search = filters.search.replace(/[%_(),\\]/g, ' ');

  if (filters.format === 'csv') {
    const requestId = getRequestId(req);
    await writeAudit({
      req,
      adminId: session.admin.id,
      action: 'newsletter.export',
      entityType: 'newsletter_subscribers',
      after: { filtered: Boolean(search.trim()) },
    });
    let cursor = null;
    let finished = false;
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(csvRow(['Email', 'Subscribed at'])));
      },
      async pull(controller) {
        if (finished) return;
        try {
          let query = sb.from('newsletter_subscribers')
            .select('id,email,created_at')
            .order('created_at', { ascending: false })
            .order('id')
            .limit(EXPORT_PAGE_SIZE);
          if (search.trim()) query = query.ilike('email', `%${search}%`);
          if (cursor) {
            query = query.or(`created_at.lt.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.gt.${cursor.id})`);
          }
          const { data, error } = await query;
          if (error) throw error;
          const rows = data || [];
          if (!rows.length) {
            finished = true;
            controller.close();
            return;
          }
          controller.enqueue(encoder.encode(rows.map((row) => csvRow([row.email, row.created_at])).join('')));
          if (rows.length < EXPORT_PAGE_SIZE) {
            finished = true;
            controller.close();
          } else {
            const last = rows[rows.length - 1];
            cursor = { createdAt: last.created_at, id: last.id };
          }
        } catch (error) {
          finished = true;
          logStructuredError({ requestId, event: 'admin.newsletter_export_failed', code: 'EXPORT_PAGE_FAILED', error });
          controller.error(new Error('Export could not be completed.'));
        }
      },
    });
    return new NextResponse(stream, {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv"`,
        'cache-control': 'no-store',
      },
    });
  }

  let query = sb.from('newsletter_subscribers')
    .select('id,email,created_at', { count: 'exact' })
    .order('created_at', { ascending: false });
  if (search.trim()) query = query.ilike('email', `%${search}%`);
  const { data, count, error } = await query.range((filters.page - 1) * filters.limit, filters.page * filters.limit - 1);
  if (error) throw new ApiError(500, 'Could not load newsletter subscribers.', error);
  return ok({ rows: data || [], total: count || 0, page: filters.page, limit: filters.limit });
});
