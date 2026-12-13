import type { BuildConfig, SpecProfile } from '@/types/soulfist';
import { RotationTimelinePlayer } from './RotationTimelinePlayer';

export interface RotationsSectionProps {
  build: BuildConfig;
  /** Необязательный параметр для обратной совместимости импортов */
  specProfile?: SpecProfile;
}

export type HypeRotationSimulatorProps = RotationsSectionProps;

/**
 * Минималистичный раздел рейдовых ротаций Ки-мастера:
 * - визуальная цепочка умений по фазам со стаками Адреналина (+1 за умение, ульту и Т-умение)
 * - интерактивная многодорожечная шкала с воспроизведением и пошаговым разбором
 */
export function RotationsSection({ build }: RotationsSectionProps) {
  return (
    <section
      id="rotations"
      aria-labelledby="rotations-heading"
      className="mx-auto max-w-[1360px] scroll-mt-[64px] px-4 py-[var(--space-lg)] sm:px-6 2xl:max-w-[1520px]"
    >
      <div className="anikka-divider mb-6" aria-hidden="true" />

      <div id="rotation-timeline" className="scroll-mt-24">
        <RotationTimelinePlayer build={build} headingId="rotations-heading" />
      </div>
    </section>
  );
}

/** Псевдоним обратной совместимости для существующих импортов */
export const HypeRotationSimulator = RotationsSection;
