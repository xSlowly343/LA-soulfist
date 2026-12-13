import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  CoreId,
  EvolutionT5Id,
  IconManifest,
  LocalizedName,
  SpecId,
} from '@/types/soulfist';
import { getAppRootPath, loadIconManifest } from '@/utils/assetPath';

const VALID_SPECS: readonly SpecId[] = ['rs', 'eo'] as const;
const VALID_CORES: readonly CoreId[] = ['111', '222', '333'] as const;

export const VALID_SECTION_IDS = [
  'skills',
  'cores',
  'rotations',
  'raid-tips',
  'pantheon-chaos',
  'codes',
] as const;

export type GuideSectionId = (typeof VALID_SECTION_IDS)[number];

const PATH_BUILD_SEGMENT_RE = /\/(rs|sa|eo)-(111|222|333)(?:\/(?:index\.html)?)?$/i;
const SCROLL_URL_THROTTLE_MS = 60;

export const CORE_OPTIONS: readonly { id: CoreId; label: string; shortLabel: string }[] = [
  { id: '111', label: '111', shortLabel: '111' },
  { id: '222', label: '222', shortLabel: '222' },
  { id: '333', label: '333', shortLabel: '333' },
] as const;

export const SPEC_LABELS: Record<SpecId, LocalizedName> = {
  rs: {
    ru: 'Воплощение Силы',
    slang: 'RS',
  },
  eo: {
    ru: 'Путь Отрешения',
    slang: 'SA',
    note: 'Заменило прежнюю ветку «Медитация» в обновлении «Повелитель времени» от 16.09.2026',
  },
};

function isSpecId(value: string | null | undefined): value is SpecId {
  return Boolean(value && (VALID_SPECS as readonly string[]).includes(value));
}

function isCoreId(value: string | null | undefined): value is CoreId {
  return Boolean(value && (VALID_CORES as readonly string[]).includes(value));
}

export function isGuideSectionId(value: string | null | undefined): value is GuideSectionId {
  return Boolean(value && (VALID_SECTION_IDS as readonly string[]).includes(value));
}

