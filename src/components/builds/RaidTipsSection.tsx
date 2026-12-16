import { Fragment, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Flame,
  Info,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { GameIcon } from '@/components/layout/GameIcon';
import type {
  CoreId,
  RaidTip,
  RaidTipCategory,
  SkillEntry,
  SpecId,
} from '@/types/soulfist';

export interface RaidTipsSectionProps {
  tips: RaidTip[];
  spec: SpecId;
  core: CoreId;
  skills?: SkillEntry[];
}

type TipFilterId = 'all' | RaidTipCategory;

const SKILL_TOKEN_REGEX = /(\{\{skill:[a-z0-9-]+\}\})/g;
const SKILL_TOKEN_MATCH = /^\{\{skill:([a-z0-9-]+)\}\}$/;

/**
 * Полный словарь русских названий умений Ки-мастера для всех ключей `skills`
 * из `public/icons/manifest.json` (резерв, если умение не входит в текущую раскладку).
 */
const SOULFIST_SKILL_RU_NAMES: Record<string, string> = {
  'ardopin-x': 'Ардопин-Х',
  'bolting-crash': 'Нокаутирующий прием',
  'celestial-palm': 'Длань судьбы',
  'celestial-spiral-palm': 'Кармическая буря',
  'class-soulfist': 'Ки-мастер',
  'crippling-barrier': 'Волна увечий',
  'deadly-finger': 'Смертоносные пальцы',
  'decimation-ray': 'Призрак Силы',
  'end-hype': 'Досрочная отмена',
  'energy-blast': 'Сметающая волна',
  'energy-bullet': 'Тройная вспышка',
  'energy-release': 'Мантра спасения',
  'falling-sun': 'Творец звезд',
  'flash-step': 'Мерцающий шаг',
  'force-orb': 'Алая хризантема',
  'heavenly-spiral-palm': 'Кармическая буря',
  'heavenly-squash': 'Длань судьбы',
  hype: '3-я ступень Силы',
  'hype-1': '1-я ступень Силы',
  'hype-2': '2-я ступень Силы',
  'hype-3': '3-я ступень Силы',
  'hype-cancel': 'Досрочная отмена',
  'hype-level-1': '1-я ступень Силы',
  'hype-level-2': '2-я ступень Силы',
  'hype-level-3': '3-я ступень Силы',
  'illusion-strike': 'Запретное святилище',
  'lightning-palm': 'Дыхание смерти',
  'magnetic-palm': 'Удар ки',
  'merciless-pummel': 'Пламенный танец',
  'nebulous-step': 'Призрачный шаг',
  'palm-burst': 'Взрывная волна',
  'pulverizing-palm': 'Дробящая ладонь',
  'rule-the-world': 'Властная поступь',
  shadowbreaker: 'Грозовые раскаты',
  'sky-slash': 'Спирали Силы',
  'skysplitting-fist': 'Взмах богомола',
  soulfist: 'Ки-мастер',
  'spirit-bomb': 'Абсолютная Сила',
  'supernova-purgation-ray': 'Сметающие потоки',
  'supreme-godfist': 'Венец отступника',
  'supreme-palm': 'Касание отступника',
  'supreme-technique': 'Шаг отступника',
  'tempest-blast': 'Нить смерти',
  'venomous-fist': 'Призрачный удар',
  'world-decimation': 'Абсолютная Сила',
  'yin-yang-palm': 'Печать Двух Начал',
};

const TIP_CATEGORIES: readonly { id: TipFilterId; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'hype-management', label: 'Сила и шэнь' },
  { id: 'burst-windows', label: 'Окна урона' },
  { id: 'stagger-destruction', label: 'Изнурение' },
  { id: 'counters-survival', label: 'Выживание' },
  { id: 'common-mistakes', label: 'Ошибки' },
] as const;

const CATEGORY_LABEL_MAP: Record<RaidTipCategory, string> = {
  'hype-management': 'Сила и шэнь',
  'burst-windows': 'Окна урона',
  'stagger-destruction': 'Изнурение',
  'counters-survival': 'Выживание',
  'common-mistakes': 'Ошибки',
};

const SEVERITY_META: Record<
  RaidTip['severity'],
  { label: string; colorVar: string; Icon: typeof ShieldCheck }
> = {
  essential: {
    label: 'Новичку',
    colorVar: 'var(--color-accent)',
    Icon: ShieldCheck,
  },
  advanced: {
    label: 'Ветерану',
    colorVar: 'var(--color-seal)',
    Icon: Flame,
  },
  mistake: {
    label: 'Ошибка',
    colorVar: 'var(--status-danger)',
    Icon: AlertTriangle,
  },
};

