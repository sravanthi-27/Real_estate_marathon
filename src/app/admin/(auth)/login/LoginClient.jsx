'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import { ADMIN_TEXT } from '@/config/admin';
import styles from './login.module.css';
import Image from 'next/image';

export default function LoginClient() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [step, setStep] = useState('credentials');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: window.location.origin },
        body: JSON.stringify(step === 'credentials' ? { email, password } : { challengeToken, code }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Could not sign in.');
      if (body.data.requiresTotp) {
        setChallengeToken(body.data.challengeToken);
        setStep('totp');
        setPassword('');
        return;
      }
      window.location.replace('/admin');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.loginPage}>
      <section className={styles.card}>
        <aside className={styles.brandPanel} aria-label="Real Estate Marathon operations">
          <div className={styles.logoCrop} aria-hidden="true">
            <Image src="/images/logo.png" width={220} height={88} alt="" className={styles.logo} />
          </div>
          <div className={styles.brandCopy}>
            <p className={styles.brandEyebrow}>Event operations</p>
            <h2 className={styles.brandTitle}>Everything for race day, in one place.</h2>
            <p className={styles.brandDescription}>Manage registrations, payments, and event-day check-in from your admin workspace.</p>
          </div>
          <p className={styles.brandFooter}>REAL ESTATE MARATHON <span aria-hidden="true">/</span> ADMIN PORTAL</p>
        </aside>

        <form className={styles.form} onSubmit={submit}>
          <p className={styles.kicker}>Secure admin portal</p>
          <h1 className={styles.title}>{step === 'credentials' ? ADMIN_TEXT.loginTitle : ADMIN_TEXT.twoFactorTitle}</h1>
          <p className={styles.subtitle}>{step === 'credentials' ? ADMIN_TEXT.loginSubtitle : ADMIN_TEXT.twoFactorPrompt}</p>
          {step === 'credentials' ? (
            <>
              <label className={styles.label} htmlFor="admin-email">{ADMIN_TEXT.email}</label>
              <input className={styles.input} id="admin-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <label className={styles.label} htmlFor="admin-password">{ADMIN_TEXT.password}</label>
              <input className={styles.input} id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </>
          ) : (
            <>
              <label className={styles.label} htmlFor="admin-totp-code">{ADMIN_TEXT.twoFactorCode}</label>
              <input className={styles.input} id="admin-totp-code" type="text" autoComplete="one-time-code" inputMode="text" value={code} onChange={(e) => setCode(e.target.value)} required />
              <Button type="button" variant="ghost" disabled={loading} onClick={() => { setStep('credentials'); setCode(''); setChallengeToken(''); setError(''); }}>{ADMIN_TEXT.useDifferentAccount}</Button>
            </>
          )}
          {error && <p className={styles.error} role="alert">{error}</p>}
          <Button variant="accent" block type="submit" disabled={loading}>{loading ? (step === 'credentials' ? ADMIN_TEXT.signingIn : ADMIN_TEXT.verifying) : (step === 'credentials' ? ADMIN_TEXT.signIn : ADMIN_TEXT.verifyCode)}</Button>
        </form>
      </section>
    </main>
  );
}
