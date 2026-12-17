import { describe, expect, it } from 'vitest';
import { applySearchIntent, buildSearchIntentMessage, normalizeIntentTerm } from './searchIntent';

const plan = { groups: [['caneca', 'mug']], unknown: ['tech', 'evento'] };

describe('applySearchIntent', () => {
  it('soma termos do léxico que o dicionário não achou', () => {
    const result = applySearchIntent(plan, { termos: ['powerbank'] });
    expect(result.groups).toEqual([['caneca', 'mug'], ['powerbank']]);
    expect(result.source).toBe('assisted');
  });

  it('recusa termo fora do léxico e conta a recusa', () => {
    const result = applySearchIntent(plan, { termos: ['drone de brinquedo'] });
    expect(result.groups).toEqual([['caneca', 'mug']]);
    expect(result.rejected).toEqual(['drone de brinquedo']);
  });

  it('nunca aceita número nem palavra de preço', () => {
    const result = applySearchIntent(plan, { termos: ['100', 'barato'] });
    expect(result.groups).toEqual([['caneca', 'mug']]);
    expect(result.source).toBe('fallback');
  });

  it('não repete o que o dicionário já cobriu', () => {
    const result = applySearchIntent(plan, { termos: ['Mug'] });
    expect(result.groups).toEqual([['caneca', 'mug']]);
  });

  it('fora do tema limpa os grupos', () => {
    const result = applySearchIntent(plan, { foraDoTema: true, termos: ['caneca'] });
    expect(result).toMatchObject({ groups: [], inScope: false });
  });

  it('sem resposta do agente devolve o dicionário intacto', () => {
    const result = applySearchIntent(plan, null);
    expect(result.groups).toEqual([['caneca', 'mug']]);
    expect(result.source).toBe('fallback');
  });

  it('respeita o teto de três termos', () => {
    const result = applySearchIntent({ groups: [], unknown: [] }, { termos: ['caneca', 'copo', 'bone', 'mochila'] });
    expect(result.groups).toHaveLength(3);
  });
});

describe('normalizeIntentTerm', () => {
  it('tira acento e hífen', () => {
    expect(normalizeIntentTerm('Guarda-Chuva')).toBe('guarda chuva');
    expect(normalizeIntentTerm('Térmico')).toBe('termico');
  });
});

describe('buildSearchIntentMessage', () => {
  it('leva a consulta e o vocabulário fechado', () => {
    const message = buildSearchIntentMessage('brinde para evento de tech', ['tech']);
    expect(message).toContain('brinde para evento de tech');
    expect(message).toContain('powerbank');
    expect(message).toContain('foraDoTema');
  });
});
