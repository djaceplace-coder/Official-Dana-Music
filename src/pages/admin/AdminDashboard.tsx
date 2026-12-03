import React, { useState } from 'react';
import {
  Activity,
  Calendar,
  CheckCircle2,
  Disc3,
  Eye,
  EyeOff,
  FileCheck,
  Inbox,
  KeyRound,
  MapPin,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  ShoppingBag,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import { useAuth } from '../../context/AuthContext';

interface AdminDashboardProps {
  navigateAdmin: (subroute: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ navigateAdmin }) => {
  const {
    releases,
    shows,
    cities,
    copyItems,
    inquiries,
    orders,
    members,
    merchItems,
    isLiveConnected,
    syncSeedDataToFirestore,
  } = useDatabase();
  const {
    adminLockEnabled,
    adminHasPassword,
    adminHasRecoveryWord,
    setAdminPasswordLock,
    toggleAdminLock,
    clearAdminPasswordLock,
  } = useAuth();

  const [syncing, setSyncing] = useState(false);
  const [syncedDone, setSyncedDone] = useState(false);

  // Quick Optional Admin Password Lock & Recovery Word drawer inside Admin Dashboard
  const [showLockPanel, setShowLockPanel] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryWord, setRecoveryWord] = useState('');
  const [showSecrets, setShowSecrets] = useState(false);
  const [lockSaving, setLockSaving] = useState(false);
  const [lockError, setLockError] = useState('');
  const [lockSuccess, setLockSuccess] = useState('');

  const upcomingShows = shows.filter((s) => s.status !== 'past');
  const pendingApprovals = copyItems.filter((c) => c.status === 'pending');
  const newInquiries = inquiries.filter((i) => i.status === 'new');
  const pendingOrders = orders.filter(
    (o) => o.status === 'pending_review' || o.status === 'awaiting_payment'
  );
  const activeMembers = members.filter((m) => m.status === 'active');

  const handleSyncCatalog = async () => {
    setSyncing(true);
    try {
      await syncSeedDataToFirestore();
      setSyncedDone(true);
      setTimeout(() => setSyncedDone(false), 3500);
    } finally {
      setSyncing(false);
    }
  };

  const handleSavePasswordLock = async (e: React.FormEvent) => {
    e.preventDefault();
    setLockError('');
    setLockSuccess('');

    if (newPassword.length < 4 || newPassword.length > 64) {
      setLockError('Password must be between 4 and 64 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setLockError('Password and confirmation do not match.');
      return;
    }
    if (!adminHasRecoveryWord && recoveryWord.trim().length < 3) {
      setLockError('Please set a recovery word (at least 3 characters) for password recovery.');
      return;
    }

    setLockSaving(true);
    try {
      await setAdminPasswordLock(newPassword, confirmPassword, recoveryWord);
      setNewPassword('');
      setConfirmPassword('');
      setRecoveryWord('');
      setLockSuccess('Admin password lock is ON with your recovery word saved.');
      setTimeout(() => setLockSuccess(''), 6000);
    } catch (err) {
      setLockError(err instanceof Error ? err.message : 'Failed to save admin password lock.');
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
        next ? 'Admin password lock turned ON.' : 'Admin password lock turned OFF.'
      );
      setTimeout(() => setLockSuccess(''), 6000);
    } catch (err) {
      setLockError(err instanceof Error ? err.message : 'Failed to toggle lock.');
    } finally {
      setLockSaving(false);
    }
  };

  const handleClearLock = async () => {
    setLockError('');
    setLockSuccess('');
    setLockSaving(true);
    try {
      await clearAdminPasswordLock();
      setNewPassword('');
      setConfirmPassword('');
      setRecoveryWord('');
      setLockSuccess('Admin password removed and lock turned OFF.');
      setTimeout(() => setLockSuccess(''), 6000);
    } catch (err) {
      setLockError(err instanceof Error ? err.message : 'Failed to clear password.');
    } finally {
      setLockSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">DANA Operations Command Center</h1>
          <p className="text-xs text-gray-400 mt-1">
            Live synchronized operations across Diary Club accounts, Swiss &amp; German tour dates,
            discography, Mouthwatering Records merch, and press inquiries.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono">
          <Activity className="w-3.5 h-3.5" />
          <span>{isLiveConnected ? 'FIRESTORE LIVE STREAM ACTIVE' : 'CONNECTING TO FIRESTORE...'}</span>
        </div>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <div
          onClick={() => navigateAdmin('orders')}
          className="p-5 rounded-xl border border-amber-500/40 bg-[#14161D] hover:border-amber-500 cursor-pointer transition-colors space-y-2"
        >
          <div className="flex justify-between items-center text-amber-400">
            <span className="text-xs font-bold uppercase">Orders &amp; Tix</span>
            <Ticket className="w-4 h-4" />
          </div>
          <div className="text-3xl font-black text-white font-mono">{orders.length}</div>
          <span className="text-[11px] text-amber-300 font-mono">{pendingOrders.length} pending</span>
        </div>

        <div
          onClick={() => navigateAdmin('members')}
          className="p-5 rounded-xl border border-[#2A2E3D] bg-[#14161D] hover:border-amber-500 cursor-pointer transition-colors space-y-2"
        >
          <div className="flex justify-between items-center text-amber-400">
            <span className="text-xs font-bold uppercase">Diary Club</span>
            <Users className="w-4 h-4" />
          </div>
          <div className="text-3xl font-black text-white font-mono">{members.length}</div>
          <span className="text-[11px] text-emerald-400 font-mono">{activeMembers.length} active</span>
        </div>

        <div
          onClick={() => navigateAdmin('tours')}
          className="p-5 rounded-xl border border-[#2A2E3D] bg-[#14161D] hover:border-amber-500 cursor-pointer transition-colors space-y-2"
        >
          <div className="flex justify-between items-center text-gray-400">
            <span className="text-xs font-semibold uppercase">Upcoming Shows</span>
            <Calendar className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-white font-mono">{upcomingShows.length}</div>
          <span className="text-[11px] text-gray-400">Total + archive: {shows.length}</span>
        </div>

        <div
          onClick={() => navigateAdmin('releases')}
          className="p-5 rounded-xl border border-[#2A2E3D] bg-[#14161D] hover:border-amber-500 cursor-pointer transition-colors space-y-2"
        >
          <div className="flex justify-between items-center text-gray-400">
            <span className="text-xs font-semibold uppercase">Releases</span>
            <Disc3 className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-white font-mono">{releases.length}</div>
          <span className="text-[11px] text-gray-400">{merchItems.length} Vinyl / Merch</span>
        </div>

        <div
          onClick={() => navigateAdmin('copy')}
          className="p-5 rounded-xl border border-[#2A2E3D] bg-[#14161D] hover:border-amber-500 cursor-pointer transition-colors space-y-2"
        >
          <div className="flex justify-between items-center text-gray-400">
            <span className="text-xs font-semibold uppercase">Pending Copy</span>
            <FileCheck className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-amber-400 font-mono">{pendingApprovals.length}</div>
          <span className="text-[11px] text-gray-400">Awaiting sign-off</span>
        </div>

        <div
          onClick={() => navigateAdmin('inbox')}
          className="p-5 rounded-xl border border-[#2A2E3D] bg-[#14161D] hover:border-amber-500 cursor-pointer transition-colors space-y-2"
        >
          <div className="flex justify-between items-center text-gray-400">
            <span className="text-xs font-semibold uppercase">New Inquiries</span>
            <Inbox className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-white font-mono">{newInquiries.length}</div>
          <span className="text-[11px] text-gray-400">Fans, Press &amp; Booking</span>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="p-6 rounded-xl border border-[#2A2E3D] bg-[#14161D] space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-gray-300">
          Quick Administrative Actions
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => navigateAdmin('orders')}
            className="px-4 py-2 text-xs font-bold rounded-md bg-amber-500 text-black hover:bg-amber-400 transition-colors flex items-center space-x-1.5 shadow-sm"
          >
            <Ticket className="w-4 h-4" />
            <span>Orders &amp; Tickets ({pendingOrders.length} pending)</span>
          </button>
          <button
            onClick={() => navigateAdmin('members')}
            className="px-4 py-2 text-xs font-semibold rounded-md border border-[#2A2E3D] bg-[#1F222E] text-white hover:border-amber-500 transition-colors flex items-center space-x-1.5"
          >
            <Users className="w-4 h-4 text-amber-400" />
            <span>Manage Diary Club Accounts</span>
          </button>
          <button
            onClick={() => navigateAdmin('tours')}
            className="px-4 py-2 text-xs font-semibold rounded-md border border-[#2A2E3D] bg-[#1F222E] text-white hover:border-amber-500 transition-colors flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>Add Swiss/DE Tour Date</span>
          </button>
          <button
            onClick={() => navigateAdmin('releases')}
            className="px-4 py-2 text-xs font-semibold rounded-md border border-[#2A2E3D] bg-[#1F222E] text-white hover:border-amber-500 transition-colors flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>Add Music Release</span>
          </button>
          <button
            onClick={() => navigateAdmin('merch-news')}
            className="px-4 py-2 text-xs font-semibold rounded-md border border-[#2A2E3D] bg-[#1F222E] text-white hover:border-amber-500 transition-colors flex items-center space-x-1.5"
          >
            <ShoppingBag className="w-4 h-4 text-amber-400" />
            <span>Edit Vinyl, News &amp; Bio</span>
          </button>
          <button
            onClick={() => navigateAdmin('cities')}
            className="px-4 py-2 text-xs font-semibold rounded-md border border-[#2A2E3D] bg-[#1F222E] text-white hover:border-amber-500 transition-colors flex items-center space-x-1.5"
          >
            <MapPin className="w-4 h-4 text-amber-400" />
            <span>City Routing Priorities</span>
          </button>
          <button
            onClick={() => {
              setShowLockPanel((prev) => !prev);
              setLockError('');
              setLockSuccess('');
            }}
            className="px-4 py-2 text-xs font-semibold rounded-md border border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 transition-colors flex items-center space-x-1.5"
          >
            <KeyRound className="w-4 h-4" />
            <span>Password Lock ({adminLockEnabled ? 'ON' : 'OFF'})</span>
          </button>
          <button
            onClick={handleSyncCatalog}
            disabled={syncing}
            className="px-4 py-2 text-xs font-semibold rounded-md border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 transition-colors flex items-center space-x-1.5"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            <span>
              {syncing
                ? 'Syncing DANA Catalog...'
                : syncedDone
                ? 'DANA Catalog Synced!'
                : 'Sync DANA Catalog to Firestore'}
            </span>
          </button>
          <button
            onClick={() => navigateAdmin('settings')}
            className="px-4 py-2 text-xs font-semibold rounded-md border border-[#2A2E3D] bg-[#1F222E] text-white hover:border-amber-500 transition-colors flex items-center space-x-1.5"
          >
            <Settings className="w-4 h-4 text-amber-400" />
            <span>Site Settings</span>
          </button>
        </div>

        {/* Inline Optional Admin Password Lock & Recovery Drawer */}
        {showLockPanel && (
          <form
            onSubmit={handleSavePasswordLock}
            className="mt-4 p-5 rounded-xl border border-amber-500/40 bg-[#0B0C10] space-y-4 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2A2E3D] pb-3">
              <div className="flex items-center gap-2 text-amber-400 font-bold uppercase tracking-wider">
                <KeyRound className="w-4 h-4" />
                <span>Admin Password Lock ({adminLockEnabled ? 'ON' : 'OFF'})</span>
              </div>
              <div className="flex items-center gap-3">
                {(adminLockEnabled || adminHasPassword) && (
                  <button
                    type="button"
                    disabled={lockSaving}
                    onClick={handleToggleLock}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors ${
                      adminLockEnabled
                        ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
                        : 'bg-emerald-500 text-black'
                    }`}
                  >
                    {adminLockEnabled ? 'Turn OFF' : 'Turn ON'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowSecrets((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] text-gray-300 hover:text-amber-400"
                >
                  {showSecrets ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showSecrets ? 'Hide' : 'Show'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowLockPanel(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {lockError && (
              <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400">
                {lockError}
              </div>
            )}
            {lockSuccess && (
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{lockSuccess}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-gray-400">
                  {adminHasPassword ? 'New Password *' : 'Set Password *'}
                </label>
                <input
                  type="text"
                  name="dana-quick-password"
                  maxLength={64}
                  required
                  autoComplete="off"
                  data-lpignore="true"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="4–64 chars"
                  className={`w-full bg-[#1F222E] border border-[#2A2E3D] rounded px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500 ${
                    !showSecrets && newPassword.length > 0 ? 'passcode-masked' : ''
                  }`}
                />
              </div>
              <div className="space-y-1">
                <label className="text-gray-400">Confirm Password *</label>
                <input
                  type="text"
                  name="dana-quick-confirm"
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
                  Recovery Word {adminHasRecoveryWord ? '(optional)' : '*'}
                </label>
                <input
                  type="text"
                  name="dana-quick-recovery"
                  maxLength={128}
                  required={!adminHasRecoveryWord}
                  autoComplete="off"
                  data-lpignore="true"
                  value={recoveryWord}
                  onChange={(e) => setRecoveryWord(e.target.value)}
                  placeholder="Secret recovery word"
                  className={`w-full bg-[#1F222E] border border-[#2A2E3D] rounded px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500 ${
                    !showSecrets && recoveryWord.length > 0 ? 'passcode-masked' : ''
                  }`}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {(adminHasPassword || adminLockEnabled) ? (
                <button
                  type="button"
                  disabled={lockSaving}
                  onClick={handleClearLock}
                  className="px-3 py-2 rounded border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20 transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reset &amp; Remove Password</span>
                </button>
              ) : (
                <span className="text-[11px] text-gray-500">
                  Console stays open with no password until you save one here.
                </span>
              )}
              <button
                type="submit"
                disabled={lockSaving}
                className="px-4 py-2 rounded bg-amber-500 text-black font-bold hover:bg-amber-400 transition-colors disabled:opacity-50"
              >
                {lockSaving
                  ? 'Saving...'
                  : adminHasPassword
                  ? 'Update Password & Turn ON'
                  : 'Set Password & Turn ON'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Recent Orders & Ticket Requests */}
      <div className="p-6 rounded-xl border border-[#2A2E3D] bg-[#14161D] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-amber-400">
            <Ticket className="w-4 h-4" />
            <span>Recent Orders &amp; Ticket Requests</span>
          </div>
          <button
            onClick={() => navigateAdmin('orders')}
            className="text-xs font-mono text-amber-400 hover:underline"
          >
            Open Queue ({orders.length}) &rarr;
          </button>
        </div>

        <div className="divide-y divide-[#2A2E3D] rounded-lg border border-[#2A2E3D] bg-[#0B0C10] overflow-hidden">
          {orders.length > 0 ? (
            orders.slice(0, 5).map((order) => (
              <div
                key={order.id}
                onClick={() => navigateAdmin('orders')}
                className="p-3.5 flex items-center justify-between gap-4 text-xs hover:bg-[#14161D] cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-amber-400">{order.referenceCode}</span>
                    <span className="font-bold text-white truncate">{order.itemTitle}</span>
                  </div>
                  <div className="text-[11px] text-gray-400 mt-0.5 truncate">
                    {order.customerName} ({order.customerEmail}) &bull; x{order.quantity}
                    {order.priceLabel ? ` · ${order.priceLabel}` : ''}
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0">
                  {order.status.replace('_', ' ')}
                </span>
              </div>
            ))
          ) : (
            <div className="p-5 text-center text-xs text-gray-500">
              No direct ticket, vinyl, or merch requests yet. All storefront requests route here.
            </div>
          )}
        </div>
      </div>

      {/* Latest Members */}
      <div className="p-6 rounded-xl border border-[#2A2E3D] bg-[#14161D] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-amber-400">
            <Users className="w-4 h-4" />
            <span>Latest Diary Club Accounts</span>
          </div>
          <button
            onClick={() => navigateAdmin('members')}
            className="text-xs font-mono text-amber-400 hover:underline"
          >
            View All ({members.length}) &rarr;
          </button>
        </div>

        <div className="divide-y divide-[#2A2E3D] rounded-lg border border-[#2A2E3D] bg-[#0B0C10] overflow-hidden">
          {members.slice(0, 6).map((m) => {
            const city = cities.find((c) => c.id === m.cityId);
            return (
              <div key={m.uid} className="p-3.5 flex items-center justify-between gap-4 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{m.displayName}</span>
                    <span className="text-gray-400 font-mono">{m.email}</span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono uppercase bg-[#1F222E] text-amber-400">
                      {m.role || 'member'}
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-500 mt-0.5">
                    City: {city ? `${city.name}, ${city.state}` : 'Switzerland / EU'} &bull; Joined:{' '}
                    {m.createdAt ? new Date(m.createdAt).toLocaleString() : 'Active'}
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                    m.status === 'active'
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : 'bg-red-500/15 text-red-400 border border-red-500/30'
                  }`}
                >
                  {m.status}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Security & Governance Status */}
      <div className="p-6 rounded-xl border border-[#2A2E3D] bg-[#14161D] space-y-3">
        <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-amber-400">
          <Shield className="w-4 h-4" />
          <span>Platform Security &amp; Governance</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-gray-300">
          <div className="p-3 rounded-lg bg-[#1F222E] flex items-center justify-between">
            <span>Admin Console Protection</span>
            <span
              className={`font-mono font-bold ${
                adminLockEnabled ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {adminLockEnabled ? 'OPTIONAL LOCK: ON' : 'OPTIONAL LOCK: OFF (OPEN)'}
            </span>
          </div>
          <div className="p-3 rounded-lg bg-[#1F222E] flex items-center justify-between">
            <span>Diary Club Member Auth</span>
            <span className="text-emerald-400 font-mono font-bold">EMAIL &amp; PASSWORD</span>
          </div>
          <div className="p-3 rounded-lg bg-[#1F222E] flex items-center justify-between">
            <span>Explicit 18+ Content Gating</span>
            <span className="text-emerald-400 font-mono font-bold">ACTIVE (No birthdates)</span>
          </div>
          <div className="p-3 rounded-lg bg-[#1F222E] flex items-center justify-between">
            <span>Official Domain Identity</span>
            <span className="text-emerald-400 font-mono font-bold">officialdanamusic.online</span>
          </div>
        </div>
      </div>
    </div>
  );
};
