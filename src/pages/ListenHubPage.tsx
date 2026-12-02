import React from 'react';
import { ArrowRight, ExternalLink, Headphones, Music2, Video } from 'lucide-react';
import { useDatabase } from '../context/DatabaseContext';
import { SEOHead } from '../components/common/SEOHead';
import { Release } from '../types/database';
import { resolveArtistImage } from '../data/artist-media';

interface ListenHubPageProps {
  navigate: (route: string) => void;
  onSelectRelease: (release: Release) => void;
}

export const ListenHubPage: React.FC<ListenHubPageProps> = ({ navigate, onSelectRelease }) => {
  const { releases, siteSettings } = useDatabase();

  const platforms = [
    {
      name: 'Spotify',
      subtitle: 'Complete albums, EPs & 2025–2026 singles',
      url: siteSettings.socialLinks?.spotify || 'https://open.spotify.com/search/DANA%20Teary-Eyed',
      icon: Headphones,
    },
    {
      name: 'Apple Music',
      subtitle: 'Lossless audio for Teary-Eyed & Future Daughters',
      url: siteSettings.socialLinks?.appleMusic || 'https://music.apple.com/search?term=DANA%20Teary-Eyed',
      icon: Music2,
    },
    {
      name: 'YouTube Official',
      subtitle: 'Live Swiss sessions, official videos & acoustic sets',
      url: siteSettings.socialLinks?.youtube || 'https://www.youtube.com/results?search_query=DANA+music+switzerland',
      icon: Video,
    },
    {
      name: 'TikTok (@danamusic.ch)',
      subtitle: 'Unfiltered bedroom demos & viral chorus previews',
      url: siteSettings.socialLinks?.tiktok || 'https://www.tiktok.com/@danamusic.ch',
      icon: ExternalLink,
    },
  ];

  return (
    <div className="space-y-12 pb-16 max-w-5xl mx-auto">
      <SEOHead
        title="Listen Hub — Stream DANA Everywhere"
        description="Official streaming links for Swiss pop & soul artist DANA on Spotify, Apple Music, YouTube, and TikTok @danamusic.ch."
        canonicalPath="/music/listen"
      />

      <section className="text-center space-y-3 max-w-2xl mx-auto">
        <p className="text-xs font-mono uppercase tracking-[0.22em] text-[var(--accent)]">
          Official Streaming Destinations
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)]">
          Listen to DANA
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Direct verified links to DANA&rsquo;s entire Mouthwatering Records and Sophie Records
          discography—plus raw bedroom demos on TikTok.
        </p>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {platforms.map((plat) => {
          const Icon = plat.icon;
          return (
            <a
              key={plat.name}
              href={plat.url}
              target="_blank"
              rel="noopener noreferrer"
              className="fx-spotlight-card p-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                    {plat.name}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">{plat.subtitle}</p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-[var(--accent)] shrink-0" />
            </a>
          );
        })}
      </section>

      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
            Jump Directly to a Release
          </h2>
          <button
            onClick={() => navigate('/music')}
            className="text-xs font-semibold text-[var(--accent)] inline-flex items-center gap-1"
          >
            <span>Full Catalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {releases.slice(0, 6).map((rel, idx) => (
            <button
              key={rel.id}
              onClick={() => onSelectRelease(rel)}
              className="fx-spotlight-card text-left p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center gap-3.5"
            >
              <img
                src={resolveArtistImage(rel.coverUrl, idx)}
                alt={rel.title}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-lg object-cover shrink-0 border border-[var(--border-subtle)]"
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
    </div>
  );
};
