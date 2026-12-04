import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  LifeBuoy,
  Lock,
  RefreshCw,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import { PreviewCookieBlockedError, useAuth } from '../../context/AuthContext';
import { ARTIST_MEDIA } from '../../data/artist-media';

interface AdminLoginPageProps {
  onSuccess: () => void;
  onReturnToSite: () => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({
  onSuccess,
  onReturnToSite,
}) => {
  const {
    adminLockEnabled,
    adminHasRecoveryWord,
    lastFirebaseError,
    openAdminIfUnlocked,
    unlockAdminWithPassword,
    recoverAdminWithWord,
  } = useAuth();

  const [mode, setMode] = useState<'unlock' | 'recover'>('unlock');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Recovery flow state
  const [recoveryWord, setRecoveryWord] = useState('');
  const [recoveryAction, setRecoveryAction] = useState<'reset_password' | 'disable_lock'>(
    'reset_password'
  );
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newRecoveryWord, setNewRecoveryWord] = useState('');
  const [showRecoveryInputs, setShowRecoveryInputs] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cookieBlocked, setCookieBlocked] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleEnterUnlockedConsole = async () => {
    setError('');
    setLoading(true);
    try {
      const opened = await openAdminIfUnlocked();
      if (opened) {
        onSuccess();
      } else {
        setError('Passcode protection is active. Please enter your admin passcode.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setCookieBlocked(false);

    if (password.length < 4) {
      setError('Please enter your admin passcode (at least 4 characters).');
      inputRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      await unlockAdminWithPassword(password);
      setPassword('');
      onSuccess();
    } catch (err) {
      if (err instanceof PreviewCookieBlockedError) {
        setCookieBlocked(true);
      }
      setError(
        err instanceof Error ? err.message : 'Incorrect admin passcode. Access denied.'
      );
      inputRef.current?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleRecover = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setCookieBlocked(false);

    if (recoveryWord.trim().length < 3) {
      setError('Please enter your recovery phrase.');
      return;
    }
    if (recoveryAction === 'reset_password') {
      if (newPassword.length < 4 || newPassword.length > 64) {
        setError('New passcode must be between 4 and 64 characters.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setError('New passcode and confirmation do not match.');
        return;
      }
      if (newRecoveryWord.trim().length > 0 && newRecoveryWord.trim().length < 3) {
        setError('New recovery phrase must be at least 3 characters (or leave blank to keep existing).');
        return;
      }
    }

    setLoading(true);
    try {
      await recoverAdminWithWord(
        recoveryWord,
        recoveryAction,
        recoveryAction === 'reset_password' ? newPassword : undefined,
        recoveryAction === 'reset_password' ? confirmPassword : undefined,
        recoveryAction === 'reset_password' && newRecoveryWord.trim()
          ? newRecoveryWord.trim()
          : undefined
      );
      setRecoveryWord('');
      setNewPassword('');
      setConfirmPassword('');
      setNewRecoveryWord('');
      onSuccess();
    } catch (err) {
      if (err instanceof PreviewCookieBlockedError) {
        setCookieBlocked(true);
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Recovery phrase did not match. Check spelling and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0c0a09] text-[#f7f3ec] flex items-center justify-center p-4 relative overflow-hidden">
      <img
        src={ARTIST_MEDIA.heroEditorial}
        alt="DANA Management Portal background"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0c0a09] via-[#0c0a09]/90 to-[#0c0a09]/80 pointer-events-none" />

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-white/10 bg-[#151210]/95 backdrop-blur-xl p-7 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onReturnToSite}
            className="inline-flex items-center gap-1.5 text-xs text-stone-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Site</span>
          </button>
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#e05a33] font-semibold">
            {mode === 'recover'
              ? 'Passcode Recovery'
              : adminLockEnabled
              ? 'Passcode Protected'
              : 'Passcode Lock OFF'}
          </span>
        </div>

        <div className="space-y-2">
          <div className="w-11 h-11 rounded-xl bg-[#e05a33]/15 text-[#e05a33] flex items-center justify-center">
            {mode === 'unlock' ? (
              <KeyRound className="w-5 h-5" />
            ) : (
              <LifeBuoy className="w-5 h-5" />
            )}
          </div>
          <h1 className="font-display text-2xl font-semibold text-white">
            {mode === 'unlock' ? 'DANA Management Console' : 'Recover Admin Access'}
          </h1>
          <p className="text-xs text-stone-400 leading-relaxed">
            {mode === 'recover'
              ? 'Enter your saved recovery phrase to set a new admin passcode or turn off passcode protection.'
              : adminLockEnabled
              ? 'Enter your admin passcode to unlock the officialdanamusic.online operations console.'
              : 'Passcode lock is currently OFF. Enter the console directly and configure a passcode anytime inside Site Settings.'}
          </p>
        </div>

        {(error || lastFirebaseError) && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 space-y-2.5">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{error || lastFirebaseError?.message}</p>
            </div>
            {cookieBlocked && (
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white font-medium transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Preview Session</span>
                </button>
                <a
                  href={typeof window !== 'undefined' ? window.location.href : '/admin'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#e05a33] hover:bg-[#ee6f49] text-white font-medium transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open in New Tab</span>
                </a>
              </div>
            )}
          </div>
        )}

        {mode === 'unlock' ? (
          adminLockEnabled ? (
            <form onSubmit={handleUnlock} className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="admin-password-input"
                    className="text-xs font-semibold text-stone-300"
                  >
                    Admin Console Passcode
                  </label>
                  {password.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setPassword('');
                        setError('');
                        inputRef.current?.focus();
                      }}
                      className="text-[11px] text-stone-500 hover:text-stone-300 transition-colors"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="relative">
                  <input
                    ref={inputRef}
                    id="admin-password-input"
                    name="dana-admin-unlock"
                    type="text"
                    autoComplete="off"
                    data-lpignore="true"
                    data-form-type="other"
                    spellCheck={false}
                    maxLength={64}
                    placeholder="Enter your admin passcode"
                    value={password}
                    onChange={(e) => {
                      setError('');
                      setCookieBlocked(false);
                      setPassword(e.target.value);
                    }}
                    autoFocus
                    className={`w-full h-12 pl-4 pr-12 text-sm font-mono rounded-xl bg-[#1F1B18] border border-white/15 text-white placeholder:text-stone-500 focus:outline-none focus:border-[#e05a33] focus:ring-1 focus:ring-[#e05a33] transition-colors ${
                      !showPassword && password.length > 0 ? 'passcode-masked' : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide passcode' : 'Show passcode'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-stone-400 hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || password.length < 4}
                className="w-full py-3.5 px-4 rounded-xl bg-[#e05a33] hover:bg-[#ee6f49] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <Lock className="w-4 h-4" />
                <span>{loading ? 'Verifying Passcode...' : 'Unlock Management Console'}</span>
              </button>

              {adminHasRecoveryWord && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setCookieBlocked(false);
                      setMode('recover');
                    }}
                    className="text-xs text-stone-400 hover:text-[#e05a33] underline-offset-4 hover:underline transition-colors"
                  >
                    Forgot passcode? Recover with your recovery phrase
                  </button>
                </div>
              )}
            </form>
          ) : (
            <div className="space-y-4">
              <button
                type="button"
                disabled={loading}
                onClick={handleEnterUnlockedConsole}
                className="w-full py-3.5 px-4 rounded-xl bg-[#e05a33] hover:bg-[#ee6f49] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <Unlock className="w-4 h-4" />
                <span>{loading ? 'Opening Console...' : 'Enter Management Console'}</span>
              </button>
            </div>
          )
        ) : (
          <form onSubmit={handleRecover} className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="admin-recovery-word"
                  className="text-xs font-semibold text-stone-300"
                >
                  Recovery Phrase *
                </label>
                <button
                  type="button"
                  onClick={() => setShowRecoveryInputs((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] text-stone-400 hover:text-white"
                >
                  {showRecoveryInputs ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                  <span>{showRecoveryInputs ? 'Hide' : 'Show'}</span>
                </button>
              </div>
              <input
                id="admin-recovery-word"
                name="dana-recovery-word"
                type="text"
                autoComplete="off"
                data-lpignore="true"
                required
                placeholder="Enter your secret recovery phrase"
                value={recoveryWord}
                onChange={(e) => {
                  setError('');
                  setRecoveryWord(e.target.value);
                }}
                autoFocus
                className={`w-full h-11 px-3.5 text-sm font-mono rounded-xl bg-[#1F1B18] border border-white/15 text-white placeholder:text-stone-500 focus:outline-none focus:border-[#e05a33] ${
                  !showRecoveryInputs && recoveryWord.length > 0 ? 'passcode-masked' : ''
                }`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setRecoveryAction('reset_password')}
                className={`py-2 px-3 rounded-lg border font-medium transition-colors ${
                  recoveryAction === 'reset_password'
                    ? 'border-[#e05a33] bg-[#e05a33]/15 text-white'
                    : 'border-white/10 bg-[#1F1B18] text-stone-400 hover:text-white'
                }`}
              >
                Set New Passcode
              </button>
              <button
                type="button"
                onClick={() => setRecoveryAction('disable_lock')}
                className={`py-2 px-3 rounded-lg border font-medium transition-colors ${
                  recoveryAction === 'disable_lock'
                    ? 'border-[#e05a33] bg-[#e05a33]/15 text-white'
                    : 'border-white/10 bg-[#1F1B18] text-stone-400 hover:text-white'
                }`}
              >
                Turn Lock OFF
              </button>
            </div>

            {recoveryAction === 'reset_password' && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs text-stone-300">New Passcode (4+ chars) *</label>
                  <input
                    type="text"
                    autoComplete="off"
                    data-lpignore="true"
                    required
                    maxLength={64}
                    placeholder="Enter new passcode"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={`w-full h-11 px-3.5 text-sm font-mono rounded-xl bg-[#1F1B18] border border-white/15 text-white placeholder:text-stone-500 focus:outline-none focus:border-[#e05a33] ${
                      !showRecoveryInputs && newPassword.length > 0 ? 'passcode-masked' : ''
                    }`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-stone-300">Confirm New Passcode *</label>
                  <input
                    type="text"
                    autoComplete="off"
                    data-lpignore="true"
                    required
                    maxLength={64}
                    placeholder="Repeat new passcode"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`w-full h-11 px-3.5 text-sm font-mono rounded-xl bg-[#1F1B18] border border-white/15 text-white placeholder:text-stone-500 focus:outline-none focus:border-[#e05a33] ${
                      !showRecoveryInputs && confirmPassword.length > 0 ? 'passcode-masked' : ''
                    }`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-stone-300">
                    New Recovery Phrase (optional — leave blank to keep current)
                  </label>
                  <input
                    type="text"
                    autoComplete="off"
                    data-lpignore="true"
                    maxLength={128}
                    placeholder="Optional replacement recovery phrase"
                    value={newRecoveryWord}
                    onChange={(e) => setNewRecoveryWord(e.target.value)}
                    className={`w-full h-11 px-3.5 text-sm font-mono rounded-xl bg-[#1F1B18] border border-white/15 text-white placeholder:text-stone-500 focus:outline-none focus:border-[#e05a33] ${
                      !showRecoveryInputs && newRecoveryWord.length > 0 ? 'passcode-masked' : ''
                    }`}
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl bg-[#e05a33] hover:bg-[#ee6f49] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <Unlock className="w-4 h-4" />
              <span>
                {loading
                  ? 'Verifying Recovery Phrase...'
                  : recoveryAction === 'disable_lock'
                  ? 'Disable Passcode Lock & Enter'
                  : 'Reset Passcode & Unlock'}
              </span>
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMode('unlock');
                }}
                className="text-xs text-stone-400 hover:text-white transition-colors"
              >
                &larr; Back to Passcode Unlock
              </button>
            </div>
          </form>
        )}

        <div className="pt-3 border-t border-white/10 flex items-center justify-center gap-1.5 text-[11px] text-stone-500">
          <ShieldCheck className="w-3.5 h-3.5 text-[#e05a33]" />
          <span>Passcode-Protected Management · officialdanamusic.online</span>
        </div>
      </div>
    </div>
  );
};
