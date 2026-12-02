import React, { useState } from 'react';
import { ArrowLeft, Check, Copy, Mail } from 'lucide-react';
import { SEOHead } from '../components/common/SEOHead';
import { OFFICIAL_PHOTO_GALLERY } from '../data/artist-media';

interface PressKitPageProps {
  onBack: () => void;
  navigate: (route: string) => void;
}

export const PressKitPage: React.FC<PressKitPageProps> = ({ onBack, navigate }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const shortBio =
    'DANA writes songs like diary entries – unfiltered, unflinchingly honest, and for exactly that reason so deeply moving. Performing over 200 concerts across Europe, named SRF 3 Best Talent, nominated for a Swiss Music Award, and having opened for Jessie J, the Biel/Bienne singer-songwriter releases her 3rd studio album «Like A Girl» in Spring 2027 (Plattentaufe: 30.04.2027 at Mühle Hunziken).';

  const mediumBio = `Born in 1997 in bilingual Biel/Bienne, Dana Burkhard (DANA) grew up on Bill Withers, Marvin Gaye, and Joss Stone before studying Pop Singing at the Zurich University of the Arts (ZHdK) and spending time at London’s Center of Contemporary Music. Her sound is rooted in pop but reaches further: indie influences, near-gospel choirs, guitar and keys with the unmistakable feel of the 70s and 80s—reminiscent of Holly Humberstone, Griff, or Lola Young.

Following early EPs Dana (2016) and True (2019), she co-wrote "Ich gibe nöd uf" for Swiss film hit Platzspitzbaby (2020) and released Future Daughters (2022) and Teary-Eyed (2024) on Mouthwatering Records. Alongside co-writing for Remo Forrer, Luca Hänni, Teya, Anna Rossinelli, Linda Elys, and Joya Marleen, DANA has never sounded more like herself—leading into her third album «Like A Girl» (Spring 2027) and Album Release Show at Mühle Hunziken on April 30, 2027.`;

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const factSheet = [
    { label: 'Artist Name', value: 'DANA (Dana Burkhard)' },
    { label: 'Hometown', value: 'Biel/Bienne, Canton of Bern, Switzerland (bilingual DE/FR)' },
    { label: 'Upcoming Album', value: '«Like A Girl» (3rd Studio Album, Out Spring 2027 · Limited Colored Vinyl / CD)' },
    { label: 'Release Show', value: '30.04.2027 — Mühle Hunziken, Rubigen (Plattentaufe)' },
    { label: 'Live Band Lineup', value: 'Dana Burkhard (vocals), Meret Siebenhaar (keys/bv), Berenice Courvoisier (guitar/bv), Joël Burkhard (bass), Mattia Ferrari (drums)' },
    { label: 'Awards & Honors', value: 'SRF 3 Best Talent · Swiss Music Award Nominee (2023) · Kleiner Prix Walo Finalist (2014)' },
    { label: 'Press & Booking', value: 'Direct Management & Booking Desk via officialdanamusic.online/contact' },
  ];

  return (
    <div className="space-y-12 pb-16 max-w-5xl mx-auto">
      <SEOHead
        title="Official Press Kit (EPK) — DANA"
        description="Verified biographies, Der Bund quote, 5-piece live band lineup, cleared press photography, and official press contact routing on officialdanamusic.online."
        canonicalPath="/media/press-kit"
      />

      <div>
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Media Hub</span>
        </button>
      </div>

      <section className="space-y-3 border-b border-[var(--border-subtle)] pb-8">
        <p className="text-xs font-mono uppercase tracking-[0.22em] text-[var(--accent)]">
          Electronic Press Kit · officialdanamusic.online
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)]">
          DANA Official Press Kit
        </h1>
        <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
          Approved copy, factual career highlights, live band credits, and high-resolution press
          photos cleared for festivals, radio, print, and editorial coverage.
        </p>
      </section>

      {/* Press Review Pull-Quote */}
      <blockquote className="p-6 sm:p-8 rounded-2xl border-l-4 border-[var(--accent)] bg-[var(--bg-secondary)] space-y-2">
        <p className="font-display text-xl italic text-[var(--text-primary)] leading-relaxed">
          &ldquo;And then there is Dana&rsquo;s voice, seeping into your soul like honey. A voice
          with charisma that unfolds a force and seems capable of anything: to scratch, to
          flatter, to wound &ndash; and to heal.&rdquo;
        </p>
        <footer className="text-xs font-mono uppercase tracking-widest text-[var(--accent)]">
          &laquo;Der Bund&raquo;
        </footer>
      </blockquote>

      {/* Fact Sheet */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] divide-y divide-[var(--border-subtle)]">
        {factSheet.map((row) => (
          <div
            key={row.label}
            className="p-4 sm:px-6 grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs sm:text-sm"
          >
            <span className="sm:col-span-3 font-mono uppercase text-[11px] text-[var(--text-muted)]">
              {row.label}
            </span>
            <span className="sm:col-span-9 font-medium text-[var(--text-primary)]">
              {row.value}
            </span>
          </div>
        ))}
      </section>

      {/* Copy-Ready Biographies */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              Short Bio (Festival Billing)
            </h2>
            <button
              onClick={() => copyText('short', shortBio)}
              className="px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 hover:border-[var(--accent)]"
            >
              {copiedId === 'short' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId === 'short' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            {shortBio}
          </p>
        </div>

        <div className="p-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              Editorial Feature Bio
            </h2>
            <button
              onClick={() => copyText('med', mediumBio)}
              className="px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 hover:border-[var(--accent)]"
            >
              {copiedId === 'med' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId === 'med' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
            {mediumBio}
          </p>
        </div>
      </section>

      {/* Cleared Photos */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
          Cleared Editorial Press Images
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {OFFICIAL_PHOTO_GALLERY.slice(0, 3).map((img) => (
            <div
              key={img.id}
              className="rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-secondary)]"
            >
              <img
                src={img.url}
                alt={img.title}
                referrerPolicy="no-referrer"
                className="w-full aspect-[4/3] object-cover"
              />
              <div className="p-3 space-y-0.5 text-xs">
                <p className="font-semibold text-[var(--text-primary)]">{img.title}</p>
                <p className="text-[11px] text-[var(--text-muted)]">Credit: {img.credit}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Press & Booking Desk CTA */}
      <section className="p-6 sm:p-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
            Interview, Radio &amp; Festival Booking Inquiries
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Submit interview, radio, or Swiss &amp; European booking requests directly through the
            officialdanamusic.online Contact Desk.
          </p>
        </div>
        <button
          onClick={() => navigate('/contact')}
          className="fx-tactile px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] text-xs font-semibold inline-flex items-center gap-2 shrink-0"
        >
          <Mail className="w-4 h-4" />
          <span>Open Contact Desk</span>
        </button>
      </section>
    </div>
  );
};
