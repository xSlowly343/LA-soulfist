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

export interface ParsedRouteState {
  spec?: SpecId;
  core?: CoreId;
  section?: string;
}

/**
 * Разбирает URL-хэш и query-параметры для прямых ссылок на сборку:
 * - `#rs-111`, `#eo-333`, `#eo` (устаревшие `#rs-base` / `?core=base` переводятся на `111`)
 * - `#rs-111/rotations`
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

function scrollElementIntoViewSafe(sectionId: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const el = document.getElementById(sectionId);
  if (!el) return;
  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({
    behavior: reducedMotion ? 'auto' : 'smooth',
    block: 'start',
  });
}

export interface GuideContextValue {
  spec: SpecId;
  core: CoreId;
  buildId: `${SpecId}-${CoreId}`;
  evoT5: EvolutionT5Id;
  iconManifest: IconManifest | null;
  setSpec: (spec: SpecId) => void;
  setCore: (core: CoreId) => void;
  setEvoT5: (variant: EvolutionT5Id) => void;
  selectBuild: (spec: SpecId, core: CoreId) => void;
  /** Плавно переходит к разделу, сохраняя активные стойку и ядра в URL без сброса сборки */
  navigateToSection: (sectionId: string) => void;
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

  const [spec, setSpecState] = useState<SpecId>(initialRoute.spec ?? 'rs');
  const [core, setCoreState] = useState<CoreId>(initialRoute.core ?? '111');
  const [evoT5, setEvoT5State] = useState<EvolutionT5Id>('war-flame');
  const [iconManifest, setIconManifest] = useState<IconManifest | null>(null);

  const specRef = useRef<SpecId>(spec);
  const coreRef = useRef<CoreId>(core);
  const lastSectionRef = useRef<string | undefined>(initialRoute.section);

  useEffect(() => {
    specRef.current = spec;
  }, [spec]);

  useEffect(() => {
    coreRef.current = core;
  }, [core]);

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

  const syncUrlHash = useCallback(
    (nextSpec: SpecId, nextCore: CoreId, explicitSection?: string) => {
      if (typeof window === 'undefined') return;
      const parsed = parseUrlState();
      const sectionToKeep =
        explicitSection !== undefined ? explicitSection : parsed.section;
      const nextHash = buildHashString(nextSpec, nextCore, sectionToKeep);
      const nextUrl = `${window.location.pathname}${window.location.search}${nextHash}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextUrl);
      }
      lastSectionRef.current = sectionToKeep;
    },
    [],
  );

  // На первом рендере нормализуем URL-хэш, сохраняя указанный раздел
  useEffect(() => {
    if (typeof window === 'undefined') return;
    syncUrlHash(specRef.current, coreRef.current, initialRoute.section);
    if (initialRoute.section) {
      const targetSection = initialRoute.section;
      window.requestAnimationFrame(() => {
        scrollElementIntoViewSafe(targetSection);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseUrlState();
      const hasExplicitBuild = parsed.spec !== undefined || parsed.core !== undefined;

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

      const prevSection = lastSectionRef.current;
      const sectionChanged = Boolean(parsed.section && parsed.section !== prevSection);
      lastSectionRef.current = parsed.section;

      // Если пользователь перешёл по простому якорю `#rotations`, закрепляем текущую сборку в URL
      if (!hasExplicitBuild && parsed.section) {
        const normalizedHash = buildHashString(nextSpec, nextCore, parsed.section);
        const normalizedUrl = `${window.location.pathname}${window.location.search}${normalizedHash}`;
        if (window.location.hash !== normalizedHash) {
          window.history.replaceState(null, '', normalizedUrl);
        }
        scrollElementIntoViewSafe(parsed.section);
        return;
      }

      // Скроллим ТОЛЬКО если сменился раздел, но никогда при одной смене spec/core
      if (parsed.section && sectionChanged) {
        scrollElementIntoViewSafe(parsed.section);
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const setSpec = useCallback(
    (nextSpec: SpecId) => {
      specRef.current = nextSpec;
      setSpecState(nextSpec);
      syncUrlHash(nextSpec, coreRef.current);
    },
    [syncUrlHash],
  );

  const setCore = useCallback(
    (nextCore: CoreId) => {
      coreRef.current = nextCore;
      setCoreState(nextCore);
      syncUrlHash(specRef.current, nextCore);
    },
    [syncUrlHash],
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
      syncUrlHash(nextSpec, nextCore);
    },
    [syncUrlHash],
  );

  const navigateToSection = useCallback(
    (sectionId: string) => {
      const cleanId = sectionId.replace(/^#/, '').trim();
      if (!cleanId) return;
      syncUrlHash(specRef.current, coreRef.current, cleanId);
      scrollElementIntoViewSafe(cleanId);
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
      const shareSlug = `${spec === 'eo' ? 'sa' : spec}-${core}`;
      const cleanSection = sectionId?.replace(/^#/, '').trim();
      if (typeof window === 'undefined') {
        return cleanSection ? `${shareSlug}/#${cleanSection}` : `${shareSlug}/`;
      }
      const url = new URL(window.location.href);
      const basePath = url.pathname
        .replace(/\/index\.html$/i, '/')
        .replace(/\/(?:rs|sa|eo)-(?:111|222|333)\/?$/i, '/');
      const normalizedBase = basePath.endsWith('/') ? basePath : `${basePath}/`;
      url.pathname = `${normalizedBase}${shareSlug}/`;
      url.search = '';
      url.hash = cleanSection ? `#${cleanSection}` : '';
      return url.toString();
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
      setSpec,
      setCore,
      setEvoT5,
      selectBuild,
      navigateToSection,
      formatTerm,
      getSecondaryTerm,
      getShareUrl,
    }),
    [
      spec,
      core,
      evoT5,
      iconManifest,
      setSpec,
      setCore,
      setEvoT5,
      selectBuild,
      navigateToSection,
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
