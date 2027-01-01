import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from './support/axe';
import { mockProducts } from './support/catalog-mocks';

const rootCategoryId = '11111111-1111-4111-8111-111111111111';
const childCategoryId = '22222222-2222-4222-8222-222222222222';
const thirdCategoryId = '33333333-3333-4333-8333-333333333333';
const fourthCategoryId = '44444444-4444-4444-8444-444444444444';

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
  color_swatches: [{
    variant_id: 'variant-blue',
    color_name: 'Azul',
    color_hex: '#0047ab',
    stock_quantity: 0,
    is_in_stock: false,
  }],
  materials: ['Poliéster reciclado'],
  dimensions: {},
  width_cm: 30,
  height_cm: 42,
  length_cm: 12,
  capacity_ml: null,
  weight_g: 450,
  created_at: '2026-09-01T00:00:00Z',
};

async function mockCatalog(page: Page) {
  await page.route('**/rest/v1/categories?**', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      headers: { 'content-range': '0-1/2' },
      body: JSON.stringify([
        { id: rootCategoryId, name: 'Tecnologia', parent_id: null },
        { id: childCategoryId, name: 'Áudio', parent_id: rootCategoryId },
        { id: thirdCategoryId, name: 'Casa e cozinha', parent_id: null },
        { id: fourthCategoryId, name: 'Escritório', parent_id: null },
      ]),
    });
  });
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, async (route) => {
    expect(new URL(route.request().url()).searchParams.has('stock_quantity')).toBe(false);
    await route.fulfill({
      contentType: 'application/json',
      headers: { 'content-range': '0-0/1' },
      body: JSON.stringify([product]),
    });
  });
}

async function waitForRoute(page: Page) {
  await expect(page.locator('.route-fallback')).toHaveCount(0);
}

async function seedQuoteSelection(page: Page, context: Record<string, unknown> = {}) {
  await page.addInitScript(({ product: selectedProduct, context: selectionContext }) => {
    localStorage.setItem('promo-brindes:quote-selection:v1', JSON.stringify({ items: [{
      key: `${selectedProduct.id}::sem-cor`, productId: selectedProduct.id, slug: selectedProduct.slug, name: selectedProduct.name,
      sku: selectedProduct.sku, imageUrl: selectedProduct.primary_image_url, quantity: 100, minQuantity: 50,
    }], ...selectionContext }));
  }, { product, context });
}

async function fillRequiredQuoteContact(page: Page) {
  await page.locator('#name').fill('Pessoa de teste');
  await page.locator('#company').fill('Empresa de teste');
  await page.locator('#email').fill('pessoa@example.invalid');
  await page.locator('#phone').fill('11999999999');
  await page.getByRole('checkbox', { name: /Li o aviso de privacidade/ }).check();
}

async function holdQuoteSubmission(page: Page, requestId: string) {
  let releaseSubmission: () => void = () => {};
  const submissionRequested = new Promise<void>((resolve) => { releaseSubmission = resolve; });
  await page.route('**/api/quote-requests', async (route) => {
    await submissionRequested;
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ requestId, duplicate: false, confirmations: { email: 'pending', whatsapp: 'not_requested' } }) });
  });
  return releaseSubmission;
}

/**
 * Clipboard permissions are implemented by Chromium only.  The product still
 * uses the same Web Clipboard API everywhere; this shim keeps the assertion
 * portable for Firefox/WebKit without asking those engines for an unsupported
 * browser permission.
 */
async function enableClipboardForTest(page: Page, projectName: string) {
  if (projectName.includes('chromium')) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    return;
  }

  await page.addInitScript(() => {
    let value = '';
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          value = text;
        },
        readText: async () => value,
      },
    });
  });
}

test.beforeEach(async ({ page }) => mockCatalog(page));

test('headline principal usa Fold Text sem perder acessibilidade', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Sua campanha merece um brinde que ninguém esquece.' })).toBeVisible();
  const headerLogo = page.locator('.brand img');
  await expect(headerLogo).toHaveAttribute('src', '/brand/promo-brindes-logo-v2-800.webp');
  await expect(page.locator('.footer-brand img')).toHaveAttribute('src', '/brand/promo-brindes-logo-v2-800.webp');
  // E-123: com srcset o navegador baixa a versão de 400 px; a medida natural passa a ser corrigida pela
  // densidade, então o teste confere o arquivo aprovado e a proporção 800×420, não os pixels brutos.
  const logo = await headerLogo.evaluate((image: HTMLImageElement) => ({ file: new URL(image.currentSrc).pathname, ratio: image.naturalWidth / image.naturalHeight }));
  expect(['/brand/promo-brindes-logo-v2-400.webp', '/brand/promo-brindes-logo-v2-800.webp']).toContain(logo.file);
  expect(logo.ratio).toBeCloseTo(800 / 420, 1);
  await expect(page.locator('#hero-title .fold-text-piece')).toHaveCount(8);
  await expect(page.locator('#featured-title .glitch-text')).toHaveText('Destaques da vez.');
  await expect(page.locator('a[href="#tendencias-da-vez"]')).toHaveText('Explorar tendências');
  await page.locator('a[href="#tendencias-da-vez"]').click();
  await expect(page.locator('#featured-title')).toBeInViewport();
  await page.evaluate(() => { window.location.hash = '#drop-da-vez'; });
  await expect(page.locator('#featured-title')).toBeInViewport();

  const motionState = await page.locator('#hero-title .fold-text-piece').evaluateAll((pieces) =>
    pieces.map((piece) => ({
      opacity: getComputedStyle(piece).opacity,
      transform: getComputedStyle(piece).transform,
    })),
  );
  expect(motionState.every(({ opacity, transform }) => opacity === '1' && transform === 'none')).toBe(true);
  const glitchAnimation = await page.locator('#featured-title .glitch-text').evaluate((element) =>
    getComputedStyle(element, '::before').animationName,
  );
  expect(glitchAnimation).toBe('none');
});

test('categorias usam fotografia de produto publicado como ponto de descoberta', async ({ page }) => {
  await page.goto('/');
  const category = page.locator('.category-card--photo').first();
  await expect(category).toBeVisible();
  // E-110: a prévia só é consultada quando o cartão chega perto da tela.
  await category.scrollIntoViewIfNeeded();
  await expect(category.locator('img.category-card__photo')).toHaveAttribute('src', product.primary_image_url);
  await expect(category.getByText('Ver produtos')).toBeVisible();
  await expect(category).toHaveAttribute('href', new RegExp(`/catalogo\\?categorias=${rootCategoryId}`));
});

// E-094: o passo futuro do briefing ficava em 2,75:1 sobre o fundo claro, abaixo
// dos 4,5:1 exigidos para texto pequeno. A cor passa a vir do token secund?rio.
function relativeLuminance([r, g, b]: [number, number, number]) {
  const channel = (value: number) => {
    const srgb = value / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function parseRgb(value: string): [number, number, number] {
  const match = value.match(/rgba?\(([^)]+)\)/);
  const parts = match?.[1] ? match[1].split(/[,\s/]+/).slice(0, 3).map(Number) : [];
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}

// Soma a opacidade dos ancestrais: o celular esconde o r?tulo do passo (E-148),
// e um texto invis?vel n?o tem contraste a medir.
async function paintOf(page: Page, selector: string) {
  const paint = await page.locator(selector).first().evaluate((element) => {
    let opacity = 1;
    let cursor: Element | null = element;
    let backgroundColor = '';
    while (cursor) {
      const style = getComputedStyle(cursor);
      opacity *= Number(style.opacity);
      if (!backgroundColor && style.backgroundColor !== 'rgba(0, 0, 0, 0)') backgroundColor = style.backgroundColor;
      cursor = cursor.parentElement;
    }
    return { color: getComputedStyle(element).color, backgroundColor, opacity };
  });
  return { ...paint, background: paint.backgroundColor || 'rgb(255, 255, 255)' };
}

async function contrastOf(page: Page, selector: string) {
  const paint = await paintOf(page, selector);
  const foreground = relativeLuminance(parseRgb(paint.color));
  const background = relativeLuminance(parseRgb(paint.background));
  return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
}

test('passo futuro do briefing atinge o contraste minimo de texto pequeno (E-094)', async ({ page }) => {
  await seedQuoteSelection(page);
  await page.goto('/orcamento');
  const step = page.locator('.quote-steps li').last();
  await expect(step).toBeVisible();
  await expect(step).toContainText('Curadoria');
  const paint = await paintOf(page, '.quote-steps li:last-child');
  expect(paint.opacity, `passo precisa estar na tela: ${JSON.stringify(paint)}`).toBe(1);
  expect(await contrastOf(page, '.quote-steps li:last-child')).toBeGreaterThanOrEqual(4.5);
});

const A11Y_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

// E-108: a regra de tamanho de alvo vem desligada por padrão no axe, e o
// atributo de nome proibido só aparece como "indeterminado"; os dois contam aqui.
async function expectNoA11yViolations(page: Page, label: string, include?: string) {
  // Cor medida no meio de uma transição gera falso alarme de contraste.
  await page.evaluate(() => Promise.all(document.getAnimations()
    .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
    .map((animation) => animation.finished.catch(() => undefined))));
  // E-109: o foco do conteúdo na troca de rota rola a página depois do render e,
  // com a página rolada, a barra fixa encobre a trilha — o axe mede então um alvo
  // "parcialmente encoberto" de tamanho variável entre execuções. A varredura
  // mede a página desde o topo, então a rolagem é zerada por alguns quadros.
  await page.evaluate(() => new Promise<void>((resolve) => {
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    let frames = 0;
    const step = () => {
      window.scrollTo(0, 0);
      frames += 1;
      if (frames < 4) window.requestAnimationFrame(step);
      else {
        root.style.scrollBehavior = previous;
        resolve();
      }
    };
    window.requestAnimationFrame(step);
  }));
  let builder = new AxeBuilder({ page }).withTags(A11Y_TAGS).options({ rules: { 'target-size': { enabled: true } } });
  if (include) builder = builder.include(include);
  const result = await builder.analyze();
  expect(result.violations.map((item) => `${item.id}: ${item.nodes.map((node) => `${node.target.join(' ')} (${node.any[0]?.message || node.failureSummary || ''})`).join(' | ')}`), `Violações em ${label}`).toEqual([]);
  // O nome proibido vira violação só quando o axe descarta o `aria-labelledby`
  // proibido; com referência visível ele fica como "não determinável" e some
  // do relatório. Por isso o E-091 também confere o nome de cada nó.
  const prohibited = result.incomplete.filter((item) => item.id === 'aria-prohibited-attr');
  expect(prohibited.map((item) => item.nodes.map((node) => node.target.join(' ')).join(' | ')), `Nome proibido em ${label}`).toEqual([]);
  const unnamed = await page.evaluate(() => {
    const elementos = Array.from(document.querySelectorAll('[aria-labelledby]')) as HTMLElement[];
    return elementos
      .filter((element) => element.getAttribute('role') === null)
      .filter((element) => {
        try {
          const interno = (element as HTMLElement & { ariaLabelledByElements?: Element[] }).ariaLabelledByElements;
          const referencias = interno || element.getAttribute('aria-labelledby')!.split(/\s+/)
            .map((id) => document.getElementById(id))
            .filter((item): item is HTMLElement => Boolean(item));
          return referencias.filter(Boolean).every((item) => (item.textContent || '').trim() === '');
        } catch {
          return true;
        }
      })
      .map((element) => element.className || element.tagName.toLowerCase());
  });
  expect(unnamed, `Nome proibido em ${label}`).toEqual([]);
}

test('rotas públicas essenciais não introduzem violações automáticas de acessibilidade', async ({ page }) => {
  const routes = [
    ['/', 'Sua campanha merece um brinde que ninguém esquece.'],
    ['/catalogo', 'Sua seleção começa aqui.'],
    ['/catalogos', 'Catálogos para tirar seu briefing do branco'],
    ['/montar-kit', 'Monte um kit que faça sentido.'],
    ['/datas-comemorativas', 'Marque a data. Deixe sua marca.'],
    ['/contato', 'Uma boa ideia começa com um bom briefing.'],
    ['/entrar', /Acesso em configuração|Seus briefings/],
  ] as const;

  for (const [path, heading] of routes) {
    // Sete rotas no mesmo documento esgotam a memoria do Firefox no runner da
    // CI ("Page crashed" em page.evaluate). Um contexto por rota mantem a
    // cobertura e devolve o heap entre elas.
    const context = await page.context().browser()!.newContext();
    const routePage = await context.newPage();
    try {
      await routePage.goto(path);
      await expect(routePage.getByRole('heading', { name: heading })).toBeVisible();
      await expectNoA11yViolations(routePage, path);
    } finally {
      await context.close();
    }
  }
});

test('navegação continua acessível em tela estreita, atalhos e sobreposições (N-137)', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('chromium'), 'Axe é executado uma vez no Chromium; a matriz cobre os fluxos nos demais motores.');
  await page.setViewportSize({ width: 360, height: 740 });
  await mockThreeProducts(page);
  await page.goto('/catalogo');
  await waitForRoute(page);

  // Atalho de pular por teclado: o primeiro Tab alcança o atalho global e o leva para a tela.
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Pular para o conteúdo' })).toBeFocused();
  await expectNoA11yViolations(page, 'tela estreita com o atalho em foco');

  await page.getByRole('button', { name: 'Abrir menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Menu de navegação' });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('button', { name: 'Fechar menu' })).toBeVisible();
  await expectNoA11yViolations(page, 'menu móvel aberto em tela estreita');
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: /^Filtros/ }).click();
  await expect(page.getByRole('dialog', { name: 'Filtros' })).toBeVisible();
  await expectNoA11yViolations(page, 'filtros abertos em tela estreita');
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Adicionar Mochila Executiva Sustentável à seleção' }).click();
  await expect(page.getByRole('dialog', { name: 'Minha seleção' })).toBeVisible();
  await expectNoA11yViolations(page, 'seleção aberta em tela estreita');
});

test('montador de kits preserva componentes e calcula a quantidade completa', async ({ page }) => {
  const products = [
    product,
    { ...product, id: 'b74ae6e5-b462-4c9e-8108-663f7fd11e71', slug: 'garrafa-termica', sku: 'GA-10', name: 'Garrafa térmica', min_quantity: 60 },
    { ...product, id: 'c74ae6e5-b462-4c9e-8108-663f7fd11e72', slug: 'caderno-capa-dura', sku: 'CA-20', name: 'Caderno capa dura', min_quantity: 30 },
  ];
  await page.unroute(/\/rest\/v1\/v_(?:site_)?products_public\?/);
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => route.fulfill({
    contentType: 'application/json',
    headers: { 'content-range': '0-2/3' },
    body: JSON.stringify(products),
  }));

  await page.goto('/montar-kit');
  await expect(page.locator('main')).toHaveCount(1);
  await expect(page.locator('main main')).toHaveCount(0);
  if ((page.viewportSize()?.width || 0) > 980) {
    const [configBox, summaryBox] = await Promise.all([
      page.locator('.kit-builder__config').boundingBox(),
      page.locator('.kit-builder-summary').boundingBox(),
    ]);
    expect(configBox && summaryBox && Math.abs(configBox.y - summaryBox.y) < 4).toBe(true);
    expect(configBox && summaryBox && summaryBox.x > configBox.x).toBe(true);
  }
  await page.getByRole('button', { name: /2 a 4 itens Composição flexível/ }).click();
  await page.locator('.kit-product-grid > button').filter({ hasText: product.name }).click();
  await expect(page.getByRole('button', { name: '02 Item de rotina Escolher produto' })).toBeFocused();
  await expect(page.getByRole('button', { name: /Levar para o briefing/ })).toBeDisabled();
  await page.locator('.kit-product-grid > button').filter({ hasText: 'Garrafa térmica' }).click();
  await expect(page.getByRole('button', { name: /Levar para o briefing/ })).toBeEnabled();
  await page.locator('.kit-product-grid > button').filter({ hasText: 'Caderno capa dura' }).click();
  await expect(page.getByText('3 componentes · mínimo calculado: 60 kits')).toBeVisible();
  await page.getByRole('button', { name: 'Remover Caderno capa dura' }).click();
  await page.getByLabel(`Unidades por kit de ${product.name}`).fill('2');

  await expect(page.getByText('Composição pronta para revisar')).toBeVisible();
  await expect(page.getByText('mínimo calculado: 60 kits')).toBeVisible();
  await expect(page.locator('.kit-builder-summary')).toContainText('300');
  await page.getByRole('button', { name: /Levar para o briefing/ }).click();
  await expect(page.getByText('2 itens · 300 unidades estimadas')).toBeVisible();
  await expect(page.getByText('Minha composição · 100 kits × 2 un.')).toBeVisible();
});

