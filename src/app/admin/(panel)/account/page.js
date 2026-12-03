'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import { ADMIN_ACCOUNT_TEXT as TEXT } from '@/config/admin';
import styles from './account.module.css';

async function readApiJson(response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    const requestId = response.headers.get('x-request-id');
    const requestInfo = requestId ? ` Request ID: ${requestId}.` : '';
    throw new Error(`Admin API returned a non-JSON response (HTTP ${response.status}). Check the dev server terminal.${requestInfo}`);
  }
  return response.json();
}

export default function AccountPage() {
  const router = useRouter();
  const [account, setAccount] = useState({ sessions: [], security: null });
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '' });
  const [totpCode, setTotpCode] = useState('');
  const [qr, setQr] = useState('');
  const [secret, setSecret] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [message, setMessage] = useState('');
  const [working, setWorking] = useState('');

  async function loadAccount() {
    try {
      const res = await fetch('/api/admin/account', { cache: 'no-store' });
      const body = await readApiJson(res);
      if (!res.ok) {
        setMessage(body.error || TEXT.setupError);
        return;
      }
      setAccount(body.data);
    } catch (error) {
      setMessage(error.message || TEXT.setupError);
    }
  }

  useEffect(() => { loadAccount(); }, []);

  async function changePassword(event) {
    event.preventDefault();
    if (working) return;
    setWorking('password');
    try {
      const res = await fetch('/api/admin/account', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', origin: window.location.origin },
        body: JSON.stringify(password),
      });
      const body = await readApiJson(res);
      setMessage(res.ok ? TEXT.passwordChanged : (body.error || TEXT.error));
      if (res.ok) {
        setPassword({ currentPassword: '', newPassword: '' });
        await loadAccount();
        router.refresh();
      }
    } catch (error) {
      setMessage(error.message || TEXT.error);
    } finally {
      setWorking('');
    }
  }

  async function beginTotp() {
    if (working) return;
    setWorking('totp-begin');
    try {
      const res = await fetch('/api/admin/account/totp', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: window.location.origin },
        body: JSON.stringify({ action: 'begin' }),
      });
      const body = await readApiJson(res);
      if (res.ok) {
        setQr(body.data.qr);
        setSecret(body.data.secret);
        setMessage('');
      } else {
        setMessage(body.error || TEXT.error);
      }
    } catch (error) {
      setMessage(error.message || TEXT.error);
    } finally {
      setWorking('');
    }
  }

  async function confirmTotp() {
    if (working) return;
    setWorking('totp-confirm');
    try {
      const res = await fetch('/api/admin/account/totp', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: window.location.origin },
        body: JSON.stringify({ action: 'confirm', code: totpCode }),
      });
      const body = await readApiJson(res);
      if (res.ok) {
        setRecoveryCodes(body.data.recoveryCodes);
        setQr('');
        setSecret('');
        setTotpCode('');
        setMessage(TEXT.totpConfirmed);
        await loadAccount();
        router.refresh();
      } else {
        setMessage(body.error || TEXT.error);
      }
    } catch (error) {
      setMessage(error.message || TEXT.error);
    } finally {
      setWorking('');
    }
  }

  async function logoutOthers() {
    if (working) return;
    setWorking('logout-others');
    try {
      const res = await fetch('/api/admin/logout-others', {
        method: 'POST',
        headers: { origin: window.location.origin },
      });
      const body = await res.json();
      setMessage(res.ok ? TEXT.sessionLoggedOut : (body.error || TEXT.error));
      if (res.ok) await loadAccount();
    } catch (error) {
      setMessage(error.message || TEXT.error);
    } finally {
      setWorking('');
    }
  }

  async function copyRecoveryCodes() {
    try {
      await navigator.clipboard.writeText(recoveryCodes.join('\n'));
      setMessage(TEXT.recoveryCopied);
    } catch (error) {
      setMessage(error.message || TEXT.error);
    }
  }

  const security = account.security;

  return (
    <div className={styles.layout}>
      <form className={styles.card} onSubmit={changePassword}>
        <h2>{TEXT.changePassword}</h2>
        <label>{TEXT.currentPassword}<input type="password" autoComplete="current-password" value={password.currentPassword} onChange={(e) => setPassword({ ...password, currentPassword: e.target.value })} required /></label>
        <label>{TEXT.newPassword}<input type="password" autoComplete="new-password" minLength={12} value={password.newPassword} onChange={(e) => setPassword({ ...password, newPassword: e.target.value })} required /></label>
        <Button type="submit" variant="accent" disabled={Boolean(working)} aria-busy={working === 'password'}>
          {working === 'password' ? TEXT.changingPassword : TEXT.changePasswordButton}
        </Button>
      </form>
      <section className={styles.card}>
        <h2>{TEXT.totpTitle}</h2>
        {security?.requiresTotp && <p className={styles.required}>{TEXT.totpRequired}</p>}
        {security?.totpConfirmed ? <p role="status">{TEXT.totpEnabled}</p> : (!qr && <Button variant="outline" onClick={beginTotp} disabled={Boolean(working)} aria-busy={working === 'totp-begin'}>{working === 'totp-begin' ? TEXT.settingUpTotp : TEXT.setupTotp}</Button>)}
        {qr && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.qr} src={qr} alt="TOTP QR code" />
            <p>{TEXT.authenticatorSecret}</p>
            <code className={styles.secret}>{secret}</code>
            <label>{TEXT.authenticatorCode}<input value={totpCode} inputMode="numeric" autoComplete="one-time-code" onChange={(e) => setTotpCode(e.target.value)} /></label>
            <Button variant="accent" onClick={confirmTotp} disabled={Boolean(working)} aria-busy={working === 'totp-confirm'}>
              {working === 'totp-confirm' ? TEXT.confirmingTotp : TEXT.confirmTotp}
            </Button>
          </>
        )}
        {recoveryCodes.length > 0 && (
          <div className={styles.recovery} role="status">
            <strong>{TEXT.recoveryCodes}</strong>
            <ul>{recoveryCodes.map((code) => <li key={code}><code>{code}</code></li>)}</ul>
            <Button variant="outline" onClick={copyRecoveryCodes}>{TEXT.copyRecoveryCodes}</Button>
          </div>
        )}
      </section>
      <section className={styles.card}>
        <div className={styles.sessionsHead}><h2>{TEXT.activeSessions}</h2><Button variant="ghost" size="sm" onClick={logoutOthers} disabled={Boolean(working)} aria-busy={working === 'logout-others'}>
          {working === 'logout-others' ? TEXT.loggingOutOtherSessions : TEXT.logoutOtherSessions}
        </Button></div>
        {account.sessions.map((session) => (
          <article className={styles.session} key={session.id}>
            <strong>{session.ip || TEXT.unknownIp}</strong>
            <small>{session.user_agent || TEXT.unknownBrowser}</small>
            <small>{TEXT.lastSeen} {session.last_seen_at ? new Date(session.last_seen_at).toLocaleString('en-IN') : '—'}</small>
          </article>
        ))}
      </section>
      {message && <p className={styles.message} role="status" aria-live="polite">{message}</p>}
    </div>
  );
}
