'use client';
import styles from './Topbar.module.css';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Icon from '@/components/ui/Icon';
import { ADMIN_TOPBAR_TEXT as TEXT, PERMISSIONS } from '@/config/admin';

export default function Topbar({ title, name, role }) {
  const router = useRouter();
  const pathname = usePathname();
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState('');
  const [notificationError, setNotificationError] = useState('');
  const [newContactEnquiries, setNewContactEnquiries] = useState(0);
  const canViewEnquiries = PERMISSIONS['enquiries:manage']?.includes(role) && pathname !== '/admin/account';

  useEffect(() => {
    if (!canViewEnquiries) return undefined;
    let active = true;
    async function refreshNotifications() {
      try {
        const response = await fetch('/api/admin/notifications', { cache: 'no-store' });
        const body = await response.json();
        if (!response.ok || !body.ok) throw new Error(body.error || 'Could not load notifications.');
        if (active) {
          setNewContactEnquiries(body.data.newContactEnquiries);
          setNotificationError('');
        }
      } catch (notificationLoadError) {
        if (active) setNotificationError(notificationLoadError.message || 'Could not load notifications.');
      }
    }
    refreshNotifications();
    const intervalId = window.setInterval(refreshNotifications, 15_000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [canViewEnquiries]);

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
        {canViewEnquiries && (
          <Link
            href="/admin/enquiries"
            className={styles.notifications}
            aria-label={newContactEnquiries ? `${newContactEnquiries} new contact enquiries` : 'Notifications'}
            title={newContactEnquiries ? `${newContactEnquiries} new contact enquiries` : 'Notifications'}
          >
            <Icon name="bell" size={19} />
            {newContactEnquiries > 0 && <span className={styles.notificationBadge}>{newContactEnquiries > 99 ? '99+' : newContactEnquiries}</span>}
          </Link>
        )}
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
      {notificationError && <p className={styles.error} role="alert">{notificationError}</p>}
    </header>
  );
}
