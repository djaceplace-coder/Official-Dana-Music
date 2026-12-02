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
    'Born in 1997 in bilingual Biel/Bienne, Swiss pop-soul singer-songwriter DANA (Dana Burkhard) blends warm vintage soul harmonies with unfiltered "diary-entry pop". Signed to Mouthwatering Records, the SRF 3 Best Talent winner and 2023 Swiss Music Award nominee has played 200+ concerts across Switzerland and Germany—including Montreux Jazz Festival, Paléo, Gurtenfestival, and opening for Jessie J.';

  const mediumBio = `Biel/Bienne native Dana Burkhard (DANA) grew up on Bill Withers, Marvin Gaye, and Joss Stone before studying Pop Singing at the Zurich University of the Arts (ZHdK) and spending time at London’s Center of Contemporary Music. After early EPs Dana (2016) and True (2019), she co-wrote "Ich gibe nöd uf" for Swiss box-office hit Platzspitzbaby (2020) and coached lead actress Luna Mwezi on set.

Signing to Bern’s Mouthwatering Records, her 2022 debut album Future Daughters earned SRF 3 Best Talent honors and a 2023 Swiss Music Award nomination. Sophomore LP Teary-Eyed (2024) and her 2025–2026 single run ("Grow Back Closer", "Low Tide", "Grown Ass Woman", "Blindsided", "Darling You're The Worst", "Somewhere") propelled her viral TikTok community (@danamusic.ch) while cementing her reputation as a sought-after European co-writer for Remo Forrer, Luca Hänni, Teya, Anna Rossinelli, Linda Elys, and Joya Marleen.`;

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const factSheet = [
    { label: 'Artist Name', value: 'DANA (Dana Burkhard)' },
    { label: 'Hometown', value: 'Biel/Bienne, Canton of Bern, Switzerland (bilingual DE/FR)' },
    { label: 'Label', value: 'Mouthwatering Records (Bern) · Early EPs via Sophie Records' },
    { label: 'Awards & Honors', value: 'SRF 3 Best Talent (Sept 2022) · Swiss Music Award Nominee (2023) · Kleiner Prix Walo Finalist (2014)' },
    { label: 'Education', value: 'Pop Singing, Zurich University of the Arts (ZHdK) · Center of Contemporary Music, London' },
    { label: 'Live Pedigree', value: '200+ concerts (CH/DE), Montreux Jazz Festival (2023, 2025), Paléo, Gurten, Seaside, Jessie J Support, Adelboden Live (March 2027)' },
    { label: 'Official Domain', value: 'officialdanamusic.online · TikTok @danamusic.ch' },
  ];

  return (
    <div className="space-y-12 pb-16 max-w-5xl mx-auto">
      <SEOHead
        title="Official Press Kit (EPK) — DANA"
        description="Verified biographies, fact sheet, cleared 35mm press photography, and booking/media contact for Swiss singer-songwriter DANA."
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
          Approved copy, factual career highlights, and high-resolution 35mm press photos cleared
          for festivals, radio, print, and editorial coverage.
        </p>
      </section>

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
            Route press requests, Swiss/European booking offers, or sync licensing directly to DANA
            Official Management.
          </p>
        </div>
        <button
          onClick={() => navigate('/contact')}
          className="fx-tactile px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] text-xs font-semibold inline-flex items-center gap-2 shrink-0"
        >
          <Mail className="w-4 h-4" />
          <span>Contact Management Desk</span>
        </button>
      </section>
    </div>
  );
};
