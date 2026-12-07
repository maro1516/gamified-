import React from 'react';

interface BrandEmblemProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
}

/**
 * Custom inline SVG title emblem & Moroccan 8-point zellige star rosette
 * faithfully reflecting moroccoaitour.com's authentic visual identity.
 */
export const BrandEmblem: React.FC<BrandEmblemProps> = ({
  variant = 'light',
  compact = false,
}) => {
  const moroccoColor = variant === 'dark' ? '#6EE7B7' : '#0F4C3A';
  const tourColor = variant === 'dark' ? '#EAB308' : '#8C6A1C';
  const tileBg = variant === 'dark' ? 'rgba(15, 23, 42, 0.85)' : '#EFECE4';
  const tileBorder = variant === 'dark' ? 'rgba(234, 179, 8, 0.45)' : '#D6CEBE';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <svg
        width={compact ? 36 : 44}
        height={compact ? 36 : 44}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="44"
          height="44"
          rx="12"
          fill={tileBg}
          stroke={tileBorder}
          strokeWidth="1.5"
        />
        {/* Outer octagonal brass ring */}
        <circle
          cx="24"
          cy="24"
          r="16"
          stroke="#8C6A1C"
          strokeWidth="1"
          strokeDasharray="2 2"
          opacity="0.7"
        />
        {/* 8-Pointed Moroccan Zellige Star (Khatam) */}
        <rect
          x="14"
          y="14"
          width="20"
          height="20"
          fill="#0F4C3A"
          stroke="#D4AF37"
          strokeWidth="1.2"
        />
        <rect
          x="14"
          y="14"
          width="20"
          height="20"
          transform="rotate(45 24 24)"
          fill="#0F4C3A"
          stroke="#D4AF37"
          strokeWidth="1.2"
        />
        {/* Inner brass rosette core */}
        <circle cx="24" cy="24" r="5" fill="#D4AF37" />
        <circle cx="24" cy="24" r="2.2" fill="#0F4C3A" />
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className="text-[11px] font-bold tracking-[0.22em] uppercase"
          style={{ color: moroccoColor }}
        >
          Morocco
        </span>
        <div className="flex items-baseline gap-2 mt-0.5">
          <span
            className={`font-display font-bold tracking-tight ${
              compact ? 'text-lg' : 'text-2xl'
            }`}
            style={{ color: tourColor }}
          >
            AI Tour
          </span>
          <span
            className={`text-xs font-medium ${
              variant === 'dark' ? 'text-stone-300' : 'text-slate-600'
            }`}
          >
            · World Explorer
          </span>
        </div>
      </div>
    </div>
  );
};

interface StampSocketIconProps {
  state: 'empty' | 'unlocked';
  size?: number;
}

/**
 * Code-authored SVG HUD pip socket with dark outer silhouette, interior structural detail,
 * and top highlight + state fill per game HUD craft rules.
 */
export const StampSocketIcon: React.FC<StampSocketIconProps> = ({
  state,
  size = 22,
}) => {
  const isUnlocked = state === 'unlocked';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Dark outer silhouette */}
      <polygon
        points="12,1.5 15.2,5.2 20,5.2 20,10 23.5,12 20,14 20,18.8 15.2,18.8 12,22.5 8.8,18.8 4,18.8 4,14 0.5,12 4,10 4,5.2 8.8,5.2"
        fill={isUnlocked ? '#14332B' : '#0F172A'}
        stroke={isUnlocked ? '#FACC15' : '#64748B'}
        strokeWidth="1.5"
      />
      {/* Interior structural zellige star */}
      <polygon
        points="12,5 14.2,9.4 19,10.1 15.5,13.5 16.3,18.3 12,16 7.7,18.3 8.5,13.5 5,10.1 9.8,9.4"
        fill={isUnlocked ? '#EAB308' : 'rgba(148, 163, 184, 0.16)'}
        stroke={isUnlocked ? '#FEF08A' : 'rgba(148, 163, 184, 0.38)'}
        strokeWidth="1"
      />
      {isUnlocked && <circle cx="12" cy="11.5" r="2" fill="#FEF9C3" />}
    </svg>
  );
};
