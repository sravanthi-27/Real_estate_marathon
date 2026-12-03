import 'server-only';
import { ApiError } from '../errors';
import { getAdminClient } from '../supabase';
import { getProvider } from '../payments';
import { paymentCreateSchema, paymentVerifySchema } from '@/lib/validation/registration';
import { assertRegistrationAllowed } from './eventSettings';
import { sendRegistrationEmail } from './mailer';
import { logStructuredError } from '../logger';

async function loadOwnedRegistration(registrationId, token) {
  const { data, error } = await getAdminClient()
    .from('registrations').select('id, reference, status, amount_paise, access_token, category').eq('id', registrationId).maybeSingle();
  if (error) throw new ApiError(500, 'Could not load registration', error);
  if (!data || data.access_token !== token) throw new ApiError(404, 'Registration not found');
  return data;
}

export async function createPayment(input) {
  const { registrationId, token, method } = paymentCreateSchema.parse(input);
  const reg = await loadOwnedRegistration(registrationId, token);
  if (reg.status === 'confirmed') throw new ApiError(409, 'This registration is already paid.');
  await assertRegistrationAllowed(reg.category);

  const provider = getProvider();
  const order = await provider.createOrder({ amountPaise: reg.amount_paise, reference: reg.reference, registrationId: reg.id });
  const { error } = await getAdminClient().from('payments').insert({
    registration_id: reg.id, provider: provider.name, provider_order_id: order.orderId, method, amount_paise: reg.amount_paise, status: 'created',
  });
  if (error) throw new ApiError(500, 'Could not start the payment', error);

  return { provider: provider.name, orderId: order.orderId, keyId: order.keyId, amountPaise: reg.amount_paise, currency: 'INR', reference: reg.reference };
}

async function markPaid(payment, providerPaymentId, requestId) {
  const sb = getAdminClient();
  if (payment.status === 'paid') return { bibNumber: null, alreadyPaid: true };
  if (payment.status === 'refunded') throw new ApiError(409, 'A refunded payment cannot be confirmed.');
  const { data: bib, error: rpcError } = await sb.rpc('finalize_registration', { p_id: payment.registration_id });
  if (rpcError) throw new ApiError(500, 'Payment received but confirmation failed. Please contact support.', rpcError);
  const { data: updated, error } = await sb.from('payments')
    .update({ status: 'paid', provider_payment_id: providerPaymentId, paid_at: payment.paid_at || new Date().toISOString() })
    .eq('id', payment.id)
    .in('status', ['created', 'failed'])
    .select('id')
    .maybeSingle();
  if (error) throw new ApiError(500, 'Could not record payment', error);
  if (!updated) {
    const { data: latest, error: latestError } = await sb.from('payments').select('status').eq('id', payment.id).maybeSingle();
    if (latestError) throw new ApiError(500, 'Could not verify recorded payment.', latestError);
    if (latest?.status !== 'paid') throw new ApiError(409, 'Payment status changed before confirmation.');
    return { bibNumber: bib, alreadyPaid: true };
  }
  let emailSent = false;
  const { data: registration, error: registrationError } = await sb.from('registrations')
    .select('full_name,email,reference')
    .eq('id', payment.registration_id)
    .maybeSingle();
  if (registrationError) {
    logStructuredError({ requestId, event: 'mail.registration_lookup_failed', code: 'REGISTRATION_LOOKUP_FAILED', error: registrationError });
  } else if (registration) {
    const mail = await sendRegistrationEmail({ registration, kind: 'confirmed', requestId });
    emailSent = mail.sent;
  }
  return { bibNumber: bib, emailSent };
}

export async function markPaymentFailed(providerOrderId, providerPaymentId) {
  const sb = getAdminClient();
  const { data: payment, error } = await sb
    .from('payments')
    .select('*')
    .eq('provider_order_id', providerOrderId)
    .maybeSingle();
  if (error) throw new ApiError(500, 'Could not load payment failure.', error);
  if (!payment || payment.status === 'paid' || payment.status === 'refunded') return;
  const { error: updateError } = await sb.from('payments').update({
    status: 'failed',
    provider_payment_id: providerPaymentId || payment.provider_payment_id,
  }).eq('id', payment.id).eq('status', 'created');
  if (updateError) throw new ApiError(500, 'Could not record failed payment.', updateError);
}

export async function verifyPayment(input, requestId) {
  const { registrationId, token, orderId, paymentId, signature } = paymentVerifySchema.parse(input);
  const reg = await loadOwnedRegistration(registrationId, token);
  const sb = getAdminClient();
  const { data: payment, error } = await sb.from('payments').select('*').eq('registration_id', reg.id).eq('provider_order_id', orderId).maybeSingle();
  if (error) throw new ApiError(500, 'Could not load payment', error);
  if (!payment) throw new ApiError(404, 'Payment not found');
  if (payment.status === 'paid') return { reference: reg.reference, alreadyPaid: true };

  const valid = await getProvider(payment.provider).verify({ orderId, paymentId, signature });
  if (!valid) {
    const { error: updateError } = await sb.from('payments').update({ status: 'failed' }).eq('id', payment.id).eq('status', 'created');
    if (updateError) throw new ApiError(500, 'Could not record payment verification failure.', updateError);
    throw new ApiError(400, 'Payment verification failed. If money was deducted, contact support with your reference.');
  }
  await markPaid(payment, paymentId, requestId);
  return { reference: reg.reference };
}

