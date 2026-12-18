import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkLeadShape } from '../../../api/_lib/schemas/lead.js';
import { normalizeLeadPayload } from '../../../api/_lib/contracts.js';
import { buildLeadNotes } from '../../../src/lib/leadNotes.js';
import { configureLeadEnvironment, FROZEN_NOW, mutate, quotePayload } from './leadContractHarness.js';

/**
 * Z-224: a nota compacta que o QuotePage monta precisa passar pelo mesmo
 * contrato do formulário — `contact.notes` até 800 caracteres, campanha e
 * briefing preservados. Se o formato da nota mudar sem o contrato acompanhar,
 * o vendedor perde o contexto do pedido.
 */
describe('Z-224: nota compacta do briefing no contrato do lead', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(FROZEN_NOW));
    configureLeadEnvironment();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('aceita a nota cheia dentro do payload de orcamento sem mexer em campanha e briefing', () => {
    const notes = buildLeadNotes({
      origin: 'quiz',
      campaign: { source: 'finder', moment: 'onboarding', audience: 'colaboradores', scale: '51-200', quantity: '50-200', mood: 'sustentavel' },
      briefing: { actionName: 'Boas-vindas 2026', budgetRange: '51-100', budgetScope: 'por-pessoa', eventDate: '2026-12-20', deadlineFlexibility: 'flexivel', responseChannel: 'whatsapp' },
      deadline: '2026-12-01',
      campaignName: 'Boas-vindas 2026',
      idea: 'Algo útil no primeiro dia',
      quizResult: 'Onboarding que acolhe',
      selectionUrl: `https://www.promobrindes.com.br/selecoes/compartilhada?s=${'a'.repeat(120)}`,
      freeNotes: 'Quero visual mais street e material reciclado.',
    });
    expect(notes).toContain('veio de: quiz');
    expect(notes).toContain('responder por: WhatsApp');
    expect(notes).toContain('observações: Quero visual mais street e material reciclado.');
    expect(notes.length).toBeLessThanOrEqual(800);

    const payload = mutate(quotePayload(), 'contact.notes', notes);
    expect(checkLeadShape('quote', payload)).toEqual({ ok: true });
    const normalized = normalizeLeadPayload('quote', payload);
    expect(normalized.contact.notes).toBe(notes);
    expect(normalized.campaign?.source).toBe('finder');
    expect(normalized.briefing?.responseChannel).toBe('whatsapp');
  });

  it('texto digitado no teto continua inteiro e dentro dos 800 caracteres', () => {
    const typed = 'texto que a pessoa escreveu '.repeat(30).trim().slice(0, 760);
    const notes = buildLeadNotes({
      origin: 'revista',
      campaign: { source: 'feed', mood: 'tech' },
      briefing: { budgetRange: 'a-definir', responseChannel: 'telefone' },
      deadline: '2026-12-01',
      campaignName: 'Ação de fim de ano',
      idea: 'Um brinde que fica na mesa',
      quizResult: 'Reconhecimento para o time',
      selectionUrl: `https://www.promobrindes.com.br/selecoes/compartilhada?s=${'b'.repeat(140)}`,
      freeNotes: typed,
    });
    expect(notes.length).toBeLessThanOrEqual(800);
    expect(notes.startsWith(typed)).toBe(true);

    const payload = mutate(quotePayload(), 'contact.notes', notes);
    expect(checkLeadShape('quote', payload)).toEqual({ ok: true });
    expect(normalizeLeadPayload('quote', payload).contact.notes).toBe(notes);
  });
});