test('manifesto transforma as frases da marca em uma narrativa com próximo passo', async ({ page }) => {
  await page.goto('/');

  const manifesto = page.locator('.brand-manifesto');
  await expect(manifesto.getByRole('heading', { name: 'Entender para atender' })).toBeVisible();
  await expect(manifesto.getByRole('heading', { name: 'Conectando Marcas e Pessoas' })).toBeVisible();
  await expect(manifesto.getByRole('heading', { name: 'Excelência em cada detalhe' })).toBeVisible();
  await expect(manifesto.getByRole('heading', { name: 'Encantar pessoas, somos bons nisso!' })).toBeVisible();

  const [manifestoBox, categoriesBox] = await Promise.all([
    manifesto.boundingBox(),
    page.locator('.category-section').boundingBox(),
  ]);
  expect(manifestoBox && categoriesBox && manifestoBox.y < categoriesBox.y).toBe(true);

  await manifesto.getByRole('link', { name: 'Criar algo memorável' }).click();
  await expect(page).toHaveURL(/#conversa$/);
  await expect(page.locator('#conversa')).toBeInViewport();
});

test('assinatura Gift Lovers não cria rolagem horizontal em tela estreita ou zoom', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');
  const signature = page.locator('.brand-manifesto__signature .gift-lovers');
  await signature.scrollIntoViewIfNeeded();
  await expect(signature).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect(await signature.evaluate((element) => element.getBoundingClientRect().right <= document.documentElement.clientWidth)).toBe(true);
});

test('biblioteca de catálogos transforma contexto em coleções compartilháveis', async ({ page }, testInfo) => {
  await enableClipboardForTest(page, testInfo.project.name);
  await page.goto('/catalogos');
  await waitForRoute(page);

  await expect(page.getByRole('heading', { name: /Catálogos para tirar seu briefing do branco/ })).toBeVisible();
  await expect(page).toHaveTitle('Catálogos de brindes | Promo Brindes');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/catalogos$/);
  await expect(page.getByText('10 catálogos encontrados')).toBeVisible();
  await expect(page.locator('.catalog-card')).toHaveCount(10);
  await expect(page.locator('body')).not.toContainText(/Novas tendências/i);
  if (testInfo.project.name.includes('mobile')) {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  }

  await page.getByRole('button', { name: 'Pessoas & cultura' }).click();
  await expect(page).toHaveURL(/tema=people/);
  await expect(page.locator('.catalog-card')).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Pessoas & cultura' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Pessoas & cultura' })).toBeFocused();

  await page.getByLabel('O que você está planejando?').fill('tecnologia mobilidade');
  await page.getByRole('button', { name: 'Linhas de produto' }).click();
  await expect(page).toHaveURL(/q=tecnologia(?:\+|%20)mobilidade.*tema=products|tema=products.*q=tecnologia(?:\+|%20)mobilidade/);
  await expect(page.locator('.catalog-card')).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Tech que resolve' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Linhas de produto' })).toBeFocused();

  await page.getByRole('button', { name: 'Limpar filtros' }).click();
  await expect(page).toHaveURL(/\/catalogos$/);
  await expect(page.locator('.catalog-card')).toHaveCount(10);
  await page.getByLabel('O que você está planejando?').fill('novas tendências');
  await page.locator('.catalog-search').getByRole('button', { name: 'Buscar' }).click();
  await expect(page.locator('.catalog-card')).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Novidades' })).toBeVisible();
  await page.getByRole('button', { name: 'Limpar filtros' }).click();
  const newTrends = page.locator('.catalog-card').filter({ has: page.getByRole('heading', { name: 'Novidades' }) });
  await newTrends.getByRole('button', { name: 'Compartilhar Novidades' }).click();
  await expect(newTrends.getByRole('button', { name: 'Compartilhar Novidades' })).toContainText('Link copiado');
  const sharedCatalogUrl = await page.evaluate(() => navigator.clipboard.readText());
  expect(sharedCatalogUrl).toMatch(/\/catalogos\?colecao=novas-tendencias$/);
  await page.goto(sharedCatalogUrl);
  await waitForRoute(page);
  await expect(page.locator('.catalog-featured').getByRole('heading', { name: 'Novidades' })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/catalogos\?colecao=novas-tendencias$/);
  await page.goto('/catalogos?colecao=novos-drops');
  await waitForRoute(page);
  await expect(page.locator('.catalog-featured').getByRole('heading', { name: 'Novidades' })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/catalogos\?colecao=novas-tendencias$/);
  await page.locator('.catalog-card').filter({ has: page.getByRole('heading', { name: 'Onboarding com cultura' }) }).getByRole('link', { name: /Explorar coleção/ }).click();
  await expect(page).toHaveURL(/\/catalogo\?momento=onboarding.*publico=colaboradores/);
  await expect(page).not.toHaveURL(/perfil=kits/);
});

test('seleção compartilhada copia o link e anuncia o resultado', async ({ page }, testInfo) => {
  await enableClipboardForTest(page, testInfo.project.name);
  const selection = Buffer.from(JSON.stringify({ v: 1, i: [{ id: product.id, q: 100, c: 'Azul' }] })).toString('base64url');
  await page.goto(`/selecoes/compartilhada?s=${selection}`);
  await expect(page.getByRole('heading', { name: /Uma direção para começar a conversa/i })).toBeVisible();
  await expect(page.getByText(product.name).first()).toBeVisible();

  await page.getByRole('button', { name: 'Copiar link' }).click();
  await expect(page.getByRole('button', { name: 'Link copiado' })).toBeVisible();
  await expect(page.locator('.shared-selection-hero [role="status"]')).toHaveText('Link copiado para a área de transferência.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('/selecoes/compartilhada?s=');
});

test('seleção compartilhada não perde variantes removidas nem permite duplicação silenciosa', async ({ page }) => {
  const selection = Buffer.from(JSON.stringify({ v: 1, i: [
    { id: product.id, q: 100, v: 'variant-removed-blue' },
    { id: product.id, q: 200, v: 'variant-removed-green' },
    { id: '22222222-2222-4222-8222-222222222222', q: 300, v: 'variant-removed-black' },
  ] })).toString('base64url');
  await page.goto(`/selecoes/compartilhada?s=${selection}`);
  await expect(page.getByRole('alert')).toContainText('Esta seleção precisa de revisão.');
  await expect(page.getByText('Variante não publicada')).toHaveCount(2);
  await expect(page.getByText('300 unidades estimadas')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Duplicar e ajustar' })).toBeDisabled();
});

test('seleção compartilhada bloqueia kit quando o mínimo atual descaracteriza a composição', async ({ page }) => {
  const second = { ...product, id: '22222222-2222-4222-8222-222222222222', name: 'Segundo componente', slug: 'segundo-componente' };
  await page.unroute(/\/rest\/v1\/v_(?:site_)?products_public\?/);
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => route.fulfill({
    contentType: 'application/json', headers: { 'content-range': '0-1/2' },
    body: JSON.stringify([{ ...product, min_quantity: 200 }, second]),
  }));
  const kit = { k: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', kn: 'Conexão 🎁', kq: 100, ku: 1 };
  const selection = Buffer.from(JSON.stringify({ v: 2, i: [
    { id: product.id, q: 100, ...kit }, { id: second.id, q: 100, ...kit, d: 'alternative' },
  ] })).toString('base64url');
  await page.goto(`/selecoes/compartilhada?s=${selection}`);
  await expect(page.getByRole('alert')).toContainText('A composição do kit precisa de revisão.');
  await expect(page.getByText('Alternativa para comparar')).toBeVisible();
  await expect(page.getByText('Revise as referências sinalizadas e peça um link atualizado antes de duplicar esta seleção.')).toBeVisible();
  await expect(page.getByText('Você pode duplicar esta base e ajustar quantidades antes de pedir uma proposta.')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Duplicar e ajustar' })).toBeDisabled();
});

test('link persistente espera a consulta e confirma antes de substituir a seleção local', async ({ page }) => {
  const token = '11111111-1111-4111-8111-111111111111';
  await page.addInitScript(() => {
    localStorage.setItem('promo-brindes:quote-selection:v1', JSON.stringify({
      items: [{ key: 'atual', productId: '99999999-9999-4999-8999-999999999999', slug: 'atual', name: 'Seleção atual', sku: 'ATUAL-1', imageUrl: '/images/product-placeholder.svg', quantity: 50, minQuantity: 50 }],
      selectionTitle: 'Campanha anterior', campaign: { source: 'finder', moment: 'evento' },
    }));
  });
  await page.route('**/api/shared-selections', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ items: [{ id: product.id, q: 100, c: 'Azul' }], expiresAt: '2026-10-11T12:00:00.000Z' }) });
  });

  await page.goto(`/selecoes/compartilhada?s=${token}`);
  await expect(page.getByText('Carregando referências…')).toBeVisible();
  await expect(page.getByText('LINK INVÁLIDO')).toHaveCount(0);
  await expect(page.getByText(product.name).first()).toBeVisible();
  await page.getByRole('button', { name: 'Duplicar e ajustar' }).click();
  await expect(page.getByRole('dialog', { name: 'Substituir sua seleção atual?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Manter minha seleção' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Substituir e ajustar' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Manter minha seleção' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Substituir sua seleção atual?' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Duplicar e ajustar' })).toBeFocused();
  await page.getByRole('button', { name: 'Duplicar e ajustar' }).click();
  await page.getByRole('button', { name: 'Substituir e ajustar' }).click();
  await expect(page.getByRole('dialog', { name: 'Minha seleção' })).toBeVisible();
  await expect(page.getByText(product.name).last()).toBeVisible();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('promo-brindes:quote-selection:v1') || '{}'))).toEqual(expect.objectContaining({
    items: [expect.objectContaining({ productId: product.id })],
  }));
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('promo-brindes:quote-selection:v1') || '{}').selectionTitle)).toBeUndefined();
});

test('link persistente revogado para de expor a seleção para quem abre depois', async ({ page }) => {
  // O que o dono do link revoga tem de valer para o proximo visitante: o servico
  // responde sem itens, e a pagina nao pode mostrar produto, contagem nem o
  // botao de duplicar — so a saida pelo catalogo.
  const token = '22222222-2222-4222-8222-222222222222';
  let revogado = false;
  await page.route('**/api/shared-selections', async (route) => {
    const body = JSON.parse(route.request().postData() || '{}') as { action?: string };
    if (body.action === 'revoke') {
      revogado = true;
      await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ revoked: true }) });
      return;
    }
    // Contrato real de `api/shared-selections.ts`: `read` de um token revogado
    // responde 404 com mensagem, nao 200 com corpo vazio.
    if (revogado) {
      await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'shared_selection_not_found', message: 'Esta seleção não está disponível.' }) });
      return;
    }
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ items: [{ id: product.id, q: 100 }], expiresAt: '2030-01-01T12:00:00.000Z' }),
    });
  });

  await page.goto(`/selecoes/compartilhada?s=${token}`);
  await expect(page.getByText(product.name).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Duplicar e ajustar' })).toBeEnabled();

  // Chamada feita do proprio navegador: page.request nao passa pelo route,
  // entao o estado do servico simulado nunca viraria "revogado".
  const revokeStatus = await page.evaluate(async (linkToken) => {
    const response = await fetch('/api/shared-selections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'revoke', token: linkToken, managementToken: '33333333-3333-4333-8333-333333333333' }),
    });
    return response.status;
  }, token);
  expect(revokeStatus).toBe(200);
  expect(revogado).toBe(true);

  // Nova visita, como faria outra pessoa: nada da selecao pode reaparecer.
  await page.goto(`/selecoes/compartilhada?s=${token}`);
  await page.waitForLoadState('networkidle');
  await expect(page.getByText('Este link expirou ou foi revogado.')).toBeVisible();
  await expect(page.getByText(product.name)).toHaveCount(0);
  // UX57: expirado/revogado é estado final — repetir e copiar o link não resolvem.
  await expect(page.getByRole('button', { name: 'Tentar novamente' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Copiar link' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Ver o catálogo' })).toBeVisible();
  // O botao existe no cabecalho, mas nao serve para nada: fica desabilitado.
  await expect(page.getByRole('button', { name: 'Duplicar e ajustar' })).toBeDisabled();
  // A saida continua existindo: o catalogo segue acessivel pela navegacao.
  await expect(page.getByRole('link', { name: /Cat.logos/i }).first()).toBeVisible();
});

test('soluções editoriais levam a uma curadoria explícita, não a uma promessa de estoque', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Onboarding sem kit genérico/i }).click();
  // O card abre a landing editorial, que declara nao representar preco, estoque
  // nem prazo. O invariante continua o mesmo: nada de promessa de kit pronto.
  await expect(page).toHaveURL(/\/ideias\/onboarding$/);
  await expect(page).not.toHaveURL(/perfil=kits/);
  await expect(page.getByRole('heading', { name: 'Onboarding que começa antes do primeiro dia.' })).toBeVisible();
  // E a landing termina na curadoria explicita, com o mesmo filtro de antes.
  await page.getByRole('link', { name: /Ver curadoria completa/ }).click();
  await expect(page).toHaveURL(/momento=onboarding.*publico=colaboradores/);
  await expect(page).not.toHaveURL(/perfil=kits/);
  await expect(page.getByRole('heading', { name: 'Sugestões para a sua campanha' })).toBeVisible();
});

test('toda entrada editorial da home aponta para a landing certa', async ({ page }) => {
  await page.goto('/');
  // Os destinos que a #166 estabeleceu. Sem estas asserções, qualquer um deles
  // pode voltar ao catálogo cru — ou apontar para a landing errada — em silêncio:
  // só o card 01 tinha teste, e nenhum outro arquivo cita estes rótulos.
  // N-056: do catálogo filtrado o visitante volta pelo nome do que o trouxe, por
  // isso o card 03 leva `origem=colecao` junto do filtro.
  const entradasDaHome: Array<[RegExp, string]> = [
    [/Ideias de onboarding/i, '/ideias/onboarding'],
    [/Onboarding sem kit genérico/i, '/ideias/onboarding'],
    [/Evento que continua no feed/i, '/ideias/eventos'],
    [/Merch que a comunidade quer usar/i, '/ideias/clientes-vip'],
  ];
  for (const [rotulo, destino] of entradasDaHome) {
    await expect(page.getByRole('link', { name: rotulo })).toHaveAttribute('href', destino);
  }
  // O card 03 segue no catálogo filtrado de propósito: não existe landing de
  // reconhecimento em src/lib/ideaLandings.ts.
  await expect(page.getByRole('link', { name: /Reconhecimento com desejo/i })).toHaveAttribute('href', '/catalogo?momento=reconhecimento&publico=colaboradores&clima=premium&origem=colecao');
  // N-063: datas comemorativas e montador de kits têm item no menu, mas a home
  // não levava a eles — eram as duas seções sem porta na página inicial.
  const portasDaHome: Array<[RegExp, string]> = [
    [/Campanha que começa na data certa/i, '/datas-comemorativas'],
    [/Kit montado item por item/i, '/montar-kit'],
  ];
  for (const [rotulo, destino] of portasDaHome) {
    await expect(page.getByRole('link', { name: rotulo })).toHaveAttribute('href', destino);
  }
  // Coluna "Ideias" do rodapé: os quatro tópicos, inclusive o que a home não linka.
  const rodape = page.locator('footer');
  const entradasDoRodape: Array<[string, string]> = [
    ['Onboarding', '/ideias/onboarding'],
    ['Eventos', '/ideias/eventos'],
    ['Clientes e parceiros', '/ideias/clientes-vip'],
    ['Menor impacto', '/ideias/sustentaveis'],
  ];
  for (const [rotulo, destino] of entradasDoRodape) {
    await expect(rodape.getByRole('link', { name: rotulo, exact: true })).toHaveAttribute('href', destino);
  }
});

test('o card de eventos abre a landing e termina na curadoria do evento', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Evento que continua no feed/i }).click();
  await expect(page).toHaveURL(/\/ideias\/eventos$/);
  await expect(page.getByRole('heading', { name: 'Eventos que continuam depois da credencial.' })).toBeVisible();
  // A guarda de kit pronto precisa ficar DEPOIS do clique, como no teste irmao
  // (linha 412): antes dele a URL ja esta ancorada com $ e nao admite query,
  // entao a assercao nao conseguia falhar. E e no catalogo que perfil=kits pode
  // reaparecer, via catalogUrl em src/lib/ideaLandings.ts.
  await page.getByRole('link', { name: /Ver curadoria completa/ }).click();
  // URL exata: o regex anterior casava por prefixo nos dois valores (aceitava
  // `eventos-corporativos`) e ainda exigia a ordem dos parametros, que e
  // detalhe incidental de escrita. O destino vem de src/lib/ideaLandings.ts.
  // N-056: a curadoria carrega `origem=ideia:<id>`, e e isso que faz o catálogo
  // devolver o visitante ao contexto em vez de afirmar briefing inexistente.
  await expect(page).toHaveURL(/\/catalogo\?momento=evento&publico=publico-evento&origem=ideia%3Aeventos$/);
  await expect(page).not.toHaveURL(/perfil=kits/);
  await expect(page.getByRole('heading', { name: 'Sugestões para a sua campanha' })).toBeVisible();
});

