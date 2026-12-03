'use client';
import { useCallback, useEffect, useState } from 'react';
import StatusChip from '@/components/admin/StatusChip';
import Drawer from '@/components/admin/Drawer';
import Button from '@/components/ui/Button';
import FilterBar from '@/components/admin/common/FilterBar';
import DataTable from '@/components/admin/common/DataTable';
import Pagination from '@/components/admin/common/Pagination';
import ConfirmDialog from '@/components/admin/common/ConfirmDialog';
import { ADMIN_REGISTRATION_TEXT as MAIL_TEXT } from '@/config/admin';
import styles from './registrations.module.css';

export default function RegistrationsPage() {
  const [data, setData] = useState({ rows: [], total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [tshirt, setTshirt] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState('created_at');
  const [direction, setDirection] = useState('desc');
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [reason, setReason] = useState('');
  const [externalReference, setExternalReference] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [adminRole, setAdminRole] = useState('');
  const [roleError, setRoleError] = useState('');
  const [emailStatus, setEmailStatus] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ page, limit: '25', search, status, category, tshirt, from, to, sort, direction });
    const res = await fetch(`/api/admin/registrations?${params}`, { cache: 'no-store' });
    const body = await res.json();
    if (body.ok) setData(body.data);
    else setError(body.error || 'Could not load registrations.');
    setLoading(false);
  }, [page, search, status, category, tshirt, from, to, sort, direction]);

  useEffect(() => {
    load();
    fetch('/api/admin/auth/me', { cache: 'no-store' })
      .then((res) => res.json())
      .then((body) => {
        if (body.ok) setAdminRole(body.data.admin.role);
        else setRoleError(body.error || MAIL_TEXT.roleLoadFailed);
      })
      .catch((error) => setRoleError(error.message || MAIL_TEXT.roleLoadFailed));
  }, [load]);

  async function openDetail(id) {
    setSelected(id);
    setDetail(null);
    setEmailStatus('');
    const res = await fetch(`/api/admin/registrations/${id}`, { cache: 'no-store' });
    const body = await res.json();
    if (body.ok) setDetail(body.data);
  }

  async function cancelRegistration() {
    openAction('cancel');
  }

  async function editRegistration() {
    openAction('edit');
  }

  async function openDocument(path) {
    const res = await fetch(`/api/admin/registrations/${selected}/documents?path=${encodeURIComponent(path)}`, { cache: 'no-store' });
    const body = await res.json();
    if (body.ok) window.open(body.data.url, '_blank', 'noopener,noreferrer');
  }

  async function refundPayment(paymentId) {
    openAction('refund', { paymentId });
  }

  async function resendConfirmation() {
    const res = await fetch(`/api/admin/registrations/${selected}/resend`, {
      method: 'POST',
      headers: { origin: window.location.origin },
    });
    const body = await res.json();
    setEmailStatus(res.ok ? mailStatusText(body.data.emailStatus) : (body.error || MAIL_TEXT.emailFailed));
  }

  function manualConfirm() {
    openAction('manual-confirm');
  }

  function anonymiseRunner() {
    openAction('anonymise');
  }

  function regenerateReceipt() {
    openAction('receipt');
  }

  function openAction(type, extra = {}) {
    setReason('');
    setExternalReference('');
    setEmailStatus('');
    setActionError('');
    setConfirm({ type, ...extra });
  }

  async function submitConfirmedAction() {
    if (!confirm || reason.trim().length < 3) return;
    setActionBusy(true);
    setActionError('');
    setEmailStatus('');
    const type = confirm.type;
    const reasonValue = reason.trim();
    let path;
    let method = 'POST';
    let payload = { reason: reasonValue };
    if (type === 'cancel') path = `/api/admin/registrations/${selected}/cancel`;
    if (type === 'edit') {
      path = `/api/admin/registrations/${selected}`;
      method = 'PATCH';
      payload = {
        ...payload,
        tshirtSize: detail.tshirt_size,
        bibName: detail.bib_name,
        mobile: detail.mobile,
        altMobile: detail.alt_mobile,
        emergencyMobile: detail.emergency_mobile,
      };
    }
    if (type === 'manual-confirm') {
      path = `/api/admin/registrations/${selected}/manual-confirm`;
      payload.reference = externalReference.trim();
    }
    if (type === 'refund') path = `/api/admin/payments/${confirm.paymentId}/refund`;
    if (type === 'anonymise') path = `/api/admin/registrations/${selected}/anonymise`;
    if (type === 'receipt') path = `/api/admin/registrations/${selected}/receipt`;

    try {
      const res = await fetch(path, {
        method,
        headers: { 'content-type': 'application/json', origin: window.location.origin },
        body: JSON.stringify(type === 'manual-confirm' ? payload : { ...payload }),
      });
      if (type === 'receipt') {
        if (!res.ok) {
          const body = await res.json();
          throw new Error(body.error || 'Could not regenerate receipt.');
        }
        const blob = await res.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = `Marathon_Registration_Receipt_${detail.reference}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => window.URL.revokeObjectURL(downloadUrl), 1000);
        setConfirm(null);
        await openDetail(selected);
        setEmailStatus(MAIL_TEXT.receiptDownloaded);
        load();
        return;
      }

      const body = await res.json();
      if (!res.ok || !body.ok) throw new Error(body.error || 'The action could not be completed.');
      const statusText = body.data?.emailStatus ? mailStatusText(body.data.emailStatus) : '';
      setConfirm(null);
      if (type === 'anonymise') {
        setSelected(null);
        setDetail(null);
      } else {
        await openDetail(selected);
      }
      if (statusText) setEmailStatus(statusText);
      load();
    } catch (error) {
      setActionError(error.message || 'The action could not be completed.');
    } finally {
      setActionBusy(false);
    }
  }

  function mailStatusText(status) {
    if (status === 'sent') return MAIL_TEXT.emailSent;
    if (status === 'not_configured') return MAIL_TEXT.emailNotConfigured;
    return MAIL_TEXT.emailFailed;
  }

  const actionDialogs = {
    cancel: { title: MAIL_TEXT.cancelTitle, message: MAIL_TEXT.actionReason, confirmLabel: MAIL_TEXT.cancelButton },
    edit: { title: MAIL_TEXT.editTitle, message: MAIL_TEXT.actionReason, confirmLabel: MAIL_TEXT.editButton },
    'manual-confirm': { title: MAIL_TEXT.manualConfirmTitle, message: MAIL_TEXT.manualConfirmMessage, confirmLabel: MAIL_TEXT.manualConfirmButton },
    refund: { title: MAIL_TEXT.refundTitle, message: MAIL_TEXT.refundMessage, confirmLabel: MAIL_TEXT.refundButton },
    anonymise: { title: MAIL_TEXT.anonymiseTitle, message: MAIL_TEXT.anonymiseMessage, confirmLabel: MAIL_TEXT.anonymiseButton },
    receipt: { title: MAIL_TEXT.receiptTitle, message: MAIL_TEXT.receiptMessage, confirmLabel: MAIL_TEXT.receiptButton },
  };
  const currentDialog = confirm ? actionDialogs[confirm.type] : null;

  return (
    <>
      <FilterBar>
        <label>Search<input value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} placeholder="Name, email, mobile, bib or reference" /></label>
        <label>Status<select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}><option value="">All</option><option value="confirmed">Confirmed</option><option value="pending_payment">Pending</option><option value="cancelled">Cancelled</option></select></label>
        <label>Category<select value={category} onChange={(e) => { setPage(1); setCategory(e.target.value); }}><option value="">All</option><option value="3k">3K</option><option value="5k">5K</option><option value="10k">10K</option><option value="21k">21K</option></select></label>
        <label>T-shirt<select value={tshirt} onChange={(e) => { setPage(1); setTshirt(e.target.value); }}><option value="">All</option>{['XS','S','M','L','XL','XXL'].map((size) => <option key={size} value={size}>{size}</option>)}</select></label>
        <label>From<input type="date" value={from} onChange={(e) => { setPage(1); setFrom(e.target.value); }} /></label>
        <label>To<input type="date" value={to} onChange={(e) => { setPage(1); setTo(e.target.value); }} /></label>
      </FilterBar>
      <DataTable
        columns={[
          { key: 'reference', label: 'Reference', sortable: true },
          { key: 'full_name', label: 'Runner', sortable: true },
          { key: 'category', label: 'Category', sortable: true },
          { key: 'bib_number', label: 'Bib', sortable: true },
          { key: 'status', label: 'Status', sortable: true },
          { key: 'created_at', label: 'Created', sortable: true },
        ]}
        rows={data.rows}
        loading={loading}
        error={error}
        sort={sort}
        direction={direction}
        onSort={(key) => { setDirection(sort === key && direction === 'asc' ? 'desc' : 'asc'); setSort(key); }}
        onRowClick={(row) => openDetail(row.id)}
        renderRow={(row) => <>
          <td>{row.reference}</td>
          <td><strong>{row.full_name}</strong><small>{row.email}</small></td>
          <td>{row.category}</td>
          <td>{row.bib_number || '—'}</td>
          <td><StatusChip status={row.status} /></td>
          <td>{new Date(row.created_at).toLocaleDateString('en-IN')}</td>
        </>}
      />
      {roleError && <p className={styles.emailStatus} role="alert">{roleError}</p>}
      <Pagination page={page} limit={data.limit || 25} total={data.total} onPageChange={setPage} />
      <Drawer open={Boolean(selected)} title={detail?.reference || 'Registration'} onClose={() => setSelected(null)}>
        {!detail ? <p role="status">Loading registration...</p> : (
          <div className={styles.detail}>
            <section><h3>Participant</h3><p><strong>{detail.full_name}</strong></p><p>{detail.email} · {detail.mobile}</p><p>{detail.category} · T-shirt {detail.tshirt_size} · Bib {detail.bib_number || '—'}</p></section>
            <section><h3>Emergency</h3><p>{detail.emergency_name} · {detail.emergency_mobile}</p><p>{detail.emergency_relationship}</p></section>
            <section><h3>Medical summary</h3><p>{detail.medical?.hasCondition === 'yes' ? detail.medical.conditionDetails : 'No declared condition'}</p></section>
            <section><h3>Running details</h3><p>{detail.running?.priorExperience === 'yes' ? 'Timed event experience' : 'No prior timed event'} · {detail.running?.longestDistance || 'Distance not provided'}</p></section>
            {detail.internal_notes && <section><h3>Internal notes</h3><p>{detail.internal_notes}</p></section>}
            <section><h3>Family members</h3>{detail.family_members?.length ? detail.family_members.map((member) => <p key={member.id}>{member.full_name} · {member.relationship} · {member.category}</p>) : <p>None</p>}</section>
            <section><h3>Payment timeline</h3>{detail.payments?.length ? detail.payments.map((payment) => <p key={payment.id}>{payment.status} · ₹{payment.amount_paise / 100} · {payment.created_at}</p>) : <p>No payments</p>}</section>
            <section><h3>Documents</h3>{detail.documentPaths?.length ? detail.documentPaths.map((path) => <button type="button" className={styles.documentLink} key={path} onClick={() => openDocument(path)}>{path.split('/').pop()}</button>) : <p>No documents</p>}</section>
            <div className={styles.actions}>
              <Button variant="outline" onClick={editRegistration}>Edit limited fields</Button>
              {adminRole === 'super_admin' && detail.status !== 'confirmed' && <Button variant="outline" onClick={manualConfirm}>{MAIL_TEXT.manualConfirmAction}</Button>}
              {detail.status !== 'cancelled' && <Button variant="danger" onClick={cancelRegistration}>Cancel registration</Button>}
              {adminRole === 'super_admin' && detail.payments?.some((payment) => payment.status === 'paid') && (
                <Button variant="danger" onClick={() => refundPayment(detail.payments.find((payment) => payment.status === 'paid').id)}>{MAIL_TEXT.refundAction}</Button>
              )}
              {detail.status === 'confirmed' && <Button variant="ghost" onClick={resendConfirmation}>Resend confirmation</Button>}
              {detail.status === 'confirmed' && detail.payments?.some((payment) => payment.status === 'paid') && (
                <Button variant="outline" onClick={regenerateReceipt}>{MAIL_TEXT.receiptButton}</Button>
              )}
              {adminRole === 'super_admin' && <Button variant="danger" onClick={anonymiseRunner}>{MAIL_TEXT.deleteRunnerAction}</Button>}
            </div>
            {emailStatus && <p className={styles.emailStatus} role="status" aria-live="polite">{emailStatus}</p>}
          </div>
        )}
      </Drawer>
      {confirm && (
        <ConfirmDialog
          open
          title={currentDialog.title}
          message={currentDialog.message}
          confirmLabel={currentDialog.confirmLabel}
          onCancel={() => setConfirm(null)}
          onConfirm={submitConfirmedAction}
          reason={reason}
          onReasonChange={setReason}
          reasonRequired
          confirmDisabled={confirm.type === 'manual-confirm' && externalReference.trim().length < 3}
          busy={actionBusy}
        >
          {confirm.type === 'manual-confirm' && (
            <label className={styles.dialogField}>
              {MAIL_TEXT.paymentReference}
              <input
                value={externalReference}
                onChange={(event) => setExternalReference(event.target.value)}
                minLength={3}
                maxLength={160}
                required
              />
            </label>
          )}
          {actionError && <p className={styles.actionError} role="alert" aria-live="assertive">{actionError}</p>}
        </ConfirmDialog>
      )}
    </>
  );
}
