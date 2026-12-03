import { route, ok } from '@/server/http';
import { requirePermission } from '@/server/admin/rbac';
import { searchAdminCheckins } from '@/server/services/adminCheckins';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async (req) => {
  const session = await requirePermission(req, 'checkin');
  const query = z.string().trim().max(120).parse(new URL(req.url).searchParams.get('q') || '');
  return ok(await searchAdminCheckins(query, session.admin.role));
});
