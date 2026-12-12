import { afterEach, describe, expect, it, vi } from 'vitest';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('./siteSupabase', () => ({ siteSupabase: { rpc } }));

import { ADJUSTMENT_PENDING_LIMIT_MESSAGE, CUSTOMER_AREA_GENERIC_MESSAGE, claimMyQuoteRequests, correctMyQuotePhone, fetchMyQuoteRequest, fetchMyQuoteRequests, requestMyQuoteAdjustment, withdrawMyQuoteContactConsent, withdrawMyWhatsappConsent } from './customerAccount';

const quoteId = '11111111-1111-4111-8111-111111111111';
const eventId = '22222222-2222-4222-8222-222222222222';

function summary(overrides: Record<string, unknown> = {}) {
  return {
    id: quoteId, protocol: 'PB26000001-0', status: 'new', company: 'Marca Exemplo', actionName: null,
    createdAt: '2026-09-23T12:00:00.000Z', lastMovementAt: null, desiredDeadline: null,
    itemCount: 1, totalUnits: 100, productNames: ['Garrafa térmica'], productImages: [], ...overrides,
  };
}

function response(value: unknown) {
  return { abortSignal: vi.fn().mockResolvedValue(value) };
}

describe('RPCs da Área do Cliente', () => {
  afterEach(() => rpc.mockReset());

  it('aceita somente o contrato de leitura esperado para o histórico', async () => {
    rpc.mockReturnValue(response({ data: { items: [summary()], total: 1, limit: 20, offset: 0 }, error: null }));

    await expect(fetchMyQuoteRequests()).resolves.toMatchObject({ total: 1, items: [expect.objectContaining({ id: quoteId })] });
    expect(rpc).toHaveBeenCalledWith('get_my_quote_requests', expect.objectContaining({ p_limit: 20, p_offset: 0 }));
  });

  it('não mascara JSON malformado como um histórico vazio', async () => {
    rpc.mockReturnValue(response({ data: { items: [summary({ status: 'spam' })], total: 1, limit: 20, offset: 0 }, error: null }));

    await expect(fetchMyQuoteRequests()).rejects.toThrow(CUSTOMER_AREA_GENERIC_MESSAGE);
  });

  it('rejeita detalhe e confirmação de ajuste com identificadores ou datas inválidas', async () => {
    rpc.mockReturnValueOnce(response({ data: { id: quoteId, protocol: 'PB26000001-0', status: 'new' }, error: null }))
      .mockReturnValueOnce(response({ data: { id: eventId, createdAt: 'ontem' }, error: null }));

    await expect(fetchMyQuoteRequest(quoteId)).rejects.toThrow(CUSTOMER_AREA_GENERIC_MESSAGE);
    await expect(requestMyQuoteAdjustment(quoteId, 'Preciso rever a quantidade.', 'request-001')).rejects.toThrow(CUSTOMER_AREA_GENERIC_MESSAGE);
  });

  it('traduz o limite de 3 ajustes pendentes em mensagem acionável', async () => {
    rpc.mockReturnValue(response({ data: null, error: { message: 'too_many_pending_adjustments' } }));

    await expect(requestMyQuoteAdjustment(quoteId, 'Preciso rever a quantidade.', 'request-001'))
      .rejects.toThrow(ADJUSTMENT_PENDING_LIMIT_MESSAGE);
  });

  it('traduz o estouro de 5 ajustes por hora em mensagem própria (CONTRACTS-rate_limit_adjustment)', async () => {
    rpc.mockReturnValue(response({ data: null, error: { message: 'rate_limit_exceeded' } }));

    await expect(requestMyQuoteAdjustment(quoteId, 'Preciso rever a quantidade.', 'request-001'))
      .rejects.toThrow('Você enviou 5 ajustes nesta última hora');
  });

  it('não transforma uma resposta de claim inesperada em sucesso', async () => {
    rpc.mockReturnValue(response({ data: { claimed: '1' }, error: null }));

    await expect(claimMyQuoteRequests()).rejects.toThrow(CUSTOMER_AREA_GENERIC_MESSAGE);
  });

  it('E-067: recusa desconhecida vira frase gen?rica e o texto do banco n?o chega ? tela', async () => {
    rpc.mockReturnValue(response({ data: null, error: { message: 'quota_exceeded (SQLSTATE P0003)' } }));

    const failure = requestMyQuoteAdjustment(quoteId, 'Preciso rever a quantidade.', 'request-001');
    await expect(failure).rejects.toThrow(CUSTOMER_AREA_GENERIC_MESSAGE);
    await expect(failure).rejects.toMatchObject({ originalMessage: 'quota_exceeded (SQLSTATE P0003)' });
  });

  it('corrige o telefone do pedido validando antes de chamar o banco', async () => {
    await expect(correctMyQuotePhone(quoteId, '123')).rejects.toThrow('telefone válido');
    await expect(correctMyQuotePhone('nao-e-uuid', '(11) 98765-4321')).rejects.toThrow('Não encontramos este pedido');
    expect(rpc).not.toHaveBeenCalled();

    rpc.mockReturnValue(response({ data: { updated: true, phone: '(11) 98765-4321' }, error: null }));
    await expect(correctMyQuotePhone(quoteId, '  (11) 98765-4321 ')).resolves.toBe('(11) 98765-4321');
    expect(rpc).toHaveBeenCalledWith('correct_my_quote_phone', { p_request_id: quoteId, p_phone: '(11) 98765-4321' });
  });

  it('traduz pedido encerrado ao corrigir o telefone', async () => {
    rpc.mockReturnValue(response({ data: null, error: { message: 'quote_request_not_open' } }));
    await expect(correctMyQuotePhone(quoteId, '(11) 98765-4321')).rejects.toThrow('não aceita mais alterações');
  });

  it('retira o consentimento de contato e exige o pedido encerrado na resposta', async () => {
    rpc.mockReturnValueOnce(response({ data: { status: 'closed', notificationsCancelled: 2 }, error: null }))
      .mockReturnValueOnce(response({ data: { status: 'new', notificationsCancelled: 0 }, error: null }));
    await expect(withdrawMyQuoteContactConsent(quoteId)).resolves.toEqual({ notificationsCancelled: 2 });
    expect(rpc).toHaveBeenCalledWith('withdraw_my_quote_contact_consent', { p_request_id: quoteId });
    await expect(withdrawMyQuoteContactConsent(quoteId)).rejects.toThrow(CUSTOMER_AREA_GENERIC_MESSAGE);
  });

  it('retira a cópia por WhatsApp de um pedido ou de todos', async () => {
    rpc.mockReturnValue(response({ data: { requests: 3, preferencesUpdated: 3, notificationsCancelled: 1 }, error: null }));
    await expect(withdrawMyWhatsappConsent()).resolves.toEqual({ requests: 3, preferencesUpdated: 3, notificationsCancelled: 1 });
    expect(rpc).toHaveBeenCalledWith('withdraw_my_whatsapp_consent', {});
    await withdrawMyWhatsappConsent(quoteId);
    expect(rpc).toHaveBeenLastCalledWith('withdraw_my_whatsapp_consent', { p_request_id: quoteId });
    await expect(withdrawMyWhatsappConsent('x')).rejects.toThrow('Não encontramos este pedido');
  });

  it('distingue pedidos do titular de pedidos realmente alterados e rejeita resposta sem preferencesUpdated', async () => {
    rpc.mockReturnValueOnce(response({ data: { requests: 3, preferencesUpdated: 0, notificationsCancelled: 0 }, error: null }))
      .mockReturnValueOnce(response({ data: { requests: 3, notificationsCancelled: 0 }, error: null }));
    await expect(withdrawMyWhatsappConsent()).resolves.toEqual({ requests: 3, preferencesUpdated: 0, notificationsCancelled: 0 });
    await expect(withdrawMyWhatsappConsent()).rejects.toThrow(CUSTOMER_AREA_GENERIC_MESSAGE);
  });
});
