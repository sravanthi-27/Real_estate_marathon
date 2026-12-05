import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import Img from '@/components/ui/Img';
import { EVENT, SITE } from '@/config/site';
import { images } from '@/config/images';
import { CATEGORIES } from '@/config/registration';
import { raceCategoryDetails } from '@/data/home';
import styles from './LandingPage.module.css';

const eventDate = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
}).format(new Date(EVENT.startISO));

export const metadata = {
  title: 'Run with us',
  description: SITE.description,
};

export default function LandingPage() {
  return (
    <div className={styles.landing}>
      <section className={styles.hero} aria-labelledby="landing-title">
        <div className={styles.heroCopy}>
          <span className={styles.eyebrow}>{SITE.presenter} presents</span>
          <p className={styles.kicker}>The world&apos;s first</p>
          <h1 id="landing-title">
            Real Estate
            <span>Marathon</span>
          </h1>
          <p className={styles.tagline}>{SITE.tagline}. Run. Connect. Transform.</p>
          <div className={styles.heroActions}>
            <Button href="/register" className={styles.primaryAction}>
              Register now <Icon name="arrow-right" size={17} />
            </Button>
            <a className={styles.learnAction} href="#the-movement">Discover the movement</a>
          </div>
          <p className={styles.hashtag}>{SITE.hashtag}</p>
        </div>
        <div className={styles.heroVisual}>
          <Img
            src={images.about.intro}
            alt="Runners coming together for the Real Estate Marathon"
            className={styles.heroImage}
            loading="eager"
          />
          <div className={styles.priceBadge}>
            <span>Registration</span>
            <strong>₹99</strong>
            <span>per participant or family</span>
          </div>
        </div>
      </section>

      <section className={styles.eventBar} aria-label="Event details">
        <div className={styles.eventDetail}>
          <Icon name="calendar" size={20} />
          <div><span>Race day</span><strong>{eventDate}</strong></div>
        </div>
        <div className={styles.eventDetail}>
          <Icon name="map-pin" size={20} />
          <div><span>Starting point</span><strong>{EVENT.venue}, {EVENT.city}</strong></div>
        </div>
        <div className={styles.eventDetail}>
          <Icon name="clock" size={20} />
          <div><span>Get ready</span><strong>{EVENT.timeLabel}</strong></div>
        </div>
      </section>

      <section className={styles.categories} aria-labelledby="categories-title">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionEyebrow}>Find your distance</span>
          <h2 id="categories-title">Every pace belongs here.</h2>
          <p>Bring your family, your team, or your whole community. There&apos;s a starting line for everyone.</p>
        </div>
        <div className={styles.categoryGrid}>
          {CATEGORIES.map((category) => {
            const details = raceCategoryDetails[category.id];
            return (
              <article className={styles.categoryCard} key={category.id}>
                <span className={styles.categoryLabel}>{details.name}</span>
                <strong className={styles.distance}>{category.short}</strong>
                <p>{details.audience}</p>
                <span className={styles.startTime}>Starts {category.start}</span>
              </article>
            );
          })}
        </div>
        <div className={styles.categoryFooter}>
          <p><strong>One simple price.</strong> ₹99 per participant or family, for any category.</p>
          <Button href="/register" size="sm">Choose your run <Icon name="arrow-right" size={15} /></Button>
        </div>
      </section>

      <section className={styles.movement} id="the-movement" aria-labelledby="movement-title">
        <div className={styles.movementVisual}>
          <Img
            src={images.home.hero}
            alt="Families and runners at the Real Estate Marathon in Hyderabad"
            className={styles.movementImage}
          />
        </div>
        <div className={styles.movementCopy}>
          <span className={styles.sectionEyebrow}>More than a run</span>
          <h2 id="movement-title">A city moving forward, together.</h2>
          <p>
            Hyderabad&apos;s real estate community is stepping out of the boardroom and onto the
            road. Run alongside industry peers, neighbours, friends and family in a celebration
            of health, connection and shared progress.
          </p>
          <div className={styles.movementValues}>
            <span><Icon name="activity" size={17} /> Move for wellness</span>
            <span><Icon name="users" size={17} /> Connect as a community</span>
            <span><Icon name="trending-up" size={17} /> Build a stronger future</span>
          </div>
          <Button href="/about" variant="outline" className={styles.aboutAction}>
            About the marathon <Icon name="arrow-right" size={16} />
          </Button>
        </div>
      </section>

      <section className={styles.finalCta} aria-labelledby="cta-title">
        <div>
          <span className={styles.sectionEyebrow}>Your city. Your community. Your start line.</span>
          <h2 id="cta-title">Let&apos;s make every step count.</h2>
        </div>
        <Button href="/register" className={styles.ctaAction}>
          Join the marathon <Icon name="arrow-right" size={17} />
        </Button>
      </section>
    </div>
  );
}
