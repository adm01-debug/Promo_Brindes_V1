import { describe, expect, it } from 'vitest';
import { CAMPAIGN_CARD_HEIGHT, CAMPAIGN_CARD_WIDTH, campaignCardColor, campaignCardSvg } from './campaignCard.js';

describe('Z-243: cartão da campanha', () => {
  it('mantém a medida 1200x630 de todas as capas sociais', () => {
    const svg = campaignCardSvg({ n: 'Time de vendas', r: ['Escala: 200 pessoas'] });
    expect(svg).toContain(`width="${CAMPAIGN_CARD_WIDTH}"`);
    expect(svg).toContain(`height="${CAMPAIGN_CARD_HEIGHT}"`);
    expect(svg).toContain('Escala: 200 pessoas');
  });

  it('só aceita cor hex no estilo', () => {
    expect(campaignCardColor('#FF6B5F')).toBe('#ff6b5f');
    expect(campaignCardColor('red')).toBeNull();
    expect(campaignCardColor('#fff')).toBeNull();
  });

  it('corta texto longo sem quebrar o desenho', () => {
    const svg = campaignCardSvg({ n: 'a'.repeat(200) });
    expect(svg).toContain('…');
    expect(svg.length).toBeLessThan(4000);
  });
});
