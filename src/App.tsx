import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
import { RotationsSection } from '@/components/hype';
import {
  Footer,
  GlossaryModal,
  HeroBanner,
  Navbar,
  RevealSection,
  SectionErrorBoundary,
} from '@/components/layout';
import { useGuide } from '@/context/GuideContext';
import {
  BUILD_LIST,
  GLOSSARY,
  getBuild,
  getBuildsBySpec,
  getRaidTips,
  getSpecProfile,
} from '@/data';

const OBSERVED_SECTION_IDS = [
  'skills',
  'cores',
  'rotations',
  'raid-tips',
] as const;

const SCROLL_ANCHOR_IDS = [
  'skills',
  'cores',
  'rotations',
  'raid-tips',
  'guide-footer',
] as const;

interface ScrollAnchorSnapshot {
  scrollY: number;
  anchorId: string | null;
  anchorTop: number;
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
  const { spec, core } = useGuide();
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('skills');

  const rsProfile = useMemo(() => getSpecProfile('rs'), []);
  const eoProfile = useMemo(() => getSpecProfile('eo'), []);
  const specProfile = spec === 'rs' ? rsProfile : eoProfile;

  const activeBuild = useMemo(() => getBuild(spec, core), [spec, core]);
  const specBuilds = useMemo(() => getBuildsBySpec(spec), [spec]);
  const raidTips = useMemo(() => getRaidTips(spec, core), [spec, core]);

  const prevBuildIdRef = useRef<string>(activeBuild.id);
  const scrollAnchorRef = useRef<ScrollAnchorSnapshot | null>(null);

  // Continuously capture pre-interaction scroll anchor before React processes RS/SA or 111/222/333 clicks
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

  // Lock exact viewport alignment whenever active spec or core switches (zero jump to top / zero drift)
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    if (prevBuildIdRef.current === activeBuild.id) return;
    prevBuildIdRef.current = activeBuild.id;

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
  }, [activeBuild.id]);

  // Keep document title synchronized with active spec & core (111 / 222 / 333)
  useEffect(() => {
    document.title = `Ки-мастер (${specProfile.name.ru}, ядра ${core}) — руководство`;
  }, [specProfile.name.ru, core]);

  // Track currently visible guide section for sticky navbar indicator
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const syncTopSection = () => {
      if (window.scrollY < 240) {
        setActiveSection('skills');
      }
    };

    syncTopSection();
    window.addEventListener('scroll', syncTopSection, { passive: true });

    if (typeof IntersectionObserver === 'undefined') {
      return () => window.removeEventListener('scroll', syncTopSection);
    }

    const elements = OBSERVED_SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null,
    );

    if (elements.length === 0) {
      return () => window.removeEventListener('scroll', syncTopSection);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (window.scrollY < 240) {
          setActiveSection('skills');
          return;
        }

        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      {
        rootMargin: '-18% 0px -65% 0px',
        threshold: [0, 0.15, 0.4],
      },
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => {
      window.removeEventListener('scroll', syncTopSection);
      observer.disconnect();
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
      />

      <main id="main" className="spec-ambient-backdrop">
        {/* 1. Compact Razor-Sleek Hero + Stance / Core (111 | 222 | 333) Switcher */}
        <HeroBanner
          specProfile={specProfile}
          rsProfile={rsProfile}
          eoProfile={eoProfile}
          build={activeBuild}
        />

        {/* 2. Flagship Unified Full-Build Sheet (FullHD 1920x1080 Single-Screen Fit) */}
        <section
          id="skills"
          aria-labelledby="build-sheet-heading"
          className="mx-auto max-w-[1360px] scroll-mt-[64px] px-4 pt-3.5 pb-5 sm:px-6 xl:pt-3 xl:pb-5 2xl:max-w-[1520px]"
        >
          <div className="mb-2.5 flex flex-col gap-1 xl:mb-2 xl:flex-row xl:items-baseline xl:justify-between xl:gap-5">
            <h2
              id="build-sheet-heading"
              className="shrink-0 font-display-anikka text-2xl font-semibold leading-[1.1] text-[var(--color-ink)] sm:text-[1.75rem] xl:text-[1.875rem]"
            >
              {activeBuild.title}
            </h2>
            {activeBuild.overview ? (
              <p
                title={activeBuild.overview}
                className="min-w-0 text-pretty text-xs leading-snug text-[var(--color-ink-2)] xl:truncate xl:text-right"
              >
                {activeBuild.overview}
              </p>
            ) : (
              <p className="text-xs text-[var(--color-muted)] xl:shrink-0">
                {specProfile.archetype}
              </p>
            )}
          </div>

          {/* Asymmetric 2-Column Full-Build Dashboard (~61% Left / ~39% Right) */}
          <div className="grid grid-cols-1 items-start gap-3.5 lg:grid-cols-[minmax(0,1.58fr)_minmax(0,1fr)]">
            {/* LEFT COLUMN: Stats + Engravings, 2x4 Skills + Inline Gems + Special Skills Footer */}
            <div className="min-w-0 space-y-3.5">
              <SectionErrorBoundary sectionName="Характеристики и гравировки">
                <StatsEngravingsSection
                  build={activeBuild}
                  specProfile={specProfile}
                />
              </SectionErrorBoundary>

              <SectionErrorBoundary sectionName="Навыки и самоцветы">
                <SkillsGemsSection build={activeBuild} />
              </SectionErrorBoundary>
            </div>

            {/* RIGHT COLUMN: Compact Ark Passive (5-Tier Evolution) + Compact Ancient Ark Grid */}
            <div className="min-w-0 space-y-3.5">
              <SectionErrorBoundary sectionName="Система А.Р.К.">
                <ArkPassiveSection
                  arkPassive={activeBuild.arkPassive}
                  buildTitle={activeBuild.title}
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
      </main>

      <Footer onOpenGlossary={() => setGlossaryOpen(true)} />

      <GlossaryModal
        isOpen={glossaryOpen}
        onClose={() => setGlossaryOpen(false)}
        entries={GLOSSARY}
      />
    </div>
  );
}
