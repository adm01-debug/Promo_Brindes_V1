import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
test('captura local', async ({ page }, info) => {
  const src = readFileSync('e2e/mockup-reveal.spec.ts', 'utf8');
  void src;
  const { abrirPreviaParaCaptura } = await import('./zz-tmp-helper');
  await abrirPreviaParaCaptura(page);
  await page.locator('canvas.see-brand__reveal').waitFor({ state: 'attached', timeout: 15000 });
  for (const [nome, espera] of [['a', 700], ['b', 900], ['c', 1400]] as const) {
    await page.waitForTimeout(espera);
    await page.locator('.see-brand__sheet').screenshot({ path: `/home/joaquim_ataides/projetos/_tmp/claude/proposta-particulas-brindes/real-${info.project.name}-${nome}.png` });
  }
});
