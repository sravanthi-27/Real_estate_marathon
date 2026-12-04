import Img from '@/components/ui/Img';
import CtaStrip from '@/components/shared/CtaStrip';
import SponsorTiers from '@/components/sponsors/SponsorTiers';
import SponsorSidebar from '@/components/sponsors/SponsorSidebar';
import EnquiryForm from '@/components/shared/EnquiryForm';
import SectionTitle from '@/components/ui/SectionTitle';
import { SPONSORSHIP_TIERS } from '@/data/festival';
import { sponsorFormFields } from '@/data/sponsors';
import { images } from '@/config/images';
import styles from './SponsorsPage.module.css';

export const metadata = { title: 'Sponsors' };

export default function SponsorsPage() {
  return (
    <>
      <Img src={images.sponsors.hero} alt="Our sponsors and partners in progress" className={styles.hero} loading="eager" />
      <section className={styles.sponsorSection}>
        <div className={`container ${styles.layout}`}>
          <SponsorTiers />
          <SponsorSidebar />
        </div>
      </section>
      <section className={styles.packages}>
        <div className="container">
          <SectionTitle sub="Brand partnerships from the festival-wide title tier to supporting partner">Sponsorship Architecture</SectionTitle>
          <div className={styles.featuredPackages}>
            {SPONSORSHIP_TIERS.slice(0, 2).map((tier) => (
              <article className={`${styles.packageCard} ${styles.featuredPackage}`} key={tier.id}>
                <span className={styles.packageBadge}>{tier.badge}</span>
                <div className={styles.packageHeading}>
                  <h2>{tier.name}</h2>
                  <strong>{tier.amount}</strong>
                </div>
                <p className={styles.costAllocation}>{tier.costAllocation}</p>
                <ul>
                  {tier.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                </ul>
                <a href="#sponsor-enquiry">Enquire about this package <span aria-hidden="true">→</span></a>
              </article>
            ))}
          </div>
          <div className={styles.standardPackages}>
            {SPONSORSHIP_TIERS.slice(2).map((tier) => (
              <article className={styles.packageCard} key={tier.id}>
                <span className={styles.packageBadge}>{tier.badge}</span>
                <h2>{tier.name}</h2>
                <strong className={styles.packageAmount}>{tier.amount}</strong>
                <p className={styles.costAllocation}>{tier.costAllocation}</p>
                <ul>
                  {tier.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                </ul>
                <a href="#sponsor-enquiry">Enquire about this package <span aria-hidden="true">→</span></a>
              </article>
            ))}
          </div>
          <div className={styles.enquiry} id="sponsor-enquiry">
            <EnquiryForm
              id="sponsor-enquiry-form"
              type="sponsor"
              title="Request a sponsorship proposal"
              intro="Tell us about your brand and the partnership tier you are interested in. Our team will follow up with the proposal."
              fields={sponsorFormFields}
              submitLabel="Send sponsorship enquiry"
              successMessage="Thank you! Your sponsorship enquiry has been received."
            />
          </div>
        </div>
      </section>
      <CtaStrip variant="sponsor" />
    </>
  );
}
