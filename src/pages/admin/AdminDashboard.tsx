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
  const { changeAdminPasscode, resetAdminPasscodeToDefault } = useAuth();

  const [syncing, setSyncing] = useState(false);
  const [syncedDone, setSyncedDone] = useState(false);

  // Quick Change / Reset Admin Passcode panel right inside Admin Dashboard
  const [showPasscodePanel, setShowPasscodePanel] = useState(false);
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showDigits, setShowDigits] = useState(false);
  const [passcodeSaving, setPasscodeSaving] = useState(false);
  const [passcodeResetting, setPasscodeResetting] = useState(false);
  const [passcodeError, setPasscodeError] = useState('');
  const [passcodeSuccess, setPasscodeSuccess] = useState('');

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

  const sanitizeDigits = (val: string) => val.replace(/\D/g, '').slice(0, 8);

  const handleUpdatePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasscodeError('');
    setPasscodeSuccess('');

    if (!/^\d{8}$/.test(newPasscode)) {
      setPasscodeError('New passcode must be 8 numeric digits.');
      return;
    }
    if (newPasscode !== confirmPasscode) {
      setPasscodeError('New passcode and confirmation do not match.');
      return;
    }

    setPasscodeSaving(true);
    try {
      await changeAdminPasscode(newPasscode, confirmPasscode);
      setNewPasscode('');
      setConfirmPasscode('');
      setPasscodeSuccess('Admin 8-digit passcode updated and saved on server.');
      setTimeout(() => setPasscodeSuccess(''), 6000);
    } catch (err) {
      setPasscodeError(
        err instanceof Error ? err.message : 'Failed to update admin passcode.'
      );
    } finally {
      setPasscodeSaving(false);
    }
  };

  const handleResetDefaultPasscode = async () => {
    setPasscodeError('');
    setPasscodeSuccess('');
    setPasscodeResetting(true);
    try {
      await resetAdminPasscodeToDefault();
      setNewPasscode('');
      setConfirmPasscode('');
      setPasscodeSuccess('Admin passcode restored to default (12345678).');
      setTimeout(() => setPasscodeSuccess(''), 6000);
    } catch (err) {
      setPasscodeError(
        err instanceof Error ? err.message : 'Failed to reset admin passcode.'
      );
    } finally {
      setPasscodeResetting(false);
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
              setShowPasscodePanel((prev) => !prev);
              setPasscodeError('');
              setPasscodeSuccess('');
            }}
            className="px-4 py-2 text-xs font-semibold rounded-md border border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 transition-colors flex items-center space-x-1.5"
          >
            <KeyRound className="w-4 h-4" />
            <span>Change Admin Passcode</span>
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

        {/* Inline Change 8-Digit Admin Passcode Drawer */}
        {showPasscodePanel && (
          <form
            onSubmit={handleUpdatePasscode}
            className="mt-4 p-5 rounded-xl border border-amber-500/40 bg-[#0B0C10] space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#2A2E3D] pb-3">
              <div className="flex items-center gap-2 text-amber-400 font-bold uppercase tracking-wider">
                <KeyRound className="w-4 h-4" />
                <span>Update or Reset 8-Digit Admin Passcode</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowDigits((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] text-gray-300 hover:text-amber-400"
                >
                  {showDigits ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showDigits ? 'Hide' : 'Show'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPasscodePanel(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {passcodeError && (
              <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400">
                {passcodeError}
              </div>
            )}
            {passcodeSuccess && (
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{passcodeSuccess}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-gray-400">New 8-Digit Passcode *</label>
                  <span className="font-mono text-[10px] text-gray-500">{newPasscode.length}/8</span>
                </div>
                <input
                  type={showDigits ? 'text' : 'password'}
                  inputMode="numeric"
                  name="dana-quick-new-passcode"
                  maxLength={8}
                  required
                  autoComplete="new-password"
                  data-lpignore="true"
                  value={newPasscode}
                  onChange={(e) => setNewPasscode(sanitizeDigits(e.target.value))}
                  placeholder="Enter 8 digits"
                  className="w-full bg-[#1F222E] border border-[#2A2E3D] rounded px-3 py-2 text-white font-mono tracking-widest focus:outline-none focus:border-amber-500"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-gray-400">Confirm New Passcode *</label>
                  <span className="font-mono text-[10px] text-gray-500">
                    {confirmPasscode.length}/8
                  </span>
                </div>
                <input
                  type={showDigits ? 'text' : 'password'}
                  inputMode="numeric"
                  name="dana-quick-confirm-passcode"
                  maxLength={8}
                  required
                  autoComplete="new-password"
                  data-lpignore="true"
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(sanitizeDigits(e.target.value))}
                  placeholder="Repeat 8 digits"
                  className="w-full bg-[#1F222E] border border-[#2A2E3D] rounded px-3 py-2 text-white font-mono tracking-widest focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={passcodeResetting || passcodeSaving}
                onClick={handleResetDefaultPasscode}
                className="px-3 py-2 rounded border border-[#2A2E3D] bg-[#1F222E] text-gray-200 hover:border-amber-500/60 hover:text-amber-300 transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${passcodeResetting ? 'animate-spin' : ''}`} />
                <span>{passcodeResetting ? 'Restoring...' : 'Reset to Default (12345678)'}</span>
              </button>
              <button
                type="submit"
                disabled={passcodeSaving || passcodeResetting}
                className="px-4 py-2 rounded bg-amber-500 text-black font-bold hover:bg-amber-400 transition-colors disabled:opacity-50"
              >
                {passcodeSaving ? 'Updating...' : 'Save New 8-Digit Passcode'}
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
            <span className="text-emerald-400 font-mono font-bold">8-DIGIT SERVER VAULT</span>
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
