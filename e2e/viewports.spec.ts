import { expect, test, type Page } from '@playwright/test';
import { SELECTION_STORAGE_KEY, catalogProduct, mockCatalog } from './helpers/customerAccount';

// N-190: a suíte rodava só em desktop e em celular na vertical. Este arquivo é
// o único que os perfis tablet-chromium e mobile-landscape-chromium executam
// (playwright.config.ts), para medir as larguras intermediárias e a tela baixa
// sem repetir a suíte inteira em mais dois perfis.

async function expectNoHorizontalOverflow(page: Page, label: string) {
  const { scrollWidth, clientWidth, culprits } = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const culprits = Array.from(document.querySelectorAll<HTMLElement>('body *'))
      .filter((element) => {
        if (element.getBoundingClientRect().right <= width + 0.5 || getComputedStyle(element).position === 'fixed') return false;
        // Carrosséis e tabelas com rolagem própria não empurram a página.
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

const routes = [
  { path: '/', label: 'home' },
  { path: '/catalogo', label: 'catálogo' },
  { path: `/produto/${catalogProduct.slug}`, label: 'ficha do produto' },
  { path: '/orcamento', label: 'briefing com item' },
  { path: '/montar-kit', label: 'montador de kit' },
  { path: '/datas-comemorativas', label: 'agenda de datas' },
  { path: '/contato', label: 'contato' },
  { path: '/entrar', label: 'acesso do cliente' },
  // Z-051: a casca do feed também precisa caber em tela baixa (paisagem).
  { path: '/feed', label: 'feed' },
];

test('rotas principais não rolam na horizontal no perfil atual (N-190)', async ({ page }) => {
  await mockCatalog(page);
  await page.addInitScript(({ key, product }) => {
    localStorage.setItem(key, JSON.stringify({ items: [{ key: `${product.id}::sem-cor`, productId: product.id, slug: product.slug, name: product.name, sku: product.sku, imageUrl: product.primary_image_url, quantity: 100, minQuantity: 50 }] }));
  }, { key: SELECTION_STORAGE_KEY, product: catalogProduct });

  for (const route of routes) {
    await page.goto(route.path);
    await expect(page.locator('.route-fallback')).toHaveCount(0);
    await expect(page.locator('main h1').first()).toBeVisible();
    await expectNoHorizontalOverflow(page, route.label);
  }
});

test('estados de decisão em 360px não rolam na horizontal (N-190)', async ({ page }) => {
  await mockCatalog(page);
  await page.addInitScript(({ key, product }) => {
    localStorage.setItem(key, JSON.stringify({ items: [{ key: `${product.id}::sem-cor`, productId: product.id, slug: product.slug, name: product.name, sku: product.sku, imageUrl: product.primary_image_url, quantity: 100, minQuantity: 50 }] }));
  }, { key: SELECTION_STORAGE_KEY, product: catalogProduct });
  // Tela estreita real: o perfil padrão do projeto é mais largo que 360px.
  await page.setViewportSize({ width: 360, height: 720 });

  await page.goto('/catalogo');
  await expect(page.locator('main h1').first()).toBeVisible();
  await expectNoHorizontalOverflow(page, 'catálogo a 360px');

  // Bandeja de comparação: a tabela rola dentro dela, não na página.
  const compareButtons = page.locator('.product-card__compare');
  if (await compareButtons.count() >= 2) {
    await compareButtons.nth(0).click();
    await compareButtons.nth(1).click();
    await expect(page.locator('.compare-tray')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'catálogo com bandeja de comparação a 360px');
  }

  // Painel de filtros aberto sobre a listagem.
  const filterTrigger = page.locator('.mobile-filter-trigger');
  if (await filterTrigger.isVisible()) {
    await filterTrigger.click();
    await expect(page.locator('.filter-drawer')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'painel de filtros a 360px');
    await page.keyboard.press('Escape');
  }

  await page.goto('/orcamento');
  await expect(page.locator('main h1').first()).toBeVisible();
  await expectNoHorizontalOverflow(page, 'briefing com item a 360px');

  // Painel de seleção aberto sobre o briefing.
  const openSelection = page.locator('.utility-bar, .site-header').getByRole('button', { name: /Abrir seleção/ }).first();
  if (await openSelection.isVisible()) {
    await openSelection.click();
    await expect(page.locator('.quote-drawer')).toBeVisible();
    await expectNoHorizontalOverflow(page, 'painel de seleção a 360px');
  }
});

test('a navegação principal alcança o último link no perfil atual (N-190)', async ({ page }) => {
  await mockCatalog(page);
  await page.goto('/');
  const menuButton = page.getByRole('button', { name: 'Abrir menu' });
  // Abaixo do ponto de quebra o menu vira gaveta; acima, os links ficam no cabeçalho.
  const nav = await menuButton.isVisible()
    ? (await menuButton.click(), page.getByRole('navigation', { name: 'Navegação móvel' }))
    : page.getByRole('banner').getByRole('navigation').first();
  await expect(nav).toBeVisible();
  const lastLink = nav.getByRole('link').last();
  await lastLink.scrollIntoViewIfNeeded();
  await expect(lastLink).toBeInViewport();
  const href = String(await lastLink.getAttribute('href'));
  await lastLink.click();
  await expect(page).toHaveURL(new RegExp(`${href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
});

test('feed em tela baixa: foto à esquerda e texto à direita (B03)', async ({ page }) => {
  const size = page.viewportSize();
  // Mesma condição da media query em feed.css: deitado e baixo.
  test.skip(!size || size.width <= size.height || size.height > 620, 'medição só faz sentido em tela deitada e baixa');

  await mockCatalog(page);
  await page.goto('/feed');

  const item = page.locator('.feed-product').first();
  await expect(item).toBeVisible();
  const [media, body] = await Promise.all([
    item.locator('.feed-product__media').boundingBox(),
    item.locator('.feed-product__body').boundingBox(),
  ]);
  expect(media, 'o item do feed não tem foto').not.toBeNull();
  expect(body, 'o item do feed não tem texto').not.toBeNull();
  // Foto termina antes de o texto começar: lado a lado, não empilhados.
  expect(media!.x + media!.width).toBeLessThanOrEqual(body!.x + 1);
});