export function normalizeSectionId(value: string | null | undefined): GuideSectionId | undefined {
  if (!value) return undefined;
  const clean = value.replace(/^#/, '').trim().toLowerCase();
  if (!clean) return undefined;
  if (clean === 'overview') return 'skills';
  return isGuideSectionId(clean) ? clean : undefined;
}

/**
 * Maps internal spec + core to the clean public URL segment (`rs-111`, `sa-333`).
 */
export function toPrettyBuildSegment(spec: SpecId, core: CoreId): string {
  return `${spec === 'eo' ? 'sa' : 'rs'}-${core}`;
}

function getCleanSearch(): string {
  if (typeof window === 'undefined' || !window.location.search) return '';
  const params = new URLSearchParams(window.location.search);
  params.delete('spec');
  params.delete('core');
  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
}

function hasBuildSegmentInPathname(): boolean {
  if (typeof window === 'undefined') return false;
  return PATH_BUILD_SEGMENT_RE.test(window.location.pathname || '');
}

/**
 * Builds the root-anchored pretty URL for a build & optional section
 * (omits `#skills` at the top so the top URL stays crisp `/rs-111/` or `/LA-soulfist/sa-333/`).
 */
export function buildPrettyPathUrl(spec: SpecId, core: CoreId, sectionId?: string): string {
  const root = getAppRootPath();
  const segment = toPrettyBuildSegment(spec, core);
  const cleanSearch = getCleanSearch();
  const normalizedSection = normalizeSectionId(sectionId);
  const hash = normalizedSection && normalizedSection !== 'skills' ? `#${normalizedSection}` : '';
  return `${root}${segment}/${cleanSearch}${hash}`;
}

export interface ParsedRouteState {
  spec?: SpecId;
  core?: CoreId;
  section?: string;
}

/**
 * Разбирает URL-путь, хэш и query-параметры для прямых ссылок на сборку:
 * - `/LA-soulfist/sa-333/#raid-tips`, `/rs-222/#cores`, `/eo-333/`
 * - `#rs-111`, `#eo-333`, `#sa-222/rotations` (устаревшие `#rs-base` / `?core=base` -> `111`)
 * - `#rotations` (возвращает `spec: undefined, core: undefined, section: 'rotations'`,
 *   чтобы переход по якорной ссылке НИКОГДА не сбрасывал выбранную сборку!)
 * - `?spec=eo&core=222`
 */
export function parseUrlState(): ParsedRouteState {
  if (typeof window === 'undefined') {
    return {};
  }

  const params = new URLSearchParams(window.location.search);
  const rawQuerySpec = params.get('spec')?.toLowerCase();
  const querySpec = rawQuerySpec === 'sa' ? 'eo' : rawQuerySpec;
  const queryCore = params.get('core')?.toLowerCase();

  let spec: SpecId | undefined = isSpecId(querySpec) ? querySpec : undefined;
  let core: CoreId | undefined = isCoreId(queryCore)
    ? queryCore
    : queryCore === 'base'
      ? '111'
      : undefined;
  let section: string | undefined;

  const pathMatch = (window.location.pathname || '').match(PATH_BUILD_SEGMENT_RE);
  if (pathMatch) {
    const rawPathSpec = pathMatch[1].toLowerCase();
    const pathSpec = rawPathSpec === 'sa' ? 'eo' : rawPathSpec;
    const pathCore = pathMatch[2].toLowerCase();
    if (isSpecId(pathSpec)) spec = pathSpec;
    if (isCoreId(pathCore)) core = pathCore;
  }

  const rawHash = window.location.hash.replace(/^#/, '').trim().toLowerCase();
  if (rawHash) {
    const [buildPart, sectionPart] = rawHash.split('/');
    const buildMatch = buildPart.match(/^(rs|eo|sa)(?:[-_](base|111|222|333))?$/);
    if (buildMatch) {
      const matchedSpec = buildMatch[1] === 'sa' ? 'eo' : buildMatch[1];
      const matchedCore = buildMatch[2];
      if (isSpecId(matchedSpec)) spec = matchedSpec;
      if (isCoreId(matchedCore)) {
        core = matchedCore;
      } else if (matchedCore === 'base') {
        core = '111';
      }
      const parsedSection = normalizeSectionId(sectionPart);
      if (parsedSection) section = parsedSection;
    } else if (isCoreId(buildPart)) {
      core = buildPart;
      const parsedSection = normalizeSectionId(sectionPart);
      if (parsedSection) section = parsedSection;
    } else if (buildPart === 'base') {
      core = '111';
      const parsedSection = normalizeSectionId(sectionPart);
      if (parsedSection) section = parsedSection;
    } else {
      const parsedSection = normalizeSectionId(rawHash);
      if (parsedSection) section = parsedSection;
    }
  }

  return { spec, core, section };
}

/**
 * Scrolls cleanly to a guide section accounting for the fixed 52px navbar + 8px breathing offset.
 */
export function scrollToSectionWithOffset(
  sectionId: string,
  options?: { instant?: boolean },
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const cleanId = sectionId.replace(/^#/, '').trim().toLowerCase();
  if (!cleanId) return;

  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const behavior: ScrollBehavior = options?.instant
    ? ('instant' as ScrollBehavior)
    : reducedMotion
      ? 'auto'
      : 'smooth';

  if (cleanId === 'overview') {
    window.scrollTo({ top: 0, behavior });
    return;
  }

  const target = document.getElementById(cleanId);
  if (!target) return;

  const header = document.querySelector('header');
  const headerHeight = header ? header.getBoundingClientRect().height : 52;
  const targetTop = Math.max(0, window.scrollY + target.getBoundingClientRect().top - headerHeight - 8);
  window.scrollTo({ top: targetTop, behavior });
}

export interface GuideContextValue {
  spec: SpecId;
  core: CoreId;
  buildId: `${SpecId}-${CoreId}`;
  evoT5: EvolutionT5Id;
  iconManifest: IconManifest | null;
  /** Исходный раздел из URL при первой загрузке (`'skills'` по умолчанию) */
  initialSection: GuideSectionId;
  setSpec: (spec: SpecId) => void;
  setCore: (core: CoreId) => void;
  setEvoT5: (variant: EvolutionT5Id) => void;
  selectBuild: (spec: SpecId, core: CoreId) => void;
  /** Плавно переходит к разделу, сохраняя активные стойку и ядра в чистом URL без сброса сборки */
  navigateToSection: (sectionId: string) => void;
  /** Синхронизирует адресную строку с видимым при прокрутке разделом (идемпотентный replaceState) */
  syncVisibleSectionUrl: (sectionId: string) => void;
  /** Возвращает чисто русское официальное название термина */
  formatTerm: (name: LocalizedName) => string;
  /** Совместимость со старыми вызовами: в чисто русской версии всегда undefined */
  getSecondaryTerm: (name: LocalizedName) => string | undefined;
  /** Формирует прямую ссылку на текущую сборку и раздел */
  getShareUrl: (sectionId?: string) => string;
}

const GuideContext = createContext<GuideContextValue | null>(null);

export function GuideProvider({ children }: { children: ReactNode }) {
  const initialRoute = useMemo(() => parseUrlState(), []);
  const initialSection: GuideSectionId = useMemo(
    () => normalizeSectionId(initialRoute.section) ?? 'skills',
    [initialRoute.section],
  );
  const hasExplicitInitialBuild =
    initialRoute.spec !== undefined || initialRoute.core !== undefined;

  const [spec, setSpecState] = useState<SpecId>(initialRoute.spec ?? 'rs');
  const [core, setCoreState] = useState<CoreId>(initialRoute.core ?? '111');
  const [evoT5, setEvoT5State] = useState<EvolutionT5Id>('war-flame');
  const [iconManifest, setIconManifest] = useState<IconManifest | null>(null);

  const specRef = useRef<SpecId>(spec);
  const coreRef = useRef<CoreId>(core);
  const currentSectionRef = useRef<GuideSectionId>(initialSection);
  const hasActivatedBuildUrlRef = useRef<boolean>(
    hasExplicitInitialBuild || initialSection !== 'skills',
  );
  const lastReplaceTimeRef = useRef<number>(0);
  const pendingReplaceTimerRef = useRef<number | null>(null);
  const pendingUrlTargetRef = useRef<{
    spec: SpecId;
    core: CoreId;
    section: GuideSectionId;
  } | null>(null);

  useEffect(() => {
    specRef.current = spec;
  }, [spec]);

  useEffect(() => {
    coreRef.current = core;
  }, [core]);

  useEffect(() => {
    return () => {
      if (pendingReplaceTimerRef.current !== null) {
        window.clearTimeout(pendingReplaceTimerRef.current);
        pendingReplaceTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    loadIconManifest().then((manifest) => {
      if (active && manifest) {
        setIconManifest(manifest);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-spec', spec);
  }, [spec]);

  const applyPrettyUrl = useCallback(
    (nextSpec: SpecId, nextCore: CoreId, nextSection: GuideSectionId) => {
      if (typeof window === 'undefined') return;
      const targetUrl = buildPrettyPathUrl(nextSpec, nextCore, nextSection);
      const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (currentUrl !== targetUrl) {
        try {
          window.history.replaceState(null, '', targetUrl);
          lastReplaceTimeRef.current = performance.now();
        } catch {
          // Ignore restricted history API contexts
        }
      }
    },
    [],
  );

  const flushPrettyUrl = useCallback(
    (nextSpec: SpecId, nextCore: CoreId, nextSection: GuideSectionId) => {
      if (typeof window !== 'undefined' && pendingReplaceTimerRef.current !== null) {
        window.clearTimeout(pendingReplaceTimerRef.current);
        pendingReplaceTimerRef.current = null;
      }
      pendingUrlTargetRef.current = null;
      hasActivatedBuildUrlRef.current = true;
      currentSectionRef.current = nextSection;
      applyPrettyUrl(nextSpec, nextCore, nextSection);
    },
    [applyPrettyUrl],
  );

  const syncVisibleSectionUrl = useCallback(
    (sectionId: string) => {
      if (typeof window === 'undefined') return;
      const normalizedSection = normalizeSectionId(sectionId) ?? 'skills';
      currentSectionRef.current = normalizedSection;

      // Keep bare root URL (e.g. `/LA-soulfist/` or `/`) pristine until the user switches
      // build, clicks a section link, or scrolls past the top `#skills` section.
      const isActivated =
        hasActivatedBuildUrlRef.current ||
        normalizedSection !== 'skills' ||
        hasBuildSegmentInPathname();

      if (!isActivated) {
        return;
      }

      hasActivatedBuildUrlRef.current = true;

      const targetSpec = specRef.current;
      const targetCore = coreRef.current;
      const targetUrl = buildPrettyPathUrl(targetSpec, targetCore, normalizedSection);
      const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

      if (currentUrl === targetUrl) {
        if (pendingReplaceTimerRef.current !== null) {
          window.clearTimeout(pendingReplaceTimerRef.current);
          pendingReplaceTimerRef.current = null;
          pendingUrlTargetRef.current = null;
        }
        return;
      }

      const elapsed = performance.now() - lastReplaceTimeRef.current;
      if (elapsed >= SCROLL_URL_THROTTLE_MS && pendingReplaceTimerRef.current === null) {
        applyPrettyUrl(targetSpec, targetCore, normalizedSection);
        return;
      }

      pendingUrlTargetRef.current = {
        spec: targetSpec,
        core: targetCore,
        section: normalizedSection,
      };

      if (pendingReplaceTimerRef.current === null) {
        const delay = Math.max(16, SCROLL_URL_THROTTLE_MS - elapsed);
        pendingReplaceTimerRef.current = window.setTimeout(() => {
          pendingReplaceTimerRef.current = null;
          const pending = pendingUrlTargetRef.current;
          pendingUrlTargetRef.current = null;
          if (pending) {
            applyPrettyUrl(pending.spec, pending.core, pending.section);
          }
        }, delay);
      }
    },
    [applyPrettyUrl],
  );

  // На первом рендере нормализуем чистый URL сборки (оставляя голый корень нетронутым) и скроллим к разделу
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (hasActivatedBuildUrlRef.current) {
      flushPrettyUrl(specRef.current, coreRef.current, initialSection);
    }

    if (initialSection !== 'skills') {
      let cancelled = false;
      let raf2 = 0;

      const cancelAutoAlign = () => {
        cancelled = true;
      };

      window.addEventListener('wheel', cancelAutoAlign, { passive: true, once: true });
      window.addEventListener('touchstart', cancelAutoAlign, { passive: true, once: true });
      window.addEventListener('pointerdown', cancelAutoAlign, { passive: true, once: true });
      window.addEventListener('keydown', cancelAutoAlign, { passive: true, once: true });

      const alignToInitialSection = () => {
        if (cancelled) return;
        scrollToSectionWithOffset(initialSection, { instant: true });
      };

      const raf1 = window.requestAnimationFrame(() => {
        alignToInitialSection();
        raf2 = window.requestAnimationFrame(() => {
          alignToInitialSection();
        });
      });

      if (document.fonts && typeof document.fonts.ready?.then === 'function') {
        document.fonts.ready.then(() => {
          if (cancelled) return;
          const target = document.getElementById(initialSection);
          if (!target) return;
          const header = document.querySelector('header');
          const headerHeight = header ? header.getBoundingClientRect().height : 52;
          const drift = Math.abs(target.getBoundingClientRect().top - (headerHeight + 8));
          if (drift > 24) {
            alignToInitialSection();
          }
        });
      }

      const stopTimer = window.setTimeout(() => {
        cancelled = true;
      }, 1200);

      return () => {
        cancelled = true;
        window.cancelAnimationFrame(raf1);
        if (raf2) window.cancelAnimationFrame(raf2);
        window.clearTimeout(stopTimer);
        window.removeEventListener('wheel', cancelAutoAlign);
        window.removeEventListener('touchstart', cancelAutoAlign);
        window.removeEventListener('pointerdown', cancelAutoAlign);
        window.removeEventListener('keydown', cancelAutoAlign);
      };
    }

    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleRouteChange = () => {
      const parsed = parseUrlState();
      const hasExplicitBuild = parsed.spec !== undefined || parsed.core !== undefined;
      const parsedSection = normalizeSectionId(parsed.section);

      if (!hasExplicitBuild && !parsedSection) {
        return;
      }

      const nextSpec = parsed.spec ?? specRef.current;
      const nextCore = parsed.core ?? coreRef.current;

      if (parsed.spec !== undefined) {
        specRef.current = parsed.spec;
        setSpecState(parsed.spec);
      }
      if (parsed.core !== undefined) {
        coreRef.current = parsed.core;
        setCoreState(parsed.core);
      }

      const prevSection = currentSectionRef.current;
      const targetSection: GuideSectionId = parsedSection ?? currentSectionRef.current;
      const sectionChanged = Boolean(parsedSection && parsedSection !== prevSection);

      flushPrettyUrl(nextSpec, nextCore, targetSection);

      // Скроллим ТОЛЬКО если сменился раздел, но никогда при одной смене spec/core
      if (parsedSection && sectionChanged) {
        scrollToSectionWithOffset(parsedSection);
      }
    };

    window.addEventListener('hashchange', handleRouteChange);
    window.addEventListener('popstate', handleRouteChange);
    return () => {
      window.removeEventListener('hashchange', handleRouteChange);
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, [flushPrettyUrl]);

  const setSpec = useCallback(
    (nextSpec: SpecId) => {
      specRef.current = nextSpec;
      setSpecState(nextSpec);
      flushPrettyUrl(nextSpec, coreRef.current, currentSectionRef.current);
    },
    [flushPrettyUrl],
  );

  const setCore = useCallback(
    (nextCore: CoreId) => {
      coreRef.current = nextCore;
      setCoreState(nextCore);
      flushPrettyUrl(specRef.current, nextCore, currentSectionRef.current);
    },
    [flushPrettyUrl],
  );

  const setEvoT5 = useCallback((variant: EvolutionT5Id) => {
    setEvoT5State(variant);
  }, []);

  const selectBuild = useCallback(
    (nextSpec: SpecId, nextCore: CoreId) => {
      specRef.current = nextSpec;
      coreRef.current = nextCore;
      setSpecState(nextSpec);
      setCoreState(nextCore);
      flushPrettyUrl(nextSpec, nextCore, currentSectionRef.current);
    },
    [flushPrettyUrl],
  );

  const navigateToSection = useCallback(
    (sectionId: string) => {
      const rawId = sectionId.replace(/^#/, '').trim().toLowerCase();
      if (!rawId) return;
      const normalizedSection: GuideSectionId =
        rawId === 'overview' ? 'skills' : (normalizeSectionId(rawId) ?? 'skills');
      flushPrettyUrl(specRef.current, coreRef.current, normalizedSection);
      scrollToSectionWithOffset(rawId);
    },
    [flushPrettyUrl],
  );

  const formatTerm = useCallback((name: LocalizedName): string => name.ru, []);

  const getSecondaryTerm = useCallback(
    (_name: LocalizedName): string | undefined => undefined,
    [],
  );

  const getShareUrl = useCallback(
    (sectionId?: string): string => {
      const shareSlug = toPrettyBuildSegment(spec, core);
      const root = getAppRootPath();
      const normalizedSection = normalizeSectionId(sectionId);
      const hash = normalizedSection && normalizedSection !== 'skills' ? `#${normalizedSection}` : '';
      if (typeof window === 'undefined') {
        return `${root}${shareSlug}/${hash}`;
      }
      return `${window.location.origin}${root}${shareSlug}/${hash}`;
    },
    [spec, core],
  );

  const value = useMemo<GuideContextValue>(
    () => ({
      spec,
      core,
      buildId: `${spec}-${core}`,
      evoT5,
      iconManifest,
      initialSection,
      setSpec,
      setCore,
      setEvoT5,
      selectBuild,
      navigateToSection,
      syncVisibleSectionUrl,
      formatTerm,
      getSecondaryTerm,
      getShareUrl,
    }),
    [
      spec,
      core,
      evoT5,
      iconManifest,
      initialSection,
      setSpec,
      setCore,
      setEvoT5,
      selectBuild,
      navigateToSection,
      syncVisibleSectionUrl,
      formatTerm,
      getSecondaryTerm,
      getShareUrl,
    ],
  );

  return <GuideContext.Provider value={value}>{children}</GuideContext.Provider>;
}

export function useGuide(): GuideContextValue {
  const ctx = useContext(GuideContext);
  if (!ctx) {
    throw new Error('useGuide() must be used inside a <GuideProvider>.');
  }
  return ctx;
}
