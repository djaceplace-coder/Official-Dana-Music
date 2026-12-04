import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SEOHead } from '../components/common/SEOHead';

interface SignInPageProps {
  navigate: (route: string) => void;
}

export const SignInPage: React.FC<SignInPageProps> = ({ navigate }) => {
  const {
    signIn,
    sendPasswordReset,
    rememberedEmail,
    lastFirebaseError,
    clearLastFirebaseError,
  } = useAuth();
  const [email, setEmail] = useState(rememberedEmail || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (rememberedEmail && !email) {
      setEmail(rememberedEmail);
    }
  }, [rememberedEmail, email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetSent('');
    clearLastFirebaseError();

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (resetMode) {
      setLoading(true);
      try {
        await sendPasswordReset(cleanEmail);
        setResetSent(
          `Password reset link sent to ${cleanEmail}. Check your inbox and spam folder.`
        );
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not send reset email. Please check your email address.'
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setLoading(true);
    try {
      await signIn(cleanEmail, password, rememberMe);
      navigate('/account');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not sign in. Please check your email and password.'
      );
    } finally {
      setLoading(false);
    }
  };

  const displayError = error || (lastFirebaseError ? lastFirebaseError.message : '');

  return (
    <div className="max-w-md mx-auto py-12 pb-20">
      <SEOHead
        title="Member Sign In — DANA Diary Club"
        description="Sign into your DANA Diary Club hub on officialdanamusic.online using your email and password."
        canonicalPath="/signin"
      />

      <div className="p-6 sm:p-8 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center mx-auto">
            {resetMode ? <KeyRound className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          </div>
          <h1 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
            {resetMode ? 'Reset Your Password' : 'Diary Club Sign In'}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            {resetMode
              ? 'Enter your email address to receive a password reset link.'
              : 'Sign in with your email and password to open your DANA member pass, tour alerts, and user settings.'}
          </p>
        </div>

        {displayError && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{displayError}</span>
          </div>
        )}

        {resetSent && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{resetSent}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="signin-email"
              className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Email Address</span>
            </label>
            <input
              id="signin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          {!resetMode && (
            <>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="signin-password"
                    className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5"
                  >
                    <Lock className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>Password</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setResetSent('');
                      clearLastFirebaseError();
                      setResetMode(true);
                    }}
                    className="text-[11px] text-[var(--accent)] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="signin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-3.5 pr-11 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded accent-[var(--accent)]"
                  />
                  <span>Remember me on this device</span>
                </label>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="fx-tactile w-full py-3.5 px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {resetMode ? <KeyRound className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            <span>
              {loading
                ? resetMode
                  ? 'Sending Reset Email...'
                  : 'Signing In...'
                : resetMode
                ? 'Send Password Reset Link'
                : 'Sign In'}
            </span>
          </button>

          {resetMode && (
            <button
              type="button"
              onClick={() => {
                setError('');
                setResetSent('');
                clearLastFirebaseError();
                setResetMode(false);
              }}
              className="w-full py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              &larr; Back to Sign In
            </button>
          )}
        </form>

        <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Firebase Secured Auth</span>
          </span>
          <button
            onClick={() => navigate('/signup')}
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            New here? Join free
          </button>
        </div>
      </div>
    </div>
  );
};
