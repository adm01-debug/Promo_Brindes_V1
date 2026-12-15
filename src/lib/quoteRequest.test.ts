import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildEmailHref, buildQuotePayload, sanitizeLeadPageUrl, submitQuoteRequest } from './quoteRequest';
import type { QuoteContact, QuoteItem } from '../types';
import { PRIVACY_NOTICE_VERSION } from '../../shared/privacyNotice';

const contact: QuoteContact = {
  name: 'Ana Silva',
  company: 'Empresa Exemplo',
  email: 'ana@empresa.com.br',
  phone: '(11) 99999-9999',
  city: 'São Paulo / SP',
  deadline: '2026-12-01',
  notes: 'Evento de relacionamento',
  privacyAccepted: true,
  whatsappCopyAccepted: true,
};

const items: QuoteItem[] = [{
  key: '11111111-1111-4111-8111-111111111111::verde',
  productId: '11111111-1111-4111-8111-111111111111',
  slug: 'produto',
  name: 'Mochila Executiva',
  sku: 'MO-42',
  imageUrl: '/mochila.webp',
  quantity: 250,
  minQuantity: 50,
  colorName: 'Verde',
  decisionGroup: 'alternative',
}];

describe('solicitação de orçamento', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('separa o consentimento do contato e registra versão e instante', () => {
    const payload = buildQuotePayload(contact, items, 'https://site.test/orcamento', '2026-09-08T12:00:00.000Z', 'request-quote-1', { source: 'finder', moment: 'onboarding', audience: 'colaboradores' }, { actionName: 'Boas-vindas 2026', budgetRange: '51-100', responseChannel: 'whatsapp' });
    expect(payload.contact).not.toHaveProperty('privacyAccepted');
    expect(payload.contact).not.toHaveProperty('whatsappCopyAccepted');
    expect(payload).toMatchObject({
      source: 'site-promo-brindes',
      items,
      pageUrl: 'https://site.test/orcamento',
      // E-188: o instante do aceite é carimbado pelo servidor, não vem do front.
      consent: { accepted: true, noticeVersion: PRIVACY_NOTICE_VERSION },
      clientRequestId: 'request-quote-1',
      campaign: { source: 'finder', moment: 'onboarding', audience: 'colaboradores' },
      briefing: { actionName: 'Boas-vindas 2026', budgetRange: '51-100', responseChannel: 'whatsapp' },
      notificationPreferences: { emailCopy: true, whatsappCopy: true },
    });
  });

  it('gera um e-mail com produtos, quantidade, cor e contato', () => {
    const href = buildEmailHref(buildQuotePayload(contact, items), 'comercial@promo.test');
    expect(decodeURIComponent(href)).toContain('mailto:comercial@promo.test');
    expect(decodeURIComponent(href)).toContain('Olá, time de especialistas da Promo Brindes!');
    expect(decodeURIComponent(href)).toContain('Mochila Executiva — cód. MO-42 — 250 un. — cor: Verde');
    expect(decodeURIComponent(href)).toContain('Empresa: Empresa Exemplo');
    expect(decodeURIComponent(href)).toContain('prioridade: alternativa');
  });

  it('E-190: o prazo sai por extenso em português no e-mail, não em AAAA-MM-DD', () => {
    const body = decodeURIComponent(buildEmailHref(buildQuotePayload(contact, items), 'comercial@promo.test'));
    expect(body).toContain('Prazo desejado: 1 de dezembro de 2026');
    expect(body).not.toContain('2026-12-01');
    const invalido = decodeURIComponent(buildEmailHref(buildQuotePayload({ ...contact, deadline: '2026-02-31' }, items), 'comercial@promo.test'));
    expect(invalido).toContain('Prazo desejado: 2026-02-31');
  });

  it('não transmite um complemento opcional vazio ou manipulado', () => {
    const payload = buildQuotePayload(contact, items, undefined, undefined, undefined, undefined, { budgetRange: 'forjado' as never });
    expect(payload.briefing).toBeUndefined();
  });

  it('remove query, fragmento e credenciais da URL antes de montar o payload', () => {
    expect(sanitizeLeadPageUrl('https://ana:token@site.test/orcamento?email=ana%40empresa.test#codigo')).toBe('https://site.test/orcamento');
    expect(buildQuotePayload(contact, items, 'https://site.test/orcamento?email=ana%40empresa.test#codigo').pageUrl).toBe('https://site.test/orcamento');
    expect(sanitizeLeadPageUrl('javascript:alert(1)')).toBe('');
  });

  it('bloqueia endpoint sem HTTPS antes de transmitir dados pessoais', async () => {
    vi.stubEnv('VITE_QUOTE_REQUEST_ENDPOINT', 'http://inseguro.test/lead');
    await expect(submitQuoteRequest(buildQuotePayload(contact, items))).rejects.toThrow('Não conseguimos enviar agora. Tente novamente em alguns instantes.');
  });

  it('bloqueia uma URL HTTPS incompleta', async () => {
    vi.stubEnv('VITE_QUOTE_REQUEST_ENDPOINT', 'https://');
    await expect(submitQuoteRequest(buildQuotePayload(contact, items))).rejects.toThrow('Não conseguimos enviar agora. Tente novamente em alguns instantes.');
  });

  it('preserva o canal indisponível em vez de rebaixá-lo para não solicitado', async () => {
    vi.stubEnv('VITE_QUOTE_REQUEST_ENDPOINT', '/api/quote-requests');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(
      JSON.stringify({ requestId: 'a2d1f4c6-1111-4222-8333-444455556666', confirmations: { email: 'sent', whatsapp: 'unavailable' } }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    )));
    const result = await submitQuoteRequest(buildQuotePayload(contact, items));
    // O validador antigo só aceitava sent/pending e jogava o resto em
    // not_requested, que negaria o consentimento dado pelo visitante.
    expect(result).toMatchObject({ mode: 'endpoint', confirmations: { email: 'sent', whatsapp: 'unavailable' } });
  });

  it('preserva e-mail indisponível em vez de rebaixá-lo para pendente', async () => {
    vi.stubEnv('VITE_QUOTE_REQUEST_ENDPOINT', '/api/quote-requests');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(
      JSON.stringify({ requestId: 'a2d1f4c6-1111-4222-8333-444455556666', confirmations: { email: 'unavailable', whatsapp: 'sent' } }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    )));
    const result = await submitQuoteRequest(buildQuotePayload(contact, items));
    // Sem provedor de e-mail, a API marca unavailable; o cliente não pode
    // rebaixar para pending e voltar a prometer 'Registrado para envio'.
    expect(result).toMatchObject({ mode: 'endpoint', confirmations: { email: 'unavailable', whatsapp: 'sent' } });
  });
});
