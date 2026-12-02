import React from 'react';
import { ArrowLeft, Shield } from 'lucide-react';
import { SEOHead } from '../components/common/SEOHead';

interface LegalPageProps {
  pageType: 'privacy' | 'terms' | 'cookies' | 'accessibility' | 'age-policy';
  onBack: () => void;
}

export const LegalPage: React.FC<LegalPageProps> = ({ pageType, onBack }) => {
  const contentMap = {
    privacy: {
      title: 'Privacy Policy',
      updated: 'November 2026',
      sections: [
        {
          heading: '1. Privacy-First Data Handling (Switzerland & EU FADP/GDPR Aligned)',
          body: 'officialdanamusic.online collects only the minimum information required to operate the DANA Diary Club, city tour alerts, and management inquiry desk. We never sell or rent personal data to third-party brokers.',
        },
        {
          heading: '2. Information Stored',
          body: 'When you join the Diary Club with your email and password or submit a contact inquiry, we store your display name, email address, preferred tour city hub, and notification preferences in Firebase Firestore protected by Zero-Trust security rules.',
        },
        {
          heading: '3. Deletion & Control',
          body: 'Members can update preferences anytime in their Diary Hub or request complete deletion of their profile via our Contact desk.',
        },
      ],
    },
    terms: {
      title: 'Terms of Use',
      updated: 'November 2026',
      sections: [
        {
          heading: '1. Official Platform Scope',
          body: 'officialdanamusic.online is the official fan platform, discography archive, and tour information hub for Swiss singer-songwriter DANA (Dana Burkhard).',
        },
        {
          heading: '2. External Ticketing & Merch Stores',
          body: 'Concert tickets and Mouthwatering Records physical vinyl orders are fulfilled through verified venue box offices and label storefronts. Purchase terms are governed by the respective official vendor.',
        },
        {
          heading: '3. Intellectual Property',
          body: 'All musical recordings, lyrics, editorial photography, and visual artwork are copyright DANA / Mouthwatering Records unless noted otherwise.',
        },
      ],
    },
    cookies: {
      title: 'Cookie & Storage Policy',
      updated: 'November 2026',
      sections: [
        {
          heading: '1. Strictly Essential Local Storage',
          body: 'We store lightweight local preferences for your Light/Dark visual theme, color mood, 18+ explicit confirmation, selected city hub, and Firebase authentication session.',
        },
        {
          heading: '2. Optional Anonymous Tour Interest',
          body: 'If you allow optional analytics, we count anonymous clicks on ticket and vinyl buttons to help plan future Swiss and European tour routing without identifying individual visitors.',
        },
      ],
    },
    accessibility: {
      title: 'Accessibility Statement',
      updated: 'November 2026',
      sections: [
        {
          heading: '1. WCAG AA Commitment',
          body: 'officialdanamusic.online is designed for high readability across both 35mm Darkroom and Gallery Daylight modes, full keyboard navigation, and automatic support for reduced-motion preferences.',
        },
        {
          heading: '2. Feedback',
          body: 'If you encounter any barrier while browsing tour dates or using Diary Club features, please reach out through our Contact page.',
        },
      ],
    },
    'age-policy': {
      title: 'Explicit Content & Age Policy',
      updated: 'November 2026',
      sections: [
        {
          heading: '1. Lyrical Content Advisory',
          body: 'Selected releases by DANA (including tracks from Teary-Eyed and singles such as "Grown Ass Woman" and "Darling You\'re The Worst") contain explicit language. Listeners are asked to confirm they are 18+ before launching explicit links.',
        },
        {
          heading: '2. Zero Birth-Date Collection',
          body: 'We never ask for or store your date of birth—only a simple boolean confirmation remembered on your browser or member profile.',
        },
      ],
    },
  };

  const docData = contentMap[pageType];

  return (
    <div className="space-y-8 pb-16 max-w-3xl mx-auto">
      <SEOHead title={`${docData.title} — DANA Official`} canonicalPath={`/${pageType}`} />

      <div>
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>
      </div>

      <section className="space-y-2 border-b border-[var(--border-subtle)] pb-6">
        <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)] flex items-center gap-2">
          <Shield className="w-4 h-4" />
          <span>officialdanamusic.online · Updated {docData.updated}</span>
        </p>
        <h1 className="font-display text-4xl font-semibold text-[var(--text-primary)]">
          {docData.title}
        </h1>
      </section>

      <div className="space-y-6">
        {docData.sections.map((sec) => (
          <div
            key={sec.heading}
            className="p-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2"
          >
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              {sec.heading}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{sec.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