/** Called by the gateway webhook so a payment is confirmed even if the browser tab was closed. */
export async function confirmPaymentByOrder(orderId, providerPaymentId, requestId) {
  const sb = getAdminClient();
  const { data: payment, error } = await sb.from('payments').select('*').eq('provider_order_id', orderId).maybeSingle();
  if (error) throw new ApiError(500, 'Could not load payment for confirmation.', error);
  if (!payment || payment.status === 'paid') return;
  await markPaid(payment, providerPaymentId, requestId);
}

export async function markPaymentRefunded(providerPaymentId, refund, requestId) {
  const sb = getAdminClient();
  const { data: payment, error } = await sb.from('payments')
    .select('id,registration_id,status,refund_reason,amount_paise')
    .eq('provider_payment_id', providerPaymentId)
    .maybeSingle();
  if (error) throw new ApiError(500, 'Could not load payment for refund processing.', error);
  if (!payment) return;

  let transitioned = false;
  if (payment.status !== 'refunded') {
    const { data: updated, error: updateError } = await sb.from('payments').update({
      status: 'refunded',
      refund_id: refund.id || refund.refund_id || null,
      refunded_at: refund.created_at ? new Date(refund.created_at * 1000).toISOString() : new Date().toISOString(),
      refund_amount_paise: refund.amount || payment.amount_paise,
      refund_reason: refund.reason || refund.notes?.reason || payment.refund_reason,
    }).eq('id', payment.id).in('status', ['paid', 'created', 'failed']).select('id').maybeSingle();
    if (updateError) throw new ApiError(500, 'Could not record processed refund.', updateError);
    transitioned = Boolean(updated);
  }

  const { data: registration, error: registrationLoadError } = await sb.from('registrations')
    .select('id,reference,full_name,email,status,cancelled_at')
    .eq('id', payment.registration_id)
    .maybeSingle();
  if (registrationLoadError) throw new ApiError(500, 'Could not load registration for refund cancellation.', registrationLoadError);
  if (!registration) return;
  if (registration.status !== 'cancelled') {
    const { error: registrationError } = await sb.from('registrations').update({
      status: 'cancelled',
      cancelled_at: new Date().toISOString(),
      cancel_reason: refund.reason || refund.notes?.reason || payment.refund_reason || 'Payment refunded',
    }).eq('id', payment.registration_id).neq('status', 'cancelled');
    if (registrationError) throw new ApiError(500, 'Refund was recorded but registration cancellation failed.', registrationError);
  }
  const mail = transitioned
    ? await sendRegistrationEmail({ registration, kind: 'refunded', requestId })
    : null;
  return { emailStatus: mail ? (mail.sent ? 'sent' : mail.reason) : null };
}

export async function reconcilePayments(requestId, limit = 100) {
  const sb = getAdminClient();
  const now = Date.now();
  const cutoff = new Date(now - 15 * 60 * 1000).toISOString();
  const batchLimit = Math.min(Math.max(Number(limit) || 100, 1), 100);
  const { data: payments, error } = await sb
    .from('payments')
    .select('id,registration_id,provider,provider_order_id,status,paid_at,reconciliation_checked_at')
    .eq('status', 'created')
    .eq('provider', 'razorpay')
    .lt('created_at', cutoff)
    .or(`reconciliation_checked_at.is.null,reconciliation_checked_at.lt.${cutoff}`)
    .order('reconciliation_checked_at', { ascending: true, nullsFirst: true })
    .order('created_at', { ascending: true })
    .limit(batchLimit + 1);
  if (error) throw new ApiError(500, 'Could not load payments for reconciliation.', error);

  const hasMore = (payments || []).length > batchLimit;
  const batch = (payments || []).slice(0, batchLimit);
  let reconciled = 0;
  let failed = 0;
  let errors = 0;
  for (let offset = 0; offset < batch.length; offset += 5) {
    await Promise.all(batch.slice(offset, offset + 5).map(async (payment) => {
      try {
        const provider = getProvider(payment.provider);
        const order = await provider.getOrder(payment.provider_order_id);
        const items = await provider.getOrderPayments(payment.provider_order_id);
        const captured = items.find((item) => item.status === 'captured');
        if (captured) {
          await markPaid(payment, captured.id, requestId);
          reconciled += 1;
        } else if (order.status === 'paid' && !items.some((item) => item.status === 'captured')) {
          throw new ApiError(502, 'The Razorpay order is paid but no captured payment is available yet.');
        } else if (items.length === 0 || items.every((item) => item.status === 'failed')) {
          await markPaymentFailed(payment.provider_order_id, items[0]?.id);
          failed += 1;
        }
      } catch (error) {
        errors += 1;
        logStructuredError({ requestId, event: 'payment.reconcile_failed', code: 'RECONCILE_FAILED', error });
      }
      const { error: checkedError } = await sb.from('payments')
        .update({ reconciliation_checked_at: new Date().toISOString() })
        .eq('id', payment.id)
        .eq('status', 'created');
      if (checkedError) {
        errors += 1;
        logStructuredError({
          requestId,
          event: 'payment.reconcile_checkpoint_failed',
          code: 'RECONCILE_CHECKPOINT_FAILED',
          error: checkedError,
        });
      }
    }));
  }
  return { reconciled, failed, errors, hasMore };
}

