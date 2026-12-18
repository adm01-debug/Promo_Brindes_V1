import { expect, test, type Page } from '@playwright/test';
import { mockCategories, PRODUCTS_ROUTE } from './support/catalog-mocks';

// Z-109: os caminhos que dão errado importam tanto quanto o caminho feliz. Um
// teste para a falha de rede no envio — o rascunho não pode desaparecer e a
// mensagem precisa dizer o que aconteceu — e outro para a barra de progresso,
// que só reconhece um kit quando a seleção cobre três frentes de verdade.

// O rascunho de briefing vive na aba antes do Z-107 e no navegador depois;
// a asserção vale para os dois porque o ponto aqui é que ele sobrevive à falha.
const readDraftEmail = (page: Page) =>
  page.evaluate(() => {
    for (const storage of [localStorage, sessionStorage]) {
      const raw = storage.getItem('promo-brindes:quote-draft:v1');
      if (raw) return JSON.parse(raw)?.contact?.email as string | undefined;
    }
    return undefined;
  });

const roots = [
  { id: '11111111-1111-4111-8111-111111111111', name: 'Tecnologia', parent_id: null },
  { id: '33333333-3333-4333-8333-333333333333', name: 'Casa e cozinha', parent_id: null },
  { id: '44444444-4444-4444-8444-444444444444', name: 'Escritório', parent_id: null },
];

const seeds = [
  { name: 'Mochila Executiva Sustentável', slug: 'mochila-executiva-sustentavel', sku: 'MO-42', tail: '70' },
  { name: 'Caneca Térmica de Viagem', slug: 'caneca-termica-de-viagem', sku: 'MO-43', tail: '71' },
  { name: 'Organizador de Mesa', slug: 'organizador-de-mesa', sku: 'MO-44', tail: '72' },
];

function productFor(seed: (typeof seeds)[number], rootCategoryId: string) {
  return {
    id: `a74ae6e5-b462-4c9e-8108-663f7fd11e${seed.tail}`,
    name: seed.name,
    sku: seed.sku,
    slug: seed.slug,
    primary_image_url: '/images/product-placeholder.svg',
    primary_image_fallback_url: null,
    set_image_url: null,
    og_image_url: null,
    images: [],
    category_id: rootCategoryId,
    main_category_id: rootCategoryId,
    short_description: 'Peça pronta para receber a sua marca.',
    description: 'Uma peça útil e pronta para personalização.',
    ai_title: null,
    ai_summary: null,
    ai_description: null,
    brand: null,
    stock_quantity: 0,
    min_quantity: 50,
    is_new: true,
    is_featured: true,
    is_bestseller: true,
    is_kit: false,
    allows_personalization: true,
    has_commercial_packaging: false,
    color_swatches: [],
    materials: ['Poliéster reciclado'],
    dimensions: {},
    width_cm: 30,
    height_cm: 42,
    length_cm: 12,
    capacity_ml: null,
    weight_g: 450,
    created_at: '2026-09-01T00:00:00Z',
  };
}

const products = roots.map((root, index) => productFor(seeds[index]!, root.id));
const [mainProduct, ...otherProducts] = products;

/**
 * A ficha do produto consulta `slug=eq.<slug>`; devolver a lista inteira faria a
 * página abrir sempre o primeiro produto. O filtro aqui respeita a consulta.
 */
async function mockCatalog(page: Page) {
  await mockCategories(page, roots);
  await page.route(PRODUCTS_ROUTE, async (route) => {
    const slug = new URL(route.request().url()).searchParams.get('slug')?.replace(/^eq\./, '');
    const rows = slug ? products.filter((product) => product.slug === slug) : products;
    await route.fulfill({
      contentType: 'application/json',
      headers: { 'content-range': `0-${Math.max(rows.length - 1, 0)}/${rows.length}` },
      body: JSON.stringify(rows),
    });
  });
}

async function seedSelection(page: Page, items: unknown[]) {
  await page.addInitScript(({ list }) => {
    localStorage.setItem('promo-brindes:quote-selection:v1', JSON.stringify({ items: list }));
  }, { list: items });
}

async function fillRequiredQuoteContact(page: Page) {
  await page.locator('#name').fill('Pessoa de teste');
  await page.locator('#company').fill('Empresa de teste');
  await page.locator('#email').fill('pessoa@example.invalid');
  await page.locator('#phone').fill('11999999999');
  await page.getByRole('checkbox', { name: /Li o aviso de privacidade/ }).check();
}

test('falha de rede no envio preserva o rascunho e explica o que fazer', async ({ page }) => {
  await mockCatalog(page);
  await seedSelection(page, [{
    key: `${mainProduct!.id}::sem-cor`, productId: mainProduct!.id, slug: mainProduct!.slug, name: mainProduct!.name,
    sku: mainProduct!.sku, imageUrl: mainProduct!.primary_image_url, quantity: 100, minQuantity: 50, categoryId: roots[0]!.id,
  }]);
  // Sem rede o serviço de envio não responde: é o caso real de quem perde o
  // sinal no meio do briefing.
  await page.route('**/api/quote-requests', (route) => route.abort('internetdisconnected'));

  await page.goto('/orcamento');
  await expect(page.getByRole('heading', { name: 'Transforme sua seleção em briefing.' })).toBeVisible();
  await fillRequiredQuoteContact(page);
  await expect
    .poll(() => readDraftEmail(page))
    .toBe('pessoa@example.invalid');

  await page.getByRole('button', { name: 'Enviar briefing' }).click();

  const falha = page.getByRole('alert').filter({ hasText: 'Não conseguimos conectar' });
  await expect(falha).toBeVisible();
  await expect(falha).toContainText('sua seleção continua salva');
  // O trabalho de vários minutos continua no navegador: contato e seleção
  // sobrevivem à tentativa que não chegou ao servidor.
  expect(await readDraftEmail(page)).toBe('pessoa@example.invalid');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('promo-brindes:quote-selection:v1') || '{"items":[]}').items.length)).toBe(1);
  await expect(page.getByRole('heading', { name: 'Transforme sua seleção em briefing.' })).toBeVisible();
});

test('três frentes de uso viram kit na barra de progresso, com os nomes reais, mesmo após reler do armazenamento', async ({ page }) => {
  await mockCatalog(page);

  for (const product of [mainProduct!, ...otherProducts]) {
    await page.goto(`/produto/${product.slug}`);
    await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
    await page.getByRole('button', { name: /Adicionar à minha seleção/i }).click();
  }

  // Z-109: recarregar a página relê a seleção do localStorage por
  // `normalizeQuoteItems` — é exatamente o caminho em que a categoria de
  // cada item pode se perder e a barra de progresso voltar para "seleção".
  await page.reload();

  await page.goto('/orcamento');
  await expect(page.getByRole('heading', { name: 'Transforme sua seleção em briefing.' })).toBeVisible();

  const barra = page.getByRole('navigation', { name: 'Progresso da seleção' });
  await expect(barra).toBeVisible();
  await expect(barra.getByText('kit', { exact: true })).toHaveAttribute('aria-current', 'step');
  // A frase é calculada das categorias reais da seleção — nunca um elogio
  // genérico nem um número inventado.
  await expect(barra).toContainText('Seu kit já cobre 3 frentes: tecnologia, casa e cozinha, escritório.');
});
