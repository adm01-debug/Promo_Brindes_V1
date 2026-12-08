import { expect, test, type Page } from '@playwright/test';
import { mockCatalog } from './support/catalog-mocks';

// R12: teto de CLS e LCP nas três telas de entrada, medido pelo próprio
// navegador (PerformanceObserver), sem dependência nova — o Lighthouse CI foi
// recusado por isso. Limites "bom" do Google; INP fica fora.
// Só Chromium: 'largest-contentful-paint' e 'layout-shift' não existem no
// Firefox nem no WebKit.
// Sem nova tentativa: um teto estourado de vez em quando passaria como "flaky"
// e esconderia regressão real.
test.describe.configure({ retries: 0 });

const CLS_LIMIT = 0.1;
const LCP_LIMIT_MS = 2_500;

const image = '/images/product-placeholder.svg';
const product = {
  id: 'a74ae6e5-b462-4c9e-8108-663f7fd11e70',
  name: 'Mochila Executiva Sustentável',
  sku: 'MO-42',
  slug: 'mochila-executiva-sustentavel',
  primary_image_url: image,
  images: [`${image}?foto=2`],
  min_quantity: 50,
  color_swatches: [],
  materials: [],
};
const categories = [
  { id: '11111111-1111-4111-8111-111111111111', name: 'Tecnologia', parent_id: null },
  { id: '22222222-2222-4222-8222-222222222222', name: 'Áudio', parent_id: '11111111-1111-4111-8111-111111111111' },
];

type WebVitals = { lcp: number; cls: number };

async function measure(page: Page, path: string): Promise<WebVitals> {
  // O observador entra antes de qualquer script da página: com buffered: true
  // ele ainda recebe as entradas anteriores ao próprio registro.
  await page.addInitScript(() => {
    const store: WebVitals = { lcp: 0, cls: 0 };
    (window as unknown as { __webVitals: WebVitals }).__webVitals = store;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) store.lcp = Math.max(store.lcp, entry.startTime);
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as PerformanceEntry & { value: number; hadRecentInput: boolean };
        if (!shift.hadRecentInput) store.cls += shift.value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto(path);
  // O LCP só é definitivo quando a página para de desenhar. Espera a rede
  // ociosa e dá folga para fontes e imagens assentarem antes de ler.
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1_000);
  return page.evaluate(() => (window as unknown as { __webVitals: WebVitals }).__webVitals);
}

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('chromium'), 'largest-contentful-paint e layout-shift são do Chromium.');
  await mockCatalog(page, { categories, products: [product] });
});

const pages = [
  ['home', '/'],
  ['catálogo', '/catalogo'],
  ['ficha de produto', `/produto/${product.slug}`],
] as const;

for (const [label, path] of pages) {
  test(`${label} fica dentro do teto de CLS e LCP`, async ({ page }, testInfo) => {
    const vitals = await measure(page, path);
    // O número medido fica no relatório do CI mesmo quando passa: é o histórico
    // que mostra uma piora se aproximando do teto antes de estourar.
    testInfo.annotations.push({ type: 'web-vitals', description: `${path} CLS ${vitals.cls.toFixed(4)} · LCP ${Math.round(vitals.lcp)} ms` });
    // Teto estourado em um dos dois ainda mostra o número do outro: o relatório
    // do CI precisa dizer quanto foi, não só que passou do limite.
    expect.soft(vitals.cls, `CLS de ${label}`).toBeLessThanOrEqual(CLS_LIMIT);
    expect.soft(vitals.lcp, `LCP de ${label} em ms`).toBeLessThanOrEqual(LCP_LIMIT_MS);
    // Sem esta linha, um observador que parasse de receber entradas deixaria o
    // caso passar com 0 e o teto viraria enfeite.
    expect(vitals.lcp, `LCP de ${label} em ms`).toBeGreaterThan(0);
  });
}
