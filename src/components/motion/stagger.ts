import type { CSSProperties } from 'react';

/** Delay for choreographed entrances: one lead, followers a few ms behind, capped. */
export function stagger(index: number, base = 0, step = 45, max = 6): CSSProperties {
  return { '--lq-delay': `${base + Math.min(index, max) * step}ms` } as CSSProperties;
}