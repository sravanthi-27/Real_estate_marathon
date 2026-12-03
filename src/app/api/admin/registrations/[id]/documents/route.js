import { route, ok } from '@/server/http';
import { requirePermission } from '@/server/admin/rbac';
import { getAdminClient } from '@/server/supabase';
import { ApiError } from '@/server/errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async (req, { params }) => {
  await requirePermission(req, 'registrations:read');
  const path = new URL(req.url).searchParams.get('path');
  if (!path) throw new ApiError(400, 'Document path is required.');
  const sb = getAdminClient();
  const { data: registration, error } = await sb
    .from('registrations')
    .select('photo_path,id_proof_path')
    .eq('id', params.id)
    .maybeSingle();
  if (error) throw new ApiError(500, 'Could not load registration.', error);
  if (!registration || ![registration.photo_path, registration.id_proof_path].includes(path)) {
    throw new ApiError(404, 'Document not found.');
  }
  const { data, error: signedError } = await sb.storage
    .from(process.env.SUPABASE_STORAGE_BUCKET || 'registration-docs')
    .createSignedUrl(path, 60);
  if (signedError) throw new ApiError(500, 'Could not create document link.', signedError);
  return ok({ url: data.signedUrl, expiresInSeconds: 60 });
});
