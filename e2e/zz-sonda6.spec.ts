import { test } from '@playwright/test';

test('sonda timing', async ({ page }) => {
  await page.goto('/contato');
  await page.getByLabel('Seu nome *').fill('Pessoa do contato');
  await page.getByLabel('E-mail *').fill('contato@empresa.com');
  await page.getByLabel(/O que você quer fazer acontecer/).fill('Kit de boas-vindas para 200 pessoas.');
  const consent = page.getByRole('checkbox', { name: /aviso de privacidade/ });
  await consent.scrollIntoViewIfNeeded();
  const t0 = Date.now();
  try {
    await consent.check({ timeout: 20000 });
    console.log('SONDA ok em ' + (Date.now() - t0) + 'ms');
  } catch (e) {
    console.log('SONDA falhou em ' + (Date.now() - t0) + 'ms; checked=' + await consent.isChecked());
    const info = await page.evaluate(() => ({ y: window.scrollY, h: document.documentElement.scrollHeight, tray: document.querySelectorAll('.compare-tray').length, spb: getComputedStyle(document.documentElement).scrollPaddingBottom }));
    console.log('SONDA info ' + JSON.stringify(info));
    const r = (await consent.boundingBox())!;
    console.log('SONDA rect ' + JSON.stringify(r) + ' ponto=' + await page.evaluate(([x, y]) => (document.elementFromPoint(x, y)?.outerHTML || '').slice(0, 150), [r.x + r.width / 2, r.y + r.height / 2]));
    await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
    await page.waitForTimeout(200);
    console.log('SONDA aposMouse checked=' + await consent.isChecked());
  }
});
