import { useState } from 'react';
import { useGuide } from '@/context/GuideContext';
import type { IconCategory } from '@/types/soulfist';
import { getFallbackBadge, getIconUrl } from '@/utils/assetPath';

export interface GameIconProps {
  iconKey?: string;
  label: string;
  category?: IconCategory;
  size?: number;
  className?: string;
  borderColor?: string;
  rounded?: 'xs' | 'sm' | 'md';
}

const RADIUS_CLASS: Record<NonNullable<GameIconProps['rounded']>, string> = {
  xs: 'rounded-[var(--radius-xs)]',
  sm: 'rounded-[var(--radius-sm)]',
  md: 'rounded-[var(--radius-md)]',
};

/**
 * Отображает локальную игровую иконку из `public/icons/manifest.json`
 * с аккуратной монограммой-заглушкой в палитре OKLCH при ошибке загрузки.
 */
export function GameIcon({
  iconKey,
  label,
  category = 'skills',
  size = 40,
  className = '',
  borderColor,
  rounded = 'sm',
}: GameIconProps) {
  const { iconManifest } = useGuide();
  const resolvedUrl = getIconUrl(iconKey, category, iconManifest);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const radiusClass = RADIUS_CLASS[rounded];

  if (resolvedUrl && failedUrl !== resolvedUrl) {
    return (
      <span
        aria-hidden="true"
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-[var(--color-rule)] bg-[var(--color-paper)] ${radiusClass} ${className}`}
        style={{
          width: size,
          height: size,
          borderColor: borderColor ?? undefined,
        }}
      >
        <img
          src={resolvedUrl}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          onError={() => setFailedUrl(resolvedUrl)}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  const badge = getFallbackBadge(label, category);
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center border font-semibold select-none ${radiusClass} ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: badge.surfaceColor,
        color: badge.textColor,
        borderColor: borderColor ?? badge.ringColor,
        fontSize: Math.max(11, Math.round(size * 0.34)),
        lineHeight: 1,
      }}
    >
      {badge.initials}
    </span>
  );
}
