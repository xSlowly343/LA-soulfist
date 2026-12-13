import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Check, Copy, ExternalLink, PlayCircle } from 'lucide-react';
import {
  ArkGridSection,
  ArkPassiveSection,
  CoreComparisonMatrix,
} from '@/components/ark';
import {
  RaidTipsSection,
  SkillsGemsSection,
  StatsEngravingsSection,
} from '@/components/builds';
import {
  CodesAndSourcesSection,
  PantheonChaosSection,
} from '@/components/extras';
import { RotationsSection } from '@/components/hype';
import {
  Footer,
  GlossaryModal,
  HeroBanner,
  Navbar,
  RevealSection,
  SectionErrorBoundary,
  copyTextToClipboard,
} from '@/components/layout';
import { useGuide } from '@/context/GuideContext';
import {
  ALL_BUILD_CODE_GROUPS,
  ALT_BUILD_VARIANTS,
  BUILD_LIST,
  CHAOS_DATA,
  EXTERNAL_RESOURCES,
  GLOSSARY,
  PANTHEON_DATA,
  getBuild,
  getBuildsBySpec,
  getRaidTips,
  getSpecProfile,
} from '@/data';
import type { BuildCodeVariant, BuildConfig, EvolutionT5Id } from '@/types/soulfist';

const OBSERVED_SECTION_IDS = [
  'skills',
  'cores',
  'rotations',
  'raid-tips',
  'pantheon-chaos',
  'codes',
] as const;

const SCROLL_ANCHOR_IDS = [
  'skills',
  'cores',
  'rotations',
  'raid-tips',
  'pantheon-chaos',
  'codes',
  'guide-footer',
] as const;

const EVO_T5_OPTIONS: readonly { id: EvolutionT5Id; label: string }[] = [
  { id: 'war-flame', label: 'Пламя войны' },
  { id: 'boundless-power', label: 'Безграничная мощь' },
] as const;

interface ScrollAnchorSnapshot {
  scrollY: number;
  anchorId: string | null;
  anchorTop: number;
}

interface CompactGuideLink {
  shortLabel: string;
  fullLabel: string;
  url: string;
  kind: 'video' | 'guide' | 'choice';
}

function getCompactGuideLink(
  codeVariant: BuildCodeVariant | undefined,
  build: BuildConfig,
): CompactGuideLink | null {
  if (codeVariant?.guideUrl) {
    const isVideo = /youtube\.com|youtu\.be/i.test(codeVariant.guideUrl);
    return {
      shortLabel: isVideo ? 'Видео' : 'Гайд',
      fullLabel: codeVariant.guideLabel ?? (isVideo ? 'Видео-гайд' : 'Гайд по сборке'),
      url: codeVariant.guideUrl,
      kind: isVideo ? 'video' : 'guide',
    };
  }
  if (build.buildChoiceGuideUrl) {
    return {
      shortLabel: 'Выбор Т5',
      fullLabel: build.buildChoiceGuideLabel ?? 'Как выбрать вариант Ст. 5 Экспансии',
      url: build.buildChoiceGuideUrl,
      kind: 'choice',
    };
  }
  return null;
}

function captureAnchorSnapshot(eventTarget?: EventTarget | null): ScrollAnchorSnapshot {
  const scrollY = window.scrollY;
  if (scrollY <= 4) {
    return { scrollY, anchorId: null, anchorTop: 0 };
  }

  // Prefer the section containing the clicked control (e.g. CoreComparisonMatrix or Footer)
  if (eventTarget instanceof Element) {
    const containingSection = eventTarget.closest('section[id], footer[id]');
    if (
      containingSection?.id &&
      (SCROLL_ANCHOR_IDS as readonly string[]).includes(containingSection.id)
    ) {
      return {
        scrollY,
        anchorId: containingSection.id,
        anchorTop: containingSection.getBoundingClientRect().top,
      };
    }
  }

  // Otherwise anchor to the section currently framing the top of the viewport below the 52px navbar
  let activeAnchor: HTMLElement | null = null;
  let fallbackAnchor: HTMLElement | null = null;

  for (const id of SCROLL_ANCHOR_IDS) {
    const el = document.getElementById(id);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    if (!fallbackAnchor && rect.bottom > 60) {
      fallbackAnchor = el;
    }
    if (rect.top <= 132 && rect.bottom > 70) {
      activeAnchor = el;
    }
  }

  const chosen = activeAnchor ?? fallbackAnchor;
  if (chosen) {
    return {
      scrollY,
      anchorId: chosen.id,
      anchorTop: chosen.getBoundingClientRect().top,
    };
  }

  return { scrollY, anchorId: null, anchorTop: 0 };
}