interface InlineSkillChipProps {
  slug: string;
  ruName: string;
  size: 20 | 22;
}

function InlineSkillChip({ slug, ruName, size }: InlineSkillChipProps) {
  const iconSize = size - 2;
  return (
    <span
      tabIndex={0}
      role="img"
      aria-label={ruName}
      title={ruName}
      className="group/skill relative mx-0.5 inline-flex align-middle items-center justify-center rounded-[var(--radius-xs)] border border-[var(--border-default)] bg-[var(--bg-elevated)] transition-colors duration-[var(--dur-micro)] hover:border-[var(--accent-border-strong)] focus-visible:border-[var(--accent-border-strong)]"
      style={{ width: size, height: size }}
    >
      <GameIcon
        iconKey={slug}
        category="skills"
        label={ruName}
        size={iconSize}
        rounded="xs"
        borderless
        decorative
      />
      <span
        role="tooltip"
        aria-hidden="true"
        className="pointer-events-none invisible absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 translate-y-0.5 whitespace-nowrap rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-3)] px-2 py-0.5 font-sans text-[11px] font-medium leading-4 text-[var(--color-ink)] opacity-0 transition-[opacity,transform] duration-[var(--dur-micro)] group-hover/skill:visible group-hover/skill:translate-y-0 group-hover/skill:opacity-100 group-focus-visible/skill:visible group-focus-visible/skill:translate-y-0 group-focus-visible/skill:opacity-100"
        style={{ zIndex: 'var(--z-tooltip)' }}
      >
        {ruName}
      </span>
    </span>
  );
}

interface RichSkillTextProps {
  text: string;
  skillNames: ReadonlyMap<string, string>;
  iconSize?: 20 | 22;
}

function RichSkillText({ text, skillNames, iconSize = 20 }: RichSkillTextProps) {
  if (!text.includes('{{skill:')) {
    return <>{text}</>;
  }

  const parts = text.split(SKILL_TOKEN_REGEX);
  return (
    <>
      {parts.map((part, idx) => {
        const match = SKILL_TOKEN_MATCH.exec(part);
        if (!match) {
          return <Fragment key={`txt-${idx}`}>{part}</Fragment>;
        }
        const slug = match[1];
        const ruName =
          skillNames.get(slug) ?? SOULFIST_SKILL_RU_NAMES[slug] ?? 'Умение Ки-мастера';
        return (
          <InlineSkillChip
            key={`sk-${slug}-${idx}`}
            slug={slug}
            ruName={ruName}
            size={iconSize}
          />
        );
      })}
    </>
  );
}

