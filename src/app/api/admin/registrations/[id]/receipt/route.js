import 'server-only';
import { NextResponse } from 'next/server';
import { route, readJson } from '@/server/http';
import { requirePermission, requireCsrf } from '@/server/admin/rbac';
import { createAdminRegistrationReceipt } from '@/server/services/registrationReceipt';
import { writeAudit } from '@/server/admin/audit';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = route(async (req, { params }) => {
  requireCsrf(req);
  const session = await requirePermission(req, 'registrations:edit');
  const { reason } = z.object({ reason: z.string().trim().min(3).max(500) }).parse(await readJson(req));
  const pdf = await createAdminRegistrationReceipt(params.id);
  await writeAudit({
    req,
    adminId: session.admin.id,
    action: 'registration.receipt_regenerate',
    entityType: 'registration',
    entityId: params.id,
    after: { generated: true },
    reason,
  });
  const filename = `Marathon_Registration_Receipt_${params.id.replace(/[^a-zA-Z0-9_-]/g, '')}.pdf`;
  return new NextResponse(pdf, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
    },
  });
});
