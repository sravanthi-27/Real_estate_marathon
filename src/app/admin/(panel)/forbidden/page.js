import Button from '@/components/ui/Button';
import { ADMIN_STATUS_TEXT as TEXT } from '@/config/admin';
import styles from '../adminStatus.module.css';

export default function ForbiddenPage() {
  return (
    <section className={styles.page} role="alert">
      <h1>{TEXT.forbiddenTitle}</h1>
      <p>{TEXT.forbiddenMessage}</p>
      <Button href="/admin/account" variant="outline">{TEXT.account}</Button>
    </section>
  );
}
