'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Button from '@/components/ui/Button';
import StatusChip from '@/components/admin/StatusChip';
import DataTable from '@/components/admin/common/DataTable';
import FilterBar from '@/components/admin/common/FilterBar';
import Pagination from '@/components/admin/common/Pagination';
import ConfirmDialog from '@/components/admin/common/ConfirmDialog';
import { ADMIN_PAYMENT_TEXT as TEXT } from '@/config/admin';
import styles from './payments.module.css';

const EMPTY_DATA = { rows: [], total: 0, page: 1, limit: 25, statusCounts: {} };

export default function PaymentsPage() {
  const [filters, setFilters] = useState({ status: '', method: '', from: '', to: '', queue: '' });
  const [data, setData] = useState(EMPTY_DATA);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [action, setAction] = useState(null);
  const [reason, setReason] = useState('');
  const [reference, setReference] = useState('');
  const [working, setWorking] = useState(false);
  const [reconciling, setReconciling] = useState(false);
  const [moreReconciliation, setMoreReconciliation] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ page: String(page), limit: '25' });
    Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, value); });
    try {
      const res = await fetch(`/api/admin/payments?${params}`, { cache: 'no-store' });
      const body = await res.json();
      if (!res.ok || !body.ok) throw new Error(body.error || 'Could not load payments.');
      setData(body.data);
    } catch (loadError) {
      setError(loadError.message || 'Could not load payments.');
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => { load(); }, [load]);

  function updateFilter(key, value) {
    setPage(1);
    setFilters((current) => ({
      ...current,
      [key]: value,
      ...(key === 'queue' && value ? { status: '' } : {}),
      ...(key === 'status' && value ? { queue: '' } : {}),
    }));
  }

  async function reconcile() {
    if (reconciling) return;
    setReconciling(true);
    setMessage(TEXT.reconciliationStarted);
    try {
      const res = await fetch('/api/admin/payments/reconcile', {
        method: 'POST',
        headers: { origin: window.location.origin },
      });
      const body = await res.json();
      if (!res.ok || !body.ok) throw new Error(body.error || TEXT.reconciliationFailed);
      setMoreReconciliation(Boolean(body.data.hasMore));
      setMessage([
        `Reconciled ${body.data.reconciled}, marked failed ${body.data.failed}, errors ${body.data.errors || 0}.`,
        body.data.hasMore ? TEXT.reconciliationMore : '',
      ].filter(Boolean).join(' '));
      await load();
    } catch (reconcileError) {
      setMessage(reconcileError.message || TEXT.reconciliationFailed);
    } finally {
      setReconciling(false);
    }
  }

  function beginAction(type, payment) {
    setAction({ type, payment });
    setReason('');
    setReference('');
    setMessage('');
  }

  async function submitAction() {
    if (!action || reason.trim().length < 3 || (action.type === 'manual' && reference.trim().length < 3)) return;
    setWorking(true);
    try {
      const manual = action.type === 'manual';
      const url = manual
        ? `/api/admin/registrations/${action.payment.registrations.id}/manual-confirm`
        : `/api/admin/payments/${action.payment.id}/refund`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: window.location.origin },
        body: JSON.stringify(manual ? { reason, reference } : { reason }),
      });
      const body = await res.json();
      if (!res.ok || !body.ok) throw new Error(body.error || `Could not ${manual ? 'confirm payment' : 'refund payment'}.`);
      setMessage(manual ? 'Manual payment confirmation recorded.' : 'Refund completed. The bib number remains reserved.');
      setAction(null);
      await load();
    } catch (actionError) {
      setMessage(actionError.message || 'Payment action failed.');
    } finally {
      setWorking(false);
    }
  }

  function renderActions(payment) {
    return (
      <div className={styles.actions}>
        {data.canRefund && payment.status === 'paid' && <Button variant="danger" size="sm" onClick={(event) => { event.stopPropagation(); beginAction('refund', payment); }}>Refund</Button>}
        {data.canManualConfirm && payment.registrations?.status === 'pending_payment' && <Button variant="accent" size="sm" onClick={(event) => { event.stopPropagation(); beginAction('manual', payment); }}>Manual confirm</Button>}
        {payment.status !== 'paid' && payment.registrations?.status !== 'pending_payment' && '—'}
      </div>
    );
  }

  const columns = useMemo(() => [
    { key: 'reference', label: 'Reference', mobileRender: (row) => row.registrations?.reference || '—' },
    { key: 'runner', label: 'Runner', mobileRender: (row) => row.registrations?.full_name || '—' },
    { key: 'amount', label: 'Amount', mobileRender: (row) => `₹${(row.amount_paise / 100).toLocaleString('en-IN')}` },
    { key: 'status', label: 'Status', mobileRender: (row) => <StatusChip status={row.status} /> },
    { key: 'method', label: 'Method', mobileRender: (row) => row.method || 'manual' },
    { key: 'created_at', label: 'Created', mobileRender: (row) => new Date(row.created_at).toLocaleString('en-IN') },
    { key: 'actions', label: 'Actions', mobileRender: renderActions },
  ], [data.canManualConfirm, data.canRefund]);

  const counts = data.statusCounts || {};

  return (
    <>
      <section className={styles.counts} aria-label="Payment status counts">
        {['created', 'paid', 'failed', 'refunded'].map((status) => (
          <button type="button" key={status} className={styles.countCard} onClick={() => updateFilter('status', filters.status === status ? '' : status)}>
            <span>{status.replace('_', ' ')}</span><strong>{counts[status] || 0}</strong>
          </button>
        ))}
      </section>
      <FilterBar>
        <label>Status
          <select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)}>
            <option value="">All statuses</option><option value="created">Created</option><option value="paid">Paid</option><option value="failed">Failed</option><option value="refunded">Refunded</option>
          </select>
        </label>
        <label>Method
          <select value={filters.method} onChange={(event) => updateFilter('method', event.target.value)}>
            <option value="">All methods</option><option value="upi">UPI</option><option value="card">Card</option><option value="netbanking">Net banking</option><option value="manual">Manual</option>
          </select>
        </label>
        <label>From date<input type="date" value={filters.from} onChange={(event) => updateFilter('from', event.target.value)} /></label>
        <label>To date<input type="date" value={filters.to} onChange={(event) => updateFilter('to', event.target.value)} /></label>
        <label>Queue
          <select value={filters.queue} onChange={(event) => updateFilter('queue', event.target.value)}>
            <option value="">All payments</option><option value="stuck_failed">Stuck or failed</option>
          </select>
        </label>
        <Button variant="accent" onClick={reconcile} disabled={reconciling} aria-busy={reconciling}>
          {reconciling ? TEXT.reconciling : moreReconciliation ? TEXT.reconcileNextBatch : 'Reconcile stuck payments'}
        </Button>
      </FilterBar>
      {message && <p className={styles.message} aria-live="polite">{message}</p>}
      <DataTable
        columns={columns}
        rows={data.rows}
        loading={loading}
        error={error}
        mobileTitle={(row) => row.registrations?.reference || 'Payment'}
        onRowClick={() => {}}
        renderRow={(payment) => (
          <>
            <td>{payment.registrations?.reference || '—'}</td>
            <td>{payment.registrations?.full_name || '—'}</td>
            <td>₹{(payment.amount_paise / 100).toLocaleString('en-IN')}</td>
            <td><StatusChip status={payment.status} /></td>
            <td>{payment.method || 'manual'}</td>
            <td>{new Date(payment.created_at).toLocaleString('en-IN')}</td>
            <td>{renderActions(payment)}</td>
          </>
        )}
      />
      {!loading && !error && <Pagination page={data.page || page} limit={data.limit || 25} total={data.total || 0} onPageChange={setPage} />}
      <ConfirmDialog
        open={Boolean(action)}
        title={action?.type === 'manual' ? 'Confirm manual payment' : 'Refund payment'}
        message={action?.type === 'manual'
          ? 'This confirms the registration using the existing finalization process. Enter the bank or cash receipt reference.'
          : 'This issues a full Razorpay refund and cancels the registration. The assigned bib number will remain reserved.'}
        confirmLabel={action?.type === 'manual' ? 'Confirm payment' : 'Issue refund'}
        reasonRequired
        reason={reason}
        onReasonChange={setReason}
        onCancel={() => setAction(null)}
        onConfirm={submitAction}
        confirmDisabled={action?.type === 'manual' && reference.trim().length < 3}
        busy={working}
      >
        {action?.type === 'manual' && (
          <label>External bank or cash reference
            <input value={reference} onChange={(event) => setReference(event.target.value)} minLength={3} maxLength={160} required />
          </label>
        )}
      </ConfirmDialog>
    </>
  );
}
