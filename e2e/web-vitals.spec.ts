import { expect, test, type Page } from '@playwright/test';
import { mockCatalog } from './support/catalog-mocks';

// R12/N-100/E-127: teto de CLS, LCP e INP nas três telas de entrada, medido
// pelo próprio navegador (PerformanceObserver), sem dependência nova — o
// Lighthouse CI foi recusado por isso. Limites "bom" do Google: CLS 0,1,
// LCP 2.500 ms e INP 200 ms.
// Só Chromium: 'largest-contentful-paint' e 'layout-shift' não existem no
// Firefox nem no WebKit.
// Sem nova tentativa: um teto estourado de vez em quando passaria como "flaky"
// e esconderia regressão real.
test.describe.configure({ retries: 0 });

const CLS_LIMIT = 0.1;
const LCP_LIMIT_MS = 2_500;
// INP é o pior atraso de interação. Só entram eventos acima do mínimo que a API
// aceita (16 ms), então uma página sem interação lenta mede 0 — o teto existe
// para pegar o manipulador que trava a resposta ao toque. Por isso não se exige
// interação contada: 0 é o melhor resultado possível, não falta de dado.
const INP_LIMIT_MS = 200;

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

type WebVitals = { lcp: number; cls: number; inp: number; interactions: number };

async function installVitals(page: Page) {
  // O observador entra antes de qualquer script da página: com buffered: true
  // ele ainda recebe as entradas anteriores ao próprio registro.
  await page.addInitScript(() => {
    const store: WebVitals = { lcp: 0, cls: 0, inp: 0, interactions: 0 };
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
    // Event Timing: a base do INP. `interactionId` filtra só entradas geradas
    // por interação real do usuário, e não por eventos sintéticos da página.
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const event = entry as PerformanceEntry & { duration: number; interactionId?: number };
        if (!event.interactionId) continue;
        store.interactions += 1;
        store.inp = Math.max(store.inp, event.duration);
      }
    // 16 é o menor `durationThreshold` que a API aceita; `PerformanceObserverInit`
    // do TypeScript não declara o campo, por isso o objeto vai tipado na chamada.
    }).observe({ type: 'event', buffered: true, durationThreshold: 16 } as PerformanceObserverInit);
  });
}

async function measure(page: Page, path: string): Promise<WebVitals> {
  await installVitals(page);
  await page.goto(path);
  // O LCP só é definitivo quando a página para de desenhar. Espera a rede
  // ociosa e dá folga para fontes e imagens assentarem antes de ler.
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1_000);
  // Interação real e inofensiva para o INP: um clique no título da rota, que não
  // navega nem abre nada. Sem interação não há entrada de Event Timing, e a
  // medição do atraso de resposta ficaria sem dado.
  const heading = page.locator('h1').first();
  const box = (await heading.count()) ? await heading.boundingBox() : null;
  if (box) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(500);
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
    testInfo.annotations.push({ type: 'web-vitals', description: `${path} CLS ${vitals.cls.toFixed(4)} · LCP ${Math.round(vitals.lcp)} ms · INP ${Math.round(vitals.inp)} ms (${vitals.interactions} interacao(oes) medidas)` });
    // Teto estourado em um dos dois ainda mostra o número do outro: o relatório
    // do CI precisa dizer quanto foi, não só que passou do limite.
    expect.soft(vitals.cls, `CLS de ${label}`).toBeLessThanOrEqual(CLS_LIMIT);
    expect.soft(vitals.lcp, `LCP de ${label} em ms`).toBeLessThanOrEqual(LCP_LIMIT_MS);
    expect.soft(vitals.inp, `INP de ${label} em ms`).toBeLessThanOrEqual(INP_LIMIT_MS);
    // Sem esta linha, um observador que parasse de receber entradas deixaria o
    // caso passar com 0 e o teto viraria enfeite.
    expect(vitals.lcp, `LCP de ${label} em ms`).toBeGreaterThan(0);
    // A API só registra interação acima de 16 ms: 0 significa "nenhuma resposta
    // lenta", não "sem medição". O número finito garante que o observador
    // entregou o valor em vez de deixar o campo indefinido.
    expect(Number.isFinite(vitals.inp), `INP medido em ${label}`).toBe(true);
  });
}

