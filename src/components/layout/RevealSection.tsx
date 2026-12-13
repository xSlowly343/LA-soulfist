import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

export interface RevealSectionProps {
  children: ReactNode;
  className?: string;
  preserveSticky?: boolean;
}

const EASE_ANIKKA = [0.16, 1, 0.3, 1] as const;

/**
 * Dignified GPU-only section entrance (`transform` + `opacity`) using
 * `amount: "some"` so tall mobile sections never stay trapped invisible.
 * Set `preserveSticky` when children rely on `position: sticky`.
 */
export function RevealSection({
  children,
  className = '',
  preserveSticky = false,
}: RevealSectionProps) {
  return (
    <motion.div
      initial={preserveSticky ? { opacity: 0.01 } : { opacity: 0.01, y: 12 }}
      whileInView={preserveSticky ? { opacity: 1 } : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.42, ease: EASE_ANIKKA }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
