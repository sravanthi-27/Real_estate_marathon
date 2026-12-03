'use client';

import { useEffect, useState } from 'react';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/admin/common/ConfirmDialog';
import { getEventState } from '@/lib/eventState';
import { formatPaiseAsRupees, parseRupeesToPaise } from '@/lib/pricing';
import { ADMIN_SETTINGS_TEXT } from '@/config/admin';
import styles from './settings.module.css';

const RUPEE_PRICE_FIELDS = [
  ['baseFamilyPassPaise', 'Family pass'],
  ['extraMemberPaise', 'Extra member'],
  ['processingFeePaise', 'Processing fee'],
];

function createRupeeDraft(pricing) {
  return Object.fromEntries(RUPEE_PRICE_FIELDS.map(([key]) => [
    key,
    formatPaiseAsRupees(pricing?.[key] ?? 0),
  ]));
}

export default function EventSettingsPage() {
  const [settings, setSettings] = useState(null);
  const [rupeeDraft, setRupeeDraft] = useState({});
  const [pendingSettings, setPendingSettings] = useState(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [before, setBefore] = useState(null);

  useEffect(() => {
    fetch('/api/admin/settings', { cache: 'no-store' })
      .then((res) => res.json())
      .then((body) => {
        if (!body.ok) throw new Error(body.error);
        setSettings(body.data);
        setRupeeDraft(createRupeeDraft(body.data.pricing));
        setBefore(body.data);
      })
      .catch((e) => setError(e.message));
  }, []);

  async function save(event) {
    event.preventDefault();
    setError('');
    const formData = new FormData(event.currentTarget);
    const includedFamilyMembers = Number(formData.get('includedFamilyMembers'));
    if (!Number.isSafeInteger(includedFamilyMembers) || includedFamilyMembers < 0) {
      setError('Enter a valid whole number of included family members.');
      return;
    }
    const pricing = { ...settings.pricing, includedFamilyMembers };
    for (const [key] of RUPEE_PRICE_FIELDS) {
      const amountPaise = parseRupeesToPaise(rupeeDraft[key]);
      if (amountPaise === null) {
        setError('Enter each price in rupees with up to two decimal places.');
        return;
      }
      pricing[key] = amountPaise;
    }
    const settingsToSave = { ...settings, pricing };
    const isRisky = settingsToSave.registrationOverride === 'force_closed'
      || settingsToSave.maintenanceMode
      || settingsToSave.idProofRetentionDays < (before?.idProofRetentionDays || 90)
      || Object.entries(settingsToSave.capacity || {}).some(([category, capacity]) => {
        const count = (settings.confirmedByCategory || {})[category] || 0;
        return capacity < count;
      });
    setReason('');
    if (isRisky) {
      setPendingSettings(settingsToSave);
      setConfirmOpen(true);
      return;
    }
    await persist(settingsToSave);
  }

  async function persist(settingsToSave, includeReason = false) {
    if (includeReason && reason.trim().length < 3) {
      setError('Enter a reason for the risky settings change.');
      return;
    }
    setBusy(true);
    setSaved(false);
    setError('');
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'content-type': 'application/json', origin: window.location.origin },
        body: JSON.stringify({ ...settingsToSave, reason: includeReason ? reason.trim() : undefined }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Could not save settings.');
      if (body.data?.pricing?.includedFamilyMembers !== settingsToSave.pricing.includedFamilyMembers) {
        throw new Error(`Included family members did not save. Requested ${settingsToSave.pricing.includedFamilyMembers}, but the server returned ${body.data?.pricing?.includedFamilyMembers ?? 'no value'}.`);
      }
      setSettings(body.data);
      setRupeeDraft(createRupeeDraft(body.data.pricing));
      setSaved(true);
      setBefore(body.data);
      setPendingSettings(null);
      setConfirmOpen(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (!settings) return <p role="status">{error || 'Loading event settings...'}</p>;
  const previewState = getEventState(settings, new Date());
  return (
    <form className={styles.form} onSubmit={save} onChange={() => setSaved(false)}>
      <section className={styles.card}>
        <h2>Registration window</h2>
        <label>Event start<input type="datetime-local" value={settings.eventStart?.slice(0, 16) || ''} onChange={(e) => setSettings({ ...settings, eventStart: new Date(e.target.value).toISOString() })} /></label>
        <label>Registration opens<input type="datetime-local" value={settings.registrationOpenAt?.slice(0, 16) || ''} onChange={(e) => setSettings({ ...settings, registrationOpenAt: e.target.value ? new Date(e.target.value).toISOString() : null })} /></label>
        <label>Registration closes<input type="datetime-local" value={settings.registrationCloseAt?.slice(0, 16) || ''} onChange={(e) => setSettings({ ...settings, registrationCloseAt: e.target.value ? new Date(e.target.value).toISOString() : null })} /></label>
        <label>Override
          <select value={settings.registrationOverride} onChange={(e) => setSettings({ ...settings, registrationOverride: e.target.value })}>
            <option value="auto">Automatic</option>
            <option value="force_open">Force open</option>
            <option value="force_closed">Force closed</option>
          </select>
        </label>
      </section>
      <section className={styles.card}>
        <h2>Category capacity</h2>
        {Object.entries(settings.capacity || {}).map(([category, value]) => (
          <label key={category}>{category.toUpperCase()}<input type="number" min="0" value={value} onChange={(e) => setSettings({ ...settings, capacity: { ...settings.capacity, [category]: Number(e.target.value) } })} /></label>
        ))}
      </section>
      <section className={styles.card}>
        <h2>Operations</h2>
        <label>Pending hold (minutes)<input type="number" min="1" value={settings.pendingHoldMinutes} onChange={(e) => setSettings({ ...settings, pendingHoldMinutes: Number(e.target.value) })} /></label>
        <label>{ADMIN_SETTINGS_TEXT.idProofRetentionDays}<input type="number" min="1" max="3650" value={settings.idProofRetentionDays} onChange={(e) => setSettings({ ...settings, idProofRetentionDays: Number(e.target.value) })} /></label>
        <small>{ADMIN_SETTINGS_TEXT.retentionHelp}</small>
        <label>Announcement<input value={settings.announcement || ''} maxLength={500} onChange={(e) => setSettings({ ...settings, announcement: e.target.value || null })} /></label>
        <label className={styles.check}><input type="checkbox" checked={settings.announcementActive} onChange={(e) => setSettings({ ...settings, announcementActive: e.target.checked })} /> Show announcement</label>
        <label className={styles.check}><input type="checkbox" checked={settings.maintenanceMode} onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })} /> Maintenance mode</label>
      </section>
      <section className={styles.card}>
        <h2>Pricing</h2>
        <small>Enter amounts in rupees, up to two decimal places.</small>
        {[
          ...RUPEE_PRICE_FIELDS.map(([key, label]) => (
            <label key={key}>{label} (₹)<input
              type="text"
              inputMode="decimal"
              value={rupeeDraft[key] ?? ''}
              onChange={(e) => setRupeeDraft({ ...rupeeDraft, [key]: e.target.value })}
            /></label>
          )),
        ]}
        <label>Included family members<input
          name="includedFamilyMembers"
          type="number"
          min="0"
          step="1"
          required
          value={settings.pricing?.includedFamilyMembers ?? 0}
          onChange={(e) => {
            const value = Number(e.target.value);
            setSettings((current) => ({
              ...current,
              pricing: { ...current.pricing, includedFamilyMembers: value },
            }));
          }}
        /></label>
      </section>
      <section className={styles.preview}>
        <h2>Public state preview</h2>
        <p><strong>{previewState}</strong> · Event {new Date(settings.eventStart).toLocaleString('en-IN')}</p>
      </section>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {saved && <p className={styles.saved} role="status">Settings saved.</p>}
      <Button type="submit" variant="accent" disabled={busy}>{busy ? 'Saving...' : 'Save settings'}</Button>
      <ConfirmDialog
        open={confirmOpen}
        title="Confirm risky event change"
        message={settings.idProofRetentionDays < (before?.idProofRetentionDays || 90)
          ? ADMIN_SETTINGS_TEXT.riskyRetentionChange
          : ADMIN_SETTINGS_TEXT.riskyOperationalChange}
        confirmLabel="Save risky change"
        onCancel={() => { setConfirmOpen(false); setPendingSettings(null); }}
        onConfirm={() => persist(pendingSettings, true)}
      />
      {confirmOpen && (
        <div className={styles.reason}>
          <label>Typed reason (minimum 3 characters)<input value={reason} onChange={(e) => setReason(e.target.value)} required /></label>
        </div>
      )}
    </form>
  );
}
