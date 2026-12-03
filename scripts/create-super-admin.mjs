import { createClient } from '@supabase/supabase-js';
import { createHash, randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const scrypt = promisify(scryptCallback);

async function promptPassword() {
  const rl = readline.createInterface({ input, output });
  const email = (process.env.ADMIN_EMAIL || await rl.question('Super admin email: ')).trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || await rl.question('Super admin password (12+ chars): ');
  rl.close();
  return { email, password };
}

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
const { email, password } = await promptPassword();
if (!email.includes('@') || password.length < 12) throw new Error('Enter a valid email and password of at least 12 characters.');
const salt = randomBytes(16).toString('hex');
const passwordHash = (await scrypt(password, salt, 64)).toString('hex');
const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const { data: existing } = await sb.from('admin_users').select('id').eq('email', email).maybeSingle();
if (existing) throw new Error('An admin with that email already exists.');
const { error } = await sb.from('admin_users').insert({
  email,
  full_name: 'Super Admin',
  role: 'super_admin',
  password_salt: salt,
  password_hash: passwordHash,
  is_active: true,
  must_change_password: false,
});
if (error) throw error;
console.log(`Created super admin: ${email}`);
