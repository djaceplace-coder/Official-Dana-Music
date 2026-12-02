import React from 'react';
import { ArrowRight, Calendar, Disc3, ExternalLink, MapPin, Music, Sparkles } from 'lucide-react';
import { useDatabase } from '../context/DatabaseContext';
import { useAuth } from '../context/AuthContext';
import { SEOHead } from '../components/common/SEOHead';
import { ReleaseCard } from '../components/music/ReleaseCard';
import { TourDateRow } from '../components/tour/TourDateRow';
import { OfferCard } from '../components/offers/OfferCard';
import { RebelMemberPass } from '../components/fanclub/RebelMemberPass';
import {
  AnimatedCounter,
  AudioEqualizer,
  EmberCanvas,
  RevealOnScroll,
  TiltCard,
  TourMarquee,
  WaveDivider,
} from '../components/fx/ImmersiveEffects';
import { ARTIST_MEDIA, OFFICIAL_PHOTO_GALLERY } from '../data/artist-media';
import { Release, Show } from '../types/database';

interface HomePageProps {
  navigate: (route: string) => void;
  onSelectRelease: (release: Release) => void;
  onSelectShow: (show: Show) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  navigate,
  onSelectRelease,
  onSelectShow,
}) => {
  const { releases, shows, cities, offers, artistProfile, siteSettings, openOrderRequest } =
    useDatabase();
  const { currentUser, memberProfile } = useAuth();

  const latestRelease = releases.find((r) => r.slug === 'somewhere') || releases[0];
  const likeAGirlAlbum = releases.find((r) => r.slug === 'like-a-girl') || releases[0];
  const featuredReleases = releases.slice(0, 4);
  const upcomingShows = shows.filter((s) => s.status !== 'past').slice(0, 4);
  const activeOffers = offers.filter((o) => o.status === 'approved').slice(0, 3);

  const memberCity = memberProfile?.cityId
    ? cities.find((c) => c.id === memberProfile.cityId)
    : cities[0];

  const marqueeStops = [
    'New Album «Like A Girl» · Spring 2027',
    'Plattentaufe Mühle Hunziken · 30.04.2027',
    'Adelboden Live · March 2027',
    'Limited Colored Vinyl / CD Pre-Order',
    'Montreux Jazz Festival Alumni (2023 & 2025)',
    'SRF 3 Best Talent · Swiss Music Award Nominee',
    'Teary-Eyed & Future Daughters · Mouthwatering Records',
    '200+ Live Concerts Across Europe',
  ];

  return (
    <div className="space-y-16 pb-16">
      <SEOHead
        title="DANA — Official Music, Swiss Tour & Diary Club"
        description="Official home of Swiss pop & soul singer-songwriter DANA (Dana Burkhard) on officialdanamusic.online. Third album «Like A Girl» out Spring 2027, Mühle Hunziken Plattentaufe (30.04.2027), Teary-Eyed, and Diary Club."
        canonicalPath="/"
        ogImage={ARTIST_MEDIA.officialHeroFretz}
        schemaJson={{
          '@type': 'MusicGroup',
          name: 'DANA',
          alternateName: 'Dana Burkhard',
          url: 'https://officialdanamusic.online',
          genre: ['Pop', 'Soul', 'Indie Pop', 'Singer-Songwriter'],
          foundingLocation: {
            '@type': 'Place',
            name: 'Biel/Bienne, Switzerland',
          },
          sameAs: [
            siteSettings.socialLinks?.spotify,
            siteSettings.socialLinks?.appleMusic,
            siteSettings.socialLinks?.youtube,
            siteSettings.socialLinks?.instagram,
            siteSettings.socialLinks?.tiktok,
            siteSettings.socialLinks?.facebook,
          ].filter(Boolean),
        }}
      />

      {/* HERO SECTION: Full-Bleed Official Portrait Showcase */}
      <section className="relative -mt-4 overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] shadow-2xl">
        <div className="absolute inset-0">
          <img
            src={ARTIST_MEDIA.officialHeroFretz}
            alt="DANA (Dana Burkhard) — official portrait photographed by Andrin Fretz"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--bg-primary)] via-[var(--bg-primary)]/85 to-[var(--bg-primary)]/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-primary)] via-transparent to-transparent" />
        </div>

        <EmberCanvas count={22} className="opacity-55" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center px-6 py-12 sm:px-10 sm:py-16 lg:py-20">
          {/* Left 7 Columns: Editorial Headline & Direct Actions */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-3 text-xs font-mono uppercase tracking-[0.22em] text-[var(--accent)]">
              <AudioEqualizer bars={4} />
              <span>Biel/Bienne, Switzerland · 3rd Album «Like A Girl» Out Spring 2027</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-[var(--text-primary)] leading-[1.06]">
              Diary-entry pop with warm soul &amp; sharp edges.
            </h1>

            <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-xl leading-relaxed">
              {artistProfile.shortBio}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={() =>
                  openOrderRequest({
                    orderType: 'ticket_order',
                    itemId: 'show-muehle-hunziken-plattentaufe-2027',
                    itemTitle:
                      'Mühle Hunziken Plattentaufe («Like A Girl» Album Release Show) — 30.04.2027',
                    priceLabel: 'Official Ticket Allocation',
                    city: 'Rubigen / Bern',
                  })
                }
                className="fx-tactile px-6 py-3.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center gap-2 shadow-lg"
              >
                <Calendar className="w-4 h-4" />
                <span>Plattentaufe Tickets · 30.04.2027</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  openOrderRequest({
                    orderType: 'vinyl_preorder',
                    itemId: 'merch-like-a-girl-vinyl',
                    itemTitle: '«Like A Girl» — Limited Colored Vinyl / CD (Pre-Order)',
                    priceLabel: 'Spring 2027 Edition',
                  })
                }
                className="fx-tactile px-5 py-3.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-secondary)]/85 text-[var(--text-primary)] hover:border-[var(--accent)] text-sm font-semibold inline-flex items-center gap-2"
              >
                <Disc3 className="w-4 h-4 text-[var(--accent)]" />
                <span>Pre-Order Vinyl / CD</span>
              </button>

              <button
                onClick={() => latestRelease && onSelectRelease(latestRelease)}
                className="text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)] px-2 py-2 inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Stream &ldquo;{latestRelease?.title || 'Somewhere'}&rdquo;</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Verified Career Metrics Strip */}
            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-[var(--border-subtle)] max-w-lg">
              <div>
                <p className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
                  <AnimatedCounter target={200} suffix="+" />
                </p>
                <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  European Concerts
                </p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
                  30.04
                </p>
                <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  Mühle Hunziken 2027
                </p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
                  SRF 3
                </p>
                <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  Best Talent &amp; SMA Nom.
                </p>
              </div>
            </div>
          </div>

          {/* Right 5 Columns: Upcoming Album & Plattentaufe / Vinyl Feature Card */}
          <div className="lg:col-span-5">
            <TiltCard maxTilt={6}>
              <div
                onClick={() => likeAGirlAlbum && onSelectRelease(likeAGirlAlbum)}
                className="cursor-pointer group rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-secondary)]/90 backdrop-blur-md p-5 shadow-2xl space-y-4"
              >
                <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-widest text-[var(--text-muted)]">
                  <span>Spring 2027 Release</span>
                  <span className="text-[var(--accent)] font-semibold">Limited Colored Vinyl / CD</span>
                </div>

                <div className="relative aspect-square w-full rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                  <img
                    src={ARTIST_MEDIA.tearyEyedVinyl}
                    alt="DANA limited marbled vinyl and songwriting notebook session"
                    referrerPolicy="no-referrer"
                    className="fx-photo-grade w-full h-full object-cover"
                  />
                </div>

                <div className="flex items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                      &laquo;Like A Girl&raquo;
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      3rd Album · Mühle Hunziken Release Show 30.04.2027
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] shrink-0">
                    <span>Details</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </TiltCard>
          </div>
        </div>

        <p className="relative z-10 px-6 pb-4 sm:px-10 text-[10px] font-mono text-[var(--text-muted)]">
          Photo: &copy; Andrin Fretz
        </p>
      </section>

      {/* PRESS ACCLAIM PULL-QUOTE (DER BUND) */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-6 py-8 sm:px-10">
        <blockquote className="max-w-4xl mx-auto text-center space-y-3">
          <p className="font-display text-xl sm:text-2xl italic text-[var(--text-primary)] leading-relaxed">
            &ldquo;And then there is Dana&rsquo;s voice, seeping into your soul like honey. A voice
            with charisma that unfolds a force and seems capable of anything: to scratch, to
            flatter, to wound &ndash; and to heal.&rdquo;
          </p>
          <footer className="text-xs font-mono uppercase tracking-[0.22em] text-[var(--accent)]">
            &laquo;Der Bund&raquo; · Official Press Review
          </footer>
        </blockquote>
      </section>

      {/* KINETIC MILESTONE MARQUEE */}
      <TourMarquee items={marqueeStops} />

      {/* LATEST DISCOGRAPHY GRID */}
      <RevealOnScroll>
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
                Complete Catalog · 2016–2027
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)]">
                Albums, EPs &amp; New Singles
              </h2>
            </div>

            <button
              onClick={() => navigate('/music')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)] self-start sm:self-auto"
            >
              <span>Browse All {releases.length} Releases</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredReleases.map((release, idx) => (
              <ReleaseCard
                key={release.id}
                release={release}
                onSelect={onSelectRelease}
                index={idx}
              />
            ))}
          </div>
        </section>
      </RevealOnScroll>

      <WaveDivider />

      {/* UPCOMING SWISS & GERMAN TOUR DATES */}
      <RevealOnScroll>
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
                Live Across Switzerland &amp; Germany
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)]">
                Upcoming Shows &amp; City Hubs
              </h2>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/tour/archive')}
                className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Festival Archive
              </button>
              <button
                onClick={() => navigate('/tour')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)]"
              >
                <span>All Tour Dates</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {upcomingShows.map((show) => (
              <TourDateRow key={show.id} show={show} onViewShow={onSelectShow} />
            ))}
          </div>

          {/* Swiss & German City Hub Quick Links */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            {cities
              .filter((c) => c.enabled)
              .slice(0, 4)
              .map((city) => (
                <button
                  key={city.id}
                  onClick={() => navigate(`/tour/${city.slug}`)}
                  className="fx-spotlight-card text-left p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-base font-semibold text-[var(--text-primary)]">
                      {city.name}
                    </span>
                    <MapPin className="w-3.5 h-3.5 text-[var(--accent)]" />
                  </div>
                  <p className="text-[11px] font-mono text-[var(--text-muted)]">
                    {city.state} · {city.country}
                  </p>
                </button>
              ))}
          </div>
        </section>
      </RevealOnScroll>

      <WaveDivider />

      {/* DIARY CLUB & BEDROOM DEMO COMMUNITY */}
      <RevealOnScroll>
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
                Official Fan Community · Free to Join
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)] leading-tight">
                A warm hug, a shoulder to lean on, and first-listen bedroom demos.
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                From late-night acoustic bedroom demo voice notes to 48-hour early access for
                intimate Swiss &amp; German club nights, the Diary Club brings DANA&rsquo;s closest
                listeners directly into the studio and onto the guest list.
              </p>

              <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
                <li className="flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                  <span>Early presale alerts for Adelboden Live, Zurich Exil, Biel Le Singe &amp; Germany clubs</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Music className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                  <span>Priority vinyl dispatch &amp; handwritten lyric sheet drops from Mouthwatering Records</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ExternalLink className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                  <span>Direct member desk messaging with DANA Official Management</span>
                </li>
              </ul>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={() => navigate(currentUser ? '/account' : '/signup')}
                  className="fx-tactile px-6 py-3 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] text-sm font-semibold"
                >
                  {currentUser ? 'Open My Diary Hub' : 'Claim Free Diary Club Pass'}
                </button>
                <button
                  onClick={() => navigate('/about')}
                  className="fx-tactile px-5 py-3 rounded-xl border border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent)] text-sm font-semibold"
                >
                  Read Full Biography
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <RebelMemberPass
                memberName={memberProfile?.displayName || 'Your Diary Club Pass'}
                cityLabel={memberCity ? `${memberCity.name}, ${memberCity.country}` : 'Biel/Bienne, Switzerland'}
                memberId={
                  memberProfile?.uid
                    ? `DC-${memberProfile.uid.slice(-6).toUpperCase()}`
                    : 'DC-2026-CH01'
                }
              />
            </div>
          </div>
        </section>
      </RevealOnScroll>

      {/* OFFICIAL 35MM PHOTO ARCHIVE PREVIEW */}
      <RevealOnScroll>
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
                35mm Visual Journal
              </p>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
                From Biel/Bienne Bedrooms to Swiss Festival Stages
              </h2>
            </div>
            <button
              onClick={() => navigate('/media')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)]"
            >
              <span>Open Media &amp; Press Kit</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {OFFICIAL_PHOTO_GALLERY.slice(0, 3).map((photo) => (
              <figure
                key={photo.id}
                onClick={() => navigate('/media')}
                className="group cursor-pointer rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-secondary)]"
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
                <figcaption className="p-4 space-y-1">
                  <p className="text-[11px] font-mono text-[var(--accent)]">
                    {photo.city} · {photo.year}
                  </p>
                  <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                    {photo.title}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] line-clamp-2">{photo.caption}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      </RevealOnScroll>

      {/* OFFICIAL DROPS & PARTNER DESTINATIONS */}
      {activeOffers.length > 0 && (
        <RevealOnScroll>
          <section className="space-y-6">
            <div className="space-y-1.5">
              <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
                Curated Official Releases &amp; Access
              </p>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
                Vinyl, Presales &amp; Streaming
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {activeOffers.map((offer, idx) => (
                <OfferCard key={offer.id} offer={offer} index={idx} />
              ))}
            </div>
          </section>
        </RevealOnScroll>
      )}
    </div>
  );
};
