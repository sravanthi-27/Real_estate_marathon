import { notFound } from 'next/navigation';
import Link from 'next/link';
import Img from '@/components/ui/Img';
import CtaStrip from '@/components/shared/CtaStrip';
import { FESTIVAL_EVENTS, getEvent } from '@/data/festival';
import styles from './FestivalEvent.module.css';

export function generateStaticParams() {
  return FESTIVAL_EVENTS.map((event) => ({ slug: event.slug }));
}

export function generateMetadata({ params }) {
  const event = getEvent(params.slug);
  if (!event) return { title: 'Festival Experience' };
  return { title: event.title, description: event.overview };
}

export default function FestivalEventPage({ params }) {
  const event = getEvent(params.slug);
  if (!event) notFound();

  const roleLabels = {
    participants: 'Participants',
    visitors: 'Visitors',
    vendors: 'Vendors & Exhibitors',
    sponsors: 'Sponsors',
  };

  return (
    <>
      <section className={styles.hero}>
        <Img src={event.heroImage} alt="" className={styles.heroImage} loading="eager" />
        <div className={styles.heroOverlay}>
          <div className="container">
            <span className={styles.number}>{event.number}</span>
            <p className={styles.timing}>{event.timing} • {event.zone}</p>
            <h1>{event.title}</h1>
            <p className={styles.subtitle}>{event.subtitle}</p>
            <p className={styles.tagline}>{event.tagline}</p>
          </div>
        </div>
      </section>

      <section className={styles.content}>
        <div className="container">
          <div className={styles.stats}>
            {event.stats.map((stat) => (
              <article key={stat.label}>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </article>
            ))}
          </div>
          <div className={styles.overview}>
            <h2>About the Experience</h2>
            <p>{event.overview}</p>
          </div>

          {Object.entries(event.roles).map(([role, data]) => (
            <section className={styles.roleSection} key={role}>
              <div className={styles.roleHeading}>
                <span>{roleLabels[role]}</span>
                <h2>{data.headline}</h2>
                <p>{data.subtext}</p>
              </div>
              <div className={styles.roleGrid}>
                {data.cards.map((card) => (
                  <article key={card.title}>
                    <h3>{card.title}</h3>
                    <p>{card.detail}</p>
                  </article>
                ))}
              </div>
              <Link className={styles.cta} href={role === 'sponsors' ? '/contact' : role === 'visitors' ? '/register' : role === 'vendors' ? '/contact' : '/register'}>
                {data.ctaLabel} <span aria-hidden="true">→</span>
              </Link>
            </section>
          ))}
        </div>
      </section>
      <CtaStrip variant="sponsor" />
    </>
  );
}
