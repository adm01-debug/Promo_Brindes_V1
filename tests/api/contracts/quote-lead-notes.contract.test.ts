import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkLeadShape } from '../../../api/_lib/schemas/lead.js';
import { normalizeLeadPayload } from '../../../api/_lib/contracts.js';
import { configureLeadEnvironment, FROZEN_NOW, mutate, quotePayload } from './leadContractHarness.js';

/**
 * Z-224: a nota compacta que o QuotePage monta viaja em `contact.notes` (único
 * campo de observação do contrato, até 800 caracteres). O formato é coberto em
 * `src/lib/leadNotes.test.ts`; aqui garantimos que a nota cheia — com link,
 * texto digitado e acentuação — passa no schema e no normalizador sem perder
 * campanha nem briefing. Se um dos dois cortar ou rejeitar a nota, o vendedor
 * perde o contexto do pedido.
 */
const LINK = 'https://www.promobrindes.com.br/selecoes/compartilhada?s=eyJpdGVtcyI6W3sia2V5IjoiMTExMTExMTEtMTExMS00MTExLTgxMTEtMTExMTExMTExMTExIn1dLCJjYW1wYWlnbiI6eyJzb3VyY2UiOiJmaW5kZXIifX0';

function compactNotes(free: string): string {
  return [
    'veio de: quiz',
    'nome da campanha: Boas-vindas 2026',
    'público: Colaboradores (51–200 pessoas)',
    'verba: De R$ 51 a R$ 100 por pessoa',
    'prazo: 1º de dezembro de 2026 (flexível); evento em 20 de dezembro de 2026',
    'ideia: Algo útil no primeiro dia',
    'estilo: Sustentável',
    'resultado do quiz: Onboarding que acolhe',
    'responder por: WhatsApp',
    `seleção: ${LINK}`,
    `observações: ${free}`,
  ].join('\n');
}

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

  it('aceita a nota cheia sem mexer em campanha, briefing e prazo', () => {
    const notes = compactNotes('Quero visual mais street e material reciclado.');
    expect(notes.length).toBeLessThanOrEqual(800);

    const payload = mutate(quotePayload(), 'contact.notes', notes);
    expect(checkLeadShape('quote', payload)).toEqual({ ok: true });
    const normalized = normalizeLeadPayload('quote', payload);
    if (!('campaign' in normalized)) throw new Error('normalizador devolveu payload de contato para um orçamento');
    expect(normalized.contact.notes).toBe(notes);
    expect(normalized.contact.deadline).toBe('2026-12-01');
    expect(normalized.campaign?.source).toBe('finder');
    expect(normalized.campaign?.mood).toBe('sustentavel');
    expect(normalized.briefing?.responseChannel).toBe('whatsapp');
    expect(normalized.briefing?.actionName).toBe('Boas-vindas 2026');
  });

  it('recusa nota acima de 800 caracteres mesmo com o resto do payload valido', () => {
    const notes = compactNotes('x'.repeat(900 - 'veio de: quiz'.length));
    const payload = mutate(quotePayload(), 'contact.notes', notes);
    expect(notes.length).toBeGreaterThan(800);
    expect(checkLeadShape('quote', payload)).not.toEqual({ ok: true });
    expect(() => normalizeLeadPayload('quote', payload)).toThrow();
  });

  it('mantem o texto livre original quando a nota tem so o que a pessoa digitou', () => {
    const payload = mutate(quotePayload(), 'contact.notes', 'Evento');
    const normalized = normalizeLeadPayload('quote', payload);
    if (!('campaign' in normalized)) throw new Error('normalizador devolveu payload de contato para um orçamento');
    expect(normalized.contact.notes).toBe('Evento');
  });
});