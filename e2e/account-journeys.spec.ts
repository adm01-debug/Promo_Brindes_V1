import { expect, test } from '@playwright/test';
import {
  authUser,
  catalogProduct,
  novoTitular,
  emptyHistory,
  json,
  mockCatalog,
  mockCustomerAuth,
  rpcBody,
  sessionFor,
  signInByStorage,
} from './helpers/customerAccount';

// PF-100: jornadas que ainda não tinham e2e — criar conta, entrar com senha,
// esqueci/troca de senha, arquivar/restaurar/excluir seleção salva, 404 de
// rota e contato por e-mail (mailto) quando o site não tem endpoint de contato.
// O Auth do Supabase é interceptado: o teste prova o pedido que a página faz e
// a resposta que ela mostra, não a entrega do e-mail (ensaio humano, PF-26).

const titular = novoTitular('f6f6f6f6-ffff-4fff-8fff-ffffffffffff', 'jornada@empresa.com');
// Valor de fixture, sem uso real; fica numa constante para o detector de
// segredos do CI (gitleaks) não ler `password: '<literal>'` como chave vazada.
const senhaDaConta = 'senha-forte-2026';

test.beforeEach(async ({ page }) => {
  await mockCatalog(page);
});

test('criar conta pede confirmação do e-mail e manda o link de volta para a área do cliente', async ({ page }) => {
  let signup: { url: URL; body: Record<string, unknown> } | undefined;
  await page.route('**/auth/v1/signup**', (route) => {
    signup = { url: new URL(route.request().url()), body: route.request().postDataJSON() };
    // Com confirmação de e-mail ligada o Auth devolve o usuário sem sessão.
    return json(route, { ...authUser({ id: titular.id, email: titular.email }), email_confirmed_at: null, confirmation_sent_at: '2026-12-01T12:00:00Z' });
  });

  await page.goto('/entrar');
  await page.getByRole('button', { name: 'Prefiro criar uma senha' }).click();
  await expect(page.getByRole('heading', { name: 'Criar meu acesso' })).toBeVisible();
  await page.getByLabel('E-mail').fill('  Jornada@Empresa.com ');
  await page.locator('#customer-password').fill('curta');
  await expect(page.getByRole('button', { name: /Criar acesso/ })).toBeDisabled();
  await page.locator('#customer-password').fill(senhaDaConta);
  await page.getByRole('button', { name: /Criar acesso/ }).click();

  await expect(page.getByRole('status').filter({ hasText: 'Conta criada. Confirme o link enviado ao seu e-mail.' })).toBeVisible();
  await expect(page).toHaveURL(/\/entrar$/);
  expect(signup?.body).toMatchObject({ email: 'jornada@empresa.com', password: senhaDaConta });
  expect(signup?.url.searchParams.get('redirect_to')).toMatch(/\/auth\/confirm\?next=%2Fminha-conta$/);
});

test('entrar com senha: erro de credencial é explicado e o acerto abre o histórico', async ({ page }) => {
  await mockCustomerAuth(page, [titular]);
  let claims = 0;
  await page.route('**/rest/v1/rpc/claim_my_quote_requests', (route) => { claims += 1; return json(route, { claimed: 1, email: titular.email }); });
  await page.route('**/rest/v1/rpc/get_my_quote_requests', (route) => json(route, emptyHistory()));
  await page.route('**/auth/v1/token?grant_type=password', (route) => {
    const body = route.request().postDataJSON() as { password?: string };
    if (body.password !== 'senha-certa-2026') return json(route, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' }, 400);
    return json(route, sessionFor(titular));
  });

  await page.goto('/minha-conta');
  await expect(page).toHaveURL(/\/entrar\?next=%2Fminha-conta$/);
  await page.getByRole('button', { name: 'Senha', exact: true }).click();
  await page.getByLabel('E-mail').fill(titular.email);
  await page.locator('#customer-password').fill('senha-errada-2026');
  await page.getByRole('button', { name: /Entrar com senha/ }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'E-mail ou senha não conferem.' })).toBeVisible();
  await expect(page).toHaveURL(/\/entrar/);

  await page.locator('#customer-password').fill('senha-certa-2026');
  await page.getByRole('button', { name: /Entrar com senha/ }).click();
  await expect(page).toHaveURL(/\/minha-conta$/);
  await expect(page.locator('.customer-dashboard-hero__account strong')).toHaveText(titular.email);
  await expect(page.getByRole('heading', { name: 'Seu histórico começa com uma boa ideia.' })).toBeVisible();
  expect(claims).toBeGreaterThanOrEqual(1);
});

