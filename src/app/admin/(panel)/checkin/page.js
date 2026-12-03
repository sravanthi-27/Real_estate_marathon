'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Button from '@/components/ui/Button';
import { ADMIN_CHECKIN_TEXT as text } from '@/config/admin';
import styles from './checkin.module.css';

function formatTime(value) {
  return value ? new Date(value).toLocaleString('en-IN') : '';
}

function getScannedValue(rawValue) {
  try {
    const url = new URL(rawValue);
    return url.searchParams.get('reference') || url.searchParams.get('bib') || url.searchParams.get('code') || rawValue;
  } catch {
    return rawValue;
  }
}

export default function CheckinPage() {
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(new Set());
  const [retryTarget, setRetryTarget] = useState(null);
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef(null);

  const runSearch = useCallback(async (term) => {
    if (!term.trim()) return;
    setLoading(true);
    setMessage('');
    try {
      const res = await fetch(`/api/admin/checkin/search?q=${encodeURIComponent(term)}`, { cache: 'no-store' });
      const body = await res.json();
      if (!res.ok || !body.ok) throw new Error(body.error || 'Search failed.');
      setRows(body.data);
      if (!body.data.length) setMessage(text.noResult);
    } catch (error) {
      setMessage(error.message || 'Search failed.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!scanning) return undefined;
    let active = true;
    let detected = false;
    let stream;
    let timer;

    async function startScanner() {
      if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) {
        setMessage(text.scanUnsupported);
        setScanning(false);
        return;
      }
      try {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        timer = window.setInterval(async () => {
          if (!active || detected || video.readyState < 2) return;
          try {
            const codes = await detector.detect(video);
            const value = codes[0]?.rawValue?.trim();
            if (value) {
              detected = true;
              const searchValue = getScannedValue(value);
              setQuery(searchValue);
              setScanning(false);
              await runSearch(searchValue);
            }
          } catch (error) {
            setMessage(error.message || text.scanUnsupported);
            setScanning(false);
          }
        }, 700);
      } catch {
        setMessage(text.cameraUnavailable);
        setScanning(false);
      }
    }
    startScanner();
    return () => {
      active = false;
      if (timer) window.clearInterval(timer);
      stream?.getTracks().forEach((track) => track.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [scanning, runSearch]);

  function search(event) {
    event?.preventDefault();
    runSearch(query);
  }

  async function mark(registration, person, action) {
    const key = `${registration.id}:${person.familyMemberId || 'primary'}:${action}`;
    const timestampKey = action === 'kit' ? 'kitCollectedAt' : 'checkedInAt';
    const previousTimestamp = person[timestampKey];
    setRetryTarget(null);
    setPending((current) => new Set(current).add(key));
    setRows((current) => current.map((row) => {
      if (row.id !== registration.id) return row;
      const updatePerson = (item) => item.key === person.key ? { ...item, [timestampKey]: new Date().toISOString() } : item;
      return {
        ...row,
        primary: updatePerson(row.primary),
        family: row.family.map(updatePerson),
      };
    }));

    let timeout;
    let retryable = false;
    try {
      const controller = new AbortController();
      timeout = window.setTimeout(() => controller.abort(), 15000);
      const res = await fetch('/api/admin/checkin', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: window.location.origin },
        body: JSON.stringify({ registrationId: registration.id, familyMemberId: person.familyMemberId, action }),
        signal: controller.signal,
      });
      const body = await res.json();
      if (!res.ok || !body.ok) {
        const requestError = new Error(body.error || 'Could not update check-in.');
        requestError.retryable = res.status >= 500;
        throw requestError;
      }
      const record = body.data.record;
      setRows((current) => current.map((row) => {
        if (row.id !== registration.id) return row;
        const updatePerson = (item) => item.key === person.key ? {
          ...item,
          kitCollectedAt: record.kit_collected_at,
          checkedInAt: record.checked_in_at,
          collectedByName: record.collected_by_name,
          kitCollectedByName: record.kit_collected_by_name || record.collected_by_name,
          checkedInByName: record.checked_in_by_name || record.collected_by_name,
        } : item;
        return { ...row, primary: updatePerson(row.primary), family: row.family.map(updatePerson) };
      }));
      const recordedAt = action === 'kit' ? record.kit_collected_at : record.checked_in_at;
      const recordedBy = action === 'kit' ? record.kit_collected_by_name : record.checked_in_by_name;
      setMessage(body.data.duplicate
        ? `${text.alreadyRecorded} ${recordedBy || record.collected_by_name || text.admin} at ${formatTime(recordedAt)}.`
        : text.checkinUpdated);
    } catch (error) {
      retryable = error.name === 'AbortError' || error instanceof TypeError || error.retryable === true;
      if (error.name === 'AbortError') setMessage(text.timeout);
      else setMessage(error.message || 'Could not update check-in.');
      setRows((current) => current.map((row) => {
        if (row.id !== registration.id) return row;
        const restorePerson = (item) => item.key === person.key ? { ...item, [timestampKey]: previousTimestamp } : item;
        return { ...row, primary: restorePerson(row.primary), family: row.family.map(restorePerson) };
      }));
      if (retryable) setRetryTarget({ registration, person, action });
    } finally {
      if (timeout) window.clearTimeout(timeout);
      setPending((current) => { const next = new Set(current); next.delete(key); return next; });
    }
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{text.title}</h1>
      <form className={styles.search} onSubmit={search}>
        <label htmlFor="checkin-query">{text.searchLabel}</label>
        <div className={styles.searchControls}>
          <input id="checkin-query" value={query} onChange={(event) => setQuery(event.target.value)} inputMode="search" autoComplete="off" />
          <Button type="submit" variant="accent" disabled={loading}>{loading ? text.searching : text.searchButton}</Button>
          <Button type="button" variant="ghost" onClick={() => setScanning((value) => !value)}>{scanning ? text.stopScan : text.scan}</Button>
        </div>
      </form>
      {scanning && <video className={styles.scanner} ref={videoRef} muted playsInline aria-label={text.scannerLabel} />}
      {message && <p className={styles.message} role="status">{message}</p>}
      {retryTarget && <Button variant="outline" onClick={() => mark(retryTarget.registration, retryTarget.person, retryTarget.action)}>{text.retry}</Button>}
      <div className={styles.results}>
        {rows.map((registration) => (
          <article className={styles.runner} key={registration.id}>
            <header>
              <div><strong>{registration.name}</strong><small>{text.reference}: {registration.reference} · {text.bib} {registration.bibNumber || '—'}</small><small>{registration.mobile} · {registration.email}</small></div>
              <span>{registration.category}</span>
            </header>
            {registration.status !== 'confirmed' && <p className={styles.warning} role="alert">{text.unconfirmed}</p>}
            {[registration.primary, ...registration.family].map((person) => {
              const isConfirmed = registration.status === 'confirmed';
              const kitKey = `${registration.id}:${person.familyMemberId || 'primary'}:kit`;
              const checkinKey = `${registration.id}:${person.familyMemberId || 'primary'}:checkin`;
              return (
                <div className={styles.person} key={person.key}>
                  <div>
                    <strong>{person.name}</strong><small>{person.bibNumber ? `${text.bib} ${person.bibNumber}` : text.noBib} · {person.category}</small>
                    {person.kitCollectedAt && <small>{text.kitDone} · {formatTime(person.kitCollectedAt)} · {text.handledBy} {person.kitCollectedByName || person.collectedByName || text.admin}</small>}
                    {person.checkedInAt && <small>{text.checkedIn} · {formatTime(person.checkedInAt)} · {text.handledBy} {person.checkedInByName || person.collectedByName || text.admin}</small>}
                  </div>
                  <div className={styles.actions}>
                    <button type="button" className={`${styles.action} ${person.kitCollectedAt ? styles.done : ''}`} disabled={!isConfirmed || !!person.kitCollectedAt || pending.has(kitKey)} onClick={() => mark(registration, person, 'kit')}>{person.kitCollectedAt ? text.kitDone : text.kit}</button>
                    <button type="button" className={`${styles.action} ${person.checkedInAt ? styles.done : ''}`} disabled={!isConfirmed || !!person.checkedInAt || pending.has(checkinKey)} onClick={() => mark(registration, person, 'checkin')}>{person.checkedInAt ? text.checkedIn : text.checkin}</button>
                  </div>
                </div>
              );
            })}
          </article>
        ))}
      </div>
    </div>
  );
}
