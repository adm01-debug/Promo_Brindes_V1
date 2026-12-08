import { expect, type Page } from '@playwright/test';

// N-197: lê os eventos de funil pelo gancho `promo:analytics` que
// trackFunnelEvent já dispara com as propriedades depois da lista branca.
// Assim o teste confere exatamente o que sairia para o provedor.

export interface CapturedAnalyticsEvent {
  name: string;
  properties: Record<string, string | number | boolean | null>;
}

type AnalyticsWindow = Window & { __promoAnalyticsEvents?: CapturedAnalyticsEvent[] };

/** Instala a captura antes do primeiro script da página; chame antes do goto. */
export async function captureAnalytics(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const target = window as AnalyticsWindow;
    target.__promoAnalyticsEvents = [];
    window.addEventListener('promo:analytics', (event) => {
      target.__promoAnalyticsEvents?.push((event as CustomEvent<CapturedAnalyticsEvent>).detail);
    });
  });
}

export function readAnalytics(page: Page): Promise<CapturedAnalyticsEvent[]> {
  return page.evaluate(() => (window as AnalyticsWindow).__promoAnalyticsEvents ?? []);
}

/** Verdadeiro quando `expected` aparece em ordem dentro de `names` (pode haver outros no meio). */
export function containsInOrder(names: string[], expected: string[]): boolean {
  let cursor = 0;
  for (const name of names) {
    if (name === expected[cursor]) cursor += 1;
    if (cursor === expected.length) return true;
  }
  return expected.length === 0;
}

/** Exige a sequência do funil na ordem dada, esperando eventos assíncronos. */
export async function expectFunnelSequence(page: Page, expected: string[]): Promise<CapturedAnalyticsEvent[]> {
  await expect
    .poll(async () => {
      const names = (await readAnalytics(page)).map((event) => event.name);
      return containsInOrder(names, expected) ? expected : names;
    }, { message: `sequência do funil esperada: ${expected.join(' → ')}` })
    .toEqual(expected);
  return readAnalytics(page);
}
