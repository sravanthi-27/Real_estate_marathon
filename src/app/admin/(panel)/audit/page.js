'use client';
import { useEffect, useState } from 'react';
import { ADMIN_AUDIT_TEXT as TEXT } from '@/config/admin';
import styles from './audit.module.css';

const PAGE_SIZE = 25;

export default function AuditPage() {
  const [rows, setRows] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [filters, setFilters] = useState({ adminId: '', action: '', entity: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [expanded, setExpanded] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [appliedText, setAppliedText] = useState({ action: '', entity: '' });

  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedText((current) => (
        current.action === filters.action && current.entity === filters.entity
          ? current
          : { action: filters.action, entity: filters.entity }
      ));
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [filters.action, filters.entity]);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError('');
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
      if (filters.adminId) params.set('adminId', filters.adminId);
      if (filters.from) params.set('from', filters.from);
      if (filters.to) params.set('to', filters.to);
      Object.entries(appliedText).forEach(([key, value]) => { if (value) params.set(key, value); });
      try {
        const res = await fetch(`/api/admin/audit?${params}`, { cache: 'no-store', signal: controller.signal });
        const body = await res.json();
        if (!res.ok || !body.ok) throw new Error(body.error || TEXT.loadError);
        setRows(body.data.items);
        setTotal(body.data.total);
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setRows([]);
          setTotal(0);
          setError(loadError.message || TEXT.loadError);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [appliedText, filters.adminId, filters.from, filters.to, page]);
  useEffect(() => {
    fetch('/api/admin/users', { cache: 'no-store' })
      .then((res) => res.json())
      .then((body) => { if (body.ok) setAdmins(body.data); })
      .catch(() => setError(TEXT.adminFilterError));
  }, []);

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
    if (key !== 'action' && key !== 'entity') setPage(1);
  }

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <div className={styles.filters}>
        <label>{TEXT.admin}
          <select value={filters.adminId} onChange={(e) => updateFilter('adminId', e.target.value)}>
            <option value="">{TEXT.allAdmins}</option>
            {admins.map((admin) => <option key={admin.id} value={admin.id}>{admin.full_name} ({admin.email})</option>)}
          </select>
        </label>
        <label>{TEXT.action}<input value={filters.action} placeholder={TEXT.actionPlaceholder} onChange={(e) => updateFilter('action', e.target.value)} /></label>
        <label>{TEXT.entity}<input value={filters.entity} placeholder={TEXT.entityPlaceholder} onChange={(e) => updateFilter('entity', e.target.value)} /></label>
        <label>{TEXT.from}<input type="date" value={filters.from} onChange={(e) => updateFilter('from', e.target.value)} /></label>
        <label>{TEXT.to}<input type="date" value={filters.to} onChange={(e) => updateFilter('to', e.target.value)} /></label>
      </div>
      <div className={styles.list} aria-live="polite">
        {loading && <p className={styles.empty}>{TEXT.loading}</p>}
        {!loading && error && <p className={styles.error} role="alert">{error}</p>}
        {!loading && !error && rows.length === 0 && <p className={styles.empty}>{TEXT.empty}</p>}
        {!loading && rows.map((row) => (
          <article className={styles.entry} key={row.id}>
            <header><strong>{row.action}</strong><time>{new Date(row.created_at).toLocaleString('en-IN')}</time></header>
            <p>{row.admin_users?.full_name || TEXT.system} · {row.entity_type}{row.entity_id ? ` / ${row.entity_id}` : ''}</p>
            {row.reason && <p className={styles.reason}>{row.reason}</p>}
            <button type="button" className={styles.expand} aria-expanded={Boolean(expanded[row.id])} onClick={() => setExpanded((current) => ({ ...current, [row.id]: !current[row.id] }))}>
              {expanded[row.id] ? TEXT.collapse : TEXT.expand}
            </button>
            {expanded[row.id] && (
              <div className={styles.jsonGrid}>
                <section><h3>{TEXT.before}</h3><pre>{JSON.stringify(row.before, null, 2) ?? 'null'}</pre></section>
                <section><h3>{TEXT.after}</h3><pre>{JSON.stringify(row.after, null, 2) ?? 'null'}</pre></section>
              </div>
            )}
          </article>
        ))}
      </div>
      {!loading && !error && (
        <nav className={styles.pagination} aria-label={TEXT.paginationLabel}>
          <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>{TEXT.previous}</button>
          <span>{TEXT.page} {page} / {pageCount} · {total}</span>
          <button type="button" disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)}>{TEXT.next}</button>
        </nav>
      )}
    </>
  );
}
