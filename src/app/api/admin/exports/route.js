import { NextResponse } from 'next/server';
import { route } from '@/server/http';
import { requirePermission } from '@/server/admin/rbac';
import { getAdminClient } from '@/server/supabase';
import { writeAudit } from '@/server/admin/audit';
import { ApiError } from '@/server/errors';
import { escapeCsvCell } from '@/lib/csv';
import { logStructuredError, getRequestId } from '@/server/logger';
import { CATEGORIES } from '@/config/registration';
import { ADMIN_EXPORT_TEXT } from '@/config/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const PAGE_SIZE = 500;
const encoder = new TextEncoder();

function csvRow(row) {
  return `${row.map(escapeCsvCell).join(',')}\r\n`;
}

function pagedCsvStream({ headers, loadPage, mapRows }) {
  let cursor = null;
  let finished = false;
  return new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(csvRow(headers)));
    },
    async pull(controller) {
      if (finished) return;
      try {
        const { rows, nextCursor } = await loadPage(cursor);
        if (!rows.length) {
          finished = true;
          controller.close();
          return;
        }
        controller.enqueue(encoder.encode(rows.map((row) => csvRow(mapRows(row))).join('')));
        if (rows.length < PAGE_SIZE) {
          finished = true;
          controller.close();
        } else {
          cursor = nextCursor;
        }
      } catch (error) {
        finished = true;
        controller.error(error);
      }
    },
  });
}

export const GET = route(async (req) => {
  const session = await requirePermission(req, 'exports:read');
  if (!['super_admin', 'admin'].includes(session.admin.role)) {
    throw new ApiError(403, 'Volunteer accounts cannot export data.');
  }
  const type = new URL(req.url).searchParams.get('type') || 'registrations';
  const sb = getAdminClient();
  let headers;
  let loadPage;
  let mapRows;
  if (type === 'registrations') {
    headers = ['Reference', 'Name', 'Email', 'Mobile', 'Category', 'Status', 'Bib', 'T-shirt', 'Created'];
    loadPage = async (cursor) => {
      let query = sb.from('registrations')
        .select('reference,full_name,email,mobile,category,status,bib_number,tshirt_size,created_at,id')
        .order('created_at')
        .order('id')
        .limit(PAGE_SIZE);
      if (cursor) query = query.or(`created_at.gt.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.gt.${cursor.id})`);
      const { data, error } = await query;
      if (error) throw error;
      const rows = data || [];
      const last = rows[rows.length - 1];
      return { rows, nextCursor: last ? { createdAt: last.created_at, id: last.id } : null };
    };
    mapRows = (r) => [r.reference, r.full_name, r.email, r.mobile, r.category, r.status, r.bib_number, r.tshirt_size, r.created_at];
  } else if (type === 'family') {
    headers = ['Bib', 'Name', 'Relationship', 'Category', 'T-shirt', 'Registration reference'];
    loadPage = async (cursor) => {
      let query = sb.from('family_members')
        .select('id,bib_number,full_name,relationship,category,tshirt_size,created_at,registrations(reference)')
        .order('created_at')
        .order('id')
        .limit(PAGE_SIZE);
      if (cursor) query = query.or(`created_at.gt.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.gt.${cursor.id})`);
      const { data, error } = await query;
      if (error) throw error;
      const rows = data || [];
      const last = rows[rows.length - 1];
      return { rows, nextCursor: last ? { createdAt: last.created_at, id: last.id } : null };
    };
    mapRows = (r) => [r.bib_number, r.full_name, r.relationship, r.category, r.tshirt_size, r.registrations?.reference];
  } else if (type === 'tshirts') {
    headers = ['T-shirt', 'Category', 'Count'];
    const { data, error } = await sb.rpc('admin_tshirt_counts');
    if (error) throw new ApiError(500, 'Could not load T-shirt counts.', error);
    loadPage = async (cursor) => ({ rows: cursor ? [] : (data || []), nextCursor: null });
    mapRows = (r) => [r.tshirtSize, r.category, r.count];
  } else if (type === 'bibs') {
    headers = ADMIN_EXPORT_TEXT.bibTimingHeaders;
    loadPage = async (cursor) => {
      const { data, error } = await sb.rpc('admin_bib_timing_page', {
        p_after_bib: cursor?.bibNumber ?? null,
        p_after_id: cursor?.id ?? null,
        p_limit: PAGE_SIZE,
      });
      if (error) throw error;
      const rows = data || [];
      const last = rows[rows.length - 1];
      return { rows, nextCursor: last ? { bibNumber: last.bibNumber, id: last.id } : null };
    };
    mapRows = (r) => {
      const timing = CATEGORIES.find(({ id }) => id === r.category);
      return [
        r.bibNumber,
        r.reference,
        r.name,
        r.participantType,
        r.category,
        timing?.wave,
        timing?.reporting,
        timing?.start,
        r.status,
      ];
    };
  } else if (type === 'newsletter') {
    headers = ['Email', 'Subscribed at'];
    loadPage = async (cursor) => {
      let query = sb.from('newsletter_subscribers')
        .select('id,email,created_at')
        .order('created_at', { ascending: false })
        .order('id')
        .limit(PAGE_SIZE);
      if (cursor) query = query.or(`created_at.lt.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.gt.${cursor.id})`);
      const { data, error } = await query;
      if (error) throw error;
      const rows = data || [];
      const last = rows[rows.length - 1];
      return { rows, nextCursor: last ? { createdAt: last.created_at, id: last.id } : null };
    };
    mapRows = (r) => [r.email, r.created_at];
  } else {
    throw new ApiError(400, 'Unknown export type.');
  }

  await writeAudit({ req, adminId: session.admin.id, action: 'export.create', entityType: 'export', entityId: type });
  const requestId = getRequestId(req);
  const body = pagedCsvStream({
    headers,
    loadPage: async (cursor) => {
      try {
        return await loadPage(cursor);
      } catch (error) {
        logStructuredError({ requestId, event: 'admin.export_page_failed', code: 'EXPORT_PAGE_FAILED', error });
        throw new Error('Export could not be completed.');
      }
    },
    mapRows,
  });
  return new NextResponse(body, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${type}-${new Date().toISOString().slice(0, 10)}.csv"`,
      'cache-control': 'no-store',
    },
  });
});