export function RaidTipsSection({ tips, spec, core, skills }: RaidTipsSectionProps) {
  const [activeCategory, setActiveCategory] = useState<TipFilterId>('all');

  const skillNames = useMemo(() => {
    const map = new Map<string, string>(Object.entries(SOULFIST_SKILL_RU_NAMES));
    if (skills) {
      for (const skill of skills) {
        map.set(skill.id, skill.name.ru);
        if (skill.iconKey) {
          map.set(skill.iconKey, skill.name.ru);
        }
      }
    }
    return map;
  }, [skills]);

  const counts = useMemo(() => {
    const map: Record<TipFilterId, number> = {
      all: tips.length,
      'hype-management': 0,
      'burst-windows': 0,
      'stagger-destruction': 0,
      'counters-survival': 0,
      'common-mistakes': 0,
    };
    for (const tip of tips) {
      map[tip.category] += 1;
    }
    return map;
  }, [tips]);

  const filteredTips = useMemo(
    () =>
      activeCategory === 'all'
        ? tips
        : tips.filter((tip) => tip.category === activeCategory),
    [tips, activeCategory],
  );

  const specTitle = spec === 'rs' ? 'Воплощение Силы' : 'Путь Отрешения';

  return (
    <section
      id="raid-tips"
      aria-labelledby="raid-tips-heading"
      className="mx-auto max-w-[1360px] scroll-mt-[64px] px-4 pt-6 pb-10 sm:px-6 sm:pt-8 sm:pb-12 2xl:max-w-[1520px]"
    >
      <div className="anikka-divider mb-6" aria-hidden="true" />

      <div className="mb-4 flex flex-col gap-3">
        <div className="flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between md:gap-6">
          <h2
            id="raid-tips-heading"
            className="font-display-anikka text-[1.75rem] font-semibold leading-[1.12] text-[var(--color-ink)] sm:text-[2.125rem] lg:text-[2.5rem]"
          >
            Рейдовые советы: Серка, Собор и Белгардин
          </h2>
          <p className="text-xs text-[var(--color-muted)] md:shrink-0">
            {specTitle}, ядра {core}
          </p>
        </div>

        {/* Category filter pills on their own clean single row */}
        <div
          role="group"
          aria-label="Фильтр рейдовых советов по категории"
          className="flex flex-wrap items-center gap-1.5"
        >
          {TIP_CATEGORIES.map((category) => {
            const isSelected = activeCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setActiveCategory(category.id)}
                aria-pressed={isSelected}
                className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border px-3 py-1 text-xs font-medium leading-6 transition-colors duration-[var(--dur-short)] active:translate-y-px ${
                  isSelected
                    ? 'border-[var(--accent-border-strong)] bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                    : 'border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-ink-2)] hover:border-[var(--accent-border)] hover:text-[var(--color-ink)]'
                }`}
              >
                <span>{category.label}</span>
                <span
                  className={`font-tabular text-[11px] ${
                    isSelected ? 'text-[var(--color-accent-ink)]' : 'text-[var(--color-muted)]'
                  }`}
                >
                  {counts[category.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty filter state */}
      {filteredTips.length === 0 ? (
        <div className="anikka-panel flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-2.5">
            <Info
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-seal)]"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-[var(--color-ink)]">
                В этой категории нет отдельных заметок для текущей сборки
              </p>
              <p className="mt-0.5 text-xs text-[var(--color-ink-2)]">
                Сбросьте фильтр, чтобы открыть весь список рекомендаций.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--accent-border-strong)] bg-[var(--color-accent)] px-3.5 py-1.5 text-xs font-semibold leading-6 text-[var(--color-accent-ink)] transition-colors duration-[var(--dur-short)] active:translate-y-px"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Показать все</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          {filteredTips.map((tip) => {
            const severity = SEVERITY_META[tip.severity];
            const SeverityIcon = severity.Icon;

            return (
              <article
                key={tip.id}
                className="anikka-panel flex flex-col justify-between p-4"
              >
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-semibold"
                      style={{ color: severity.colorVar }}
                    >
                      <SeverityIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{severity.label}</span>
                    </span>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-[11px] text-[var(--color-ink-2)]">
                        {CATEGORY_LABEL_MAP[tip.category]}
                      </span>
                      {tip.cores && tip.cores.length > 0 && (
                        <span className="font-tabular rounded-[var(--radius-xs)] border border-[var(--accent-border)] bg-[var(--accent-muted)] px-2 py-0.5 text-[11px] text-[var(--color-ink)]">
                          {tip.cores.join(' / ')}
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="font-display-anikka text-lg font-semibold leading-snug text-[var(--color-ink)] sm:text-xl">
                    <RichSkillText text={tip.title} skillNames={skillNames} iconSize={22} />
                  </h3>

                  <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink-2)]">
                    <RichSkillText text={tip.summary} skillNames={skillNames} iconSize={20} />
                  </p>

                  {tip.details.length > 0 && (
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--color-ink-2)]">
                      {tip.details.map((line, index) => (
                        <li key={`${tip.id}-detail-${index}`} className="flex items-start gap-1.5">
                          <ChevronRight
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-muted)]"
                            aria-hidden="true"
                          />
                          <span>
                            <RichSkillText text={line} skillNames={skillNames} iconSize={20} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {(tip.doAction || tip.dontAction) && (
                  <div className="mt-3 space-y-1.5 border-t border-[var(--border-subtle)] pt-2.5 text-xs leading-relaxed">
                    {tip.doAction && (
                      <div className="flex items-start gap-2 rounded-[var(--radius-xs)] border-l-2 border-[var(--status-success)] bg-[var(--color-paper)] px-2.5 py-1.5">
                        <CheckCircle2
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-success)]"
                          aria-hidden="true"
                        />
                        <p className="text-[var(--color-ink-2)]">
                          <span className="font-semibold text-[var(--status-success)]">
                            Делать:{' '}
                          </span>
                          <RichSkillText text={tip.doAction} skillNames={skillNames} iconSize={20} />
                        </p>
                      </div>
                    )}

                    {tip.dontAction && (
                      <div className="flex items-start gap-2 rounded-[var(--radius-xs)] border-l-2 border-[var(--status-danger)] bg-[var(--color-paper)] px-2.5 py-1.5">
                        <XCircle
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-danger)]"
                          aria-hidden="true"
                        />
                        <p className="text-[var(--color-ink-2)]">
                          <span className="font-semibold text-[var(--status-danger)]">
                            Не делать:{' '}
                          </span>
                          <RichSkillText
                            text={tip.dontAction}
                            skillNames={skillNames}
                            iconSize={20}
                          />
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
