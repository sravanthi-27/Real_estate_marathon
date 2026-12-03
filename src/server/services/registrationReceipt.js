import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { getAdminClient } from '@/server/supabase';
import { CATEGORIES, PACER_GROUPS } from '@/config/registration';
import { EVENT, KIT_PICKUP, SITE } from '@/config/site';
import { createRegistrationReceiptPdf } from '@/lib/registrationReceiptPdf';
import { ApiError } from '../errors';
import { getPublicRegistration } from './registrations';

async function renderReceipt(registration) {
  const logoBytes = await readFile(path.join(process.cwd(), 'public', 'images', 'logo.png'));
  return createRegistrationReceiptPdf(registration, { event: EVENT, kitPickup: KIT_PICKUP, site: SITE, pacerGroups: PACER_GROUPS, logoBytes });
}

export async function createRegistrationReceipt(reference, token) {
  const registration = await getPublicRegistration(reference, token);
  if (registration.status !== 'confirmed' || !registration.payment?.paidAt) {
    throw new ApiError(409, 'The official receipt is available after payment is confirmed.');
  }

  const sb = getAdminClient();
  const { data: registrationDetails, error: registrationError } = await sb
    .from('registrations')
    .select('id, running')
    .eq('reference', reference)
    .eq('access_token', token)
    .single();
  if (registrationError) throw new ApiError(500, 'Could not load receipt details', registrationError);
  const { data: payment, error: paymentError } = await sb
    .from('payments')
    .select('amount_paise')
    .eq('registration_id', registrationDetails.id)
    .eq('status', 'paid')
    .order('paid_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (paymentError) throw new ApiError(500, 'Could not load payment receipt', paymentError);
  if (!payment) throw new ApiError(409, 'The official receipt is available after payment is confirmed.');

  registration.runner.pacerGroup = registrationDetails.running?.pacerGroup || '';
  registration.payment.amountPaise = payment.amount_paise;
  return renderReceipt(registration);
}

export async function createAdminRegistrationReceipt(registrationId) {
  const sb = getAdminClient();
  const { data: row, error } = await sb.from('registrations')
    .select('id,reference,status,full_name,email,mobile,category,tshirt_size,bib_name,bib_number,community,society_name,running,amount_paise')
    .eq('id', registrationId)
    .maybeSingle();
  if (error) throw new ApiError(500, 'Could not load registration receipt details.', error);
  if (!row) throw new ApiError(404, 'Registration not found.');
  if (row.status !== 'confirmed') throw new ApiError(409, 'A receipt is available only for confirmed registrations.');

  const [{ data: family, error: familyError }, { data: payments, error: paymentError }] = await Promise.all([
    sb.from('family_members')
      .select('full_name,relationship,category,bib_number,tshirt_size')
      .eq('registration_id', registrationId)
      .order('created_at'),
    sb.from('payments')
      .select('method,provider_payment_id,amount_paise,paid_at')
      .eq('registration_id', registrationId)
      .eq('status', 'paid')
      .order('paid_at', { ascending: false })
      .limit(1),
  ]);
  if (familyError) throw new ApiError(500, 'Could not load family receipt details.', familyError);
  if (paymentError) throw new ApiError(500, 'Could not load payment receipt details.', paymentError);
  const payment = payments?.[0];
  if (!payment?.paid_at) throw new ApiError(409, 'A receipt is available only after payment is confirmed.');
  const category = CATEGORIES.find((item) => item.id === row.category);

  return renderReceipt({
    reference: row.reference,
    amountPaise: payment.amount_paise,
    runner: {
      name: row.full_name,
      email: row.email,
      mobile: row.mobile,
      category: category?.label || row.category,
      categoryShort: category?.short || '',
      wave: category?.wave || '',
      startTime: category?.start || '',
      tshirtSize: row.tshirt_size,
      bibName: row.bib_name,
      bibNumber: row.bib_number,
      community: row.community?.communityName || row.society_name || '',
      pacerGroup: row.running?.pacerGroup || '',
    },
    family: (family || []).map((member) => ({
      name: member.full_name,
      relationship: member.relationship,
      category: CATEGORIES.find((item) => item.id === member.category)?.label || member.category,
      bibNumber: member.bib_number,
      tshirtSize: member.tshirt_size,
    })),
    payment: {
      method: payment.method,
      paymentId: payment.provider_payment_id,
      paidAt: payment.paid_at,
      amountPaise: payment.amount_paise,
    },
  });
}
