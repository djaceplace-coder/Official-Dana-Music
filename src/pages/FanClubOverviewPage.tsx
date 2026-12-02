import React from 'react';
import { Bell, Disc3, MessageSquare, ShieldCheck, Sparkles, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SEOHead } from '../components/common/SEOHead';
import { RebelMemberPass } from '../components/fanclub/RebelMemberPass';
import { ARTIST_MEDIA } from '../data/artist-media';

interface FanClubOverviewPageProps {
  navigate: (route: string) => void;
}

export const FanClubOverviewPage: React.FC<FanClubOverviewPageProps> = ({ navigate }) => {
  const { currentUser } = useAuth();

  const perks = [
    {
      icon: Ticket,
      title: '48-Hour Swiss & German Presales',
      body: 'Receive direct venue box-office links before public on-sale for intimate rooms like Exil (Zurich), Le Singe (Biel/Bienne), Adelboden Live, and Berlin club dates.',
    },
    {
      icon: Disc3,
      title: 'Mouthwatering Records Vinyl Priority',
      body: 'Early notifications when limited marbled pressings like Teary-Eyed (180g burnt-orange/crimson wax) or signed lyric zines drop.',
    },
    {
      icon: Sparkles,
      title: 'Unfiltered Bedroom Demos',
      body: 'Extended acoustic voice notes, chord sheets, and behind-the-song reflections growing directly out of the @danamusic.ch community.',
    },
    {
      icon: MessageSquare,
      title: 'Direct Management & Order Desk',
      body: 'Message DANA Official Management directly from your Diary Hub for vinyl order support, soundcheck inquiries, or verified booking receipts.',
    },
  ];

  return (
    <div className="space-y-14 pb-16">
      <SEOHead
        title="Diary Club — Official DANA Fan Community"
        description="Join DANA's official Diary Club on officialdanamusic.online for free Swiss & German presale alerts, Mouthwatering Records vinyl drops, bedroom demos, and direct management support."
        canonicalPath="/fan-club"
        ogImage={ARTIST_MEDIA.bedroomDemo}
      />

      {/* Hero Split */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center p-8 sm:p-12">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-mono uppercase tracking-[0.22em] text-[var(--accent)]">
              DANA Official Fan Community · 100% Free
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)] leading-tight">
              Welcome to the Diary Club.
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-xl">
              Built for listeners who treat DANA&rsquo;s songs like late-night therapy—whether you
              found her at Montreux Jazz Festival, singing along in Biel/Bienne, or scrolling
              bedroom demos on <span className="font-mono text-[var(--text-primary)]">@danamusic.ch</span>.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {currentUser ? (
                <button
                  onClick={() => navigate('/account')}
                  className="fx-tactile px-6 py-3 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] text-sm font-semibold"
                >
                  Open My Diary Hub
                </button>
              ) : (
                <>
                  <button
                    onClick={() => navigate('/signup')}
                    className="fx-tactile px-6 py-3 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] text-sm font-semibold"
                  >
                    Join Diary Club Free
                  </button>
                  <button
                    onClick={() => navigate('/signin')}
                    className="fx-tactile px-5 py-3 rounded-xl border border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent)] text-sm font-semibold"
                  >
                    Member Sign In
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] pt-1">
              <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
              <span>Privacy-first membership. Zero spam, zero data reselling.</span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <RebelMemberPass
              memberName="Diary Club Member"
              cityLabel="Biel/Bienne · Zurich · Berlin"
              memberId="DC-2026-PASS"
              tierLabel="Verified Fan Access"
            />
          </div>
        </div>
      </section>

      {/* Benefits Grid */}
      <section className="space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
            What Members Unlock
          </p>
          <h2 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
            Inside the Community
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {perks.map((perk) => {
            const Icon = perk.icon;
            return (
              <div
                key={perk.title}
                className="p-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-3"
              >
                <Icon className="w-5 h-5 text-[var(--accent)]" />
                <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                  {perk.title}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                  {perk.body}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bedroom Demo Editorial Feature */}
      <section className="rounded-3xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-secondary)] grid grid-cols-1 md:grid-cols-12 items-center">
        <div className="md:col-span-5 h-full">
          <img
            src={ARTIST_MEDIA.bedroomDemo}
            alt="DANA songwriting on sunlit bedroom floor next to upright piano"
            referrerPolicy="no-referrer"
            className="w-full h-full min-h-[260px] object-cover"
          />
        </div>
        <div className="md:col-span-7 p-8 sm:p-10 space-y-4">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)] flex items-center gap-2">
            <Bell className="w-3.5 h-3.5" />
            <span>City Alerts &amp; Song Notes</span>
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
            Choose your Swiss or European home hub
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Whether you live near Biel/Bienne, Zurich, Bern, Adelboden, Montreux, Nyon, Lucerne, or
            Berlin, setting your home hub ensures you hear first about club shows, acoustic pop-ups,
            and vinyl signings near you.
          </p>
        </div>
      </section>
    </div>
  );
};
