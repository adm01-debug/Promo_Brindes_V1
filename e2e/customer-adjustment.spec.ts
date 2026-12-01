import { expect, test } from '@playwright/test';
import {
  catalogProduct,
  novoTitular,
  json,
  mockCatalog,
  mockCustomerAuth,
  rpcBody,
  signInByStorage,
} from './helpers/customerAccount';

// PF-25 / PF-100 (6): o pedido de ajuste do cliente tinha RPC, pgTAP e UI, mas
// nenhum e2e. O build do Playwright liga VITE_CUSTOMER_ADJUSTMENTS_ENABLED, e
// a RPC é interceptada para provar o contrato que a página envia e o que ela
// mostra em cada resposta.

const titular = novoTitular('c3c3c3c3-cccc-4ccc-8ccc-cccccccccccc', 'ajuste@empresa.com');
const quoteId = '0c0c0c0c-cccc-4ccc-8ccc-0000000000aa';

function quoteDetail(events: Array<Record<string, unknown>>) {
  return {
    id: quoteId,
    protocol: 'PB-AJUSTE',
    status: 'in_progress',
    company: 'Empresa do ajuste',
    contactName: 'Cliente do ajuste',
    email: titular.email,
    phone: '(11) 95555-5555',
    city: null,
    desiredDeadline: null,
    notes: null,
    createdAt: '2026-11-20T12:00:00Z',
    submittedAt: '2026-11-20T12:00:00Z',
    items: [{ key: `${catalogProduct.id}::sem-cor`, productId: catalogProduct.id, slug: catalogProduct.slug, name: catalogProduct.name, sku: catalogProduct.sku, imageUrl: catalogProduct.primary_image_url, quantity: 100, minQuantity: 50 }],
    events,
    proposals: [],
  };
}

const receivedEvent = { id: '00000000-0000-4000-8000-0000000000e1', type: 'status_changed', status: 'in_progress', title: 'Curadoria em andamento', description: null, createdAt: '2026-11-20T13:00:00Z' };
const adjustmentEvent = { id: '00000000-0000-4000-8000-0000000000e2', type: 'adjustment_requested', status: null, title: 'Pedido de ajuste do cliente', description: 'A quantidade passou para 300 unidades.', createdAt: '2026-11-21T09:00:00Z' };

test('cliente pede ajuste no orçamento: falha temporária reaproveita a chave e o pedido entra na linha do tempo (PF-25)', async ({ page }) => {
  await mockCatalog(page);
  await mockCustomerAuth(page, [titular]);
  const adjustmentCalls: Array<Record<string, unknown>> = [];
  let adjustmentRecorded = false;
  await page.route('**/rest/v1/rpc/get_my_quote_request', (route) => json(route, quoteDetail(adjustmentRecorded ? [adjustmentEvent, receivedEvent] : [receivedEvent])));
  await page.route('**/rest/v1/rpc/request_my_quote_adjustment', (route) => {
    adjustmentCalls.push(rpcBody(route));
    // Primeira tentativa: o servidor oscila. A segunda grava o pedido.
    if (adjustmentCalls.length === 1) return json(route, { message: 'temporary_failure' }, 503);
    adjustmentRecorded = true;
    return json(route, { id: '00000000-0000-4000-8000-0000000000a1', createdAt: '2026-11-21T09:00:00Z' });
  });
  await signInByStorage(page, titular);

  await page.goto(`/minha-conta/orcamentos/${quoteId}`);
  await expect(page.getByRole('heading', { name: 'Precisa ajustar algo?' })).toBeVisible();
  const message = page.getByLabel('O que você gostaria de revisar?');
  const submit = page.getByRole('button', { name: 'Enviar pedido de ajuste' });

  // Mensagem vazia não chega à RPC.
  await submit.click();
  await expect(page.locator('.customer-adjustment__message[role="alert"]')).toBeVisible();
  expect(adjustmentCalls).toHaveLength(0);

  await message.fill('  A quantidade passou para 300 unidades.  ');
  await expect(page.getByText('42/800')).toBeVisible();
  await submit.click();
  await expect(page.locator('.customer-adjustment__message[role="alert"]')).toBeVisible();
  await expect(message).toHaveValue('  A quantidade passou para 300 unidades.  ');

  await submit.click();
  const confirmation = page.getByRole('status').filter({ hasText: 'Pedido de ajuste enviado. Ele aparecerá na linha do tempo.' });
  await expect(confirmation).toBeVisible();
  await expect(message).toHaveValue('');
  await expect(page.locator('.customer-timeline')).toContainText('Pedido de ajuste do cliente');
  // A releitura da linha do tempo não pode apagar a confirmação que a pessoa
  // ainda está lendo.
  await expect(confirmation).toBeVisible();

  expect(adjustmentCalls).toHaveLength(2);
  expect(adjustmentCalls[1]).toMatchObject({ p_request_id: quoteId, p_message: 'A quantidade passou para 300 unidades.' });
  // A repetição depois da falha usa a mesma chave: o servidor deduplica em vez
  // de registrar dois pedidos quando a primeira gravação chegou a acontecer.
  expect(typeof adjustmentCalls[0]?.p_client_request_id).toBe('string');
  expect(adjustmentCalls[1]?.p_client_request_id).toBe(adjustmentCalls[0]?.p_client_request_id);
});

test('quarto ajuste pendente é recusado com o motivo e o caminho para falar com a equipe (PF-25)', async ({ page }) => {
  await mockCatalog(page);
  await mockCustomerAuth(page, [titular]);
  await page.route('**/rest/v1/rpc/get_my_quote_request', (route) => json(route, quoteDetail([receivedEvent])));
  await page.route('**/rest/v1/rpc/request_my_quote_adjustment', (route) => json(route, { code: 'P0001', message: 'too_many_pending_adjustments', details: null, hint: null }, 400));
  await signInByStorage(page, titular);

  await page.goto(`/minha-conta/orcamentos/${quoteId}`);
  await page.getByLabel('O que você gostaria de revisar?').fill('Mais uma revisão de cor.');
  await page.getByRole('button', { name: 'Enviar pedido de ajuste' }).click();

  const alert = page.locator('.customer-adjustment__message[role="alert"]');
  await expect(alert).toContainText('Você já tem 3 ajustes em análise neste orçamento.');
  await expect(alert.getByRole('link', { name: 'Falar com a equipe' })).toHaveAttribute('href', '/contato');
  // O texto da pessoa fica no campo para ela reaproveitar depois.
  await expect(page.getByLabel('O que você gostaria de revisar?')).toHaveValue('Mais uma revisão de cor.');
});
