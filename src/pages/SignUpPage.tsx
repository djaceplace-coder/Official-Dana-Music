import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDatabase } from '../context/DatabaseContext';
import { SEOHead } from '../components/common/SEOHead';

interface SignUpPageProps {
  navigate: (route: string) => void;
}

export const SignUpPage: React.FC<SignUpPageProps> = ({ navigate }) => {
  const { signUp, lastFirebaseError, clearLastFirebaseError } = useAuth();
  const { cities } = useDatabase();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [cityId, setCityId] = useState(cities[0]?.id || 'city-biel-bienne-be');
  const [selectedSegments, setSelectedSegments] = useState<string[]>([
    'diary_club',
    'swiss_tour_fan',
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const segmentOptions = [
    { id: 'diary_club', label: 'Diary Club Core' },
    { id: 'swiss_tour_fan', label: 'Swiss & DE Tour Alerts' },
    { id: 'tiktok_community', label: 'Bedroom Demo Drops' },
    { id: 'vinyl_collector', label: 'Vinyl & Zine Drops' },
  ];

  const toggleSegment = (id: string) => {
    setSelectedSegments((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;
  const passwordMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    clearLastFirebaseError();

    if (!displayName.trim()) {
      setError('Please enter your name for your Diary Club member pass.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter your confirmation password.');
      return;
    }

    setLoading(true);
    try {
      await signUp(
        email.trim(),
        password,
        displayName.trim(),
        cityId,
        selectedSegments.length > 0 ? selectedSegments : ['diary_club'],
        rememberMe
      );
      navigate('/account');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not create your account. Please verify your details and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const displayError = error || (lastFirebaseError ? lastFirebaseError.message : '');

  return (
    <div className="max-w-lg mx-auto py-8 pb-20 space-y-6">
      <SEOHead
        title="Join the Diary Club — DANA Official"
        description="Create your free DANA Diary Club account on officialdanamusic.online with any email address for instant access to tour presales and vinyl drops."
        canonicalPath="/signup"
      />

      <div className="p-6 sm:p-8 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] shadow-xl space-y-6">
        <div className="space-y-2 text-center">
          <div className="w-11 h-11 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center mx-auto">
            <Sparkles className="w-5 h-5" />
          </div>
          <h1 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
            Join the Diary Club
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Create your free DANA member pass using any email and password — instant login with no
            email verification step required.
          </p>
        </div>

        {displayError && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{displayError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Full Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="signup-name"
              className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5"
            >
              <User className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Full Name / Display Name *</span>
            </label>
            <input
              id="signup-name"
              type="text"
              required
              autoComplete="name"
              maxLength={100}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Elena Meier"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label
              htmlFor="signup-email"
              className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Email Address *</span>
            </label>
            <input
              id="signup-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          {/* Password & Confirm Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="signup-password"
                className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Password *</span>
              </label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="signup-confirm-password"
                className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Confirm Password *</span>
              </label>
              <div className="relative">
                <input
                  id="signup-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className={`w-full pl-3.5 pr-10 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border text-[var(--text-primary)] focus:outline-none ${
                    passwordMismatch
                      ? 'border-red-500/70 focus:border-red-500'
                      : passwordsMatch
                      ? 'border-emerald-500/70 focus:border-emerald-500'
                      : 'border-[var(--border-subtle)] focus:border-[var(--accent)]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  title={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {passwordMismatch && (
            <p className="text-[11px] text-red-400">Passwords do not match yet.</p>
          )}
          {passwordsMatch && (
            <p className="text-[11px] text-emerald-400 inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Passwords match</span>
            </p>
          )}

          {/* Home City Hub */}
          <div className="space-y-1.5">
            <label
              htmlFor="signup-city"
              className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5"
            >
              <MapPin className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Preferred City Hub</span>
            </label>
            <select
              id="signup-city"
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            >
              {cities
                .filter((c) => c.enabled)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}, {c.state} ({c.country})
                  </option>
                ))}
            </select>
          </div>

          {/* Interests */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              What should we alert you about?
            </p>
            <div className="grid grid-cols-2 gap-2">
              {segmentOptions.map((seg) => {
                const active = selectedSegments.includes(seg.id);
                return (
                  <button
                    type="button"
                    key={seg.id}
                    onClick={() => toggleSegment(seg.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold text-left border transition-colors ${
                      active
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {seg.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Remember Me */}
          <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer select-none pt-1">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded accent-[var(--accent)]"
            />
            <span>Remember me on this device</span>
          </label>

          <button
            type="submit"
            disabled={loading || passwordMismatch}
            className="fx-tactile w-full py-3.5 px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>{loading ? 'Creating Diary Club Account...' : 'Create Free Account'}</span>
          </button>
        </form>

        <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Firebase Secured Auth</span>
          </span>
          <button
            onClick={() => navigate('/signin')}
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            Already a member? Sign in
          </button>
        </div>
      </div>
    </div>
  );
};
