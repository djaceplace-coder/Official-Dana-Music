import React, { useRef, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ARTIST_MEDIA } from '../../data/artist-media';

interface AdminLoginPageProps {
  onSuccess: () => void;
  onReturnToSite: () => void;
}

const PASSCODE_LENGTH = 8;

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({
  onSuccess,
  onReturnToSite,
}) => {
  const { verifyAdminPasscode } = useAuth();
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handlePasscodeChange = (raw: string) => {
    setError('');
    const digitsOnly = raw.replace(/\D/g, '').slice(0, PASSCODE_LENGTH);
    setPasscode(digitsOnly);
  };

  const handleClear = () => {
    setPasscode('');
    setError('');
    inputRef.current?.focus();
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!/^\d{8}$/.test(passcode)) {
      setError('Please enter all 8 numeric digits to unlock the console.');
      inputRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      await verifyAdminPasscode(passcode);
      setPasscode('');
      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Incorrect 8-digit passcode. Access denied.'
      );
      inputRef.current?.focus();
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
            8-Digit Vault Lock
          </span>
        </div>

        <div className="space-y-2">
          <div className="w-11 h-11 rounded-xl bg-[#e05a33]/15 text-[#e05a33] flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-white">
            DANA Management Console
          </h1>
          <p className="text-xs text-stone-400 leading-relaxed">
            Enter your 8-digit management passcode to unlock discography, tour operations, Diary
            Club accounts, and direct messages on{' '}
            <span className="font-mono text-stone-200">officialdanamusic.online</span>.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleUnlock} className="space-y-5">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="admin-passcode-input"
                className="text-xs font-semibold text-stone-300"
              >
                8-Digit Admin Passcode
              </label>
              <div className="flex items-center gap-3">
                <span className="font-mono text-[11px] text-stone-400">
                  {passcode.length} / {PASSCODE_LENGTH}
                </span>
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-[11px] text-stone-500 hover:text-stone-300 transition-colors"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="relative">
              <input
                ref={inputRef}
                id="admin-passcode-input"
                name="dana-vault-passcode"
                type={showPasscode ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="new-password"
                data-lpignore="true"
                data-form-type="other"
                spellCheck={false}
                maxLength={PASSCODE_LENGTH}
                aria-label="8-digit admin passcode"
                placeholder="••••••••"
                value={passcode}
                onChange={(e) => handlePasscodeChange(e.target.value)}
                onPaste={(e) => {
                  e.preventDefault();
                  const pasted = e.clipboardData.getData('text');
                  handlePasscodeChange(pasted);
                }}
                autoFocus
                className="w-full h-13 pl-4 pr-12 text-center font-mono text-xl font-bold tracking-[0.45em] rounded-xl bg-[#1F1B18] border border-white/15 text-white placeholder:text-stone-600 focus:outline-none focus:border-[#e05a33] focus:ring-1 focus:ring-[#e05a33] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPasscode((prev) => !prev)}
                aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                title={showPasscode ? 'Hide passcode' : 'Show passcode'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-stone-400 hover:text-white transition-colors"
              >
                {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || passcode.length !== PASSCODE_LENGTH}
            className="w-full py-3.5 px-4 rounded-xl bg-[#e05a33] hover:bg-[#ee6f49] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <Lock className="w-4 h-4" />
            <span>{loading ? 'Verifying Passcode...' : 'Unlock Management Console'}</span>
          </button>
        </form>

        <div className="pt-3 border-t border-white/10 flex items-center justify-center gap-1.5 text-[11px] text-stone-500">
          <ShieldCheck className="w-3.5 h-3.5 text-[#e05a33]" />
          <span>Server-Verified Passcode Lock · officialdanamusic.online</span>
        </div>
      </div>
    </div>
  );
};
