import Link from 'next/link';
import Img from '@/components/ui/Img';
import CtaStrip from '@/components/shared/CtaStrip';
import SectionTitle from '@/components/ui/SectionTitle';
import { FESTIVAL_EVENTS, SPONSORSHIP_TIERS } from '@/data/festival';
import styles from './FestivalPage.module.css';

export const metadata = {
  title: 'Real Estate Marathon & Mega Festival',
  description: 'Explore six Hyderabad festival experiences spanning running, fitness, property, culture, food and music.',
};

export default function FestivalPage() {
  return (
    <>
      <section className={styles.hero}>
        <div className={styles.heroGlow} />
        <div className={styles.heroCopy}>
          <span className={styles.eyebrow}>Real Estate Marathon & Mega Festival 2026</span>
          <h1>Six experiences.<br />One unforgettable day.</h1>
          <p>Run the city, discover property, dance, shop, dine and celebrate Hyderabad&apos;s biggest real-estate movement.</p>
          <Link className={styles.primaryCta} href="/register">Join the Festival</Link>
        </div>
      </section>

      <section className={styles.events}>
        <div className="container">
          <SectionTitle sub="From the race-day start line to the final concert finale">Festival Experiences</SectionTitle>
          <div className={styles.eventGrid}>
            {FESTIVAL_EVENTS.map((event) => (
              <article className={styles.eventCard} key={event.id}>
                <Img src={event.heroImage} alt="" className={styles.eventImage} />
                <div className={styles.eventBody}>
                  <span className={styles.eventNumber}>{event.number}</span>
                  <p className={styles.eventTiming}>{event.timing}</p>
                  <h2>{event.title}</h2>
                  <p className={styles.eventSubtitle}>{event.subtitle}</p>
                  <div className={styles.stats}>
                    {event.stats.slice(0, 2).map((stat) => (
                      <div key={stat.label}>
                        <strong>{stat.value}</strong>
                        <span>{stat.label}</span>
                      </div>
                    ))}
                  </div>
                  <Link className={styles.eventLink} href={`/festival/${event.slug}`}>Explore experience <span aria-hidden="true">→</span></Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.sponsors}>
        <div className="container">
          <SectionTitle sub="Choose a partnership tier and build a high-impact festival presence">Sponsorship Opportunities</SectionTitle>
          <div className={styles.tierGrid}>
            {SPONSORSHIP_TIERS.map((tier) => (
              <article className={styles.tierCard} key={tier.id}>
                <span>{tier.badge}</span>
                <h2>{tier.name}</h2>
                <strong>{tier.amount}</strong>
                <p>{tier.costAllocation}</p>
                <Link href="/contact">Enquire <span aria-hidden="true">→</span></Link>
              </article>
            ))}
          </div>
        </div>
      </section>
      <CtaStrip variant="sponsor" />
    </>
  );
}
