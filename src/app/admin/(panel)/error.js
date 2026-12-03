'use client';

import Button from '@/components/ui/Button';
import { ADMIN_STATUS_TEXT as TEXT } from '@/config/admin';
import styles from './adminStatus.module.css';

export default function AdminError({ reset }) {
  return (
    <section className={styles.page} role="alert">
      <h1>{TEXT.errorTitle}</h1>
      <p>{TEXT.errorMessage}</p>
      <div className={styles.actions}>
        <Button type="button" variant="accent" onClick={() => reset()}>{TEXT.tryAgain}</Button>
        <Button href="/admin/account" variant="outline">{TEXT.account}</Button>
      </div>
    </section>
  );
}
