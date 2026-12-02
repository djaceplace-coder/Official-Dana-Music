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
  const [digits, setDigits] = useState<string[]>(Array(PASSCODE_LENGTH).fill(''));
  const [showPasscode, setShowPasscode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const passcodeValue = digits.join('');

  const handleDigitChange = (index: number, raw: string) => {
    setError('');
    const numeric = raw.replace(/\D/g, '');
    if (!numeric) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    // Handle paste or multi-character input gracefully
    if (numeric.length > 1) {
      const next = [...digits];
      for (let i = 0; i < numeric.length && index + i < PASSCODE_LENGTH; i++) {
        next[index + i] = numeric[i];
      }
      setDigits(next);
      const nextFocus = Math.min(index + numeric.length, PASSCODE_LENGTH - 1);
      inputRefs.current[nextFocus]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = numeric[0];
    setDigits(next);
    if (index < PASSCODE_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < PASSCODE_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, PASSCODE_LENGTH);
    if (!pasted) return;
    const next = Array(PASSCODE_LENGTH).fill('');
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setDigits(next);
    setError('');
    const focusIdx = Math.min(pasted.length, PASSCODE_LENGTH - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleClear = () => {
    setDigits(Array(PASSCODE_LENGTH).fill(''));
    setError('');
    inputRefs.current[0]?.focus();
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!/^\d{8}$/.test(passcodeValue)) {
      setError('Please enter all 8 numeric digits to unlock the console.');
      return;
    }

    setLoading(true);
    try {
      await verifyAdminPasscode(passcodeValue);
      setDigits(Array(PASSCODE_LENGTH).fill(''));
      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Incorrect 8-digit passcode. Access denied.'
      );
      setDigits(Array(PASSCODE_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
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
              <label className="text-xs font-semibold text-stone-300">
                8-Digit Admin Passcode
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowPasscode((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] text-stone-400 hover:text-white transition-colors"
                >
                  {showPasscode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showPasscode ? 'Hide' : 'Show'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-[11px] text-stone-500 hover:text-stone-300 transition-colors"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid grid-cols-8 gap-1.5 sm:gap-2">
              {digits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  type={showPasscode ? 'text' : 'password'}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  maxLength={8}
                  aria-label={`Passcode digit ${idx + 1}`}
                  value={digit}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  onPaste={handlePaste}
                  autoFocus={idx === 0}
                  className="w-full h-12 text-center font-mono text-lg font-bold rounded-xl bg-[#1F1B18] border border-white/15 text-white focus:outline-none focus:border-[#e05a33] focus:ring-1 focus:ring-[#e05a33] transition-colors"
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || passcodeValue.length !== PASSCODE_LENGTH}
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
