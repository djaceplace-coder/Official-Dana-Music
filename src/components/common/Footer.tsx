import React from 'react';
import { ExternalLink, Shield } from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';

interface FooterProps {
  navigate: (route: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ navigate }) => {
  const { siteSettings } = useDatabase();

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, route: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    navigate(route);
  };

  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Column 1: Artist Brand */}
          <div className="space-y-3">
            <h3 className="font-display text-2xl font-semibold text-[var(--text-primary)] tracking-tight">
              DANA
            </h3>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Official website of Swiss pop &amp; soul singer-songwriter Dana Burkhard on{' '}
              <span className="text-[var(--text-secondary)] font-mono">officialdanamusic.online</span>.
              Recorded with Mouthwatering Records from Biel/Bienne, Switzerland.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {siteSettings.socialLinks?.spotify && (
                <a
                  href={siteSettings.socialLinks.spotify}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] flex items-center gap-1"
                >
                  <span>Spotify</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {siteSettings.socialLinks?.youtube && (
                <a
                  href={siteSettings.socialLinks.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] flex items-center gap-1"
                >
                  <span>YouTube</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {siteSettings.socialLinks?.tiktok && (
                <a
                  href={siteSettings.socialLinks.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] flex items-center gap-1"
                >
                  <span>TikTok</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {siteSettings.socialLinks?.instagram && (
                <a
                  href={siteSettings.socialLinks.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] flex items-center gap-1"
                >
                  <span>Instagram</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {siteSettings.socialLinks?.facebook && (
                <a
                  href={siteSettings.socialLinks.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] flex items-center gap-1"
                >
                  <span>Facebook</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {siteSettings.socialLinks?.tidal && (
                <a
                  href={siteSettings.socialLinks.tidal}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] flex items-center gap-1"
                >
                  <span>TIDAL</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {siteSettings.socialLinks?.deezer && (
                <a
                  href={siteSettings.socialLinks.deezer}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] flex items-center gap-1"
                >
                  <span>Deezer</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {siteSettings.socialLinks?.amazonMusic && (
                <a
                  href={siteSettings.socialLinks.amazonMusic}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] flex items-center gap-1"
                >
                  <span>Amazon</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          {/* Column 2: Explore */}
          <div className="space-y-3">
            <h4 className="text-xs font-mono font-semibold uppercase tracking-widest text-[var(--text-primary)]">
              Catalog &amp; Live
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="/music"
                  onClick={(e) => handleLinkClick(e, '/music')}
                  className="hover:text-[var(--text-primary)]"
                >
                  Complete Discography
                </a>
              </li>
              <li>
                <a
                  href="/music/listen"
                  onClick={(e) => handleLinkClick(e, '/music/listen')}
                  className="hover:text-[var(--text-primary)]"
                >
                  Official Listen Hub
                </a>
              </li>
              <li>
                <a
                  href="/tour"
                  onClick={(e) => handleLinkClick(e, '/tour')}
                  className="hover:text-[var(--text-primary)]"
                >
                  Tour &amp; City Hubs
                </a>
              </li>
              <li>
                <a
                  href="/tour/archive"
                  onClick={(e) => handleLinkClick(e, '/tour/archive')}
                  className="hover:text-[var(--text-primary)]"
                >
                  200+ Shows Archive
                </a>
              </li>
              <li>
                <a
                  href="/merch"
                  onClick={(e) => handleLinkClick(e, '/merch')}
                  className="hover:text-[var(--text-primary)]"
                >
                  Vinyl &amp; Merch Store
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Artist & Community */}
          <div className="space-y-3">
            <h4 className="text-xs font-mono font-semibold uppercase tracking-widest text-[var(--text-primary)]">
              Diary Club &amp; Press
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="/fan-club"
                  onClick={(e) => handleLinkClick(e, '/fan-club')}
                  className="hover:text-[var(--text-primary)]"
                >
                  Diary Club Membership
                </a>
              </li>
              <li>
                <a
                  href="/about"
                  onClick={(e) => handleLinkClick(e, '/about')}
                  className="hover:text-[var(--text-primary)]"
                >
                  Biography &amp; Songwriting Credits
                </a>
              </li>
              <li>
                <a
                  href="/media"
                  onClick={(e) => handleLinkClick(e, '/media')}
                  className="hover:text-[var(--text-primary)]"
                >
                  Photos &amp; Media Hub
                </a>
              </li>
              <li>
                <a
                  href="/media/press-kit"
                  onClick={(e) => handleLinkClick(e, '/media/press-kit')}
                  className="hover:text-[var(--text-primary)]"
                >
                  Official Press Kit (EPK)
                </a>
              </li>
              <li>
                <a
                  href="/news"
                  onClick={(e) => handleLinkClick(e, '/news')}
                  className="hover:text-[var(--text-primary)]"
                >
                  News &amp; Dispatches
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Support & Legal */}
          <div className="space-y-3">
            <h4 className="text-xs font-mono font-semibold uppercase tracking-widest text-[var(--text-primary)]">
              Information &amp; Legal
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="/faq"
                  onClick={(e) => handleLinkClick(e, '/faq')}
                  className="hover:text-[var(--text-primary)]"
                >
                  FAQ &amp; Help
                </a>
              </li>
              <li>
                <a
                  href="/contact"
                  onClick={(e) => handleLinkClick(e, '/contact')}
                  className="hover:text-[var(--text-primary)]"
                >
                  Contact, Press &amp; Booking
                </a>
              </li>
              <li>
                <a
                  href="/privacy"
                  onClick={(e) => handleLinkClick(e, '/privacy')}
                  className="hover:text-[var(--text-primary)]"
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  href="/terms"
                  onClick={(e) => handleLinkClick(e, '/terms')}
                  className="hover:text-[var(--text-primary)]"
                >
                  Terms of Use
                </a>
              </li>
              <li>
                <a
                  href="/age-policy"
                  onClick={(e) => handleLinkClick(e, '/age-policy')}
                  className="hover:text-[var(--text-primary)]"
                >
                  Explicit Content &amp; Age Policy
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-[var(--text-muted)]">
          <p>{siteSettings.footerText}</p>
          <div className="flex items-center gap-4">
            <a
              href="/cookies"
              onClick={(e) => handleLinkClick(e, '/cookies')}
              className="hover:text-[var(--text-secondary)]"
            >
              Cookie Settings
            </a>
            <a
              href="/accessibility"
              onClick={(e) => handleLinkClick(e, '/accessibility')}
              className="hover:text-[var(--text-secondary)]"
            >
              Accessibility
            </a>
            <a
              href="/admin"
              rel="nofollow"
              onClick={(e) => handleLinkClick(e, '/admin')}
              className="inline-flex items-center gap-1 hover:text-[var(--accent)] transition-colors"
            >
              <Shield className="w-3 h-3" />
              <span>Management</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
