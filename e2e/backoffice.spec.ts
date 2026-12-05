import { expect, test, type Page } from '@playwright/test';

// D13: o back-office (/admin/orcamentos) não tinha nenhum teste de navegador.
// Aqui a sessão é sintética e as RPCs do projeto isolado são interceptadas:
// o que se prova é o comportamento da tela (guarda de acesso, histórico do
// navegador, recusa de operador), não a autorização do banco, que é do pgTAP.
const REQUEST_ID = '11111111-1111-4111-8111-111111111111';

const operatorUser = {
  id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', email: 'operador@empresa.test', aud: 'authenticated', role: 'authenticated',
  email_confirmed_at: '2026-09-09T12:00:00Z', user_metadata: {}, app_metadata: {}, created_at: '2026-09-09T12:00:00Z',
};

const listPage = {
  operator: operatorUser.id, total: 1, limit: 25, offset: 0,
  requests: [{
    id: REQUEST_ID, protocol: 'PB-2026-0001', status: 'new', contactName: 'Ana', company: 'Empresa Exemplo',
    email: 'ana@empresa.test', phone: '(11) 99999-9999', city: null, desiredDeadline: null,
    createdAt: '2026-11-20T12:00:00.000Z', submittedAt: '2026-11-20T12:00:00.000Z', isClaimed: false,
    itemCount: 1, pendingAdjustments: 0, currentProposalVersion: null,
  }],
};

const requestDetail = {
  operator: operatorUser.id, id: REQUEST_ID, protocol: 'PB-2026-0001', status: 'new', allowedStatuses: ['triaged'],
  createdAt: '2026-11-20T12:00:00.000Z', submittedAt: '2026-11-20T12:00:00.000Z', contactName: 'Ana',
  company: 'Empresa Exemplo', email: 'ana@empresa.test', phone: '(11) 99999-9999', city: null,
  desiredDeadline: null, notes: null, pageUrl: null, isClaimed: false, campaign: null, briefing: null,
  items: [], events: [], proposals: [], adjustments: [], audit: [],
};

const emptyReport = { exhausted: [], orphanEventCount: 0, reconcilableOrphanCount: 0, orphanEventOldestAt: null };

async function signInAsOperator(page: Page) {
  await page.addInitScript((user) => {
    localStorage.setItem('promo-brindes-customer-session', JSON.stringify({
      access_token: 'header.payload.signature', refresh_token: 'refresh-token', expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: 'bearer', user,
    }));
  }, operatorUser);
  await page.route('**/auth/v1/user', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(operatorUser) }));
  await page.route('**/rest/v1/rpc/claim_my_quote_requests', (route) => route.fulfill({ contentType: 'application/json', body: '{"claimed":0}' }));
}

test('sem sessão, o back-office manda para o login guardando o endereço de volta', async ({ page }) => {
  await page.goto(`/admin/orcamentos?pedido=${REQUEST_ID}`);
  await expect(page).toHaveURL(/\/entrar\?next=/);
  expect(new URL(page.url()).searchParams.get('next')).toBe(`/admin/orcamentos?pedido=${REQUEST_ID}`);
});

test('conta autenticada que não é operadora vê acesso restrito, sem a fila', async ({ page }) => {
  await signInAsOperator(page);
  const refusal = { status: 403, contentType: 'application/json', body: JSON.stringify({ code: '42501', message: 'not_a_site_operator', details: null, hint: null }) };
  await page.route('**/rest/v1/rpc/list_site_quote_requests', (route) => route.fulfill(refusal));
  await page.route('**/rest/v1/rpc/get_site_notification_delivery_report', (route) => route.fulfill(refusal));

  await page.goto('/admin/orcamentos');
  await expect(page.getByRole('heading', { name: 'Acesso restrito.' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Abrir pedido/ })).toHaveCount(0);
});

test('N-017: voltar do navegador fecha o pedido aberto e avançar reabre', async ({ page }) => {
  await signInAsOperator(page);
  await page.route('**/rest/v1/rpc/list_site_quote_requests', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(listPage) }));
  await page.route('**/rest/v1/rpc/get_site_notification_delivery_report', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(emptyReport) }));
  await page.route('**/rest/v1/rpc/get_site_quote_request', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(requestDetail) }));

  await page.goto('/admin/orcamentos');
  await page.getByRole('button', { name: /Abrir pedido/ }).click();
  await expect(page.getByRole('heading', { name: 'Empresa Exemplo', level: 1 })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/admin/orcamentos\\?pedido=${REQUEST_ID}$`));

  await page.goBack();
  await expect(page).toHaveURL(/\/admin\/orcamentos$/);
  await expect(page.getByRole('button', { name: /Abrir pedido/ })).toBeVisible();

  await page.goForward();
  await expect(page.getByRole('heading', { name: 'Empresa Exemplo', level: 1 })).toBeVisible();
});

// D30: os botões desta tela usavam `btn`/`btn-outline`/`btn-primary`, classes que
// nenhum CSS define — apareciam com o padrão do navegador (cerca de 20 px de
// altura, cantos retos). Com `button button--compact` a altura computada passa a
// respeitar o piso de 40 px do design (src/styles.css:336). Mede no navegador de
// verdade porque o jsdom do teste unitário não calcula altura.
test('D30: os botões da fila têm a altura do design, não a do navegador', async ({ page }) => {
  await signInAsOperator(page);
  await page.route('**/rest/v1/rpc/list_site_quote_requests', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(listPage) }));
  await page.route('**/rest/v1/rpc/get_site_notification_delivery_report', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(emptyReport) }));

  await page.goto('/admin/orcamentos');
  const buttons = page.locator('main .button--compact');
  await expect(buttons.first()).toBeVisible();
  const heights = await buttons.evaluateAll((nodes) =>
    nodes.filter((node) => (node as HTMLElement).offsetParent !== null)
      .map((node) => node.getBoundingClientRect().height));
  expect(heights.length).toBeGreaterThan(0);
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(40);
});
