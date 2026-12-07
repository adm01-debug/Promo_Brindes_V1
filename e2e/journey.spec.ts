import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from './support/axe';
import { captureAnalytics, expectFunnelSequence } from './helpers/analytics';
import { mockCategories, mockCatalog as mockCatalogRoutes } from './support/catalog-mocks';

// PF-102: a suíte já cobria rota por rota, mas nenhum caso percorria a jornada
// inteira do visitante nem exercitava os dois modificadores que mais quebram
// essa jornada no mundo real — rede lenta e armazenamento do navegador
// bloqueado. As rotas do Supabase e do envio são interceptadas para que o caso
// meça o site, não a disponibilidade do catálogo.

const rootCategoryId = '11111111-1111-4111-8111-111111111111';
const childCategoryId = '22222222-2222-4222-8222-222222222222';

const product = {
  id: 'a74ae6e5-b462-4c9e-8108-663f7fd11e70',
  name: 'Mochila Executiva Sustentável',
  sku: 'MO-42',
  slug: 'mochila-executiva-sustentavel',
  primary_image_url: '/images/product-placeholder.svg',
  primary_image_fallback_url: null,
  set_image_url: null,
  og_image_url: null,
  images: [],
  category_id: childCategoryId,
  main_category_id: rootCategoryId,
  short_description: 'Mochila versátil para ações corporativas.',
  description: 'Um produto útil, elegante e pronto para receber a sua marca.',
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

const categories = [
  { id: rootCategoryId, name: 'Tecnologia', parent_id: null },
  { id: childCategoryId, name: 'Áudio', parent_id: rootCategoryId },
];

async function mockCatalog(page: Page, delayMs = 0) {
  await mockCatalogRoutes(page, { categories, products: [product], delayMs });
}

async function mockQuoteSubmission(page: Page) {
  const state = { submissions: 0, payload: undefined as Record<string, unknown> | undefined };
  await page.route('**/api/quote-requests', (route) => {
    state.submissions += 1;
    state.payload = route.request().postDataJSON();
    return route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: '{"requestId":"quote-jornada","duplicate":false,"confirmations":{"email":"pending","whatsapp":"not_requested"}}',
    });
  });
  return state;
}

async function fillRequiredQuoteContact(page: Page) {
  await page.locator('#name').fill('Pessoa de teste');
  await page.locator('#company').fill('Empresa de teste');
  await page.locator('#email').fill('pessoa@example.invalid');
  await page.locator('#phone').fill('11999999999');
  await page.getByRole('checkbox', { name: /Li o aviso de privacidade/ }).check();
}

/** Descoberta → catálogo → produto → seleção → briefing, sem atalho por URL. */
async function walkDiscoveryToSelection(page: Page) {
  await page.goto('/');
  // N-058 unificou o vocabulário: o rodapé usa o rótulo da fonte única.
  await page.getByRole('link', { name: 'Catálogos', exact: true }).first().click();
  await expect(page).toHaveURL(/\/catalogos$/);
  await page.getByRole('link', { name: 'Radar de produtos' }).first().click();
  await expect(page).toHaveURL(/\/catalogo$/);
  await expect(page.getByText('1 produto encontrado')).toBeVisible();
  await page.getByRole('link', { name: new RegExp(product.name, 'i') }).first().click();
  await expect(page).toHaveURL(new RegExp(`/produto/${product.slug}$`));
  await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
  await page.getByRole('button', { name: /Adicionar à minha seleção/i }).click();
  await expect(page.getByRole('dialog', { name: 'Minha seleção' })).toBeVisible();
  await page.getByRole('link', { name: /^Transformar em briefing$/i }).click();
  await expect(page).toHaveURL(/\/orcamento$/);
  await expect(page.getByRole('heading', { name: 'Transforme sua seleção em briefing.' })).toBeVisible();
  await expect(page.getByText(product.name).first()).toBeVisible();
}

