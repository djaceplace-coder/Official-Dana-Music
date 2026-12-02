import React, { useState } from 'react';
import { Disc3, ExternalLink, PenTool, Search } from 'lucide-react';
import { useDatabase } from '../context/DatabaseContext';
import { SEOHead } from '../components/common/SEOHead';
import { ReleaseCard } from '../components/music/ReleaseCard';
import { Release } from '../types/database';

interface MusicPageProps {
  navigate: (route: string) => void;
  onSelectRelease: (release: Release) => void;
}

export const MusicPage: React.FC<MusicPageProps> = ({ navigate, onSelectRelease }) => {
  const { releases, tracks } = useDatabase();
  const [filterType, setFilterType] = useState<'all' | 'album' | 'ep' | 'single'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = releases.filter((r) => {
    const matchesType = filterType === 'all' || r.type === filterType;
    const matchesSearch =
      !searchQuery ||
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  const earlyCatalogNotes = [
    { year: '2016', title: 'New Zealand', type: 'Early Standalone Single' },
    { year: '2018', title: 'Speak Up', type: 'Pre-EP Single' },
    { year: '2020', title: 'Pretty Face', type: 'Pre-Album Single' },
    { year: '2020', title: 'Ich gibe nöd uf — Luna Mwezi', type: 'Co-Writer · Platzspitzbaby Film Theme' },
    { year: '2021', title: 'From Afar (feat. DANA)', type: 'Featured Vocal Collaboration' },
  ];

  return (
    <div className="space-y-12 pb-16">
      <SEOHead
        title="Discography — Albums, EPs & Singles by DANA"
        description="Complete DANA discography: Teary-Eyed (2024), Future Daughters (2022), Best I Can Do EP, True EP, Dana EP, and 2025–2026 singles including Somewhere and Darling You're The Worst."
        canonicalPath="/music"
      />

      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[var(--border-subtle)] pb-8">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
            Complete Discography · 2016–2026
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[var(--text-primary)]">
            Recorded Works
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Every studio album, EP, and standalone single across Sophie Records and Mouthwatering
            Records—spanning {releases.length} releases and {tracks.length} cataloged tracks.
          </p>
        </div>

        <button
          onClick={() => navigate('/music/listen')}
          className="fx-tactile px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] text-xs font-semibold inline-flex items-center gap-1.5 self-start md:self-auto"
        >
          <span>Official Listen Hub</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </section>

      {/* Filter & Search Bar */}
      <section className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-wrap">
          {(['all', 'album', 'ep', 'single'] as const).map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold capitalize transition-colors ${
                filterType === type
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {type === 'all' ? `All (${releases.length})` : type === 'ep' ? 'EPs' : `${type}s`}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter releases..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>
      </section>

      {/* Releases Grid */}
      {filtered.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2">
          <Disc3 className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
          <p className="text-sm font-semibold text-[var(--text-primary)]">No matching releases</p>
          <p className="text-xs text-[var(--text-muted)]">Try clearing your filter or search query.</p>
        </div>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((release, idx) => (
            <ReleaseCard
              key={release.id}
              release={release}
              onSelect={onSelectRelease}
              index={idx}
            />
          ))}
        </section>
      )}

      {/* Early Singles & Notable Collaborations Ledger */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
          <PenTool className="w-4 h-4" />
          <span>Archive Singles &amp; Collaborations</span>
        </div>
        <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
          Early Singles, Features &amp; Film Credits
        </h2>

        <div className="divide-y divide-[var(--border-subtle)]">
          {earlyCatalogNotes.map((item) => (
            <div
              key={`${item.year}-${item.title}`}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-4">
                <span className="font-mono font-semibold text-[var(--accent)] tabular-nums w-12">
                  {item.year}
                </span>
                <span className="font-semibold text-[var(--text-primary)] text-sm">
                  {item.title}
                </span>
              </div>
              <span className="text-[var(--text-muted)]">{item.type}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