test('esqueci minha senha envia o link para definir uma nova, sem revelar se a conta existe', async ({ page }) => {
  let recover: { url: URL; body: Record<string, unknown> } | undefined;
  await page.route('**/auth/v1/recover**', (route) => {
    recover = { url: new URL(route.request().url()), body: route.request().postDataJSON() };
    return json(route, {});
  });

  await page.goto('/entrar');
  await page.getByRole('button', { name: 'Esqueci minha senha' }).click();
  await expect(page.getByRole('heading', { name: 'Recuperar minha senha' })).toBeVisible();
  await page.getByLabel('E-mail').fill('sem-conta@empresa.com');
  await page.getByRole('button', { name: /Enviar recuperação/ }).click();

  await expect(page.getByRole('status').filter({ hasText: 'Se houver uma conta com este e-mail, enviaremos as instruções de recuperação.' })).toBeVisible();
  expect(recover?.body).toMatchObject({ email: 'sem-conta@empresa.com' });
  expect(recover?.url.searchParams.get('redirect_to')).toMatch(/\/auth\/confirm\?next=%2Fdefinir-senha$/);
});

test('troca de senha valida as regras, grava a nova senha e mostra o recibo na conta', async ({ page }) => {
  await mockCustomerAuth(page, [titular]);
  const passwordUpdates: Array<Record<string, unknown>> = [];
  await page.route('**/auth/v1/user', (route) => {
    if (route.request().method() === 'PUT') {
      passwordUpdates.push(route.request().postDataJSON());
      return json(route, authUser(titular));
    }
    return route.fallback();
  });
  await signInByStorage(page, titular);

  await page.goto('/definir-senha');
  await expect(page.getByRole('heading', { name: 'Defina sua nova senha.' })).toBeVisible();
  await page.getByLabel('Nova senha', { exact: true }).fill('nova-senha-2026');
  await page.getByLabel('Repita a senha').fill('outra-senha-2026');
  await page.getByRole('button', { name: 'Salvar nova senha' }).click();
  await expect(page.getByText('Repita a mesma senha nos dois campos.').first()).toBeVisible();
  expect(passwordUpdates).toHaveLength(0);

  await page.getByLabel('Repita a senha').fill('nova-senha-2026');
  await page.getByRole('button', { name: 'Salvar nova senha' }).click();
  await expect(page).toHaveURL(/\/minha-conta\?senha=alterada$/);
  await expect(page.getByRole('status').filter({ hasText: 'Senha alterada. Da próxima vez, entre com a senha nova.' })).toBeVisible();
  expect(passwordUpdates).toEqual([expect.objectContaining({ password: 'nova-senha-2026' })]);
});

test('seleção salva: arquivar, desarquivar e excluir com confirmação', async ({ page }) => {
  await mockCustomerAuth(page, [titular]);
  const selectionId = '9f9f9f9f-ffff-4fff-8fff-000000000009';
  const stored = { id: selectionId, title: 'Onboarding de março', references: [{ id: catalogProduct.id, q: 100 }], campaign: null, version: 1, archivedAt: null as string | null, createdAt: '2026-11-20T12:00:00Z', updatedAt: '2026-11-20T12:00:00Z' };
  let deleted = false;
  const calls: Array<{ name: string; body: Record<string, unknown> }> = [];
  await page.route('**/rest/v1/rpc/list_my_selections', (route) => {
    const includeArchived = rpcBody(route).p_include_archived === true;
    const visible = deleted ? [] : [stored].filter((item) => includeArchived || !item.archivedAt);
    return json(route, { items: visible });
  });
  await page.route('**/rest/v1/rpc/set_my_selection_archived', (route) => {
    const body = rpcBody(route);
    calls.push({ name: 'archive', body });
    stored.archivedAt = body.p_archived ? '2026-12-01T12:00:00Z' : null;
    stored.version += 1;
    return json(route, null);
  });
  await page.route('**/rest/v1/rpc/delete_my_selection', (route) => {
    calls.push({ name: 'delete', body: rpcBody(route) });
    deleted = true;
    return json(route, null);
  });
  await signInByStorage(page, titular);

  await page.goto('/minha-conta');
  const section = page.getByRole('region', { name: 'Suas seleções salvas' });
  const card = section.locator('.saved-selections__card').filter({ hasText: 'Onboarding de março' });
  await expect(card).toContainText('PRONTA PARA RETOMAR');

  await card.getByRole('button', { name: 'Arquivar' }).click();
  await expect(section.getByRole('status').filter({ hasText: 'Seleção arquivada por até 90 dias.' })).toBeVisible();
  await expect(card).toHaveCount(0);

  await section.getByRole('button', { name: 'Ver arquivadas' }).click();
  await expect(card).toContainText('ARQUIVADA');
  await card.getByRole('button', { name: 'Desarquivar' }).click();
  await expect(section.getByRole('status').filter({ hasText: 'Seleção restaurada para a lista ativa.' })).toBeVisible();
  await expect(section.getByRole('heading', { name: 'Nenhuma seleção arquivada.' })).toBeVisible();

  await section.getByRole('button', { name: 'Mostrar ativas' }).click();
  await expect(card).toContainText('PRONTA PARA RETOMAR');
  await card.getByRole('button', { name: 'Excluir' }).click();
  const dialog = page.getByRole('alertdialog', { name: 'Excluir esta seleção?' });
  await expect(dialog).toBeVisible();
  // Cancelar é o foco inicial: Enter por engano não apaga nada.
  await expect(dialog.getByRole('button', { name: 'Cancelar' })).toBeFocused();
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialog).toHaveCount(0);
  expect(calls.filter((call) => call.name === 'delete')).toHaveLength(0);

  await card.getByRole('button', { name: 'Excluir' }).click();
  await dialog.getByRole('button', { name: 'Excluir seleção' }).click();
  await expect(section.getByRole('status').filter({ hasText: 'Seleção excluída da sua conta.' })).toBeVisible();
  await expect(section.getByRole('heading', { name: 'Sua próxima campanha pode começar aqui.' })).toBeVisible();

  // Cada escrita leva a versão que a pessoa viu: o servidor recusa a de outro dispositivo.
  expect(calls).toEqual([
    { name: 'archive', body: { p_id: selectionId, p_expected_version: 1, p_archived: true } },
    { name: 'archive', body: { p_id: selectionId, p_expected_version: 2, p_archived: false } },
    { name: 'delete', body: { p_id: selectionId, p_expected_version: 3 } },
  ]);
});

