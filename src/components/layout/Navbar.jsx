'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Img from '@/components/ui/Img';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import { NAV_LINKS, SITE } from '@/config/site';
import { images } from '@/config/images';
import { cn } from '@/lib/utils';
import { apiGet, apiPost } from '@/lib/api/client';
import styles from './Navbar.module.css';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [profileState, setProfileState] = useState('checking');
  const [loggingOut, setLoggingOut] = useState(false);
  const [authError, setAuthError] = useState('');
  const pathname = usePathname();
  const router = useRouter();
  const isActive = (href) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, []);

  useEffect(() => {
    let active = true;
    apiGet('/api/profile/session')
      .then(({ signedIn }) => {
        if (active) {
          setProfileState(signedIn ? 'signed-in' : 'signed-out');
          setAuthError('');
        }
      })
      .catch((error) => {
        if (!active) return;
        setProfileState('error');
        setAuthError(error.message || 'Could not check your sign-in status.');
      });
    return () => { active = false; };
  }, [pathname]);

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setAuthError('');
    try {
      await apiPost('/api/profile', {});
      setProfileState('signed-out');
      setOpen(false);
      router.replace('/login');
    } catch (error) {
      setAuthError(error.message || 'Could not log out. Please try again.');
      setLoggingOut(false);
    }
  }

  const isSignedIn = profileState === 'signed-in';
  const isSignedOut = profileState === 'signed-out';

  return (
    <header className={styles.header}>
      <div className={cn('container', styles.inner)}>
        <Link href="/landing" className={styles.logo} aria-label={`${SITE.name} home`}>
          <Img src={images.common.logo} alt={SITE.name} contain className={styles.logoImage} />
        </Link>
        <nav id="main-navigation" className={cn(styles.nav, open && styles.open)} aria-label="Main">
          {NAV_LINKS.filter((link) => link.href !== '/login').map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className={cn(styles.link, isActive(l.href) && styles.active)}>{l.label}</Link>
          ))}
          {isSignedOut && <Link href="/login" onClick={() => setOpen(false)} className={cn(styles.link, isActive('/login') && styles.active)}>Login</Link>}
          {isSignedIn && <Link href="/profile" onClick={() => setOpen(false)} className={cn(styles.link, isActive('/profile') && styles.active)}>Profile</Link>}
          {isSignedOut && <Button href="/register" className={styles.mobileCta} onClick={() => setOpen(false)}>Register Now</Button>}
          {isSignedIn && <Button
            className={cn(styles.mobileCta, styles.logoutIcon)}
            onClick={logout}
            disabled={loggingOut}
            aria-label={loggingOut ? 'Logging out' : 'Log out'}
            title={loggingOut ? 'Logging out' : 'Log out'}
          >
            <Icon name={loggingOut ? 'loader' : 'log-out'} size={18} />
          </Button>}
        </nav>
        {isSignedOut && <Button href="/register" size="sm" className={styles.cta}>Register Now</Button>}
        {isSignedIn && <Button
          size="sm"
          className={cn(styles.cta, styles.logoutIcon)}
          onClick={logout}
          disabled={loggingOut}
          aria-label={loggingOut ? 'Logging out' : 'Log out'}
          title={loggingOut ? 'Logging out' : 'Log out'}
        >
          <Icon name={loggingOut ? 'loader' : 'log-out'} size={18} />
        </Button>}
        <button className={styles.burger} onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-controls="main-navigation" aria-expanded={open}><Icon name={open ? 'x' : 'menu'} size={24} /></button>
      </div>
      {authError && <p className={styles.authError} role="alert">{authError}</p>}
    </header>
  );
}
