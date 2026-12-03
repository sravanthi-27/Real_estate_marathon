import styles from './StatusChip.module.css';

export default function StatusChip({ status }) {
  const tone = ['confirmed', 'paid', 'resolved'].includes(status)
    ? 'green'
    : ['cancelled', 'failed', 'spam'].includes(status)
      ? 'danger'
      : ['refunded'].includes(status)
        ? 'surface'
        : 'accent';
  return <span className={`${styles.chip} ${styles[tone]}`}>{status?.replaceAll('_', ' ') || 'unknown'}</span>;
}
