/**
 * DANA Official Design Tokens (officialdanamusic.online)
 * Warm 35mm retro-indie editorial palette with WCAG AA contrast in both Dark and Light modes.
 */

export const THEME = {
  colors: {
    dark: {
      bgPrimary: '#0C0A09',
      bgSecondary: '#151210',
      bgElevated: '#1F1A17',
      borderSubtle: 'rgba(248, 240, 232, 0.09)',
      borderFocus: '#E05A33',
      textPrimary: '#F7F3EC',
      textSecondary: '#C5BBB0',
      textMuted: '#8C8277',
      accentPrimary: '#E05A33', // Teary-Eyed marbled burnt-orange / cinnabar
      accentHover: '#EE6F49',
      accentMuted: 'rgba(224, 90, 51, 0.15)',
      statusOnSale: '#10B981',
      statusLowTickets: '#F59E0B',
      statusSoldOut: '#EF4444',
      statusCancelled: '#9CA3AF',
    },
    light: {
      bgPrimary: '#F7F4EE',
      bgSecondary: '#FFFFFF',
      bgElevated: '#EEE8DD',
      borderSubtle: 'rgba(28, 22, 18, 0.1)',
      borderFocus: '#C2410C',
      textPrimary: '#1C1714',
      textSecondary: '#51473F',
      textMuted: '#7A6F65',
      accentPrimary: '#C2410C',
      accentHover: '#9A3412',
      accentMuted: 'rgba(194, 65, 12, 0.11)',
      statusOnSale: '#059669',
      statusLowTickets: '#D97706',
      statusSoldOut: '#DC2626',
      statusCancelled: '#6B7280',
    },
  },
  typography: {
    fontDisplay: "'Fraunces', Georgia, serif",
    fontBody: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
    fontMono: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
  },
  radii: {
    sm: '6px',
    md: '10px',
    lg: '14px',
    full: '9999px',
  },
  transitions: {
    fast: '150ms cubic-bezier(0.4, 0, 0.2, 1)',
    normal: '250ms cubic-bezier(0.4, 0, 0.2, 1)',
  },
};
