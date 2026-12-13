import { useEffect, useState } from 'react';
import { useGuide } from '@/context/GuideContext';
import type { IconCategory } from '@/types/soulfist';
import { getFallbackBadge, getIconUrl } from '@/utils/assetPath';

export interface GameIconProps {
  iconKey?: string;
  category?: IconCategory;
  label: string;
  size?: number;
  className?: string;
  priority?: boolean;
  rounded?: 'xs' | 'sm' | 'md' | 'full';
  decorative?: boolean;
  borderColor?: string;
  borderless?: boolean;
}

const RADIUS_CLASS: Record<NonNullable<GameIconProps['rounded']>, string> = {
  xs: 'rounded-[var(--radius-xs)]',
  sm: 'rounded-[var(--radius-sm)]',
  md: 'rounded-[var(--radius-md)]',
  full: 'rounded-full',
};

/**
 * Renders a verified local Lost Ark icon from `public/icons/manifest.json`
 * with explicit dimensions (zero CLS) and deterministic OKLCH badge fallback.
 */
export function GameIcon({
  iconKey,
  category = 'skills',
  label,
  size = 40,
  className = '',
  priority = false,
  rounded = 'sm',
  decorative = false,
  borderColor,
  borderless = false,
}: GameIconProps) {
  const { iconManifest } = useGuide();
  const resolvedSrc = getIconUrl(iconKey, category, iconManifest);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    setFailedSrc(null);
  }, [resolvedSrc]);

  const radiusClass = RADIUS_CLASS[rounded];
  const borderClass = borderless ? '' : 'border border-[var(--color-rule)]';

  if (resolvedSrc && failedSrc !== resolvedSrc) {
    return (
      <span
        aria-hidden={decorative || undefined}
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-[var(--color-paper)] ${borderClass} ${radiusClass} ${className}`}
        style={{
          width: size,
          height: size,
          borderColor: !borderless && borderColor ? borderColor : undefined,
        }}
      >
        <img
          src={resolvedSrc}
          alt={decorative ? '' : label}
          width={size}
          height={size}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          onError={() => setFailedSrc(resolvedSrc)}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  const fallback = getFallbackBadge(label, category);
  const fontSize = Math.max(9, Math.round(size * 0.34));

  return (
    <span
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
      className={`inline-flex shrink-0 items-center justify-center border font-semibold select-none ${radiusClass} ${className}`}
      style={{
        width: size,
        height: size,
        fontSize,
        lineHeight: 1,
        backgroundColor: fallback.surfaceColor,
        color: fallback.textColor,
        borderColor: borderColor ?? fallback.ringColor,
      }}
    >
      {fallback.initials}
    </span>
  );
}
