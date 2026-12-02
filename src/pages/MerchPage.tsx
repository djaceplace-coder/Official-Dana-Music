import React from 'react';
import { Disc3, ShoppingBag, Sparkles } from 'lucide-react';
import { useDatabase } from '../context/DatabaseContext';
import { SEOHead } from '../components/common/SEOHead';
import { resolveArtistImage } from '../data/artist-media';

interface MerchPageProps {
  navigate: (route: string) => void;
}

export const MerchPage: React.FC<MerchPageProps> = ({ navigate }) => {
  const { merchItems, openOrderRequest } = useDatabase();

  const statusLabels: Record<string, { label: string; color: string }> = {
    available: { label: 'In Stock', color: 'text-emerald-500' },
    low_stock: { label: 'Limited Pressing', color: 'text-amber-500' },
    sold_out: { label: 'Sold Out', color: 'text-red-500' },
  };

  return (
    <div className="space-y-12 pb-16">
      <SEOHead
        title="Vinyl & Merch Store — DANA Official"
        description="Pre-order «Like A Girl» Limited Colored Vinyl/CD and request official DANA vinyl and merch directly via officialdanamusic.online."
        canonicalPath="/merch"
      />

      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[var(--border-subtle)] pb-8">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
            Official Vinyl &amp; Merch Desk · officialdanamusic.online
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)]">
            Vinyl &amp; Tour Merch
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Pre-order the strictly limited Colored Vinyl / CD for &laquo;Like A Girl&raquo; (Spring
            2027) or submit official vinyl and tour apparel orders directly to DANA Official
            Management.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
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
            className="fx-tactile px-4 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Request Vinyl / Merch</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/fan-club')}
            className="fx-tactile px-4 py-2.5 rounded-xl border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Diary Club Alerts</span>
          </button>
        </div>
      </section>

      {merchItems.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2">
          <ShoppingBag className="w-8 h-8 mx-auto text-[var(--accent)]" />
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            New tour merch drops arriving soon.
          </p>
        </div>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {merchItems.map((item, idx) => {
            const st = statusLabels[item.status] || statusLabels.available;
            return (
              <article
                key={item.id}
                className="fx-spotlight-card rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-square overflow-hidden bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)]">
                    <img
                      src={resolveArtistImage(item.imageUrl, idx + 1)}
                      alt={item.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="fx-photo-grade w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className={`font-semibold ${st.color}`}>{st.label}</span>
                      <span className="font-bold text-[var(--text-primary)] tabular-nums">
                        {item.priceLabel}
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-semibold text-[var(--text-primary)] leading-snug">
                      {item.title}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="p-5 pt-0">
                  {item.status === 'sold_out' ? (
                    <span className="block w-full py-2.5 text-center rounded-xl bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-muted)]">
                      Sold Out
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        openOrderRequest({
                          orderType: item.id.includes('like-a-girl')
                            ? 'vinyl_preorder'
                            : 'merch_order',
                          itemId: item.id,
                          itemTitle: item.title,
                          priceLabel: item.priceLabel,
                        })
                      }
                      className="fx-tactile w-full py-2.5 px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <Disc3 className="w-3.5 h-3.5" />
                      <span>Order Official Edition</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
};
