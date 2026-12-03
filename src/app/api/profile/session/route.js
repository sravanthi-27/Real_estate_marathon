import { route, ok } from '@/server/http';
import { getProfileSessionStatus } from '@/server/services/profiles';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async (req) => ok(
  await getProfileSessionStatus(req.cookies.get('rem-profile-session')?.value),
), { bucket: 'profile-session', limit: 120 });
