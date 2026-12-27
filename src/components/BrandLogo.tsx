import React from "react";

export function BrandLogo({
  compact = false,
  idSuffix = "brand",
}: {
  compact?: boolean;
  animated?: boolean;
  idSuffix?: string;
}) {
  return (
    <div className="inline-flex items-center gap-2 sm:gap-3 select-none group min-w-0">
      <div className="relative flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/50 bg-gradient-to-br from-[#1d1910] via-[#0e0d0b] to-[#1a150b] shadow-[0_0_24px_-6px_rgba(212,175,55,0.45)] group-hover:border-[#f1d78a]/80 transition-colors">
        <svg viewBox="0 0 40 40" className="h-6 w-6" fill="none" aria-hidden="true">
          <defs>
            <linearGradient
              id={`vsrGold-${idSuffix}`}
              x1="0"
              y1="0"
              x2="40"
              y2="40"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FFF1C2" />
              <stop offset="48%" stopColor="#D4AF37" />
              <stop offset="100%" stopColor="#9C7A1F" />
            </linearGradient>
          </defs>
          <path
            d="M20 3L35 12V28L20 37L5 28V12L20 3Z"
            stroke={`url(#vsrGold-${idSuffix})`}
            strokeWidth="1.4"
            opacity="0.7"
          />
          <path
            d="M11 13.5L17.2 26.5L23 13.5"
            stroke={`url(#vsrGold-${idSuffix})`}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M22.5 23.5C23.6 25.4 25.7 26.2 27.6 25.4C29.4 24.6 29.8 22.4 28.4 21.1C27.2 20 24.5 19.6 23.8 18.1C23.1 16.6 24.1 14.8 26 14.6C27.5 14.4 28.8 15 29.4 16"
            stroke={`url(#vsrGold-${idSuffix})`}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {!compact && (
        <div className="flex flex-col leading-none min-w-0">
          <span className="font-display text-[11.5px] sm:text-[15px] font-semibold tracking-[0.16em] sm:tracking-[0.22em] text-gold-gradient whitespace-nowrap">
            VISHNU SAI
          </span>
          <span className="mt-1 text-[8px] sm:text-[10px] font-medium tracking-[0.24em] sm:tracking-[0.34em] text-[#cfc5ae]/80 uppercase whitespace-nowrap">
            Readymades
          </span>
        </div>
      )}
    </div>
  );
}
