import { route, ok } from '@/server/http';
import { reconcilePayments } from '@/server/services/payments';
import { ApiError } from '@/server/errors';
import { getRequestId } from '@/server/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = route(async (req) => {
  const auth = req.headers.get('authorization');
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    throw new ApiError(401, 'Unauthorized');
  }
  const result = await reconcilePayments(getRequestId(req));
  return ok(result);
});
