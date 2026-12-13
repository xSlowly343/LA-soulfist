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
    subtitle: string;
    swatchVar: string;
  }[] = [
    {
      id: 'rs',
      profile: rsProfile,
      artUrl: stanceRsUrl,
      subtitle: showEnTerms
        ? 'Robust Spirit / 3-я ступень Силы'
        : 'Бурст на 3-й ступени Силы (200 сек)',
      swatchVar: 'var(--spec-rs-primary)',
    },
    {
      id: 'eo',
      profile: eoProfile,
      artUrl: stanceEoUrl,
      subtitle: showEnTerms
        ? 'Supreme Art / ex-Медитация (EO)'
        : 'ex-Медитация / энергия Шэнь (ступени 1–3)',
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
      {/* Hero key art backdrop anchored right with deep obsidian scrims */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <img
          src={heroArtUrl}
          alt=""
          width={1344}
          height={756}
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover object-[74%_22%] opacity-60 sm:opacity-70"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(92deg, var(--color-paper) 0%, color-mix(in oklch, var(--color-paper) 94%, transparent) 38%, color-mix(in oklch, var(--color-paper) 64%, transparent) 68%, color-mix(in oklch, var(--color-paper) 82%, transparent) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, color-mix(in oklch, var(--color-paper) 45%, transparent) 0%, transparent 26%, color-mix(in oklch, var(--color-paper) 86%, transparent) 84%, var(--color-paper) 100%)',
          }}
        />
      </div>

      {/* Foreground editorial content fitted cleanly above 1280x800 fold */}
      <div className="relative mx-auto max-w-[1360px] px-4 pt-7 pb-8 sm:px-6 lg:pt-9 lg:pb-10">
        <div className="max-w-[820px]">
          <h1
            id="hero-title"
            className="font-display-anikka text-4xl font-semibold leading-[1.06] text-[var(--color-ink)] sm:text-5xl lg:text-[3.5rem]"
          >
            Ки-мастер
          </h1>

          <p className="prose-measure mt-3 text-base leading-relaxed text-[var(--color-ink-2)] sm:text-[1.0625rem]">
            Актуальный рейдовый гайд для Lost Ark RU (декабрь 2026, патч «Повелитель времени» после
            реворка 16 сентября): обе классовые стойки, Созвездия А.Р.К. 111 / 222 / 333, Система
            А.Р.К., ротации и калькулятор брейкпоинтов.
          </p>
        </div>

        {/* Global Stance Switcher (2 rich artwork cards, tablist semantics) */}
        <div
          role="tablist"
          aria-label="Выбор классовой стойки Ки-мастера"
          className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:max-w-[920px]"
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
                aria-controls="active-build-surface"
                onClick={() => setSpec(stance.id)}
                onKeyDown={(e) => handleStanceKeyDown(e, stance.id)}
                className={`relative cursor-pointer overflow-hidden rounded-[var(--radius-card)] border transition-[border-color,background-color] duration-[var(--dur-short)] ${
                  isSelected
                    ? 'border-[var(--accent-border-strong)] bg-[var(--color-paper-2)]'
                    : 'border-[var(--color-rule)] bg-[var(--color-paper-2)] hover:border-[var(--accent-border)]'
                }`}
              >
                {/* Stance artwork background — strictly static on hover (Hallmark Gate 11) */}
                <img
                  src={stance.artUrl}
                  alt=""
                  aria-hidden="true"
                  width={1344}
                  height={756}
                  decoding="async"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[76%_24%] opacity-40"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(96deg, color-mix(in oklch, var(--color-paper-2) 97%, transparent) 0%, color-mix(in oklch, var(--color-paper-2) 86%, transparent) 58%, color-mix(in oklch, var(--color-paper-2) 48%, transparent) 100%)',
                  }}
                />

                {/* Left vertical stance accent rail */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-1"
                  style={{
                    backgroundColor: isSelected ? stance.swatchVar : 'var(--color-rule)',
                  }}
                />

                <div className="relative flex min-h-[108px] flex-col justify-between gap-2 px-5 py-4 pl-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <SpecIcon
                        className="h-5 w-5 shrink-0"
                        style={{ color: stance.swatchVar }}
                        aria-hidden="true"
                      />
                      <span className="font-display-anikka text-xl font-semibold leading-tight text-[var(--color-ink)] sm:text-2xl">
                        {formatTerm(stance.profile.name)}
                      </span>
                    </div>

                    {isSelected ? (
                      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[var(--radius-pill)] bg-[var(--color-accent)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-accent-ink)]">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Выбрано</span>
                      </span>
                    ) : (
                      <span className="shrink-0 whitespace-nowrap rounded-[var(--radius-pill)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2.5 py-0.5 font-tabular text-xs font-medium text-[var(--color-ink-2)]">
                        {stance.id === 'rs' ? 'RS' : 'SA'}
                      </span>
                    )}
                  </div>

                  <p className="text-sm leading-snug text-[var(--color-ink-2)]">
                    {stance.subtitle}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Core Selector + Active Build Tagline + 4 KPI strip */}
        <div
          id="active-build-surface"
          className="mt-5 rounded-[var(--radius-card)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4 sm:p-5"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-medium text-[var(--color-ink-2)]">
                Созвездия А.Р.К.
              </span>

              <div
                role="tablist"
                aria-label="Выбор набора ядер Созвездий А.Р.К."
                className="inline-flex flex-wrap items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-1"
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
                      className={`relative inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-[var(--radius-xs)] px-4 py-2 text-sm font-medium leading-6 transition-colors duration-[var(--dur-short)] active:translate-y-px ${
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

            <div className="min-w-0 lg:text-right">
              <p className="text-sm font-medium text-[var(--color-ink)]">{build.tagline}</p>
              <p className="mt-0.5 text-xs text-[var(--color-muted)]">{build.patchVersion}</p>
            </div>
          </div>

          {/* 4 Numeric KPIs separated by hairline divider (no nested card-in-card!) */}
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[var(--color-rule)] pt-4 lg:grid-cols-4">
            <div className="min-w-0">
              <dt className="text-xs font-medium text-[var(--color-muted)]">Основной стат</dt>
              <dd className="mt-1 flex items-baseline gap-2">
                <span className="text-sm font-semibold text-[var(--color-ink)]">
                  {primaryStat.label}
                </span>
                <span className="font-tabular text-base font-medium text-[var(--color-accent)]">
                  {primaryStat.value}
                </span>
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-xs font-medium text-[var(--color-muted)]">Профиль урона</dt>
              <dd className="mt-1 text-sm font-semibold text-[var(--color-ink)]">
                {build.metrics.dpsProfileLabel}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-xs font-medium text-[var(--color-muted)]">Сложность</dt>
              <dd className="mt-1 flex items-baseline gap-2">
                <span className="font-tabular text-base font-medium text-[var(--color-seal)]">
                  {build.metrics.difficultyRating} / 10
                </span>
                <span className="text-xs text-[var(--color-ink-2)]">
                  {build.metrics.difficultyRating >= 8
                    ? 'высокая'
                    : build.metrics.difficultyRating >= 6
                      ? 'средняя'
                      : 'комфортная'}
                </span>
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-xs font-medium text-[var(--color-muted)]">Самоцветы Т4</dt>
              <dd className="mt-1 flex items-baseline gap-2">
                <span className="font-tabular text-base font-medium text-[var(--color-ink)]">
                  {damageGemsCount} урон / {cooldownGemsCount} КД
                </span>
              </dd>
            </div>
          </dl>

          {/* Compact stance overview & identity note */}
          <div className="mt-4 flex flex-col gap-2 border-t border-[var(--color-rule)] pt-3.5 text-sm leading-relaxed text-[var(--color-ink-2)] md:flex-row md:items-start md:justify-between md:gap-6">
            <p className="prose-measure">{build.overview}</p>
            <p className="shrink-0 text-xs text-[var(--color-muted)] md:max-w-[300px] md:text-right">
              {specProfile.archetype}
            </p>
          </div>
          <span className="sr-only" role="status" aria-live="polite">
            {`Выбрана сборка: ${specProfile.name.ru}, ядра ${CORE_OPTIONS.find((item) => item.id === core)?.shortLabel ?? core}.`}
          </span>
        </div>
      </div>
    </section>
  );
}
