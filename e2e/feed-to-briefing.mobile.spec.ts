import { expect, test } from '@playwright/test';
import { catalogProduct, mockCatalog, type CatalogProduct } from './helpers/customerAccount';

// Z-081: o fluxo inteiro do celular — rolar o feed, guardar dois itens com
// motivo e chegar ao briefing com os dois e os motivos. As fixtures são 12
// produtos; a rede real só entra no smoke de deploy (M11).
const PRODUCTS: CatalogProduct[] = [
  catalogProduct,
  ...Array.from({ length: 11 }, (_, index) => ({
    ...catalogProduct,
    id: `d${String(index + 1).padStart(7, '0')}-b462-4c9e-8108-663f7fd11e70`,
    name: `Brinde Corporativo ${index + 2}`,
    sku: `BC-${String(index + 2).padStart(2, '0')}`,
    slug: `brinde-corporativo-${index + 2}`,
    is_featured: false,
    is_bestseller: false,
    is_new: false,
  })),
];

const REASONS = ['Bonito de dar', 'Cabe na verba'];

test.describe('feed até o briefing', () => {
  test('rola cinco itens, guarda dois com motivo e chega ao briefing com os dois', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'a casca do feed é a experiência de celular');
    await mockCatalog(page, PRODUCTS);
    await page.goto('/feed');
    // A seleção vazia não abre a gaveta sozinha no celular; a checagem abaixo
    // é o que prova que o painel de seleção estava fechado.

    const viewport = page.getByRole('group', { name: 'Feed de brindes' });
    await viewport.focus();
    // O item 1 é a pergunta de campanha (Z-058); o primeiro brinde é o 2.
    for (let step = 0; step < 4; step += 1) await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('main').getByRole('status').first()).toHaveText(/Item 5 de/);

    // Entre a pergunta e os brindes o feed intercala ideia, tendência e conta
    // (Z-052/Z-059/B21), então o que está na tela muda a cada passo; o caminho
    // até o produto é sempre pela seta, com a casca em foco.
    const bar = page.getByRole('navigation', { name: 'Navegação do feed' });
    const drawer = page.getByRole('dialog', { name: 'Minha seleção' });
    // O briefing ordena por regra própria, então o par nome↔motivo é o que vale.
    const saved: string[] = [];
    for (const [index, reason] of REASONS.entries()) {
      // `first()` é resolvido de novo a cada consulta: o feed desmonta o item
      // que sai da janela, e o que está na frente ganha a ação.
      const guardar = page
        .getByRole('group', { name: /^Item \d+ de/ })
        .first()
        .getByRole('group', { name: 'Ações do item' })
        .getByRole('button', { name: /^Guardar / });
      for (let step = 0; step < 8; step += 1) {
        if (await guardar.count()) break;
        await viewport.focus();
        await page.keyboard.press('ArrowDown');
      }
      saved.push((await guardar.getAttribute('aria-label'))?.replace(/^Guardar /, '').replace(/ na seleção$/, '') ?? '');
      await guardar.click();
      // Z-073: a folha do motivo abre uma vez depois de guardar, sem obrigar.
      // Ela fica acima do painel de seleção que a primeira peça abre (N-031).
      const sheet = page.getByRole('dialog', { name: /Por que / });
      await expect(sheet).toBeVisible();
      await sheet.getByRole('button', { name: reason }).click();
      await expect(sheet).toBeHidden();
      await expect(bar.getByRole('button', { name: /Salvar/ })).toContainText(`${index + 1} de`);
      // Na primeira peça o painel abre junto; fechar devolve o feed para rolar.
      if (await drawer.isVisible()) await drawer.getByRole('button', { name: 'Fechar seleção' }).click();
      await expect(drawer).toBeHidden();
    }

    await bar.getByRole('button', { name: /Salvar/ }).click();
    await expect(drawer).toBeVisible();
    for (const reason of REASONS) await expect(drawer.getByText(`Por que: ${reason}`)).toBeVisible();

    // O aviso de "produto adicionado" vive acima da sobreposição (N-037) e sai
    // sozinho; esperar por ele aqui é o que uma pessoa faz ao ler o aviso.
    await expect(page.getByRole('region', { name: 'Produto adicionado' })).toBeHidden({ timeout: 20000 });
    await drawer.getByRole('link', { name: /Transformar em briefing/ }).click();
    await expect(page).toHaveURL(/\/orcamento$/);
    await expect(page.getByRole('heading', { name: 'Produtos selecionados' })).toBeVisible();
    for (const [index, name] of saved.entries()) {
      const item = page.locator('.quote-item', { hasText: name });
      await expect(item).toHaveCount(1);
      await expect(item.locator('.quote-item__reason')).toHaveText(`Por que: ${REASONS[index]}`);
      // O mesmo motivo sai na impressão, onde a tela não aparece.
      await expect(item.locator('.quote-item__print-reason')).toHaveText(`Por que: ${REASONS[index]}`);
    }
  });
});