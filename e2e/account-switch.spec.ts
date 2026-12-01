import { expect, test, type Page } from '@playwright/test';
import {
  QUOTE_DRAFT_STORAGE_KEY,
  SELECTION_STORAGE_KEY,
  SESSION_STORAGE_KEY,
  catalogProduct,
  novoTitular,
  json,
  mockCatalog,
  mockCustomerAuth,
  requester,
  sessionFor,
  signInByStorage,
  type CustomerFixture,
} from './helpers/customerAccount';

// NOVO-UX-03: os testes de R08 cobrem a saída (nesta aba e em outra), mas
// nenhum trocava de titular. Aqui A e B usam a mesma aba; cada resposta do
// Supabase é escolhida pelo token do pedido, então um dado de A só aparece
// para B se a aplicação reaproveitar estado ou credencial do titular anterior.

const titularA = novoTitular('a1a1a1a1-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'titular-a@empresa-a.com');
const titularB = novoTitular('b2b2b2b2-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'titular-b@empresa-b.com');
const titulares = [titularA, titularB];

function nameOf(owner: CustomerFixture) {
  return owner === titularA ? 'A' : 'B';
}

function quoteHistoryOf(owner: CustomerFixture) {
  const label = nameOf(owner);
  return {
    items: [{
      id: owner === titularA ? '0a0a0a0a-aaaa-4aaa-8aaa-000000000001' : '0b0b0b0b-bbbb-4bbb-8bbb-000000000002',
      protocol: `PB-${label}`,
      status: 'new',
      company: `Empresa do titular ${label}`,
      createdAt: '2026-11-20T12:00:00Z',
      desiredDeadline: null,
      itemCount: 1,
      totalUnits: 100,
      productNames: [`Brinde exclusivo de ${label}`],
    }],
    total: 1,
    limit: 12,
    offset: 0,
  };
}

function savedSelectionsOf(owner: CustomerFixture) {
  if (owner !== titularA) return { items: [] };
  return { items: [{ id: '5a5a5a5a-aaaa-4aaa-8aaa-000000000005', title: 'Seleção do titular A', references: [{ id: 'a74ae6e5-b462-4c9e-8108-663f7fd11e70', q: 100 }], campaign: null, version: 1, archivedAt: null, createdAt: '2026-11-20T12:00:00Z', updatedAt: '2026-11-20T12:00:00Z' }] };
}

async function mockTwoAccounts(page: Page) {
  await mockCatalog(page);
  await mockCustomerAuth(page, titulares);
  await page.route('**/rest/v1/rpc/get_my_quote_requests', (route) => {
    const owner = requester(route, titulares);
    return owner ? json(route, quoteHistoryOf(owner)) : json(route, { message: 'JWT expired' }, 401);
  });
  await page.route('**/rest/v1/rpc/list_my_selections', (route) => {
    const owner = requester(route, titulares);
    return owner ? json(route, savedSelectionsOf(owner)) : json(route, { message: 'JWT expired' }, 401);
  });
  await page.route('**/auth/v1/token?grant_type=password', (route) => {
    const body = route.request().postDataJSON() as { email?: string; password?: string };
    if (body.email !== titularB.email || body.password !== 'senha-do-titular-b') {
      return json(route, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' }, 400);
    }
    return json(route, sessionFor(titularB));
  });
}

async function expectAccountOf(page: Page, owner: CustomerFixture) {
  const other = owner === titularA ? titularB : titularA;
  await expect(page.getByRole('heading', { name: 'Meus orçamentos' })).toBeVisible();
  await expect(page.locator('.customer-dashboard-hero__account strong')).toHaveText(owner.email);
  await expect(page.getByText(`Empresa do titular ${nameOf(owner)}`).first()).toBeVisible();
  await expect(page.getByText(`Empresa do titular ${nameOf(other)}`)).toHaveCount(0);
  await expect(page.getByText(other.email)).toHaveCount(0);
}

// A seleção pertence ao navegador (fica); o rascunho com contato pertence a A (sai).
const selecaoNoNavegador = JSON.stringify({ items: [{ key: `${catalogProduct.id}::sem-cor`, productId: catalogProduct.id, slug: catalogProduct.slug, name: catalogProduct.name, sku: catalogProduct.sku, imageUrl: catalogProduct.primary_image_url, quantity: 100, minQuantity: 50 }] });

const draftOfA = JSON.stringify({
  contact: { name: 'Pessoa A', company: 'Empresa do titular A', email: titularA.email, phone: '11999990000', city: '', deadline: '', notes: '', privacyAccepted: true, whatsappCopyAccepted: false },
  updatedAt: '2026-11-20T12:00:00Z',
});

test('troca de A para B na mesma aba: sair e entrar com senha não deixa nada de A para B (NOVO-UX-03)', async ({ page }) => {
  await mockTwoAccounts(page);
  await signInByStorage(page, titularA, { [SELECTION_STORAGE_KEY]: selecaoNoNavegador, [`session:${QUOTE_DRAFT_STORAGE_KEY}`]: draftOfA });

  await page.goto('/minha-conta');
  await expectAccountOf(page, titularA);
  await expect(page.getByRole('heading', { name: 'Seleção do titular A' })).toBeVisible();

  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await expect(page).toHaveURL(/\/entrar\?next=%2Fminha-conta$/);
  await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), SESSION_STORAGE_KEY)).toBeNull();

  await page.getByRole('button', { name: 'Senha', exact: true }).click();
  await page.getByLabel('E-mail').fill(titularB.email);
  await page.locator('#customer-password').fill('senha-do-titular-b');
  await page.getByRole('button', { name: /Entrar com senha/ }).click();

  await expect(page).toHaveURL(/\/minha-conta$/);
  await expectAccountOf(page, titularB);
  await expect(page.getByRole('heading', { name: 'Seleção do titular A' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Sua próxima campanha pode começar aqui.' })).toBeVisible();

  // O rascunho do briefing era de A: nem contato nem consentimento passam para B.
  await page.goto('/orcamento');
  await expect(page.getByText(catalogProduct.name).first()).toBeVisible();
  // O e-mail da conta de B pode ser sugerido; o contato de A, nunca.
  await expect(page.locator('#email')).not.toHaveValue(titularA.email);
  await expect(page.locator('#company')).toHaveValue('');
  await expect(page.getByRole('checkbox', { name: /Li o aviso de privacidade/ })).not.toBeChecked();
});

test('troca direta de A para B sem sair: o link de acesso de B aberto no navegador de A troca a aba de A inteira (NOVO-UX-03)', async ({ page, context }) => {
  await mockTwoAccounts(page);
  await signInByStorage(page, titularA, { [SELECTION_STORAGE_KEY]: selecaoNoNavegador, [`session:${QUOTE_DRAFT_STORAGE_KEY}`]: draftOfA });
  await page.goto('/minha-conta');
  await expectAccountOf(page, titularA);
  await expect(page.getByRole('heading', { name: 'Seleção do titular A' })).toBeVisible();

  // B abre o próprio link mágico no mesmo navegador, sem que A tenha saído.
  // O SDK troca a sessão pelo fragmento da URL e avisa as outras abas.
  const linkTab = await context.newPage();
  await mockTwoAccounts(linkTab);
  const sessionB = sessionFor(titularB);
  const fragment = new URLSearchParams({
    access_token: sessionB.access_token,
    refresh_token: sessionB.refresh_token,
    expires_in: String(sessionB.expires_in),
    expires_at: String(sessionB.expires_at),
    token_type: 'bearer',
    type: 'magiclink',
  });
  await linkTab.goto(`/auth/confirm?next=%2Fminha-conta#${fragment.toString()}`);
  await expect(linkTab).toHaveURL(/\/minha-conta$/);
  await expectAccountOf(linkTab, titularB);

  // A aba de A, sem recarregar, passa a ser de B: cabeçalho, histórico e
  // seleções salvas são relidos com a credencial de B.
  await expectAccountOf(page, titularB);
  await expect(page.getByRole('region', { name: 'Suas seleções salvas' })).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Seleção do titular A' })).toHaveCount(0);
  await expect.poll(() => page.evaluate((key) => sessionStorage.getItem(key), QUOTE_DRAFT_STORAGE_KEY)).toBeNull();
  await linkTab.close();

  await page.goto('/orcamento');
  await expect(page.getByText(catalogProduct.name).first()).toBeVisible();
  await expect(page.locator('#email')).not.toHaveValue(titularA.email);
  await expect(page.locator('#company')).toHaveValue('');
  await expect(page.getByRole('checkbox', { name: /Li o aviso de privacidade/ })).not.toBeChecked();
});
