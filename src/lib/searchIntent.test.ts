import { describe, expect, it } from 'vitest';
import { buildIntentSuggestions, buildSimilarIntentSuggestions } from './searchIntent';

describe('buildIntentSuggestions (Z-063)', () => {
  it('traduz o pedido falado no recorte de campanha', () => {
    const [first] = buildIntentSuggestions('brinde para evento de tech');
    expect(first?.kind).toBe('campaign');
    expect(first?.campaign).toEqual({ moment: 'evento', mood: 'tech' });
    expect(first?.label).toContain('evento');
  });

  it('encontra o publico pelo nome', () => {
    const suggestions = buildIntentSuggestions('colaboradores');
    expect(suggestions[0]?.campaign?.audience).toBe('colaboradores');
  });

  it('mantem codigo de produto como codigo e ignora texto curto', () => {
    expect(buildIntentSuggestions('SKU-12345')).toEqual([]);
    expect(buildIntentSuggestions('b')).toEqual([]);
  });

  it('devolve a mesma lista guardada em cache para a mesma digitacao', () => {
    expect(buildIntentSuggestions('evento premium')).toBe(buildIntentSuggestions('evento premium'));
  });
});

describe('buildSimilarIntentSuggestions (Z-064)', () => {
  it('oferece ate 3 intencoes parecidas com o termo que nao achou nada', () => {
    const suggestions = buildSimilarIntentSuggestions('brinde evento');
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions.length).toBeLessThanOrEqual(3);
    expect(suggestions.every((item) => item.kind === 'campaign' && item.campaign)).toBe(true);
    expect(suggestions[0]?.label).toContain('evento');
  });

  it('quando o termo ja diz a intencao, ela vem primeiro e o recorte resolve o vazio', () => {
    expect(buildSimilarIntentSuggestions('brinde tech para evento')[0]?.label).toBe('Brinde tech para evento');
    expect(buildSimilarIntentSuggestions('squeeze')).toEqual([]);
  });

  it('mantem codigo de produto como codigo', () => {
    expect(buildSimilarIntentSuggestions('SKU-12345')).toEqual([]);
  });
});