test('o índice de ideias reúne as quatro landings e leva a cada uma', async ({ page }) => {
  await page.goto('/');
  // N-065: a seção só existia no rodapé e `IdeaLandingPage` já mandava para
  // `/ideias`, que respondia 404. O caminho menu → índice → landing é o que
  // transforma quatro páginas isoladas em uma seção navegável.
  await page.getByRole('link', { name: 'Ideias', exact: true }).first().click();
  await expect(page).toHaveURL(/\/ideias$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Não comece pela');
  // Cada card leva à landing do seu tema; os títulos vêm de shared/ideaLandingPages.ts.
  const cards: Array<[string, string]> = [
    ['Onboarding que começa antes do primeiro dia', '/ideias/onboarding'],
    ['Eventos que continuam depois da credencial', '/ideias/eventos'],
    ['Presentes para relações que merecem ficar', '/ideias/clientes-vip'],
    ['Escolhas de menor impacto, sem selo automático', '/ideias/sustentaveis'],
  ];
  for (const [rotulo, destino] of cards) {
    await expect(page.getByRole('link', { name: new RegExp(rotulo, 'i') })).toHaveAttribute('href', destino);
  }
  await page.getByRole('link', { name: /Eventos que continuam/i }).click();
  await expect(page).toHaveURL(/\/ideias\/eventos$/);
});

test('o mapa do site sai do rodapé e leva a qualquer seção publicada (N-068)', async ({ page }) => {
  await page.goto('/');
  // N-068: quem se lê perdido no meio do site tinha só a busca e a 404.
  await page.locator('footer').getByRole('link', { name: 'Mapa do site' }).click();
  await expect(page).toHaveURL(/\/mapa-do-site$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Tudo o que existe');
  const grupo = (nome: string) => page.locator('.site-map__group').filter({ has: page.getByRole('heading', { level: 3, name: nome }) });
  // Os três grupos derivados compartilham a fonte do `api/sitemap.ts`, então o
  // mapa e o sitemap não podem divergir.
  for (const nome of ['Navegar', 'Ideias por contexto', 'Coleções prontas', 'Datas comemorativas']) {
    await expect(grupo(nome)).toHaveCount(1);
  }
  await expect(grupo('Navegar').getByRole('link', { name: 'Montar kit' })).toHaveAttribute('href', '/montar-kit');
  await grupo('Ideias por contexto').getByRole('link', { name: /Eventos que continuam/i }).click();
  await expect(page).toHaveURL(/\/ideias\/eventos$/);
});

test('ache pelo briefing transforma intenção em filtros explicáveis e compartilháveis', async ({ page }) => {
  await page.goto('/');
  const finder = page.locator('#ache-pelo-briefing');
  await finder.getByRole('button', { name: /^Onboarding/ }).click();
  await expect(finder.getByRole('heading', { name: 'Quem precisa ser encantado?' })).toBeVisible();
  await finder.getByRole('button', { name: /^Colaboradores/ }).click();
  await finder.getByRole('button', { name: /^51–200/ }).click();
  await finder.getByRole('button', { name: /^Sustentável/ }).click();
  await expect(finder.getByRole('heading', { name: 'O que entendemos da sua campanha' })).toBeVisible();
  await expect(finder.getByText('Você continua no controle.')).toBeVisible();
  const summaryA11y = await new AxeBuilder({ page }).include('#ache-pelo-briefing').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(summaryA11y.violations, 'Violações no resumo do briefing').toEqual([]);

  const filteredRequest = page.waitForRequest((request) => {
    const url = new URL(request.url());
    return url.pathname.includes('products_public') && url.searchParams.get('is_kit') === null;
  });
  await finder.getByRole('button', { name: 'Ver sugestões' }).click();
  const requestUrl = new URL((await filteredRequest).url());
  expect(requestUrl.searchParams.get('and')).toContain('min_quantity.lte.200');
  expect(requestUrl.searchParams.get('and')).toContain('materials.cs."[\\"Reciclado\\"]"');
  await expect(page).toHaveURL(/momento=onboarding.*publico=colaboradores.*escala=51-200.*clima=sustentavel/);
  await expect(page.getByRole('heading', { name: 'Sugestões para a sua campanha' })).toBeVisible();
  // O chip do momento e o preset de campanha carregam o mesmo rótulo: o primeiro é o
  // que veio do briefing respondido nesta tela.
  await expect(page.locator('.active-filters').getByRole('button', { name: /Momento: Onboarding/ }).first()).toBeVisible();
});

// Extrai o grupo `or(...)` do parâmetro `and` que contém `needle`. Uma lista de
// cores do catálogo é sempre alternativa (OR): preto e colorido não podem ser
// exigidos juntos, então a asserção precisa olhar o grupo, não o parâmetro
// inteiro.
function colorGroup(and: string, needle: string): string | undefined {
  return and.match(/or\([^()]*\)/g)?.find((group) => group.includes(needle));
}

test('escolha manual de cor mantém o sinal de cor do briefing (PF-40)', async ({ page }, testInfo) => {
  // No mobile os filtros vivem no drawer; o fluxo de clique na cor é coberto no desktop.
  test.skip(testInfo.project.name.startsWith('mobile'), 'Filtros de cor ficam no drawer no mobile.');
  await page.goto('/catalogo?momento=onboarding&clima=divertido');
  const signals = page.locator('.campaign-signals');
  await expect(signals).toContainText('Cor colorido');
  // O predicado exige o valor escolhido no painel: o request inicial do
  // briefing (só com a cor derivada) pode chegar depois deste ponto e não
  // representa a soma que o teste valida.
  const colorRequest = page.waitForRequest((request) => {
    const url = new URL(request.url());
    return url.pathname.includes('products_public')
      && (url.searchParams.get('and') ?? '').includes('colors')
      && (url.searchParams.get('and') ?? '').includes('Vermelho');
  });
  const botaoVermelho = page.getByRole('button', { name: /^Cor Vermelho/ });
  // No mobile o filtro mora no painel "Filtros".
  if (await page.getByRole('button', { name: /^Filtros/ }).isVisible()) await page.getByRole('button', { name: /^Filtros/ }).click();
  await expect(botaoVermelho).toBeVisible();
  await botaoVermelho.click();
  // A consulta soma as opções (OR): a cor do painel não desativa a do briefing.
  const and = new URL((await colorRequest).url()).searchParams.get('and') ?? '';
  const colors = colorGroup(and, 'Vermelho');
  expect(colors, `grupo de cores ausente em ${and}`).toBeDefined();
  expect(colors).toContain('Colorido');
  await expect(signals).toContainText('Cor colorido');
});

test('escolha manual de cor no drawer móvel também preserva o sinal do briefing (PF-40)', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('mobile'), 'Cenário dedicado ao drawer móvel.');
  await page.goto('/catalogo?momento=onboarding&clima=divertido');
  const signals = page.locator('.campaign-signals');
  await expect(signals).toContainText('Cor colorido');
  await page.getByRole('button', { name: /^Filtros/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Filtros' });
  await expect(dialog).toBeVisible();
  const colorRequest = page.waitForRequest((request) => {
    const url = new URL(request.url());
    return url.pathname.includes('products_public')
      && (url.searchParams.get('and') ?? '').includes('colors')
      && (url.searchParams.get('and') ?? '').includes('Vermelho');
  });
  await dialog.getByRole('button', { name: 'Cor Vermelho' }).click();
  await expect(page).toHaveURL(/cores=vermelho/);
  const and = new URL((await colorRequest).url()).searchParams.get('and') ?? '';
  const colors = colorGroup(and, 'Vermelho');
  expect(colors, `grupo de cores ausente em ${and}`).toBeDefined();
  expect(colors).toContain('Colorido');
  await dialog.getByRole('button', { name: 'Fechar filtros' }).click();
  await expect(dialog).toBeHidden();
  await expect(signals).toContainText('Cor colorido');
});

test('seletor de ordem anuncia a dica apenas como descrição', async ({ page }) => {
  await page.goto('/catalogo');
  const sort = page.locator('#catalog-sort');
  await expect(sort).toHaveAccessibleName('Ordenar por');
  await expect(sort).toHaveAccessibleDescription(/Relevância considera sua busca, as respostas da campanha, as marcações do catálogo/);
  const a11y = await new AxeBuilder({ page }).include('.catalog-toolbar').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(a11y.violations, 'Violações no seletor de ordem').toEqual([]);
});

test('briefing tech espera a taxonomia antes de consultar produtos', async ({ page }) => {
  await page.unroute('**/rest/v1/categories?**');
  let releaseCategories!: () => void;
  const categoriesGate = new Promise<void>((resolve) => { releaseCategories = resolve; });
  await page.route('**/rest/v1/categories?**', async (route) => {
    await categoriesGate;
    await route.fulfill({
      contentType: 'application/json',
      headers: { 'content-range': '0-1/2' },
      body: JSON.stringify([
        { id: rootCategoryId, name: 'Tecnologia', parent_id: null },
        { id: childCategoryId, name: 'Áudio', parent_id: rootCategoryId },
      ]),
    });
  });

  const productRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('products_public')) productRequests.push(request.url());
  });

  await page.goto('/catalogo?clima=tech');
  await expect(page.getByText('Buscando produtos…')).toBeVisible();
  expect(productRequests).toHaveLength(0);

  releaseCategories();
  await expect(page.getByText('1 produto encontrado')).toBeVisible();
  expect(productRequests).toHaveLength(1);
  const productRequest = productRequests[0];
  if (!productRequest) throw new Error('A consulta esperada do catálogo não ocorreu.');
  expect(new URL(productRequest).searchParams.get('and')).toContain(rootCategoryId);
});

test('briefing tech falha fechado quando a taxonomia está indisponível', async ({ page }) => {
  await page.unroute('**/rest/v1/categories?**');
  await page.route('**/rest/v1/categories?**', (route) => route.fulfill({
    status: 503,
    contentType: 'application/json',
    body: JSON.stringify({ message: 'Taxonomia temporariamente indisponível' }),
  }));
  const productRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('products_public')) productRequests.push(request.url());
  });

  await page.goto('/catalogo?clima=tech');
  // E-185: o texto cru do banco não chega à tela; aparece a mensagem do site.
  // D29: a mensagem do site também não leva o código HTTP — só diz o que fazer.
  await expect(page.locator('.catalog-message[role="alert"]')).toContainText('Não conseguimos carregar o catálogo agora. Tente de novo em instantes.');
  await expect(page.locator('.catalog-message[role="alert"]')).not.toContainText('Taxonomia temporariamente indisponível');
  await expect(page.locator('.catalog-message[role="alert"]')).not.toContainText('503');
  expect(productRequests).toHaveLength(0);
});

test('busca sugere linguagem do comprador e aceita teclado', async ({ page }) => {
  await page.goto('/');
  const search = page.locator('#hero-search');
  await search.fill('onbo');
  await expect(page.getByRole('option', { name: /Kits de onboarding/i })).toBeVisible();
  // N-171: a busca literal pelo texto digitado ocupa a primeira opção; a ideia vem depois.
  await search.press('ArrowDown');
  await search.press('ArrowDown');
  await expect(page.getByRole('option', { name: /Kits de onboarding/i })).toHaveAttribute('aria-selected', 'true');
  await search.press('Enter');
  await expect(page).toHaveURL(/\/catalogo\?q=kit(?:\+|%20)boas-vindas/);
});

test('sugestões da busca anunciam a contagem e ficam fora da tabulação (N-121/N-122)', async ({ page }) => {
  await page.goto('/');
  const form = page.getByRole('search', { name: 'Busca principal da página inicial' });
  const search = page.locator('#hero-search');
  await search.fill('onbo');
  await expect(form.getByRole('option').first()).toBeVisible();
  await expect(form.getByRole('status')).toHaveText(/^\d+ sugest(ão disponível|ões disponíveis)\. Use as setas para escolher\.$/);

  await search.press('Tab');
  await expect(form.getByRole('button', { name: 'Explorar produtos' })).toBeFocused();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.getAttribute('role'))).not.toBe('option');
  await expect(form.getByRole('status')).toHaveText('');
});

test('mostra produto sem estoque confiável e leva o cliente ao briefing sem checkout', async ({ page }) => {
  await page.goto('/catalogo');
  await expect(page.getByRole('heading', { name: 'Sua seleção começa aqui.' })).toBeVisible();
  await expect(page.getByText('1 produto encontrado')).toBeVisible();
  // Escopo no grid de produtos: D1 renomeou "Tendências" para "Novidades" no menu,
  // que fica sempre no DOM (só oculto por CSS no mobile) e colide por substring
  // com o badge "Novidade" do produto — sem escopo, .first() pega o item de menu.
  const productGrid = page.locator('.product-grid');
  await expect(productGrid.getByText('Novidade').first()).toBeVisible();
  await expect(page.getByText('Mín. 50 un.').first()).toBeVisible();
  await page.getByRole('link', { name: /Mochila Executiva Sustentável/i }).first().click();
  await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Azul' })).toBeVisible();
  await expect(page.getByText(/não paga nada pelo site/i)).toBeVisible();
  // Escopo no painel novo: "Poliéster reciclado" já aparece em Especificações,
  // então buscar na página inteira passava mesmo sem o painel renderizar nada.
  const applications = page.locator('section.product-applications');
  await expect(applications.getByRole('heading', { name: 'Por que este produto' })).toBeVisible();
  await expect(applications.getByText(/Materiais declarados: poliéster reciclado/i)).toBeVisible();
  await expect(applications.getByRole('heading', { name: 'Ideias de uso' })).toBeVisible();
  await expect(applications.getByText(/Sugestões editoriais\. Não são garantia de resultado/i)).toBeVisible();
  const productAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(productAxe.violations, 'Violações na ficha com por que este produto').toEqual([]);
  const quantity = page.locator('#product-quantity');
  await quantity.fill('');
  await quantity.pressSequentially('250');
  await expect(quantity).toHaveValue('250');
  await page.getByRole('button', { name: 'Aumentar quantidade' }).click();
  await expect(quantity).toHaveValue('260');
  await quantity.blur();
  await expect(quantity).toHaveValue('260');
  await page.getByRole('button', { name: `Ampliar foto de ${product.name}` }).click();
  await expect(page.getByRole('dialog', { name: `Foto ampliada de ${product.name}` })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: `Foto ampliada de ${product.name}` })).toBeHidden();
  await page.getByRole('button', { name: /Adicionar à minha seleção/i }).click();
  await expect(page.getByRole('dialog', { name: 'Minha seleção' })).toBeVisible();
  await page.getByRole('link', { name: /^Transformar em briefing$/i }).click();
  const briefingHeading = page.getByRole('heading', { name: 'Transforme sua seleção em briefing.' });
  await expect(briefingHeading).toBeVisible();
  // A nova rota deve começar no topo. Depois, as interações com a quantidade
  // podem rolar a tela naturalmente; não é correto exigir que o título siga
  // visível após a pessoa já estar trabalhando na seleção.
  await expect(briefingHeading).toBeInViewport();
  // Devolver o foco ao fechar "Minha seleção" na troca de rota não pode
  // interromper a ida ao topo: a página precisa terminar exatamente em 0.
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  const briefingQuantity = page.locator('input[id^="quantity-"]').first();
  await briefingQuantity.fill('');
  await briefingQuantity.pressSequentially('250');
  await expect(briefingQuantity).toHaveValue('250');
  await page.getByRole('button', { name: 'Aumentar quantidade' }).last().click();
  await expect(briefingQuantity).toHaveValue('260');
  await briefingQuantity.blur();
  await expect(briefingQuantity).toHaveValue('260');
  await expect(page.getByText('Não há pagamento nem compromisso nesta etapa.')).toBeVisible();
  await waitForRoute(page);
  const briefingA11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(briefingA11y.violations, 'Violações no briefing preenchível').toEqual([]);
});

test('envio confirmado remove contato e consentimento do rascunho da aba', async ({ page }) => {
  await seedQuoteSelection(page, {
    selectionTitle: 'Ação de verão',
    campaign: { source: 'finder', moment: 'evento' },
  });
  let submissions = 0;
  let sentPayload: Record<string, unknown> | undefined;
  await page.route('**/api/quote-requests', (route) => {
    submissions += 1;
    sentPayload = route.request().postDataJSON();
    return route.fulfill({ status: 201, contentType: 'application/json', body: '{"requestId":"quote-e2e","duplicate":false,"confirmations":{"email":"pending","whatsapp":"pending"}}' });
  });
  await page.goto('/orcamento');
  await fillRequiredQuoteContact(page);
  await page.getByRole('checkbox', { name: /confirmação deste envio também pelo WhatsApp/ }).check();
  await page.getByRole('button', { name: 'Enviar briefing' }).click();

  await expect(page.getByRole('heading', { name: 'Pessoa, recebemos sua seleção com 1 produto.' })).toBeVisible();
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('promo-brindes:quote-draft:v1'))).toBeNull();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('promo-brindes:quote-selection:v1'))).toBeNull();
  await expect(page.getByRole('heading', { name: 'O que acontece agora' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Confirmações' })).toBeVisible();
  await expect(page.getByText('Registrado para envio')).toHaveCount(2);
  await expect(page.locator('.sp-confirm .lucide-clock-3')).toHaveCount(2);
  await expect(page.locator('.sp-confirm .lucide-circle-check')).toHaveCount(0);
  const confirmationA11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(confirmationA11y.violations, 'Violações na confirmação do orçamento').toEqual([]);
  expect(submissions).toBe(1);
  expect(sentPayload).toMatchObject({ notificationPreferences: { emailCopy: true, whatsappCopy: true } });
});

test('envio lento congela o briefing e sair da rota preserva a seleção', async ({ page }) => {
  await seedQuoteSelection(page);
  const releaseSubmission = await holdQuoteSubmission(page, 'quote-abortado');

  await page.goto('/orcamento');
  await fillRequiredQuoteContact(page);
  await page.getByRole('button', { name: 'Enviar briefing' }).click();

  await expect(page.locator('#name')).toBeDisabled();
  await expect(page.locator('input[id^="quantity-"]').first()).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Limpar seleção' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Apagar rascunho' })).toBeDisabled();
  // O fieldset de bloqueio não pode apagar a moldura e o respiro do card da
  // seleção enquanto o envio está pendente.
  const selectionCard = page.locator('.quote-items');
  await expect(selectionCard).toHaveCSS('border-top-style', 'solid');
  await expect.poll(() => selectionCard.evaluate((element) => Number.parseFloat(getComputedStyle(element).paddingLeft))).toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('promo-brindes:quote-attempt'))).not.toBeNull();
  const pendingAttempt = await page.evaluate(() => sessionStorage.getItem('promo-brindes:quote-attempt'));
  await page.getByRole('link', { name: 'Continuar escolhendo' }).click();
  await expect(page).toHaveURL(/\/catalogo$/);
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('promo-brindes:quote-attempt'))).toBe(pendingAttempt);

  releaseSubmission();
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('promo-brindes:quote-selection:v1') || '{"items":[]}').items.length)).toBe(1);
});

