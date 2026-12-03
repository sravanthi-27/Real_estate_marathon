import { route, ok, readJson } from '@/server/http';
import { requirePermission, requireCsrf } from '@/server/admin/rbac';
import { getEventSettings } from '@/server/services/eventSettings';
import { getAdminClient } from '@/server/supabase';
import { ApiError } from '@/server/errors';
import { writeAudit } from '@/server/admin/audit';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async (req) => {
  await requirePermission(req, 'event_settings');
  return ok(await getEventSettings({ includeConfirmedCounts: true }));
});

const settingsSchema = z.object({
  reason: z.string().trim().min(3).max(500).optional(),
  eventStart: z.string().datetime({ offset: true }),
  registrationOpenAt: z.string().datetime({ offset: true }).nullable().optional(),
  registrationCloseAt: z.string().datetime({ offset: true }).nullable().optional(),
  registrationOverride: z.enum(['auto', 'force_open', 'force_closed']),
  capacity: z.record(z.number().int().nonnegative()),
  pricing: z.object({
    baseFamilyPassPaise: z.number().int().nonnegative(),
    includedFamilyMembers: z.number().int().nonnegative(),
    extraMemberPaise: z.number().int().nonnegative(),
    processingFeePaise: z.number().int().nonnegative(),
  }),
  pendingHoldMinutes: z.number().int().positive(),
  idProofRetentionDays: z.number().int().min(1).max(3650),
  announcement: z.string().max(500).nullable(),
  announcementActive: z.boolean(),
  maintenanceMode: z.boolean(),
});

export const PUT = route(async (req) => {
  requireCsrf(req);
  const session = await requirePermission(req, 'event_settings');
  const input = settingsSchema.parse(await readJson(req));
  const before = await getEventSettings({ includeConfirmedCounts: true });
  const risky = input.registrationOverride === 'force_closed'
    || input.maintenanceMode
    || input.idProofRetentionDays < (before.idProofRetentionDays || 90)
    || Object.entries(input.capacity).some(([category, capacity]) => {
      const confirmed = before.confirmedByCategory?.[category] || 0;
      return capacity < confirmed;
    });
  if (risky && !input.reason) {
    throw new ApiError(400, 'A reason is required for risky event settings.');
  }
  const sb = getAdminClient();
  const { error } = await sb.from('event_settings').upsert({
    id: 1,
    event_start: input.eventStart,
    registration_open_at: input.registrationOpenAt || null,
    registration_close_at: input.registrationCloseAt || null,
    registration_override: input.registrationOverride,
    capacity: input.capacity,
    pricing: input.pricing,
    pending_hold_minutes: input.pendingHoldMinutes,
    id_proof_retention_days: input.idProofRetentionDays,
    announcement: input.announcement,
    announcement_active: input.announcementActive,
    maintenance_mode: input.maintenanceMode,
    updated_by: session.admin.id,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new ApiError(500, 'Could not save event settings.', error);
  await writeAudit({
    req,
    adminId: session.admin.id,
    action: 'event_settings.update',
    entityType: 'event_settings',
    entityId: '1',
    before,
    after: input,
    reason: input.reason,
  });
  return ok(await getEventSettings({ includeConfirmedCounts: true }));
});
