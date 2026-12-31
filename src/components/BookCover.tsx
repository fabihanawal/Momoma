import React, { useState } from 'react';
import type { CoverTheme, Lang } from '../types';

interface BookCoverProps {
  titleBn: string;
  titleEn: string;
  authorBn: string;
  authorEn: string;
  coverUrl?: string;
  coverTheme?: CoverTheme;
  lang: Lang;
  className?: string;
  compact?: boolean;
  showPublisher?: boolean;
}

const THEME_STYLES: Record<
  CoverTheme,
  { bg: string; spine: string; frame: string; text: string; muted: string; accent: string }
> = {
  emerald: {
    bg: 'from-[#0C5E48] via-[#0A4D3B] to-[#063327]',
    spine: 'bg-[#04241B]/60',
    frame: 'border-[#D9B873]/40',
    text: 'text-[#FDFBF7]',
    muted: 'text-[#D9E8E2]/85',
    accent: '#D9B873',
  },
  navy: {
    bg: 'from-[#112D4E] via-[#0B2239] to-[#071626]',
    spine: 'bg-[#040D17]/70',
    frame: 'border-[#E6A95C]/35',
    text: 'text-[#F8FAFC]',
    muted: 'text-[#CBD5E1]/85',
    accent: '#E6A95C',
  },
  amber: {
    bg: 'from-[#9A4E15] via-[#7E3C0E] to-[#562707]',
    spine: 'bg-[#3D1B05]/65',
    frame: 'border-[#F7DFBE]/35',
    text: 'text-[#FFFDF9]',
    muted: 'text-[#F4E3CE]/85',
    accent: '#F7DFBE',
  },
  cream: {
    bg: 'from-[#F7F2E8] via-[#EFE7D8] to-[#E5DAC6]',
    spine: 'bg-[#C4B59A]/45',
    frame: 'border-[#0A7B5C]/30',
    text: 'text-[#0B2239]',
    muted: 'text-[#334155]/85',
    accent: '#0A7B5C',
  },
  teal: {
    bg: 'from-[#14535E] via-[#0E3F48] to-[#082A30]',
    spine: 'bg-[#051C20]/65',
    frame: 'border-[#E2C285]/35',
    text: 'text-[#F8FAFC]',
    muted: 'text-[#D1E5E8]/85',
    accent: '#E2C285',
  },
  burgundy: {
    bg: 'from-[#6B2435] via-[#511926] to-[#360F19]',
    spine: 'bg-[#260911]/70',
    frame: 'border-[#E5C690]/35',
    text: 'text-[#FDF9F6]',
    muted: 'text-[#EAD8DC]/85',
    accent: '#E5C690',
  },
};

export function BookCover({
  titleBn,
  titleEn,
  authorBn,
  authorEn,
  coverUrl,
  coverTheme = 'emerald',
  lang,
  className = '',
  compact = false,
  showPublisher = true,
}: BookCoverProps) {
  const [imgError, setImgError] = useState(false);
  const title = lang === 'bn' ? titleBn : titleEn;
  const author = lang === 'bn' ? authorBn : authorEn;
  const theme = THEME_STYLES[coverTheme] || THEME_STYLES.emerald;

  if (coverUrl && !imgError) {
    return (
      <div
        className={`relative aspect-[3/4] w-full overflow-hidden rounded-[6px] bg-slate-100 shadow-[0_8px_20px_-6px_rgba(11,34,57,0.18)] ${className}`}
      >
        <img
          src={coverUrl}
          alt={title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-black/20 to-transparent"
          aria-hidden="true"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden rounded-[6px] bg-gradient-to-br ${theme.bg} shadow-[0_10px_22px_-8px_rgba(11,34,57,0.28)] select-none ${className}`}
      role="img"
      aria-label={title}
    >
      {/* Subtle spine crease */}
      <div
        className={`pointer-events-none absolute inset-y-0 left-0 ${compact ? 'w-1.5' : 'w-3'} ${theme.spine} border-r border-white/10`}
        aria-hidden="true"
      />
      {/* Delicate geometric emblem watermark in corner */}
      <svg
        viewBox="0 0 120 120"
        className="pointer-events-none absolute -right-6 -bottom-6 h-28 w-28 opacity-[0.11]"
        aria-hidden="true"
      >
        <circle cx="60" cy="60" r="46" fill="none" stroke={theme.accent} strokeWidth="1.5" />
        <polygon
          points="60,18 94,60 60,102 26,60"
          fill="none"
          stroke={theme.accent}
          strokeWidth="1.2"
        />
        <circle cx="60" cy="60" r="18" fill="none" stroke={theme.accent} strokeWidth="1.2" />
      </svg>

      {/* Inner hairline border frame */}
      <div
        className={`relative flex h-full w-full flex-col justify-between ${
          compact ? 'p-2.5 pl-3.5' : 'p-4 pl-6'
        }`}
      >
        <div
          className={`flex h-full w-full flex-col justify-between border ${theme.frame} ${
            compact ? 'p-2' : 'p-3.5'
          }`}
        >
          <div className="flex flex-col items-center text-center">
            <span
              className="mb-2 block h-0.5 w-7 opacity-70"
              style={{ backgroundColor: theme.accent }}
              aria-hidden="true"
            />
            <p
              className={`font-semibold leading-snug tracking-tight ${theme.text} ${
                compact ? 'text-[10px] line-clamp-3' : 'text-sm sm:text-[15px] line-clamp-4'
              }`}
              style={{ textWrap: 'balance' }}
            >
              {title}
            </p>
          </div>

          <div className="flex flex-col items-center gap-1 text-center">
            <p
              className={`${theme.muted} line-clamp-1 font-medium ${
                compact ? 'text-[9px]' : 'text-[11px]'
              }`}
            >
              {author}
            </p>
            {showPublisher && !compact && (
              <div className="mt-1.5 flex items-center gap-1.5 border-t border-current/15 pt-1.5 opacity-80">
                <span className={`text-[10px] font-medium tracking-wide ${theme.muted}`}>
                  মমমা প্রকাশনী
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
