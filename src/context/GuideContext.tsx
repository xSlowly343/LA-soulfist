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

interface ParsedRouteState {
  spec: SpecId;
  core: CoreId;
  section?: string;
}

/**
 * Разбирает URL-хэш и query-параметры для прямых ссылок на сборку:
 * - `#rs-111`, `#eo-333`, `#eo` (устаревшие `#rs-base` / `?core=base` переводятся на `111`)
 * - `#rs-111/rotations`
 * - `?spec=eo&core=222`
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
      section = rawHash;
    }
  }

  return { spec, core, section };
}

function buildHashString(spec: SpecId, core: CoreId, section?: string): string {
  const base = `#${spec}-${core}`;
  return section ? `${base}/${section}` : base;
}

export interface GuideContextValue {
  spec: SpecId;
  core: CoreId;
  buildId: `${SpecId}-${CoreId}`;
  iconManifest: IconManifest | null;
  setSpec: (spec: SpecId) => void;
  setCore: (core: CoreId) => void;
  selectBuild: (spec: SpecId, core: CoreId) => void;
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

  const [spec, setSpecState] = useState<SpecId>(initialRoute.spec);
  const [core, setCoreState] = useState<CoreId>(initialRoute.core);
  const [iconManifest, setIconManifest] = useState<IconManifest | null>(null);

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

  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseUrlState();
      setSpecState(parsed.spec);
      setCoreState(parsed.core);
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

  const formatTerm = useCallback((name: LocalizedName): string => name.ru, []);

  const getSecondaryTerm = useCallback(
    (_name: LocalizedName): string | undefined => undefined,
    [],
  );

  const getShareUrl = useCallback(
    (sectionId?: string): string => {
      if (typeof window === 'undefined') {
        return buildHashString(spec, core, sectionId);
      }
      const url = new URL(window.location.href);
      url.search = '';
      url.hash = buildHashString(spec, core, sectionId);
      return url.toString();
    },
    [spec, core],
  );

  const value = useMemo<GuideContextValue>(
    () => ({
      spec,
      core,
      buildId: `${spec}-${core}`,
      iconManifest,
      setSpec,
      setCore,
      selectBuild,
      formatTerm,
      getSecondaryTerm,
      getShareUrl,
    }),
    [
      spec,
      core,
      iconManifest,
      setSpec,
      setCore,
      selectBuild,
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
