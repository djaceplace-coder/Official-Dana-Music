import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DatabaseProvider, useDatabase } from './context/DatabaseContext';
import { isOwnerAdminEmail } from './firebase/config';
import { Header } from './components/common/Header';
import { Footer } from './components/common/Footer';
import { CookieConsent } from './components/common/CookieConsent';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { OrderRequestModal } from './components/orders/OrderRequestModal';
import {
  BackToTopButton,
  ScrollProgressBar,
  StageAtmosphereLayer,
} from './components/fx/ImmersiveEffects';

// Pages
import { HomePage } from './pages/HomePage';
import { MusicPage } from './pages/MusicPage';
import { ReleaseDetailPage } from './pages/ReleaseDetailPage';
import { ListenHubPage } from './pages/ListenHubPage';
import { TourPage } from './pages/TourPage';
import { CityPage } from './pages/CityPage';
import { ShowDetailPage } from './pages/ShowDetailPage';
import { TourArchivePage } from './pages/TourArchivePage';
import { AboutPage } from './pages/AboutPage';
import { MediaHubPage } from './pages/MediaHubPage';
import { PressKitPage } from './pages/PressKitPage';
import { MerchPage } from './pages/MerchPage';
import { NewsPage } from './pages/NewsPage';
import { NewsDetailPage } from './pages/NewsDetailPage';
import { FAQPage } from './pages/FAQPage';
import { ContactPage } from './pages/ContactPage';
import { LegalPage } from './pages/LegalPage';
import { FanClubOverviewPage } from './pages/FanClubOverviewPage';
import { SignUpPage } from './pages/SignUpPage';
import { SignInPage } from './pages/SignInPage';
import { AccountPage } from './pages/AccountPage';

// Admin Subviews
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminMembersPage } from './pages/admin/AdminMembersPage';
import { AdminReleasesPage } from './pages/admin/AdminReleasesPage';
import { AdminShowsPage } from './pages/admin/AdminShowsPage';
import { AdminMerchNewsPage } from './pages/admin/AdminMerchNewsPage';
import { AdminCitiesPage } from './pages/admin/AdminCitiesPage';
import { AdminCopyApprovalPage } from './pages/admin/AdminCopyApprovalPage';
import { AdminOffersPage } from './pages/admin/AdminOffersPage';
import { AdminInboxPage } from './pages/admin/AdminInboxPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminAuditPage } from './pages/admin/AdminAuditPage';

import { Release, Show, NewsPost } from './types/database';

const VALID_ADMIN_SUBROUTES = new Set([
  'overview',
  'orders',
  'members',
  'tours',
  'releases',
  'merch-news',
  'cities',
  'copy',
  'offers',
  'inbox',
  'settings',
  'audit',
]);

function normalizePath(path: string): string {
  if (!path || path === '/') return '/';
  const cleaned = path.split('?')[0].split('#')[0];
  return cleaned.length > 1 && cleaned.endsWith('/') ? cleaned.slice(0, -1) : cleaned;
}

