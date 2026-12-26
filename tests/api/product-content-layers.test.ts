/**
 * Z-168 — as camadas da ficha precisam existir no HTML do servidor (Z-026).
 *
 * Quem chega sem JavaScript (rastreador, IA, navegador travado) enxerga o que
 * `contentLayers` devolver. O e2e com `javaScriptEnabled: false` depende de um
 * deployment real, entao a regra fica travada aqui, no que monta o HTML.
 */
import { describe, expect, it } from 'vitest';
import { contentLayers } from '../../api/_lib/publicProductPage.js';

describe('camadas da ficha no HTML do servidor (Z-168)', () => {
  it('leva as tecnicas com o nome amigavel, e nao o id interno', () => {
    const camadas = contentLayers({
      tecnicas: [
        { id: 'laser', nomeAmigavel: 'Grava\u00e7\u00e3o a laser' },
        { id: 'sublimacao' },
      ],
    } as never);
    expect(camadas).toEqual([
      { heading: 'Técnicas de personalização', text: 'Grava\u00e7\u00e3o a laser, sublimacao' },
    ]);
  });

  it('so fala em combina com quando ha pelo menos dois SKUs', () => {
    expect(contentLayers({ combinaCom: ['03006'] } as never)).toEqual([]);
    expect(contentLayers({ combinaCom: ['03006', '02469'] } as never)).toEqual([
      { heading: 'Combina com', text: '03006, 02469' },
    ]);
  });

  it('na vida real so entra a foto com autorizacao completa e legenda', () => {
    const camadas = contentLayers({
      naVidaReal: [
        { legenda: 'Na mesa do escrit\u00f3rio.', autorizacao: { arquivo: 'a.pdf', data: '2026-01-05' } },
        { legenda: 'Sem autoriza\u00e7\u00e3o.', autorizacao: {} },
      ],
    } as never);
    expect(camadas).toEqual([{ heading: 'Na vida real', text: 'Na mesa do escrit\u00f3rio.' }]);
  });

  it('produto sem ficha nao gera bloco vazio', () => {
    expect(contentLayers(null)).toEqual([]);
    expect(contentLayers({} as never)).toEqual([]);
  });
});
