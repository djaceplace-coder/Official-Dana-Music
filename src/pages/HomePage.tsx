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
  const {
    releases,
    shows,
    cities,
    offers,
    copyItems,
    siteSettings,
    openOrderRequest,
  } = useDatabase();
  const { currentUser, memberProfile } = useAuth();

  const latestRelease = releases.find((r) => r.slug === 'somewhere') || releases[0];
  const likeAGirlAlbum = releases.find((r) => r.slug === 'like-a-girl') || releases[0];
  const featuredReleases = releases.slice(0, 4);
  const upcomingShows = shows.filter((s) => s.status !== 'past').slice(0, 4);
  const activeOffers = offers.filter((o) => o.status === 'approved').slice(0, 3);

  const heroHeadlineItem = copyItems.find(
    (c) => c.id === 'copy-home-headline' && c.status === 'approved'
  );
  const heroSubheadItem = copyItems.find(
    (c) => c.id === 'copy-home-subhead' && c.status === 'approved'
  );
  const heroHeadlineText =
    heroHeadlineItem?.body || 'Every song starts in my diary—and comes alive with you.';
  const heroSubheadText =
    heroSubheadItem?.body ||
    'Whether you found me at a late-night club in Switzerland, on tour in Germany, or through a midnight voice note—this space is ours. Join me for the «Like A Girl» Mühle Hunziken Plattentaufe on April 30, 2027, or step inside the Diary Club.';

  const headlineSplit = heroHeadlineText.includes('—')
    ? heroHeadlineText.split('—')
    : null;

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
        ogImage={ARTIST_MEDIA.heroPortrait}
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

      {/* HERO HEADER: Bold DANA Portrait Showcase & Direct Fan Welcome */}
      <section className="relative -mt-4 overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-secondary)] shadow-2xl">
        <div className="absolute inset-0">
          <img
            src={ARTIST_MEDIA.liveStageSwiss}
            alt="DANA performing live on stage with acoustic guitar in front of fans"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--bg-primary)] via-[var(--bg-primary)]/90 to-[var(--bg-primary)]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-primary)] via-transparent to-[var(--bg-primary)]/35" />
        </div>

        <EmberCanvas count={22} className="opacity-50" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center px-6 py-10 sm:px-10 sm:py-14 lg:py-16">
          {/* Left 7 Columns: Bold Fan-Oriented Headline, Highlighted Voice & Primary Action */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-3 text-xs font-mono tracking-[0.18em] text-[var(--accent)]">
              <AudioEqualizer bars={4} />
              <span>Biel/Bienne · From My Diary to Your Headphones</span>
            </div>

            <h1 className="font-display text-[clamp(2.35rem,4.5vw,3.9rem)] font-bold tracking-tight text-[var(--text-primary)] leading-[1.06] max-w-2xl">
              {headlineSplit && headlineSplit.length >= 2 ? (
                <>
                  {headlineSplit[0]}&mdash;{' '}
                  <span className="text-[var(--accent)] underline decoration-[var(--accent)]/60 decoration-2 underline-offset-[10px]">
                    {headlineSplit.slice(1).join('—').trim()}
                  </span>
                </>
              ) : (
                heroHeadlineText
              )}
            </h1>

            <div className="space-y-2.5 max-w-xl">
              <p className="text-base sm:text-[17px] text-[var(--text-secondary)] leading-relaxed">
                {heroSubheadText}
              </p>
              <p className="text-xs font-mono tracking-wider text-[var(--accent)]">
                &mdash; With love, DANA
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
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
                className="fx-tactile px-6 py-3.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center gap-2 shadow-lg whitespace-nowrap shrink-0"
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
                className="fx-tactile px-5 py-3.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-secondary)]/90 text-[var(--text-primary)] hover:border-[var(--accent)] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Disc3 className="w-4 h-4 text-[var(--accent)]" />
                <span>Pre-Order Vinyl / CD</span>
              </button>

              <button
                type="button"
                onClick={() => latestRelease && onSelectRelease(latestRelease)}
                className="text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)] px-2 py-2 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Stream &ldquo;{latestRelease?.title || 'Somewhere'}&rdquo;</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {!currentUser && (
                <button
                  type="button"
                  onClick={() => navigate('/signin')}
                  className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 hover:border-[var(--border-strong)] transition-colors whitespace-nowrap shrink-0"
                >
                  Member Sign In
                </button>
              )}
            </div>

            {/* Verified Career Milestones */}
            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-[var(--border-subtle)] max-w-lg">
              <div>
                <p className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] tabular-nums">
                  <AnimatedCounter target={200} suffix="+" />
                </p>
                <p className="text-[11px] font-mono tracking-wider text-[var(--text-muted)]">
                  Live Concerts
                </p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] tabular-nums">
                  30.04
                </p>
                <p className="text-[11px] font-mono tracking-wider text-[var(--text-muted)]">
                  Mühle Hunziken 2027
                </p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
                  SRF 3
                </p>
                <p className="text-[11px] font-mono tracking-wider text-[var(--text-muted)]">
                  Best Talent &amp; SMA Nom.
                </p>
              </div>
            </div>
          </div>

          {/* Right 5 Columns: Bold Full-Frame Official DANA Portrait */}
          <div className="lg:col-span-5">
            <TiltCard maxTilt={5}>
              <div
                role="button"
                tabIndex={0}
                onClick={() => likeAGirlAlbum && onSelectRelease(likeAGirlAlbum)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    likeAGirlAlbum && onSelectRelease(likeAGirlAlbum);
                  }
                }}
                aria-label="Explore DANA’s upcoming album Like A Girl"
                className="cursor-pointer group relative aspect-[4/5] w-full max-w-[440px] lg:max-w-none mx-auto rounded-2xl overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl"
              >
                <img
                  src={ARTIST_MEDIA.heroPortrait}
                  alt="DANA (Dana Burkhard) official portrait for the Like A Girl era"
                  referrerPolicy="no-referrer"
                  className="fx-photo-grade w-full h-full object-cover object-top"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono tracking-wider text-amber-300">
                    <span>Spring 2027 · 3rd Studio Album</span>
                    <span className="text-white/75">&copy; Andrin Fretz</span>
                  </div>

                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white group-hover:text-[var(--accent-hover)] transition-colors">
                        &laquo;Like A Girl&raquo;
                      </h2>
                      <p className="text-xs text-white/85">
                        Album Release Show · Mühle Hunziken 30.04.2027
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-white group-hover:text-[var(--accent-hover)] transition-colors shrink-0 whitespace-nowrap">
                      <span>Explore</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            </TiltCard>
          </div>
        </div>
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
