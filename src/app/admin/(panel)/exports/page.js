'use client';
import Button from '@/components/ui/Button';
import styles from './exports.module.css';

const EXPORTS = [
  ['registrations', 'All registrations'],
  ['bibs', 'Bib / timing list'],
  ['family', 'Family members'],
  ['tshirts', 'T-shirt counts'],
  ['enquiries', 'Enquiries'],
  ['newsletter', 'Newsletter subscribers'],
];

export default function ExportsPage() {
  function download(type) {
    window.location.href = `/api/admin/exports?type=${encodeURIComponent(type)}`;
  }
  return (
    <section className={styles.grid}>
      {EXPORTS.map(([type, label]) => (
        <article className={styles.card} key={type}><h2>{label}</h2><p>Download a current CSV export.</p><Button variant="outline" onClick={() => download(type)}>Download CSV</Button></article>
      ))}
    </section>
  );
}