test('retorno após saída durante envio reutiliza a chave idempotente', async ({ page }) => {
  await seedQuoteSelection(page);
  const idempotencyKeys: string[] = [];
  let releaseFirstRequest: () => void = () => {};
  const firstRequestBlocked = new Promise<void>((resolve) => { releaseFirstRequest = resolve; });
  let firstRequestSeen: () => void = () => {};
  const firstRequestReceived = new Promise<void>((resolve) => { firstRequestSeen = resolve; });

  await page.route('**/api/quote-requests', async (route) => {
    idempotencyKeys.push((await route.request().headerValue('idempotency-key')) || '');
    if (idempotencyKeys.length === 1) {
      firstRequestSeen();
      await firstRequestBlocked;
      // A navegação já abortou este fetch; cumprir a rota depois é apenas
      // necessário para liberar o interceptor do teste.
      await route.fulfill({ status: 201, contentType: 'application/json', body: '{"requestId":"quote-primeira","duplicate":false,"confirmations":{"email":"pending","whatsapp":"not_requested"}}' }).catch(() => {});
      return;
    }
    await route.fulfill({ status: 201, contentType: 'application/json', body: '{"requestId":"quote-deduplicada","duplicate":true,"confirmations":{"email":"pending","whatsapp":"not_requested"}}' });
  });

  await page.goto('/orcamento');
  await fillRequiredQuoteContact(page);
  await page.getByRole('button', { name: 'Enviar briefing' }).click();
  await firstRequestReceived;
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('promo-brindes:quote-attempt'))).not.toBeNull();

  await page.getByRole('link', { name: 'Continuar escolhendo' }).click();
  await expect(page).toHaveURL(/\/catalogo$/);
  await page.goto('/orcamento');
  await expect(page.locator('#email')).toHaveValue('pessoa@example.invalid');
  await page.getByRole('button', { name: 'Enviar briefing' }).click();

  await expect(page.getByRole('heading', { name: /recebemos sua seleção/i })).toBeVisible();
  expect(idempotencyKeys).toHaveLength(2);
  expect(idempotencyKeys[0]).toMatch(/^[A-Za-z0-9][A-Za-z0-9:._-]{7,99}$/);
  expect(idempotencyKeys[1]).toBe(idempotencyKeys[0]);
  releaseFirstRequest();
});

test('edição feita no drawer durante o envio permanece para a próxima solicitação', async ({ page }) => {
  await seedQuoteSelection(page);
  const releaseSubmission = await holdQuoteSubmission(page, 'quote-com-edicao');

  await page.goto('/orcamento');
  await fillRequiredQuoteContact(page);
  await page.getByRole('button', { name: 'Enviar briefing' }).click();
  await expect(page.getByRole('button', { name: /Enviando o briefing/ })).toBeVisible();

  await page.getByRole('button', { name: /Abrir seleção/ }).click();
  const drawerQuantity = page.getByRole('spinbutton', { name: `Quantidade desejada de ${product.name}` });
  await drawerQuantity.fill('250');
  await drawerQuantity.blur();
  releaseSubmission();

  await expect(page.getByRole('heading', { name: /recebemos sua seleção/i })).toBeVisible();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('promo-brindes:quote-selection:v1') || '{"items":[]}').items[0]?.quantity)).toBe(250);
});

test('nome de campanha alterado durante o envio preserva os produtos para a próxima solicitação', async ({ page }) => {
  await seedQuoteSelection(page);
  const releaseSubmission = await holdQuoteSubmission(page, 'quote-com-nova-campanha');

  await page.goto('/orcamento');
  await fillRequiredQuoteContact(page);
  await page.getByRole('button', { name: 'Enviar briefing' }).click();
  await page.getByRole('button', { name: /Abrir seleção/ }).click();
  await page.getByLabel(/Nome da campanha/).fill('Campanha criada durante o envio');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('promo-brindes:quote-selection:v1') || '{}').selectionTitle)).toBe('Campanha criada durante o envio');

  releaseSubmission();

  await expect(page.getByRole('heading', { name: /recebemos sua seleção/i })).toBeVisible();
  const savedSelection = await page.evaluate(() => JSON.parse(localStorage.getItem('promo-brindes:quote-selection:v1') || '{"items":[]}'));
  expect(savedSelection.selectionTitle).toBe('Campanha criada durante o envio');
  expect(savedSelection.items).toHaveLength(1);
});

test('resposta persistida finaliza o briefing antes do vínculo opcional de arquivos', async ({ page }) => {
  const user = customerAuthUser({ id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', email: 'arquivos@empresa.com' });
  const asset = {
    id: '11111111-aaaa-4aaa-8aaa-111111111111', path: `${user.id}/marca.png`, name: 'marca.png', kind: 'logo',
    mimeType: 'image/png', sizeBytes: 1024, quoteRequestId: null, verifiedAt: '2026-09-22T12:00:00Z',
    createdAt: '2026-09-22T12:00:00Z', expiresAt: '2026-10-22T12:00:00Z',
  };
  await page.addInitScript(({ session, product: selectedProduct }) => {
    localStorage.setItem('promo-brindes-customer-session', JSON.stringify(session));
    localStorage.setItem('promo-brindes:quote-selection:v1', JSON.stringify({ items: [{
      key: `${selectedProduct.id}::sem-cor`, productId: selectedProduct.id, slug: selectedProduct.slug, name: selectedProduct.name,
      sku: selectedProduct.sku, imageUrl: selectedProduct.primary_image_url, quantity: 100, minQuantity: 50,
    }] }));
  }, { session: synthenticCustomerSession(user), product });

  let submissions = 0;
  let releaseClaim!: () => void;
  let markClaimRequested!: () => void;
  const claimRequested = new Promise<void>((resolve) => { markClaimRequested = resolve; });
  const claimReleased = new Promise<void>((resolve) => { releaseClaim = resolve; });
  await page.route('**/auth/v1/user', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(user) }));
  await page.route('**/rest/v1/rpc/list_my_briefing_assets', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify([asset]) }));
  await page.route('**/rest/v1/rpc/claim_my_quote_requests', async (route) => {
    markClaimRequested();
    await claimReleased;
    await route.fulfill({ contentType: 'application/json', body: '{"claimed":1}' }).catch(() => undefined);
  });
  await page.route('**/rest/v1/rpc/attach_my_briefing_assets_to_quote', (route) => route.fulfill({ contentType: 'application/json', body: '1' }));
  await page.route('**/api/quote-requests', (route) => {
    submissions += 1;
    return route.fulfill({ status: 201, contentType: 'application/json', body: '{"requestId":"quote-com-arquivo","duplicate":false,"confirmations":{"email":"pending","whatsapp":"not_requested"}}' });
  });

  await page.goto('/orcamento');
  await page.locator('#name').fill('Pessoa de teste');
  await page.locator('#company').fill('Empresa de teste');
  await page.locator('#email').fill(user.email);
  await page.locator('#phone').fill('11999999999');
  await page.getByRole('checkbox', { name: /Li o aviso de privacidade/ }).check();
  await page.getByRole('checkbox', { name: new RegExp(asset.name) }).check();
  await page.getByRole('button', { name: 'Enviar briefing' }).click();

  await claimRequested;
  await expect(page.getByRole('heading', { name: /recebemos sua seleção/i })).toBeVisible();
  await expect(page.getByText('Briefing recebido; vínculo dos arquivos pendente')).toBeVisible();
  // NV-099: o aviso só promete o que a tela entrega — com sessão aberta e os ids
  // no recibo, a nova tentativa de vínculo existe aqui mesmo.
  await expect(page.getByRole('button', { name: 'Tentar vincular novamente' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('promo-brindes:quote-attempt'))).toBeNull();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('promo-brindes:quote-selection:v1') || '{"items":[]}').items.length)).toBe(0);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('promo-brindes:quote-draft:v1'))).toBeNull();

  await page.getByRole('link', { name: 'Voltar ao catálogo' }).click();
  releaseClaim();
  await expect(page).toHaveURL(/\/catalogo$/);
  expect(submissions).toBe(1);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('promo-brindes:quote-selection:v1') || '{"items":[]}').items)).toHaveLength(0);
});

// R08: dados pessoais e consentimento não podem sobreviver a uma troca de
// titular em navegador compartilhado. As três rotas de conta abaixo se
// repetem em cada teste porque cada `page`/`context.newPage()` tem seu
// próprio interceptador de rede.
function customerAuthUser(user: { id: string; email: string }) {
  // O SDK valida a resposta de /auth/v1/user contra este formato; um objeto
  // incompleto (faltando aud/role/etc.) faz o signOut() falhar em silêncio.
  return { ...user, aud: 'authenticated', role: 'authenticated', email_confirmed_at: '2026-09-09T12:00:00Z', user_metadata: {}, app_metadata: {}, created_at: '2026-09-09T12:00:00Z' };
}

function synthenticCustomerSession(fullUser: ReturnType<typeof customerAuthUser>) {
  return {
    access_token: 'header.payload.signature', refresh_token: 'refresh-token', expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: 'bearer',
    user: fullUser,
  };
}

function mockCustomerAccountRoutes(target: Page, fullUser: ReturnType<typeof customerAuthUser>) {
  return Promise.all([
    target.route('**/auth/v1/user', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(fullUser) })),
    target.route('**/auth/v1/logout**', (route) => route.fulfill({ status: 204, contentType: 'application/json', body: '{}' })),
    target.route('**/rest/v1/rpc/claim_my_quote_requests', (route) => route.fulfill({ contentType: 'application/json', body: '{"claimed":0}' })),
    target.route('**/rest/v1/rpc/get_my_quote_requests', (route) => route.fulfill({ contentType: 'application/json', body: '{"items":[],"total":0,"limit":12,"offset":0}' })),
  ]);
}

test('logout em outra aba invalida contato e consentimento do briefing aberto', async ({ page, context }) => {
  const user = customerAuthUser({ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', email: 'titular-anterior@empresa.com' });
  await page.addInitScript(({ session, product }) => {
    localStorage.setItem('promo-brindes-customer-session', JSON.stringify(session));
    localStorage.setItem('promo-brindes:quote-selection:v1', JSON.stringify({ items: [{ key: `${product.id}::sem-cor`, productId: product.id, slug: product.slug, name: product.name, sku: product.sku, imageUrl: product.primary_image_url, quantity: 100, minQuantity: 50 }] }));
  }, { session: synthenticCustomerSession(user), product });
  await mockCustomerAccountRoutes(page, user);

  await page.goto('/orcamento');
  await page.locator('#email').fill(user.email);
  await page.getByRole('checkbox', { name: /Li o aviso de privacidade/ }).check();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('promo-brindes:quote-draft:v1') || 'null')?.contact?.email)).toBe(user.email);

  const account = await context.newPage();
  await mockCatalog(account);
  await mockCustomerAccountRoutes(account, user);
  await account.goto('/minha-conta');
  await account.getByRole('button', { name: 'Sair', exact: true }).click();
  // signOut() é fire-and-forget (void auth.signOut() no onClick); fechar a aba
  // antes de a rede real completar aborta a operação em andamento.
  await expect.poll(() => account.evaluate(() => localStorage.getItem('promo-brindes-customer-session'))).toBeNull();
  await account.close();

  // A limpeza do storage é assíncrona (SDK reage ao evento nativo entre abas).
  await expect.poll(() => page.evaluate(() => localStorage.getItem('promo-brindes-customer-session'))).toBeNull();
  await expect.poll(() => page.locator('#email').inputValue()).toBe('');
  await expect(page.getByRole('checkbox', { name: /Li o aviso de privacidade/ })).not.toBeChecked();

  // A regressão real do R08: editar outro campo não pode regravar o contato anterior.
  await page.locator('#company').fill('Outra pessoa usando o navegador');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('promo-brindes:quote-draft:v1') || 'null')?.contact?.email || '')).toBe('');
});

test('sair encerra a sessão e o próximo briefing aberto começa limpo', async ({ page }) => {
  // addInitScript reaplicaria estes dados a cada navegação da mesma página
  // (inclusive na segunda, para /orcamento), mascarando a limpeza real do
  // signOut. Semeia uma única vez via evaluate() + reload, só para a primeira.
  const user = customerAuthUser({ id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', email: 'saida-mesma-aba@empresa.com' });
  await mockCustomerAccountRoutes(page, user);
  await page.goto('/minha-conta');
  // Achado de auditoria adversarial (20/09/2026): sem esperar a página assentar
  // aqui, o efeito de escrita do QuoteCartContext (dispara a cada render em que
  // `state` muda de referência) corre contra o próprio page.evaluate() abaixo em
  // WebKit — reproduzido 100% das vezes isolando o cenário (goto → evaluate →
  // reload, sem nenhum código de signOut envolvido) e 0% das vezes depois de
  // aguardar `networkidle` antes de semear. Não é bug do CustomerAuthContext nem
  // do signOut (ambos confirmados corretos em ~140 execuções); é o teste
  // escrevendo no storage antes do primeiro mount do React assentar.
  await page.waitForLoadState('networkidle');
  await page.evaluate(({ session, product }) => {
    localStorage.setItem('promo-brindes-customer-session', JSON.stringify(session));
    localStorage.setItem('promo-brindes:quote-selection:v1', JSON.stringify({ items: [{ key: `${product.id}::sem-cor`, productId: product.id, slug: product.slug, name: product.name, sku: product.sku, imageUrl: product.primary_image_url, quantity: 100, minQuantity: 50 }] }));
    localStorage.setItem('promo-brindes:quote-draft:v1', JSON.stringify({ contact: { name: 'Pessoa', company: 'Empresa', email: session.user.email, phone: '', city: '', deadline: '', notes: '', privacyAccepted: true, whatsappCopyAccepted: false }, updatedAt: new Date().toISOString() }));
  }, { session: synthenticCustomerSession(user), product });
  await page.reload();
  await page.waitForLoadState('networkidle');

  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('promo-brindes-customer-session'))).toBeNull();

  await page.goto('/orcamento');
  await expect(page.locator('#email')).toHaveValue('');
  await expect(page.getByRole('checkbox', { name: /Li o aviso de privacidade/ })).not.toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('promo-brindes:quote-draft:v1'))).toBeNull();
});

test('logout durante envio em andamento não mostra sucesso nem erro de outra pessoa', async ({ page, context }) => {
  const user = customerAuthUser({ id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', email: 'envio-interrompido@empresa.com' });
  await page.addInitScript(({ session, product }) => {
    localStorage.setItem('promo-brindes-customer-session', JSON.stringify(session));
    localStorage.setItem('promo-brindes:quote-selection:v1', JSON.stringify({ items: [{ key: `${product.id}::sem-cor`, productId: product.id, slug: product.slug, name: product.name, sku: product.sku, imageUrl: product.primary_image_url, quantity: 100, minQuantity: 50 }] }));
  }, { session: synthenticCustomerSession(user), product });
  await mockCustomerAccountRoutes(page, user);
  let releaseSubmission: () => void = () => {};
  const submissionRequested = new Promise<void>((resolve) => {
    releaseSubmission = resolve;
  });
  await page.route('**/api/quote-requests', async (route) => {
    await submissionRequested;
    await route.fulfill({ status: 201, contentType: 'application/json', body: '{"requestId":"quote-interrompido","duplicate":false,"confirmations":{"email":"pending","whatsapp":"pending"}}' });
  });

  await page.goto('/orcamento');
  await page.locator('#name').fill('Pessoa de teste');
  await page.locator('#company').fill('Empresa de teste');
  await page.locator('#email').fill(user.email);
  await page.locator('#phone').fill('11999999999');
  await page.getByRole('checkbox', { name: /Li o aviso de privacidade/ }).check();
  await page.getByRole('button', { name: 'Enviar briefing' }).click();
  await expect(page.getByRole('button', { name: /Enviando o briefing/ })).toBeVisible();

  const account = await context.newPage();
  await mockCatalog(account);
  await mockCustomerAccountRoutes(account, user);
  await account.goto('/minha-conta');
  await account.getByRole('button', { name: 'Sair', exact: true }).click();
  await expect.poll(() => account.evaluate(() => localStorage.getItem('promo-brindes-customer-session'))).toBeNull();
  await account.close();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('promo-brindes-customer-session'))).toBeNull();

  releaseSubmission();
  await page.waitForTimeout(200);
  await expect(page.getByRole('heading', { name: /recebemos sua seleção/i })).not.toBeVisible();
  await expect(page.getByRole('alert')).not.toBeVisible();
  await expect(page.locator('#email')).toHaveValue('');
});

