import Link from 'next/link';
import Img from '@/components/ui/Img';
import CtaStrip from '@/components/shared/CtaStrip';
import SectionTitle from '@/components/ui/SectionTitle';
import { FESTIVAL_EVENTS, FESTIVAL_STALL_TIERS } from '@/data/festival';
import styles from './FestivalPage.module.css';

export const metadata = {
  title: 'Real Estate Marathon & Mega Festival',
  description: 'Explore six Hyderabad festival experiences spanning running, fitness, property, culture, food and music.',
};

export default function FestivalPage() {
  return (
    <>
      <section className={styles.hero}>
        <div className={`container ${styles.heroLayout}`}>
          <div className={styles.heroMain}>
            <div className={styles.heroImages} aria-hidden="true">
              <Img src={FESTIVAL_EVENTS[0].heroImage} alt="" className={styles.heroImage} contain={false} />
              <Img src={FESTIVAL_EVENTS[5].heroImage} alt="" className={styles.heroImage} contain={false} />
            </div>
            <div className={styles.heroOverlay} />
            <div className={styles.heroCopy}>
              <span className={styles.eyebrow}>Asia&apos;s first real estate marathon & mega festival</span>
              <h1>Real Estate Marathon <span>&amp; Mega Festival 2026</span></h1>
              <p className={styles.heroTagline}>Where real estate meets adrenaline, culture &amp; celebration</p>
              <p className={styles.heroDescription}>Six full-scale experiences • Dedicated event pages for participants, visitors, vendors &amp; sponsors • Gachibowli Stadium, Hyderabad</p>
              <strong className={styles.hashtag}>#RUN<span>4</span>REALESTATE</strong>
              <nav className={styles.portalLinks} aria-label="Explore event portals">
                {FESTIVAL_EVENTS.map((event) => (
                  <Link key={event.id} href={`/events/${event.slug}?role=vendors#role-explorer`}>
                    <span>{event.number}.</span> {event.title} <span aria-hidden="true">↗</span>
                  </Link>
                ))}
              </nav>
              <div className={styles.heroActions}>
                <Link className={styles.primaryCta} href="/register">Book run / festival pass</Link>
                <Link className={styles.secondaryCta} href="/sponsors#sponsor-enquiry">Sponsorship tiers</Link>
                <Link className={styles.secondaryCta} href="#festival-stalls">Vendor stalls</Link>
              </div>
            </div>
          </div>
          <aside className={styles.heroAside}>
            <div className={styles.infoItem}>
              <span>Event dates</span>
              <strong>Coming Soon (2026)</strong>
              <small>Single-day mega festival edition</small>
            </div>
            <div className={styles.infoItem}>
              <span>Full-day timings</span>
              <strong>5:30 AM – 11:00 PM</strong>
              <small>Dawn marathon to Folktronica night</small>
            </div>
            <div className={styles.infoItem}>
              <span>Iconic venue</span>
              <strong>Gachibowli Stadium</strong>
              <small>Hyderabad, Telangana</small>
            </div>
            <div className={styles.infoItem}>
              <span>Who can participate</span>
              <p>Runners, dancers, developers, homebuyers, NRIs, artisans, food vendors, sponsors &amp; music lovers</p>
            </div>
            <div className={styles.heroStats}>
              <div><strong>15,000+</strong><span>Expected footfall</span></div>
              <div><strong>6 PAGES</strong><span>Dedicated arenas</span></div>
            </div>
          </aside>
        </div>
      </section>

      <section className={styles.events}>
        <div className="container">
          <SectionTitle sub="From the race-day start line to the final concert finale">Festival Experiences</SectionTitle>
          <div className={styles.eventGrid}>
            {FESTIVAL_EVENTS.map((event) => (
              <article className={styles.eventCard} key={event.id}>
                <Img
                  src={event.heroImage}
                  alt=""
                  className={event.slug === 'grub' ? `${styles.eventImage} ${styles.portraitEventImage}` : styles.eventImage}
                />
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
                  <div className={styles.rolePills} aria-label="Event sections">
                    <span>Participants</span>
                    <span>Visitors</span>
                    <span>Vendors</span>
                    <span>Sponsors</span>
                  </div>
                  <Link className={styles.eventLink} href={`/events/${event.slug}`}>Explore dedicated event page <span aria-hidden="true">→</span></Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.stalls} id="festival-stalls">
        <div className="container">
          <SectionTitle sub="Single-day vendor options across the six dedicated event pages">Festival Stall Options</SectionTitle>
          <div className={styles.stallGrid}>
            {FESTIVAL_STALL_TIERS.map((tier) => (
              <article className={styles.stallCard} key={tier.id}>
                <span>{tier.unit}</span>
                <h2>{tier.name}</h2>
                <strong>{tier.priceFormatted}<small> / event day</small></strong>
                <p>{tier.description}</p>
                <Link href="/contact#contact-form">Enquire about a stall <span aria-hidden="true">→</span></Link>
              </article>
            ))}
          </div>
          <div className={styles.arenaLinks}>
            <h3>Choose your event arena</h3>
            <div>
              {FESTIVAL_EVENTS.map((event) => (
                <Link key={event.id} href={`/events/${event.slug}`}>
                  <span>{event.number}</span> {event.title} <span aria-hidden="true">→</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
      <CtaStrip variant="sponsor" />
    </>
  );
}
