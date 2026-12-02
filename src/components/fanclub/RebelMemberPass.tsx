import React from 'react';
import { ShieldCheck, Disc3, MapPin } from 'lucide-react';
import { TiltCard } from '../fx/ImmersiveEffects';
import { ARTIST_MEDIA } from '../../data/artist-media';

interface DiaryMemberPassProps {
  memberName?: string;
  cityLabel?: string;
  memberId?: string;
  tierLabel?: string;
}

export const RebelMemberPass: React.FC<DiaryMemberPassProps> = ({
  memberName = 'Diary Club Member',
  cityLabel = 'Biel/Bienne · CH',
  memberId = 'DC-2026-0847',
  tierLabel = 'Verified Diary Club Pass',
}) => {
  return (
    <TiltCard maxTilt={8} className="w-full max-w-md mx-auto">
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-secondary)] shadow-2xl">
        {/* Warm 35mm Ambient Artwork Strip */}
        <div className="relative h-28 overflow-hidden border-b border-[var(--border-subtle)]">
          <img
            src={ARTIST_MEDIA.tearyEyedVinyl}
            alt="DANA Teary-Eyed marbled vinyl texture"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-55 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-secondary)] via-[var(--bg-secondary)]/55 to-transparent" />
          <div className="fx-holo-foil absolute inset-0 opacity-60 pointer-events-none" />

          <div className="absolute top-3 left-4 right-4 flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-white/90">
              DANA · Diary Club
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-white/90">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Official Pass</span>
            </span>
          </div>

          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
            <h3 className="font-display text-2xl font-semibold tracking-tight text-white">
              Diary Club
            </h3>
            <Disc3 className="w-5 h-5 text-[var(--accent)]" />
          </div>
        </div>

        {/* Pass Metadata */}
        <div className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)]">
                Member
              </p>
              <p className="text-base font-bold text-[var(--text-primary)] truncate">
                {memberName}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)]">
                Pass ID
              </p>
              <p className="text-xs font-mono font-semibold text-[var(--accent)] tabular-nums">
                {memberId}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[var(--border-subtle)] text-xs">
            <div className="space-y-0.5">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                City Hub
              </p>
              <p className="font-medium text-[var(--text-primary)] flex items-center gap-1 truncate">
                <MapPin className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                <span className="truncate">{cityLabel}</span>
              </p>
            </div>
            <div className="space-y-0.5 text-right">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                Membership
              </p>
              <p className="font-medium text-[var(--text-primary)]">{tierLabel}</p>
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span>Early Swiss/DE presales &amp; bedroom demos</span>
            <span className="font-mono text-[var(--text-secondary)]">officialdanamusic.online</span>
          </div>
        </div>
      </div>
    </TiltCard>
  );
};

export const DiaryMemberPass = RebelMemberPass;
