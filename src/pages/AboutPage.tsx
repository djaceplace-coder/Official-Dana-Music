import React from 'react';
import { Award, BookOpen, Compass, Disc3, Film, MapPin, Mic2, PenTool, Users } from 'lucide-react';
import { useDatabase } from '../context/DatabaseContext';
import { SEOHead } from '../components/common/SEOHead';
import { ARTIST_MEDIA } from '../data/artist-media';

export const AboutPage: React.FC = () => {
  const { artistProfile } = useDatabase();

  const timeline = [
    {
      year: '2014',
      title: 'Kleiner Prix Walo Finalist & Early Swiss Stages',
      detail:
        'At age 17, Biel/Bienne native Dana Burkhard reached the Kleiner Prix Walo finals and began playing Kofmehl and the Blue Balls Festival before she could stay past curfew.',
    },
    {
      year: '2016 – 2019',
      title: 'Debut EPs (Dana & True) + ZHdK & London Training',
      detail:
        'Released Dana - EP (Feb 2016) and True - EP (Mar 2019) via Sophie Records while studying Pop Singing at Zurich University of the Arts (ZHdK), spending time at London’s Center of Contemporary Music, and touring as backing vocalist for Dodo.',
    },
    {
      year: '2020',
      title: 'Platzspitzbaby Film Song & On-Set Coaching',
      detail:
        'Co-wrote the title song "Ich gibe nöd uf" for Swiss box-office smash Platzspitzbaby and worked on set as vocal and performance coach for lead actress Luna Mwezi.',
    },
    {
      year: '2022 – 2023',
      title: 'Future Daughters, SRF 3 Best Talent & Swiss Music Award Nom.',
      detail:
        'Signed with Bern’s Mouthwatering Records to release Future Daughters (Sept 2022), played Plattentaufe shows at Exil Zurich & Le Singe Biel, completed five German club tours, earned SRF 3 Best Talent & a 2023 Swiss Music Award nomination, graced Montreux Jazz Festival, and opened for Jessie J.',
    },
    {
      year: '2024 – 2026',
      title: 'Teary-Eyed, Late-Night Songwriting & European Circle',
      detail:
        'Released sophomore LP Teary-Eyed (Sept/Oct 2024) with her first headline Swiss club tour, followed by 2025–2026 singles ("Grow Back Closer", "Low Tide", "Grown Ass Woman", "Blindsided", "Darling You\'re The Worst", "Somewhere"), returning to Montreux Jazz Festival (2025) and writing hits across Europe.',
    },
    {
      year: 'Spring 2027',
      title: '«Like A Girl» 3rd Studio Album & Mühle Hunziken Plattentaufe',
      detail:
        'Following Adelboden Live (March 2027), DANA releases her 3rd studio album «Like A Girl» (Spring 2027), celebrated live with her five-piece band on April 30, 2027 at Mühle Hunziken, Rubigen.',
    },
  ];

  const liveBand = [
    { name: 'Dana Burkhard', role: 'Vocals' },
    { name: 'Meret Siebenhaar', role: 'Keys & Backing Vocals' },
    { name: 'Berenice Courvoisier', role: 'Guitar & Backing Vocals' },
    { name: 'Joël Burkhard', role: 'Bass' },
    { name: 'Mattia Ferrari', role: 'Drums' },
  ];

  const swissPillars = [
    {
      icon: Compass,
      title: '1. Bilingual Biel/Bienne & Universal English',
      text: 'Growing up in Switzerland’s bilingual German/French city gave DANA a cross-cultural edge—writing in English lets her bridge Swiss-German, Romandy, and international audiences simultaneously.',
    },
    {
      icon: Film,
      title: '2. The Platzspitzbaby Cultural Tie-In',
      text: 'Co-writing "Ich gibe nöd uf" and coaching Luna Mwezi on Switzerland’s landmark 2020 film cemented her reputation with Swiss film, TV, and national music gatekeepers.',
    },
    {
      icon: Award,
      title: '3. SRF 3 Best Talent & Swiss Music Award',
      text: 'Being named SRF 3 Best Talent in September 2022 alongside her 2023 Swiss Music Award nomination gave her critical prestige and heavy nationwide rotation.',
    },
    {
      icon: Users,
      title: '4. Embedded Swiss Songwriting & Band Network',
      text: 'Backed by Bern’s Mouthwatering Records and connected to Dodo, Dabu Fantastic (Kenny Niggli), Remo Forrer, and Luca Hänni, DANA is deeply woven into Switzerland’s pop ecosystem.',
    },
    {
      icon: Mic2,
      title: '5. Relentless 200+ Show Grassroots Grit',
      text: 'More than 200 concerts across Switzerland and Germany—from Paléo, Gurtenfestival, and Montreux Jazz Festival to intimate clubs—forged an unmistakable live vocal command.',
    },
  ];

  const songwritingCredits = [
    { artist: 'Luna Mwezi (Platzspitzbaby)', work: '"Ich gibe nöd uf" (Film Title Song & Vocal Coaching, 2020)' },
    { artist: 'Remo Forrer', work: 'Co-writing & pop session tracks ("Watergun" / studio collaborations)' },
    { artist: 'Luca Hänni', work: 'European pop co-writing & studio sessions' },
    { artist: 'Teya (Teodora Špirić)', work: 'Pop songwriting collaborations' },
    { artist: 'Anna Rossinelli', work: 'Songwriting collaborations' },
    { artist: 'Linda Elys & Joya Marleen', work: 'Swiss contemporary pop co-writing circle' },
    { artist: 'Dodo & Caroline Alves', work: 'Touring backing vocals, live arrangements & songwriting' },
  ];

  return (
    <div className="space-y-16 pb-16">
      <SEOHead
        title="About DANA — Biography, Live Band & Songwriting Credits"
        description="Official biography of Swiss pop & soul singer-songwriter Dana Burkhard (DANA): Biel/Bienne roots, ZHdK training, Der Bund review, five-piece band lineup, and upcoming 2027 album «Like A Girl»."
        canonicalPath="/about"
        ogImage={ARTIST_MEDIA.officialHeroFretz}
      />

      {/* Editorial Bio Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5">
          <div className="rounded-3xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-secondary)] shadow-xl">
            <img
              src={ARTIST_MEDIA.futureDaughtersPress}
              alt="DANA (Dana Burkhard) official studio press portrait"
              referrerPolicy="no-referrer"
              className="w-full aspect-[3/4] object-cover object-top"
            />
            <div className="p-5 border-t border-[var(--border-subtle)] space-y-1">
              <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent)]">
                Dana Burkhard · Born 1997
              </p>
              <p className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Biel/Bienne, Canton of Bern, Switzerland</span>
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
              Official Biography · officialdanamusic.online
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[var(--text-primary)] leading-tight">
              Soul roots, bilingual upbringing, unfiltered diary-entry pop.
            </h1>
          </div>

          <div className="space-y-4 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
            {artistProfile.longBio}
          </div>

          {/* Press Acclaim Quote */}
          <blockquote className="p-6 rounded-2xl border-l-4 border-[var(--accent)] bg-[var(--bg-secondary)] space-y-2">
            <p className="font-display text-lg italic text-[var(--text-primary)] leading-relaxed">
              &ldquo;And then there is Dana&rsquo;s voice, seeping into your soul like honey. A
              voice with charisma that unfolds a force and seems capable of anything: to scratch,
              to flatter, to wound &ndash; and to heal.&rdquo;
            </p>
            <footer className="text-[11px] font-mono uppercase tracking-widest text-[var(--accent)]">
              &laquo;Der Bund&raquo;
            </footer>
          </blockquote>

          {/* Core Influences & Ethos Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent)]">
                <Disc3 className="w-4 h-4" />
                <span>Sonic Palette</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Rooted in <strong className="text-[var(--text-primary)]">Bill Withers</strong>,{' '}
                <strong className="text-[var(--text-primary)]">Marvin Gaye</strong> &amp;{' '}
                <strong className="text-[var(--text-primary)]">Joss Stone</strong>, weaving indie
                pop, near-gospel choirs, and 70s/80s guitars alongside peers like Holly Humberstone,
                Griff, and Lola Young.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent)]">
                <BookOpen className="w-4 h-4" />
                <span>Diary-Entry Ethos</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Unfiltered truths on mental health, chosen family, self-empowerment, and womanhood
                (<em>Mama Aren&rsquo;t You Angry</em>, <em>Grown Ass Woman</em>,{' '}
                <em>Making Up a Dad</em>).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Official Five-Piece Live Band Lineup */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 sm:p-10 space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
            Live Band Roster · Official Tour Lineup
          </p>
          <h2 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
            DANA Live On Stage
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {liveBand.map((player) => (
            <div
              key={player.name}
              className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 space-y-1"
            >
              <p className="text-sm font-bold text-[var(--text-primary)]">{player.name}</p>
              <p className="text-xs text-[var(--accent)] font-mono">{player.role}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5 Pillars of DANA's Swiss Breakthrough */}
      <section className="space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
            Cultural Footprint
          </p>
          <h2 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
            Five Pillars of Her Swiss &amp; European Breakthrough
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {swissPillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="p-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-3"
              >
                <Icon className="w-5 h-5 text-[var(--accent)]" />
                <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {pillar.title}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                  {pillar.text}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Career Timeline */}
      <section className="space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
            Chronology · 2014–2027
          </p>
          <h2 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
            Career Milestones
          </h2>
        </div>

        <div className="space-y-4">
          {timeline.map((item) => (
            <div
              key={item.year}
              className="p-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
            >
              <div className="md:col-span-2 font-mono text-sm font-bold text-[var(--accent)] tabular-nums">
                {item.year}
              </div>
              <div className="md:col-span-10 space-y-1.5">
                <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                  {item.title}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* European Songwriting & Co-Writing Credits */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 sm:p-10 space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1.5">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)] flex items-center gap-2">
              <PenTool className="w-3.5 h-3.5" />
              <span>Behind the Pen</span>
            </p>
            <h2 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
              Notable Songwriting &amp; Film Credits
            </h2>
          </div>
          <p className="text-xs text-[var(--text-muted)] max-w-md">
            Beyond her solo records on Mouthwatering Records, DANA is an in-demand European pop
            co-writer and vocal coach.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {songwritingCredits.map((credit) => (
            <div
              key={credit.artist}
              className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 space-y-1"
            >
              <h3 className="text-sm font-bold text-[var(--text-primary)]">{credit.artist}</h3>
              <p className="text-xs text-[var(--text-secondary)]">{credit.work}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