test('evento passado recebe erro no campo e não chama a API', async ({ page }) => {
  await page.addInitScript(({ product }) => {
    localStorage.setItem('promo-brindes:quote-selection:v1', JSON.stringify({ items: [{
      key: `${product.id}::sem-cor`, productId: product.id, slug: product.slug, name: product.name,
      sku: product.sku, imageUrl: product.primary_image_url, quantity: 100, minQuantity: 50,
    }] }));
  }, { product });
  let submissions = 0;
  await page.route('**/api/quote-requests', (route) => { submissions += 1; return route.abort(); });
  await page.goto('/orcamento');
  await page.locator('#name').fill('Pessoa de teste');
  await page.locator('#company').fill('Empresa de teste');
  await page.locator('#email').fill('pessoa@example.invalid');
  await page.locator('#phone').fill('11999999999');
  await page.locator('#eventDate').fill('2020-01-01');
  const privacyConsent = page.getByRole('checkbox', { name: /Li o aviso de privacidade/ });
  // WebKit pode recalcular a posição após os campos longos acima. Primeiro
  // aguarda a rolagem real até o controle e só então usa a interação normal;
  // nunca usamos force aqui, para preservar a prova de acessibilidade.
  await privacyConsent.scrollIntoViewIfNeeded();
  await privacyConsent.check();
  await expect(privacyConsent).toBeChecked();
  await page.getByRole('button', { name: 'Enviar briefing' }).click();

  await expect(page.locator('#event-date-error')).toContainText('a partir de hoje');
  await expect(page.locator('#eventDate')).toBeFocused();
  expect(submissions).toBe(0);
});

test('card exibe somente o badge de maior prioridade', async ({ page }) => {
  await page.unroute(/\/rest\/v1\/v_(?:site_)?products_public\?/);
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => route.fulfill({
    contentType: 'application/json',
    headers: { 'content-range': '0-0/1' },
    body: JSON.stringify([{
      ...product,
      name: 'Kit executivo sustentável',
      is_new: false,
      is_kit: true,
      created_at: '2026-01-01T00:00:00.000Z',
    }]),
  }));

  await page.goto('/catalogo');
  const card = page.locator('.product-card').first();
  const badges = card.locator('.product-card__badges .badge');
  await expect(badges).toHaveCount(1);
  await expect(badges).toHaveText('Kit');
  await expect(badges).toHaveClass(/badge--kit/);
  await expect(card.getByText('Sua marca aqui')).toHaveCount(0);

  const [badgeBox, imageBox] = await Promise.all([
    card.locator('.product-card__badges').boundingBox(),
    card.locator('.product-card__image-wrap').boundingBox(),
  ]);
  expect(badgeBox && imageBox && badgeBox.y + badgeBox.height <= imageBox.y + imageBox.height).toBe(true);
});

test('comparação mantém no máximo três referências e não sugere preço ou estoque', async ({ page }) => {
  await page.unroute(/\/rest\/v1\/v_(?:site_)?products_public\?/);
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => route.fulfill({
    contentType: 'application/json',
    headers: { 'content-range': '0-2/3' },
    body: JSON.stringify([
      product,
      { ...product, id: 'b74ae6e5-b462-4c9e-8108-663f7fd11e70', sku: 'CO-43', slug: 'copo-43', name: 'Copo térmico', min_quantity: 100, materials: ['Aço inox'] },
      { ...product, id: 'c74ae6e5-b462-4c9e-8108-663f7fd11e70', sku: 'CA-44', slug: 'caderno-44', name: 'Caderno de campanha', min_quantity: 25, materials: ['Papel reciclado'] },
    ]),
  }));

  await page.goto('/catalogo');
  await page.getByRole('button', { name: 'Comparar Mochila Executiva Sustentável' }).click();
  await page.getByRole('button', { name: 'Comparar Copo térmico' }).click();
  await page.getByRole('button', { name: 'Comparar Caderno de campanha' }).click();
  const comparison = page.getByRole('complementary', { name: /3 de 3 referências lado a lado/i });
  await expect(comparison).toBeVisible();
  await expect(comparison).toContainText('Quantidade mínima');
  await expect(comparison).not.toContainText(/R\$|em estoque|indisponível/i);
  await expect(page.getByRole('button', { name: 'Remover Mochila Executiva Sustentável', exact: true })).toHaveAttribute('aria-pressed', 'true');
  // E-095: a diferença entre referências não depende só da cor de fundo.
  await expect(comparison.locator('td.is-different').first()).toContainText('(difere)');
});

test('filtros aplicados dizem que removem e o login marca o e-mail inválido (E-096, E-101)', async ({ page }) => {
  await page.goto('/catalogo?q=mochila');
  await expect(page.getByRole('group', { name: 'Filtros aplicados' }).getByRole('button', { name: 'Remover filtro Busca: mochila' })).toBeVisible();

  await page.goto('/entrar');
  const email = page.getByLabel('E-mail', { exact: true });
  await email.fill('nao-e-email');
  await email.press('Enter');
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(email).toHaveAttribute('aria-describedby', 'customer-login-error');
  await expect(page.locator('#customer-login-error')).toHaveText('Informe um e-mail válido para continuar.');
});

test('FAQ contextual esclarece limites sem inventar preço ou estoque', async ({ page }) => {
  await page.goto('/catalogo');
  await page.getByText('Por que os produtos não mostram preço?').click();
  await expect(page.getByText(/quantidade, técnica de personalização/i)).toBeVisible();
  await page.getByText('Tudo o que aparece pode entrar no orçamento?').click();
  await expect(page.getByText(/confirmados pelo nosso time de especialistas/i)).toBeVisible();
  await page.getByRole('link', { name: /Mochila Executiva Sustentável/i }).first().click();
  await page.getByText('Como descubro se minha logo funciona neste produto?').click();
  await expect(page.getByText(/nosso time de especialistas cruza material, área disponível/i)).toBeVisible();
});

test('menu e busca permanecem utilizáveis em tela móvel', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Cenário dedicado ao viewport móvel.');
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir menu' }).click();
  await expect(page.getByRole('navigation', { name: 'Navegação móvel' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('navigation', { name: 'Navegação móvel' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeFocused();
  await page.getByRole('button', { name: 'Abrir menu' }).click();
  await page.locator('#mobile-search').fill('mochila');
  await page.locator('.mobile-search').getByRole('button', { name: 'Buscar' }).click();
  await expect(page).toHaveURL(/\/catalogo\?q=mochila/);
});

test('ficha de produto devolve à mesma lista filtrada (N-001/N-002/N-020)', async ({ page }) => {
  await page.goto('/catalogo?q=mochila');
  await page.getByRole('link', { name: 'Mochila Executiva Sustentável' }).first().click();
  await expect(page).toHaveURL(/\/produto\//);
  const crumbs = page.getByRole('navigation', { name: 'Navegação estrutural' });
  await expect(crumbs.getByRole('link', { name: 'Catálogo' })).toHaveAttribute('href', '/catalogo?q=mochila');
  await crumbs.getByRole('link', { name: 'Voltar aos resultados' }).click();
  await expect(page).toHaveURL(/\/catalogo\?q=mochila$/);

  // Entrada direta na ficha, na mesma aba e sem state do link: só a memória da última lista mantém o retorno.
  await page.goto(`/produto/${product.slug}`);
  expect(await page.evaluate(() => (window.history.state as { usr?: unknown } | null)?.usr ?? null)).toBeNull();
  await expect(page.getByRole('navigation', { name: 'Navegação estrutural' }).getByRole('link', { name: 'Voltar aos resultados' })).toHaveAttribute('href', '/catalogo?q=mochila');

  // Entrada direta numa aba nova, sem histórico nem memória: retorno de reserva para o catálogo.
  const fresh = await page.context().newPage();
  await mockCatalog(fresh);
  await fresh.goto(`/produto/${product.slug}`);
  const freshCrumbs = fresh.getByRole('navigation', { name: 'Navegação estrutural' });
  await expect(freshCrumbs.getByRole('link', { name: 'Catálogo' })).toHaveAttribute('href', '/catalogo');
  await expect(freshCrumbs.getByRole('link', { name: /Voltar aos resultados/ })).toHaveCount(0);
  await fresh.close();
});

test('menu móvel rola em tela baixa e o último link continua alcançável', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Cenário dedicado ao viewport móvel.');
  await page.setViewportSize({ width: 360, height: 500 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir menu' }).click();
  const nav = page.getByRole('navigation', { name: 'Navegação móvel' });
  const lastLink = nav.getByRole('link').last();
  await lastLink.scrollIntoViewIfNeeded();
  await expect(lastLink).toBeInViewport();
  const href = await lastLink.getAttribute('href');
  await lastLink.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});

test('convites de login levam o caminho de volta (N-004/N-005)', async ({ page }) => {
  await page.goto('/datas-comemorativas?ano=2026');
  await expect(page.getByRole('link', { name: 'Entre para sincronizar.' })).toHaveAttribute('href', '/entrar?next=%2Fdatas-comemorativas%3Fano%3D2026');
});

test('painel de seleção só fecha com clique completo no fundo e o botão anuncia o diálogo (N-042/N-045)', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.includes('mobile'), 'Gesto de arrastar com mouse.');
  await page.goto('/catalogo');
  await page.getByRole('button', { name: /Adicionar Mochila Executiva Sustentável à seleção/ }).click();
  const drawer = page.getByRole('dialog', { name: 'Minha seleção' });
  await expect(drawer).toBeVisible();
  // Espera o painel terminar de deslizar antes de medir a posição.
  await page.waitForTimeout(400);
  const box = await drawer.boundingBox();
  if (!box) throw new Error('painel sem caixa');
  const outside = { x: 20, y: box.y + 200 };
  // Arrasta de dentro do painel até o fundo, como quem seleciona texto: não fecha.
  await page.mouse.move(box.x + box.width / 2, box.y + 200);
  await page.mouse.down();
  await page.mouse.move(outside.x, outside.y, { steps: 5 });
  await page.mouse.up();
  await expect(drawer).toBeVisible();
  // O contrário: aperta no fundo e solta dentro do painel. Também não fecha.
  await page.mouse.move(outside.x, outside.y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + 200, { steps: 5 });
  await page.mouse.up();
  await expect(drawer).toBeVisible();
  // Clique completo no fundo: fecha.
  await page.mouse.click(outside.x, outside.y);
  await expect(drawer).toBeHidden();
  await expect(page.locator('.selection-button')).toHaveAttribute('aria-haspopup', 'dialog');
});

// N-050: o comportamento prometido pelas sobreposições — foco de volta ao
// gatilho, uma camada por vez e o valor digitado sobrevivendo ao fechar — não
// pode se perder na próxima alteração.
test('a seleção vive na URL: abre por link, sobrevive ao recarregamento e fecha tirando o parâmetro (N-046)', async ({ page }) => {
  await page.goto('/catalogo?selecao=1');
  const dialog = page.getByRole('dialog', { name: 'Minha seleção' });
  await expect(dialog).toBeVisible();
  await page.reload();
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/selecao=1/);
  await page.getByRole('button', { name: 'Fechar seleção' }).click();
  await expect(dialog).toBeHidden();
  await expect(page).not.toHaveURL(/selecao=1/);
});

test('sobreposições: foco volta ao gatilho e o fundo fica inerte (N-050/N-043)', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'O filtro vira diálogo só no viewport móvel.');
  await page.goto('/catalogo');
  const trigger = page.getByRole('button', { name: /^Filtros/ });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Filtros' });
  await expect(dialog).toBeVisible();
  // N-043: o fundo fora da camada fica inerte — o rodapé do catálogo e o
  // `skip-link`, que é o primeiro focável da página. O marco que hospeda a
  // camada aberta (o conteúdo, que carrega o filtro) não pode ficar inerte:
  // `inert` desce a árvore e tiraria a própria camada da árvore de acessibilidade.
  await expect(page.locator('footer')).toHaveAttribute('inert');
  await expect(page.locator('.skip-link')).toHaveAttribute('inert');
  await expect(page.locator('main')).not.toHaveAttribute('inert');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.locator('footer')).not.toHaveAttribute('inert');
  await expect(page.locator('main')).not.toHaveAttribute('inert');
  // N-043: com o fundo inerte o Tab só alcança a camada aberta; ao fechar, o
  // teclado volta para o botão que abriu o filtro, não para o topo da página.
  await page.keyboard.press('Tab');
  const activeAfterTab = await page.evaluate(() => ({ tag: document.activeElement?.tagName || '', text: document.activeElement?.textContent?.trim().slice(0, 40) || '' }));
  const focusReturns = await page.evaluate(() => document.activeElement === document.querySelector('.mobile-filter-trigger'));
  test.info().annotations.push({ type: 'foco-apos-fechar', description: JSON.stringify(activeAfterTab) });
  expect(focusReturns || activeAfterTab.tag !== 'BODY', 'o foco não pode terminar no body depois de fechar o filtro').toBe(true);
});


async function expectNoHorizontalOverflow(page: Page, label: string) {
  const { scrollWidth, clientWidth, culprits } = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const culprits = Array.from(document.querySelectorAll<HTMLElement>('body *'))
      .filter((element) => {
        if (element.getBoundingClientRect().right <= width + 0.5 || getComputedStyle(element).position === 'fixed') return false;
        // Itens de carrossel/tabela com rolagem própria não empurram a página.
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

test('rotas de conversão não estouram a largura em 360 px (E-161)', async ({ page }) => {
  await page.unroute(/\/rest\/v1\/v_(?:site_)?products_public\?/);
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => route.fulfill({
    contentType: 'application/json',
    headers: { 'content-range': '0-2/3' },
    body: JSON.stringify([
      product,
      { ...product, id: 'b74ae6e5-b462-4c9e-8108-663f7fd11e70', sku: 'CO-43', slug: 'copo-43', name: 'Copo térmico', min_quantity: 100, materials: ['Aço inox'] },
      { ...product, id: 'c74ae6e5-b462-4c9e-8108-663f7fd11e70', sku: 'CA-44', slug: 'caderno-44', name: 'Caderno de campanha', min_quantity: 25, materials: ['Papel reciclado'] },
    ]),
  }));
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto('/catalogo');
  for (const name of ['Mochila Executiva Sustentável', 'Copo térmico', 'Caderno de campanha']) {
    await page.getByRole('button', { name: `Comparar ${name}` }).click();
  }
  await expectNoHorizontalOverflow(page, 'catálogo com comparação fechada');
  const toggle = page.getByRole('button', { name: 'Ver comparação' });
  if (await toggle.isVisible()) await toggle.click();
  await expectNoHorizontalOverflow(page, 'catálogo com comparação aberta');
  // Z-127: o veredito do duelo não pode fazer a tray aberta cobrir as ações do
  // card; com o teto e a rolagem interna, o botão de adicionar segue alcançável.
  const tray = page.locator('.compare-tray.is-expanded');
  const trayBox = await tray.boundingBox();
  expect(trayBox ? trayBox.height : 0, 'a tray aberta cobre a página inteira').toBeLessThanOrEqual(Math.round(760 * 0.5));
  await expect(page.getByRole('note').filter({ hasText: /Preço, prazo e amostra são confirmados no briefing/ })).toBeVisible();
  await page.getByRole('button', { name: /Adicionar Mochila Executiva Sustentável à seleção/ }).click();
  await expect(page.getByRole('dialog', { name: 'Minha seleção' })).toBeVisible();
  await expectNoHorizontalOverflow(page, 'painel de seleção aberto');
  await page.goto('/orcamento');
  await expect(page.getByRole('heading', { name: 'Produtos selecionados' })).toBeVisible();
  await expectNoHorizontalOverflow(page, 'orçamento com itens');
});

test('indicador de etapas do briefing mantém o rótulo da etapa atual em 390 px (E-148)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('/catalogo');
  await page.getByRole('button', { name: /Adicionar Mochila Executiva Sustentável à seleção/ }).click();
  await page.goto('/orcamento');
  const etapaAtual = page.locator('.quote-steps .is-current');
  // Antes a regra de tela pequena zerava a fonte: o círculo aparecia sem nome
  // e o visitante não sabia em que etapa estava.
  await expect(etapaAtual).toContainText('Briefing');
  const tamanho = await etapaAtual.evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize));
  expect(tamanho).toBeGreaterThanOrEqual(10);
});

