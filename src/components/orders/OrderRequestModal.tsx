import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  MessageSquare,
  Package,
  ShieldCheck,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDatabase } from '../../context/DatabaseContext';
import { OrderRequest } from '../../types/database';

interface OrderRequestModalProps {
  navigate: (route: string) => void;
}

export const OrderRequestModal: React.FC<OrderRequestModalProps> = ({ navigate }) => {
  const { currentUser, memberProfile } = useAuth();
  const { orderModalPayload, closeOrderRequest, submitOrderRequest, cities } = useDatabase();

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [city, setCity] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [shippingAddress, setShippingAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [openChat, setOpenChat] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState<OrderRequest | null>(null);

  useEffect(() => {
    if (!orderModalPayload) {
      setSubmittedOrder(null);
      setError('');
      return;
    }

    setSubmittedOrder(null);
    setError('');
    setCustomerName(memberProfile?.displayName || currentUser?.displayName || '');
    setCustomerEmail(memberProfile?.email || currentUser?.email || '');
    setQuantity(orderModalPayload.defaultQuantity || 1);
    setNotes(orderModalPayload.defaultNotes || '');
    const defaultCity =
      orderModalPayload.city ||
      cities.find((c) => c.id === memberProfile?.cityId)?.name ||
      '';
    setCity(defaultCity);
    setOpenChat(true);
  }, [orderModalPayload, memberProfile, currentUser, cities]);

  if (!orderModalPayload) return null;

  const isPhysicalItem =
    orderModalPayload.orderType === 'merch_order' ||
    orderModalPayload.orderType === 'vinyl_preorder';

  const typeLabelMap: Record<OrderRequest['orderType'], string> = {
    ticket_order: 'Official Concert Ticket Reservation',
    vip_experience: 'VIP / Soundcheck Experience Request',
    vinyl_preorder: 'Vinyl Edition Pre-Order',
    merch_order: 'Official Edition Merchandise Order',
    offer_claim: 'Diary Club Partner Offer Claim',
    custom_request: 'Direct Management Request',
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!customerName.trim() || !customerEmail.trim()) {
      setError('Please enter your name and email address.');
      return;
    }
    if (isPhysicalItem && !shippingAddress.trim()) {
      setError('Please enter a delivery street address, postal code, and city/country.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitOrderRequest({
        orderType: orderModalPayload.orderType,
        itemId: orderModalPayload.itemId,
        itemTitle: orderModalPayload.itemTitle,
        quantity,
        priceLabel: orderModalPayload.priceLabel,
        city: city.trim() || undefined,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim() || undefined,
        shippingAddress: isPhysicalItem ? shippingAddress.trim() : undefined,
        notes: notes.trim() || undefined,
        openChat,
      });
      setSubmittedOrder(result.order);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not route your request right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={orderModalPayload.itemTitle}
    >
      <div className="w-full max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--bg-secondary)] shadow-2xl overflow-hidden my-8">
        <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between gap-4 bg-[var(--bg-elevated)]">
          <div className="flex items-center gap-2.5">
            {orderModalPayload.orderType === 'ticket_order' ||
            orderModalPayload.orderType === 'vip_experience' ? (
              <Ticket className="w-4 h-4 text-[var(--accent)]" />
            ) : orderModalPayload.orderType === 'offer_claim' ? (
              <Sparkles className="w-4 h-4 text-[var(--accent)]" />
            ) : (
              <Package className="w-4 h-4 text-[var(--accent)]" />
            )}
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--accent)] block">
                officialdanamusic.online Direct Fulfillment
              </span>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                {typeLabelMap[orderModalPayload.orderType]}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={closeOrderRequest}
            className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
            aria-label="Close order modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submittedOrder ? (
          <div className="p-6 sm:p-8 space-y-5">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  Request Routed to DANA Official Management
                </p>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Reference <strong className="font-mono text-[var(--accent)]">{submittedOrder.referenceCode}</strong>{' '}
                  has been logged directly in the Management Console for confirmation, e-pass/invoice issuance, and fulfillment.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Reference Code</span>
                <span className="font-mono font-bold text-[var(--accent)]">
                  {submittedOrder.referenceCode}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[var(--text-muted)]">Item / Reservation</span>
                <span className="font-semibold text-[var(--text-primary)] text-right">
                  {submittedOrder.itemTitle}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Quantity</span>
                <span className="font-mono text-[var(--text-primary)]">
                  x{submittedOrder.quantity}
                  {submittedOrder.priceLabel ? ` (${submittedOrder.priceLabel})` : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Status</span>
                <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 font-mono text-[10px] uppercase">
                  Pending Management Review
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={closeOrderRequest}
                className="px-4 py-2 rounded-lg border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Continue Exploring
              </button>
              {currentUser ? (
                <button
                  type="button"
                  onClick={() => {
                    closeOrderRequest();
                    navigate('/account');
                  }}
                  className="px-5 py-2 rounded-lg bg-[var(--accent)] text-[var(--bg-primary)] text-xs font-bold flex items-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Open Diary Hub &amp; Live Chat</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    closeOrderRequest();
                    navigate('/signin');
                  }}
                  className="px-5 py-2 rounded-lg bg-[var(--accent)] text-[var(--bg-primary)] text-xs font-bold"
                >
                  Sign In to Track Request
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border)] flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  {orderModalPayload.itemTitle}
                </h3>
                {orderModalPayload.city && (
                  <p className="text-xs text-[var(--text-muted)] flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[var(--accent)]" />
                    <span>{orderModalPayload.city}</span>
                  </p>
                )}
              </div>
              {orderModalPayload.priceLabel && (
                <span className="px-2.5 py-1 rounded bg-[var(--accent)]/15 text-[var(--accent)] font-mono text-xs font-bold shrink-0">
                  {orderModalPayload.priceLabel}
                </span>
              )}
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-primary)] border border-[var(--border)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Confirmation Email *
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-primary)] border border-[var(--border)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Quantity
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.min(20, Math.max(1, Number(e.target.value) || 1)))}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-primary)] border border-[var(--border)] text-[var(--text-primary)] font-mono focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  City / Region
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Bern, Zürich, Biel..."
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-primary)] border border-[var(--border)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Phone (Optional)
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+41 79 ..."
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-primary)] border border-[var(--border)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            {isPhysicalItem && (
              <div className="space-y-1 text-xs">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Shipping Address (Street, Postal Code, City &amp; Country) *
                </label>
                <input
                  type="text"
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Street No, 2502 Biel/Bienne, Switzerland"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-primary)] border border-[var(--border)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            )}

            <div className="space-y-1 text-xs">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Edition Size, Accessibility, or Delivery Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="T-shirt size, accessibility seating request, signed LP dedication note..."
                className="w-full px-3 py-2 rounded-lg bg-[var(--bg-primary)] border border-[var(--border)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] resize-none"
              />
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border)] cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={openChat}
                onChange={(e) => setOpenChat(e.target.checked)}
                className="mt-0.5 rounded border-[var(--border)]"
              />
              <span className="text-[var(--text-secondary)] leading-relaxed">
                Open a direct Management Desk conversation thread so official invoices, e-passes, and dispatch updates arrive live in your account.
              </span>
            </label>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)]">
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Processed directly by officialdanamusic.online</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={closeOrderRequest}
                  className="px-4 py-2 rounded-lg border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-lg bg-[var(--accent)] text-[var(--bg-primary)] text-xs font-bold hover:opacity-90 disabled:opacity-50"
                >
                  {submitting ? 'Routing Request...' : 'Submit Official Request'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