test('rota inexistente mostra a 404 sem indexação e a busca leva ao catálogo', async ({ page }) => {
  await page.goto('/pagina/que-nao-existe');
  await expect(page.getByRole('heading', { name: 'Esta ideia não está por aqui.' })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  // O cabeçalho também tem uma busca; a da 404 é a do próprio conteúdo.
  const search = page.locator('#not-found-search');
  await search.fill('mochila');
  await search.press('Enter');
  await expect(page).toHaveURL(/\/catalogo\?q=mochila$/);
  // N-067: além da busca, a 404 oferece as seções de maior tráfego. O painel
  // lateral e a 404 tinham dois atalhos; quem erra o endereço precisa de mais.
  await page.goto('/pagina/que-nao-existe');
  const atalhos = page.getByRole('navigation', { name: 'Atalhos' });
  for (const [rotulo, destino] of [['Página inicial', '/'], ['Datas comemorativas', '/datas-comemorativas'], ['Ideias por contexto', '/ideias'], ['Montar um kit', '/montar-kit'], ['Falar com a Promo', '/contato']] as const) {
    await expect(atalhos.getByRole('link', { name: rotulo })).toHaveAttribute('href', destino);
  }
});

test('sem endpoint de contato, o formulário prepara o e-mail e não chama a API', async ({ page }, testInfo) => {
  // Navegar para mailto: no Firefox/WebKit headless abre página de erro do
  // navegador; o comportamento do site é o mesmo e fica provado no Chromium.
  test.skip(!testInfo.project.name.includes('chromium'), 'mailto: depende do manipulador de protocolo do navegador.');
  let apiCalls = 0;
  await page.route('**/api/contact-requests', (route) => { apiCalls += 1; return json(route, { requestId: 'nao-deveria' }, 201); });

  await page.goto('/contato');
  await expect(page.getByRole('link', { name: 'adm01@promobrindes.com.br' })).toHaveAttribute('href', 'mailto:adm01@promobrindes.com.br');
  await page.getByLabel('Seu nome *').fill('Pessoa do contato');
  await page.getByLabel('E-mail *').fill('contato@empresa.com');
  await page.getByLabel(/O que você quer fazer acontecer/).fill('Kit de boas-vindas para 200 pessoas.');
  await page.getByRole('checkbox', { name: /aviso de privacidade/ }).check();
  await page.getByRole('button', { name: /Falar com a Promo/ }).click();

  await expect(page.getByRole('status').filter({ hasText: 'Seu e-mail foi preparado. Revise a mensagem e envie para concluir.' })).toBeVisible();
  await expect(page).toHaveURL(/\/contato$/);
  expect(apiCalls).toBe(0);
});
