import React from 'react';
import { Disc3, Volume2 } from 'lucide-react';
import { Release } from '../../types/database';
import { resolveArtistImage } from '../../data/artist-media';

interface ReleaseCardProps {
  release: Release;
  onSelect: (release: Release) => void;
  index?: number;
}

export const ReleaseCard: React.FC<ReleaseCardProps> = ({
  release,
  onSelect,
  index = 0,
}) => {
  const releaseYear = release.releaseDate ? release.releaseDate.split('-')[0] : '2026';
  const resolvedCover = resolveArtistImage(release.coverUrl, index);

  return (
    <article
      onClick={() => onSelect(release)}
      className="group fx-spotlight-card fx-sheen relative cursor-pointer rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 flex flex-col justify-between"
    >
      <div>
        {/* Cover Sleeve + Vinyl Record Pull-Out */}
        <div className="relative pr-4">
          <div
            aria-hidden="true"
            className="fx-vinyl-disc fx-vinyl-grooves absolute top-2 bottom-2 right-2 aspect-square rounded-full border border-white/10 shadow-xl flex items-center justify-center pointer-events-none"
          >
            <div className="w-1/3 h-1/3 rounded-full bg-[var(--accent)] border-2 border-black/80 flex items-center justify-center">
              <div className="w-2 h-2 rounded-full bg-black" />
            </div>
          </div>

          <div className="relative z-10 aspect-square w-full overflow-hidden rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shadow-md">
            {resolvedCover ? (
              <img
                src={resolvedCover}
                alt={`${release.title} cover art`}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="fx-photo-grade h-full w-full object-cover object-center"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-[var(--text-muted)]">
                <Disc3 className="w-10 h-10 mb-2 stroke-1 text-[var(--accent)]" />
                <span className="text-xs font-medium">{release.title}</span>
              </div>
            )}
          </div>
        </div>

        {/* Clean Unboxed Metadata & Title */}
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] font-mono">
            <span className="capitalize text-[var(--accent)] font-semibold">{release.type}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{releaseYear}</span>
            {release.explicit && (
              <>
                <span aria-hidden="true">·</span>
                <span>Explicit</span>
              </>
            )}
          </div>

          <h3 className="font-display text-lg font-semibold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors truncate">
            {release.title}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
            {release.description || 'Official DANA studio release.'}
          </p>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
        <span className="text-xs text-[var(--text-muted)]">
          {release.status === 'announced' ? 'Pre-Save Ready' : 'Official Streams'}
        </span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onSelect(release);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)] whitespace-nowrap shrink-0"
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span>Listen</span>
        </button>
      </div>
    </article>
  );
};
