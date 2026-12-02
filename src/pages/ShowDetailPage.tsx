import React from 'react';
import { ArrowLeft, Calendar, Clock, MapPin, ShieldCheck, Sparkles, Ticket } from 'lucide-react';
import { Show } from '../types/database';
import { useDatabase } from '../context/DatabaseContext';
import { SEOHead } from '../components/common/SEOHead';

interface ShowDetailPageProps {
  show: Show;
  onBack: () => void;
  navigate: (route: string) => void;
}

export const ShowDetailPage: React.FC<ShowDetailPageProps> = ({ show, onBack, navigate }) => {
  const { cities, venues, recordTicketClick, openOrderRequest } = useDatabase();

  const city = cities.find((c) => c.id === show.cityId);
  const venue = venues.find((v) => v.id === show.venueId);

  const formattedDate = new Date(show.date + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const isPast = show.status === 'past';

  return (
    <div className="space-y-10 pb-16 max-w-4xl mx-auto">
      <SEOHead
        title={`DANA Live in ${city?.name || 'Switzerland'} — ${formattedDate}`}
        description={`Official concert details for DANA at ${venue?.name || 'venue TBA'} in ${city?.name || 'Switzerland'} on ${formattedDate}.`}
        canonicalPath={`/tour/${city?.slug || 'date'}/${show.id}`}
      />

      <div className="flex items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Tour</span>
        </button>

        {city && (
          <button
            onClick={() => navigate(`/tour/${city.slug}`)}
            className="text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            Open {city.name} City Hub &rarr;
          </button>
        )}
      </div>

      <section className="p-6 sm:p-10 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
            {isPast ? 'Live Archive Entry' : 'Confirmed Live Appearance'}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[var(--text-primary)]">
            DANA · {city ? `${city.name}, ${city.country}` : 'Live Show'}
          </h1>
          <p className="text-base font-medium text-[var(--text-secondary)]">
            {venue?.name || 'Venue TBA'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[var(--border-subtle)] text-xs">
          <div className="space-y-1">
            <span className="text-[var(--text-muted)] flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Date</span>
            </span>
            <p className="font-semibold text-[var(--text-primary)]">{formattedDate}</p>
          </div>
          <div className="space-y-1">
            <span className="text-[var(--text-muted)] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Schedule</span>
            </span>
            <p className="font-semibold text-[var(--text-primary)] tabular-nums">
              {show.doorsTime ? `Doors ${show.doorsTime} · ` : ''}Show {show.showTime}
            </p>
          </div>
          <div className="space-y-1">
            <span className="text-[var(--text-muted)] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Address</span>
            </span>
            <p className="font-semibold text-[var(--text-primary)]">
              {venue?.address || 'See official ticket vendor'}
            </p>
          </div>
        </div>

        {show.opener && (
          <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
            <strong className="text-[var(--text-primary)]">Billing &amp; Support:</strong>{' '}
            {show.opener}
          </div>
        )}

        {show.recapCopy && (
          <div className="p-5 rounded-2xl bg-[var(--bg-elevated)]/70 border border-[var(--border-subtle)] space-y-2">
            <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent)]">
              Show Recap
            </p>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{show.recapCopy}</p>
          </div>
        )}

        {!isPast && show.status !== 'cancelled' && (
          <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                {show.priceLabel}
              </p>
              <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Verified Desk: officialdanamusic.online Direct Box Office</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                recordTicketClick(show.id, show.cityId);
                openOrderRequest({
                  orderType: 'ticket_order',
                  itemId: show.id,
                  itemTitle: `${venue?.name || 'Official Show'} — ${city?.name || 'Switzerland'} (${show.date})`,
                  priceLabel: show.priceLabel,
                  city: city?.name,
                });
              }}
              className="fx-tactile px-6 py-3 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Ticket className="w-4 h-4" />
              <span>Request Official Tickets</span>
            </button>
          </div>
        )}
      </section>

      {/* Optional Diary Club / Soundcheck Experiences */}
      {show.experiences && show.experiences.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--accent)]" />
            <span>Special Live Experiences</span>
          </h2>
          <div className="grid grid-cols-1 gap-4">
            {show.experiences.map((exp) => (
              <div
                key={exp.id}
                className="p-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                    {exp.title}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] max-w-xl">{exp.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openOrderRequest({
                      orderType: 'vip_experience',
                      itemId: exp.id,
                      itemTitle: `${exp.title} (${venue?.name || 'Official Show'})`,
                      priceLabel: exp.priceLabel,
                      city: city?.name,
                    })
                  }
                  className="fx-tactile px-4 py-2.5 rounded-xl border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] text-xs font-semibold whitespace-nowrap text-center"
                >
                  {exp.priceLabel} · Reserve
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
