import type { KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import { Check, Flame, Wind } from 'lucide-react';
import { CORE_OPTIONS, useGuide } from '@/context/GuideContext';
import type { BuildConfig, CoreId, SpecId, SpecProfile } from '@/types/soulfist';
import { getArtAssetUrl } from '@/utils/assetPath';

export interface HeroBannerProps {
  specProfile: SpecProfile;
  rsProfile: SpecProfile;
  eoProfile: SpecProfile;
  build: BuildConfig;
}

const EASE_ANIKKA = [0.16, 1, 0.3, 1] as const;

function getPrimaryStatReadout(build: BuildConfig): { label: string; value: string } {
  const { crit, specialization, swiftness } = build.stats;
  const entries = [
    { label: 'Мастерство', val: specialization },
    { label: 'Смертоносность', val: crit },
    { label: 'Сноровка', val: swiftness },
  ].sort((a, b) => b.val - a.val);

  const top = entries[0];
  return {
    label: top.label,
    value: `${top.val}`,
  };
}

export function HeroBanner({
  specProfile,
  rsProfile,
  eoProfile,
  build,
}: HeroBannerProps) {
  const { spec, core, showEnTerms, iconManifest, setSpec, setCore, formatTerm } = useGuide();

  const heroArtUrl = getArtAssetUrl('hero', iconManifest);
  const stanceRsUrl = getArtAssetUrl('stanceRs', iconManifest);
  const stanceEoUrl = getArtAssetUrl('stanceEo', iconManifest);

  const primaryStat = getPrimaryStatReadout(build);
  const damageGemsCount = build.gems.filter((gem) => gem.type === 'damage').length;
  const cooldownGemsCount = build.gems.filter((gem) => gem.type === 'cooldown').length;

  const stances: {
    id: SpecId;
    profile: SpecProfile;
    artUrl: string;
    shortCode: 'RS' | 'SA';
    subtitle: string;
    swatchVar: string;
  }[] = [
    {
      id: 'rs',
      profile: rsProfile,
      artUrl: stanceRsUrl,
      shortCode: 'RS',
      subtitle: showEnTerms ? 'Robust Spirit, 3-я ступень Силы' : '3-я ступень Силы, бурст',
      swatchVar: 'var(--spec-rs-primary)',
    },
    {
      id: 'eo',
      profile: eoProfile,
      artUrl: stanceEoUrl,
      shortCode: 'SA',
      subtitle: showEnTerms ? 'Supreme Art, ex-Медитация (EO)' : 'Энергия шэнь, ex-Медитация',
      swatchVar: 'var(--spec-eo-primary)',
    },
  ];

  const handleStanceKeyDown = (event: KeyboardEvent<HTMLDivElement>, currentId: SpecId) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setSpec(currentId);
      return;
    }
    if (
      event.key === 'ArrowRight' ||
      event.key === 'ArrowLeft' ||
      event.key === 'Home' ||
      event.key === 'End'
    ) {
      event.preventDefault();
      const next: SpecId =
        event.key === 'Home'
          ? 'rs'
          : event.key === 'End'
            ? 'eo'
            : currentId === 'rs'
              ? 'eo'
              : 'rs';
      setSpec(next);
    }
  };

  const handleCoreKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    const coreIds: CoreId[] = CORE_OPTIONS.map((opt) => opt.id);
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setCore(coreIds[(currentIndex + 1) % coreIds.length]);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setCore(coreIds[(currentIndex - 1 + coreIds.length) % coreIds.length]);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setCore(coreIds[0]);
    } else if (event.key === 'End') {
      event.preventDefault();
      setCore(coreIds[coreIds.length - 1]);
    }
  };

  return (
    <section
      id="overview"
      aria-labelledby="hero-title"
      className="relative overflow-hidden border-b border-[var(--color-rule)] bg-[var(--color-paper)]"
    >
      {/* Compact Dark Anikka key art backdrop */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <img
          src={heroArtUrl}
          alt=""
          width={1344}
          height={756}
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover object-[76%_20%] opacity-50 sm:opacity-60"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(92deg, var(--color-paper) 0%, color-mix(in oklch, var(--color-paper) 94%, transparent) 42%, color-mix(in oklch, var(--color-paper) 68%, transparent) 72%, color-mix(in oklch, var(--color-paper) 84%, transparent) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, color-mix(in oklch, var(--color-paper) 40%, transparent) 0%, transparent 28%, color-mix(in oklch, var(--color-paper) 88%, transparent) 84%, var(--color-paper) 100%)',
          }}
        />
      </div>

      {/* Sleek compact hero content so the Full Build Sheet begins inside 1280x800 fold */}
      <div className="relative mx-auto max-w-[1360px] px-4 py-5 sm:px-6 lg:py-6">
        {/* Row 1: Title + concise subtitle + active build 1-line tagline */}
        <div className="flex flex-col gap-1.5 md:flex-row md:items-baseline md:justify-between md:gap-6">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 min-w-0">
            <h1
              id="hero-title"
              className="font-display-anikka text-3xl font-semibold leading-none text-[var(--color-ink)] sm:text-4xl lg:text-[2.625rem]"
            >
              Ки-мастер
            </h1>
            <p className="text-sm text-[var(--color-ink-2)]">
              Lost Ark RU, декабрь 2026
            </p>
          </div>

          <p className="min-w-0 truncate text-sm font-medium text-[var(--color-ink-2)] md:max-w-[54%] md:text-right">
            {build.tagline}
          </p>
        </div>

        {/* Row 2: Compact 2-stance switcher + inline 3-segment Core Switcher (111 / 222 / 333) */}
        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-stretch lg:justify-between">
          <div
            role="tablist"
            aria-label="Выбор классовой стойки Ки-мастера"
            className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:max-w-[740px]"
          >
            {stances.map((stance) => {
              const isSelected = spec === stance.id;
              const SpecIcon = stance.id === 'rs' ? Flame : Wind;

              return (
                <div
                  key={stance.id}
                  role="tab"
                  id={`stance-tab-${stance.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  aria-selected={isSelected}
                  aria-controls="skills"
                  onClick={() => setSpec(stance.id)}
                  onKeyDown={(e) => handleStanceKeyDown(e, stance.id)}
                  className={`relative cursor-pointer overflow-hidden rounded-[var(--radius-md)] border transition-[border-color,background-color] duration-[var(--dur-short)] ${
                    isSelected
                      ? 'border-[var(--accent-border-strong)] bg-[var(--color-paper-2)]'
                      : 'border-[var(--color-rule)] bg-[var(--color-paper-2)] hover:border-[var(--accent-border)]'
                  }`}
                >
                  <img
                    src={stance.artUrl}
                    alt=""
                    aria-hidden="true"
                    width={1344}
                    height={756}
                    decoding="async"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[78%_24%] opacity-35"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(96deg, color-mix(in oklch, var(--color-paper-2) 97%, transparent) 0%, color-mix(in oklch, var(--color-paper-2) 86%, transparent) 60%, color-mix(in oklch, var(--color-paper-2) 48%, transparent) 100%)',
                    }}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-1"
                    style={{
                      backgroundColor: isSelected ? stance.swatchVar : 'var(--color-rule)',
                    }}
                  />

                  <div className="relative flex min-h-[62px] items-center justify-between gap-2.5 px-3.5 py-2.5 pl-4.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <SpecIcon
                          className="h-4 w-4 shrink-0"
                          style={{ color: stance.swatchVar }}
                          aria-hidden="true"
                        />
                        <span className="truncate font-display-anikka text-lg font-semibold leading-tight text-[var(--color-ink)]">
                          {formatTerm(stance.profile.name)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[var(--color-ink-2)]">
                        {stance.subtitle}
                      </p>
                    </div>

                    {isSelected ? (
                      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[var(--radius-pill)] bg-[var(--color-accent)] px-2 py-0.5 font-tabular text-xs font-semibold text-[var(--color-accent-ink)]">
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span>{stance.shortCode}</span>
                      </span>
                    ) : (
                      <span className="shrink-0 whitespace-nowrap rounded-[var(--radius-pill)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 font-tabular text-xs font-medium text-[var(--color-ink-2)]">
                        {stance.shortCode}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Inline 3-segment Core Switcher (111 / 222 / 333) */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3.5 py-2 lg:shrink-0 lg:justify-start">
            <span className="text-xs font-medium text-[var(--color-ink-2)]">
              Ядра Порядка
            </span>

            <div
              role="tablist"
              aria-label="Выбор набора ядер Созвездий А.Р.К."
              className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-1"
            >
              {CORE_OPTIONS.map((option, index) => {
                const isActive = core === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setCore(option.id)}
                    onKeyDown={(e) => handleCoreKeyDown(e, index)}
                    className={`relative inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-[var(--radius-xs)] px-4 py-1.5 text-sm font-medium leading-6 transition-colors duration-[var(--dur-short)] active:translate-y-px ${
                      isActive
                        ? 'text-[var(--color-accent-ink)]'
                        : 'text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="hero-core-pill"
                        transition={{ duration: 0.22, ease: EASE_ANIKKA }}
                        className="absolute inset-0 rounded-[var(--radius-xs)] bg-[var(--color-accent)]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10 font-tabular font-semibold">
                      {option.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Row 3: Ultra-compact 4 inline KPIs separated by subtle hairline */}
        <dl className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-[var(--color-rule)] pt-3 lg:flex lg:flex-wrap lg:items-baseline lg:justify-between lg:gap-x-6 lg:gap-y-2">
          <div className="flex min-w-0 flex-col gap-0.5 lg:flex-row lg:items-baseline lg:gap-2">
            <dt className="shrink-0 text-xs text-[var(--color-muted)]">Основной стат</dt>
            <dd className="flex flex-wrap items-baseline gap-x-1.5">
              <span className="whitespace-nowrap text-sm font-semibold leading-snug text-[var(--color-ink)]">
                {primaryStat.label}
              </span>
              <span className="font-tabular whitespace-nowrap text-sm font-semibold leading-snug text-[var(--color-accent)]">
                {primaryStat.value}
              </span>
            </dd>
          </div>

          <div className="flex min-w-0 flex-col gap-0.5 lg:flex-row lg:items-baseline lg:gap-2">
            <dt className="shrink-0 text-xs text-[var(--color-muted)]">Профиль</dt>
            <dd className="text-sm font-semibold leading-snug text-[var(--color-ink)]">
              {build.metrics.dpsProfileLabel}
            </dd>
          </div>

          <div className="flex min-w-0 flex-col gap-0.5 lg:flex-row lg:items-baseline lg:gap-2">
            <dt className="shrink-0 text-xs text-[var(--color-muted)]">Сложность</dt>
            <dd className="font-tabular whitespace-nowrap text-sm font-semibold leading-snug text-[var(--color-seal)]">
              {build.metrics.difficultyRating} / 10
            </dd>
          </div>

          <div className="flex min-w-0 flex-col gap-0.5 lg:flex-row lg:items-baseline lg:gap-2">
            <dt className="shrink-0 text-xs text-[var(--color-muted)]">Самоцветы</dt>
            <dd className="font-tabular whitespace-nowrap text-sm font-semibold leading-snug text-[var(--color-ink)]">
              {damageGemsCount} урон / {cooldownGemsCount} КД
            </dd>
          </div>
        </dl>

        <span className="sr-only" role="status" aria-live="polite">
          {`Выбрана сборка: ${specProfile.name.ru}, ядра ${CORE_OPTIONS.find((item) => item.id === core)?.shortLabel ?? core}.`}
        </span>
      </div>
    </section>
  );
}
