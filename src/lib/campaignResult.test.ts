import { describe, expect, it } from 'vitest';
import {
  CAMPAIGN_AUDIENCES,
  CAMPAIGN_MOODS,
  CAMPAIGN_MOMENTS,
  CAMPAIGN_SCALES,
  type CampaignSelection,
} from './campaignPresets';
import {
  CAMPAIGN_NAME_LIMIT,
  EXPLORED_RESULT_NAME,
  RESULT_NAMES,
  campaignResult,
  cleanCampaignName,
  resultSkus,
} from './campaignResult';
import { CURADOS_SKUS } from './feedCurados';

// Z-090/C05: nenhum nome ou mecanica pode classificar a campanha negativamente.
const BLOCKED = ['ruim', 'pior', 'fraco', 'falha', 'erro', 'errado', 'sem graça', 'sem graca', 'chato'];

function selections(): CampaignSelection[] {
  const all: CampaignSelection[] = [];
  for (const moment of CAMPAIGN_MOMENTS) {
    for (const audience of CAMPAIGN_AUDIENCES) {
      for (const scale of CAMPAIGN_SCALES) {
        for (const mood of CAMPAIGN_MOODS) {
          all.push({ moment: moment.value, audience: audience.value, scale: scale.value, mood: mood.value });
        }
      }
    }
  }
  return all;
}

describe('resultado do quiz (Z-090)', () => {
  it('percorre todas as combinacoes com nome aprovado, 3 mecanicas e 6 SKUs distintos dos curados', () => {
    const combos = selections();
    expect(combos).toHaveLength(600);
    const seenNames = new Set<string>();
    for (const selection of combos) {
      const result = campaignResult(selection);
      seenNames.add(result.name);
      expect(RESULT_NAMES).toContain(result.name);
      expect(result.mechanics).toHaveLength(3);
      expect(new Set(result.mechanics).size).toBe(3);
      expect(result.skus).toHaveLength(6);
      expect(new Set(result.skus).size).toBe(6);
      for (const sku of result.skus) expect(CURADOS_SKUS).toContain(sku);
      const text = [result.name, ...result.mechanics].join(' ').toLowerCase();
      for (const word of BLOCKED) expect(text).not.toContain(word);
      expect(result.explored).toBe(false);
    }
    expect(seenNames.size).toBe(RESULT_NAMES.length);
  });

  it('sem respostas entrega o resultado neutro com seis curados variados (C12)', () => {
    const result = campaignResult({});
    expect(result.explored).toBe(true);
    expect(result.name).toBe(EXPLORED_RESULT_NAME);
    expect(result.momentLabel).toBeUndefined();
    expect(result.skus).toHaveLength(6);
  });

  it('o nome digitado vale sobre o sugerido e cabe em 40 caracteres sem URL (C04)', () => {
    expect(campaignResult({ moment: 'evento' }, '  Kickoff 2027  ').name).toBe('Kickoff 2027');
    expect(cleanCampaignName('kickoff https://exemplo.com/time')).toBe('kickoff');
    expect(cleanCampaignName('a'.repeat(60))).toHaveLength(CAMPAIGN_NAME_LIMIT);
    expect(cleanCampaignName('   ')).toBe('');
    expect(campaignResult({ moment: 'evento' }, '   ').name).toBe(campaignResult({ moment: 'evento' }).name);
  });

  it('a mesma selecao devolve o mesmo nome e os mesmos SKUs, e selecoes diferentes variam', () => {
    const first = campaignResult({ moment: 'sazonal', mood: 'afetivo' });
    expect(campaignResult({ moment: 'sazonal', mood: 'afetivo' })).toEqual(first);
    expect(resultSkus({ moment: 'sazonal' })).toHaveLength(6);
    expect(resultSkus({ moment: 'onboarding' })).not.toEqual(resultSkus({ moment: 'reconhecimento' }));
  });
});
