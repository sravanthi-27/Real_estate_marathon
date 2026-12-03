import styles from './KpiCard.module.css';

export default function KpiCard({ label, value, detail }) {
  return (
    <article className={styles.card}>
      <span>{label}</span>
      <strong>{value}</strong>
      {detail && <small>{detail}</small>}
    </article>
  );
}
