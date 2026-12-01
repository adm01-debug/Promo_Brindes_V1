import type { Page, Route } from '@playwright/test';

// Fixtures da Área do Cliente compartilhadas pelos specs de jornada (L21). O
// Supabase do site é interceptado; cada resposta é escolhida pelo token do
// pedido, para que dois titulares no mesmo navegador nunca leiam o mesmo dado
// por acidente do mock.

export const catalogProduct = {
  id: 'a74ae6e5-b462-4c9e-8108-663f7fd11e70',
  name: 'Mochila Executiva Sustentável',
  sku: 'MO-42',
  slug: 'mochila-executiva-sustentavel',
  primary_image_url: '/images/product-placeholder.svg',
  primary_image_fallback_url: null,
  set_image_url: null,
  og_image_url: null,
  images: [],
  category_id: '22222222-2222-4222-8222-222222222222',
  main_category_id: '11111111-1111-4111-8111-111111111111',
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

export type CatalogProduct = typeof catalogProduct;

export async function mockCatalog(page: Page, products: CatalogProduct[] = [catalogProduct]) {
  await page.route('**/rest/v1/categories?**', (route) => route.fulfill({
    contentType: 'application/json',
    headers: { 'content-range': '0-1/2' },
    body: JSON.stringify([
      { id: '11111111-1111-4111-8111-111111111111', name: 'Tecnologia', parent_id: null },
      { id: '22222222-2222-4222-8222-222222222222', name: 'Áudio', parent_id: '11111111-1111-4111-8111-111111111111' },
    ]),
  }));
  await page.route(/\/rest\/v1\/v_(?:site_)?products_public\?/, (route) => route.fulfill({
    contentType: 'application/json',
    headers: { 'content-range': `0-${Math.max(products.length - 1, 0)}/${products.length}` },
    body: JSON.stringify(products),
  }));
}

export interface CustomerFixture {
  id: string;
  email: string;
  token: string;
}

/** O SDK valida o formato de /auth/v1/user; campos faltando fazem signOut falhar em silêncio. */
export function authUser(current: Pick<CustomerFixture, 'id' | 'email'>) {
  return {
    id: current.id,
    email: current.email,
    aud: 'authenticated',
    role: 'authenticated',
    email_confirmed_at: '2026-09-09T12:00:00Z',
    user_metadata: {},
    app_metadata: {},
    created_at: '2026-09-09T12:00:00Z',
  };
}

function base64Url(value: string) {
  return Buffer.from(value).toString('base64url');
}

/** JWT só no formato (assinatura falsa): o SDK lê `exp`/`sub`; a API é interceptada. */
function accessTokenFor(current: Pick<CustomerFixture, 'id' | 'email'>) {
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64Url(JSON.stringify({ sub: current.id, email: current.email, aud: 'authenticated', role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 }));
  return `${header}.${payload}.assinatura-${current.id.slice(0, 8)}`;
}

export function novoTitular(id: string, email: string): CustomerFixture {
  return { id, email, token: accessTokenFor({ id, email }) };
}

export function sessionFor(current: CustomerFixture) {
  return {
    access_token: current.token,
    refresh_token: `refresh-${current.id}`,
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: 'bearer',
    user: authUser(current),
  };
}

export const SESSION_STORAGE_KEY = 'promo-brindes-customer-session';
export const SELECTION_STORAGE_KEY = 'promo-brindes:quote-selection:v1';
export const QUOTE_DRAFT_STORAGE_KEY = 'promo-brindes:quote-draft:v1';

/** Titular dono do pedido, lido do cabeçalho Authorization que o SDK envia. */
export function requester(route: Route, customers: CustomerFixture[]) {
  const token = (route.request().headers().authorization || '').replace(/^Bearer\s+/i, '');
  return customers.find((candidate) => candidate.token === token) || null;
}

export function rpcBody(route: Route): Record<string, unknown> {
  try {
    return (route.request().postDataJSON() || {}) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export function json(route: Route, body: unknown, status = 200) {
  return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
}

/**
 * Rotas mínimas de uma conta autenticada. Qualquer RPC não declarada responde
 * 404 em vez de sair para a rede real do projeto isolado. O Playwright testa
 * as rotas da mais nova para a mais antiga: por isso o curinga vem primeiro.
 */
export async function mockCustomerAuth(page: Page, customers: CustomerFixture[]) {
  await page.route('**/rest/v1/rpc/**', (route) => json(route, { message: 'rpc_not_mocked' }, 404));
  await page.route('**/auth/v1/user', (route) => {
    const current = requester(route, customers);
    if (!current) return json(route, { code: 401, error_code: 'bad_jwt', msg: 'invalid JWT' }, 401);
    return json(route, authUser(current));
  });
  await page.route('**/auth/v1/logout**', (route) => route.fulfill({ status: 204, body: '' }));
  await page.route('**/rest/v1/rpc/claim_my_quote_requests', (route) => json(route, { claimed: 0 }));
  await page.route('**/rest/v1/rpc/list_my_selections', (route) => json(route, { items: [] }));
  await page.route('**/rest/v1/rpc/get_my_quote_requests', (route) => json(route, emptyHistory()));
}

export function emptyHistory() {
  return { items: [], total: 0, limit: 12, offset: 0 };
}

/**
 * Semeia a sessão depois do primeiro mount: addInitScript regravaria a sessão
 * a cada navegação e mascararia uma saída real. Chaves com prefixo
 * `session:` vão para o sessionStorage.
 */
export async function signInByStorage(page: Page, current: CustomerFixture, extra: Record<string, string> = {}) {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.evaluate(({ key, session, entries }) => {
    localStorage.setItem(key, JSON.stringify(session));
    for (const [name, value] of Object.entries(entries)) {
      if (name.startsWith('session:')) sessionStorage.setItem(name.slice('session:'.length), value);
      else localStorage.setItem(name, value);
    }
  }, { key: SESSION_STORAGE_KEY, session: sessionFor(current), entries: extra });
}
