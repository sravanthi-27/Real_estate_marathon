'use client';

import { useState } from 'react';
import Link from 'next/link';
import styles from './FestivalEventRoles.module.css';

const ROLE_TABS = [
  { id: 'participants', label: 'Participants', icon: '🏃', detail: 'Categories, kits & perks' },
  { id: 'visitors', label: 'Visitors', icon: '🎟️', detail: 'Spectators, families & buyers' },
  { id: 'vendors', label: 'Vendors', icon: '🏪', detail: 'Stalls & booth opportunities' },
  { id: 'sponsors', label: 'Sponsors', icon: '👑', detail: 'Partnership opportunities' },
];

const ROLE_LINKS = {
  participants: '/register',
  visitors: '/register',
  vendors: '/contact#contact-form',
  sponsors: '/sponsors#sponsor-enquiry',
};

export default function FestivalEventRoles({ event, initialRole = 'participants' }) {
  const [activeRole, setActiveRole] = useState(initialRole);
  const role = event.roles[activeRole];

  return (
    <section className={styles.section} id="role-explorer" aria-labelledby="role-explorer-title">
      <div className="container">
        <header className={styles.intro}>
          <span>Tailored stakeholder portal</span>
          <h2 id="role-explorer-title">What&apos;s in it for you at {event.title}?</h2>
          <p>Choose a profile to explore relevant benefits, opportunities and next steps.</p>
        </header>

        <div className={styles.tabs} role="tablist" aria-label="Event opportunities">
          {ROLE_TABS.map((tab, index) => (
            <button
              key={tab.id}
              id={`role-tab-${tab.id}`}
              className={`${styles.tab} ${activeRole === tab.id ? styles.activeTab : ''}`}
              type="button"
              role="tab"
              aria-selected={activeRole === tab.id}
              aria-controls="role-content"
              onClick={() => setActiveRole(tab.id)}
            >
              <span className={styles.tabTop}>
                <span aria-hidden="true">{tab.icon}</span>
                <span className={styles.tabNumber}>{String(index + 1).padStart(2, '0')}</span>
              </span>
              <strong>{tab.label}</strong>
              <small>{tab.detail}</small>
            </button>
          ))}
        </div>

        <div
          className={styles.panel}
          id="role-content"
          role="tabpanel"
          aria-labelledby={`role-tab-${activeRole}`}
          tabIndex={0}
        >
          <div className={styles.panelHeading}>
            <div>
              <span className={styles.panelEyebrow}>{activeRole} opportunity brief • {event.title}</span>
              <h3>{role.headline}</h3>
              <p>{role.subtext}</p>
            </div>
            <Link className={styles.cta} href={ROLE_LINKS[activeRole]}>
              {role.ctaLabel} <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className={styles.cards}>
            {role.cards.map((card, index) => (
              <article className={styles.card} key={card.title}>
                <span className={styles.cardNumber}>{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <h4>{card.title}</h4>
                  <p>{card.detail}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
