import { beforeEach, describe, expect, it } from 'vitest';
import {
  quoteBriefingFingerprint,
  readLastSentBriefing,
  rememberSentBriefing,
  SIMILAR_BRIEFING_WINDOW_MS,
  similarBriefingNotice,
  similarSentBriefingMinutes,
} from './similarBriefing';
import { STORAGE_KEYS } from './storageKeys';
import type { QuoteItem } from '../types';

const items: QuoteItem[] = [
  { key: 'p1::verde', productId: 'p1', slug: 'mochila', name: 'Mochila', sku: 'MO-42', imageUrl: '', quantity: 100, minQuantity: 50, colorName: 'Verde', colorHex: '#00aa66', decisionGroup: 'alternative' },
  { key: 'p2::azul', productId: 'p2', slug: 'caneca', name: 'Caneca', sku: 'CA-10', imageUrl: '', quantity: 100, minQuantity: 50, colorName: 'Azul', colorHex: '#0055aa' },
];

const base = {
  email: 'Ana@Empresa.com.br ',
  notes: 'Evento',
  items,
  campaign: { source: 'finder' as const, moment: 'onboarding' as const, audience: 'colaboradores' as const, scale: '51-200' as const, mood: 'sustentavel' as const },
  briefing: { actionName: 'Boas-vindas', budgetRange: '51-100' as const, responseChannel: 'whatsapp' as const },
};

beforeEach(() => window.sessionStorage.clear());

describe('similarBriefing (Z-224/H08)', () => {
  it('gera a mesma impressao digital para o mesmo conteudo, em qualquer ordem de itens', () => {
    const a = quoteBriefingFingerprint(base);
    const b = quoteBriefingFingerprint({ ...base, email: 'ana@empresa.com.br', notes: '  Evento  ', items: [...items].reverse() });
    expect(a).toMatch(/^[0-9a-f]{8}$/);
    expect(b).toBe(a);
  });

  it('muda a impressao digital quando muda item, quantidade, briefing ou texto', () => {
    const a = quoteBriefingFingerprint(base);
    expect(quoteBriefingFingerprint({ ...base, items: [{ ...items[0]!, quantity: 150 }, items[1]!] })).not.toBe(a);
    expect(quoteBriefingFingerprint({ ...base, notes: 'Outro texto' })).not.toBe(a);
    expect(quoteBriefingFingerprint({ ...base, briefing: { ...base.briefing, responseChannel: 'email' } })).not.toBe(a);
    expect(quoteBriefingFingerprint({ ...base, items: [items[0]!] })).not.toBe(a);
  });

  it('avisa em minutos so para o mesmo envio dentro de uma hora', () => {
    const fingerprint = quoteBriefingFingerprint(base);
    const sentAt = 1_000_000;
    rememberSentBriefing(fingerprint, sentAt);
    expect(readLastSentBriefing()).toEqual({ fingerprint, sentAt });
    expect(similarSentBriefingMinutes(fingerprint, sentAt + 30_000)).toBe(0);
    expect(similarSentBriefingMinutes(fingerprint, sentAt + 90_000)).toBe(1);
    expect(similarSentBriefingMinutes(fingerprint, sentAt + 10 * 60_000)).toBe(10);
    expect(similarSentBriefingMinutes('deadbeef', sentAt + 60_000)).toBeNull();
    expect(similarSentBriefingMinutes(fingerprint, sentAt + SIMILAR_BRIEFING_WINDOW_MS + 1)).toBeNull();
    expect(similarSentBriefingMinutes(fingerprint, sentAt - 1_000)).toBeNull();
  });

  it('ignora armazenamento corrompido ou com hash invalido', () => {
    window.sessionStorage.setItem(STORAGE_KEYS.lastSentBriefing.name, '{quebrado');
    expect(readLastSentBriefing()).toBeNull();
    window.sessionStorage.setItem(STORAGE_KEYS.lastSentBriefing.name, JSON.stringify({ fingerprint: 'nao-e-hash', sentAt: 1 }));
    expect(readLastSentBriefing()).toBeNull();
    rememberSentBriefing('nao-e-hash');
    expect(readLastSentBriefing()).toBeNull();
  });

  it('escreve a mensagem com singular e plural', () => {
    expect(similarBriefingNotice(0)).toBe('Você enviou um briefing parecido há menos de 1 minuto.');
    expect(similarBriefingNotice(1)).toBe('Você enviou um briefing parecido há 1 minuto.');
    expect(similarBriefingNotice(5)).toBe('Você enviou um briefing parecido há 5 minutos.');
  });
});
