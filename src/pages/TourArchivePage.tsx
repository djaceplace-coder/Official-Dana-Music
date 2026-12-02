import React from 'react';
import { ArrowLeft, Award, Music } from 'lucide-react';
import { useDatabase } from '../context/DatabaseContext';
import { SEOHead } from '../components/common/SEOHead';
import { TourDateRow } from '../components/tour/TourDateRow';
import { Show } from '../types/database';

interface TourArchivePageProps {
  onBack: () => void;
  onSelectShow: (show: Show) => void;
}

export const TourArchivePage: React.FC<TourArchivePageProps> = ({ onBack, onSelectShow }) => {
  const { shows } = useDatabase();
  const pastShows = shows
    .filter((s) => s.status === 'past')
    .sort((a, b) => b.date.localeCompare(a.date));

  const historicEras = [
    {
      period: '2014 – 2019',
      title: 'Early Swiss Club & Festival Circuit',
      notes:
        'Over 200 concerts across Switzerland and Germany before her debut album—including Kofmehl, Blue Balls Festival Lucerne, and backing-vocal tours with Swiss reggae-pop star Dodo.',
    },
    {
      period: '2022 – 2023',
      title: 'Future Daughters Plattentaufe, 5 Germany Club Tours & Jessie J',
      notes:
        'Sold-out album release nights at Exil (Zurich) and Le Singe (Biel/Bienne), five German club runs in 2022 alone, opening act for British pop powerhouse Jessie J (2023), plus Gurtenfestival, Paléo Festival, Seaside Festival (Spiez), Openair Etziken, and Montreux Jazz Festival (2023).',
    },
    {
      period: '2024 – 2025',
      title: 'Teary-Eyed Headline Club Tour & Montreux Jazz Return',
      notes:
        'First full headline Swiss club tour (October 2024) celebrating sophomore album Teary-Eyed, capped by a triumphant return to the Montreux Jazz Festival in July 2025.',
    },
  ];

  return (
    <div className="space-y-12 pb-16">
      <SEOHead
        title="Live Archive — 200+ Concerts by DANA"
        description="Archive of DANA's Swiss and German touring history: Montreux Jazz Festival, Paléo, Gurtenfestival, Teary-Eyed Tour, Future Daughters Plattentaufe, and Jessie J support."
        canonicalPath="/tour/archive"
      />

      <div>
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Upcoming Dates</span>
        </button>
      </div>

      <section className="space-y-3 max-w-3xl">
        <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
          2014 – 2026 Performance Ledger
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)]">
          200+ Shows Across Switzerland &amp; Germany
        </h1>
        <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
          Before ever releasing a full-length studio album, DANA forged her live command across
          hundreds of intimate Swiss clubs, German headline rooms, and marquee European summer
          festivals.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {historicEras.map((era) => (
          <div
            key={era.period}
            className="p-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2.5"
          >
            <p className="text-xs font-mono font-bold text-[var(--accent)]">{era.period}</p>
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              {era.title}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {era.notes}
            </p>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[var(--accent)]" />
          <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
            Highlighted Archive Performances
          </h2>
        </div>

        {pastShows.length > 0 ? (
          <div className="space-y-3">
            {pastShows.map((show) => (
              <TourDateRow key={show.id} show={show} onViewShow={onSelectShow} />
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-center text-xs text-[var(--text-muted)]">
            <Music className="w-6 h-6 mx-auto mb-2 text-[var(--accent)]" />
            <span>Archive performances are updated after each tour leg.</span>
          </div>
        )}
      </section>
    </div>
  );
};
