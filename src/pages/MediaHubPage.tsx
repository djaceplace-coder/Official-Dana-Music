import React, { useState } from 'react';
import { Camera, ExternalLink, FileText, Play, Video } from 'lucide-react';
import { SEOHead } from '../components/common/SEOHead';
import { ARTIST_MEDIA, OFFICIAL_PHOTO_GALLERY } from '../data/artist-media';

interface MediaHubPageProps {
  navigate: (route: string) => void;
}

const OFFICIAL_VIDEOS = [
  {
    id: '3s_lDp8OGZw',
    title: 'Best I Can Do',
    tag: 'Official Visualizer · Teary-Eyed',
    year: '2024',
  },
  {
    id: 'MotVzfY7CSM',
    title: "Mama Aren't You Angry",
    tag: 'Official Music Video · Teary-Eyed',
    year: '2024',
  },
  {
    id: 'fZIuaMco5nM',
    title: "Mama Aren't You Angry",
    tag: 'Official Live Video',
    year: '2024',
  },
  {
    id: 'MfV4IuLTKNc',
    title: 'Future Daughters',
    tag: 'Official Music Video',
    year: '2022',
  },
  {
    id: 'CO4EYSmqB_o',
    title: 'Coming Home',
    tag: 'Official Music Video',
    year: '2022',
  },
  {
    id: 'QYXwblm5iLM',
    title: 'Making Up A Dad',
    tag: 'Official Music Video',
    year: '2022',
  },
  {
    id: 'CHjaOih0Ajo',
    title: 'Pretty Face',
    tag: 'Official Stop Motion Video',
    year: '2020',
  },
  {
    id: 'UXdiBZcG4kg',
    title: 'Blue',
    tag: 'Official Music Video · True EP',
    year: '2019',
  },
];

export const MediaHubPage: React.FC<MediaHubPageProps> = ({ navigate }) => {
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const activePhoto = OFFICIAL_PHOTO_GALLERY.find((p) => p.id === selectedPhotoId);

  const videoHighlights = [
    {
      title: 'DANA Official YouTube Channel',
      platform: 'YouTube Official',
      description:
        'Full-band Swiss performances, stripped-back acoustic sessions, and all 8 official music videos from Future Daughters and Teary-Eyed.',
      url: 'https://www.youtube.com/watch?v=MotVzfY7CSM',
    },
    {
      title: 'SRF 3 Best Talent & Swiss Radio Features',
      platform: 'Swiss Radio Archive',
      description:
        'Spotlight interviews and live radio performances celebrating DANA’s 2022 SRF 3 Best Talent award and 2023 Swiss Music Award nomination.',
      url: 'https://www.srf.ch/radio-srf-3',
    },
    {
      title: 'Mouthwatering Records Visual Archive',
      platform: 'Bern Independent Label',
      description:
        'Official vinyl pressings, sleeve art directions, and Swiss album launch highlights from Future Daughters, Teary-Eyed, and Like A Girl.',
      url: 'https://www.mouthwateringrecords.com',
    },
  ];

  return (
    <div className="space-y-14 pb-16">
      <SEOHead
        title="Media Hub — Official Photography, Videos & Press"
        description="Official photography by Andrin Fretz, Mouthwatering Records visuals, all 8 official music videos, and Press Kit for Swiss singer-songwriter DANA on officialdanamusic.online."
        canonicalPath="/media"
        ogImage={ARTIST_MEDIA.officialHeroFretz}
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
            Official editorial portraits, sleeve art, Swiss live concert frames, and music videos
            cleared for fans and journalists.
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
          <span>Cleared Official Photo &amp; Art Gallery ({OFFICIAL_PHOTO_GALLERY.length})</span>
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

      {/* Official YouTube Music Videos & Visualizers */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
              <Video className="w-4 h-4" />
              <span>Official Video Vault ({OFFICIAL_VIDEOS.length})</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
              Music Videos, Live Films &amp; Visualizers
            </h2>
          </div>

          <a
            href="https://www.youtube.com/watch?v=MotVzfY7CSM"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)] inline-flex items-center gap-1"
          >
            <span>Subscribe on YouTube</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {OFFICIAL_VIDEOS.map((vid) => {
            const isPlaying = activeVideoId === vid.id;
            return (
              <div
                key={vid.id}
                className="rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex flex-col justify-between"
              >
                <div className="relative aspect-video bg-[var(--bg-elevated)]">
                  {isPlaying ? (
                    <iframe
                      src={`https://www.youtube.com/embed/${vid.id}?autoplay=1`}
                      title={vid.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  ) : (
                    <button
                      onClick={() => setActiveVideoId(vid.id)}
                      className="w-full h-full relative group text-left"
                    >
                      <img
                        src={`https://i.ytimg.com/vi/${vid.id}/hqdefault.jpg`}
                        alt={`${vid.title} official video`}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-black/35 flex items-center justify-center group-hover:bg-black/20 transition-colors">
                        <span className="w-11 h-11 rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] flex items-center justify-center shadow-lg">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </span>
                      </div>
                    </button>
                  )}
                </div>

                <div className="p-4 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-mono uppercase text-[var(--accent)] truncate">
                      {vid.year} · {vid.tag}
                    </p>
                    <h3 className="font-display text-base font-semibold text-[var(--text-primary)] truncate">
                      {vid.title}
                    </h3>
                  </div>
                  <a
                    href={`https://www.youtube.com/watch?v=${vid.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Watch ${vid.title} on YouTube`}
                    className="p-2 rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--accent)] hover:border-[var(--accent)] shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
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
          <span>Channels, Bedroom Demos &amp; Radio</span>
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