test('jornada completa: home, catálogos, catálogo, produto, briefing enviado', async ({ page }) => {
  await captureAnalytics(page);
  await mockCatalog(page);
  const submission = await mockQuoteSubmission(page);

  await walkDiscoveryToSelection(page);
  await fillRequiredQuoteContact(page);
  await page.getByRole('button', { name: 'Enviar briefing' }).click();

  await expect(page.getByRole('heading', { name: /recebemos sua seleção com 1 produto\./ })).toBeVisible();
  expect(submission.submissions).toBe(1);
  // O produto chega ao briefing pelo clique real, não por estado semeado: se a
  // seleção se perdesse em qualquer das cinco rotas, o envio iria vazio.
  expect(submission.payload).toMatchObject({ items: [{ productId: product.id }] });
  // Enviado, o rascunho e a seleção saem do navegador — nada de reenvio duplo.
  await expect.poll(() => page.evaluate(() => localStorage.getItem('promo-brindes:quote-selection:v1'))).toBeNull();

  // N-197: a jornada exige o funil em ordem; uma refatoração que apague um
  // destes eventos derruba este caso em vez de matar o funil em silêncio.
  const events = await expectFunnelSequence(page, ['catalog_result_viewed', 'product_viewed', 'product_saved', 'briefing_started', 'quote_submitted']);
  expect(events.find((event) => event.name === 'product_viewed')?.properties).toMatchObject({ product_id: product.id });
  expect(events.find((event) => event.name === 'quote_submitted')?.properties).toEqual({ item_count: 1, has_deadline: false });
  // Nada do que a pessoa digitou no briefing sai na telemetria.
  expect(JSON.stringify(events)).not.toMatch(/Pessoa de teste|Empresa de teste|pessoa@example\.invalid|11999999999/);
});

// N-015: sair do briefing para ajustar a seleção e voltar não pode apagar o que
// a pessoa escreveu. A memória da lista (N-006) e o rascunho da aba já existem;
// este caso prova que o ciclo ida e volta os preserva sem enviar nada.
test('retorno do briefing para a seleção não perde o que foi escrito (N-015)', async ({ page }) => {
  await mockCatalog(page);
  const submission = await mockQuoteSubmission(page);

  await walkDiscoveryToSelection(page);
  await fillRequiredQuoteContact(page);
  const idea = 'Ação de onboarding para 300 pessoas com materiais reciclados.';
  await page.locator('#notes').fill(idea);
  // A origem chega em `state.quoteOrigin`: o retorno leva de volta à ficha do
  // item escolhido, e o clique na página seguinte precisa navegar de verdade —
  // antes, a entrada de histórico do painel de seleção engolia o clique.
  const back = page.getByRole('link', { name: /Voltar ao produto/i }).first();
  await expect(back).toBeVisible();
  // O briefing pede confirmação para sair com dados não enviados (N-047): o
  // aceite libera a ida ao produto e o rascunho continua guardado.
  page.once('dialog', (dialog) => dialog.accept());
  await back.click();
  await expect(page).toHaveURL(/\/produto\/mochila-executiva-sustentavel$/);
  // Voltar ao mesmo item e seguir para o briefing outra vez: o caminho real de
  // quem saiu para trocar a cor ou a quantidade e voltou.
  await page.getByRole('button', { name: /Adicionar à minha seleção/i }).click();
  await expect(page.getByRole('dialog', { name: 'Minha seleção' })).toBeVisible();
  await page.getByRole('link', { name: /^Transformar em briefing$/i }).click();
  await expect(page).toHaveURL(/\/orcamento$/);

  await expect(page.locator('#name')).toHaveValue('Pessoa de teste');
  await expect(page.locator('#company')).toHaveValue('Empresa de teste');
  await expect(page.locator('#email')).toHaveValue('pessoa@example.invalid');
  await expect(page.locator('#notes')).toHaveValue(idea);
  await expect(page.getByText(product.name).first()).toBeVisible();
  await expect(page.getByRole('checkbox', { name: /Li o aviso de privacidade/ })).toBeChecked();
  expect(submission.submissions).toBe(0);
});

