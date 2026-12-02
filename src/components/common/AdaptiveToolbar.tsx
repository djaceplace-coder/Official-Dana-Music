import React from 'react';
import { Palette, Sparkles, Sun, Moon } from 'lucide-react';
import { ThemeAtmosphere, useAuth } from '../../context/AuthContext';

export const AdaptiveToolbar: React.FC = () => {
  const { theme, toggleTheme, atmosphere, setAtmosphere, fxEnabled, toggleFxEnabled } = useAuth();

  const atmosphereOptions: Array<{ id: ThemeAtmosphere; label: string; dot: string }> = [
    { id: 'adaptive', label: 'Auto', dot: 'bg-gradient-to-tr from-[#e05a33] via-[#e09f3e] to-[#d9465f]' },
    { id: 'vinyl', label: 'Vinyl', dot: 'bg-[#e05a33]' },
    { id: 'biel', label: 'Biel', dot: 'bg-[#e09f3e]' },
    { id: 'montreux', label: 'Jazz', dot: 'bg-[#d9465f]' },
  ];

  const cycleAtmosphere = () => {
    const idx = atmosphereOptions.findIndex((o) => o.id === atmosphere);
    const next = atmosphereOptions[(idx + 1) % atmosphereOptions.length];
    setAtmosphere(next.id);
  };

  const currentOpt =
    atmosphereOptions.find((o) => o.id === atmosphere) || atmosphereOptions[0];

  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/90 px-1.5 py-1">
      <button
        onClick={cycleAtmosphere}
        title={`Color mood: ${currentOpt.label} (click to switch)`}
        aria-label={`Color mood: ${currentOpt.label}`}
        className="fx-tactile inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap"
      >
        <span className={`w-2.5 h-2.5 rounded-full ${currentOpt.dot} shrink-0`} />
        <Palette className="w-3.5 h-3.5 hidden sm:inline" />
        <span className="hidden xl:inline">{currentOpt.label}</span>
      </button>

      <button
        onClick={toggleTheme}
        title={theme === 'dark' ? 'Switch to Gallery Daylight Mode' : 'Switch to 35mm Darkroom Mode'}
        aria-label="Toggle Light/Dark theme"
        className="fx-tactile p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
      >
        {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
      </button>

      <button
        onClick={toggleFxEnabled}
        title={fxEnabled ? 'Reduce Ambient Motion' : 'Enable Ambient Motion'}
        aria-label="Toggle ambient motion effects"
        className={`fx-tactile p-1.5 rounded-full transition-colors ${
          fxEnabled
            ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
        }`}
      >
        <Sparkles className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
