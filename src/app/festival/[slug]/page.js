import { notFound } from 'next/navigation';
import Img from '@/components/ui/Img';
import CtaStrip from '@/components/shared/CtaStrip';
import FestivalEventRoles from '@/components/festival/FestivalEventRoles';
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

export default function FestivalEventPage({ params, searchParams }) {
  const event = getEvent(params.slug);
  if (!event) notFound();
  const initialRole = event.roles[searchParams?.role] ? searchParams.role : 'participants';

  return (
    <>
      <section className={styles.hero}>
        <Img src={event.heroImage} alt="" className={styles.heroImage} loading="eager" contain={false} />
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

        </div>
      </section>
      <FestivalEventRoles event={event} initialRole={initialRole} />
      <CtaStrip variant="sponsor" />
    </>
  );
}
