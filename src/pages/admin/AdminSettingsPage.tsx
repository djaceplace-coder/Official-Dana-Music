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
  const {
    adminLockEnabled,
    adminHasPassword,
    adminHasRecoveryWord,
    adminPasscodeUpdatedAt,
    setAdminPasswordLock,
    toggleAdminLock,
    clearAdminPasswordLock,
  } = useAuth();
  const [form, setForm] = useState(siteSettings);
  const [saved, setSaved] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncedDone, setSyncedDone] = useState(false);

  // Optional Admin Password Lock + Recovery Word state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryWord, setRecoveryWord] = useState('');
  const [showSecrets, setShowSecrets] = useState(false);
  const [lockSaving, setLockSaving] = useState(false);
  const [lockError, setLockError] = useState('');
  const [lockSuccess, setLockSuccess] = useState('');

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

  const handleSavePasswordLock = async (e: React.FormEvent) => {
    e.preventDefault();
    setLockError('');
    setLockSuccess('');

    if (newPassword.length < 4 || newPassword.length > 64) {
      setLockError('Admin password must be between 4 and 64 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setLockError('Password and confirmation password do not match.');
      return;
    }
    if (!adminHasRecoveryWord && recoveryWord.trim().length < 3) {
      setLockError('Please enter a recovery word (at least 3 characters) so you can reset or unlock if forgotten.');
      return;
    }

    setLockSaving(true);
    try {
      await setAdminPasswordLock(newPassword, confirmPassword, recoveryWord);
      setNewPassword('');
      setConfirmPassword('');
      setRecoveryWord('');
      setLockSuccess('Admin password protection is now ON with your recovery word saved.');
      setTimeout(() => setLockSuccess(''), 6000);
    } catch (err) {
      setLockError(err instanceof Error ? err.message : 'Unable to save admin password lock.');
    } finally {
      setLockSaving(false);
    }
  };

  const handleToggleLock = async () => {
    setLockError('');
    setLockSuccess('');
    setLockSaving(true);
    try {
      const next = !adminLockEnabled;
      await toggleAdminLock(next);
      setLockSuccess(
        next
          ? 'Admin password protection is now ON.'
          : 'Admin password protection is now OFF. Console opens directly without a password.'
      );
      setTimeout(() => setLockSuccess(''), 6000);
    } catch (err) {
      setLockError(err instanceof Error ? err.message : 'Unable to update lock toggle.');
    } finally {
      setLockSaving(false);
    }
  };

  const handleClearPassword = async () => {
    setLockError('');
    setLockSuccess('');
    setLockSaving(true);
    try {
      await clearAdminPasswordLock();
      setNewPassword('');
      setConfirmPassword('');
      setRecoveryWord('');
      setLockSuccess('Admin password & recovery word cleared. Console lock is OFF.');
      setTimeout(() => setLockSuccess(''), 6000);
    } catch (err) {
      setLockError(err instanceof Error ? err.message : 'Unable to clear admin password.');
    } finally {
      setLockSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2A2E3D] pb-4">
        <div>
          <h1 className="text-xl font-bold text-white">Global Site Settings &amp; Security Controls</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            Manage officialdanamusic.online operational policies, optional admin console password lock
            &amp; recovery word, streaming endpoints, and DANA Firestore catalog sync.
          </p>
        </div>
        {saved && (
          <span className="px-3 py-1.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono text-xs flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Settings Saved
          </span>
        )}
      </div>

      {/* Optional Admin Console Password Lock, Reset & Recovery Word */}
      <form
        onSubmit={handleSavePasswordLock}
        className="bg-[#14161D] border border-amber-500/30 rounded-xl p-6 space-y-4 text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A2E3D] pb-3">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              Optional Admin Password Lock &amp; Recovery
            </h2>
            <span
              className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase border ${
                adminLockEnabled
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
              }`}
            >
              {adminLockEnabled ? 'LOCK ON' : 'LOCK OFF (OPEN)'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {adminPasscodeUpdatedAt && (
              <span className="font-mono text-[10px] text-gray-400">
                Updated: {new Date(adminPasscodeUpdatedAt).toLocaleString()}
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowSecrets((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[11px] text-gray-300 hover:text-amber-400"
            >
              {showSecrets ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showSecrets ? 'Hide Fields' : 'Show Fields'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg bg-[#1F222E] border border-[#2A2E3D]">
          <p className="text-gray-300 leading-relaxed">
            {adminLockEnabled
              ? 'Password protection is currently ON. Visitors to /admin must enter your password or use your recovery word.'
              : adminHasPassword
              ? 'Password protection is OFF (saved password paused). The admin console opens directly until you turn the lock back ON.'
              : 'No admin password is set. The Management Console opens directly until you set a password and recovery word below.'}
          </p>
          {(adminLockEnabled || adminHasPassword) && (
            <button
              type="button"
              disabled={lockSaving}
              onClick={handleToggleLock}
              className={`px-3.5 py-2 rounded font-bold shrink-0 transition-colors disabled:opacity-50 ${
                adminLockEnabled
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40 hover:bg-amber-500/25'
                  : 'bg-emerald-500 text-black hover:bg-emerald-400'
              }`}
            >
              {adminLockEnabled ? 'Turn Lock OFF' : 'Turn Lock ON'}
            </button>
          )}
        </div>

        {lockError && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400">
            {lockError}
          </div>
        )}
        {lockSuccess && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{lockSuccess}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-gray-400">
              {adminHasPassword ? 'New Admin Password *' : 'Set Admin Password *'}
            </label>
            <input
              type="text"
              name="dana-admin-set-password"
              maxLength={64}
              required
              autoComplete="off"
              data-lpignore="true"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="4–64 characters"
              className={`w-full bg-[#1F222E] border border-[#2A2E3D] rounded px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500 ${
                !showSecrets && newPassword.length > 0 ? 'passcode-masked' : ''
              }`}
            />
          </div>
          <div className="space-y-1">
            <label className="text-gray-400">Confirm Password *</label>
            <input
              type="text"
              name="dana-admin-confirm-password"
              maxLength={64}
              required
              autoComplete="off"
              data-lpignore="true"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat password"
              className={`w-full bg-[#1F222E] border border-[#2A2E3D] rounded px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500 ${
                !showSecrets && confirmPassword.length > 0 ? 'passcode-masked' : ''
              }`}
            />
          </div>
          <div className="space-y-1">
            <label className="text-gray-400">
              Recovery Word {adminHasRecoveryWord ? '(optional to keep existing)' : '*'}
            </label>
            <input
              type="text"
              name="dana-admin-set-recovery"
              maxLength={128}
              required={!adminHasRecoveryWord}
              autoComplete="off"
              data-lpignore="true"
              value={recoveryWord}
              onChange={(e) => setRecoveryWord(e.target.value)}
              placeholder={adminHasRecoveryWord ? 'Enter new word to replace' : 'e.g. secret phrase'}
              className={`w-full bg-[#1F222E] border border-[#2A2E3D] rounded px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500 ${
                !showSecrets && recoveryWord.length > 0 ? 'passcode-masked' : ''
              }`}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {adminHasPassword || adminLockEnabled ? (
            <button
              type="button"
              disabled={lockSaving}
              onClick={handleClearPassword}
              className="px-3.5 py-2 rounded border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20 transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset &amp; Remove Password</span>
            </button>
          ) : (
            <span className="text-[11px] text-gray-500">
              Save your recovery word somewhere safe — it lets you reset or disable the lock if you
              ever forget your password.
            </span>
          )}

          <button
            type="submit"
            disabled={lockSaving}
            className="px-4 py-2 rounded bg-amber-500 text-black font-bold hover:bg-amber-400 transition-colors flex items-center gap-1.5 disabled:opacity-50"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>
              {lockSaving
                ? 'Saving...'
                : adminHasPassword
                ? 'Reset / Update Password & Turn ON'
                : 'Set Password & Turn Lock ON'}
            </span>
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
