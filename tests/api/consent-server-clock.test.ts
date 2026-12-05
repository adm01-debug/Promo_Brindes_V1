import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { normalizeLeadPayload } from '../../api/_lib/contracts.js';

// E-188: o recibo de consentimento é datado pela hora do servidor. O acceptedAt
// do cliente é informativo: só vale quando é coerente com o relógio do servidor.
const SERVER_NOW = new Date('2026-12-04T12:00:00.000Z');

function contactBody(consent: Record<string, unknown>, submittedAt = SERVER_NOW.toISOString()) {
  return {
    source: 'site-promo-brindes-contact',
    clientRequestId: 'consent-server-clock-1',
    submittedAt,
    pageUrl: '',
    consent: { accepted: true, noticeVersion: '2026-09-08', ...consent },
    contact: { name: 'Ana Silva', email: 'ana@empresa.com.br', phone: '(11) 99999-9999', message: 'Quero um kit.', responseChannel: 'email' },
  };
}

describe('recibo de consentimento datado pelo servidor (E-188)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(SERVER_NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('grava o instante do servidor mesmo quando o cliente informa um dia atrás', () => {
    const normalized = normalizeLeadPayload('contact', contactBody({ acceptedAt: '2026-12-03T12:00:00.000Z' }));
    expect(normalized.consent.acceptedAt).toBe(SERVER_NOW.toISOString());
    expect(normalized.consent.accepted).toBe(true);
  });

  it('grava o instante do servidor quando o relógio do visitante está adiantado', () => {
    const normalized = normalizeLeadPayload('contact', contactBody({ acceptedAt: '2027-01-15T09:00:00.000Z' }));
    expect(normalized.consent.acceptedAt).toBe(SERVER_NOW.toISOString());
  });

  it('data o envio pelo servidor, mantendo a janela retroativa do cliente', () => {
    const recent = normalizeLeadPayload('contact', contactBody({ acceptedAt: new Date(SERVER_NOW.getTime() - 60_000).toISOString() }));
    expect(recent.submittedAt).toBe(SERVER_NOW.toISOString());

    expect(() => normalizeLeadPayload('contact', contactBody({}, '2026-11-20T12:00:00.000Z')))
      .toThrow('O campo submittedAt está fora da janela permitida.');
  });

  it('não exige mais que o front envie acceptedAt', () => {
    const normalized = normalizeLeadPayload('contact', contactBody({}));
    expect(normalized.consent).toEqual({ accepted: true, noticeVersion: '2026-09-08', acceptedAt: SERVER_NOW.toISOString() });
  });
});
