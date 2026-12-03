import styles from './StatusChip.module.css';

export default function StatusChip({ status }) {
  const tone = ['confirmed', 'paid', 'resolved', 'active'].includes(status)
    ? 'green'
    : ['cancelled', 'failed', 'spam'].includes(status)
      ? 'danger'
      : ['pending', 'pending_payment'].includes(status)
        ? 'accent'
        : 'surface';
  return <span className={`${styles.chip} ${styles[tone]}`}>{status?.replaceAll('_', ' ') || 'unknown'}</span>;
}
