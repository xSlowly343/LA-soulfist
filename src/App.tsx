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
  'overview',
  'cores',
  'skills',
  'ark-passive',
  'ark-grid',
  'rotations',
  'calculator',
  'raid-tips',
] as const;

const EASE_ANIKKA = [0.16, 1, 0.3, 1] as const;

export default function App() {
  const { spec, core } = useGuide();
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('overview');

  const rsProfile = useMemo(() => getSpecProfile('rs'), []);
  const eoProfile = useMemo(() => getSpecProfile('eo'), []);
  const specProfile = spec === 'rs' ? rsProfile : eoProfile;

  const activeBuild = useMemo(() => getBuild(spec, core), [spec, core]);
  const specBuilds = useMemo(() => getBuildsBySpec(spec), [spec]);
  const raidTips = useMemo(() => getRaidTips(spec, core), [spec, core]);

  // Keep document title synchronized with active spec & core
  useEffect(() => {
    const coreLabel = core === 'base' ? 'База Т4' : `Ядра ${core}`;
    document.title = `Ки-мастер (${specProfile.name.ru}, ${coreLabel}) — Lost Ark RU`;
  }, [specProfile.name.ru, core]);

  // Track currently visible guide section for sticky navbar indicator
  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const elements = OBSERVED_SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null,
    );

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible.length > 0) {
          const id = visible[0].target.id;
          setActiveSection(id === 'ark-grid' ? 'ark-passive' : id);
        }
      },
      {
        rootMargin: '-22% 0px -62% 0px',
        threshold: [0, 0.15, 0.4],
      },
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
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
        <HeroBanner
          specProfile={specProfile}
          rsProfile={rsProfile}
          eoProfile={eoProfile}
          build={activeBuild}
        />

        <motion.div
          key={activeBuild.id}
          initial={{ opacity: 0.92 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.22, ease: EASE_ANIKKA }}
        >
          <SectionErrorBoundary sectionName="Характеристики и гравировки">
            <RevealSection>
              <StatsEngravingsSection build={activeBuild} specProfile={specProfile} />
            </RevealSection>
          </SectionErrorBoundary>

          <SectionErrorBoundary sectionName="Матрица сборок и ядер">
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

          <SectionErrorBoundary sectionName="Умения, триподы, руны и самоцветы">
            <RevealSection>
              <SkillsGemsSection build={activeBuild} />
            </RevealSection>
          </SectionErrorBoundary>

          <SectionErrorBoundary sectionName="Система А.Р.К.">
            <RevealSection preserveSticky>
              <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
                <div className="anikka-divider" aria-hidden="true" />
              </div>
              <ArkPassiveSection
                arkPassive={activeBuild.arkPassive}
                buildTitle={activeBuild.title}
              />
            </RevealSection>
          </SectionErrorBoundary>

          <SectionErrorBoundary sectionName="Созвездия А.Р.К.">
            <RevealSection preserveSticky>
              <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
                <div className="anikka-divider" aria-hidden="true" />
              </div>
              <ArkGridSection
                arkGrid={activeBuild.arkGrid}
                spec={spec}
                core={core}
              />
            </RevealSection>
          </SectionErrorBoundary>

          <SectionErrorBoundary sectionName="Симулятор механики и ротации">
            <RevealSection>
              <HypeRotationSimulator specProfile={specProfile} build={activeBuild} />
            </RevealSection>
          </SectionErrorBoundary>

          <SectionErrorBoundary sectionName="Калькулятор брейкпоинтов">
            <RevealSection>
              <BreakpointCalculator specProfile={specProfile} build={activeBuild} />
            </RevealSection>
          </SectionErrorBoundary>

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
