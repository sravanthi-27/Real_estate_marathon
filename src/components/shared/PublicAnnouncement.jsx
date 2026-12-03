'use client';
import { useEffect, useState } from 'react';
import styles from './PublicAnnouncement.module.css';

export default function PublicAnnouncement() {
  const [announcement, setAnnouncement] = useState('');
  useEffect(() => {
    fetch('/api/public/event', { cache: 'no-store' })
      .then((res) => res.json())
      .then((body) => setAnnouncement(body.data?.announcement || ''))
      .catch(() => {});
  }, []);
  if (!announcement) return null;
  return <aside className={styles.banner} role="status">{announcement}</aside>;
}
