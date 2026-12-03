import 'server-only';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { TOTP } from 'otpauth';
import { ApiError } from '../errors';

function key() {
  const secret = process.env.ADMIN_ENCRYPTION_KEY;
  if (!secret) throw new ApiError(500, 'ADMIN_ENCRYPTION_KEY is not configured.');
  return createHash('sha256').update(secret).digest();
}

export function encryptSecret(secret) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('base64url')}:${tag.toString('base64url')}:${ciphertext.toString('base64url')}`;
}

export function decryptSecret(value) {
  const [version, ivText, tagText, cipherText] = String(value || '').split(':');
  if (version !== 'v1') throw new Error('Unsupported TOTP secret.');
  const decipher = createDecipheriv('aes-256-gcm', key(), Buffer.from(ivText, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagText, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(cipherText, 'base64url')), decipher.final()]).toString('utf8');
}

export function createTotp(label) {
  const totp = new TOTP({
    issuer: 'Real Estate Marathon',
    label,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
  });
  return { secret: totp.secret.base32, uri: totp.toString() };
}

export function verifyTotp(secret, code) {
  if (!/^\d{6}$/.test(String(code || ''))) return false;
  const totp = new TOTP({
    issuer: 'Real Estate Marathon',
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret,
  });
  const actual = totp.validate({ token: String(code || ''), window: 1 });
  return actual !== null;
}

export function hashRecoveryCode(code) {
  const normalized = String(code || '').replace(/[\s-]/g, '').toUpperCase();
  return createHash('sha256').update(normalized).digest('hex');
}

export function generateRecoveryCodes(count = 10) {
  const codes = Array.from({ length: count }, () => {
    const raw = randomBytes(10).toString('hex').toUpperCase();
    return raw.match(/.{1,4}/g).join('-');
  });
  return { codes, hashes: codes.map(hashRecoveryCode) };
}
