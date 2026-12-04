import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Cloud,
  Disc3,
  ExternalLink,
  FileCheck,
  Inbox,
  LogOut,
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
    isFirestoreAdmin,
    adminToken,
    lockAdminConsole,
    adminLockEnabled,
    lastFirebaseError,
    clearLastFirebaseError,
    ensureServerAdminSession,
  } = useAuth();
  const {
    copyItems,
    inquiries,
    orders,
    shows,
    releases,
    offers,
    members,
    merchItems,
    isSyncingMembers,
    syncAllRegisteredUsers,
  } = useDatabase();

  const [syncNotice, setSyncNotice] = useState<{ type: 'ok' | 'warn'; text: string } | null>(null);

  useEffect(() => {
    if (!adminToken && !adminLockEnabled) {
      ensureServerAdminSession().catch(() => {});
    }
  }, [adminToken, adminLockEnabled]);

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

  const handleSingleButtonSync = async () => {
    setSyncNotice(null);
    const result = await syncAllRegisteredUsers({ connectCloudIfNeeded: !isFirestoreAdmin });
    if (result.warning) {
      setSyncNotice({
        type: 'warn',
        text:
          result.totalMembers > 0
            ? `${result.warning} (${result.totalMembers} server accounts loaded.)`
            : result.warning,
      });
    } else {
      setSyncNotice({
        type: 'ok',
        text: `Synced ${result.totalMembers} registered accounts in real time.`,
      });
      setTimeout(() => setSyncNotice(null), 5000);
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

          {/* One-Click Cloud Sync bar when Cloud Firestore Admin isn't connected yet */}
          {!isFirestoreAdmin && (
            <div className="p-4 rounded-xl border border-amber-500/35 bg-[#14161D] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-start gap-2.5 text-gray-300">
                <Cloud className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white">
                    One-Click Cloud User Sync
                  </div>
                  <p className="text-gray-400 mt-0.5">
                    {adminToken
                      ? 'Local server users synced. Pull all live & previous Cloud Firestore signups from officialdanamusic.online in one click — no verification emails needed.'
                      : 'Pull all registered users and live signups from Cloud Firestore in one click — no password form or confirmation email required.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isSyncingMembers}
                onClick={handleSingleButtonSync}
                className="px-4 py-2 rounded-lg bg-amber-500 text-black font-bold hover:bg-amber-400 inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingMembers ? 'animate-spin' : ''}`} />
                <span>{isSyncingMembers ? 'Syncing Users...' : 'Sync All Registered Users'}</span>
              </button>
            </div>
          )}

          {syncNotice && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                syncNotice.type === 'ok'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {syncNotice.type === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                )}
                <span>{syncNotice.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setSyncNotice(null)}
                className="opacity-70 hover:opacity-100"
                aria-label="Dismiss sync notice"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
};
