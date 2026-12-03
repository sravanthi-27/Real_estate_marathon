'use client';
import { useEffect } from 'react';
import Icon from '@/components/ui/Icon';
import styles from './Drawer.module.css';

export default function Drawer({ open, title, onClose, children }) {
  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <>
      <button className={styles.backdrop} type="button" aria-label="Close drawer" onClick={onClose} />
      <aside className={styles.drawer} role="dialog" aria-modal="true" aria-label={title}>
        <header><h2>{title}</h2><button type="button" aria-label="Close" onClick={onClose}><Icon name="x" /></button></header>
        <div className={styles.body}>{children}</div>
      </aside>
    </>
  );
}
