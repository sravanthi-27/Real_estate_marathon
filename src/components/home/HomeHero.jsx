'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Img from '@/components/ui/Img';
import Icon from '@/components/ui/Icon';
import Countdown from '@/components/ui/Countdown';
import { images } from '@/config/images';
import styles from './HomeHero.module.css';

export default function HomeHero() {
  const [event, setEvent] = useState(null);
  useEffect(() => {
    fetch('/api/public/event', { cache: 'no-store' })
      .then((res) => {
        if (!res.ok) throw new Error(`Event settings request failed (${res.status}).`);
        return res.json();
      })
      .then((body) => {
        if (!body?.data?.eventStart) throw new Error('Event settings response did not include an event start date.');
        setEvent(body.data);
      })
      .catch((error) => console.error('Could not load public event settings.', error));
  }, []);
  return (
    <section className={styles.hero} aria-labelledby="home-hero-title">
      <h1 id="home-hero-title" className="sr-only">Real Estate Marathon</h1>
      <Img
        src={images.home.hero}
        alt="World's First Real Estate Marathon event banner"
        className={styles.banner}
        loading="eager"
      />
      {event?.eventStart ? (
        <Countdown target={event.eventStart} serverNow={event.serverNow} className={styles.liveCountdown} />
      ) : (
        <div className={styles.countdownPlaceholder} aria-hidden="true" />
      )}
      <div className={styles.registerCard}>
        <p className={styles.priceLabel}>Price for any marathon category is</p>
        <p className={styles.price}>₹99</p>
        <p className={styles.participants}>Per participant or family</p>
        <Link className={styles.register} href="/register">Register Now <span aria-hidden="true">›</span></Link>
        <p className={styles.medical}><Icon name="heart-pulse" size={12} /> Medical Included</p>
      </div>
    </section>
  );
}
