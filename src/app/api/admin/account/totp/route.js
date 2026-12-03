import { route, ok, readJson } from '@/server/http';
import { requirePermission, requireCsrf } from '@/server/admin/rbac';
import { getAdminClient } from '@/server/supabase';
import { createTotp, encryptSecret, decryptSecret, verifyTotp, generateRecoveryCodes } from '@/server/admin/totp';
import { writeAudit } from '@/server/admin/audit';
import { ApiError } from '@/server/errors';
import { enforceRateLimit } from '@/server/rateLimit';
import { z } from 'zod';
import QRCode from 'qrcode';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = route(async (req) => {
  requireCsrf(req);
  const session = await requirePermission(req, 'checkin');
  const input = z.object({
    action: z.enum(['begin', 'confirm']),
    code: z.string().trim().optional(),
  }).parse(await readJson(req));
  if (input.action === 'confirm') await enforceRateLimit(req, 'admin-2fa-setup', 5, 15 * 60 * 1000);
  const sb = getAdminClient();
  const { data: admin, error: loadError } = await sb.from('admin_users')
    .select('id,email,totp_secret_enc,totp_confirmed,totp_recovery_codes_hashes')
    .eq('id', session.admin.id)
    .maybeSingle();
  if (loadError) throw new ApiError(500, 'Could not load 2FA settings.', loadError);
  if (!admin) throw new ApiError(404, 'Admin user not found.');

  if (input.action === 'begin') {
    if (admin.totp_confirmed) throw new ApiError(409, 'Two-factor authentication is already enabled.');
    const setup = createTotp(admin.email);
    const { error } = await sb.from('admin_users').update({
      totp_secret_enc: encryptSecret(setup.secret),
      totp_confirmed: false,
      totp_recovery_codes_hashes: [],
    }).eq('id', session.admin.id);
    if (error) throw new ApiError(500, 'Could not save 2FA setup.', error);
    const qr = await QRCode.toDataURL(setup.uri);
    await writeAudit({
      req,
      adminId: session.admin.id,
      action: 'admin_account.totp_setup_started',
      entityType: 'admin_user',
      entityId: session.admin.id,
      before: { totpConfirmed: false },
      after: { totpSetupStarted: true },
    });
    return ok({ qr, secret: setup.secret, secretConfigured: true });
  }

  if (!admin.totp_secret_enc) throw new ApiError(400, 'Begin 2FA setup first.');
  if (admin.totp_confirmed) throw new ApiError(409, 'Two-factor authentication is already enabled.');
  if (!verifyTotp(decryptSecret(admin.totp_secret_enc), input.code)) {
    throw new ApiError(400, 'The authenticator code is incorrect.');
  }
  const recovery = generateRecoveryCodes();
  const { error } = await sb.from('admin_users').update({
    totp_confirmed: true,
    totp_recovery_codes_hashes: recovery.hashes,
  }).eq('id', session.admin.id);
  if (error) throw new ApiError(500, 'Could not confirm 2FA setup.', error);
  await writeAudit({
    req,
    adminId: session.admin.id,
    action: 'admin_account.totp_confirm',
    entityType: 'admin_user',
    entityId: session.admin.id,
    before: { totpConfirmed: false },
    after: { totpConfirmed: true, recoveryCodesGenerated: recovery.codes.length },
  });
  return ok({ confirmed: true, recoveryCodes: recovery.codes });
});