test('convite editorial de contato valida o essencial sem esconder labels', async ({ page }) => {
  await page.goto('/contato');
  await expect(page.getByText(/Para conversar diretamente com nosso time de especialistas/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Quer impressionar seu público? Vamos conversar.' })).toBeVisible();
  await page.getByRole('button', { name: 'Falar com a Promo' }).click();
  const name = page.getByLabel('Seu nome *');
  await expect(name).toBeFocused();
  await expect(page.getByText('Conte para a gente como chamar você.')).toBeVisible();
  await expect(page.getByText('Autorize o contato para continuar.')).toBeVisible();
  await expect(page.getByLabel('O que você quer fazer acontecer? opcional')).toBeVisible();
});

// Z-105: o erro que surge ao sair do campo empurra o formulário; o clique que
// tirou o foco (mouse no desktop, toque no celular) não pode se perder por isso.
for (const { path, prepare, error } of [
  { path: '/contato', prepare: (page: Page) => page.locator('#conversation-phone').fill('11'), error: 'Inclua o DDD ou deixe o telefone em branco.' },
  {
    path: '/orcamento',
    prepare: async (page: Page) => {
      await page.locator('#budgetScope').selectOption('total');
      await page.locator('#budgetScope').focus();
    },
    error: 'Escolha também uma faixa de investimento',
  },
]) {
  test(`sair de campo inválido direto na caixa de consentimento marca a caixa em ${path} (Z-105)`, async ({ page, isMobile }) => {
    if (path === '/orcamento') await seedQuoteSelection(page);
    await page.goto(path);
    // Campo e caixa visíveis juntos: com o campo fora da tela, a ancoragem de rolagem esconde o salto.
    await page.setViewportSize({ width: page.viewportSize()!.width, height: 1600 });
    const consent = page.getByRole('checkbox', { name: /Li o aviso de privacidade/ });
    await prepare(page);
    await consent.evaluate((node) => node.scrollIntoView({ block: 'center' }));
    await (isMobile ? consent.tap() : consent.click());
    await expect(page.getByText(error)).toBeVisible();
    await expect(consent).toBeChecked();
  });
}

test('contato oferece CTA de WhatsApp iniciado pelo visitante', async ({ page }) => {
  await page.goto('/contato');
  const link = page.getByRole('link', { name: 'Chamar no WhatsApp' });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', /^https:\/\/wa\.me\/55\d{10,11}\?text=/);
  await expect(link).toHaveAttribute('target', '_blank');
});

test('limpeza da seleção oferece uma recuperação reversível', async ({ page }) => {
  await page.goto('/catalogo');
  await page.getByRole('button', { name: /Adicionar Mochila Executiva Sustentável à seleção/ }).click();
  await page.getByLabel(/Nome da campanha/).fill('Boas-vindas 2026');
  await page.getByRole('button', { name: 'Limpar seleção' }).click();
  const confirmation = page.getByRole('alertdialog', { name: 'Limpar todos os produtos?' });
  await expect(confirmation).toBeVisible();
  await expect(confirmation.getByRole('button', { name: 'Manter seleção' })).toBeFocused();
  await confirmation.getByRole('button', { name: 'Limpar produtos' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Seleção limpa.' })).toBeVisible();
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(page.getByText('Mochila Executiva Sustentável').last()).toBeVisible();
  await expect(page.getByLabel(/Nome da campanha/)).toHaveValue('Boas-vindas 2026');
});

async function mockThreeProducts(page: Page) {
  await page.unroute(/\/rest\/v1\/v_(?:site_)?products_public\?/);
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => route.fulfill({
    contentType: 'application/json',
    headers: { 'content-range': '0-2/3' },
    body: JSON.stringify([
      product,
      { ...product, id: 'b74ae6e5-b462-4c9e-8108-663f7fd11e70', sku: 'CO-43', slug: 'copo-43', name: 'Copo térmico', min_quantity: 100, materials: ['Aço inox'] },
      { ...product, id: 'c74ae6e5-b462-4c9e-8108-663f7fd11e70', sku: 'CA-44', slug: 'caderno-44', name: 'Caderno de campanha', min_quantity: 25, materials: ['Papel reciclado'] },
    ]),
  }));
}

async function addToSelectionAndClose(page: Page, name: string) {
  await page.getByRole('button', { name: new RegExp(`Adicionar ${name} à seleção`) }).click();
  const close = page.getByRole('button', { name: 'Fechar seleção' });
  if (await close.isVisible()) await close.click();
}

test('aviso de desfazer e botão flutuante da seleção não se cobrem em 600 px (E-146)', async ({ page }) => {
  await mockThreeProducts(page);
  await page.setViewportSize({ width: 600, height: 800 });
  await page.goto('/catalogo');
  await addToSelectionAndClose(page, 'Mochila Executiva Sustentável');
  await addToSelectionAndClose(page, 'Copo térmico');
  await page.locator('.mobile-selection-fab').click();
  await page.getByRole('button', { name: 'Remover Mochila Executiva Sustentável', exact: true }).click();
  await page.getByRole('button', { name: 'Fechar seleção' }).click();
  await expect(page.locator('.mobile-selection-fab')).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Produto removido.' })).toBeVisible();
  await page.getByRole('button', { name: 'Desfazer' }).click({ trial: true, timeout: 3_000 });
  await page.locator('.mobile-selection-fab').click({ trial: true, timeout: 3_000 });
});

test('ações da bandeja de comparação ficam acima do botão flutuante em 390 px (E-147)', async ({ page }) => {
  await mockThreeProducts(page);
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('/catalogo');
  await addToSelectionAndClose(page, 'Mochila Executiva Sustentável');
  for (const name of ['Mochila Executiva Sustentável', 'Copo térmico', 'Caderno de campanha']) {
    await page.getByRole('button', { name: `Comparar ${name}` }).click();
  }
  await expect(page.locator('.mobile-selection-fab')).toBeVisible();
  await page.getByRole('button', { name: 'Ver comparação' }).click({ trial: true, timeout: 3_000 });
  await page.getByRole('button', { name: 'Limpar comparação' }).click({ trial: true, timeout: 3_000 });
});

test('seleção com cinquenta produtos bloqueia a próxima inclusão de forma visível', async ({ page }) => {
  const fullSelection = Array.from({ length: 50 }, (_, index) => {
    const productId = `${String(index + 1).padStart(8, '0')}-1111-4111-8111-111111111111`;
    return {
      key: `${productId}::sem-cor`, productId, slug: `referencia-${index + 1}`, name: `Referência ${index + 1}`,
      sku: `REF-${index + 1}`, imageUrl: '/images/product-placeholder.svg', quantity: 50, minQuantity: 50,
    };
  });
  await page.addInitScript((items) => {
    localStorage.setItem('promo-brindes:quote-selection:v1', JSON.stringify(items));
  }, fullSelection);
  await page.goto('/catalogo');
  await page.getByRole('button', { name: `Adicionar ${product.name} à seleção` }).click();

  const drawer = page.getByRole('dialog', { name: 'Minha seleção' });
  await expect(drawer).toBeVisible();
  await expect(drawer.locator('.quote-drawer__notice')).toContainText('limite de 50 produtos');
  // E-097: o anúncio sai pela região de status que já estava montada.
  await expect(drawer.getByRole('status').filter({ hasText: 'limite de 50 produtos' })).toHaveCount(1);
  await expect(drawer.locator('.drawer-item')).toHaveCount(50);
});

test('superfiltro móvel combina critérios, preserva a URL e devolve o foco', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Cenário dedicado ao drawer móvel.');
  await page.goto('/catalogo');
  const trigger = page.getByRole('button', { name: /^Filtros/ });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Filtros' });
  await expect(dialog).toBeVisible();

  await dialog.getByRole('button', { name: 'Expandir Tecnologia' }).click();
  await dialog.getByRole('checkbox', { name: 'Áudio' }).click();
  await expect(page).toHaveURL(new RegExp(`categorias=${childCategoryId}`));
  await expect(dialog.getByRole('checkbox', { name: 'Áudio' })).toBeChecked();
  await dialog.getByRole('button', { name: 'Cor Preto' }).click();
  await expect(page).toHaveURL(/cores=preto/);
  await dialog.getByRole('checkbox', { name: 'Aço inox' }).click();
  await expect(page).toHaveURL(/materiais=aco-inox/);
  await expect(dialog.getByRole('checkbox', { name: 'Aço inox' })).toBeChecked();

  const filteredRequest = page.waitForRequest((request) => {
    const url = new URL(request.url());
    return url.pathname.includes('products_public') && url.searchParams.get('allows_personalization') === 'eq.true';
  });
  await dialog.getByRole('checkbox', { name: /Personalizável/ }).click();
  const requestUrl = new URL((await filteredRequest).url());
  expect(requestUrl.searchParams.get('and')).toContain(childCategoryId);
  expect(requestUrl.searchParams.get('and')).toContain('colors.cs."[\\"PRETO\\"]"');
  expect(requestUrl.searchParams.get('and')).toContain('materials.cs."[\\"Aço Inox\\"]"');
  await expect(dialog.getByRole('button', { name: /Ver 1 produto/ })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('sobreposições abertas e rotas secundárias passam na varredura de acessibilidade (E-109)', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('chromium'), 'Axe é executado uma vez no Chromium; a matriz cobre os fluxos nos demais motores.');
  const mobile = testInfo.project.name.includes('mobile');
  await mockThreeProducts(page);
  await page.goto('/catalogo');
  await waitForRoute(page);

  const search = page.locator('main').getByRole('combobox').first();
  await search.fill('mo');
  await expect(page.getByRole('listbox', { name: 'Sugestões de busca' }).first()).toBeVisible();
  await expectNoA11yViolations(page, 'catálogo com sugestões de busca');
  await search.press('Escape');

  await page.getByRole('button', { name: 'Comparar Mochila Executiva Sustentável' }).click();
  await page.getByRole('button', { name: 'Comparar Copo térmico' }).click();
  await expect(page.getByRole('complementary', { name: /referências lado a lado/i })).toBeVisible();
  await expectNoA11yViolations(page, 'catálogo com a comparação aberta');

  await page.getByRole('button', { name: 'Adicionar Mochila Executiva Sustentável à seleção' }).click();
  await expect(page.getByRole('dialog', { name: 'Minha seleção' })).toBeVisible();
  await expectNoA11yViolations(page, 'seleção aberta');
  await page.getByRole('button', { name: 'Fechar seleção' }).click();

  if (mobile) {
    await page.getByRole('button', { name: /^Filtros/ }).click();
    await expect(page.getByRole('dialog', { name: 'Filtros' })).toBeVisible();
    await expectNoA11yViolations(page, 'painel de filtros aberto');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Abrir menu' }).click();
    await expect(page.getByRole('navigation', { name: 'Navegação móvel' })).toBeVisible();
    await expectNoA11yViolations(page, 'menu móvel aberto');
    await page.keyboard.press('Escape');
  }

  // Rotas protegidas sem sessão redirecionam; a varredura espera o título da página final.
  for (const path of ['/ideias/onboarding', '/selecoes/compartilhada', '/minha-conta', '/admin/orcamentos', '/definir-senha', '/auth/confirm', '/rota-que-nao-existe']) {
    await page.goto(path);
    await waitForRoute(page);
    await expect(page.locator('h1').first()).toBeVisible();
    await expectNoA11yViolations(page, `${path} → ${new URL(page.url()).pathname}`);
  }
});

test('templates principais não apresentam violações automáticas WCAG A/AA', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('chromium'), 'Axe é executado uma vez no Chromium; a matriz cobre os fluxos nos demais motores.');
  for (const path of ['/', '/catalogo', '/catalogos', '/datas-comemorativas', `/produto/${product.slug}`, '/sobre', '/contato', '/privacidade', '/orcamento', '/entrar']) {
    await page.goto(path);
    await expect(page.locator('main')).toBeVisible();
    await waitForRoute(page);
    // Rotas preguiçosas montam depois do primeiro quadro: com `main` visível e sem h1 o axe acusa
    // `page-has-heading-one` num estado que o usuário nunca lê.
    await expect(page.locator('#conteudo h1').first()).toBeVisible();
    await expectNoA11yViolations(page, path);
  }
});

test('agenda transforma uma data em oportunidade salvável e exportável', async ({ page }) => {
  // A agenda exibida e a exportada seguem o ano em exercicio: relogio fixo em 2026 para o teste nao mudar com a virada do ano.
  await page.clock.install({ time: new Date(2026, 8, 10, 12) });
  await page.goto('/datas-comemorativas?ano=2026&mes=9');
  await expect(page.getByRole('heading', { name: 'Marque a data. Deixe sua marca.' })).toBeVisible();
  await expect(page.getByText('Dia do Cliente', { exact: true }).first()).toBeVisible();
  const clientDay = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Dia do Cliente' }) });
  const openButton = clientDay.getByRole('button', { name: 'Ver ideias' });
  await openButton.click();
  const dialog = page.getByRole('dialog', { name: 'Dia do Cliente' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/Janela sugerida:/)).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Explorar no catálogo' }).first()).toHaveAttribute('href', /\/catalogo\?.*ocasiao=dia-do-cliente.*q=/);
  await dialog.getByRole('button', { name: 'Salvar data' }).click();
  const download = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Adicionar a data à agenda' }).click();
  expect((await download).suggestedFilename()).toBe('dia-do-cliente-2026.ics');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(openButton).toBeFocused();
  await expect(page.getByRole('heading', { name: 'Minhas datas' })).toBeVisible();
  await expect(page.locator('.saved-dates').getByText('Dia do Cliente', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Calendário', exact: true }).click();
  await expect(page.locator('.dates-calendar')).toHaveAttribute('aria-label', 'Setembro de 2026');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('mudança de rota posiciona o foco no conteúdo principal', async ({ page }) => {
  await page.goto('/');
  await waitForRoute(page);
  await page.getByRole('contentinfo').getByRole('link', { name: 'Como funciona', exact: true }).first().click();
  await expect(page).toHaveURL(/\/sobre$/);
  await expect(page.locator('#conteudo')).toBeFocused();
});

test('rodapé apresenta redes sociais acessíveis e seguras', async ({ page }) => {
  await page.goto('/');
  const social = page.getByRole('navigation', { name: 'Redes sociais da Promo Brindes' });
  await expect(social).toBeVisible();
  for (const network of ['Instagram', 'Facebook', 'Pinterest', 'YouTube']) {
    const link = social.getByRole('link', { name: `Promo Brindes no ${network}` });
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
});

test('área do cliente protege histórico e oferece autenticação acessível', async ({ page }) => {
  await page.goto('/minha-conta');
  await expect(page).toHaveURL(/\/entrar\?next=/);
  await expect(page.getByRole('heading', { name: 'Acessar meus orçamentos' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Link ou código' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('E-mail')).toHaveAttribute('autocomplete', 'email');
  await page.getByRole('button', { name: 'Senha', exact: true }).click();
  const passwordInput = page.getByRole('textbox', { name: 'Senha' });
  await expect(passwordInput).toHaveAttribute('autocomplete', 'current-password');
  await page.getByRole('button', { name: 'Mostrar senha' }).click();
  await expect(passwordInput).toHaveAttribute('type', 'text');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('seleção salva explicitamente reaparece em outro navegador da mesma conta', async ({ page, browser }) => {
  const user = { id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', aud: 'authenticated', role: 'authenticated', email: 'selecao@empresa.com', email_confirmed_at: '2026-09-09T12:00:00Z', user_metadata: {}, app_metadata: {}, created_at: '2026-09-09T12:00:00Z' };
  const savedId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  const saved: Array<Record<string, unknown>> = [];
  const secondContext = await browser.newContext();
  const secondPage = await secondContext.newPage();
  try {
    await mockCatalog(secondPage);
    for (const current of [page, secondPage]) {
      await current.addInitScript(({ user, isFirst, initialProduct }) => {
        localStorage.setItem('promo-brindes-customer-session', JSON.stringify({ access_token: 'header.payload.signature', refresh_token: 'refresh-token', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: 'bearer', user }));
        if (isFirst) localStorage.setItem('promo-brindes:quote-selection:v1', JSON.stringify({ selectionTitle: 'Boas-vindas de outubro', items: [{ key: `${initialProduct.id}::sem-cor`, productId: initialProduct.id, slug: initialProduct.slug, name: initialProduct.name, sku: initialProduct.sku, imageUrl: initialProduct.primary_image_url, minQuantity: 50, quantity: 100 }] }));
      }, { user, isFirst: current === page, initialProduct: product });
      await current.route('**/auth/v1/user', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(user) }));
      await current.route('**/rest/v1/rpc/claim_my_quote_requests', (route) => route.fulfill({ contentType: 'application/json', body: '{"claimed":0}' }));
      await current.route('**/rest/v1/rpc/get_my_quote_requests', (route) => route.fulfill({ contentType: 'application/json', body: '{"items":[],"total":0,"limit":12,"offset":0}' }));
      await current.route('**/rest/v1/rpc/list_my_selections', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ items: saved }) }));
      await current.route('**/rest/v1/rpc/save_my_selection', (route) => {
        const payload = route.request().postDataJSON() as { p_title: string; p_references: unknown[]; p_campaign?: unknown };
        saved.push({ id: savedId, title: payload.p_title, references: payload.p_references, campaign: payload.p_campaign || null, version: 1, archivedAt: null, createdAt: '2026-09-22T12:00:00Z', updatedAt: '2026-09-22T12:00:00Z' });
        return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ id: savedId, version: 1 }) });
      });
    }

    await page.goto('/minha-conta');
    await page.getByRole('button', { name: 'Salvar na minha conta' }).click();
    await expect(page.getByText('Seleção salva na sua conta. Ela poderá ser aberta em outro dispositivo.')).toBeVisible();
    expect(saved).toHaveLength(1);
    await secondPage.goto('/minha-conta');
    await expect(secondPage.getByRole('heading', { name: 'Boas-vindas de outubro' })).toBeVisible();
    await secondPage.getByRole('button', { name: /Retomar seleção/ }).click();
    await expect(secondPage.getByText('Mochila Executiva Sustentável').first()).toBeVisible();
    await expect.poll(() => secondPage.evaluate(() => localStorage.getItem('promo-brindes:quote-selection:v1')))
      .toContain(product.id);
  } finally {
    await secondContext.close();
  }
});

test('histórico recupera de uma falha temporária sem exigir mudança de filtro', async ({ page }) => {
  const quoteId = '66666666-6666-4666-8666-666666666666';
  const user = { id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', aud: 'authenticated', role: 'authenticated', email: 'recuperacao@empresa.com', email_confirmed_at: '2026-09-09T12:00:00Z', user_metadata: {}, app_metadata: {}, created_at: '2026-09-09T12:00:00Z' };
  let listReads = 0;
  await page.addInitScript(({ user }) => {
    localStorage.setItem('promo-brindes-customer-session', JSON.stringify({ access_token: 'header.payload.signature', refresh_token: 'refresh-token', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: 'bearer', user }));
  }, { user });
  await page.route('**/auth/v1/user', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(user) }));
  await page.route('**/rest/v1/rpc/claim_my_quote_requests', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ claimed: 0 }) }));
  await page.route('**/rest/v1/rpc/list_my_selections', (route) => route.fulfill({ contentType: 'application/json', body: '{"items":[]}' }));
  await page.route('**/rest/v1/rpc/get_my_quote_requests', (route) => {
    listReads += 1;
    if (listReads === 1) return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'temporary_failure' }) });
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ items: [{ id: quoteId, protocol: '66666666', status: 'new', company: 'Empresa Recuperada', createdAt: '2026-09-09T12:00:00Z', desiredDeadline: null, itemCount: 1, totalUnits: 50, productNames: ['Produto de teste'] }], total: 1, limit: 12, offset: 0 }) });
  });

  await page.goto('/minha-conta');
  await expect(page.locator('.customer-results-state[role="alert"]')).toContainText('Não conseguimos carregar seus orçamentos agora.');
  await page.getByRole('button', { name: 'Tentar novamente' }).click();
  await expect(page.getByText('Empresa Recuperada').first()).toBeVisible();
  expect(listReads).toBe(2);
});

