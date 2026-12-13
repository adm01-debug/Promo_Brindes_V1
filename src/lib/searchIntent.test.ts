import { describe, expect, it } from 'vitest';
import { buildIntentSuggestions } from './searchIntent';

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