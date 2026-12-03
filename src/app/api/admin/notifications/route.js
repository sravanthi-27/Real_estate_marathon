import { route, ok } from '@/server/http';
import { requirePermission } from '@/server/admin/rbac';
import { countNewContactEnquiries } from '@/server/services/adminEnquiries';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async (req) => {
  await requirePermission(req, 'enquiries:manage');
  return ok({ newContactEnquiries: await countNewContactEnquiries() });
}, { bucket: 'admin-notifications', limit: 120 });
