import { expect, test, type Page } from '@playwright/test';

// Bloco 5 do plano de 190 etapas (documento e imagens): E-111, E-112, E-121, E-122 e E-123.
const product = {
  id: 'a74ae6e5-b462-4c9e-8108-663f7fd11e70',
  name: 'Mochila Executiva Sustentável',
  sku: 'MO-42',
  slug: 'mochila-executiva-sustentavel',
  primary_image_url: '/images/product-placeholder.svg',
  images: ['/images/product-placeholder.svg?foto=2'],
  min_quantity: 50,
  color_swatches: [],
  materials: [],
};

async function mockCatalog(page: Page) {
  await page.route('**/rest/v1/categories?**', (route) => route.fulfill({ contentType: 'application/json', body: '[]' }));
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => route.fulfill({
    contentType: 'application/json', headers: { 'content-range': '0-0/1' }, body: JSON.stringify([product]),
  }));
}

test.beforeEach(async ({ page }) => { await mockCatalog(page); });

test('home pré-carrega imagem principal e fontes dos títulos no próprio documento (E-111/E-112)', async ({ page }) => {
  const fontResponses: Array<{ url: string; status: number }> = [];
  page.on('response', (response) => { if (response.url().includes('/fonts/')) fontResponses.push({ url: new URL(response.url()).pathname, status: response.status() }); });
  await page.goto('/');
  await expect(page.locator('head link[rel="preload"][as="image"][fetchpriority="high"]')).toHaveCount(1);
  await expect(page.locator('head script[src="/hero-preload.js"]')).toHaveCount(0);
  await expect(page.locator('head link[rel="preload"][as="font"]')).toHaveCount(2);
  await expect.poll(() => page.evaluate(() => document.fonts.check('500 1em "Space Grotesk"'))).toBe(true);
  // Os arquivos saem de public/fonts com nome estável. Não conto downloads: com page.route ativo o
  // Playwright desliga o cache HTTP, e o WebKit então baixa de novo a fonte já pré-carregada
  // (no CI o WebKit registrou 2 respostas; o Chromium, 1). Isso é do ambiente de teste, não do site.
  const regular = fontResponses.filter((item) => item.url.includes('space-grotesk-latin-500'));
  expect(regular.length).toBeGreaterThan(0);
  expect(new Set(regular.map((item) => `${item.url} ${item.status}`))).toEqual(new Set(['/fonts/space-grotesk-latin-500-normal.woff2 200']));
});

test('logotipo pede a versão de 400 px no cabeçalho, com as mesmas dimensões declaradas (E-123)', async ({ page }) => {
  await page.goto('/');
  const header = page.locator('.brand img');
  await expect(header).toHaveAttribute('src', '/brand/promo-brindes-logo-v2-800.webp');
  await expect(header).toHaveAttribute('srcset', '/brand/promo-brindes-logo-v2-400.webp 400w, /brand/promo-brindes-logo-v2-800.webp 800w');
  await expect(header).toHaveAttribute('width', '800');
  await expect(header).toHaveAttribute('height', '420');
  await expect.poll(() => header.evaluate((image: HTMLImageElement) => image.complete && new URL(image.currentSrc).pathname)).toBe('/brand/promo-brindes-logo-v2-400.webp');
  await expect(page.locator('.footer-brand img')).toHaveAttribute('sizes', '180px');
});

test('foto ampliada declara largura e altura sem mudar a caixa do diálogo (E-122)', async ({ page }) => {
  await page.goto(`/produto/${product.slug}`);
  await page.getByRole('button', { name: `Ampliar foto de ${product.name}` }).click();
  const zoomed = page.locator('.product-image-dialog img');
  await expect(zoomed).toHaveAttribute('width', '760');
  await expect(zoomed).toHaveAttribute('height', '760');
  const box = await zoomed.evaluate((image) => {
    const style = getComputedStyle(image);
    return { objectFit: style.objectFit, width: image.getBoundingClientRect().width, parent: image.parentElement!.getBoundingClientRect().width };
  });
  expect(box.objectFit).toBe('contain');
  // Largura continua vindo do CSS (100% do conteúdo), não do atributo.
  expect(Math.abs(box.width - (box.parent - 32))).toBeLessThan(2);
});

test('listas longas decodificam imagens fora da thread principal (E-121)', async ({ page }) => {
  await page.addInitScript((selected) => {
    localStorage.setItem('promo-brindes:quote-selection:v1', JSON.stringify({ items: [{
      key: `${selected.id}::sem-cor`, productId: selected.id, slug: selected.slug, name: selected.name,
      sku: selected.sku, imageUrl: selected.primary_image_url, quantity: 100, minQuantity: 50,
    }] }));
  }, product);
  await page.goto('/montar-kit');
  await expect(page.locator('.kit-product-grid img').first()).toHaveAttribute('decoding', 'async');
  await expect(page.locator('.kit-product-grid img').first()).toHaveAttribute('loading', 'lazy');
  await page.goto('/orcamento');
  await expect(page.locator('.quote-item__image img').first()).toHaveAttribute('decoding', 'async');
});
