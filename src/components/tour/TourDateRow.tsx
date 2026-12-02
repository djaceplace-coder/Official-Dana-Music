import React from 'react';
import { Clock, ExternalLink } from 'lucide-react';
import { Show } from '../../types/database';
import { useDatabase } from '../../context/DatabaseContext';

interface TourDateRowProps {
  show: Show;
  onViewShow?: (show: Show) => void;
}

export const TourDateRow: React.FC<TourDateRowProps> = ({ show, onViewShow }) => {
  const { cities, venues, recordTicketClick } = useDatabase();

  const city = cities.find((c) => c.id === show.cityId);
  const venue = venues.find((v) => v.id === show.venueId);

  const dateObj = new Date(show.date + 'T12:00:00');
  const monthStr = dateObj.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  const dayStr = dateObj.toLocaleDateString('en-US', { day: '2-digit' });
  const yearStr = dateObj.toLocaleDateString('en-US', { year: 'numeric' });

  const formattedPriceDisplay = show.priceLabel || 'Price at box office';

  const ageLabels: Record<string, string> = {
    all_ages: 'All Ages',
    '18_plus': '18+ Only',
    '21_plus': '21+ Only',
  };

  const statusMeta: Record<string, { label: string; textClass: string }> = {
    on_sale: { label: 'On Sale', textClass: 'text-emerald-500' },
    low_tickets: { label: 'Low Tickets', textClass: 'text-amber-500' },
    sold_out: { label: 'Sold Out', textClass: 'text-red-500' },
    cancelled: { label: 'Cancelled', textClass: 'text-[var(--text-muted)]' },
    postponed: { label: 'Postponed', textClass: 'text-amber-400' },
    past: { label: 'Archive', textClass: 'text-[var(--text-muted)]' },
  };

  const currentStatus = statusMeta[show.status] || {
    label: show.status,
    textClass: 'text-[var(--text-muted)]',
  };

  const handleTicketClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    recordTicketClick(show.id, show.cityId);
  };

  return (
    <div
      onClick={() => onViewShow && onViewShow(show)}
      className="group fx-spotlight-card relative flex flex-col md:flex-row md:items-center justify-between p-4 sm:p-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] gap-4 cursor-pointer"
    >
      {/* Left: Date Block & Location Info */}
      <div className="flex items-start sm:items-center gap-4">
        <div className="flex flex-col items-center justify-center w-16 h-16 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shrink-0 font-mono tabular-nums">
          <span className="text-[10px] font-bold text-[var(--accent)] tracking-wider">
            {monthStr}
          </span>
          <span className="text-2xl font-bold text-[var(--text-primary)] leading-none my-0.5">
            {dayStr}
          </span>
          <span className="text-[10px] text-[var(--text-muted)]">{yearStr}</span>
        </div>

        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h4 className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
              {city ? `${city.name}, ${city.country}` : 'City TBA'}
            </h4>
            <span className={`text-xs font-mono font-semibold ${currentStatus.textClass}`}>
              {currentStatus.label}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] flex-wrap">
            <span className="font-semibold text-[var(--text-primary)]">
              {venue ? venue.name : 'Venue TBA'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              <span>{show.showTime}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{ageLabels[show.agePolicy] || 'All Ages'}</span>
          </div>

          <div className="text-xs text-[var(--text-muted)] flex items-center gap-2 flex-wrap">
            <span className="tabular-nums font-medium text-[var(--text-secondary)]">
              {formattedPriceDisplay}
            </span>
            {show.priceSource && (
              <>
                <span aria-hidden="true">·</span>
                <span>{show.priceSource}</span>
              </>
            )}
            {show.status !== 'past' && show.status !== 'cancelled' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[var(--accent)]">Diary Club Early Alerts</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-3 self-end md:self-center shrink-0">
        {show.status === 'cancelled' ? (
          <span className="px-4 py-2 text-xs font-semibold text-[var(--text-muted)] bg-[var(--bg-elevated)] rounded-lg border border-[var(--border-subtle)] whitespace-nowrap">
            Cancelled
          </span>
        ) : show.status === 'past' ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onViewShow && onViewShow(show);
            }}
            className="fx-tactile px-4 py-2 text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-strong)] rounded-lg hover:border-[var(--accent)] whitespace-nowrap"
          >
            View Recap
          </button>
        ) : show.officialTicketUrl ? (
          <a
            href={show.officialTicketUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleTicketClick}
            className="fx-tactile px-5 py-2.5 text-xs font-semibold rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>Get Tickets</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        ) : (
          <span className="px-4 py-2 text-xs font-medium text-[var(--text-muted)] bg-[var(--bg-elevated)] rounded-lg border border-[var(--border-subtle)] whitespace-nowrap">
            Coming Soon
          </span>
        )}
      </div>
    </div>
  );
};
