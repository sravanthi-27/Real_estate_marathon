'use client';
import styles from './ConfirmDialog.module.css';

export default function ConfirmDialog({
  open,
  title = 'Confirm action',
  message,
  confirmLabel = 'Confirm',
  onConfirm,
  onCancel,
  children,
  reason,
  onReasonChange,
  reasonRequired = false,
  confirmDisabled = false,
  busy = false,
}) {
  if (!open) return null;
  const reasonValid = !reasonRequired || reason?.trim().length >= 3;
  return (
    <>
      <button type="button" className={styles.backdrop} aria-label="Cancel" onClick={onCancel} />
      <div className={styles.dialog} role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>
        {message && <p>{message}</p>}
        {reasonRequired && (
          <label className={styles.reason}>
            Reason
            <textarea value={reason || ''} onChange={(event) => onReasonChange?.(event.target.value)} minLength={3} maxLength={500} required />
          </label>
        )}
        {children}
        <div className={styles.actions}>
          <button type="button" className={styles.cancel} onClick={onCancel} disabled={busy}>Cancel</button>
          <button type="button" className={styles.confirm} onClick={onConfirm} disabled={busy || !reasonValid || confirmDisabled}>{busy ? 'Working...' : confirmLabel}</button>
        </div>
      </div>
    </>
  );
}