export default function App() {
  const { spec, core, evoT5, setEvoT5, initialSection, syncVisibleSectionUrl } = useGuide();
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>(initialSection);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  const rsProfile = useMemo(() => getSpecProfile('rs'), []);
  const eoProfile = useMemo(() => getSpecProfile('eo'), []);
  const specProfile = spec === 'rs' ? rsProfile : eoProfile;

  const activeBuild = useMemo(() => getBuild(spec, core), [spec, core]);
  const specBuilds = useMemo(() => getBuildsBySpec(spec), [spec]);
  const raidTips = useMemo(() => getRaidTips(spec, core), [spec, core]);

  const activeEvoT5Variant = activeBuild.evoT5Variants
    ? activeBuild.evoT5Variants[evoT5]
    : undefined;

  const effectiveBuild = useMemo<BuildConfig>(() => {
    if (!activeEvoT5Variant) {
      return activeBuild;
    }
    return {
      ...activeBuild,
      arkPassive: {
        ...activeBuild.arkPassive,
        evolution: activeEvoT5Variant.evolutionBranch,
      },
      stats: activeEvoT5Variant.stats,
      engravings: activeEvoT5Variant.engravings ?? activeBuild.engravings,
      keyBreakpoints: activeEvoT5Variant.keyBreakpoints ?? activeBuild.keyBreakpoints,
    };
  }, [activeBuild, activeEvoT5Variant]);

  const activeBuildCode = useMemo<BuildCodeVariant | undefined>(() => {
    const codes = activeBuild.buildCodes;
    if (!codes || codes.length === 0) return undefined;
    if (activeBuild.evoT5Variants) {
      return codes.find((item) => item.evoT5 === evoT5) ?? codes[0];
    }
    return codes[0];
  }, [activeBuild, evoT5]);

  const compactGuideLink = useMemo(
    () => getCompactGuideLink(activeBuildCode, activeBuild),
    [activeBuildCode, activeBuild],
  );

  const buildHeaderSummary = useMemo(() => {
    if (activeEvoT5Variant && evoT5 === 'boundless-power') {
      return activeEvoT5Variant.whenToPick;
    }
    return activeBuild.overview || specProfile.archetype;
  }, [activeEvoT5Variant, evoT5, activeBuild.overview, specProfile.archetype]);

  const activeViewKey = `${activeBuild.id}:${evoT5}`;
  const prevViewKeyRef = useRef<string>(activeViewKey);
  const scrollAnchorRef = useRef<ScrollAnchorSnapshot | null>(null);
  const navLockRef = useRef<{ id: string; until: number } | null>(
    initialSection !== 'skills'
      ? {
          id: initialSection,
          until: typeof performance !== 'undefined' ? performance.now() + 900 : 0,
        }
      : null,
  );
  const copyCodeTimerRef = useRef<number | null>(null);

  const isBuildCodeCopied = Boolean(activeBuildCode && copiedCodeId === activeBuildCode.id);

  useEffect(() => {
    setCopiedCodeId(null);
    if (copyCodeTimerRef.current !== null) {
      window.clearTimeout(copyCodeTimerRef.current);
      copyCodeTimerRef.current = null;
    }
  }, [activeBuildCode?.id]);

  useEffect(() => {
    return () => {
      if (copyCodeTimerRef.current !== null) {
        window.clearTimeout(copyCodeTimerRef.current);
      }
    };
  }, []);

  const handleCopyActiveBuildCode = async () => {
    if (!activeBuildCode) return;
    const ok = await copyTextToClipboard(activeBuildCode.code);
    if (!ok) return;

    setCopiedCodeId(activeBuildCode.id);
    if (copyCodeTimerRef.current !== null) {
      window.clearTimeout(copyCodeTimerRef.current);
    }
    copyCodeTimerRef.current = window.setTimeout(() => {
      setCopiedCodeId(null);
      copyCodeTimerRef.current = null;
    }, 1800);
  };

  const handleSectionClick = useCallback((sectionId: string) => {
    const resolvedId = sectionId === 'overview' ? 'skills' : sectionId;
    setActiveSection(resolvedId);
    navLockRef.current = {
      id: resolvedId,
      until: performance.now() + 850,
    };
  }, []);

  // Continuously capture pre-interaction scroll anchor before React processes RS/SA, 111/222/333 or T5 clicks
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleScroll = () => {
      scrollAnchorRef.current = captureAnchorSnapshot();
    };
    const handleCaptureEvent = (event: Event) => {
      scrollAnchorRef.current = captureAnchorSnapshot(event.target);
    };

    scrollAnchorRef.current = captureAnchorSnapshot();
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('pointerdown', handleCaptureEvent, { capture: true });
    document.addEventListener('click', handleCaptureEvent, { capture: true });
    document.addEventListener('keydown', handleCaptureEvent, { capture: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('pointerdown', handleCaptureEvent, { capture: true });
      document.removeEventListener('click', handleCaptureEvent, { capture: true });
      document.removeEventListener('keydown', handleCaptureEvent, { capture: true });
    };
  }, []);

  // Lock exact viewport alignment whenever active spec, core, or T5 variant switches (zero jump to top / zero drift)
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    if (prevViewKeyRef.current === activeViewKey) return;
    prevViewKeyRef.current = activeViewKey;

    const snap = scrollAnchorRef.current;
    if (!snap) return;

    const restoreViewportAnchor = () => {
      if (snap.scrollY <= 4) {
        if (window.scrollY > 2) {
          window.scrollTo({
            top: snap.scrollY,
            left: window.scrollX,
            behavior: 'instant' as ScrollBehavior,
          });
        }
        return;
      }

      if (snap.anchorId) {
        const anchorEl = document.getElementById(snap.anchorId);
        if (anchorEl) {
          const currentTop = anchorEl.getBoundingClientRect().top;
          const delta = currentTop - snap.anchorTop;
          if (Math.abs(delta) > 0.5) {
            window.scrollTo({
              top: Math.max(0, window.scrollY + delta),
              left: window.scrollX,
              behavior: 'instant' as ScrollBehavior,
            });
          }
          return;
        }
      }

      if (Math.abs(window.scrollY - snap.scrollY) > 1) {
        window.scrollTo({
          top: snap.scrollY,
          left: window.scrollX,
          behavior: 'instant' as ScrollBehavior,
        });
      }
    };

    restoreViewportAnchor();
    let innerRaf = 0;
    const outerRaf = window.requestAnimationFrame(() => {
      restoreViewportAnchor();
      innerRaf = window.requestAnimationFrame(restoreViewportAnchor);
    });

    return () => {
      window.cancelAnimationFrame(outerRaf);
      if (innerRaf) window.cancelAnimationFrame(innerRaf);
    };
  }, [activeViewKey]);

  // Keep document title synchronized with active spec & core (111 / 222 / 333)
  useEffect(() => {
    document.title = `Ки-мастер (${specProfile.name.ru}, ядра ${core}) — руководство`;
  }, [specProfile.name.ru, core]);

  // Keep browser address bar synchronized with visible section hash & active build route
  useEffect(() => {
    syncVisibleSectionUrl(activeSection);
  }, [activeSection, syncVisibleSectionUrl]);

  // Deterministic scroll-spy across all 6 guide sections (zero bottom-of-page false highlights)
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const computeActiveSection = (): string => {
      if (window.scrollY < 200) {
        return 'skills';
      }

      const elements = OBSERVED_SECTION_IDS.map((id) => ({
        id,
        el: document.getElementById(id),
      })).filter(
        (entry): entry is { id: (typeof OBSERVED_SECTION_IDS)[number]; el: HTMLElement } =>
          entry.el !== null,
      );

      if (elements.length === 0) {
        return 'skills';
      }

      const docHeight = document.documentElement.scrollHeight;
      const isAtBottom = window.innerHeight + window.scrollY >= docHeight - 40;

      if (isAtBottom) {
        let lastVisibleTopInViewport: string | null = null;
        for (const { id, el } of elements) {
          const top = el.getBoundingClientRect().top;
          if (top >= 0 && top < window.innerHeight) {
            lastVisibleTopInViewport = id;
          }
        }
        return lastVisibleTopInViewport ?? elements[elements.length - 1].id;
      }

      let chosen: string = elements[0].id;
      for (const { id, el } of elements) {
        if (el.getBoundingClientRect().top <= 120) {
          chosen = id;
        }
      }
      return chosen;
    };

    const syncActiveSection = () => {
      const lock = navLockRef.current;
      if (lock) {
        if (performance.now() < lock.until) {
          return;
        }
        navLockRef.current = null;
      }
      setActiveSection(computeActiveSection());
    };

    const clearNavLock = () => {
      if (navLockRef.current) {
        navLockRef.current = null;
      }
    };

    const handleKeyScroll = (event: KeyboardEvent) => {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'PageDown' ||
        event.key === 'PageUp' ||
        event.key === 'Home' ||
        event.key === 'End' ||
        event.key === ' '
      ) {
        clearNavLock();
      }
    };

    syncActiveSection();
    window.addEventListener('scroll', syncActiveSection, { passive: true });
    window.addEventListener('resize', syncActiveSection, { passive: true });
    window.addEventListener('wheel', clearNavLock, { passive: true });
    window.addEventListener('touchstart', clearNavLock, { passive: true });
    window.addEventListener('keydown', handleKeyScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', syncActiveSection);
      window.removeEventListener('resize', syncActiveSection);
      window.removeEventListener('wheel', clearNavLock);
      window.removeEventListener('touchstart', clearNavLock);
      window.removeEventListener('keydown', handleKeyScroll);
    };
  }, []);

  return (
    <div className="min-h-[100svh] bg-[var(--color-paper)] text-[var(--color-ink)]">
      <a href="#main" className="skip-link">
        Перейти к содержанию
      </a>

      <Navbar
        onOpenGlossary={() => setGlossaryOpen(true)}
        activeSection={activeSection}
        onSectionClick={handleSectionClick}
      />

      <main id="main" className="spec-ambient-backdrop">
        {/* 1. Compact Razor-Sleek Hero + Stance / Core (111 | 222 | 333) Switcher */}
        <HeroBanner
          specProfile={specProfile}
          rsProfile={rsProfile}
          eoProfile={eoProfile}
          build={effectiveBuild}
        />

        {/* 2. Flagship Unified Full-Build Sheet (FullHD 1920x1080 Single-Screen Fit) */}
        <section
          id="skills"
          aria-labelledby="build-sheet-heading"
          className="mx-auto max-w-[1360px] scroll-mt-[64px] px-4 pt-3.5 pb-5 sm:px-6 xl:pt-3 xl:pb-5 2xl:max-w-[1520px]"
        >
          <div className="mb-2.5 flex flex-col gap-1.5 xl:mb-2 xl:flex-row xl:items-center xl:justify-between xl:gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <h2
                id="build-sheet-heading"
                title={buildHeaderSummary}
                className="shrink-0 font-display-anikka text-2xl font-semibold leading-[1.1] text-[var(--color-ink)] sm:whitespace-nowrap sm:text-[1.75rem] xl:text-[1.875rem]"
              >
                {activeBuild.title}
              </h2>
              <p
                title={buildHeaderSummary}
                className="min-w-0 text-pretty text-xs leading-snug text-[var(--color-ink-2)] xl:hidden"
              >
                {buildHeaderSummary}
              </p>
            </div>

            {/* Compact Contextual Build-Code, Author (Discord) & SA T5 Mini-Switcher */}
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              {activeBuild.evoT5Variants && (
                <div
                  role="group"
                  aria-label="Узел Ступени 5 Экспансии"
                  className="inline-flex items-center gap-0.5 rounded-[var(--radius-pill)] border border-[var(--accent-border)] bg-[var(--color-paper-2)] p-0.5"
                >
                  {EVO_T5_OPTIONS.map((option) => {
                    const isActive = evoT5 === option.id;
                    const variantMeta = activeBuild.evoT5Variants?.[option.id];
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setEvoT5(option.id)}
                        aria-pressed={isActive}
                        title={variantMeta?.whenToPick}
                        className={`inline-flex min-h-[30px] items-center justify-center whitespace-nowrap rounded-[var(--radius-pill)] px-2.5 py-0.5 text-xs font-medium leading-5 transition-colors duration-[var(--dur-short)] active:translate-y-px xl:min-h-[26px] ${
                          isActive
                            ? 'bg-[var(--color-accent)] font-semibold text-[var(--color-accent-ink)]'
                            : 'text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {activeBuildCode ? (
                <>
                  <button
                    type="button"
                    onClick={handleCopyActiveBuildCode}
                    aria-label={`Копировать код сборки ${activeBuild.title}${activeEvoT5Variant ? ` (${activeEvoT5Variant.label})` : ''}`}
                    title="Скопировать код сборки для импорта в игре"
                    className={`inline-flex min-h-[32px] items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border px-2.5 py-0.5 text-xs font-medium leading-5 transition-colors duration-[var(--dur-short)] active:translate-y-px xl:min-h-[28px] ${
                      isBuildCodeCopied
                        ? 'border-[var(--accent-border-strong)] bg-[var(--accent-muted)] text-[var(--color-ink)]'
                        : 'border-[var(--accent-border)] bg-[var(--color-paper-2)] text-[var(--color-ink)] hover:border-[var(--accent-border-strong)] hover:bg-[var(--color-paper-3)]'
                    }`}
                  >
                    {isBuildCodeCopied ? (
                      <Check
                        className="h-3.5 w-3.5 shrink-0 text-[var(--status-success)]"
                        aria-hidden="true"
                      />
                    ) : (
                      <Copy
                        className="h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]"
                        aria-hidden="true"
                      />
                    )}
                    <span>{isBuildCodeCopied ? 'Скопировано' : 'Копировать код'}</span>
                  </button>

                  <a
                    href={activeBuildCode.authorDiscordUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Открыть сообщение автора сборки в Discord"
                    className="inline-flex min-h-[32px] items-center gap-1 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2 py-0.5 text-xs font-medium leading-5 text-[var(--color-ink-2)] transition-colors duration-[var(--dur-short)] hover:border-[var(--accent-border)] hover:bg-[var(--color-paper-3)] hover:text-[var(--color-ink)] xl:min-h-[28px]"
                  >
                    <span className="text-[var(--color-muted)]">Автор:</span>
                    <span className="text-[var(--color-ink)]">{activeBuildCode.author}</span>
                    <ExternalLink
                      className="h-3 w-3 shrink-0 text-[var(--color-muted)]"
                      aria-hidden="true"
                    />
                  </a>

                  {compactGuideLink && (
                    <a
                      href={compactGuideLink.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={compactGuideLink.fullLabel}
                      className="inline-flex min-h-[32px] items-center gap-1 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2 py-0.5 text-xs font-medium leading-5 text-[var(--color-ink-2)] transition-colors duration-[var(--dur-short)] hover:border-[var(--accent-border)] hover:bg-[var(--color-paper-3)] hover:text-[var(--color-ink)] xl:min-h-[28px]"
                    >
                      {compactGuideLink.kind === 'video' ? (
                        <PlayCircle
                          className="h-3.5 w-3.5 shrink-0 text-[var(--color-seal)]"
                          aria-hidden="true"
                        />
                      ) : (
                        <BookOpen
                          className="h-3.5 w-3.5 shrink-0 text-[var(--color-seal)]"
                          aria-hidden="true"
                        />
                      )}
                      <span>{compactGuideLink.shortLabel}</span>
                      <ExternalLink
                        className="h-3 w-3 shrink-0 text-[var(--color-muted)]"
                        aria-hidden="true"
                      />
                    </a>
                  )}
                </>
              ) : activeBuild.buildCodeUnavailableNote ? (
                <span
                  title={activeBuild.buildCodeUnavailableNote}
                  className="inline-flex min-h-[28px] items-center rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2.5 py-0.5 text-xs leading-5 text-[var(--color-muted)] sm:whitespace-nowrap"
                >
                  Код не публикуется (лучше 222 / 333)
                </span>
              ) : null}
            </div>
          </div>

          <span className="sr-only" role="status" aria-live="polite">
            {isBuildCodeCopied && activeBuildCode
              ? `Код сборки «${activeBuild.title}» скопирован в буфер обмена.`
              : ''}
          </span>

          {/* Asymmetric 2-Column Full-Build Dashboard (~61% Left / ~39% Right) */}
          <div className="grid grid-cols-1 items-start gap-3.5 lg:grid-cols-[minmax(0,1.58fr)_minmax(0,1fr)]">
            {/* LEFT COLUMN: Stats + Engravings, 2x4 Skills + Inline Gems + Special Skills Footer */}
            <div className="min-w-0 space-y-3.5">
              <SectionErrorBoundary sectionName="Характеристики и гравировки">
                <StatsEngravingsSection
                  build={effectiveBuild}
                  specProfile={specProfile}
                />
              </SectionErrorBoundary>

              <SectionErrorBoundary sectionName="Навыки и самоцветы">
                <SkillsGemsSection build={effectiveBuild} />
              </SectionErrorBoundary>
            </div>

            {/* RIGHT COLUMN: Compact Ark Passive (5-Tier Evolution) + Compact Ancient Ark Grid */}
            <div className="min-w-0 space-y-3.5">
              <SectionErrorBoundary sectionName="Система А.Р.К.">
                <ArkPassiveSection
                  arkPassive={effectiveBuild.arkPassive}
                  buildTitle={effectiveBuild.title}
                  evoT5Variant={activeEvoT5Variant}
                  compact
                />
              </SectionErrorBoundary>

              <SectionErrorBoundary sectionName="Созвездия А.Р.К.">
                <ArkGridSection
                  arkGrid={activeBuild.arkGrid}
                  spec={spec}
                  core={core}
                  compact
                />
              </SectionErrorBoundary>
            </div>
          </div>
        </section>

        {/* 3. Compact Core Comparison Matrix (111 / 222 / 333) */}
        <SectionErrorBoundary sectionName="Сравнение ядер 111 / 222 / 333">
          <RevealSection>
            <div className="mx-auto max-w-[1360px] px-4 sm:px-6 2xl:max-w-[1520px]">
              <div className="anikka-divider" aria-hidden="true" />
            </div>
            <CoreComparisonMatrix
              activeBuild={activeBuild}
              specBuilds={specBuilds}
              allBuilds={BUILD_LIST}
            />
          </RevealSection>
        </SectionErrorBoundary>

        {/* 4. Upgraded Minimalist Rotations Studio */}
        <SectionErrorBoundary sectionName="Ротация в рейде">
          <RevealSection>
            <RotationsSection build={activeBuild} specProfile={specProfile} />
          </RevealSection>
        </SectionErrorBoundary>

        {/* 5. Compact Raid Tips with Inline Authentic Skill Icons */}
        <SectionErrorBoundary sectionName="Рейдовые советы">
          <RevealSection>
            <RaidTipsSection
              tips={raidTips}
              spec={spec}
              core={core}
              skills={activeBuild.skills}
            />
          </RevealSection>
        </SectionErrorBoundary>

        {/* 6. Pantheon & Chaos Builds Showcase */}
        <SectionErrorBoundary sectionName="Пантеон и Хаос">
          <RevealSection>
            <PantheonChaosSection
              pantheon={PANTHEON_DATA}
              chaos={CHAOS_DATA}
              altBuilds={ALT_BUILD_VARIANTS}
            />
          </RevealSection>
        </SectionErrorBoundary>

        {/* 7. All Build Codes & External Community Resources */}
        <SectionErrorBoundary sectionName="Коды сборок и источники">
          <RevealSection>
            <CodesAndSourcesSection
              codeGroups={ALL_BUILD_CODE_GROUPS}
              resources={EXTERNAL_RESOURCES}
            />
          </RevealSection>
        </SectionErrorBoundary>
      </main>

      <Footer
        onOpenGlossary={() => setGlossaryOpen(true)}
        onSectionClick={handleSectionClick}
      />

      <GlossaryModal
        isOpen={glossaryOpen}
        onClose={() => setGlossaryOpen(false)}
        entries={GLOSSARY}
      />
    </div>
  );
}
