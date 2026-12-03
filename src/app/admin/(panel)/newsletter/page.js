'use client';
import { useCallback, useEffect, useState } from 'react';
import Button from '@/components/ui/Button';
import DataTable from '@/components/admin/common/DataTable';
import Pagination from '@/components/admin/common/Pagination';
import { ADMIN_NEWSLETTER_TEXT as text } from '@/config/admin';
import styles from './newsletter.module.css';

export default function NewsletterPage() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, limit: 25 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ search: query, page: String(page), limit: '25' });
    try {
      const res = await fetch(`/api/admin/newsletter?${params}`, { cache: 'no-store' });
      const body = await res.json();
      if (!res.ok || !body.ok) throw new Error(body.error || 'Could not load subscribers.');
      setData(body.data);
    } catch (loadError) {
      setError(loadError.message || 'Could not load subscribers.');
    } finally {
      setLoading(false);
    }
  }, [page, query]);

  useEffect(() => { load(); }, [load]);

  function submitSearch(event) {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  }

  const columns = [
    { key: 'email', label: text.email, mobileRender: (row) => row.email },
    { key: 'created_at', label: text.subscribed, mobileRender: (row) => new Date(row.created_at).toLocaleString('en-IN') },
  ];

  return (
    <section>
      <h1 className={styles.title}>{text.title}</h1>
      <form className={styles.toolbar} onSubmit={submitSearch}>
        <label>{text.search}
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <Button type="submit" variant="accent">{text.searchButton}</Button>
        <Button type="button" variant="outline" onClick={() => { window.location.href = `/api/admin/newsletter?format=csv&search=${encodeURIComponent(query)}`; }}>{text.export}</Button>
      </form>
      <DataTable
        columns={columns}
        rows={data.rows}
        loading={loading}
        error={error}
        mobileTitle={(row) => row.email}
        onRowClick={() => {}}
        renderRow={(row) => (
          <>
            <td>{row.email}</td>
            <td>{new Date(row.created_at).toLocaleString('en-IN')}</td>
          </>
        )}
      />
      {!loading && !error && <Pagination page={data.page || page} limit={data.limit || 25} total={data.total || 0} onPageChange={setPage} />}
    </section>
  );
}
