import Button from '@/components/ui/Button';
import styles from './Pagination.module.css';

export default function Pagination({ page, limit, total, onPageChange }) {
  const lastPage = Math.max(1, Math.ceil(total / limit));
  return (
    <footer className={styles.pagination}>
      <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Previous</Button>
      <span>Page {page} of {lastPage} · {total} total</span>
      <Button variant="ghost" size="sm" disabled={page >= lastPage} onClick={() => onPageChange(page + 1)}>Next</Button>
    </footer>
  );
}
