import { route, ok } from '@/server/http';
import { ApiError } from '@/server/errors';
import { razorpayProvider } from '@/server/payments/razorpay';
import { confirmPaymentByOrder, markPaymentFailed, markPaymentRefunded } from '@/server/services/payments';
import { getRequestId } from '@/server/logger';

export const runtime = 'nodejs';

/** Razorpay webhook: set URL to https://YOUR-DOMAIN/api/payments/webhook */
export const POST = route(async (req) => {
  const requestId = getRequestId(req);
  const raw = await req.text();
  if (!razorpayProvider.verifyWebhook(raw, req.headers.get('x-razorpay-signature'))) throw new ApiError(401, 'Invalid signature');
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    throw new ApiError(400, 'Invalid webhook payload');
  }
  const entity = event?.payload?.payment?.entity;
  if (entity?.order_id && event.event === 'payment.captured') {
    await confirmPaymentByOrder(entity.order_id, entity.id, requestId);
  }
  if (entity?.order_id && event.event === 'payment.failed') {
    await markPaymentFailed(entity.order_id, entity.id);
  }
  if (event.event === 'order.paid') {
    const orderId = event?.payload?.order?.entity?.id;
    if (orderId) {
      const payments = await razorpayProvider.getOrderPayments(orderId);
      const captured = payments.find((payment) => payment.status === 'captured');
      if (captured) await confirmPaymentByOrder(orderId, captured.id, requestId);
    }
  }
  if (event.event === 'refund.processed' || event.event === 'payment.refunded') {
    const refundEntity = event?.payload?.refund?.entity || event?.payload?.payment?.entity;
    const providerPaymentId = refundEntity?.payment_id || (event.event === 'payment.refunded' ? refundEntity?.id : null);
    if (providerPaymentId) {
      await markPaymentRefunded(providerPaymentId, {
        ...refundEntity,
        id: event.event === 'refund.processed' ? refundEntity.id : refundEntity.refund_id,
      }, requestId);
    }
  }
  return ok({ received: true });
}, { bucket: 'razorpay-webhook', limit: 300, windowMs: 10 * 60 * 1000 });
