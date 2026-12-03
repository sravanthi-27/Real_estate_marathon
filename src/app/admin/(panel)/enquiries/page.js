'use client';
import { useCallback, useEffect, useState } from 'react';
import StatusChip from '@/components/admin/StatusChip';
import Drawer from '@/components/admin/Drawer';
import Button from '@/components/ui/Button';
import Pagination from '@/components/admin/common/Pagination';
import { ADMIN_ENQUIRY_TYPES, ADMIN_ENQUIRY_STATUSES, ADMIN_ENQUIRIES_TEXT as text } from '@/config/admin';
import styles from './enquiries.module.css';

function PayloadValue({ value }) {
  if (Array.isArray(value)) {
    return (
      <ul className={styles.payloadList}>
        {value.map((item, index) => <li key={index}><PayloadValue value={item} /></li>)}
      </ul>
    );
  }
  if (value && typeof value === 'object') {
    return (
      <dl className={styles.payloadObject}>
        {Object.entries(value).map(([key, item]) => (
          <div key={key}><dt>{key.replaceAll('_', ' ')}</dt><dd><PayloadValue value={item} /></dd></div>
        ))}
      </dl>
    );
  }
  return <>{value == null || value === '' ? '—' : String(value)}</>;
}

export default function EnquiriesPage() {
  const [type, setType] = useState('contact');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, limit: 25 });
  const [assignees, setAssignees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [selected, setSelected] = useState(null);
  const [notes, setNotes] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ type, status, search: query, page: String(page), limit: '25' });
    try {
      const res = await fetch(`/api/admin/enquiries?${params}`, { cache: 'no-store' });
      const body = await res.json();
      if (!res.ok || !body.ok) throw new Error(body.error || 'Could not load enquiries.');
      setData(body.data);
    } catch (loadError) {
      setError(loadError.message || 'Could not load enquiries.');
    } finally {
      setLoading(false);
    }
  }, [type, status, query, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    fetch('/api/admin/enquiries?assignees=1', { cache: 'no-store' })
      .then((res) => res.json())
      .then((body) => { if (body.ok) setAssignees(body.data); })
      .catch(() => setMessage(text.assigneesError));
  }, []);

  function chooseType(value) {
    setPage(1);
    setType(value);
    setSelected(null);
  }

  function submitSearch(event) {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  }

  async function update(patch) {
    if (!selected || saving) return;
    setSaving(true);
    setMessage('');
    try {
      const res = await fetch(`/api/admin/enquiries?id=${encodeURIComponent(selected.id)}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', origin: window.location.origin },
        body: JSON.stringify(patch),
      });
      const body = await res.json();
      if (!res.ok || !body.ok) throw new Error(body.error || 'Could not update enquiry.');
      setSelected(body.data);
      setNotes(body.data.internal_notes || '');
      setData((current) => ({
        ...current,
        rows: current.rows.map((row) => row.id === body.data.id ? body.data : row),
      }));
      setMessage(text.updated);
      await load();
    } catch (updateError) {
      setMessage(updateError.message || 'Could not update enquiry.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <h1 className={styles.title}>{text.title}</h1>
      <div className={styles.tabs} role="tablist" aria-label="Enquiry types">
        {ADMIN_ENQUIRY_TYPES.map(({ value, label }) => (
          <button key={value} type="button" role="tab" aria-selected={type === value} className={type === value ? styles.active : ''} onClick={() => chooseType(value)}>{label}</button>
        ))}
      </div>
      <form className={styles.toolbar} onSubmit={submitSearch}>
        <label>{text.search}
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <label>{text.status}
          <select value={status} onChange={(event) => { setPage(1); setStatus(event.target.value); }}>
            <option value="">{text.allStatuses}</option>
            {ADMIN_ENQUIRY_STATUSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <Button type="submit" variant="accent">{text.searchButton}</Button>
      </form>
      {message && <p className={styles.notice} role="status">{message}</p>}
      <div className={styles.list}>
        {loading && <p className={styles.empty}>{text.loading}</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
        {!loading && !error && !data.rows.length && <p className={styles.empty}>{text.empty}</p>}
        {!loading && !error && data.rows.map((row) => (
          <button key={row.id} type="button" className={`${styles.row} ${selected?.id === row.id ? styles.selected : ''}`} onClick={() => { setSelected(row); setNotes(row.internal_notes || ''); }}>
            <span><strong>{row.name}</strong><small>{row.subject || row.organisation || row.email}</small></span>
            <StatusChip status={row.status} />
          </button>
        ))}
      </div>
      {!loading && !error && <Pagination page={data.page || page} limit={data.limit || 25} total={data.total || 0} onPageChange={setPage} />}
      <Drawer open={Boolean(selected)} title={selected?.subject || selected?.name || text.enquiry} onClose={() => setSelected(null)}>
        {selected && (
          <div className={styles.detail}>
            <p><strong>{selected.name}</strong></p>
            <p><a href={`mailto:${selected.email}`}>{selected.email}</a>{selected.phone ? ` · ${selected.phone}` : ''}</p>
            {selected.organisation && <p>{selected.organisation}</p>}
            {selected.message && <section><h3>{text.messageTitle}</h3><p className={styles.message}>{selected.message}</p></section>}
            {selected.payload && Object.keys(selected.payload).length > 0 && (
              <section>
                <h3>{selected.type === 'merch_order' ? text.orderDetails : text.submittedDetails}</h3>
                <dl className={styles.payload}>
                  {Object.entries(selected.payload).map(([key, value]) => (
                    <div key={key}><dt>{key.replaceAll('_', ' ')}</dt><dd><PayloadValue value={value} /></dd></div>
                  ))}
                </dl>
              </section>
            )}
            <label>{text.assignee}
              <select value={selected.assigned_to || ''} disabled={saving} onChange={(event) => update({ assignedTo: event.target.value || null })}>
                <option value="">{text.unassigned}</option>
                {assignees.map((admin) => <option key={admin.id} value={admin.id}>{admin.full_name} ({admin.role.replace('_', ' ')})</option>)}
              </select>
            </label>
            <label>{text.notes}
              <textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={5000} />
            </label>
            <div className={styles.actions}>
              {selected.status === 'new' && <Button variant="ghost" disabled={saving} onClick={() => update({ status: 'in_progress', internalNotes: notes })}>{text.start}</Button>}
              {selected.status === 'in_progress' && (
                <>
                  <Button variant="accent" disabled={saving} onClick={() => update({ status: 'resolved', internalNotes: notes })}>{text.resolve}</Button>
                  <Button variant="danger" disabled={saving} onClick={() => update({ status: 'spam', internalNotes: notes })}>{text.spam}</Button>
                </>
              )}
              <Button variant="outline" disabled={saving} onClick={() => update({ internalNotes: notes })}>{text.saveNotes}</Button>
              <a className="btn btn--outline" href={`mailto:${selected.email}?subject=${encodeURIComponent(selected.subject ? `Re: ${selected.subject}` : `Re: ${selected.type} enquiry`)}`}>{text.reply}</a>
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}
