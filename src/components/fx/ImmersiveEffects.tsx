import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/**
 * FX 1: Live Scroll Progress Ribbon across the top viewport edge
 */
export const ScrollProgressBar: React.FC = () => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2px] z-50 pointer-events-none bg-transparent"
    >
      <div
        className="h-full bg-[var(--accent)] transition-transform duration-75 origin-left"
        style={{ transform: `scaleX(${progress / 100})` }}
      />
    </div>
  );
};

/**
 * FX 2 & 6: Stage Spotlight Cursor + Subtle Analog Film Grain Overlay
 */
export const StageAtmosphereLayer: React.FC = () => {
  const { fxEnabled } = useAuth();

  useEffect(() => {
    if (!fxEnabled) return;
    let rafId = 0;
    const handleMove = (e: PointerEvent) => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        document.documentElement.style.setProperty('--mx', `${e.clientX}px`);
        document.documentElement.style.setProperty('--my', `${e.clientY}px`);
      });
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handleMove);
    };
  }, [fxEnabled]);

  if (!fxEnabled) return null;

  return (
    <>
      <div
        aria-hidden="true"
        className="fx-cursor-spotlight fixed inset-0 z-0 pointer-events-none opacity-80"
      />
      <div
        aria-hidden="true"
        className="fx-film-grain fixed inset-0 z-0 pointer-events-none"
      />
    </>
  );
};

/**
 * FX 7: Floating 35mm Warm Light Dust Canvas
 */
export const EmberCanvas: React.FC<{ className?: string; count?: number }> = ({
  className = '',
  count = 28,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { fxEnabled } = useAuth();

  useEffect(() => {
    if (!fxEnabled) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, rect.width);
      canvas.height = Math.max(1, rect.height);
    };
    resize();
    window.addEventListener('resize', resize);

    const embers = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 0.9 + Math.random() * 2.1,
      vy: 0.25 + Math.random() * 0.65,
      vx: (Math.random() - 0.5) * 0.35,
      alpha: 0.15 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    }));

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const accent =
        getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#e05a33';

      for (const p of embers) {
        p.y -= p.vy;
        p.phase += 0.02;
        p.x += p.vx + Math.sin(p.phase) * 0.2;

        if (p.y < -10) {
          p.y = canvas.height + 10;
          p.x = Math.random() * canvas.width;
        }
        if (p.x < -10) p.x = canvas.width + 10;
        if (p.x > canvas.width + 10) p.x = -10;

        ctx.save();
        ctx.globalAlpha = p.alpha * (0.65 + 0.35 * Math.sin(p.phase * 1.5));
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [fxEnabled, count]);

  if (!fxEnabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 w-full h-full ${className}`}
    />
  );
};

/**
 * FX 3: Magnetic Button — subtle cursor attraction on hover
 */
interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  strength?: number;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  children,
  className = '',
  strength = 0.18,
  onMouseMove,
  onMouseLeave,
  ...rest
}) => {
  const { fxEnabled } = useAuth();
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (fxEnabled) {
      const rect = e.currentTarget.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
      setOffset({ x: Math.max(-8, Math.min(8, dx)), y: Math.max(-6, Math.min(6, dy)) });
    }
    onMouseMove?.(e);
  };

  const handleLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    setOffset({ x: 0, y: 0 });
    onMouseLeave?.(e);
  };

  return (
    <button
      {...rest}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        transform: fxEnabled ? `translate3d(${offset.x}px, ${offset.y}px, 0)` : undefined,
      }}
      className={`fx-tactile ${className}`}
    >
      {children}
    </button>
  );
};

/**
 * FX 4 & 5: 3D Perspective Tilt Card with dynamic glare reflection
 */
interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
}

export const TiltCard: React.FC<TiltCardProps> = ({
  children,
  className = '',
  maxTilt = 7,
}) => {
  const { fxEnabled } = useAuth();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!fxEnabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * maxTilt * 2;
    const rx = (0.5 - py) * maxTilt * 2;
    setTilt({ rx, ry, gx: px * 100, gy: py * 100, active: true });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        transform: fxEnabled
          ? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
          : undefined,
        transition: tilt.active
          ? 'transform 90ms ease-out'
          : 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className={`relative will-change-transform ${className}`}
    >
      {children}
      {fxEnabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.16), transparent 58%)`,
          }}
        />
      )}
    </div>
  );
};

