import { expect, test } from '@playwright/test';
import { catalogProduct, mockCatalog, type CatalogProduct } from './helpers/customerAccount';

// Z-134: o arrasto da carta segura 60 quadros por segundo com a CPU 4x mais
// lenta. O CI roda em máquina compartilhada, então o teto é sobre a MEDIANA do
// intervalo entre quadros: 16,7 ms é 60 fps; um arrasto engasgado vai a 33,3 ms
// ou mais; 20 ms separa os dois sem reprovar por uma pausa solta do runner. O
// p90 e o pior quadro vão só para o relatório. O chunk da rota (<= 35 KiB) é
// cobrado por `check:performance-budget`.
const FRAME_MEDIAN_LIMIT_MS = 20;
const CPU_SLOWDOWN = 4;
const MOVES = 90;

const deck: CatalogProduct[] = Array.from({ length: 8 }, (_, index) => ({
  ...catalogProduct,
  id: `d74ae6e5-b462-4c9e-8108-663f7fd1${String(index).padStart(4, '0')}`,
  name: `Brinde do arrasto ${index + 1}`,
  sku: `AR-${String(index + 1).padStart(2, '0')}`,
  slug: `brinde-do-arrasto-${index + 1}`,
}));

type Frames = { times: number[]; transforms: string[]; running: boolean };

test('arrasto da carta mantém 60 fps com a CPU 4x mais lenta (Z-134)', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chromium', 'o swipe é experiência de celular e o CDP é do Chromium');
  await mockCatalog(page, deck);
  await page.goto('/escolher');
  const card = page.locator('.swipe-card--top');
  await expect(card).toBeVisible();
  await card.scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');
  const box = (await card.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 3;

  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN });
  const finger = (type: 'touchStart' | 'touchMove' | 'touchEnd', dx = 0) => cdp.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y }],
  });

  await finger('touchStart');
  // Primeiro passo passa da trava de eixo (10 px) antes de começar a contar.
  await finger('touchMove', 20);
  await page.evaluate(() => {
    const frames: Frames = { times: [], transforms: [], running: true };
    (window as unknown as { __frames: Frames }).__frames = frames;
    const tick = (time: number) => {
      if (!frames.running) return;
      frames.times.push(time);
      frames.transforms.push(document.querySelector<HTMLElement>('.swipe-card--top')?.style.transform ?? '');
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  // Vai e volta sem parar, tão rápido quanto o navegador aceita os passos.
  for (let move = 0; move < MOVES; move += 1) {
    await finger('touchMove', Math.round(Math.sin(move / 8) * 90) + 20);
  }
  const frames = await page.evaluate(() => {
    const store = (window as unknown as { __frames: Frames }).__frames;
    store.running = false;
    return store;
  });
  // Solta no ponto de partida: nada é guardado nem descartado.
  await finger('touchMove', 0);
  await finger('touchEnd');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });

  const intervals = frames.times.slice(1).map((time, index) => time - frames.times[index]!).sort((a, b) => a - b);
  const at = (share: number) => intervals[Math.floor((intervals.length - 1) * share)]!;
  testInfo.annotations.push({
    type: 'swipe-fps',
    description: `mediana ${at(0.5).toFixed(1)} ms · p90 ${at(0.9).toFixed(1)} ms · pior ${at(1).toFixed(1)} ms · ${intervals.length} quadros`,
  });
  // Sem a carta seguindo o dedo, a página parada mediria 60 fps sem provar nada.
  expect(new Set(frames.transforms).size, 'posições diferentes da carta durante o arrasto').toBeGreaterThan(20);
  expect(intervals.length, 'quadros medidos').toBeGreaterThan(30);
  expect(at(0.5), 'mediana do intervalo entre quadros em ms').toBeLessThanOrEqual(FRAME_MEDIAN_LIMIT_MS);
});
