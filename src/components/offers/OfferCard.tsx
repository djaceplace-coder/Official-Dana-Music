import React, { useState } from 'react';
import { ChevronDown, ExternalLink } from 'lucide-react';
import { PartnerOffer } from '../../types/database';
import { useDatabase } from '../../context/DatabaseContext';
import { resolveArtistImage } from '../../data/artist-media';

interface OfferCardProps {
  offer: PartnerOffer;
  index?: number;
}

export const OfferCard: React.FC<OfferCardProps> = ({ offer, index = 0 }) => {
  const { recordOfferClick, cities } = useDatabase();
  const [finePrintOpen, setFinePrintOpen] = useState(false);

  const city = offer.cityId ? cities.find((c) => c.id === offer.cityId) : null;
  const logoUrl = resolveArtistImage(offer.partnerLogoUrl, index);

  const handleClick = () => {
    recordOfferClick(offer.id);
  };

  return (
    <article className="fx-spotlight-card rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] overflow-hidden flex flex-col justify-between">
      <div className="p-6 space-y-5">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={logoUrl}
              alt={`${offer.partnerName} emblem`}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-lg object-cover border border-[var(--border-subtle)] shrink-0"
            />
            <div className="min-w-0">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] truncate">
                {offer.partnerName}
              </h4>
              <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
                <span>{offer.sponsoredLabel || 'Official Partner'}</span>
                {city && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--accent)] font-medium">
                      {city.name}, {city.state}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Headline & Discount Text */}
        <div className="space-y-2">
          <h3 className="font-display text-xl font-semibold tracking-tight text-[var(--text-primary)] leading-snug">
            {offer.headline}
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            {offer.discountText}
          </p>
        </div>

        {/* Action */}
        <div className="pt-1">
          <a
            href={offer.ctaUrl}
            target={offer.ctaUrl.startsWith('http') ? '_blank' : undefined}
            rel={offer.ctaUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
            onClick={handleClick}
            className="fx-tactile w-full py-2.5 px-4 text-xs font-semibold rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] flex items-center justify-center gap-1.5"
          >
            <span>{offer.ctaLabel || 'View Offer'}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* FX 25: Smooth Accordion Fine Print Drawer */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60">
        <button
          onClick={() => setFinePrintOpen(!finePrintOpen)}
          aria-expanded={finePrintOpen}
          className="w-full px-6 py-3 text-left text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center justify-between transition-colors"
        >
          <span>Offer Terms &amp; Verification Details</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              finePrintOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {finePrintOpen && (
          <div className="px-6 pb-5 pt-1 text-xs text-[var(--text-secondary)] leading-relaxed space-y-2 border-t border-[var(--border-subtle)]/60">
            <p className="whitespace-pre-line">{offer.finePrint}</p>
            <div className="pt-2 text-[11px] font-mono text-[var(--text-muted)] flex flex-wrap items-center justify-between gap-2">
              <span>Valid through {new Date(offer.endAt).toLocaleDateString()}</span>
              {offer.signedTermsRef && <span>Ref: {offer.signedTermsRef}</span>}
            </div>
          </div>
        )}
      </div>
    </article>
  );
};
