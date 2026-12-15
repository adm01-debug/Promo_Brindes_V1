import { useEffect, useState } from 'react';

// N-092: espera longa deixou de ser silenciosa. Depois de alguns segundos a
// tela explica o que está acontecendo em vez de parecer travada.
export const SLOW_LOADING_DELAY_MS = 6000;

export function useSlowLoadingNotice(active: boolean, delayMs = SLOW_LOADING_DELAY_MS): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!active) {
      setSlow(false);
      return;
    }
    if (typeof window === 'undefined') return;
    const timer = window.setTimeout(() => setSlow(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [active, delayMs]);
  return active && slow;
}
