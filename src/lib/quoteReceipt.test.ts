import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearQuoteReceipt, loadQuoteReceipt, parseQuoteReceipt, receiptPath, saveQuoteReceipt, type QuoteReceipt } from './quoteReceipt';

/**
 * N-014: a confirmação do briefing tem URL própria e lê o recibo do
 * armazenamento da sessão; ele é entrada não confiável, então precisa ser
 * validado, ter prazo e nunca quebrar a tela quando estiver corrompido.
 */
const receipt: QuoteReceipt = {
  protocol: 'PRM-123',
  contactName: 'Ana Souza',
  itemCount: 3,
  confirmations: { email: 'sent', whatsapp: 'unavailable' },
  assets: { status: 'pending', count: 2 },
  feedback: null,
  hasCampaign: true,
  createdAt: new Date().toISOString(),
};

describe('recibo do envio do briefing (N-014)', () => {
  beforeEach(() => window.sessionStorage.clear());
  afterEach(() => { vi.useRealTimers(); window.sessionStorage.clear(); });

  it('grava e lê o recibo da sessão', () => {
    saveQuoteReceipt(receipt);
    expect(loadQuoteReceipt()).toMatchObject({ protocol: 'PRM-123', itemCount: 3, hasCampaign: true });
  });

  it('valida os ids do anexo, que viram argumento de RPC na nova tentativa (NV-099)', () => {
    const parsed = parseQuoteReceipt({ ...receipt, assets: { status: 'pending', count: 2, ids: ['a1', 'b2'] } });
    expect(parsed?.assets?.ids).toEqual(['a1', 'b2']);
  });

  it('descarta id que não é texto, vazio ou longo demais, e limita a dez', () => {
    const sujo = ['ok', '', '   ', 7, null, { id: 'x' }, 'z'.repeat(65)];
    expect(parseQuoteReceipt({ ...receipt, assets: { status: 'pending', count: 2, ids: sujo } })?.assets?.ids).toEqual(['ok']);
    const muitos = Array.from({ length: 14 }, (_, i) => `id-${i}`);
    expect(parseQuoteReceipt({ ...receipt, assets: { status: 'pending', count: 14, ids: muitos } })?.assets?.ids).toHaveLength(10);
    expect(parseQuoteReceipt({ ...receipt, assets: { status: 'pending', count: 1, ids: 'nao-e-lista' } })?.assets?.ids).toBeUndefined();
    expect(parseQuoteReceipt({ ...receipt, assets: { status: 'pending', count: 1, ids: [] } })?.assets?.ids).toBeUndefined();
  });

  it('recusa recibo sem protocolo, com campo inválido ou que já venceu', () => {
    expect(parseQuoteReceipt({ createdAt: receipt.createdAt })).toBeNull();
    expect(parseQuoteReceipt({ protocol: 'X', createdAt: 'não é data' })).toBeNull();
    window.sessionStorage.setItem('promo:quote-receipt', JSON.stringify({ ...receipt, createdAt: '2020-01-01T00:00:00.000Z' }));
    expect(loadQuoteReceipt()).toBeNull();
  });

  it('corta o nome para exibição e normaliza os números', () => {
    const parsed = parseQuoteReceipt({ ...receipt, contactName: ` ${'a'.repeat(200)} `, itemCount: -4 });
    expect(parsed?.contactName).toHaveLength(120);
    expect(parsed?.itemCount).toBe(0);
  });

  it('ignora estado de anexo e feedback desconhecidos em vez de propagá-los', () => {
    const parsed = parseQuoteReceipt({ ...receipt, assets: { status: 'sumiu', count: 1 }, feedback: 'talvez' });
    expect(parsed?.assets).toBeUndefined();
    expect(parsed?.feedback).toBeNull();
  });

  it('JSON corrompido no armazenamento vira ausência de recibo', () => {
    window.sessionStorage.setItem('promo:quote-receipt', '{');
    expect(loadQuoteReceipt()).toBeNull();
  });

  it('limpá-lo apaga a confirmação da sessão', () => {
    saveQuoteReceipt(receipt);
    clearQuoteReceipt();
    expect(loadQuoteReceipt()).toBeNull();
  });

  it('a URL de confirmação carrega o protocolo escapado', () => {
    expect(receiptPath('PRM 12/3')).toBe('/orcamento/enviado/PRM%2012%2F3');
  });
});
