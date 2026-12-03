'use client';
import { useEffect, useState } from 'react';
import Button from '@/components/ui/Button';
import StatusChip from '@/components/admin/StatusChip';
import ConfirmDialog from '@/components/admin/common/ConfirmDialog';
import { ADMIN_ROLES, ADMIN_USERS_TEXT as TEXT } from '@/config/admin';
import styles from './users.module.css';

export default function UsersPage() {
  const [rows, setRows] = useState([]);
  const [currentAdminId, setCurrentAdminId] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [credential, setCredential] = useState(null);
  const [invite, setInvite] = useState({ email: '', fullName: '', role: 'admin' });
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [usersRes, meRes] = await Promise.all([
        fetch('/api/admin/users', { cache: 'no-store' }),
        fetch('/api/admin/auth/me', { cache: 'no-store' }),
      ]);
      const [usersBody, meBody] = await Promise.all([usersRes.json(), meRes.json()]);
      if (usersRes.ok) setRows(usersBody.data);
      else setMessage(usersBody.error || TEXT.actionFailed);
      if (meRes.ok) setCurrentAdminId(meBody.data.admin.id);
      else setMessage(meBody.error || TEXT.actionFailed);
    } catch (error) {
      setMessage(error.message || TEXT.actionFailed);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  async function createUser(event) {
    event.preventDefault();
    setMessage('');
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: window.location.origin },
        body: JSON.stringify(invite),
      });
      const body = await res.json();
      if (!res.ok) {
        setMessage(body.error || TEXT.inviteFailed);
        return;
      }
      setCredential({ email: body.data.user.email, password: body.data.temporaryPassword });
      setMessage(TEXT.inviteSuccess);
      setInvite({ email: '', fullName: '', role: 'admin' });
      await load();
    } catch (error) {
      setMessage(error.message || TEXT.inviteFailed);
    }
  }

  function requestAction(type, row, value) {
    setPending({ type, row, value });
  }

  async function confirmAction() {
    if (!pending) return;
    setBusy(true);
    const { type, row, value } = pending;
    try {
      let response;
      if (type === 'role' || type === 'active') {
        response = await fetch(`/api/admin/users?id=${encodeURIComponent(row.id)}`, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json', origin: window.location.origin },
          body: JSON.stringify(type === 'role' ? { role: value } : { isActive: value }),
        });
      } else {
        const endpoint = type === 'password'
          ? `/api/admin/users/${row.id}/password`
          : `/api/admin/users/${row.id}/${type === 'logout' ? 'sessions' : 'totp'}`;
        response = await fetch(endpoint, {
          method: type === 'password' ? 'POST' : 'DELETE',
          headers: { origin: window.location.origin },
        });
      }
      const body = await response.json();
      if (!response.ok) {
        setMessage(body.error || TEXT.actionFailed);
      } else if (type === 'password') {
        setCredential({ email: body.data.user.email, password: body.data.temporaryPassword });
        setMessage(TEXT.resetSuccess);
      } else if (type === 'logout') {
        setMessage(TEXT.logoutSuccess);
      } else if (type === 'totp') {
        setMessage(TEXT.totpResetSuccess);
      } else {
        setMessage(TEXT.roleUpdated);
      }
    } catch (error) {
      setMessage(error.message || TEXT.actionFailed);
    } finally {
      setPending(null);
      setBusy(false);
      await load();
    }
  }

  async function copyCredential() {
    try {
      await navigator.clipboard.writeText(credential.password);
      setMessage(TEXT.passwordCopied);
    } catch {
      setMessage(TEXT.actionFailed);
    }
  }

  const pendingLabel = pending?.type === 'password' ? TEXT.resetPassword
    : pending?.type === 'totp' ? TEXT.resetTotp
      : pending?.type === 'logout' ? TEXT.forceLogout
        : pending?.type === 'active' ? (pending.value ? TEXT.activate : TEXT.deactivate)
          : pending?.type === 'role' ? ADMIN_ROLES[pending.value] : pending?.value;

  return (
    <>
      <form className={styles.invite} onSubmit={createUser}>
        <h2>{TEXT.inviteTitle}</h2>
        <label>{TEXT.fullName}<input value={invite.fullName} onChange={(e) => setInvite({ ...invite, fullName: e.target.value })} required /></label>
        <label>{TEXT.email}<input type="email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} required /></label>
        <label>{TEXT.role}<select value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value })}><option value="admin">{ADMIN_ROLES.admin}</option><option value="volunteer">{ADMIN_ROLES.volunteer}</option><option value="super_admin">{ADMIN_ROLES.super_admin}</option></select></label>
        <Button type="submit" variant="accent">{TEXT.invite}</Button>
      </form>
      {message && <p className={styles.message} role="status" aria-live="polite">{message}</p>}
      {credential && (
        <section className={styles.credential}>
          <strong>{TEXT.temporaryPassword}</strong>
          <span>{credential.email}</span>
          <code>{credential.password}</code>
          <div className={styles.actions}>
            <Button type="button" variant="outline" onClick={copyCredential}>{TEXT.copy}</Button>
            <Button type="button" variant="ghost" onClick={() => setCredential(null)}>{TEXT.dismiss}</Button>
          </div>
        </section>
      )}
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr><th>{TEXT.user}</th><th>{TEXT.role}</th><th>{TEXT.status}</th><th>{TEXT.lastLogin}</th><th>{TEXT.actions}</th></tr></thead>
          <tbody>{rows.map((row) => {
            const isSelf = row.id === currentAdminId;
            return (
              <tr key={row.id}>
                <td><strong>{row.full_name}</strong><small>{row.email}</small><small>{row.totp_confirmed ? TEXT.twoFactorEnabled : ''}</small></td>
                <td>
                  <select value={row.role} disabled={isSelf} onChange={(e) => requestAction('role', row, e.target.value)} aria-label={`${TEXT.role}: ${row.full_name}`}>
                    {Object.entries(ADMIN_ROLES).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
                  </select>
                </td>
                <td><StatusChip status={row.is_active ? 'active' : 'cancelled'} /></td>
                <td>{row.last_login_at ? new Date(row.last_login_at).toLocaleString('en-IN') : 'Never'}</td>
                <td className={styles.actions}>
                  <button type="button" disabled={isSelf} onClick={() => requestAction('active', row, !row.is_active)}>{row.is_active ? TEXT.deactivate : TEXT.activate}</button>
                  <button type="button" onClick={() => requestAction('logout', row)}>{TEXT.forceLogout}</button>
                  <button type="button" onClick={() => requestAction('totp', row)}>{TEXT.resetTotp}</button>
                  <button type="button" onClick={() => requestAction('password', row)}>{TEXT.resetPassword}</button>
                </td>
              </tr>
            );
          })}</tbody>
        </table>
        {loading && <p className={styles.empty}>{TEXT.loading}</p>}
      </div>
      <ConfirmDialog
        open={Boolean(pending)}
        title={TEXT.confirmTitle}
        message={pending ? `${pending.row.full_name} — ${pendingLabel}` : ''}
        confirmLabel={pendingLabel || TEXT.invite}
        busy={busy}
        onCancel={() => setPending(null)}
        onConfirm={confirmAction}
      />
    </>
  );
}