test('falha do catálogo e nova tentativa entram no funil com a rota redigida', async ({ page }) => {
  await captureAnalytics(page);
  // O catálogo tenta mais de uma consulta antes de desistir: a falha vale até a
  // tela de erro aparecer, e a nova tentativa já encontra o serviço de volta.
  let failing = true;
  await mockCategories(page, categories);
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => {
    if (failing) return route.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"temporary_failure"}' });
    return route.fulfill({ contentType: 'application/json', headers: { 'content-range': '0-0/1' }, body: JSON.stringify([product]) });
  });

  await page.goto('/catalogo?q=mochila');
  const retry = page.getByRole('button', { name: 'Tentar novamente' });
  await expect(retry).toBeVisible();
  failing = false;
  await retry.click();
  await expect(page.getByText('1 produto encontrado')).toBeVisible();

  const events = await expectFunnelSequence(page, ['load_failed', 'load_retried', 'catalog_result_viewed']);
  expect(events.filter((event) => event.name.startsWith('load_')).map((event) => event.properties)).toEqual([
    { surface: 'catalog', route: '/catalogo' },
    { surface: 'catalog', route: '/catalogo' },
  ]);
});

test('jornada sobrevive a rede lenta: o visitante vê o progresso e a seleção chega ao briefing', async ({ page }) => {
  await mockCatalog(page, 1_200);
  const submission = await mockQuoteSubmission(page);

  await page.goto('/catalogo');
  // Sem estado de progresso o visitante lê "0 produtos encontrados" e desiste.
  await expect(page.getByText('Buscando produtos…')).toBeVisible();
  await expect(page.getByText('1 produto encontrado')).toBeVisible();

  await page.getByRole('link', { name: new RegExp(product.name, 'i') }).first().click();
  await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
  await page.getByRole('button', { name: /Adicionar à minha seleção/i }).click();
  await page.getByRole('link', { name: /^Transformar em briefing$/i }).click();
  await expect(page.getByText(product.name).first()).toBeVisible();

  await fillRequiredQuoteContact(page);
  await page.getByRole('button', { name: 'Enviar briefing' }).click();
  await expect(page.getByRole('heading', { name: /recebemos sua seleção com 1 produto\./ })).toBeVisible();
  expect(submission.submissions).toBe(1);
});

test('jornada sobrevive a armazenamento bloqueado: envia o briefing e não guarda nada', async ({ page }) => {
  // Navegação privada e bloqueio de dados do site fazem o próprio acesso a
  // window.localStorage lançar, não apenas a escrita.
  await page.addInitScript(() => {
    const blocked = () => { throw new DOMException('Acesso ao armazenamento bloqueado', 'SecurityError'); };
    Object.defineProperty(window, 'localStorage', { configurable: true, get: blocked });
  });
  await mockCatalog(page);
  const submission = await mockQuoteSubmission(page);

  await walkDiscoveryToSelection(page);
  await fillRequiredQuoteContact(page);
  await page.getByRole('button', { name: 'Enviar briefing' }).click();
  await expect(page.getByRole('heading', { name: /recebemos sua seleção com 1 produto\./ })).toBeVisible();
  expect(submission.submissions).toBe(1);

  // Degradação esperada: sem armazenamento a seleção vive só na aba. Recarregar
  // cai no estado vazio da rota, com a saída para o catálogo, em vez de quebrar.
  await page.goto('/orcamento');
  await expect(page.getByRole('heading', { name: 'Sua seleção ainda está em branco.' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Explorar catálogo/i })).toBeVisible();
  await expect(page.getByText(product.name)).toHaveCount(0);
});

test('confirmação oferece feedback de clareza opcional sem reenviar o briefing', async ({ page }) => {
  await mockCatalog(page);
  const submission = await mockQuoteSubmission(page);

  await walkDiscoveryToSelection(page);
  await fillRequiredQuoteContact(page);
  await page.getByRole('button', { name: 'Enviar briefing' }).click();
  await expect(page.getByRole('heading', { name: /recebemos sua seleção com 1 produto\./ })).toBeVisible();

  // PF-54: a pergunta entra depois da confirmação, e responder ou recusar não
  // altera o atendimento nem cria um envio novo.
  await expect(page.getByRole('heading', { name: 'O envio ficou claro?' })).toBeVisible();
  await page.getByRole('button', { name: 'Ficou mais ou menos' }).click();
  await expect(page.getByText(/Obrigado\./)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'O envio ficou claro?' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Enviar briefing' })).toHaveCount(0);
  expect(submission.submissions).toBe(1);

  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(result.violations, 'Violações na confirmação com feedback').toEqual([]);
});


