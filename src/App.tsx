import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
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
import { BreakpointCalculator } from '@/components/calculator';
import { HypeRotationSimulator } from '@/components/hype';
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
  'calculator',
  'raid-tips',
] as const;

const EASE_ANIKKA = [0.16, 1, 0.3, 1] as const;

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

  // Keep document title synchronized with active spec & core (111 / 222 / 333)
  useEffect(() => {
    document.title = `Ки-мастер (${specProfile.name.ru}, Ядра ${core}) — Lost Ark RU`;
  }, [specProfile.name.ru, core]);

  // Track currently visible guide section for sticky navbar indicator
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const syncTopSection = () => {
      if (window.scrollY < 260) {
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
        if (window.scrollY < 260) {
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
        rootMargin: '-20% 0px -65% 0px',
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
  }, [activeBuild.id]);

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
        {/* 1. Compact Hero + Stance / Core (111 | 222 | 333) Switcher */}
        <HeroBanner
          specProfile={specProfile}
          rsProfile={rsProfile}
          eoProfile={eoProfile}
          build={activeBuild}
        />

        <motion.div
          key={activeBuild.id}
          initial={{ opacity: 0.94 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2, ease: EASE_ANIKKA }}
        >
          {/* 2. Flagship Mokitoki-Inspired Unified Full-Build Sheet */}
          <section
            id="skills"
            aria-labelledby="build-sheet-heading"
            className="mx-auto max-w-[1360px] px-4 pt-6 pb-10 sm:px-6 sm:pt-7 sm:pb-12"
          >
            <div className="mb-4 flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between md:gap-6">
              <h2
                id="build-sheet-heading"
                className="font-display-anikka text-2xl font-semibold leading-[1.12] text-[var(--color-ink)] sm:text-3xl lg:text-[2.5rem]"
              >
                {activeBuild.title}
              </h2>
              <p className="text-xs text-[var(--color-muted)] md:shrink-0">
                {specProfile.archetype}
              </p>
            </div>

            {activeBuild.overview && (
              <p className="prose-measure mb-5 text-sm leading-relaxed text-[var(--color-ink-2)]">
                {activeBuild.overview}
              </p>
            )}

            {/* Asymmetric 2-Column Full-Build Dashboard (~62% Left / ~38% Right) */}
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)]">
              {/* LEFT COLUMN (~62%): Stats + Engravings, 2x4 Skills + Inline Gems, 11 T4 Gems w/ Skill Icons */}
              <div className="min-w-0 space-y-4">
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

              {/* RIGHT COLUMN (~38%): Compact Ark Passive + Compact Ark Grid stacked cleanly */}
              <div className="min-w-0 space-y-4">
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
              <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
                <div className="anikka-divider" aria-hidden="true" />
              </div>
              <CoreComparisonMatrix
                activeBuild={activeBuild}
                specBuilds={specBuilds}
                allBuilds={BUILD_LIST}
              />
            </RevealSection>
          </SectionErrorBoundary>

          {/* 4. Compact Hype / Shen Simulator & Step-by-Step Rotations */}
          <SectionErrorBoundary sectionName="Симулятор механики и ротации">
            <RevealSection>
              <HypeRotationSimulator specProfile={specProfile} build={activeBuild} />
            </RevealSection>
          </SectionErrorBoundary>

          {/* 5. Compact Breakpoint Calculator */}
          <SectionErrorBoundary sectionName="Калькулятор брейкпоинтов">
            <RevealSection>
              <BreakpointCalculator specProfile={specProfile} build={activeBuild} />
            </RevealSection>
          </SectionErrorBoundary>

          {/* 6. Compact Raid Tips */}
          <SectionErrorBoundary sectionName="Рейдовые советы">
            <RevealSection>
              <RaidTipsSection tips={raidTips} spec={spec} core={core} />
            </RevealSection>
          </SectionErrorBoundary>
        </motion.div>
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
