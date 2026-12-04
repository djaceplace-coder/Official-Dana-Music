import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Cloud,
  Disc3,
  ExternalLink,
  Eye,
  EyeOff,
  FileCheck,
  Inbox,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  RefreshCw,
  Settings,
  Shield,
  ShoppingBag,
  Tag,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDatabase } from '../../context/DatabaseContext';
import { isOwnerAdminEmail } from '../../firebase/config';
import { SEOHead } from '../../components/common/SEOHead';

interface AdminLayoutProps {
  currentSubroute: string;
  navigateAdmin: (subroute: string) => void;
  onExitToSite?: () => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  currentSubroute,
  navigateAdmin,
  onExitToSite,
  children,
}) => {
  const {
    currentUser,
    isFirestoreAdmin,
    adminToken,
    lockAdminConsole,
    adminLockEnabled,
    lastFirebaseError,
    clearLastFirebaseError,
    connectFirestoreAdmin,
    sendOwnerVerificationEmail,
    refreshFirebaseUserStatus,
    sendPasswordReset,
  } = useAuth();
  const { copyItems, inquiries, orders, shows, releases, offers, members, merchItems } = useDatabase();

  const [cloudFormOpen, setCloudFormOpen] = useState(false);
  const [cloudEmail, setCloudEmail] = useState('adereraadenike@gmail.com');
  const [cloudPassword, setCloudPassword] = useState('');
  const [showCloudPassword, setShowCloudPassword] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudError, setCloudError] = useState('');
  const [cloudSuccess, setCloudSuccess] = useState('');

  const pendingCopy = copyItems.filter((c) => c.status === 'pending').length;
  const newInquiries = inquiries.filter((i) => i.status === 'new').length;
  const pendingOrders = orders.filter(
    (o) => o.status === 'pending_review' || o.status === 'awaiting_payment'
  ).length;

  const adminNav = [
    { label: 'Command Overview', subroute: 'overview', icon: Shield },
    { label: 'Orders & Tickets', subroute: 'orders', icon: Ticket, badge: pendingOrders || undefined },
    { label: 'Members & Accounts', subroute: 'members', icon: Users, badge: members.length },
    { label: 'Tours, Shows & Venues', subroute: 'tours', icon: Calendar, badge: shows.length },
    { label: 'Releases & Tracks', subroute: 'releases', icon: Disc3, badge: releases.length },
    { label: 'Merch, News & Bio', subroute: 'merch-news', icon: ShoppingBag, badge: merchItems.length },
    { label: 'Cities & Priority', subroute: 'cities', icon: MapPin },
    { label: 'Copy Approval Queue', subroute: 'copy', icon: FileCheck, badge: pendingCopy || undefined },
    { label: 'Partner Offers', subroute: 'offers', icon: Tag, badge: offers.length },
    { label: 'Inbox & Live Chat', subroute: 'inbox', icon: Inbox, badge: newInquiries || undefined },
    { label: 'Site Settings', subroute: 'settings', icon: Settings },
    { label: 'Audit Trail', subroute: 'audit', icon: Clock },
  ];

  const handleLockOrExit = async () => {
    await lockAdminConsole();
    if (!adminLockEnabled && onExitToSite) {
      onExitToSite();
    }
  };

  const isOwnerAwaitingVerify = Boolean(
    currentUser?.email && isOwnerAdminEmail(currentUser.email) && !currentUser.emailVerified
  );
  const showExpandedCloudCard = !isFirestoreAdmin && (!adminToken || cloudFormOpen || isOwnerAwaitingVerify);

  const handleConnectCloud = async (e: React.FormEvent) => {
    e.preventDefault();
    setCloudError('');
    setCloudSuccess('');
    setCloudLoading(true);
    try {
      await connectFirestoreAdmin(cloudEmail, cloudPassword);
      setCloudPassword('');
      setCloudSuccess('Connected to Firebase Auth. Live Cloud Firestore sync is ready.');
      setCloudFormOpen(false);
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Unable to connect Firebase Admin session.');
    } finally {
      setCloudLoading(false);
    }
  };

  const handleSendVerifyEmail = async () => {
    setCloudError('');
    setCloudSuccess('');
    setCloudLoading(true);
    try {
      await sendOwnerVerificationEmail();
      setCloudSuccess(
        `Verification link sent to ${currentUser?.email}. Click the link in your email, then press Refresh Sync.`
      );
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Unable to send verification link.');
    } finally {
      setCloudLoading(false);
    }
  };

  const handleRefreshVerify = async () => {
    setCloudError('');
    setCloudSuccess('');
    setCloudLoading(true);
    try {
      const verified = await refreshFirebaseUserStatus();
      if (verified) {
        setCloudSuccess('Owner email verified! Cloud Firestore live members and audit trail synced.');
        setCloudFormOpen(false);
      } else {
        setCloudError(
          'Email is not marked verified yet. Open the verification link in your inbox, then click Refresh Sync again.'
        );
      }
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Could not refresh Firebase status.');
    } finally {
      setCloudLoading(false);
    }
  };

  const handleResetCloudPwd = async () => {
    setCloudError('');
    setCloudSuccess('');
    if (!cloudEmail.trim()) {
      setCloudError('Enter your admin email address first.');
      return;
    }
    setCloudLoading(true);
    try {
      await sendPasswordReset(cloudEmail.trim());
      setCloudSuccess(`Password reset email sent to ${cloudEmail.trim()}.`);
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Unable to send reset email.');
    } finally {
      setCloudLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F5F5F7] font-sans flex flex-col">
      <SEOHead
        title="Management Console — DANA"
        canonicalPath={currentSubroute === 'overview' ? '/admin' : `/admin/${currentSubroute}`}
        noindex
      />
      {/* Admin Top Navigation */}
      <header className="border-b border-[#2A2E3D] bg-[#14161D] px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center space-x-3">
          <div className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 font-mono text-xs font-bold border border-amber-500/30">
            REAL-TIME OPS CONSOLE
          </div>
          <span className="text-sm font-bold text-white">DANA Official Management · officialdanamusic.online</span>
        </div>

        <div className="flex items-center space-x-3 text-xs">
          {onExitToSite && (
            <button
              onClick={onExitToSite}
              className="px-3 py-1.5 rounded bg-[#1F222E] hover:border-amber-500 text-gray-200 border border-[#2A2E3D] transition-colors flex items-center space-x-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
              <span>View Public Site</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigateAdmin('settings')}
            className={`font-mono hidden sm:inline px-2.5 py-1 rounded border transition-colors ${
              adminLockEnabled
                ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
                : 'text-amber-300 border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20'
            }`}
          >
            {adminLockEnabled ? 'Passcode Lock: ON' : 'Passcode Lock: OFF'}
          </button>
          <button
            onClick={handleLockOrExit}
            className="px-3 py-1.5 rounded bg-[#1F222E] hover:bg-red-950/40 text-gray-300 hover:text-red-400 border border-[#2A2E3D] transition-colors flex items-center space-x-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{adminLockEnabled ? 'Lock Console' : 'Exit Console'}</span>
          </button>
        </div>
      </header>

      {/* Main Admin Body */}
      <div className="flex-1 flex flex-col md:flex-row">
        {/* Left Sidebar */}
        <aside className="w-full md:w-64 border-r border-[#2A2E3D] bg-[#14161D]/60 p-4 space-y-1 shrink-0">
          <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Management Modules
          </div>
          {adminNav.map((item) => {
            const Icon = item.icon;
            const isActive = currentSubroute === item.subroute;
            return (
              <button
                key={item.subroute}
                onClick={() => navigateAdmin(item.subroute)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-amber-500 text-black font-bold'
                    : 'text-gray-300 hover:bg-[#1F222E] hover:text-white'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold font-mono ${
                      isActive ? 'bg-black text-amber-400' : 'bg-[#1F222E] text-gray-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Content View */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto space-y-5">
          {lastFirebaseError && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Firestore Notice:</strong> {lastFirebaseError.message}
                </span>
              </div>
              <button
                type="button"
                onClick={clearLastFirebaseError}
                className="text-red-300 hover:text-white"
                aria-label="Dismiss error"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Compact AI Studio prompt when Express is active but Cloud Firestore Admin is not signed in */}
          {!isFirestoreAdmin && adminToken && !showExpandedCloudCard && (
            <div className="p-3 rounded-xl border border-amber-500/30 bg-[#14161D] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-gray-300">
                <Cloud className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Local server sync active. Connect your Cloud Firestore Admin email to also stream{' '}
                  <span className="font-mono text-amber-300">officialdanamusic.online</span> live signups &amp; audit logs.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCloudFormOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-semibold shrink-0"
              >
                Connect Cloud Sync
              </button>
            </div>
          )}

          {/* Full Cloud Firestore Admin Sync panel (shown automatically on Vercel/static hosting or when expanded) */}
          {showExpandedCloudCard && (
            <div className="p-5 rounded-xl border border-amber-500/40 bg-[#14161D] space-y-4 text-xs">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Cloud className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h2 className="text-sm font-bold text-white">
                      {isOwnerAwaitingVerify
                        ? 'Complete One-Time Owner Email Verification for Cloud Sync'
                        : 'Connect Live Cloud Firestore Sync (Admin Session)'}
                    </h2>
                    <p className="text-gray-400 leading-relaxed">
                      {isOwnerAwaitingVerify
                        ? `Signed in as ${currentUser?.email}. Cloud Firestore Rules require email verification once on the owner email before streaming live member signups and audit logs.`
                        : currentUser?.email
                        ? `Currently signed into Firebase as fan account "${currentUser.email}". Sign in with your Owner/Staff Admin email and password below to stream all live user signups and audit logs from officialdanamusic.online.`
                        : 'Passcode lock only unlocks the browser UI. Sign in once with your Owner/Staff Admin Firebase email and password so Cloud Firestore streams every new user signup and audit log in real time.'}
                    </p>
                  </div>
                </div>
                {adminToken && (
                  <button
                    type="button"
                    onClick={() => setCloudFormOpen(false)}
                    className="text-gray-400 hover:text-white"
                    aria-label="Collapse cloud sync panel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {cloudError && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300">
                  {cloudError}
                </div>
              )}
              {cloudSuccess && (
                <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{cloudSuccess}</span>
                </div>
              )}

              {isOwnerAwaitingVerify ? (
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={cloudLoading}
                    onClick={handleSendVerifyEmail}
                    className="px-4 py-2 rounded-lg bg-amber-500 text-black font-bold hover:bg-amber-400 inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>{cloudLoading ? 'Sending...' : 'Send Verification Link'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={cloudLoading}
                    onClick={handleRefreshVerify}
                    className="px-4 py-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 font-semibold hover:bg-emerald-500/20 inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>I&apos;ve Verified — Refresh Sync</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleConnectCloud} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-5 space-y-1">
                    <label htmlFor="admin-cloud-email" className="text-[11px] text-gray-400 block">
                      Owner / Staff Firebase Email
                    </label>
                    <input
                      id="admin-cloud-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={cloudEmail}
                      onChange={(e) => setCloudEmail(e.target.value)}
                      placeholder="adereraadenike@gmail.com"
                      className="w-full px-3 py-2 rounded-lg bg-[#1F222E] border border-[#2A2E3D] text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="sm:col-span-4 space-y-1">
                    <label htmlFor="admin-cloud-password" className="text-[11px] text-gray-400 block">
                      Firebase Password
                    </label>
                    <div className="relative">
                      <input
                        id="admin-cloud-password"
                        type={showCloudPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={cloudPassword}
                        onChange={(e) => setCloudPassword(e.target.value)}
                        placeholder="Enter Firebase password"
                        className="w-full pl-3 pr-9 py-2 rounded-lg bg-[#1F222E] border border-[#2A2E3D] text-white focus:outline-none focus:border-amber-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCloudPassword((p) => !p)}
                        aria-label={showCloudPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                      >
                        {showCloudPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                  <div className="sm:col-span-3 flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={cloudLoading}
                      className="w-full px-3.5 py-2 rounded-lg bg-amber-500 text-black font-bold hover:bg-amber-400 inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>{cloudLoading ? 'Connecting...' : 'Connect Sync'}</span>
                    </button>
                  </div>
                  <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500">
                    <span>
                      Note: Regular fan signups do not require verification; only the owner admin email requires one-time verification for Firestore Rules.
                    </span>
                    <button
                      type="button"
                      disabled={cloudLoading}
                      onClick={handleResetCloudPwd}
                      className="text-amber-400 hover:underline font-medium"
                    >
                      Send password reset email
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
};
