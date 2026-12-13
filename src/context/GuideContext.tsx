import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { CoreId, IconManifest, LocalizedName, SpecId } from '@/types/soulfist';
import { loadIconManifest } from '@/utils/assetPath';

const VALID_SPECS: readonly SpecId[] = ['rs', 'eo'] as const;
const VALID_CORES: readonly CoreId[] = ['111', '222', '333'] as const;
const STORAGE_EN_KEY = 'la-soulfist:show-en-terms';

export const CORE_OPTIONS: readonly { id: CoreId; label: string; shortLabel: string }[] = [
  { id: '111', label: '111', shortLabel: '111' },
  { id: '222', label: '222', shortLabel: '222' },
  { id: '333', label: '333', shortLabel: '333' },
] as const;

export const SPEC_LABELS: Record<SpecId, LocalizedName> = {
  rs: {
    ru: 'Воплощение Силы',
    en: 'Robust Spirit',
    slang: 'RS / РС',
    kr: '역천지체',
  },
  eo: {
    ru: 'Путь Отрешения',
    en: 'Supreme Art',
    slang: 'SA / ex-Медитация / EO',
    kr: '무상신공',
    note: 'Заменило прежнюю ветку «Медитация» (Energy Overflow) в обновлении «Повелитель времени» от 16.09.2026',
  },
};

function isSpecId(value: string | null | undefined): value is SpecId {
  return Boolean(value && (VALID_SPECS as readonly string[]).includes(value));
}

function isCoreId(value: string | null | undefined): value is CoreId {
  return Boolean(value && (VALID_CORES as readonly string[]).includes(value));
}

interface ParsedRouteState {
  spec: SpecId;
  core: CoreId;
  section?: string;
  showEnTerms?: boolean;
}

/**
 * Parses URL hash & search params so direct shareable links work seamlessly:
 * - `#rs-111`, `#eo-333`, `#eo` (legacy `#rs-base` / `?core=base` safely fallback to `111`)
 * - `#rs-111/rotations`
 * - `?spec=eo&core=222&en=1`
 */
function parseUrlState(): ParsedRouteState {
  const defaults: ParsedRouteState = {
    spec: 'rs',
    core: '111',
  };

  if (typeof window === 'undefined') {
    return defaults;
  }

  const params = new URLSearchParams(window.location.search);
  const querySpec = params.get('spec')?.toLowerCase();
  const queryCore = params.get('core')?.toLowerCase();
  const queryEn = params.get('en');

  let spec: SpecId = isSpecId(querySpec) ? querySpec : defaults.spec;
  let core: CoreId = isCoreId(queryCore) ? queryCore : defaults.core;
  let section: string | undefined;

  const rawHash = window.location.hash.replace(/^#/, '').trim().toLowerCase();
  if (rawHash) {
    const [buildPart, sectionPart] = rawHash.split('/');
    const buildMatch = buildPart.match(/^(rs|eo)(?:[-_](base|111|222|333))?$/);
    if (buildMatch) {
      const matchedSpec = buildMatch[1];
      const matchedCore = buildMatch[2];
      if (isSpecId(matchedSpec)) spec = matchedSpec;
      if (isCoreId(matchedCore)) {
        core = matchedCore;
      } else if (matchedCore === 'base') {
        core = '111';
      }
      if (sectionPart) section = sectionPart;
    } else if (isCoreId(buildPart)) {
      core = buildPart;
      if (sectionPart) section = sectionPart;
    } else if (buildPart === 'base') {
      core = '111';
      if (sectionPart) section = sectionPart;
    } else {
      // Standard in-page section anchor like `#calculator`
      section = rawHash;
    }
  }

  let showEnTerms: boolean | undefined;
  if (queryEn === '1' || queryEn === 'true') {
    showEnTerms = true;
  } else if (queryEn === '0' || queryEn === 'false') {
    showEnTerms = false;
  }

  return { spec, core, section, showEnTerms };
}

function readStoredShowEn(initialFromUrl?: boolean): boolean {
  if (typeof initialFromUrl === 'boolean') return initialFromUrl;
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_EN_KEY) === '1';
  } catch {
    return false;
  }
}

function buildHashString(spec: SpecId, core: CoreId, section?: string): string {
  const base = `#${spec}-${core}`;
  return section ? `${base}/${section}` : base;
}

export interface GuideContextValue {
  spec: SpecId;
  core: CoreId;
  buildId: `${SpecId}-${CoreId}`;
  showEnTerms: boolean;
  iconManifest: IconManifest | null;
  setSpec: (spec: SpecId) => void;
  setCore: (core: CoreId) => void;
  selectBuild: (spec: SpecId, core: CoreId) => void;
  setShowEnTerms: (show: boolean) => void;
  toggleShowEnTerms: () => void;
  /** Formats a LocalizedName respecting the RU↔EN toggle */
  formatTerm: (name: LocalizedName) => string;
  /** Returns secondary subtitle (EN / slang) for tooltips or muted captions */
  getSecondaryTerm: (name: LocalizedName) => string | undefined;
  /** Generates a full shareable URL for the current (or targeted) spec + core + optional section */
  getShareUrl: (sectionId?: string) => string;
}

