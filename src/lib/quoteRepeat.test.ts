import { describe, expect, it, vi } from 'vitest';
import { clearQuoteRepeat, loadQuoteRepeat, repeatBriefingFields, saveQuoteRepeat } from './quoteRepeat';
import { clearPersonalQuoteStorage } from './personalDataReset';

describe('repetição de orçamento', () => {
  it('preserva apenas contexto de campanha e briefing por uma janela curta', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-09-10T12:00:00Z'));
    saveQuoteRepeat({ quoteId: 'quote-1', campaign: { source: 'finder', moment: 'onboarding' }, briefing: { actionName: 'Boas-vindas' } });
    expect(loadQuoteRepeat('quote-1')).toEqual({ quoteId: 'quote-1', campaign: { source: 'finder', moment: 'onboarding' }, briefing: { actionName: 'Boas-vindas' } });
    vi.advanceTimersByTime(30 * 60 * 1_000 + 1);
    expect(loadQuoteRepeat('quote-1')).toBeNull();
    clearQuoteRepeat();
    vi.useRealTimers();
  });

  it('não restaura briefing do titular anterior após a limpeza de sessão', () => {
    saveQuoteRepeat({ quoteId: 'quote-previous-account', briefing: { actionName: 'Campanha confidencial' } });
    expect(loadQuoteRepeat('quote-previous-account')?.briefing?.actionName).toBe('Campanha confidencial');

    clearPersonalQuoteStorage();

    expect(loadQuoteRepeat('quote-previous-account')).toBeNull();
  });
});

describe('mudancas de quantidade na repeticao (PF-43)', () => {
  it('guarda e devolve apenas mudancas validas', () => {
    saveQuoteRepeat({
      quoteId: 'quote-9',
      quantityChanges: [
        { name: 'Mochila', from: 40, to: 50 },
        { name: 'Caneca', from: 30, to: 30 },
        { name: '', from: 10, to: 20 },
      ],
    });
    expect(loadQuoteRepeat('quote-9')?.quantityChanges).toEqual([{ name: 'Mochila', from: 40, to: 50 }]);
  });

  it('descarta lixo gravado na sessao', () => {
    window.sessionStorage.setItem('promo-brindes:quote-repeat:v1', JSON.stringify({
      quoteId: 'quote-10', savedAt: new Date().toISOString(), quantityChanges: 'nao-e-lista',
    }));
    expect(loadQuoteRepeat('quote-10')?.quantityChanges ?? []).toEqual([]);
    expect(loadQuoteRepeat('quote-10')?.quoteId).toBe('quote-10');
  });

  it('N-153: nomeia só os campos que o orçamento anterior preencheu', () => {
    expect(repeatBriefingFields({ budgetRange: '26-50', responseChannel: 'email', eventDate: '2027-01-15', actionName: '  ' }))
      .toEqual(['verba', 'data do evento', 'canal de resposta']);
    expect(repeatBriefingFields(undefined)).toEqual([]);
  });
});