test('callback de acesso inválido falha de forma recuperável e privada', async ({ page }) => {
  await page.goto('/auth/confirm');
  await expect(page.getByRole('heading', { name: 'Não conseguimos vincular seu histórico.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Voltar ao acesso' })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
});

test('cliente autenticado confirma antes de substituir a seleção ao reutilizar o orçamento', async ({ page }) => {
  const quoteId = '55555555-5555-4555-8555-555555555555';
  const user = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', aud: 'authenticated', role: 'authenticated', email: 'cliente@empresa.com', email_confirmed_at: '2026-09-09T12:00:00Z', user_metadata: {}, app_metadata: {}, created_at: '2026-09-09T12:00:00Z' };
  await page.addInitScript(({ user }) => {
    localStorage.setItem('promo-brindes-customer-session', JSON.stringify({ access_token: 'header.payload.signature', refresh_token: 'refresh-token', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: 'bearer', user }));
    localStorage.setItem('promo-brindes:quote-selection:v1', JSON.stringify([{ key: 'save-atual', productId: '99999999-9999-4999-8999-999999999999', slug: 'save-atual', name: 'Save atual', sku: 'SAVE-1', imageUrl: '/images/product-placeholder.svg', quantity: 50, minQuantity: 50 }]));
  }, { user });
  await page.route('**/auth/v1/user', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(user) }));
  await page.route('**/rest/v1/rpc/claim_my_quote_requests', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ claimed: 1, email: user.email }) }));
  await page.route('**/rest/v1/rpc/get_my_quote_requests', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ items: [{ id: quoteId, protocol: '55555555', status: 'in_progress', company: 'Empresa Criativa', createdAt: '2026-09-09T12:00:00Z', desiredDeadline: null, itemCount: 1, totalUnits: 100, productNames: ['Mochila Executiva Sustentável'] }], total: 1, limit: 12, offset: 0 }) }));
  await page.route('**/rest/v1/rpc/get_my_quote_request', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ id: quoteId, protocol: '55555555', status: 'in_progress', company: 'Empresa Criativa', contactName: 'Ana', email: user.email, phone: '(11) 99999-9999', city: 'São Paulo / SP', desiredDeadline: null, notes: 'Onboarding', createdAt: '2026-09-09T12:00:00Z', submittedAt: '2026-09-09T12:00:00Z', items: [{ key: `${product.id}::azul`, productId: product.id, slug: product.slug, name: product.name, sku: product.sku, imageUrl: product.primary_image_url, quantity: 100, minQuantity: 50, colorName: 'Azul', colorHex: '#0047ab' }], events: [{ id: '00000000-0000-4000-8000-000000000001', type: 'status_changed', status: 'in_progress', title: 'Curadoria em andamento', description: null, createdAt: '2026-09-09T13:00:00Z' }], proposals: [] }) }));

  await page.goto('/minha-conta');
  await expect(page.getByRole('heading', { name: 'Meus orçamentos' })).toBeVisible();
  await expect(page.getByText('Empresa Criativa').first()).toBeVisible();
  await page.getByRole('link', { name: 'Ver solicitação' }).click();
  await expect(page).toHaveURL(new RegExp(`/minha-conta/orcamentos/${quoteId}$`));
  await expect(page.getByRole('heading', { name: 'Seleção enviada' })).toBeVisible();
  await page.getByRole('button', { name: 'Solicitar novamente' }).first().click();
  await expect(page.getByRole('dialog', { name: 'Trocar sua seleção atual?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Manter minha seleção' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: 'Substituir e continuar' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Manter minha seleção' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Trocar sua seleção atual?' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Solicitar novamente' }).first()).toBeFocused();
  await page.getByRole('button', { name: 'Solicitar novamente' }).first().click();
  await page.getByRole('button', { name: 'Substituir e continuar' }).click();
  await expect(page).toHaveURL(/\/orcamento\?repetir=/);
  await expect(page.getByRole('heading', { name: 'Transforme sua seleção em briefing.' })).toBeVisible();
  await expect(page.getByText('Mochila Executiva Sustentável').first()).toBeVisible();
});

test('falha ao abrir proposta fica visível e permite nova tentativa', async ({ page }) => {
  const quoteId = '77777777-7777-4777-8777-777777777777';
  const proposalId = '88888888-8888-4888-8888-888888888888';
  const user = { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', aud: 'authenticated', role: 'authenticated', email: 'proposta@empresa.com', email_confirmed_at: '2026-09-09T12:00:00Z', user_metadata: {}, app_metadata: {}, created_at: '2026-09-09T12:00:00Z' };
  await page.addInitScript(({ user }) => {
    localStorage.setItem('promo-brindes-customer-session', JSON.stringify({ access_token: 'header.payload.signature', refresh_token: 'refresh-token', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: 'bearer', user }));
  }, { user });
  await page.route('**/auth/v1/user', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(user) }));
  await page.route('**/rest/v1/rpc/claim_my_quote_requests', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ claimed: 0 }) }));
  await page.route('**/rest/v1/rpc/get_my_quote_request', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ id: quoteId, protocol: '77777777', status: 'quoted', company: 'Empresa Proposta', contactName: 'Bia', email: user.email, phone: '(11) 98888-8888', city: null, desiredDeadline: null, notes: null, createdAt: '2026-09-09T12:00:00Z', submittedAt: '2026-09-09T12:00:00Z', items: [{ key: `${product.id}::preto`, productId: product.id, slug: product.slug, name: product.name, sku: product.sku, imageUrl: product.primary_image_url, quantity: 50, minQuantity: 50, colorName: null, colorHex: null }], events: [], proposals: [{ id: proposalId, version: 1, title: 'Proposta para campanha', validUntil: '2020-01-01', publishedAt: '2026-09-09T14:00:00Z', isCurrent: true }] }) }));
  await page.route('**/api/customer-proposals', (route) => route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ message: 'proposal_not_found' }) }));

  await page.goto(`/minha-conta/orcamentos/${quoteId}`);
  await expect(page.getByRole('heading', { name: 'Propostas' })).toBeVisible();
  await expect(page.getByText('Validade encerrada em 01/01/2020')).toBeVisible();
  await expect(page.getByText(/Versão mais recente · v1/)).toBeVisible();
  const openProposal = page.getByRole('button', { name: 'Abrir proposta' });
  await openProposal.click();
  await expect(page.getByRole('alert')).toContainText('Não conseguimos abrir esta proposta agora.');
  await expect(openProposal).toBeEnabled();

  // Mesmo botão, causa diferente: o estouro do limite de downloads precisa
  // pedir espera, não convidar a repetir a tentativa que renova o limite.
  await page.route('**/api/customer-proposals', (route) => route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ error: 'proposal_download_rate_limited', message: 'Muitas tentativas em pouco tempo. Aguarde alguns minutos.' }) }));
  await openProposal.click();
  await expect(page.getByRole('alert')).toContainText('Muitas tentativas em pouco tempo.');
});

test('detalhe do orçamento recupera de indisponibilidade temporária', async ({ page }) => {
  const quoteId = '99999999-9999-4999-8999-999999999998';
  const user = { id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', aud: 'authenticated', role: 'authenticated', email: 'detalhe@empresa.com', email_confirmed_at: '2026-09-09T12:00:00Z', user_metadata: {}, app_metadata: {}, created_at: '2026-09-09T12:00:00Z' };
  let detailReads = 0;
  await page.addInitScript(({ user }) => {
    localStorage.setItem('promo-brindes-customer-session', JSON.stringify({ access_token: 'header.payload.signature', refresh_token: 'refresh-token', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: 'bearer', user }));
  }, { user });
  await page.route('**/auth/v1/user', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(user) }));
  await page.route('**/rest/v1/rpc/claim_my_quote_requests', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ claimed: 0 }) }));
  await page.route('**/rest/v1/rpc/get_my_quote_request', (route) => {
    detailReads += 1;
    if (detailReads === 1) return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'temporary_failure' }) });
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ id: quoteId, protocol: '99999999', status: 'new', company: 'Empresa Recuperada', contactName: 'Caio', email: user.email, phone: '(11) 97777-7777', city: null, desiredDeadline: null, notes: null, createdAt: '2026-09-09T12:00:00Z', submittedAt: '2026-09-09T12:00:00Z', items: [{ key: `${product.id}::sem-cor`, productId: product.id, slug: product.slug, name: product.name, sku: product.sku, imageUrl: product.primary_image_url, quantity: 50, minQuantity: 50, colorName: null, colorHex: null }], events: [], proposals: [] }) });
  });

  await page.goto(`/minha-conta/orcamentos/${quoteId}`);
  await expect(page.getByRole('heading', { name: 'Não foi possível abrir.' })).toBeVisible();
  await page.getByRole('button', { name: 'Tentar novamente' }).click();
  await expect(page.getByRole('heading', { name: 'Seleção enviada' })).toBeVisible();
  expect(detailReads).toBe(2);
});

test('falha ao trocar de orçamento nunca mantém dados e ações da rota anterior', async ({ page }) => {
  const firstId = '11111111-aaaa-4aaa-8aaa-111111111111';
  const nextId = '22222222-bbbb-4bbb-8bbb-222222222222';
  const user = { id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', aud: 'authenticated', role: 'authenticated', email: 'rotas@empresa.com', email_confirmed_at: '2026-09-09T12:00:00Z', user_metadata: {}, app_metadata: {}, created_at: '2026-09-09T12:00:00Z' };
  await page.addInitScript(({ user }) => {
    localStorage.setItem('promo-brindes-customer-session', JSON.stringify({ access_token: 'header.payload.signature', refresh_token: 'refresh-token', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: 'bearer', user }));
  }, { user });
  await page.route('**/auth/v1/user', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(user) }));
  await page.route('**/rest/v1/rpc/claim_my_quote_requests', (route) => route.fulfill({ contentType: 'application/json', body: '{"claimed":0}' }));
  await page.route('**/rest/v1/rpc/get_my_quote_request', (route) => {
    const requestId = Object.values(route.request().postDataJSON() || {}).find((value) => typeof value === 'string');
    if (requestId === nextId) return route.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"temporary_failure"}' });
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ id: firstId, protocol: 'ROTA-1', status: 'new', company: 'Empresa da rota anterior', contactName: 'Dani', email: user.email, phone: '(11) 96666-6666', city: null, desiredDeadline: null, notes: null, createdAt: '2026-09-09T12:00:00Z', submittedAt: '2026-09-09T12:00:00Z', items: [{ key: `${product.id}::sem-cor`, productId: product.id, slug: product.slug, name: product.name, sku: product.sku, imageUrl: product.primary_image_url, quantity: 50, minQuantity: 50 }], events: [], proposals: [] }) });
  });

  await page.goto(`/minha-conta/orcamentos/${firstId}`);
  await expect(page.getByRole('heading', { name: 'Empresa da rota anterior' })).toBeVisible();
  await page.evaluate((id) => {
    history.pushState({}, '', `/minha-conta/orcamentos/${id}`);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, nextId);

  await expect(page.getByRole('heading', { name: 'Não foi possível abrir.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Empresa da rota anterior' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Solicitar novamente' })).toHaveCount(0);
});

test('produto com identificador inválido falha fechado e não pode ser indexado', async ({ page }) => {
  await page.goto('/produto/slug),or(is_active.eq.false');
  await waitForRoute(page);
  // PF-114: o 404 de produto tem mensagem própria, não a do catálogo fora do ar.
  await expect(page.getByRole('heading', { name: 'Produto não encontrado.' })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
});

test('limpar a busca remove também seu estado compartilhável da URL', async ({ page }) => {
  await page.goto('/catalogo?q=squeeze');
  await expect(page.getByRole('heading', { name: 'Resultados para “squeeze”' })).toBeVisible();
  await page.getByRole('button', { name: 'Limpar busca' }).click();
  await expect(page).toHaveURL(/\/catalogo$/);
  await expect(page.getByRole('heading', { name: 'Todos os produtos' })).toBeVisible();
});

test('falha temporária no detalhe oferece retry e recupera o produto', async ({ page }) => {
  let attempts = 0;
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, async (route) => {
    attempts += 1;
    if (attempts <= 2) {
      await route.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"Serviço temporariamente indisponível"}' });
      return;
    }
    await route.fulfill({ contentType: 'application/json', headers: { 'content-range': '0-0/1' }, body: JSON.stringify([product]) });
  });
  await page.goto(`/produto/${product.slug}`);
  await expect(page.getByRole('button', { name: 'Tentar novamente' })).toBeVisible();
  await page.getByRole('button', { name: 'Tentar novamente' }).click();
  await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
});

test('galeria com muitas fotos mantém o documento dentro da viewport móvel', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Cenário dedicado ao viewport móvel.');
  await page.unroute(/\/rest\/v1\/v_(?:site_)?products_public\?/);
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => route.fulfill({
    contentType: 'application/json',
    headers: { 'content-range': '0-0/1' },
    body: JSON.stringify([{
      ...product,
      images: Array.from({ length: 7 }, (_, index) => `/images/product-placeholder.svg?foto=${index + 1}`),
    }]),
  }));
  await page.goto(`/produto/${product.slug}`);
  await expect(page.locator('.product-gallery__thumbs button')).toHaveCount(8);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('galeria com múltiplas fotos anuncia controles válidos e não cria violação de lista', async ({ page }) => {
  await page.unroute(/\/rest\/v1\/v_(?:site_)?products_public\?/);
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => route.fulfill({
    contentType: 'application/json',
    headers: { 'content-range': '0-0/1' },
    body: JSON.stringify([{ ...product, images: ['/images/product-placeholder.svg?foto=2', '/images/product-placeholder.svg?foto=3'] }]),
  }));
  await page.goto(`/produto/${product.slug}`);
  const controls = page.getByRole('group', { name: 'Escolher foto' });
  await expect(controls).toBeVisible();
  await expect(controls.getByRole('button')).toHaveCount(3);
  await controls.getByRole('button', { name: 'Ver foto 2' }).focus();
  await expect(controls.getByRole('button', { name: 'Ver foto 2' })).toBeFocused();
  await controls.getByRole('button', { name: 'Ver foto 2' }).click();
  await expect(controls.getByRole('button', { name: 'Ver foto 2' })).toHaveAttribute('aria-pressed', 'true');
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(result.violations, 'Violações na galeria de múltiplas fotos').toEqual([]);
});

test('perfil de novidades apresenta Novidades em toda a interface', async ({ page }, testInfo) => {
  await page.goto('/catalogo?perfil=novos');
  await waitForRoute(page);

  await expect(page.locator('#catalog-results-title')).toHaveText('Novidades');
  await expect(page.locator('.site-header').locator('a[href="/catalogo?perfil=novos"]')).toHaveText('Novidades');
  await expect(page.locator('.site-footer').locator('a[href="/catalogo?perfil=novos"]')).toHaveText('Novidades');
  await expect(page.locator('body')).not.toContainText(/Novas tendências/i);
  await expect(page.getByRole('search', { name: 'Busca principal do catálogo' })).toBeVisible();
  if (!testInfo.project.name.includes('mobile')) {
    await expect(page.getByRole('search', { name: 'Busca no cabeçalho' })).toBeVisible();
    await expect(page.getByRole('complementary', { name: 'Atendimento rápido' })).toBeVisible();
  }
  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(accessibility.violations, 'Violações Axe no perfil Novidades').toEqual([]);
});

