'use client';
import styles from './Topbar.module.css';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Icon from '@/components/ui/Icon';
import { ADMIN_TOPBAR_TEXT as TEXT } from '@/config/admin';

export default function Topbar({ title, name, role }) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState('');
  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setError('');
    try {
      const response = await fetch('/api/admin/auth/logout', {
        method: 'POST',
        headers: { origin: window.location.origin },
      });
      if (!response.ok && response.status !== 401) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error || TEXT.logoutError);
      }
      router.replace('/admin/login');
      router.refresh();
    } catch (logoutError) {
      setError(logoutError.message || TEXT.logoutError);
      setLoggingOut(false);
    }
  }
  return (
    <header className={styles.topbar}>
      <h1>{title}</h1>
      <div className={styles.user}>
        <span className={styles.status}>Live operations</span>
        <Link href="/admin/account" className={styles.identity}><strong>{name}</strong><small>{role}</small></Link>
        <button
          type="button"
          className={styles.logout}
          onClick={logout}
          disabled={loggingOut}
          aria-busy={loggingOut}
          aria-label={loggingOut ? TEXT.loggingOut : TEXT.logout}
          title={loggingOut ? TEXT.loggingOut : TEXT.logout}
        >
          <Icon name={loggingOut ? 'loader' : 'log-out'} size={18} />
        </button>
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </header>
  );
}
