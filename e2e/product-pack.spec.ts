import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { mockCatalog } from './support/catalog-mocks';

const image = '/images/product-placeholder.svg';
const product = {
  id: 'b1c2d3e4-0000-4000-8000-00000000z020',
  slug: 'caneca-termica-de-teste',
  sku: 'Z020-0001',
  name: 'Caneca térmica 500 ml',
  primary_image_url: image,
  images: [image],
  description: 'Caneca térmica em aço inox com parede dupla.',
  short_description: 'Mantém a bebida quente por mais tempo.',
  materials: ['Aço inox'],
  width_cm: 8, height_cm: 18, length_cm: 8, weight_g: 320,
  has_commercial_packaging: true, allows_personalization: true, min_quantity: 50,
  lead_time_days: 12,
  is_kit: false, is_new: false, stock_quantity: 0,
  color_swatches: [{ variant_id: 'variant-preto', color_name: 'Preto', color_hex: '#111111', image_url: `${image}?cor=preto`, stock_quantity: 0 }],
};

async function openProduct(page: Page) {
  await mockCatalog(page, { products: [product] });
  await page.goto(`/produto/${product.slug}`);
  await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
}

test('pack do produto baixa um PDF de uma página com o código e sem preço', async ({ page }) => {
  await openProduct(page);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Baixar o pack' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('promo-brindes-caneca-termica-de-teste-preto.pdf');

  const path = await download.path();
  expect(path).toBeTruthy();
  const bytes = await readFile(path as string);
  const text = bytes.toString('latin1');
  expect(text.startsWith('%PDF-1.4')).toBe(true);
  expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
  expect(text).toContain('/Type /Page /Parent');
  expect(text).toContain('C\\363d. Z020-0001');
  // D16: o PDF circula sem data, então preço nunca entra.
  expect(text).not.toMatch(/R\$ ?\d/);
  await expect(page.getByRole('button', { name: 'Baixar o pack' })).toBeEnabled();
});

test('pack sai com o aviso da foto quando a imagem não pode ser embutida', async ({ page }) => {
  // O placeholder do catálogo é SVG; o motor só embute JPEG/PNG, então o pack
  // precisa sair com o aviso no lugar da foto — nunca travado nem vazio.
  await openProduct(page);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Baixar o pack' }).click();
  const download = await downloadPromise;
  const text = (await readFile((await download.path()) as string)).toString('latin1');
  expect(text).toContain('A foto desta cor');
  expect(text).not.toContain('/Subtype /Image');
});

test('foto PNG do produto entra embutida no PDF', async ({ page }) => {
  // 8x8 PNG sólido: o motor converte para RGB cru e embute como XObject.
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR42mM4IReFFTEMLQkAXhlQAZuLtQ4AAAAASUVORK5CYII=',
    'base64',
  );
  await page.route('**/caneca.png', (route) => route.fulfill({ status: 200, contentType: 'image/png', body: png }));
  await mockCatalog(page, {
    products: [{ ...product, primary_image_url: '/caneca.png', images: ['/caneca.png'], color_swatches: [] }],
  });
  await page.goto(`/produto/${product.slug}`);
  await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Baixar o pack' }).click();
  const download = await downloadPromise;
  const text = (await readFile((await download.path()) as string)).toString('latin1');
  expect(text).toContain('/Subtype /Image');
  expect(text).toContain('/Width 8');
  expect(text).toContain('/Height 8');
});

test('pack tambem sai da selecao, sem abrir a pagina do produto', async ({ page }) => {
  // Z-020: o item salvo guarda so id/slug/cor; o produto publicado e lido no
  // clique. Este caso cobre o caminho que o pack faz dentro do drawer.
  const salvo = { ...product, id: 'b1c2d3e4-0000-4000-8000-000000000020', slug: 'caneca-termica-selecao' };
  await mockCatalog(page, { products: [salvo] });
  await page.goto('/catalogo');
  await page.getByRole('button', { name: `Adicionar ${salvo.name} à seleção` }).click();
  const drawer = page.getByRole('dialog', { name: 'Minha seleção' });
  await expect(drawer.locator('.drawer-item')).toHaveCount(1);
  const downloadPromise = page.waitForEvent('download');
  await drawer.getByRole('button', { name: `Baixar o pack em PDF de ${salvo.name}` }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^promo-brindes-caneca-termica-selecao.*\.pdf$/);
  const text = (await readFile((await download.path()) as string)).toString('latin1');
  expect(text.startsWith('%PDF-1.4')).toBe(true);
  expect(text).toContain('C\\363d. Z020-0001');
  expect(text).not.toMatch(/R\$ ?\d/);
  await expect(drawer.getByRole('button', { name: `Baixar o pack em PDF de ${salvo.name}` })).toBeEnabled();
});
