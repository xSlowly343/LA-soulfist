import { useEffect, useState } from 'react';
import { useGuide } from '@/context/GuideContext';
import { getFallbackBadge, getIconUrl } from '@/utils/assetPath';

export type ArkIconVariant =
  | 'evolution'
  | 'enlightenment'
  | 'leap'
  | 'sun'
  | 'moon'
  | 'star'
  | 'chaos'
  | 'generic';

export interface ArkIconProps {
  iconKey?: string;
  fallbackLabel: string;
  variant?: ArkIconVariant;
  size?: number;
  className?: string;
}

const VARIANT_ACCENT_VAR: Record<ArkIconVariant, string> = {
  evolution: 'var(--ark-evolution)',
  enlightenment: 'var(--ark-enlightenment)',
  leap: 'var(--ark-leap)',
  sun: 'var(--core-sun)',
  moon: 'var(--core-moon)',
  star: 'var(--core-star)',
  chaos: 'var(--core-chaos)',
  generic: 'var(--color-accent)',
};

const ANCIENT_CORE_KEY_RE = /^(?:ark\/)?(?:order|chaos)-(?:sun|moon|star)(?:-core)?$/i;

function isAncientCoreIcon(iconKey?: string): boolean {
  return Boolean(iconKey && ANCIENT_CORE_KEY_RE.test(iconKey));
}

function renderGeometricEmblem(variant: ArkIconVariant, strokeColor: string) {
  const glyphClass = 'h-[66%] w-[66%]';
  switch (variant) {
    case 'sun':
      return (
        <svg viewBox="0 0 32 32" className={glyphClass} fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="5.5" stroke={strokeColor} strokeWidth="1.75" />
          <path
            d="M16 4V8M16 24V28M4 16H8M24 16H28M7.5 7.5L10.3 10.3M21.7 21.7L24.5 24.5M24.5 7.5L21.7 10.3M10.3 21.7L7.5 24.5"
            stroke={strokeColor}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'moon':
      return (
        <svg viewBox="0 0 32 32" className={glyphClass} fill="none" aria-hidden="true">
          <path
            d="M21.8 19.6A8.5 8.5 0 0 1 12.4 10.2A8.5 8.5 0 1 0 21.8 19.6Z"
            stroke={strokeColor}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M21 8V12M19 10H23" stroke={strokeColor} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 32 32" className={glyphClass} fill="none" aria-hidden="true">
          <path
            d="M16 4.5L18.9 13.1L27.5 16L18.9 18.9L16 27.5L13.1 18.9L4.5 16L13.1 13.1L16 4.5Z"
            stroke={strokeColor}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'chaos':
      return (
        <svg viewBox="0 0 32 32" className={glyphClass} fill="none" aria-hidden="true">
          <polygon
            points="16,4 27,16 16,28 5,16"
            stroke={strokeColor}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <polygon
            points="16,9.5 21.5,16 16,22.5 10.5,16"
            stroke={strokeColor}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'evolution':
      return (
        <svg viewBox="0 0 32 32" className={glyphClass} fill="none" aria-hidden="true">
          <polygon
            points="16,4 26.4,10 26.4,22 16,28 5.6,22 5.6,10"
            stroke={strokeColor}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="16" r="3.5" stroke={strokeColor} strokeWidth="1.5" />
        </svg>
      );
    case 'enlightenment':
      return (
        <svg viewBox="0 0 32 32" className={glyphClass} fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="9.5" stroke={strokeColor} strokeWidth="1.65" />
          <path
            d="M16 7.5L21 16L16 24.5L11 16L16 7.5Z"
            stroke={strokeColor}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'leap':
      return (
        <svg viewBox="0 0 32 32" className={glyphClass} fill="none" aria-hidden="true">
          <path
            d="M16 5L26 24H6L16 5Z"
            stroke={strokeColor}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M16 12V20" stroke={strokeColor} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'generic':
    default:
      return null;
  }
}

/**
 * Отрисовывает локальную иконку Системы или Созвездий А.Р.К. из `public/icons/manifest.json`.
 * Для Древних ядер Порядка и Хаоса сохраняет оригинальное светло-золотое обрамление без тёмного фильтра.
 */
export function ArkIcon({
  iconKey,
  fallbackLabel,
  variant = 'generic',
  size = 32,
  className = '',
}: ArkIconProps) {
  const { iconManifest } = useGuide();
  const resolvedUrl = getIconUrl(iconKey, 'ark', iconManifest);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [resolvedUrl]);

  const accentVar = VARIANT_ACCENT_VAR[variant];
  const ancientCore = isAncientCoreIcon(iconKey);
  const radiusClass = ancientCore
    ? 'rounded-md'
    : size <= 28
      ? 'rounded-[var(--radius-xs)]'
      : 'rounded-[var(--radius-sm)]';

  if (resolvedUrl && !hasError) {
    if (ancientCore) {
      return (
        <span
          className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-[var(--border-default)] ${className}`}
          style={{
            width: `${size}px`,
            height: `${size}px`,
          }}
          aria-hidden="true"
        >
          <img
            src={resolvedUrl}
            alt=""
            width={size}
            height={size}
            decoding="async"
            onError={() => setHasError(true)}
            className="block h-full w-full object-cover"
          />
        </span>
      );
    }

    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden border ${radiusClass} ${className}`}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          backgroundColor: 'var(--color-paper-3)',
          borderColor: `color-mix(in oklch, ${accentVar} 40%, var(--color-rule))`,
        }}
        aria-hidden="true"
      >
        <img
          src={resolvedUrl}
          alt=""
          width={size}
          height={size}
          decoding="async"
          onError={() => setHasError(true)}
          className="block h-full w-full object-cover"
        />
      </span>
    );
  }

  const emblem = renderGeometricEmblem(variant, accentVar);
  const fallback = getFallbackBadge(fallbackLabel, 'ark');

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center border ${radiusClass} ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundColor: `color-mix(in oklch, ${accentVar} 12%, var(--color-paper-3))`,
        borderColor: `color-mix(in oklch, ${accentVar} 38%, var(--color-rule))`,
      }}
      aria-hidden="true"
    >
      {emblem ?? (
        <span
          className={size <= 28 ? 'text-[10px] font-semibold' : 'text-xs font-semibold'}
          style={{ color: accentVar || fallback.textColor }}
        >
          {fallback.initials}
        </span>
      )}
    </span>
  );
}
