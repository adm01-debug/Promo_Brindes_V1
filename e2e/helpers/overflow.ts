import { expect, type Page } from '@playwright/test';

// N-190/Z-077: uma rolagem horizontal na página é sempre defeito; carrosséis e
// tabelas com rolagem própria ficam de fora porque a barra deles não empurra o
// documento. Extraído de viewports.spec.ts para o feed reusar a mesma medição.
export async function expectNoHorizontalOverflow(page: Page, label: string) {
  const { scrollWidth, clientWidth, culprits } = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const culprits = Array.from(document.querySelectorAll<HTMLElement>('body *'))
      .filter((element) => {
        if (element.getBoundingClientRect().right <= width + 0.5 || getComputedStyle(element).position === 'fixed') return false;
        for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
          if (['auto', 'scroll', 'hidden', 'clip'].includes(getComputedStyle(parent).overflowX)) return false;
        }
        return true;
      })
      .slice(0, 6)
      .map((element) => `${element.tagName.toLowerCase()}.${String(element.className).split(' ').join('.')} → ${Math.round(element.getBoundingClientRect().right)}px`);
    return { scrollWidth: document.documentElement.scrollWidth, clientWidth: width, culprits };
  });
  expect(scrollWidth, `${label}: a página rola na horizontal (${scrollWidth}px > ${clientWidth}px): ${culprits.join(' | ')}`).toBeLessThanOrEqual(clientWidth);
}