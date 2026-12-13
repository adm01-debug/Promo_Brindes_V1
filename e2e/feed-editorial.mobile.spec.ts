import { expect, test, type Page } from '@playwright/test';
import { catalogProduct, mockCatalog, type CatalogProduct } from './helpers/customerAccount';

// Z-059: com catálogo suficiente o feed quebra a sequência de produtos com ideia e
// kit. Os itens editoriais precisam chegar montados (peças, itens do modelo) e com
// as duas saídas cada um, não como um cartão vazio no meio da lista.
const manyProducts: CatalogProduct[] = [
  catalogProduct,
  { ...catalogProduct, id: 'b74ae6e5-b462-4c9e-8108-663f7fd11e70', name: 'Garrafa Térmica 500 ml', sku: 'GA-07', slug: 'garrafa-termica-500' },
  ...Array.from({ length: 18 }, (_, index) => ({
    ...catalogProduct,
    id: `d74ae6e5-b462-4c9e-8108-663f7fd1${String(index).padStart(4, '0')}`,
    name: `Brinde corporativo ${index + 1}`,
    sku: `BR-${String(index + 1).padStart(2, '0')}`,
    slug: `brinde-corporativo-${index + 1}`,
  })),
];

// O feed monta os itens em janela, então chegar no item editorial é avançar o carrossel.
async function avancarAte(page: Page, rotulo: string) {
  const viewport = page.getByRole('group', { name: 'Feed de brindes' });
  for (let passo = 0; passo < 20; passo += 1) {
    if (await page.getByRole('link', { name: rotulo }).count()) return;
    await viewport.focus();
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(120);
  }
}

test.describe('itens editoriais do feed', () => {
  test('a ideia chega com pecas e as duas saidas', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed é a experiência de celular');
    await mockCatalog(page, manyProducts);
    await page.goto('/feed');
    await avancarAte(page, 'Ver a ideia');

    await expect(page.getByRole('link', { name: 'Ver a ideia' })).toHaveAttribute('href', /^\/ideias\/[a-z0-9-]+$/);
    await expect(page.getByRole('link', { name: 'Ver o catálogo desta ideia' })).toHaveAttribute('href', /origem=ideia/);
    await expect(page.getByRole('list', { name: 'Produtos desta ideia' }).locator('li')).toHaveCount(3);
  });

  test('o kit chega com os itens do modelo e monta o modelo escolhido', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed é a experiência de celular');
    await mockCatalog(page, manyProducts);
    await page.goto('/feed');
    await avancarAte(page, 'Montar este kit');

    await expect(page.getByRole('list', { name: 'Itens deste kit' }).locator('li')).toHaveCount(3);
    await expect(page.getByRole('link', { name: 'Escolher peças no catálogo' })).toHaveAttribute('href', '/catalogo');

    const kitLink = page.getByRole('link', { name: 'Montar este kit' });
    const href = (await kitLink.getAttribute('href'))!;
    await kitLink.click();
    await expect(page).toHaveURL(new RegExp(href.replace('?', '\\?') + '$'));
  });
});