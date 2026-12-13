import { useEffect, useState } from 'react';
import { useGuide } from '@/context/GuideContext';
import type { IconCategory } from '@/types/soulfist';
import { getFallbackBadge, getIconUrl } from '@/utils/assetPath';

export interface GameIconProps {
  iconKey?: string;
  label: string;
  category?: IconCategory;
  size?: number;
  className?: string;
}

/**
 * Renders an authentic local Lost Ark icon from `public/icons/manifest.json`
 * with a crisp Hallmark OKLCH monogram fallback when missing or on load error.
 */
export function GameIcon({
  iconKey,
  label,
  category = 'skills',
  size = 40,
  className = '',
}: GameIconProps) {
  const { iconManifest } = useGuide();
  const resolvedUrl = getIconUrl(iconKey, category, iconManifest);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolvedUrl]);

  if (resolvedUrl && !failed) {
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] ${className}`}
        style={{ width: size, height: size }}
      >
        <img
          src={resolvedUrl}
          alt=""
          aria-hidden="true"
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  const badge = getFallbackBadge(label, category);
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-[var(--radius-sm)] border font-semibold select-none ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: badge.surfaceColor,
        color: badge.textColor,
        borderColor: badge.ringColor,
        fontSize: Math.max(11, Math.round(size * 0.34)),
      }}
    >
      {badge.initials}
    </span>
  );
}
