import React, { useState } from 'react';
import { Menu, X, User as UserIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AdaptiveToolbar } from './AdaptiveToolbar';

interface HeaderProps {
  currentRoute: string;
  navigate: (route: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ currentRoute, navigate }) => {
  const { currentUser } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { label: 'Music', route: '/music' },
    { label: 'Tour', route: '/tour' },
    { label: 'Diary Club', route: '/fan-club' },
    { label: 'About', route: '/about' },
    { label: 'Merch', route: '/merch' },
  ];

  const handleNav = (route: string) => {
    navigate(route);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-xl transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Editorial Wordmark */}
        <button
          onClick={() => handleNav('/')}
          className="flex items-baseline gap-2.5 text-left group focus:outline-none shrink-0"
          aria-label="DANA Official Home"
        >
          <span className="font-display text-2xl font-semibold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors whitespace-nowrap">
            DANA
          </span>
          <span className="hidden sm:inline text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--text-muted)] whitespace-nowrap">
            Biel/Bienne · CH
          </span>
        </button>

        {/* Zone 2: Primary Navigation (5 items) */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const isActive =
              currentRoute === item.route ||
              (item.route !== '/' && currentRoute.startsWith(item.route));
            return (
              <button
                key={item.route}
                onClick={() => handleNav(item.route)}
                data-active={isActive}
                className={`fx-nav-link py-1 text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'text-[var(--accent)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme Utility + Primary CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden sm:flex">
            <AdaptiveToolbar />
          </div>

          {currentUser ? (
            <button
              onClick={() => handleNav('/account')}
              className="fx-tactile inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent)] whitespace-nowrap shrink-0"
            >
              <UserIcon className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Diary Hub</span>
            </button>
          ) : (
            <button
              onClick={() => handleNav('/signup')}
              className="fx-tactile px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
            >
              Join Diary Club
            </button>
          )}

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle Menu"
            aria-expanded={mobileMenuOpen}
            className="md:hidden p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 pt-3 pb-5 space-y-3">
          <div className="space-y-1">
            {[
              ...navItems,
              { label: 'Media & Press', route: '/media' },
              { label: 'News', route: '/news' },
              { label: 'Contact', route: '/contact' },
            ].map((item) => {
              const isActive =
                currentRoute === item.route ||
                (item.route !== '/' && currentRoute.startsWith(item.route));
              return (
                <button
                  key={item.route}
                  onClick={() => handleNav(item.route)}
                  className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg ${
                    isActive
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
            <AdaptiveToolbar />
            {!currentUser && (
              <button
                onClick={() => handleNav('/signin')}
                className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap"
              >
                Member Sign In
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
