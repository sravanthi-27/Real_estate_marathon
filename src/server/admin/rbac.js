import 'server-only';
import { PERMISSIONS } from '@/config/admin';
import { ApiError } from '../errors';
import { getAdminSession } from './auth';

export async function requirePermission(req, permission) {
  const token = req.cookies?.get('rem-admin-session')?.value;
  const session = await getAdminSession(token);
  if (!session) throw new ApiError(401, 'Please sign in to continue.');
  const setupRequired = session.admin.mustChangePassword
    || (session.admin.role === 'super_admin' && !session.admin.totpConfirmed);
  const setupEndpoint = [
    '/api/admin/account',
    '/api/admin/account/totp',
    '/api/admin/logout-others',
    '/api/admin/auth/me',
    '/api/admin/auth/logout',
    '/api/admin/logout',
  ].includes(new URL(req.url).pathname);
  if (setupRequired && !setupEndpoint) {
    throw new ApiError(403, 'Complete the required account security setup before using the admin panel.');
  }
  if (!PERMISSIONS[permission]?.includes(session.admin.role)) {
    throw new ApiError(403, 'You do not have permission to perform this action.');
  }
  return session;
}

export function requireCsrf(req) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return;
  const origin = req.headers.get('origin');
  const host = req.headers.get('host');
  if (!origin || !host) throw new ApiError(403, 'Invalid request origin.');
  let originUrl;
  try {
    originUrl = new URL(origin);
  } catch {
    throw new ApiError(403, 'Invalid request origin.');
  }
  const allowedOrigins = (process.env.ADMIN_ALLOWED_ORIGINS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => {
      try {
        const parsed = new URL(value);
        if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== value.replace(/\/$/, '')) {
          throw new Error('Invalid origin');
        }
        return parsed.origin;
      } catch {
        throw new ApiError(500, 'ADMIN_ALLOWED_ORIGINS contains an invalid origin.');
      }
    });
  if (originUrl.host.toLowerCase() !== host.toLowerCase() && !allowedOrigins.includes(originUrl.origin)) {
    throw new ApiError(403, 'Invalid request origin.');
  }
}