// Z-077: o feed chega com 10 itens em 4G simulado e a rolagem por teclado mede o
// INP de verdade. O teto de rede é o do 4G "bom" (9 Mbps de descida, 70 ms de
// latência), emulado pelo CDP porque o Playwright não tem perfil de rede.
const feedProducts = Array.from({ length: 10 }, (_, indice) => ({
  ...product,
  id: `${String(indice).padStart(8, '0')}-b462-4c9e-8108-663f7fd11e70`,
  sku: `FD-${String(indice + 1).padStart(2, '0')}`,
  slug: `brinde-feed-${indice + 1}`,
}));

test('feed em 4G simulado mantém LCP e INP no teto durante a rolagem (Z-077)', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chromium', 'o feed é experiência de celular; a medição roda uma vez, no Pixel 7');
  await mockCatalog(page, { categories, products: feedProducts });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 70,
    downloadThroughput: (9 * 1024 * 1024) / 8,
    uploadThroughput: (1.5 * 1024 * 1024) / 8,
  });
  await installVitals(page);

  await page.goto('/feed');
  await expect(page.getByRole('main').getByRole('status')).toHaveText(/Item 1 de \d+/);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1_000);

  const area = page.getByRole('group', { name: 'Feed de brindes' });
  await area.focus();
  for (let passo = 0; passo < 4; passo += 1) {
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(300);
  }

  const vitals = await page.evaluate(() => (window as unknown as { __webVitals: WebVitals }).__webVitals);
  testInfo.annotations.push({ type: 'web-vitals', description: `/feed (4G) CLS ${vitals.cls.toFixed(4)} · LCP ${Math.round(vitals.lcp)} ms · INP ${Math.round(vitals.inp)} ms (${vitals.interactions} interacao(oes) medidas)` });
  expect.soft(vitals.lcp, 'LCP do feed em 4G em ms').toBeLessThanOrEqual(LCP_LIMIT_MS);
  expect.soft(vitals.inp, 'INP do feed em 4G em ms').toBeLessThanOrEqual(INP_LIMIT_MS);
  expect(vitals.lcp, 'LCP do feed em 4G em ms').toBeGreaterThan(0);
  // 4 trocas de item: sem interação registrada o INP mediria 0 por falta de dado.
  expect(vitals.interactions, 'a rolagem do feed não gerou interação medida').toBeGreaterThan(0);
});

// Z-198: o plano exige a capa da revista com LCP sob 2,5 s. A revista abre pelo
// link compartilhado, então o caso devolve a seleção em /api/shared-selections e
// mede a capa no mesmo observador das telas de entrada.
const magazineToken = '66666666-6666-4666-8666-666666666666';
const magazineExpiresAt = '2026-12-31T23:59:59.000Z';

test('capa da revista fica dentro do teto de CLS e LCP (Z-198)', async ({ page }, testInfo) => {
  await page.route('**/api/shared-selections', (route) => {
    const body = route.request().postDataJSON() as { action?: string };
    if (body.action === 'read') {
      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ items: [{ id: product.id, q: 100 }], expiresAt: magazineExpiresAt }),
      });
    }
    return route.fulfill({ status: 400, contentType: 'application/json', body: '{"error":"unsupported_action"}' });
  });

  const vitals = await measure(page, `/revista/${magazineToken}`);
  testInfo.annotations.push({ type: 'web-vitals', description: `/revista (capa) CLS ${vitals.cls.toFixed(4)} · LCP ${Math.round(vitals.lcp)} ms · INP ${Math.round(vitals.inp)} ms (${vitals.interactions} interacao(oes) medidas)` });
  expect.soft(vitals.cls, 'CLS da capa da revista').toBeLessThanOrEqual(CLS_LIMIT);
  expect.soft(vitals.lcp, 'LCP da capa da revista em ms').toBeLessThanOrEqual(LCP_LIMIT_MS);
  // Sem elemento maior pintado o LCP fica 0 e o teto passaria sem medir nada.
  expect(vitals.lcp, 'LCP da capa da revista em ms').toBeGreaterThan(0);
});
