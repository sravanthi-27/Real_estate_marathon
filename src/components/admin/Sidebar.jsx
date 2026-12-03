'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import Icon from '@/components/ui/Icon';
import { ADMIN_NAV } from '@/config/admin';
import { PERMISSIONS } from '@/config/admin';
import styles from './Sidebar.module.css';

export default function Sidebar({ role }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = ADMIN_NAV.filter((item) => PERMISSIONS[item.permission]?.includes(role));
  return (
    <>
      <button className={styles.menu} type="button" aria-label="Open admin navigation" onClick={() => setOpen(true)}><Icon name="menu" /></button>
      {open && <button className={styles.backdrop} type="button" aria-label="Close admin navigation" onClick={() => setOpen(false)} />}
      <aside className={`${styles.sidebar} ${open ? styles.open : ''}`}>
        <div className={styles.brand}>
          <strong>REM</strong>
          <span>Admin</span>
          <button type="button" className={styles.close} aria-label="Close admin navigation" onClick={() => setOpen(false)}><Icon name="x" /></button>
        </div>
        <nav aria-label="Admin navigation">
          {items.map((item) => {
            const active = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
            return <Link key={item.href} href={item.href} className={active ? styles.active : ''} onClick={() => setOpen(false)}><Icon name={item.icon} size={18} /><span>{item.label}</span></Link>;
          })}
        </nav>
      </aside>
    </>
  );
}
