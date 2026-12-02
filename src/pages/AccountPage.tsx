import React, { useState } from 'react';
import {
  Bell,
  Check,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  Shield,
  Ticket,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDatabase } from '../context/DatabaseContext';
import { SEOHead } from '../components/common/SEOHead';
import { RebelMemberPass } from '../components/fanclub/RebelMemberPass';
import { MemberChat } from '../components/chat/MemberChat';

interface AccountPageProps {
  navigate: (route: string) => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({ navigate }) => {
  const { currentUser, memberProfile, isAdmin, signOut, updateMemberProfile, setSelectedCityId } =
    useAuth();
  const { cities, notifications, orders, inquiries, markNotificationRead, openOrderRequest } =
    useDatabase();
  const [activeTab, setActiveTab] = useState<'overview' | 'orders' | 'messages' | 'alerts'>('overview');
  const [savedNotice, setSavedNotice] = useState(false);

  if (!currentUser) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4">
        <SEOHead title="Diary Hub — DANA Official" canonicalPath="/account" />
        <h1 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
          Sign in to open your Diary Hub
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Access your official DANA member pass, Swiss/German city alerts, and direct management
          messages.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            onClick={() => navigate('/signin')}
            className="px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold"
          >
            Sign In
          </button>
          <button
            onClick={() => navigate('/signup')}
            className="px-5 py-2.5 rounded-xl border border-[var(--border-strong)] text-[var(--text-primary)] text-xs font-semibold"
          >
            Join Free
          </button>
        </div>
      </div>
    );
  }

  const myNotifications = notifications.filter((n) => n.uid === currentUser.uid);
  const unreadCount = myNotifications.filter((n) => !n.readAt).length;
  const myOrders = orders.filter(
    (o) =>
      o.memberUid === currentUser.uid ||
      (currentUser.email && o.customerEmail.toLowerCase() === currentUser.email.toLowerCase())
  );
  const myInquiries = inquiries.filter(
    (i) => currentUser.email && i.email.toLowerCase() === currentUser.email.toLowerCase()
  );
  const currentCity = cities.find((c) => c.id === memberProfile?.cityId);

  const handleCityChange = async (newCityId: string) => {
    setSelectedCityId(newCityId);
    await updateMemberProfile({ cityId: newCityId });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handlePrefToggle = async (
    key: keyof NonNullable<typeof memberProfile>['notificationPrefs']
  ) => {
    const currentPrefs = memberProfile?.notificationPrefs || {
      shows: true,
      presales: true,
      music: true,
      offers: false,
      messages: true,
    };
    await updateMemberProfile({
      notificationPrefs: { ...currentPrefs, [key]: !currentPrefs[key] },
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="space-y-8 pb-16">
      <SEOHead title="My Diary Hub — DANA Official" canonicalPath="/account" />

      {/* Top Account Header */}
      <section className="p-6 sm:p-8 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-[var(--accent)]">
            DANA Diary Club · officialdanamusic.online
          </p>
          <h1 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
            Welcome back, {memberProfile?.displayName || currentUser.displayName || 'Member'}
          </h1>
          <p className="text-xs text-[var(--text-muted)]">{currentUser.email}</p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {isAdmin && (
            <button
              onClick={() => navigate('/admin')}
              className="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Open Management Console</span>
            </button>
          )}
          <button
            onClick={async () => {
              await signOut();
              navigate('/');
            }}
            className="px-4 py-2 rounded-xl border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3 overflow-x-auto">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'overview'
              ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <UserIcon className="w-3.5 h-3.5" />
          <span>Pass &amp; Preferences</span>
        </button>
        <button
          onClick={() => setActiveTab('orders')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'orders'
              ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Ticket className="w-3.5 h-3.5" />
          <span>Orders &amp; Tickets ({myOrders.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('messages')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'messages'
              ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Direct Management Desk</span>
        </button>
        <button
          onClick={() => setActiveTab('alerts')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'alerts'
              ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Bell className="w-3.5 h-3.5" />
          <span>Alerts ({unreadCount})</span>
        </button>
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <RebelMemberPass
              memberName={memberProfile?.displayName || currentUser.displayName || 'Diary Member'}
              cityLabel={
                currentCity
                  ? `${currentCity.name}, ${currentCity.country}`
                  : 'Biel/Bienne, Switzerland'
              }
              memberId={`DC-${currentUser.uid.slice(-6).toUpperCase()}`}
              tierLabel={isAdmin ? 'Official Management' : 'Verified Diary Club'}
            />
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="p-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[var(--text-primary)] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[var(--accent)]" />
                  <span>My Home City Hub</span>
                </h2>
                {savedNotice && (
                  <span className="text-xs text-emerald-500 inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    <span>Saved</span>
                  </span>
                )}
              </div>

              <select
                value={memberProfile?.cityId || ''}
                onChange={(e) => handleCityChange(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              >
                <option value="">Select a Swiss or German city hub...</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}, {c.state} ({c.country})
                  </option>
                ))}
              </select>
            </div>

            <div className="p-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-4">
              <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                Alert Preferences
              </h2>
              <div className="space-y-3">
                {(
                  [
                    { key: 'shows', label: 'New Swiss & German Tour Dates' },
                    { key: 'presales', label: '48-Hour Diary Club Presale Links' },
                    { key: 'music', label: 'New Singles, Albums & Bedroom Demos' },
                    { key: 'offers', label: 'Mouthwatering Records Vinyl Pressings' },
                    { key: 'messages', label: 'Direct Management Replies' },
                  ] as const
                ).map((pref) => {
                  const enabled = memberProfile?.notificationPrefs?.[pref.key] ?? true;
                  return (
                    <label
                      key={pref.key}
                      className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] cursor-pointer"
                    >
                      <span className="text-xs sm:text-sm font-medium text-[var(--text-primary)]">
                        {pref.label}
                      </span>
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={() => handlePrefToggle(pref.key)}
                        className="accent-[var(--accent)] w-4 h-4"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="space-y-8">
          <div className="p-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Package className="w-4 h-4 text-[var(--accent)]" />
                <span>My Official Orders &amp; Ticket Reservations</span>
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Track ticket allocations, «Like A Girl» vinyl pre-orders, and merch requests fulfilled
                by officialdanamusic.online.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/tour')}
                className="px-3.5 py-2 rounded-xl border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)]"
              >
                Browse Tour Dates
              </button>
              <button
                type="button"
                onClick={() => navigate('/merch')}
                className="px-3.5 py-2 rounded-xl border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)]"
              >
                Vinyl &amp; Merch
              </button>
              <button
                type="button"
                onClick={() =>
                  openOrderRequest({
                    orderType: 'ticket_order',
                    itemTitle:
                      'Mühle Hunziken Plattentaufe («Like A Girl» Album Release Show) — 30.04.2027',
                    itemId: 'show-muehle-hunziken-plattentaufe-2027',
                    priceLabel: 'Official Ticket Allocation',
                    city: 'Rubigen / Bern',
                  })
                }
                className="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-bold"
              >
                New Order / Ticket Request
              </button>
            </div>
          </div>

          {myOrders.length === 0 ? (
            <div className="p-10 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-center space-y-2 text-xs text-[var(--text-muted)]">
              <p>You haven&rsquo;t placed any direct ticket or vinyl/merch requests yet.</p>
              <p>
                Reserve concert passes on the Tour page or pre-order «Like A Girl» Vinyl LP in the
                Store to track dispatch &amp; e-passes right here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myOrders.map((order) => (
                <div
                  key={order.id}
                  className="p-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="font-bold text-[var(--accent)]">{order.referenceCode}</span>
                    <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] uppercase text-[10px] text-[var(--text-primary)]">
                      {order.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-semibold text-sm text-[var(--text-primary)]">
                      {order.itemTitle}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5 font-mono">
                      Qty x{order.quantity}
                      {order.priceLabel ? ` · ${order.priceLabel}` : ''}
                      {order.city ? ` · ${order.city}` : ''}
                    </p>
                  </div>

                  {(order.fulfillmentCode || order.adminNotes) && (
                    <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-1 text-xs">
                      {order.fulfillmentCode && (
                        <p className="font-mono text-emerald-400 font-semibold">
                          Fulfillment / E-Pass Code: {order.fulfillmentCode}
                        </p>
                      )}
                      {order.adminNotes && (
                        <p className="text-[var(--text-secondary)] whitespace-pre-line">
                          {order.adminNotes}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px]">
                    <span className="text-[var(--text-muted)] font-mono">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('messages')}
                      className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)] hover:underline"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Open Live Chat</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {myInquiries.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                My Submitted Inquiries ({myInquiries.length})
              </h3>
              <div className="space-y-2.5">
                {myInquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="uppercase text-[var(--accent)] font-semibold">
                        {inq.category} desk · {inq.status.replace('_', ' ')}
                      </span>
                      <span className="text-[var(--text-muted)]">
                        {new Date(inq.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-[var(--text-secondary)] whitespace-pre-line">{inq.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'messages' && <MemberChat />}

      {activeTab === 'alerts' && (
        <div className="space-y-3">
          {myNotifications.length === 0 ? (
            <div className="p-10 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-center text-xs text-[var(--text-muted)]">
              No personal alerts yet. You&rsquo;ll see tour announcements and management updates here.
            </div>
          ) : (
            myNotifications.map((notif) => (
              <div
                key={notif.id}
                onClick={() => !notif.readAt && markNotificationRead(notif.id)}
                className={`p-5 rounded-2xl border transition-colors cursor-pointer ${
                  notif.readAt
                    ? 'border-[var(--border-subtle)] bg-[var(--bg-secondary)] opacity-75'
                    : 'border-[var(--accent)]/50 bg-[var(--bg-secondary)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-muted)] mb-1">
                  <span className="uppercase text-[var(--accent)] font-semibold">{notif.type}</span>
                  <span>{new Date(notif.createdAt).toLocaleString()}</span>
                </div>
                <h3 className="font-semibold text-sm text-[var(--text-primary)]">{notif.title}</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1">{notif.body}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
