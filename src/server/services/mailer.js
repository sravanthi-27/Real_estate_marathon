import 'server-only';
import { logStructuredError } from '../logger';

const EMAIL_BRAND = {
  primary: '#3a1a8f',
  accent: '#f26a21',
};
const MAIL_SEND_TIMEOUT_MS = 2000;

const REGISTRATION_MESSAGES = {
  confirmed: {
    subject: (reference) => `Registration confirmed - ${reference}`,
    text: (name, reference) => `Hello ${name}, your registration ${reference} is confirmed. Your bib assignment is available in your profile.`,
    heading: 'Registration confirmed',
    body: 'Your payment has been received and your marathon registration is confirmed.',
  },
  cancelled: {
    subject: (reference) => `Registration cancelled - ${reference}`,
    text: (name, reference) => `Hello ${name}, your registration ${reference} has been cancelled. Please contact the event team if you have questions.`,
    heading: 'Registration cancelled',
    body: 'Your marathon registration has been cancelled.',
  },
  refunded: {
    subject: (reference) => `Refund processed - ${reference}`,
    text: (name, reference) => `Hello ${name}, the refund for registration ${reference} has been processed.`,
    heading: 'Refund processed',
    body: 'The refund for your marathon registration has been processed.',
  },
};

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function getSendGridSender(value) {
  const match = String(value).match(/^\s*(.*?)\s*<([^<>]+)>\s*$/);
  return match ? { email: match[2], name: match[1] } : { email: value };
}

function logDeliveryFailure(requestId, provider, code, status) {
  logStructuredError({
    requestId,
    event: 'mail.delivery_failed',
    code,
    status: status || 502,
    provider,
  });
}

export async function sendAdminMail({ to, subject, text, html, requestId }) {
  const provider = String(process.env.MAIL_PROVIDER || '').trim().toLowerCase();
  if (!provider) return { sent: false, reason: 'not_configured' };
  if (!['resend', 'sendgrid'].includes(provider)) {
    logDeliveryFailure(requestId, provider, 'unsupported_provider', 503);
    return { sent: false, reason: 'unsupported_provider' };
  }

  const apiKey = provider === 'resend' ? process.env.RESEND_API_KEY : process.env.SENDGRID_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!apiKey || !from) {
    logDeliveryFailure(requestId, provider, 'provider_configuration_missing', 503);
    return { sent: false, reason: 'provider_configuration_missing' };
  }

  const endpoint = provider === 'resend'
    ? 'https://api.resend.com/emails'
    : 'https://api.sendgrid.com/v3/mail/send';
  const payload = provider === 'resend'
    ? { from, to: [to], subject, text, html }
    : {
      personalizations: [{ to: [{ email: to }] }],
      from: getSendGridSender(from),
      subject,
      content: [
        { type: 'text/plain', value: text },
        { type: 'text/html', value: html },
      ],
    };
  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(MAIL_SEND_TIMEOUT_MS),
      cache: 'no-store',
    });
  } catch {
    logDeliveryFailure(requestId, provider, 'provider_unreachable', 502);
    return { sent: false, reason: 'delivery_failed' };
  }
  if (!response.ok) {
    logDeliveryFailure(requestId, provider, 'provider_rejected', response.status);
    return { sent: false, reason: 'delivery_failed' };
  }
  return { sent: true };
}

export async function sendRegistrationEmail({ registration, kind, requestId }) {
  const template = REGISTRATION_MESSAGES[kind];
  if (!template || !registration?.email) {
    if (!template) return { sent: false, reason: 'unknown_template' };
    logDeliveryFailure(requestId, String(process.env.MAIL_PROVIDER || '').trim().toLowerCase(), 'recipient_missing', 422);
    return { sent: false, reason: 'recipient_missing' };
  }
  const name = registration.full_name || 'Runner';
  const reference = registration.reference || '';
  const safeName = escapeHtml(name);
  const safeReference = escapeHtml(reference);
  const html = `<div style="margin:0;padding:32px 16px;background:#f4f5fb;font-family:Arial,sans-serif;color:#25243a"><div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden"><div style="padding:20px 24px;background:${EMAIL_BRAND.primary};color:#ffffff"><strong>Real Estate Marathon</strong></div><div style="padding:28px 24px"><h1 style="margin:0 0 16px;color:${EMAIL_BRAND.primary};font-size:24px">${template.heading}</h1><p>Hello ${safeName},</p><p>${template.body}</p><p>Your reference: <strong style="color:${EMAIL_BRAND.accent}">${safeReference}</strong></p><p>Thank you,<br>Real Estate Marathon team</p></div></div></div>`;
  try {
    return await sendAdminMail({
      to: registration.email,
      subject: template.subject(reference),
      text: template.text(name, reference),
      html,
      requestId,
    });
  } catch {
    logDeliveryFailure(requestId, String(process.env.MAIL_PROVIDER || '').toLowerCase(), 'delivery_failed', 502);
    return { sent: false, reason: 'delivery_failed' };
  }
}
