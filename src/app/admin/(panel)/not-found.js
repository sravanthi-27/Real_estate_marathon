import Button from '@/components/ui/Button';
import { ADMIN_STATUS_TEXT as TEXT } from '@/config/admin';
import styles from './adminStatus.module.css';

export default function AdminNotFound() {
  return (
    <section className={styles.page}>
      <h1>{TEXT.notFoundTitle}</h1>
      <p>{TEXT.notFoundMessage}</p>
      <Button href="/admin/account" variant="outline">{TEXT.account}</Button>
    </section>
  );
}