const GuideContext = createContext<GuideContextValue | null>(null);

export function GuideProvider({ children }: { children: ReactNode }) {
  const initialRoute = useMemo(() => parseUrlState(), []);

  const [spec, setSpecState] = useState<SpecId>(initialRoute.spec);
  const [core, setCoreState] = useState<CoreId>(initialRoute.core);
  const [showEnTerms, setShowEnTermsState] = useState<boolean>(() =>
    readStoredShowEn(initialRoute.showEnTerms),
  );
  const [iconManifest, setIconManifest] = useState<IconManifest | null>(null);

  // Load local icon manifest once on mount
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

  // Sync `data-spec` on <html> for spec-reactive CSS custom properties
  useEffect(() => {
    document.documentElement.setAttribute('data-spec', spec);
  }, [spec]);

  // Sync URL hash cleanly without disturbing scroll position
  const syncUrlHash = useCallback((nextSpec: SpecId, nextCore: CoreId) => {
    if (typeof window === 'undefined') return;
    const currentHash = window.location.hash.replace(/^#/, '');
    const slashIdx = currentHash.indexOf('/');
    const existingSection =
      slashIdx > -1 ? currentHash.slice(slashIdx + 1) : undefined;

    const nextHash = buildHashString(nextSpec, nextCore, existingSection);
    const nextUrl = `${window.location.pathname}${window.location.search}${nextHash}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, []);

  // Ensure initial URL reflects active state when opened with query params, legacy `#*-base`, or empty hash
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const currentHash = window.location.hash.replace(/^#/, '');
    if (
      !currentHash ||
      /^(rs|eo)(?:[-_](base|111|222|333))?(\/.*)?$/i.test(currentHash) ||
      /^base(\/.*)?$/i.test(currentHash)
    ) {
      syncUrlHash(spec, core);
    }
  }, [spec, core, syncUrlHash]);

  // React to manual hash changes or browser navigation (e.g. pasting #eo-333)
  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseUrlState();
      setSpecState(parsed.spec);
      setCoreState(parsed.core);
      if (typeof parsed.showEnTerms === 'boolean') {
        setShowEnTermsState(parsed.showEnTerms);
      }
      if (parsed.section) {
        const el = document.getElementById(parsed.section);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const setSpec = useCallback(
    (nextSpec: SpecId) => {
      setSpecState(nextSpec);
      syncUrlHash(nextSpec, core);
    },
    [core, syncUrlHash],
  );

  const setCore = useCallback(
    (nextCore: CoreId) => {
      setCoreState(nextCore);
      syncUrlHash(spec, nextCore);
    },
    [spec, syncUrlHash],
  );

  const selectBuild = useCallback(
    (nextSpec: SpecId, nextCore: CoreId) => {
      setSpecState(nextSpec);
      setCoreState(nextCore);
      syncUrlHash(nextSpec, nextCore);
    },
    [syncUrlHash],
  );

  const setShowEnTerms = useCallback((show: boolean) => {
    setShowEnTermsState(show);
    try {
      window.localStorage.setItem(STORAGE_EN_KEY, show ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleShowEnTerms = useCallback(() => {
    setShowEnTerms(!showEnTerms);
  }, [setShowEnTerms, showEnTerms]);

  const formatTerm = useCallback(
    (name: LocalizedName): string => {
      if (!showEnTerms) return name.ru;
      if (!name.en || name.en.toLowerCase() === name.ru.toLowerCase()) {
        return name.ru;
      }
      return `${name.ru} (${name.en})`;
    },
    [showEnTerms],
  );

  const getSecondaryTerm = useCallback(
    (name: LocalizedName): string | undefined => {
      const parts: string[] = [];
      if (!showEnTerms && name.en && name.en.toLowerCase() !== name.ru.toLowerCase()) {
        parts.push(name.en);
      }
      if (name.slang) {
        parts.push(name.slang);
      }
      return parts.length > 0 ? parts.join(' / ') : undefined;
    },
    [showEnTerms],
  );

  const getShareUrl = useCallback(
    (sectionId?: string): string => {
      if (typeof window === 'undefined') {
        return buildHashString(spec, core, sectionId);
      }
      const url = new URL(window.location.href);
      url.search = showEnTerms ? '?en=1' : '';
      url.hash = buildHashString(spec, core, sectionId);
      return url.toString();
    },
    [spec, core, showEnTerms],
  );

  const value = useMemo<GuideContextValue>(
    () => ({
      spec,
      core,
      buildId: `${spec}-${core}`,
      showEnTerms,
      iconManifest,
      setSpec,
      setCore,
      selectBuild,
      setShowEnTerms,
      toggleShowEnTerms,
      formatTerm,
      getSecondaryTerm,
      getShareUrl,
    }),
    [
      spec,
      core,
      showEnTerms,
      iconManifest,
      setSpec,
      setCore,
      selectBuild,
      setShowEnTerms,
      toggleShowEnTerms,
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