export async function refundPaidPayment(paymentId, reason, adminId, requestId) {
  const sb = getAdminClient();
  const { data: payment, error } = await sb.from('payments').select('*').eq('id', paymentId).maybeSingle();
  if (error) throw new ApiError(500, 'Could not load payment.', error);
  if (!payment) throw new ApiError(404, 'Payment not found.');
  if (payment.status === 'refunded') throw new ApiError(409, 'This payment has already been refunded.');
  if (payment.status !== 'paid') throw new ApiError(409, 'Only paid payments can be refunded.');
  if (!payment.provider_payment_id) throw new ApiError(409, 'The provider payment reference is missing.');
  const { data: registration, error: registrationLoadError } = await sb.from('registrations')
    .select('id,reference,full_name,email')
    .eq('id', payment.registration_id)
    .maybeSingle();
  if (registrationLoadError) throw new ApiError(500, 'Could not load registration for refund notification.', registrationLoadError);

  const provider = getProvider(payment.provider);
  if (provider.name !== 'razorpay' || typeof provider.refundPayment !== 'function') {
    throw new ApiError(409, 'Refunds are only supported through Razorpay.');
  }
  const refund = await provider.refundPayment(payment.provider_payment_id, payment.amount_paise, reason, `rem-refund-${payment.id}`);
  const { data: updated, error: updateError } = await sb.from('payments').update({
    status: 'refunded',
    refund_id: refund.id,
    refunded_at: new Date().toISOString(),
    refund_amount_paise: refund.amount || payment.amount_paise,
    refund_reason: reason,
  }).eq('id', payment.id).eq('status', 'paid').select('*').maybeSingle();
  if (updateError) throw new ApiError(500, 'Refund was created but could not be recorded locally.', updateError);
  if (!updated) {
    const { data: current, error: currentError } = await sb.from('payments').select('status').eq('id', payment.id).maybeSingle();
    if (currentError) throw new ApiError(500, 'Could not verify refund status.', currentError);
    if (current?.status === 'refunded') throw new ApiError(409, 'This payment has already been refunded.');
    throw new ApiError(409, 'Payment status changed before refund was recorded.');
  }

  const { error: registrationError } = await sb.from('registrations').update({
    status: 'cancelled',
    cancelled_at: new Date().toISOString(),
    cancel_reason: reason,
    cancelled_by: adminId,
  }).eq('id', payment.registration_id);
  if (registrationError) throw new ApiError(500, 'Refund was recorded but registration cancellation failed.', registrationError);
  const mail = updated && registration
    ? await sendRegistrationEmail({ registration, kind: 'refunded', requestId })
    : null;
  return { ...updated, emailStatus: mail ? (mail.sent ? 'sent' : mail.reason) : null };
}

export async function manuallyConfirmPayment(registrationId, reference, requestId) {
  const sb = getAdminClient();
  const { data: result, error: finalizeError } = await sb.rpc('finalize_manual_payment', {
    p_registration_id: registrationId,
    p_reference: reference,
  });
  if (finalizeError) {
    if (finalizeError.message?.includes('registration_not_found')) throw new ApiError(404, 'Registration not found.');
    if (finalizeError.message?.includes('registration_already_confirmed')) throw new ApiError(409, 'This registration is already confirmed.');
    if (finalizeError.message?.includes('payment_already_recorded')) {
      throw new ApiError(409, 'A payment is already recorded; reconcile it instead of manually confirming.');
    }
    throw new ApiError(500, 'Could not record manual payment.', finalizeError);
  }

  const [registrationResult, paymentResult] = await Promise.all([
    sb.from('registrations')
      .select('id,reference,full_name,email,status,category,bib_number,amount_paise')
      .eq('id', registrationId)
      .single(),
    sb.from('payments')
      .select('id,registration_id,provider,provider_order_id,provider_payment_id,method,amount_paise,status,paid_at')
      .eq('id', result.paymentId)
      .single(),
  ]);
  if (registrationResult.error) throw new ApiError(500, 'Manual payment was recorded but registration could not be reloaded.', registrationResult.error);
  if (paymentResult.error) throw new ApiError(500, 'Manual payment was recorded but payment could not be reloaded.', paymentResult.error);
  const registration = registrationResult.data;
  const payment = paymentResult.data;
  const mail = result.alreadyRecorded
    ? null
    : await sendRegistrationEmail({ registration, kind: 'confirmed', requestId });
  return {
    registration,
    payment,
    alreadyRecorded: result.alreadyRecorded,
    emailStatus: mail ? (mail.sent ? 'sent' : mail.reason) : null,
  };
}
