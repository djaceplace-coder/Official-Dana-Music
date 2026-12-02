import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { SEOHead } from '../components/common/SEOHead';

export const FAQPage: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const faqs = [
    {
      q: 'Is joining the DANA Diary Club free?',
      a: 'Yes. Joining the official Diary Club on officialdanamusic.online is completely free. Members receive Swiss & German city presale alerts, early notice on Mouthwatering Records marbled vinyl pressings, order/ticket tracking, and direct management desk chat support.',
    },
    {
      q: 'Where can I reserve verified tickets for Mühle Hunziken (30.04.2027), Adelboden Live, and club dates?',
      a: 'Every show listed on our Tour page submits directly into the officialdanamusic.online Management Console. Requests are confirmed directly by our ticketing desk with e-passes and official verification receipts.',
    },
    {
      q: 'Where can I pre-order «Like A Girl» or order the Teary-Eyed marbled vinyl?',
      a: 'Pre-orders for «Like A Girl» (Colored Vinyl/CD) and physical editions of Teary-Eyed and Future Daughters are submitted directly through our Merch Store page on officialdanamusic.online and tracked inside your Diary Hub.',
    },
    {
      q: 'Which songs did DANA write for other artists or films?',
      a: 'In 2020, DANA co-wrote "Ich gibe nöd uf" (the title song for Swiss film Platzspitzbaby) and worked on set as vocal coach for Luna Mwezi. She has also co-written pop records with Remo Forrer, Luca Hänni, Teya, Anna Rossinelli, Linda Elys, Joya Marleen, Dodo, and Caroline Alves.',
    },
    {
      q: 'Why do some tracks show an 18+ explicit confirmation?',
      a: 'Certain candid tracks such as "Mama Aren\'t You Angry", "Grown Ass Woman", and "Darling You\'re The Worst" carry explicit lyric advisories. We ask listeners to confirm they are 18+ once per device—we never ask for or store your birth date.',
    },
    {
      q: 'How do journalists, festivals, or promoters reach DANA’s team?',
      a: 'Visit the Contact page to route Press & Interviews, Swiss/European Booking offers, or Fan Support directly to DANA Official Management, or open our Press Kit (EPK) for cleared 35mm photography and verified bios.',
    },
  ];

  return (
    <div className="space-y-10 pb-16 max-w-3xl mx-auto">
      <SEOHead
        title="FAQ & Help — DANA Official"
        description="Frequently asked questions about DANA's Diary Club, Swiss & German concert tickets, Mouthwatering Records vinyl pressings, and press inquiries."
        canonicalPath="/faq"
      />

      <section className="space-y-2 border-b border-[var(--border-subtle)] pb-6">
        <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)] flex items-center gap-2">
          <HelpCircle className="w-4 h-4" />
          <span>Frequently Asked Questions</span>
        </p>
        <h1 className="font-display text-4xl font-semibold text-[var(--text-primary)]">
          Help &amp; Information
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Quick answers on tickets, Diary Club membership, vinyl releases, and management inquiries.
        </p>
      </section>

      <div className="space-y-3">
        {faqs.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={item.q}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] overflow-hidden"
            >
              <button
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                aria-expanded={isOpen}
                className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[var(--bg-elevated)]/40 transition-colors"
              >
                <span className="font-display text-base sm:text-lg font-semibold text-[var(--text-primary)]">
                  {item.q}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[var(--accent)] shrink-0 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-6 pb-5 pt-1 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed border-t border-[var(--border-subtle)]/60">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
