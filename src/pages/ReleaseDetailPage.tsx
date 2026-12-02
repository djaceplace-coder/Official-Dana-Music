import React from 'react';
import { ArrowLeft, Calendar, Disc3, ShieldAlert } from 'lucide-react';
import { Release } from '../types/database';
import { useDatabase } from '../context/DatabaseContext';
import { SEOHead } from '../components/common/SEOHead';
import { PlatformButtonGroup } from '../components/music/PlatformButtonGroup';
import { TrackRow } from '../components/music/TrackRow';
import { EmbedFacade } from '../components/music/EmbedFacade';
import { resolveArtistImage } from '../data/artist-media';

interface ReleaseDetailPageProps {
  release: Release;
  onBack: () => void;
  onSelectRelease: (release: Release) => void;
}

export const ReleaseDetailPage: React.FC<ReleaseDetailPageProps> = ({
  release,
  onBack,
  onSelectRelease,
}) => {
  const { tracks, releases } = useDatabase();

  const releaseTracks = tracks
    .filter((t) => t.releaseId === release.id)
    .sort((a, b) => a.trackNumber - b.trackNumber);

  const relatedReleases = releases.filter((r) => r.id !== release.id).slice(0, 3);
  const coverImage = resolveArtistImage(release.coverUrl, 1);

  return (
    <div className="space-y-12 pb-16">
      <SEOHead
        title={`${release.title} (${release.releaseDate?.slice(0, 4) || '2026'}) — DANA`}
        description={release.description || `Listen to ${release.title} by DANA on officialdanamusic.online.`}
        canonicalPath={`/music/${release.slug}`}
        ogImage={coverImage}
        schemaJson={{
          '@type': 'MusicAlbum',
          name: release.title,
          datePublished: release.releaseDate,
          byArtist: {
            '@type': 'MusicGroup',
            name: 'DANA',
          },
        }}
      />

      <div>
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Discography</span>
        </button>
      </div>

      {/* Release Hero */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <div className="md:col-span-5">
          <div className="aspect-square rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-secondary)] shadow-xl">
            <img
              src={coverImage}
              alt={`${release.title} official artwork`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="md:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[var(--text-muted)]">
            <span className="uppercase text-[var(--accent)] font-semibold">{release.type}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Calendar className="w-3.5 h-3.5" />
              <span>{release.releaseDate}</span>
            </span>
            {release.explicit && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-amber-500">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Explicit Lyrics (18+)</span>
                </span>
              </>
            )}
          </div>

          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[var(--text-primary)]">
            {release.title}
          </h1>

          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            {release.description || 'Official studio release by Swiss singer-songwriter DANA.'}
          </p>

          <div className="pt-2 space-y-2.5">
            <p className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">
              Stream or Save on Official Platforms
            </p>
            <PlatformButtonGroup platformLinks={release.platformLinks} />
          </div>

          {release.credits && release.credits.length > 0 && (
            <div className="pt-4 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-2 gap-3">
              {release.credits.map((credit, i) => (
                <div key={i} className="text-xs">
                  <p className="text-[var(--text-muted)]">{credit.role}</p>
                  <p className="font-semibold text-[var(--text-primary)]">{credit.name}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Optional Embedded Player Facade */}
      {release.embedProvider && release.embedProvider !== 'none' && release.embedUrl && (
        <EmbedFacade
          provider={release.embedProvider}
          embedUrl={release.embedUrl}
          title={release.title}
          explicit={release.explicit}
        />
      )}

      {/* Tracklist */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
            Tracklist ({releaseTracks.length})
          </h2>
          <span className="text-xs font-mono text-[var(--text-muted)]">DANA · Official Sequence</span>
        </div>

        {releaseTracks.length > 0 ? (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] divide-y divide-[var(--border-subtle)] overflow-hidden">
            {releaseTracks.map((track, idx) => (
              <TrackRow key={track.id} track={track} index={idx} />
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-center text-xs text-[var(--text-muted)]">
            <Disc3 className="w-6 h-6 mx-auto mb-2 text-[var(--accent)]" />
            <span>Single track streaming on official platforms above.</span>
          </div>
        )}
      </section>

      {/* More From DANA */}
      {relatedReleases.length > 0 && (
        <section className="space-y-4 pt-6 border-t border-[var(--border-subtle)]">
          <h3 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
            More From DANA
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {relatedReleases.map((rel, idx) => (
              <button
                key={rel.id}
                onClick={() => onSelectRelease(rel)}
                className="fx-spotlight-card text-left p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center gap-3.5"
              >
                <img
                  src={resolveArtistImage(rel.coverUrl, idx)}
                  alt={rel.title}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-lg object-cover border border-[var(--border-subtle)] shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[10px] font-mono uppercase text-[var(--accent)]">
                    {rel.type} · {rel.releaseDate?.slice(0, 4)}
                  </p>
                  <p className="font-display text-base font-semibold text-[var(--text-primary)] truncate">
                    {rel.title}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
