import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Send } from 'lucide-react';
import { useDatabase } from '../context/DatabaseContext';
import { SEOHead } from '../components/common/SEOHead';
import { InquiryCategory } from '../types/database';

export const ContactPage: React.FC = () => {
  const { submitInquiry } = useDatabase();
  const [category, setCategory] = useState<InquiryCategory>('fans');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [outlet, setOutlet] = useState('');
  const [venueName, setVenueName] = useState('');
  const [proposedDate, setProposedDate] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please complete your name, email address, and message.');
      return;
    }
    setSubmitting(true);
    try {
      await submitInquiry({
        category,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        city: city.trim() || undefined,
        outlet: outlet.trim() || undefined,
        venueName: venueName.trim() || undefined,
        proposedDate: proposedDate.trim() || undefined,
        message: message.trim(),
      });
      setSubmitted(true);
      setName('');
      setEmail('');
      setCity('');
      setOutlet('');
      setVenueName('');
      setProposedDate('');
      setMessage('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to send inquiry right now. Please try again shortly.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-10 pb-16 max-w-4xl mx-auto">
      <SEOHead
        title="Contact, Press & Booking — DANA Official"
        description="Contact DANA Official Management for fan support, Swiss & European festival booking, songwriting sessions, and press inquiries on officialdanamusic.online."
        canonicalPath="/contact"
      />

      <section className="space-y-2 border-b border-[var(--border-subtle)] pb-6">
        <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
          officialdanamusic.online · Direct Routing
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[var(--text-primary)]">
          Contact &amp; Booking Desk
        </h1>
        <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
          Reach DANA&rsquo;s management team for Diary Club support, Swiss &amp; German concert
          bookings, songwriting/sync inquiries, or editorial interviews.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-4">
          <div className="p-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-3">
            <Mail className="w-4 h-4 text-[var(--accent)]" />
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Direct Management Desk
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Every message submitted through officialdanamusic.online is logged and routed directly to
              the DANA Official Management Console by category.
            </p>
            <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
              <div>
                <p className="font-mono uppercase text-[10px] text-[var(--accent)]">
                  Fan &amp; Diary Club
                </p>
                <p>Account support, vinyl pre-orders &amp; city hub notifications.</p>
              </div>
              <div>
                <p className="font-mono uppercase text-[10px] text-[var(--accent)]">
                  Press &amp; Radio
                </p>
                <p>Editorial features, EPK access &amp; Swiss/EU broadcast interviews.</p>
              </div>
              <div>
                <p className="font-mono uppercase text-[10px] text-[var(--accent)]">
                  Booking &amp; Sync
                </p>
                <p>Festival billing, Swiss/German club routing &amp; co-writing inquiries.</p>
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-2">
            <MapPin className="w-4 h-4 text-[var(--accent)]" />
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Home Base &amp; Label
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Biel/Bienne &amp; Zurich, Switzerland
              <br />
              Recorded with Mouthwatering Records · Bern
            </p>
          </div>
        </div>

        <div className="lg:col-span-8">
          {submitted ? (
            <div className="p-8 rounded-2xl border border-emerald-500/30 bg-[var(--bg-secondary)] text-center space-y-4">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                Message Received
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                Thank you for reaching out to DANA Official Management. Our team reviews every
                inquiry and responds directly to the email provided.
              </p>
              <button
                onClick={() => setSubmitted(false)}
                className="px-4 py-2 rounded-lg border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)]"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="p-6 sm:p-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-5"
            >
              {/* Category Selector */}
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'fans', label: 'Fan / Diary Club' },
                    { id: 'press', label: 'Press & Radio' },
                    { id: 'booking', label: 'Booking & Sync' },
                  ] as const
                ).map((cat) => (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() => setCategory(cat.id)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold transition-colors ${
                      category === cat.id
                        ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--text-primary)]">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--text-primary)]">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.ch"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              {category === 'press' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--text-primary)]">
                    Publication / Radio Station
                  </label>
                  <input
                    type="text"
                    value={outlet}
                    onChange={(e) => setOutlet(e.target.value)}
                    placeholder="e.g. SRF 3, RTS Couleur 3, Musikexpress"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              )}

              {category === 'booking' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[var(--text-primary)]">
                      Venue or Festival
                    </label>
                    <input
                      type="text"
                      value={venueName}
                      onChange={(e) => setVenueName(e.target.value)}
                      placeholder="Venue / Festival name"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[var(--text-primary)]">
                      Proposed Date / City
                    </label>
                    <input
                      type="text"
                      value={proposedDate}
                      onChange={(e) => setProposedDate(e.target.value)}
                      placeholder="e.g. Summer 2027 · Basel"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  City / Country (Optional)
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Zurich, Switzerland"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--text-primary)]">
                  Message *
                </label>
                <textarea
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share details about your request..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="fx-tactile w-full py-3 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Sending...' : 'Send to DANA Management'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