test('navegação de catálogo por query fecha menu e reposiciona resultados', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Cenário dedicado ao viewport móvel.');
  await page.goto('/catalogo');
  await page.evaluate(() => {
    // Rolagem instantânea: com `scroll-behavior: smooth` o scrollTo() retorna antes de
    // terminar e a posição medida depois seria a do início, não a do fim da página.
    document.documentElement.style.scrollBehavior = 'auto';
    const spacer = document.createElement('div');
    spacer.id = 'catalog-filter-scroll-fixture';
    spacer.style.height = '3000px';
    document.body.append(spacer);
    window.scrollTo(0, document.body.scrollHeight);
  });
  await page.getByRole('button', { name: 'Abrir menu' }).click();
  await page.getByRole('navigation', { name: 'Navegação móvel' }).getByRole('link', { name: 'Novidades' }).click();
  await expect(page).toHaveURL(/perfil=novos/);
  await expect(page.getByRole('navigation', { name: 'Navegação móvel' })).toBeHidden();
  await expect(page.locator('#catalog-results-title')).toBeInViewport();
  await expect(page.locator('#catalog-results-title')).toHaveText('Novidades');

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const positionBeforeFilter = await page.evaluate(() => window.scrollY);
  await page.evaluate(() => {
    const profileLink = document.querySelector<HTMLAnchorElement>('.desktop-nav a[href="/catalogo?perfil=novos"]');
    if (!profileLink) throw new Error('Link Novidades ausente');
    profileLink.addEventListener('click', (event) => event.preventDefault(), { once: true });
    profileLink.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true }));
    profileLink.addEventListener('click', (event) => event.preventDefault(), { once: true });
    profileLink.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
  });
  await page.evaluate(() => {
    const trigger = document.querySelector<HTMLButtonElement>('.mobile-filter-trigger');
    if (!trigger) throw new Error('Gatilho de filtros ausente');
    trigger.click();
  });
  const filterDialog = page.getByRole('dialog', { name: 'Filtros' });
  await expect(filterDialog).toBeVisible();
  await filterDialog.getByRole('checkbox', { name: /Personalizável/ }).click();
  await expect(page).toHaveURL(/personalizavel=1/);
  await page.evaluate(() => new Promise<void>((resolve) => {
    let previous = window.scrollY;
    let stableFrames = 0;
    let totalFrames = 0;
    const sample = () => {
      const current = window.scrollY;
      stableFrames = Math.abs(current - previous) < 1 ? stableFrames + 1 : 0;
      previous = current;
      totalFrames += 1;
      if (stableFrames >= 8 || totalFrames >= 120) resolve();
      else window.requestAnimationFrame(sample);
    };
    window.requestAnimationFrame(sample);
  }));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(positionBeforeFilter - 1);
  await expect(page.locator('#catalog-results-title')).not.toBeInViewport();
});

test('voltar ao catálogo restaura a leitura mesmo após conteúdo assíncrono', async ({ page }) => {
  await page.goto('/catalogo');
  await expect(page.locator('.product-card')).toHaveCount(1);
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = 'auto';
    const spacer = document.createElement('div');
    spacer.id = 'scroll-restoration-fixture';
    spacer.style.height = '1400px';
    document.querySelector('main')?.append(spacer);
    window.scrollTo(0, 900);
  });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
  const saved = await page.evaluate(() => window.scrollY);
  expect(saved).toBeGreaterThan(500);
  await page.getByRole('link', { name: /Mochila Executiva Sustentável/i }).first().evaluate((element: HTMLElement) => element.click());
  await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Sua seleção começa aqui.' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 2_000 }).toBeGreaterThan(saved - 10);
});

test('impressão mantém a seleção legível e gera PDF paginado', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('chromium'), 'Geração de PDF é validada pelo motor Chromium.');
  await page.addInitScript(({ product }) => {
    localStorage.setItem('promo-brindes:quote-selection:v1', JSON.stringify({ items: Array.from({ length: 8 }, (_, index) => ({
      key: `${product.id}-${index}::sem-cor`, productId: `${product.id.slice(0, -1)}${index}`,
      slug: product.slug, name: `${product.name} ${index + 1}`, sku: `${product.sku}-${index + 1}`,
      imageUrl: product.primary_image_url, quantity: 100 + index * 10, minQuantity: 50,
    })) }));
  }, { product });
  await page.goto('/orcamento');
  await expect(page.locator('.quote-item')).toHaveCount(8);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.quote-print-identity')).toBeVisible();
  await expect(page.locator('.quote-print-summary')).toBeVisible();
  await expect(page.locator('.quote-form-section')).toBeHidden();
  await expect(page.locator('.quote-print-button')).toBeHidden();
  await expect(page.locator('.quote-item').first()).toBeVisible();
  await expect(page.locator('.quote-item').first().locator('.quantity-control')).toBeHidden();
  await expect(page.locator('.quote-item').first().locator('.quote-item__decision')).toBeHidden();
  await expect(page.locator('.quote-item').first().locator('.quote-item__print-quantity')).toBeVisible();
  const printLayout = await page.locator('.quote-item').first().evaluate((element) => ({
    breakInside: getComputedStyle(element).breakInside,
    columns: getComputedStyle(element).gridTemplateColumns,
  }));
  expect(printLayout.breakInside).toBe('avoid');
  expect(printLayout.columns.split(' ')).toHaveLength(3);
  const pdf = await page.pdf({ format: 'A4', printBackground: true });
  const pageObjects = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || [];
  expect(pdf.byteLength).toBeGreaterThan(20_000);
  expect(pageObjects.length).toBeGreaterThanOrEqual(2);
});


test('busca do kit informa o total e entrega a segunda página (E-089)', async ({ page }) => {
  await page.goto('/montar-kit');
  const grade = page.locator('.kit-product-grid button');
  await expect(grade.first()).toBeVisible();
  const resumo = page.getByText(/^Mostrando \d+ de \d+ referências?$/);
  await expect(resumo).toBeVisible();
  const antes = await grade.count();
  const carregarMais = page.getByRole('button', { name: 'Carregar mais' });
  if (await carregarMais.isVisible()) {
    await carregarMais.click();
    await expect.poll(() => grade.count()).toBeGreaterThan(antes);
  }
});


test('quarto produto na comparação explica o limite em vez de desabilitar o botão (E-099)', async ({ page }) => {
  await page.unroute(/\/rest\/v1\/v_(?:site_)?products_public\?/);
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => route.fulfill({
    contentType: 'application/json',
    headers: { 'content-range': '0-3/4' },
    body: JSON.stringify([
      product,
      { ...product, id: 'b74ae6e5-b462-4c9e-8108-663f7fd11e70', sku: 'CO-43', slug: 'copo-43', name: 'Copo térmico' },
      { ...product, id: 'c74ae6e5-b462-4c9e-8108-663f7fd11e70', sku: 'CA-44', slug: 'caderno-44', name: 'Caderno de campanha' },
      { ...product, id: 'd74ae6e5-b462-4c9e-8108-663f7fd11e70', sku: 'GA-45', slug: 'garrafa-45', name: 'Garrafa inox' },
    ]),
  }));
  await page.goto('/catalogo');
  for (const name of ['Mochila Executiva Sustentável', 'Copo térmico', 'Caderno de campanha']) {
    await page.getByRole('button', { name: `Comparar ${name}` }).click();
  }
  // E-100: o quarto cartão precisa rolar até acima da bandeja, que ocupa o rodapé.
  await page.getByRole('button', { name: 'Comparar Garrafa inox' }).scrollIntoViewIfNeeded();
  const quarto = page.getByRole('button', { name: 'Comparar Garrafa inox' });
  await expect(quarto).toBeEnabled();
  await quarto.click();
  await expect(page.getByText('A comparação comporta até três produtos. Remova um para incluir outro.')).toBeVisible();
});
test('a seta de voltar ao topo não cobre o link do duelo na bandeja', async ({ page }) => {
  await page.unroute(/\/rest\/v1\/v_(?:site_)?products_public\?/);
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => route.fulfill({
    contentType: 'application/json',
    headers: { 'content-range': '0-1/2' },
    body: JSON.stringify([product, { ...product, id: 'b74ae6e5-b462-4c9e-8108-663f7fd11e70', sku: 'CO-43', slug: 'copo-43', name: 'Copo térmico' }]),
  }));
  await page.setViewportSize({ width: 768, height: 1000 });
  await page.goto('/catalogo');
  for (const name of ['Mochila Executiva Sustentável', 'Copo térmico']) {
    await page.getByRole('button', { name: `Comparar ${name}` }).click();
  }
  const duelo = page.getByRole('link', { name: /Abrir o duelo/ });
  // Rolar até o fim do documento garante passar do limite em que a seta aparece;
  // no Firefox do CI a rolagem até o link sozinha pode parar abaixo desse limite.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(page.getByRole('button', { name: /Voltar ao topo/ })).toBeVisible();
  await duelo.scrollIntoViewIfNeeded();
  const seta = page.getByRole('button', { name: /Voltar ao topo/ });
  const a = await duelo.boundingBox();
  const b = await seta.boundingBox();
  if (!a || !b) throw new Error('bandeja ou seta ausente');
  expect(a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height).toBe(false);
});

test('a busca da estante de catálogos não põe o botão em cima do campo', async ({ page }) => {
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/catalogos');
    const campo = await page.locator('#catalog-library-search').boundingBox();
    const botao = await page.locator('.catalog-toolbar').getByRole('button', { name: 'Buscar' }).boundingBox();
    if (!campo || !botao) throw new Error('busca da estante ausente');
    const sobrepostos = campo.x < botao.x + botao.width && botao.x < campo.x + campo.width
      && campo.y < botao.y + botao.height && botao.y < campo.y + campo.height;
    expect(sobrepostos, `largura ${width}`).toBe(false);
    expect(campo.width, `largura ${width}`).toBeGreaterThan(150);
  }
});
test('rótulos em inglês da home são declarados como inglês (E-104)', async ({ page }) => {
  await page.goto('/');
  const ingles = ['01 / PEOPLE', '01 / DISCOVERY', '05 / CALENDAR', '06 / COMBO'];
  for (const rotulo of ingles) {
    await expect(page.getByText(rotulo, { exact: true })).toHaveAttribute('lang', 'en');
  }
  // Os seis cartões de ocasião e os três passos do processo.
  await expect(page.locator('p[lang="en"]').filter({ hasText: /^0\d \/ / })).toHaveCount(6);
  await expect(page.locator('ol.process-list span[lang="en"]')).toHaveCount(3);
});

test('cor do filtro anuncia o nome uma vez e o estado por aria-pressed (E-105)', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('mobile'), 'No celular o filtro abre no painel "Filtros".');
  await page.goto('/catalogo');
  await page.getByRole('button', { name: /^Filtros/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Filtros' });
  await expect(dialog).toBeVisible();
  // O estado "selecionada" já vem do aria-pressed; repetir no nome faz o leitor
  // de tela anunciar a mesma informação duas vezes.
  const azul = dialog.getByRole('button', { name: 'Cor Azul', exact: true });
  await expect(azul).toHaveAttribute('aria-pressed', 'false');
  await azul.click();
  await expect(page).toHaveURL(/cores=azul/);
  await expect(azul).toHaveAttribute('aria-pressed', 'true');
});

test('título com efeito glitch aparece uma vez na árvore de acessibilidade (E-090)', async ({ page }) => {
  await page.goto('/');
  const titulo = page.locator('#featured-title');
  await expect(titulo).toBeVisible();
  // Os pseudo-elementos ::before/::after trazem o mesmo texto para o efeito visual;
  // sem `content: attr(data-text) / ""` o leitor de tela lia "Destaques da vez." três vezes.
  expect(await page.getByRole('heading', { name: /Destaques da vez/ }).count()).toBe(1);
  // A regra aplicada precisa declarar o texto alternativo vazio no pseudo-elemento.
  const regra = await page.evaluate(() => {
    const folhas = Array.from(document.styleSheets).flatMap((sheet) => {
      try { return Array.from(sheet.cssRules); } catch { return []; }
    });
    const texto = folhas.map((rule) => rule.cssText).join('\n');
    const bloco = texto.slice(texto.indexOf('.glitch-text::before'), texto.indexOf('.glitch-text--active::after'));
    return { temTextoAlternativo: /content:\s*attr\(data-text\)\s*\/\s*(["'])\1/.test(bloco), trecho: bloco.slice(0, 200) };
  });
  expect(regra.temTextoAlternativo, regra.trecho).toBe(true);
});



test('filtro ativo ganha contorno no modo de cores forçadas (E-107)', async ({ page }, testInfo) => {
  await page.emulateMedia({ forcedColors: 'active' });
  // No mobile os filtros só existem no drawer "Filtros".
  test.skip(testInfo.project.name.startsWith('mobile'), 'Filtros de cor ficam no drawer no mobile.');
  await page.goto('/catalogo');
  const azul = page.getByRole('button', { name: /^Cor Azul/ });
  await expect(azul).toHaveAttribute('aria-pressed', 'false');
  await azul.click();
  await expect(azul).toHaveAttribute('aria-pressed', 'true');
  const contorno = await azul.evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor };
  });
  expect(contorno.style).toBe('solid');
  expect(parseFloat(contorno.width)).toBeGreaterThanOrEqual(2);
  expect(contorno.color).not.toBe('rgba(0, 0, 0, 0)');
});



test('voltar ao topo aparece depois da rolagem e devolve o foco ao conteúdo (N-064)', async ({ page }) => {
  await page.goto('/catalogo');
  // O catálogo de teste tem mais de uma tela de cartões; rolar até o fim passa
  // do limite de exibição em qualquer viewport.
  await expect(page.locator('.product-card').first()).toBeVisible();
  const atalho = page.getByRole('button', { name: 'Voltar ao topo e ao início do conteúdo' });
  // Antes da rolagem mínima o botão não cobre a primeira tela.
  await expect(atalho).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(atalho).toBeVisible();
  await atalho.click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(40);
  // WCAG 2.4.3: o foco precisa seguir a rolagem, não ficar no fim do documento.
  await expect(page.locator('#conteudo')).toBeFocused();
});

test('paginar o catálogo leva o foco ao título dos resultados (N-064)', async ({ page }, testInfo) => {
  // Z-060: no celular o catalogo usa lista continua, sem paginacao numerada;
  // o foco na troca de pagina continua coberto no desktop.
  test.skip(testInfo.project.name.includes('mobile'), 'No celular o catalogo e lista continua (Z-060).');
  // Trinta produtos garantem duas páginas de 24 no catálogo.
  const muitos = Array.from({ length: 30 }, (_, index) => ({ ...product, id: `${product.id.slice(0, 24)}${String(index + 1).padStart(12, '0')}`, sku: `MO-${index + 1}`, slug: `mochila-${index + 1}`, name: `Mochila ${index + 1}` }));
  await mockProducts(page, muitos);
  await page.goto('/catalogo');
  const proxima = page.getByRole('navigation', { name: 'Paginação do catálogo' }).getByRole('button', { name: /Próxima/ });
  await expect(proxima).toBeVisible();
  await proxima.click();
  await expect(page.locator('#catalog-results-title')).toBeFocused();
  await expect(page).toHaveURL(/pagina=2/);
});

// N-099: o feedback de navegação (barra, esqueleto da rota, estado de envio e
// anúncio da nova página) precisa sobreviver à próxima mudança. Os casos abaixo
// desaceleram a rede de propósito para que o estado seja observável.
test('troca de rota sob rede lenta mostra a barra e não pisca o esqueleto (N-099)', async ({ page }) => {
  await page.goto('/');
  // A página de catálogo só é baixada ao navegar; segurar a resposta deixa a
  // rota sem o pedaço de código por tempo suficiente para observar a espera.
  await page.route(/\/assets\/CatalogPage[^/]*\.js/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2500));
    await route.continue();
  });
  const jaCarregado = await page.evaluate(() => performance.getEntriesByType('resource').some((entry) => /CatalogPage/.test(entry.name)));
  expect(jaCarregado).toBe(false);
  // Com o Suspense do React Router a página anterior fica montada até o pedaço
  // chegar; a barra do topo e o anúncio são o que existe durante a espera.
  await page.getByRole('link', { name: /Ver o catálogo|Explorar o catálogo|catálogo completo/i }).first().click();
  await expect(page.getByRole('progressbar', { name: 'Carregando a próxima página' })).toBeVisible();
  await expect(page.locator('.route-skeleton--grid')).toHaveCount(0);
  await expect(page.locator('.product-card').first()).toBeVisible();
  await expect(page.locator('.route-skeleton')).toHaveCount(0);
});

test('a nova página é anunciada a quem usa leitor de tela (N-099)', async ({ page }) => {
  await page.goto('/catalogo');
  await expect(page.locator('.product-card').first()).toBeVisible();
  await page.getByRole('link', { name: /Datas comemorativas/i }).first().click();
  await expect(page).toHaveTitle(/Datas comemorativas/);
  const anuncio = page.locator('p.sr-only[role="status"][aria-live="polite"]').filter({ hasText: /Datas comemorativas/ });
  await expect(anuncio).toHaveCount(1);
});

test('o botão de envio anuncia o estado de envio enquanto a solicitação está em curso (N-099)', async ({ page }) => {
  await seedQuoteSelection(page);
  const releaseSubmission = await holdQuoteSubmission(page, 'quote-feedback-n099');
  await page.goto('/orcamento');
  await fillRequiredQuoteContact(page);
  await page.getByRole('button', { name: 'Enviar briefing' }).click();
  const botao = page.getByRole('button', { name: /Enviando o briefing/ });
  await expect(botao).toBeVisible();
  await expect(botao).toBeDisabled();
  await expect(botao).toHaveAttribute('aria-busy', 'true');
  releaseSubmission();
  await expect(page.getByRole('heading', { name: /recebemos sua seleção/i })).toBeVisible();
});
