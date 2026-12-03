'use client';
import { useCallback, useEffect, useState } from 'react';
import KpiCard from '@/components/admin/KpiCard';
import Countdown from '@/components/ui/Countdown';
import Button from '@/components/ui/Button';
import { ADMIN_DASHBOARD_TEXT as TEXT } from '@/config/admin';
import styles from './dashboard.module.css';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      fetch('/api/public/event', { cache: 'no-store' })
        .then(async (response) => ({ response, body: await response.json() }))
        .then(({ response, body }) => setEvent(response.ok && body?.ok ? body.data : null))
        .catch(() => setEvent(null));

      const dashboardResponse = await fetch('/api/admin/dashboard', { cache: 'no-store' });
      const dashboardBody = await dashboardResponse.json();
      if (!dashboardResponse.ok || !dashboardBody.ok) {
        throw new Error(dashboardBody.error || TEXT.loadError);
      }
      setData(dashboardBody.data);
    } catch (loadError) {
      setError(loadError.message || TEXT.loadError);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  const maxCount = Math.max(1, ...(data?.registrationSeries || []).map((point) => point.count));
  return (
    <section className={styles.dashboard} aria-label="Admin dashboard">
      {error && <div className={styles.loadError} role="alert">
        <p>{error}</p>
        <Button variant="outline" size="sm" onClick={load} disabled={loading} aria-busy={loading}>
          {loading ? 'Loading...' : TEXT.retry}
        </Button>
      </div>}
      <div className={styles.statusRow}>
        <span className={styles.statusChip}>{event?.registrationState || 'loading'}</span>
        {event?.eventStart && <Countdown target={event.eventStart} serverNow={event.serverNow} />}
      </div>
      <div className={styles.kpis}>
        <KpiCard label="Confirmed registrations" value={data?.confirmed ?? '—'} />
        <KpiCard label="Revenue" value={data ? `₹${(data.revenuePaise / 100).toLocaleString('en-IN')}` : '—'} />
        <KpiCard label="Pending payments" value={data?.pending ?? '—'} />
        <KpiCard label="Today's registrations" value={data?.today ?? '—'} />
      </div>
      {loading && <p className={styles.loading} role="status">{TEXT.loading}</p>}
      <div className={styles.grid}>
        <article className={styles.card}>
          <h2>Category fill</h2>
          {Object.entries(data?.categoryCounts || {}).map(([category, count]) => {
            const total = data.capacity?.[category] || count;
            return (
              <div className={styles.categoryRow} key={category}>
                <span>{category.toUpperCase()} <strong>{count}/{total}</strong></span>
                <div className={styles.progress}><span style={{ width: `${Math.min(100, (count / total) * 100)}%` }} /></div>
              </div>
            );
          })}
        </article>
        <article className={styles.card}>
          <h2>T-shirt sizes</h2>
          {Object.entries(data?.tshirtCounts || {}).map(([size, count]) => (
            <div className={styles.breakdown} key={size}><span>{size}</span><strong>{count}</strong></div>
          ))}
        </article>
        <article className={`${styles.card} ${styles.wide}`}>
          <h2>Registrations over time</h2>
          <div className={styles.chart}>
            {(data?.registrationSeries || []).map((point) => (
              <div className={styles.bar} key={point.date}><span style={{ height: `${Math.max(4, (point.count / maxCount) * 100)}%` }} /></div>
            ))}
          </div>
        </article>
        <article className={`${styles.card} ${styles.wide}`}>
          <h2>Pending over 24 hours</h2>
          {(data?.pendingOlderThan24h || []).map((row) => (
            <div className={styles.pendingRow} key={row.id}><strong>{row.reference}</strong><span>{row.fullName}</span><small>{row.category}</small></div>
          ))}
          {data && data.pendingOlderThan24h?.length === 0 && <p>No stale pending payments.</p>}
        </article>
      </div>
    </section>
  );
}
