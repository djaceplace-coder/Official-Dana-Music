import React, { useState } from 'react';
import { Camera, ExternalLink, FileText, Video } from 'lucide-react';
import { SEOHead } from '../components/common/SEOHead';
import { OFFICIAL_PHOTO_GALLERY } from '../data/artist-media';

interface MediaHubPageProps {
  navigate: (route: string) => void;
}

export const MediaHubPage: React.FC<MediaHubPageProps> = ({ navigate }) => {
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const activePhoto = OFFICIAL_PHOTO_GALLERY.find((p) => p.id === selectedPhotoId);

  const videoHighlights = [
    {
      title: '@danamusic.ch — Bedroom Demo Diaries',
      platform: 'TikTok Official',
      description:
        'Unscripted late-night piano and guitar hooks that sparked viral momentum around Teary-Eyed, "Grown Ass Woman", and "Darling You\'re The Worst".',
      url: 'https://www.tiktok.com/@danamusic.ch',
    },
    {
      title: 'DANA — Official Live Sessions & Music Videos',
      platform: 'YouTube Official',
      description:
        'Full-band Swiss performances, stripped-back acoustic sessions, and official visuals from Future Daughters and Teary-Eyed.',
      url: 'https://www.youtube.com/results?search_query=DANA+music+switzerland',
    },
    {
      title: 'SRF 3 Best Talent & Swiss Radio Features',
      platform: 'Swiss Radio Archive',
      description:
        'Spotlight interviews and live radio performances celebrating DANA’s 2022 SRF 3 Best Talent award and 2023 Swiss Music Award nomination.',
      url: 'https://www.srf.ch/radio-srf-3',
    },
  ];

  return (
    <div className="space-y-14 pb-16">
      <SEOHead
        title="Media Hub — 35mm Photography, Videos & Press"
        description="Official 35mm photography, @danamusic.ch TikTok bedroom demos, live sessions, and press kit for Swiss singer-songwriter DANA."
        canonicalPath="/media"
      />

      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[var(--border-subtle)] pb-8">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
            Visual Archive &amp; Press Assets
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)]">
            Media Hub
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Warm 35mm editorial portraits, marbled vinyl studies, Swiss live concert frames, and
            official video channels cleared for fans and journalists.
          </p>
        </div>

        <button
          onClick={() => navigate('/media/press-kit')}
          className="fx-tactile px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] text-xs font-semibold inline-flex items-center gap-2 self-start md:self-auto"
        >
          <FileText className="w-4 h-4" />
          <span>Open Official Press Kit (EPK)</span>
        </button>
      </section>

      {/* Photo Gallery */}
      <section className="space-y-6">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
          <Camera className="w-4 h-4" />
          <span>Cleared 35mm Photo Gallery ({OFFICIAL_PHOTO_GALLERY.length})</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {OFFICIAL_PHOTO_GALLERY.map((photo) => (
            <figure
              key={photo.id}
              onClick={() => setSelectedPhotoId(photo.id)}
              className="group cursor-pointer rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex flex-col justify-between"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[var(--bg-elevated)]">
                <img
                  src={photo.url}
                  alt={photo.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="fx-photo-grade w-full h-full object-cover"
                />
              </div>
              <figcaption className="p-5 space-y-1.5">
                <p className="text-[11px] font-mono text-[var(--accent)]">
                  {photo.city} · {photo.year} · {photo.ratio}
                </p>
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {photo.title}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {photo.caption}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] pt-1">Credit: {photo.credit}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Lightbox Modal */}
      {activePhoto && (
        <div
          onClick={() => setSelectedPhotoId(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-3xl w-full rounded-2xl overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-secondary)] shadow-2xl"
          >
            <img
              src={activePhoto.url}
              alt={activePhoto.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[68vh] object-contain bg-black"
            />
            <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {activePhoto.title}
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  {activePhoto.credit} · {activePhoto.city} ({activePhoto.year})
                </p>
              </div>
              <button
                onClick={() => setSelectedPhotoId(null)}
                className="px-4 py-2 rounded-lg border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Video & Audio Channels */}
      <section className="space-y-5">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
          <Video className="w-4 h-4" />
          <span>Video, Bedroom Demos &amp; Radio</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {videoHighlights.map((vid) => (
            <a
              key={vid.title}
              href={vid.url}
              target="_blank"
              rel="noopener noreferrer"
              className="fx-spotlight-card p-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <p className="text-[11px] font-mono uppercase text-[var(--accent)]">
                  {vid.platform}
                </p>
                <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                  {vid.title}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {vid.description}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
                <span>Open Channel</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
};
