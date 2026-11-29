import { useEffect, useState } from 'react';

function motionAllowed(): boolean {
  if (typeof window === 'undefined') return false;
  if (document.documentElement.dataset.reduceEffects === 'true') return false;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Counts from 0 to `target` with an ease-out curve. Snaps to the target when motion is off. */
export function useCountUp(target: number, duration = 700, enabled = true): number {
  const [value, setValue] = useState(enabled ? 0 : target);

  useEffect(() => {
    if (!enabled || !motionAllowed()) {
      setValue(target);
      return;
    }
    setValue(0);
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - t, 4)))); // easeOutQuart
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, enabled]);

  return value;
}