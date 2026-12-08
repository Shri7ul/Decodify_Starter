import type { LoadSheddingConfig } from '@/types';

export type ShedPhase = 'on' | 'warn' | 'dark';

/**
 * Which part of the power cycle an elapsed time falls in.
 *
 * Pure and framework-free so the boundary rules are unit-testable: `onMs`
 * belongs to `warn`, `onMs + warnMs` belongs to `dark`, and the cycle wraps
 * back to `on` at exactly `onMs + warnMs + darkMs`.
 */
export function phaseAt(elapsedMs: number, config: LoadSheddingConfig): ShedPhase {
  const cycle = config.onMs + config.warnMs + config.darkMs;
  if (cycle <= 0) return 'on';
  const t = ((elapsedMs % cycle) + cycle) % cycle;
  if (t < config.onMs) return 'on';
  if (t < config.onMs + config.warnMs) return 'warn';
  return 'dark';
}
