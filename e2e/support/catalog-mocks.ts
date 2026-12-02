import type { Page } from '@playwright/test';

// R12: as duas rotas de catálogo do Supabase estavam copiadas dentro de cada
// spec. Ficam aqui uma vez só; os dados continuam em cada spec, porque cada
// caso afirma sobre o seu próprio produto.

type CatalogRow = Record<string, unknown>;

export const CATEGORIES_ROUTE = '**/rest/v1/categories?**';
export const PRODUCTS_ROUTE = /\/rest\/v1\/v_(?:site_)?products_public\?/;

function contentRange(rows: CatalogRow[]) {
  return { 'content-range': `0-${Math.max(rows.length - 1, 0)}/${rows.length}` };
}

async function hold(delayMs: number) {
  if (delayMs) await new Promise((resolve) => setTimeout(resolve, delayMs));
}

export async function mockCategories(page: Page, categories: CatalogRow[], delayMs = 0) {
  await page.route(CATEGORIES_ROUTE, async (route) => {
    await hold(delayMs);
    await route.fulfill({
      contentType: 'application/json',
      // Lista vazia responde sem content-range, como os specs já faziam.
      ...(categories.length ? { headers: contentRange(categories) } : {}),
      body: JSON.stringify(categories),
    });
  });
}

export async function mockProducts(page: Page, products: CatalogRow[], delayMs = 0) {
  await page.route(PRODUCTS_ROUTE, async (route) => {
    await hold(delayMs);
    await route.fulfill({ contentType: 'application/json', headers: contentRange(products), body: JSON.stringify(products) });
  });
}

export async function mockCatalog(
  page: Page,
  { categories = [], products = [], delayMs = 0 }: { categories?: CatalogRow[]; products?: CatalogRow[]; delayMs?: number } = {},
) {
  await mockCategories(page, categories, delayMs);
  await mockProducts(page, products, delayMs);
}
