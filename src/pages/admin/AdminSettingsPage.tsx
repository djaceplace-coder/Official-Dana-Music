import React, { useState, useEffect } from 'react';
import { useDatabase } from '../../context/DatabaseContext';
import { useAuth } from '../../context/AuthContext';
import {
  Settings,
  RefreshCw,
  CheckCircle2,
  ShieldAlert,
  Globe,
  Save,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react';

export const AdminSettingsPage: React.FC = () => {
  const { siteSettings, updateSiteSettings, syncSeedDataToFirestore } = useDatabase();
  const { changeAdminPasscode, adminPasscodeUpdatedAt } = useAuth();
  const [form, setForm] = useState(siteSettings);
  const [saved, setSaved] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncedDone, setSyncedDone] = useState(false);

  // Change 8-digit Admin Passcode state
  const [currentPasscode, setCurrentPasscode] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showCodes, setShowCodes] = useState(false);
  const [passcodeSaving, setPasscodeSaving] = useState(false);
  const [passcodeError, setPasscodeError] = useState('');
  const [passcodeSuccess, setPasscodeSuccess] = useState('');

  useEffect(() => {
    setForm(siteSettings);
  }, [siteSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSiteSettings({
      ...form,
      updatedAt: new Date().toISOString(),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleResync = async () => {
    setSyncing(true);
    try {
      await syncSeedDataToFirestore();
      setSyncedDone(true);
      setTimeout(() => setSyncedDone(false), 4000);
    } finally {
      setSyncing(false);
    }
  };

  const handlePasscodeChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasscodeError('');
    setPasscodeSuccess('');

    if (!/^\d{8}$/.test(currentPasscode)) {
      setPasscodeError('Current passcode must be exactly 8 numeric digits.');
      return;
    }
    if (!/^\d{8}$/.test(newPasscode)) {
      setPasscodeError('New passcode must be exactly 8 numeric digits (0–9).');
      return;
    }
    if (newPasscode !== confirmPasscode) {
      setPasscodeError('New passcode and confirmation passcode do not match.');
      return;
    }
    if (newPasscode === currentPasscode) {
      setPasscodeError('New passcode must be different from your current passcode.');
      return;
    }

    setPasscodeSaving(true);
    try {
      await changeAdminPasscode(currentPasscode, newPasscode, confirmPasscode);
      setCurrentPasscode('');
      setNewPasscode('');
      setConfirmPasscode('');
      setPasscodeSuccess('8-digit admin passcode updated and active immediately.');
      setTimeout(() => setPasscodeSuccess(''), 5000);
    } catch (err) {
      setPasscodeError(
        err instanceof Error ? err.message : 'Unable to update admin passcode.'
      );
    } finally {
      setPasscodeSaving(false);
    }
  };

  const sanitizeDigits = (val: string) => val.replace(/\D/g, '').slice(0, 8);

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2A2E3D] pb-4">
        <div>
          <h1 className="text-xl font-bold text-white">Global Site Settings &amp; Security Controls</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Manage officialdanamusic.online operational policies, 8-digit admin passcode lock,
            streaming endpoints, and DANA Firestore catalog sync.
          </p>
        </div>
        {saved && (
          <span className="px-3 py-1.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono text-xs flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Settings Saved
          </span>
        )}
      </div>

      {/* 8-Digit Admin Passcode Rotation */}
      <form
        onSubmit={handlePasscodeChange}
        className="bg-[#14161D] border border-amber-500/30 rounded-xl p-6 space-y-4 text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2A2E3D] pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              Change 8-Digit Admin Passcode
            </h2>
          </div>
          <div className="flex items-center gap-3">
            {adminPasscodeUpdatedAt && (
              <span className="font-mono text-[10px] text-gray-400">
                Updated: {new Date(adminPasscodeUpdatedAt).toLocaleDateString()}
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowCodes((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[11px] text-gray-300 hover:text-amber-400"
            >
              {showCodes ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showCodes ? 'Hide Digits' : 'Show Digits'}</span>
            </button>
          </div>
        </div>

        <p className="text-gray-400 leading-relaxed">
          Rotate the 8-digit numeric passcode required to unlock the DANA Management Console. The
          passcode is verified exclusively on the server and never exposed on the frontend.
        </p>

        {passcodeError && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400">
            {passcodeError}
          </div>
        )}
        {passcodeSuccess && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{passcodeSuccess}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-gray-400">Current 8-Digit Passcode *</label>
            <input
              type={showCodes ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={8}
              required
              autoComplete="off"
              value={currentPasscode}
              onChange={(e) => setCurrentPasscode(sanitizeDigits(e.target.value))}
              placeholder="8 digits"
              className="w-full bg-[#1F222E] border border-[#2A2E3D] rounded px-3 py-2 text-white font-mono tracking-widest focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="space-y-1">
            <label className="text-gray-400">New 8-Digit Passcode *</label>
            <input
              type={showCodes ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={8}
              required
              autoComplete="new-password"
              value={newPasscode}
              onChange={(e) => setNewPasscode(sanitizeDigits(e.target.value))}
              placeholder="8 digits"
              className="w-full bg-[#1F222E] border border-[#2A2E3D] rounded px-3 py-2 text-white font-mono tracking-widest focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="space-y-1">
            <label className="text-gray-400">Confirm New Passcode *</label>
            <input
              type={showCodes ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={8}
              required
              autoComplete="new-password"
              value={confirmPasscode}
              onChange={(e) => setConfirmPasscode(sanitizeDigits(e.target.value))}
              placeholder="Repeat 8 digits"
              className="w-full bg-[#1F222E] border border-[#2A2E3D] rounded px-3 py-2 text-white font-mono tracking-widest focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={passcodeSaving}
            className="px-4 py-2 rounded bg-amber-500 text-black font-bold hover:bg-amber-400 transition-colors flex items-center gap-1.5 disabled:opacity-50"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{passcodeSaving ? 'Updating Passcode...' : 'Update 8-Digit Passcode'}</span>
          </button>
        </div>
      </form>

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        <div className="bg-[#14161D] border border-[#2A2E3D] rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-[#2A2E3D] pb-3">
            <Settings className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              Operational Policies &amp; Modes
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="p-4 rounded-lg bg-[#1F222E] border border-[#2A2E3D] flex items-start justify-between gap-4 cursor-pointer">
              <div>
                <span className="font-bold text-white block mb-1">Public Maintenance Mode</span>
                <p className="text-gray-400 leading-relaxed">
                  When enabled, public visitors see a scheduled update screen while authorized
                  admins retain full console access.
                </p>
              </div>
              <input
                type="checkbox"
                checked={form.maintenanceMode}
                onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
                className="mt-1 accent-amber-500 w-4 h-4"
              />
            </label>

            <label className="p-4 rounded-lg bg-[#1F222E] border border-[#2A2E3D] flex items-start justify-between gap-4 cursor-pointer">
              <div>
                <span className="font-bold text-white block mb-1">Diary Club Naming Approved</span>
                <p className="text-gray-400 leading-relaxed">
                  Confirms official fan club naming sign-off by DANA Official Management.
                </p>
              </div>
              <input
                type="checkbox"
                checked={form.communityNameApproved}
                onChange={(e) => setForm({ ...form, communityNameApproved: e.target.checked })}
                className="mt-1 accent-amber-500 w-4 h-4"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-gray-400">Default Platform Language</label>
              <input
                type="text"
                value={form.defaultLanguage}
                onChange={(e) => setForm({ ...form, defaultLanguage: e.target.value })}
                className="w-full bg-[#1F222E] border border-[#2A2E3D] rounded px-3 py-2 text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-gray-400">Footer Copyright &amp; Attribution Text</label>
              <input
                type="text"
                value={form.footerText}
                onChange={(e) => setForm({ ...form, footerText: e.target.value })}
                className="w-full bg-[#1F222E] border border-[#2A2E3D] rounded px-3 py-2 text-white"
              />
            </div>
          </div>
        </div>

        <div className="bg-[#14161D] border border-[#2A2E3D] rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-[#2A2E3D] pb-3">
            <Globe className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              Official Streaming &amp; Social Endpoints
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(['spotify', 'appleMusic', 'youtube', 'tidal', 'deezer', 'amazonMusic'] as const).map((key) => (
              <div key={key} className="space-y-1">
                <label className="text-gray-400 uppercase font-mono text-[10px]">{key} URL</label>
                <input
                  type="url"
                  value={form.socialLinks?.[key] || ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      socialLinks: {
                        ...form.socialLinks,
                        [key]: e.target.value,
                      },
                    })
                  }
                  className="w-full bg-[#1F222E] border border-[#2A2E3D] rounded px-3 py-2 text-white"
                />
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[#2A2E3D] flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded bg-amber-500 text-black font-bold hover:bg-amber-400 transition-colors flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> Save Global Settings
            </button>
          </div>
        </div>
      </form>

      <div className="bg-[#14161D] border border-[#2A2E3D] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-bold text-white uppercase">
              DANA Catalog &amp; Firestore Synchronization
            </h3>
          </div>
          <p className="text-xs text-gray-400 max-w-xl">
            Sync DANA&rsquo;s complete discography, tracks, Swiss/German city hubs, Adelboden Live
            2027 &amp; club dates, Mouthwatering Records vinyl catalog, and press dispatches to
            Firestore while removing any legacy placeholder docs.
          </p>
        </div>
        <button
          type="button"
          disabled={syncing}
          onClick={handleResync}
          className="px-4 py-2.5 rounded bg-[#1F222E] border border-[#2A2E3D] hover:border-amber-500 text-xs font-bold text-white transition-colors flex items-center gap-2 shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin text-amber-400' : ''}`} />
          {syncing ? 'Syncing...' : syncedDone ? 'Catalog Synced!' : 'Sync DANA Catalog'}
        </button>
      </div>
    </div>
  );
};
