import type { BuildConfig, SpecProfile } from '@/types/soulfist';
import { GameIcon } from './GameIcon';
import { RsHypeSimulator } from './RsHypeSimulator';
import { SaShenSimulator } from './SaShenSimulator';
import { RotationTimelinePlayer } from './RotationTimelinePlayer';

export interface HypeRotationSimulatorProps {
  specProfile: SpecProfile;
  build: BuildConfig;
}

/**
 * Compact minimalist module for Lost Ark RU Soulfist (post-Sept 16, 2026 rework):
 * - `#hype`: Spec-reactive Identity Simulator (RS 200s Hype 3 Budget vs SA Shen Gauge & 3 Z-Finishers)
 * - `#rotations`: Step-by-step Interactive Rotation Timeline Player with synchronized inspector
 */
export function HypeRotationSimulator({ specProfile, build }: HypeRotationSimulatorProps) {
  const isRs = build.spec === 'rs';

  return (
    <section
      id="rotations"
      aria-labelledby="rotations-heading"
      className="mx-auto max-w-[1360px] px-4 py-[var(--space-xl)] sm:px-6"
    >
      <div className="anikka-divider mb-7" aria-hidden="true" />

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2
            id="rotations-heading"
            className="font-display-anikka text-[1.75rem] font-semibold leading-[1.12] text-[var(--color-ink)] sm:text-[2.125rem] lg:text-[2.5rem]"
          >
            {isRs ? 'Ступени Силы и ротации' : 'Энергия шэнь и ротации'}
          </h2>
          <p className="prose-measure mt-1.5 text-sm leading-relaxed text-[var(--color-ink-2)] sm:text-base">
            {isRs
              ? 'Динамический 200-секундный бюджет 3-й ступени Силы, сокращение Усталости и таймлайн кастов.'
              : 'Набор энергии шэнь без затрат ки, серия ударов Отрешения (Z) и таймлайн кастов.'}
          </p>
        </div>

        <span className="tabular-nums inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink)]">
          <GameIcon
            iconKey={isRs ? 'hype-3' : 'supreme-godfist'}
            label={isRs ? '3-я ступень Силы' : 'Венец отступника'}
            size={20}
          />
          <span>
            {isRs ? 'RS' : 'SA'} Ядра {build.core}
          </span>
        </span>
      </div>

      <div className="space-y-6">
        <div id="hype" className="scroll-mt-24">
          {isRs ? (
            <RsHypeSimulator specProfile={specProfile} build={build} />
          ) : (
            <SaShenSimulator specProfile={specProfile} build={build} />
          )}
        </div>

        <div id="rotation-timeline" className="scroll-mt-24">
          <RotationTimelinePlayer build={build} />
        </div>
      </div>
    </section>
  );
}