function parseAdminSubroute(path: string): string {
  const norm = normalizePath(path);
  if (norm === '/admin') return 'overview';
  const seg = norm.replace(/^\/admin\//, '').split('/')[0] || 'overview';
  return VALID_ADMIN_SUBROUTES.has(seg) ? seg : 'overview';
}

function AppContent() {
  const {
    currentUser,
    isAdmin,
    adminAccessDenied,
    adminLockLoaded,
    isLoading: authLoading,
    openAdminIfUnlocked,
    sendOwnerVerificationEmail,
    refreshFirebaseUserStatus,
    signOut,
    atmosphere,
  } = useAuth();
  const { releases, shows, cities, newsPosts, siteSettings, loading: dbLoading } = useDatabase();

  const [currentRoute, setCurrentRoute] = useState<string>(() =>
    normalizePath(window.location.pathname || '/')
  );
  const [openingAdmin, setOpeningAdmin] = useState(false);
  const [ownerVerifyBusy, setOwnerVerifyBusy] = useState(false);
  const [ownerVerifyMsg, setOwnerVerifyMsg] = useState('');
  const [selectedRelease, setSelectedRelease] = useState<Release | null>(null);
  const [selectedShow, setSelectedShow] = useState<Show | null>(null);
  const [selectedNewsPost, setSelectedNewsPost] = useState<NewsPost | null>(null);
  const [adminSubroute, setAdminSubroute] = useState<string>(() =>
    parseAdminSubroute(window.location.pathname || '/')
  );

  useEffect(() => {
    const handlePopState = () => {
      const next = normalizePath(window.location.pathname || '/');
      setCurrentRoute(next);
      if (next === '/admin' || next.startsWith('/admin/')) {
        setAdminSubroute(parseAdminSubroute(next));
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Adaptive color mood per route: Vinyl (default), Montreux Jazz (tour), Biel Golden Hour (Diary Club)
  useEffect(() => {
    let resolved: 'vinyl' | 'biel' | 'montreux' = 'vinyl';
    if (atmosphere === 'adaptive') {
      if (currentRoute.startsWith('/tour')) {
        resolved = 'montreux';
      } else if (
        currentRoute.startsWith('/fan-club') ||
        currentRoute.startsWith('/account') ||
        currentRoute.startsWith('/signup')
      ) {
        resolved = 'biel';
      } else {
        resolved = 'vinyl';
      }
    } else {
      resolved = atmosphere;
    }

    if (resolved === 'vinyl') {
      document.documentElement.removeAttribute('data-atmosphere');
    } else {
      document.documentElement.setAttribute('data-atmosphere', resolved);
    }
  }, [atmosphere, currentRoute]);

  const navigate = (route: string) => {
    const normalized = normalizePath(route);
    window.history.pushState({}, '', normalized);
    setCurrentRoute(normalized);
    if (normalized === '/admin' || normalized.startsWith('/admin/')) {
      setAdminSubroute(parseAdminSubroute(normalized));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateAdmin = (sub: string) => {
    const safeSub = VALID_ADMIN_SUBROUTES.has(sub) ? sub : 'overview';
    setAdminSubroute(safeSub);
    const targetPath = safeSub === 'overview' ? '/admin' : `/admin/${safeSub}`;
    if (normalizePath(window.location.pathname) !== targetPath) {
      window.history.pushState({}, '', targetPath);
      setCurrentRoute(targetPath);
    }
  };

  const handleSelectRelease = (release: Release) => {
    setSelectedRelease(release);
    navigate(`/music/${release.slug}`);
  };

  const handleSelectShow = (show: Show) => {
    setSelectedShow(show);
    const city = cities.find((c) => c.id === show.cityId);
    navigate(`/tour/${city?.slug || 'date'}/${show.id}`);
  };

  const handleSelectNewsPost = (post: NewsPost) => {
    setSelectedNewsPost(post);
    navigate(`/news/${post.slug}`);
  };

  const isAdminRoute = currentRoute === '/admin' || currentRoute.startsWith('/admin/');

  useEffect(() => {
    if (!isAdminRoute || isAdmin) return;
    let active = true;
    setOpeningAdmin(true);
    openAdminIfUnlocked()
      .catch(() => false)
      .finally(() => {
        if (active) setOpeningAdmin(false);
      });
    return () => {
      active = false;
    };
  }, [isAdminRoute, isAdmin, currentUser?.uid]);

  // Admin Portal Routing (Role-Protected)
  if (isAdminRoute) {
    if (!isAdmin) {
      if (!adminLockLoaded || authLoading || openingAdmin) {
        return (
          <div className="min-h-screen bg-[#0c0a09] text-[#f7f3ec] flex flex-col items-center justify-center p-6 text-center space-y-3">
            <div className="w-8 h-8 rounded-full border-2 border-[#e05a33] border-t-transparent animate-spin" />
            <p className="text-xs font-mono uppercase tracking-widest text-stone-400">
              Checking Management Authorization...
            </p>
          </div>
        );
      }
      if (adminAccessDenied) {
        const isOwnerPendingVerify = Boolean(
          currentUser?.email && isOwnerAdminEmail(currentUser.email) && !currentUser.emailVerified
        );
        return (
          <div className="min-h-screen bg-[#0c0a09] text-[#f7f3ec] flex items-center justify-center p-6">
            <div className="max-w-md w-full rounded-2xl border border-white/10 bg-[#151210] p-7 text-center space-y-4">
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#e05a33]">
                {isOwnerPendingVerify ? 'Owner Verification Required' : 'Role Protection · Access Restricted'}
              </p>
              <h1 className="font-display text-2xl font-semibold text-white">
                {isOwnerPendingVerify ? 'Verify Owner Email for Admin Access' : 'Management Role Required'}
              </h1>
              <p className="text-xs text-stone-400 leading-relaxed">
                {isOwnerPendingVerify ? (
                  <>
                    Signed in as <code className="text-stone-200">{currentUser?.email}</code>. Verify
                    your email once so Cloud Firestore Rules unlock full management access.
                  </>
                ) : (
                  <>
                    You are currently signed in with a standard Diary Club Member account (role:{' '}
                    <code className="text-stone-200">member</code>). Switch to an authorized
                    management account to enter the Operations Console.
                  </>
                )}
              </p>
              {ownerVerifyMsg && (
                <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg p-2.5">
                  {ownerVerifyMsg}
                </p>
              )}
              <div className="flex flex-col sm:flex-row gap-2.5 pt-2 justify-center flex-wrap">
                {isOwnerPendingVerify && (
                  <>
                    <button
                      type="button"
                      disabled={ownerVerifyBusy}
                      onClick={async () => {
                        setOwnerVerifyBusy(true);
                        setOwnerVerifyMsg('');
                        try {
                          await sendOwnerVerificationEmail();
                          setOwnerVerifyMsg(
                            `Verification email sent to ${currentUser?.email}. Click the link in your inbox, then press I've Verified.`
                          );
                        } catch (err) {
                          setOwnerVerifyMsg(
                            err instanceof Error ? err.message : 'Unable to send verification link.'
                          );
                        } finally {
                          setOwnerVerifyBusy(false);
                        }
                      }}
                      className="px-4 py-2.5 rounded-xl bg-amber-500 text-black text-xs font-bold hover:bg-amber-400 disabled:opacity-50"
                    >
                      Send Verification Link
                    </button>
                    <button
                      type="button"
                      disabled={ownerVerifyBusy}
                      onClick={async () => {
                        setOwnerVerifyBusy(true);
                        setOwnerVerifyMsg('');
                        try {
                          const ok = await refreshFirebaseUserStatus();
                          if (!ok) {
                            setOwnerVerifyMsg(
                              'Still waiting for verification click in your email inbox.'
                            );
                          }
                        } catch (err) {
                          setOwnerVerifyMsg(
                            err instanceof Error ? err.message : 'Unable to refresh status.'
                          );
                        } finally {
                          setOwnerVerifyBusy(false);
                        }
                      }}
                      className="px-4 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 text-xs font-semibold hover:bg-emerald-500/20 disabled:opacity-50"
                    >
                      I&apos;ve Verified
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/account')}
                  className="px-4 py-2.5 rounded-xl border border-white/15 text-xs font-semibold text-stone-200 hover:text-white"
                >
                  Open My Diary Hub
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await signOut();
                    await openAdminIfUnlocked().catch(() => false);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#e05a33] text-white text-xs font-semibold hover:bg-[#ee6f49]"
                >
                  Sign Out &amp; Switch to Admin
                </button>
              </div>
            </div>
          </div>
        );
      }
      return (
        <AdminLoginPage
          onSuccess={() => {
            if (!currentRoute.startsWith('/admin')) {
              navigate('/admin');
            }
          }}
          onReturnToSite={() => navigate('/')}
        />
      );
    }

    return (
      <AdminLayout
        currentSubroute={adminSubroute}
        navigateAdmin={navigateAdmin}
        onExitToSite={() => navigate('/')}
      >
        {adminSubroute === 'overview' && <AdminDashboard navigateAdmin={navigateAdmin} />}
        {adminSubroute === 'orders' && <AdminOrdersPage navigateAdmin={navigateAdmin} />}
        {adminSubroute === 'members' && <AdminMembersPage />}
        {adminSubroute === 'releases' && <AdminReleasesPage />}
        {adminSubroute === 'tours' && <AdminShowsPage />}
        {adminSubroute === 'merch-news' && <AdminMerchNewsPage />}
        {adminSubroute === 'cities' && <AdminCitiesPage />}
        {adminSubroute === 'copy' && <AdminCopyApprovalPage />}
        {adminSubroute === 'offers' && <AdminOffersPage />}
        {adminSubroute === 'inbox' && <AdminInboxPage />}
        {adminSubroute === 'settings' && <AdminSettingsPage />}
        {adminSubroute === 'audit' && <AdminAuditPage />}
      </AdminLayout>
    );
  }

  // Maintenance mode check for non-admin public visitors
  if (siteSettings.maintenanceMode && !isAdmin) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <span className="text-xs font-mono uppercase tracking-widest text-[var(--accent)]">
          Scheduled Update
        </span>
        <h1 className="font-display text-4xl font-semibold tracking-tight">DANA Official</h1>
        <p className="text-sm text-[var(--text-secondary)] max-w-md">
          We are currently refreshing tour routing and discography listings on officialdanamusic.online. Please check back shortly.
        </p>
      </div>
    );
  }

  const renderPublicShell = (content: React.ReactNode) => (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)] relative transition-colors">
      <ScrollProgressBar />
      <StageAtmosphereLayer />
      <Header currentRoute={currentRoute} navigate={navigate} />
      <main
        key={currentRoute}
        className="relative z-10 flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 w-full fx-route-enter"
      >
        {content}
      </main>
      <Footer navigate={navigate} />
      <BackToTopButton />
      <CookieConsent />
      <OrderRequestModal navigate={navigate} />
    </div>
  );

  const renderLoadingView = (label: string) =>
    renderPublicShell(
      <div className="py-24 flex flex-col items-center justify-center text-center space-y-3">
        <div className="w-7 h-7 rounded-full border-2 border-[var(--accent)] border-t-transparent animate-spin" />
        <p className="text-xs font-mono uppercase tracking-widest text-[var(--text-muted)]">
          {label}
        </p>
      </div>
    );

  if (currentRoute === '/music/latest') {
    const latest = releases[0];
    if (latest) {
      return renderPublicShell(
        <ReleaseDetailPage
          release={latest}
          onBack={() => navigate('/music')}
          onSelectRelease={handleSelectRelease}
        />
      );
    }
  }

  if (
    currentRoute.startsWith('/music/') &&
    currentRoute !== '/music/listen' &&
    currentRoute !== '/music/latest'
  ) {
    const slug = decodeURIComponent(currentRoute.replace('/music/', '').split('/')[0] || '');
    const found =
      releases.find((r) => r.slug.toLowerCase() === slug.toLowerCase() || r.id === slug) ||
      (selectedRelease?.slug === slug ? selectedRelease : null);
    if (found) {
      return renderPublicShell(
        <ReleaseDetailPage
          release={found}
          onBack={() => navigate('/music')}
          onSelectRelease={handleSelectRelease}
        />
      );
    }
    if (dbLoading) {
      return renderLoadingView('Loading Release...');
    }
    return renderPublicShell(
      <MusicPage navigate={navigate} onSelectRelease={handleSelectRelease} />
    );
  }

  if (currentRoute.startsWith('/tour/') && currentRoute !== '/tour/archive') {
    const tourParts = currentRoute.replace(/^\/tour\//, '').split('/').filter(Boolean);
    if (tourParts.length >= 2) {
      const citySlug = decodeURIComponent(tourParts[0]);
      const showId = decodeURIComponent(tourParts[1]);
      const foundShow =
        shows.find((s) => s.id === showId) ||
        (selectedShow?.id === showId ? selectedShow : null);
      if (foundShow) {
        return renderPublicShell(
          <ShowDetailPage
            show={foundShow}
            onBack={() => navigate('/tour')}
            navigate={navigate}
          />
        );
      }
      if (dbLoading) {
        return renderLoadingView('Loading Live Date...');
      }
      const fallbackCity = cities.find(
        (c) => c.slug.toLowerCase() === citySlug.toLowerCase() || c.id === citySlug
      );
      if (fallbackCity) {
        return renderPublicShell(
          <CityPage city={fallbackCity} navigate={navigate} onSelectShow={handleSelectShow} />
        );
      }
      return renderPublicShell(<TourPage navigate={navigate} onSelectShow={handleSelectShow} />);
    }

    if (tourParts.length === 1) {
      const slug = decodeURIComponent(tourParts[0]);
      const foundCity = cities.find(
        (c) =>
          c.slug.toLowerCase() === slug.toLowerCase() ||
          c.id === slug ||
          c.slug.toLowerCase().startsWith(`${slug.toLowerCase()}-`)
      );
      if (foundCity) {
        return renderPublicShell(
          <CityPage city={foundCity} navigate={navigate} onSelectShow={handleSelectShow} />
        );
      }
      const foundShowDirect = shows.find((s) => s.id === slug);
      if (foundShowDirect) {
        return renderPublicShell(
          <ShowDetailPage
            show={foundShowDirect}
            onBack={() => navigate('/tour')}
            navigate={navigate}
          />
        );
      }
      if (dbLoading) {
        return renderLoadingView('Loading City Hub...');
      }
      return renderPublicShell(<TourPage navigate={navigate} onSelectShow={handleSelectShow} />);
    }
  }

  if (currentRoute.startsWith('/news/') && currentRoute !== '/news') {
    const slug = decodeURIComponent(currentRoute.replace('/news/', '').split('/')[0] || '');
    const foundPost =
      newsPosts.find((p) => p.slug.toLowerCase() === slug.toLowerCase() || p.id === slug) ||
      (selectedNewsPost?.slug === slug ? selectedNewsPost : null);
    if (foundPost) {
      return renderPublicShell(
        <NewsDetailPage
          post={foundPost}
          onBack={() => navigate('/news')}
          onSelectPost={handleSelectNewsPost}
        />
      );
    }
    if (dbLoading) {
      return renderLoadingView('Loading Dispatch...');
    }
    return renderPublicShell(<NewsPage onSelectPost={handleSelectNewsPost} />);
  }

  let pageNode: React.ReactNode = (
    <HomePage
      navigate={navigate}
      onSelectRelease={handleSelectRelease}
      onSelectShow={handleSelectShow}
    />
  );

  if (currentRoute === '/music') {
    pageNode = <MusicPage navigate={navigate} onSelectRelease={handleSelectRelease} />;
  } else if (currentRoute === '/music/listen') {
    pageNode = <ListenHubPage navigate={navigate} onSelectRelease={handleSelectRelease} />;
  } else if (currentRoute === '/tour') {
    pageNode = <TourPage navigate={navigate} onSelectShow={handleSelectShow} />;
  } else if (currentRoute === '/tour/archive') {
    pageNode = (
      <TourArchivePage onBack={() => navigate('/tour')} onSelectShow={handleSelectShow} />
    );
  } else if (currentRoute === '/about') {
    pageNode = <AboutPage />;
  } else if (currentRoute === '/media/press-kit') {
    pageNode = <PressKitPage onBack={() => navigate('/media')} navigate={navigate} />;
  } else if (currentRoute === '/media' || currentRoute.startsWith('/media/')) {
    pageNode = <MediaHubPage navigate={navigate} />;
  } else if (currentRoute === '/merch') {
    pageNode = <MerchPage navigate={navigate} />;
  } else if (currentRoute === '/news') {
    pageNode = <NewsPage onSelectPost={handleSelectNewsPost} />;
  } else if (currentRoute === '/faq') {
    pageNode = <FAQPage />;
  } else if (currentRoute === '/contact') {
    pageNode = <ContactPage />;
  } else if (currentRoute === '/privacy') {
    pageNode = <LegalPage pageType="privacy" onBack={() => navigate('/')} />;
  } else if (currentRoute === '/terms') {
    pageNode = <LegalPage pageType="terms" onBack={() => navigate('/')} />;
  } else if (currentRoute === '/cookies') {
    pageNode = <LegalPage pageType="cookies" onBack={() => navigate('/')} />;
  } else if (currentRoute === '/accessibility') {
    pageNode = <LegalPage pageType="accessibility" onBack={() => navigate('/')} />;
  } else if (currentRoute === '/age-policy') {
    pageNode = <LegalPage pageType="age-policy" onBack={() => navigate('/')} />;
  } else if (currentRoute === '/fan-club') {
    pageNode = <FanClubOverviewPage navigate={navigate} />;
  } else if (currentRoute === '/signup') {
    pageNode = <SignUpPage navigate={navigate} />;
  } else if (currentRoute === '/signin') {
    pageNode = <SignInPage navigate={navigate} />;
  } else if (currentRoute === '/account') {
    pageNode = <AccountPage navigate={navigate} />;
  }

  return renderPublicShell(pageNode);
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <DatabaseProvider>
          <AppContent />
        </DatabaseProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
