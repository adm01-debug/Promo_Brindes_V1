import { expect, test, type Page } from '@playwright/test';
import { captureAnalytics, readAnalytics } from './helpers/analytics';
import { catalogProduct, mockCatalog } from './helpers/customerAccount';

/**
 * Z-219/Z-230: a conversa aberta pelo WhatsApp sai do site já com o contexto que
 * a pessoa preencheu — campanha, briefing, itens e link da seleção — sem nada
 * que ela não tenha informado.
 */
const CART = {
  items: [
    {
      key: 'mochila-mo-42',
      productId: catalogProduct.id,
      slug: catalogProduct.slug,
      name: catalogProduct.name,
      sku: catalogProduct.sku,
      imageUrl: catalogProduct.primary_image_url,
      quantity: 50,
      minQuantity: 50,
    },
  ],
  selectionTitle: 'Boas-vindas do time 2026',
  campaign: { source: 'finder', moment: 'onboarding', audience: 'colaboradores', scale: '51-200' },
};

async function seedCart(page: Page) {
  await page.addInitScript((cart) => {
    window.localStorage.setItem('promo-brindes:quote-selection:v1', JSON.stringify(cart));
  }, CART);
}

function messageOf(href: string | null): string {
  expect(href).toBeTruthy();
  const url = new URL(href!);
  expect(url.origin).toBe('https://wa.me');
  expect(url.pathname).toMatch(/^\/\d*$/);
  return url.searchParams.get('text') ?? '';
}

test.describe('conversa com contexto no celular', () => {
  test('a gaveta abre o WhatsApp com campanha, briefing, itens e link da seleção', async ({ page }) => {
    await mockCatalog(page);
    await seedCart(page);
    await page.goto('/catalogo?selecao=1');
    const drawer = page.getByRole('dialog', { name: 'Minha seleção' });
    await expect(drawer).toBeVisible();

    const link = drawer.getByRole('link', { name: /Abrir WhatsApp com este contexto/ });
    const texto = messageOf(await link.getAttribute('href'));
    expect(texto).toContain('Olá! Vim pelo site da Promo Brindes e quero conversar sobre esta seleção.');
    expect(texto).toContain('Campanha: Boas-vindas do time 2026');
    expect(texto).toContain('Briefing: Onboarding · Colaboradores · 51–200 pessoas');
    expect(texto).toContain(`Itens: 50× ${catalogProduct.name} (${catalogProduct.sku})`);
    expect(texto).toMatch(/Seleção: https?:\/\/\S+/);
    // Nada que a pessoa não preencheu entra na mensagem.
    expect(texto).not.toContain('Verba:');
    expect(texto).not.toContain('Prazo:');
    expect(texto).not.toContain('amostra');

    // O chip de amostra é opcional e não promete gratuidade.
    await drawer.getByLabel('Quero avaliar uma amostra').check();
    const comAmostra = messageOf(await link.getAttribute('href'));
    expect(comAmostra).toContain('Quero avaliar uma amostra antes de fechar o pedido.');
    expect(comAmostra.toLowerCase()).not.toContain('grátis');
    expect(comAmostra.toLowerCase()).not.toContain('gratuit');
  });

  test('o orçamento leva verba e prazo preenchidos para a mensagem do WhatsApp', async ({ page }) => {
    await mockCatalog(page);
    await seedCart(page);
    await page.goto('/orcamento');
    await page.locator('#budgetRange').selectOption('51-100');
    await page.locator('#budgetScope').selectOption('total');
    await page.locator('#eventDate').fill('2027-01-15');

    const link = page.getByRole('link', { name: /Abrir no WhatsApp com este contexto/ });
    await expect(link).toBeVisible();
    const texto = messageOf(await link.getAttribute('href'));
    expect(texto).toContain('Campanha: Boas-vindas do time 2026');
    expect(texto).toContain('Briefing: Onboarding · Colaboradores · 51–200 pessoas');
    expect(texto).toContain('Verba: De R$ 51 a R$ 100 no total da ação');
    expect(texto).toContain('Prazo: Evento em 15 de janeiro de 2027');
    expect(texto).toContain(`Itens: 50× ${catalogProduct.name} (${catalogProduct.sku})`);
  });

  test('o contato abre o WhatsApp com a mensagem padrão e registra a origem', async ({ page }) => {
    await mockCatalog(page);
    await captureAnalytics(page);
    await page.goto('/contato');
    const link = page.getByRole('link', { name: 'Chamar no WhatsApp' });
    expect(messageOf(await link.getAttribute('href'))).toBe(
      'Olá! Vim pelo site da Promo Brindes e gostaria de falar com o time de especialistas.',
    );

    // Dispara o clique sem abrir uma aba externa para conferir o evento de origem.
    await link.evaluate((element) => {
      element.addEventListener('click', (event) => event.preventDefault(), { once: true });
      (element as HTMLElement).click();
    });
    await expect.poll(async () => {
      const events = await readAnalytics(page);
      return events.filter((event) => event.name === 'whatsapp_opened').map((event) => event.properties.placement);
    }).toContain('contact');
  });
});
