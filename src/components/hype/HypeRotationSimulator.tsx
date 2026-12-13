import type { BuildConfig, SpecProfile } from '@/types/soulfist';
import { RsHypeSimulator } from './RsHypeSimulator';
import { SaShenSimulator } from './SaShenSimulator';
import { RotationTimelinePlayer } from './RotationTimelinePlayer';

export interface HypeRotationSimulatorProps {
  specProfile: SpecProfile;
  build: BuildConfig;
}

/**
 * Combined flagship interactive module for Lost Ark RU Soulfist (post-Sept 16, 2026 rework):
 * - Part A: Spec-reactive Identity Simulator (RS 200s Hype 3 Budget vs SA Shen Gauge & 3 Z-Finishers)
 * - Part B: Step-by-step Interactive Rotation Timeline Player with synchronized inspector
 */
export function HypeRotationSimulator({ specProfile, build }: HypeRotationSimulatorProps) {
  const isRs = build.spec === 'rs';

  return (
    <section
      id="rotations"
      aria-labelledby="rotations-heading"
      className="mx-auto max-w-[1360px] px-4 py-14 sm:px-6 sm:py-20"
    >
      <div className="anikka-divider mb-12" aria-hidden="true" />

      <div className="mb-8 max-w-[760px]">
        <h2
          id="rotations-heading"
          className="font-display-anikka text-[1.875rem] font-semibold leading-[1.12] text-[var(--color-ink)] sm:text-[2.25rem] lg:text-[2.5rem]"
        >
          {isRs
            ? 'Ступени Силы и ротации «Воплощения Силы»'
            : 'Энергия шэнь и ротации «Пути Отрешения»'}
        </h2>
        <p className="prose-measure mt-3 text-base leading-relaxed text-[var(--color-ink-2)]">
          {specProfile.identityMechanic ||
            (isRs
              ? 'Управляйте динамическим 200-секундным бюджетом 3-й ступени Силы, чередуйте Умения Силы и Обычные умения и отрабатывайте точный порядок кастов на интерактивном таймлайне.'
              : 'Накапливайте энергию шэнь Обычными умениями без расхода ки и выстраивайте последовательность ударов Отрешения с −50% получаемого урона.')}
        </p>
      </div>

      <div className="space-y-12">
        {/* Part A: Spec-Reactive Identity Simulator */}
        <div id="hype">
          {isRs ? (
            <RsHypeSimulator specProfile={specProfile} build={build} />
          ) : (
            <SaShenSimulator specProfile={specProfile} build={build} />
          )}
        </div>

        <div className="anikka-divider" aria-hidden="true" />

        {/* Part B: Step-by-Step Interactive Rotation Timeline Player */}
        <div>
          <RotationTimelinePlayer build={build} />
        </div>
      </div>
    </section>
  );
}