/**
 * FX 8: Kinetic Scroll Reveal (Zero-latency DOM presence, smooth settle on view)
 */
interface RevealOnScrollProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

export const RevealOnScroll: React.FC<RevealOnScrollProps> = ({
  children,
  className = '',
  delayMs = 0,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: `${delayMs}ms`,
      }}
      className={`transition-all duration-500 ease-out will-change-transform ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      } ${className}`}
    >
      {children}
    </div>
  );
};

/**
 * FX 12: Live Audio Equalizer Bars
 */
export const AudioEqualizer: React.FC<{ bars?: number; className?: string }> = ({
  bars = 5,
  className = '',
}) => {
  const delays = [0, 140, 280, 90, 210, 320];
  return (
    <div
      aria-hidden="true"
      className={`inline-flex items-end gap-[2.5px] h-4 ${className}`}
    >
      {Array.from({ length: bars }).map((_, idx) => (
        <span
          key={idx}
          className="fx-eq-bar w-[2.5px] h-full rounded-full bg-[var(--accent)]"
          style={{ animationDelay: `${delays[idx % delays.length]}ms` }}
        />
      ))}
    </div>
  );
};

/**
 * FX 15: Infinite Kinetic Tour Marquee Ribbon
 */
export const TourMarquee: React.FC<{ items: string[] }> = ({ items }) => {
  const doubled = [...items, ...items];
  return (
    <div className="relative overflow-hidden border-y border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-3 select-none">
      <div className="fx-marquee-track items-center gap-8 text-xs font-mono tracking-widest uppercase text-[var(--text-secondary)]">
        {doubled.map((item, i) => (
          <span key={i} className="inline-flex items-center gap-8 whitespace-nowrap">
            <span className={i % 2 === 0 ? 'text-[var(--text-primary)] font-semibold' : ''}>
              {item}
            </span>
            <span className="text-[var(--accent)]" aria-hidden="true">
              /
            </span>
          </span>
        ))}
      </div>
    </div>
  );
};

/**
 * FX 17: Tabular Animated Stat Counter
 */
export const AnimatedCounter: React.FC<{
  target: number;
  suffix?: string;
  prefix?: string;
  durationMs?: number;
}> = ({ target, suffix = '', prefix = '', durationMs = 750 }) => {
  const [val, setVal] = useState(target);
  const ref = useRef<HTMLSpanElement | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !startedRef.current) {
          startedRef.current = true;
          const start = performance.now();
          const tick = (now: number) => {
            const t = Math.min(1, (now - start) / durationMs);
            const eased = 1 - Math.pow(1 - t, 3);
            setVal(Math.round(target * eased));
            if (t < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
          obs.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [target, durationMs]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {val.toLocaleString()}
      {suffix}
    </span>
  );
};

/**
 * FX 30: Animated Acoustic Section Divider
 */
export const WaveDivider: React.FC = () => (
  <div
    aria-hidden="true"
    className="fx-wave-divider relative w-full h-px bg-[var(--border-subtle)] overflow-hidden"
  />
);

/**
 * FX 29: Floating Back-to-Top Stage Anchor
 */
export const BackToTopButton: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Scroll back to top"
      className="fixed bottom-6 right-6 z-40 w-11 h-11 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] shadow-lg flex items-center justify-center fx-tactile"
    >
      <ArrowUp className="w-4 h-4" />
    </button>
  );
};
