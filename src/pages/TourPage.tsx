import React, { useState } from 'react';
import { Archive, Calendar, MapPin, Sparkles } from 'lucide-react';
import { useDatabase } from '../context/DatabaseContext';
import { SEOHead } from '../components/common/SEOHead';
import { TourDateRow } from '../components/tour/TourDateRow';
import { Show } from '../types/database';
import { ARTIST_MEDIA } from '../data/artist-media';

interface TourPageProps {
  navigate: (route: string) => void;
  onSelectShow: (show: Show) => void;
}

export const TourPage: React.FC<TourPageProps> = ({ navigate, onSelectShow }) => {
  const { shows, cities } = useDatabase();
  const [countryFilter, setCountryFilter] = useState<'all' | 'Switzerland' | 'Germany'>('all');

  const upcomingShows = shows.filter((s) => s.status !== 'past');
  const filteredShows = upcomingShows.filter((s) => {
    if (countryFilter === 'all') return true;
    const city = cities.find((c) => c.id === s.cityId);
    return city?.country === countryFilter;
  });

  const festivalHighlights = [
    'Montreux Jazz Festival (2023 & 2025)',
    'Paléo Festival Nyon',
    'Gurtenfestival Bern',
    'Seaside Festival Spiez',
    'Openair Etziken',
    'Blue Balls Festival Lucerne',
    'Jessie J Support Act (2023)',
    '5 Club Tours Across Germany (2022)',
  ];

  return (
    <div className="space-y-14 pb-16">
      <SEOHead
        title="Tour & City Hubs — DANA Live in Switzerland & Germany"
        description="Official DANA live schedule including «Like A Girl» Album Release Show at Mühle Hunziken (30.04.2027), Adelboden Live (March 2027), and European club dates."
        canonicalPath="/tour"
        ogImage={ARTIST_MEDIA.liveStageSwiss}
      />

      {/* Live Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
        <div className="absolute inset-0">
          <img
            src={ARTIST_MEDIA.liveStageSwiss}
            alt="DANA performing live in an intimate Swiss club"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--bg-primary)] via-[var(--bg-primary)]/85 to-transparent" />
        </div>

        <div className="relative z-10 p-8 sm:p-12 max-w-2xl space-y-5">
          <p className="text-xs font-mono uppercase tracking-[0.22em] text-[var(--accent)]">
            200+ Concerts Across Europe
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)] leading-tight">
            Live Dates &amp; Album Release Show
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            Built on the road from Montreux Jazz Festival and five German club tours. Highlights
            ahead: <strong className="text-[var(--text-primary)]">Adelboden Live (March 2027)</strong>{' '}
            and the official{' '}
            <strong className="text-[var(--text-primary)]">
              &laquo;Like A Girl&raquo; Plattentaufe at Mühle Hunziken (30.04.2027)
            </strong>
            .
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              onClick={() => navigate('/tour/archive')}
              className="fx-tactile px-4 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-secondary)]/85 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] inline-flex items-center gap-1.5"
            >
              <Archive className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Explore Festival &amp; Tour Archive</span>
            </button>
            <button
              onClick={() => navigate('/signup')}
              className="fx-tactile px-4 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Get City Presale Alerts</span>
            </button>
          </div>
        </div>
      </section>

      {/* Upcoming Schedule */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
              Upcoming Shows ({filteredShows.length})
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Requests and ticket allocations are managed directly via officialdanamusic.online Management Desk.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {(['all', 'Switzerland', 'Germany'] as const).map((region) => (
              <button
                key={region}
                onClick={() => setCountryFilter(region)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  countryFilter === region
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                    : 'bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {region === 'all' ? 'All Regions' : region}
              </button>
            ))}
          </div>
        </div>

        {filteredShows.length === 0 ? (
          <div className="p-10 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-center space-y-2">
            <Calendar className="w-7 h-7 mx-auto text-[var(--accent)]" />
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              No dates currently listed for {countryFilter}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Join the Diary Club and select your city hub for first notice when new dates drop.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredShows.map((show) => (
              <TourDateRow key={show.id} show={show} onViewShow={onSelectShow} />
            ))}
          </div>
        )}
      </section>

      {/* City Hubs Directory */}
      <section className="space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
            Regional City Hubs
          </p>
          <h2 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
            Follow Your City Across Switzerland &amp; Germany
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cities
            .filter((c) => c.enabled)
            .map((city) => (
              <button
                key={city.id}
                onClick={() => navigate(`/tour/${city.slug}`)}
                className="fx-spotlight-card text-left p-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                      {city.name}
                    </h3>
                    <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  </div>
                  <p className="text-[11px] font-mono text-[var(--text-muted)]">
                    {city.state} · {city.country}
                  </p>
                  {city.cityNote && (
                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                      {city.cityNote}
                    </p>
                  )}
                </div>
                <span className="text-xs font-semibold text-[var(--accent)] pt-2">
                  Open City Hub &rarr;
                </span>
              </button>
            ))}
        </div>
      </section>

      {/* Live Pedigree Strip */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 sm:p-8 space-y-4">
        <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
          Selected Stages &amp; Festival Milestones
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-[var(--text-secondary)]">
          {festivalHighlights.map((item) => (
            <div
              key={item}
              className="p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] font-medium text-[var(--text-primary)]"
            >
              {item}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
