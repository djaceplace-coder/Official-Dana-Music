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
    updateAdminRecoveryPhrase,
    toggleAdminLock,
    clearAdminPasswordLock,
  } = useAuth();
  const [form, setForm] = useState(siteSettings);
  const [saved, setSaved] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncedDone, setSyncedDone] = useState(false);

  // Optional Admin Passcode Lock + Recovery Phrase state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryWord, setRecoveryWord] = useState('');
  const [standaloneRecoveryWord, setStandaloneRecoveryWord] = useState('');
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
      setLockError('Admin passcode must be between 4 and 64 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setLockError('Passcode and confirmation do not match.');
      return;
    }
    if (!adminHasRecoveryWord && recoveryWord.trim().length < 3) {
      setLockError('Please enter a recovery phrase (at least 3 characters) so you can reset or unlock if forgotten.');
      return;
    }

    setLockSaving(true);
    try {
      await setAdminPasswordLock(newPassword, confirmPassword, recoveryWord);
      setNewPassword('');
      setConfirmPassword('');
      setRecoveryWord('');
      setLockSuccess('Admin passcode protection is now ON with your recovery phrase saved.');
      setTimeout(() => setLockSuccess(''), 6000);
    } catch (err) {
      setLockError(err instanceof Error ? err.message : 'Unable to save admin passcode lock.');
    } finally {
      setLockSaving(false);
    }
  };

  const handleUpdateRecoveryOnly = async () => {
    setLockError('');
    setLockSuccess('');
    if (standaloneRecoveryWord.trim().length < 3 || standaloneRecoveryWord.trim().length > 128) {
      setLockError('Recovery phrase must be between 3 and 128 characters.');
      return;
    }
    setLockSaving(true);
    try {
      await updateAdminRecoveryPhrase(standaloneRecoveryWord.trim());
      setStandaloneRecoveryWord('');
      setLockSuccess('Recovery phrase updated. Your current admin passcode remains unchanged.');
      setTimeout(() => setLockSuccess(''), 6000);
    } catch (err) {
      setLockError(err instanceof Error ? err.message : 'Unable to update recovery phrase.');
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
          ? 'Admin passcode protection is now ON.'
          : 'Admin passcode protection is now OFF. Console opens directly without a passcode.'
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
      setStandaloneRecoveryWord('');
      setLockSuccess('Admin passcode & recovery phrase cleared. Console lock is OFF.');
      setTimeout(() => setLockSuccess(''), 6000);
    } catch (err) {
      setLockError(err instanceof Error ? err.message : 'Unable to clear admin passcode.');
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
            Manage officialdanamusic.online operational policies, optional admin console passcode
            &amp; recovery phrase, streaming endpoints, and DANA catalog sync.
          </p>
        </div>
        {saved && (
          <span className="px-3 py-1.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono text-xs flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Settings Saved
          </span>
        )}
      </div>

      {/* Optional Admin Console Passcode Lock, Reset & Recovery Phrase */}
      <div className="bg-[#14161D] border border-amber-500/30 rounded-xl p-6 space-y-5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A2E3D] pb-3">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              Admin Passcode Lock &amp; Recovery Phrase
            </h2>
            <span
              className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase border ${
                adminLockEnabled
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
              }`}
            >
              {adminLockEnabled ? 'PASSCODE ON' : 'PASSCODE OFF (OPEN)'}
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
              ? 'Passcode protection is currently ON. Opening /admin requires your passcode or recovery phrase.'
              : adminHasPassword
              ? 'Passcode protection is OFF (saved passcode paused). The admin console opens directly until you turn the lock back ON.'
              : 'No admin passcode is set. The Management Console opens directly until you set a passcode and recovery phrase below.'}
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

        <form onSubmit={handleSavePasswordLock} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-gray-400">
                {adminHasPassword ? 'New Admin Passcode *' : 'Set Admin Passcode *'}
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
              <label className="text-gray-400">Confirm Passcode *</label>
              <input
                type="text"
                name="dana-admin-confirm-password"
                maxLength={64}
                required
                autoComplete="off"
                data-lpignore="true"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat passcode"
                className={`w-full bg-[#1F222E] border border-[#2A2E3D] rounded px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500 ${
                  !showSecrets && confirmPassword.length > 0 ? 'passcode-masked' : ''
                }`}
              />
            </div>
            <div className="space-y-1">
              <label className="text-gray-400">
                Recovery Phrase {adminHasRecoveryWord ? '(optional to keep existing)' : '*'}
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
                placeholder={adminHasRecoveryWord ? 'Enter new phrase to replace' : 'e.g. secret phrase'}
                className={`w-full bg-[#1F222E] border border-[#2A2E3D] rounded px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500 ${
                  !showSecrets && recoveryWord.length > 0 ? 'passcode-masked' : ''
                }`}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {adminHasPassword || adminLockEnabled ? (
              <button
                type="button"
                disabled={lockSaving}
                onClick={handleClearPassword}
                className="px-3.5 py-2 rounded border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20 transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset &amp; Remove Passcode</span>
              </button>
            ) : (
              <span className="text-[11px] text-gray-500">
                Save your recovery phrase somewhere safe — it lets you reset or disable the lock if
                you ever forget your passcode.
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
                  ? 'Update Passcode & Turn Lock ON'
                  : 'Set Passcode & Turn Lock ON'}
              </span>
            </button>
          </div>
        </form>

        {(adminHasPassword || adminLockEnabled) && (
          <div className="pt-4 border-t border-[#2A2E3D] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="flex-1 space-y-1">
              <label className="text-gray-400">
                Change Recovery Phrase Only (keeps your current passcode)
              </label>
              <input
                type="text"
                name="dana-admin-update-recovery-only"
                maxLength={128}
                autoComplete="off"
                data-lpignore="true"
                value={standaloneRecoveryWord}
                onChange={(e) => setStandaloneRecoveryWord(e.target.value)}
                placeholder="Enter a new recovery phrase (3+ characters)"
                className={`w-full bg-[#1F222E] border border-[#2A2E3D] rounded px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500 ${
                  !showSecrets && standaloneRecoveryWord.length > 0 ? 'passcode-masked' : ''
                }`}
              />
            </div>
            <button
              type="button"
              disabled={lockSaving || standaloneRecoveryWord.trim().length < 3}
              onClick={handleUpdateRecoveryOnly}
              className="px-4 py-2 rounded border border-amber-500/40 bg-amber-500/15 text-amber-300 font-bold hover:bg-amber-500/25 transition-colors disabled:opacity-50 shrink-0"
            >
              Update Recovery Phrase
            </button>
          </div>
        )}
      </div>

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
