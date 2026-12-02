import React from 'react';
import { ArrowLeft, Bell, Check, MapPin } from 'lucide-react';
import { City, Show } from '../types/database';
import { useDatabase } from '../context/DatabaseContext';
import { useAuth } from '../context/AuthContext';
import { SEOHead } from '../components/common/SEOHead';
import { TourDateRow } from '../components/tour/TourDateRow';
import { resolveArtistImage } from '../data/artist-media';

interface CityPageProps {
  city: City;
  navigate: (route: string) => void;
  onSelectShow: (show: Show) => void;
}

export const CityPage: React.FC<CityPageProps> = ({ city, navigate, onSelectShow }) => {
  const { shows, venues } = useDatabase();
  const { selectedCityId, setSelectedCityId, currentUser, updateMemberProfile } = useAuth();

  const cityShows = shows.filter((s) => s.cityId === city.id);
  const upcomingShows = cityShows.filter((s) => s.status !== 'past');
  const pastShows = cityShows.filter((s) => s.status === 'past');
  const cityVenues = venues.filter((v) => v.cityId === city.id);
  const isFollowing = selectedCityId === city.id;

  const handleFollowCity = async () => {
    setSelectedCityId(city.id);
    if (currentUser) {
      await updateMemberProfile({ cityId: city.id }).catch(() => {});
    }
  };

  return (
    <div className="space-y-12 pb-16">
      <SEOHead
        title={`${city.name}, ${city.country} — DANA City Hub`}
        description={`Official DANA tour dates, local venues, and Diary Club alerts for ${city.name}, ${city.country}.`}
        canonicalPath={`/tour/${city.slug}`}
        ogImage={resolveArtistImage(city.heroImageUrl, 2)}
      />

      <div>
        <button
          onClick={() => navigate('/tour')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tour Dates</span>
        </button>
      </div>

      {/* City Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
        <div className="absolute inset-0">
          <img
            src={resolveArtistImage(city.heroImageUrl, 2)}
            alt={`${city.name} live atmosphere`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--bg-primary)] via-[var(--bg-primary)]/85 to-transparent" />
        </div>

        <div className="relative z-10 p-8 sm:p-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              <span>
                {city.state} · {city.country} · {city.timeZone}
              </span>
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)]">
              {city.name}
            </h1>
            {city.cityNote && (
              <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                {city.cityNote}
              </p>
            )}
          </div>

          <button
            onClick={handleFollowCity}
            className={`fx-tactile px-5 py-3 rounded-xl text-xs font-semibold inline-flex items-center gap-2 shrink-0 ${
              isFollowing
                ? 'bg-[var(--bg-elevated)] border border-[var(--accent)] text-[var(--accent)]'
                : 'bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]'
            }`}
          >
            {isFollowing ? <Check className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
            <span>{isFollowing ? 'Following City Hub' : `Follow ${city.name} Alerts`}</span>
          </button>
        </div>
      </section>

      {/* Upcoming City Shows */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
          Upcoming Dates in {city.name}
        </h2>
        {upcomingShows.length > 0 ? (
          <div className="space-y-3">
            {upcomingShows.map((show) => (
              <TourDateRow key={show.id} show={show} onViewShow={onSelectShow} />
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              No newly announced dates in {city.name} right now.
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Follow this city hub above so Diary Club notifies you first when DANA returns to{' '}
              {city.name}.
            </p>
          </div>
        )}
      </section>

      {/* Local Venues */}
      {cityVenues.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
            Featured Stages in {city.name}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {cityVenues.map((venue) => (
              <div
                key={venue.id}
                className="p-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-1.5"
              >
                <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {venue.name}
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">{venue.address}</p>
                {venue.capacityRange && (
                  <p className="text-[11px] font-mono text-[var(--text-muted)]">
                    Room profile: {venue.capacityRange}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Past Shows in this City */}
      {pastShows.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
            Archive Memories in {city.name}
          </h2>
          <div className="space-y-3">
            {pastShows.map((show) => (
              <TourDateRow key={show.id} show={show} onViewShow={onSelectShow} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
