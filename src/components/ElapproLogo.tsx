import React, { useId } from 'react';

interface ElapproLogoMarkProps {
  size?: number;
  className?: string;
}

/**
 * Official ELAPPRO geometric 'E' electrical engineering monogram.
 * Features a cyan-to-emerald vertical power rail, emerald upper busbar + terminal,
 * middle high-frequency pulse busbar, and silver-white lower busbar + terminal.
 */
export const ElapproLogoMark: React.FC<ElapproLogoMarkProps> = ({
  size = 32,
  className = '',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const railGrad = `elappro-rail-${uid}`;
  const pulseGrad = `elappro-pulse-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      width={size}
      height={size}
      className={className}
      aria-label="ELAPPRO Logo"
    >
      <defs>
        <linearGradient id={railGrad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#22D3EE" />
          <stop offset="55%" stopColor="#14B8A6" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <linearGradient id={pulseGrad} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>
      <rect width="128" height="128" rx="28" fill="#0B1220" />
      <path
        d="M28 0V128 M64 0V128 M100 0V128 M0 28H128 M0 64H128 M0 100H128"
        stroke="#182438"
        strokeWidth="1.2"
      />
      <rect
        x="4"
        y="4"
        width="120"
        height="120"
        rx="25"
        fill="none"
        stroke="#243552"
        strokeWidth="2"
      />
      <rect x="28" y="26" width="14" height="76" rx="2" fill={`url(#${railGrad})`} />
      <line
        x1="45"
        y1="34"
        x2="86"
        y2="34"
        stroke="#10B981"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <circle cx="93" cy="34" r="6.5" fill="#0B1220" stroke="#10B981" strokeWidth="4.5" />
      <path
        d="M42 64 H58 L64 51 L68 77 L74 64 H88"
        fill="none"
        stroke={`url(#${pulseGrad})`}
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="45"
        y1="94"
        x2="86"
        y2="94"
        stroke="#E2E8F0"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <circle cx="93" cy="94" r="6.5" fill="#0B1220" stroke="#E2E8F0" strokeWidth="4.5" />
    </svg>
  );
};

interface ElapproBrandLockupProps {
  iconSize?: number;
  showSubtitle?: boolean;
  showPoweredBy?: boolean;
  compact?: boolean;
}

export const ElapproBrandLockup: React.FC<ElapproBrandLockupProps> = ({
  iconSize = 34,
  showSubtitle = true,
  showPoweredBy = false,
  compact = false,
}) => {
  return (
    <div dir="ltr" className="inline-flex items-center gap-2.5 min-w-0">
      <ElapproLogoMark size={iconSize} className="shrink-0 shadow-sm" />
      <div className="min-w-0 leading-tight">
        <div
          className={`font-extrabold tracking-[0.14em] text-white ${
            compact ? 'text-xs' : 'text-sm sm:text-base'
          }`}
        >
          ELAP<span className="text-emerald-400">PRO</span>
        </div>
        {showSubtitle && (
          <div className="text-[10px] font-semibold text-sky-300/90 tracking-wide truncate">
            Electrical Design &amp; Simulation
          </div>
        )}
        {showPoweredBy && (
          <div className="text-[9.5px] font-medium text-slate-400 truncate mt-0.5">
            Powered by Eng Mohammad
          </div>
        )}
      </div>
    </div>
  );
};
