import { describe, test, expect } from 'vitest';
import { loadProductContent } from './productContent';

describe('loadProductContent (Z-138)', () => {
  test('retorna null quando o SKU nao tem arquivo de conteudo', async () => {
    const content = await loadProductContent('00000', {});
    expect(content).toBeNull();
  });

  test('retorna null quando o SKU esta vazio, sem consultar o mapa de modulos', async () => {
    let called = false;
    const moduleMap = {
      '../../content/produtos/00000.json': async () => {
        called = true;
        return { sku: '00000', atualizadoEm: '2026-12-15' };
      },
    };
    const content = await loadProductContent('', moduleMap);
    expect(content).toBeNull();
    expect(called).toBe(false);
  });

  test('importa o JSON do SKU aberto via import dinamico', async () => {
    const moduleMap = {
      '../../content/produtos/02469.json': async () => ({
        sku: '02469',
        atualizadoEm: '2026-12-15',
        seo: { titulo: 'Caneca térmica' },
      }),
    };
    const content = await loadProductContent('02469', moduleMap);
    expect(content?.seo?.titulo).toBe('Caneca térmica');
  });

  test('erro no import dinamico vira null, nunca throw', async () => {
    const moduleMap = {
      '../../content/produtos/02469.json': async () => {
        throw new Error('falha de rede do chunk');
      },
    };
    await expect(loadProductContent('02469', moduleMap)).resolves.toBeNull();
  });

  test('caminho relativo de midia vira URL do proxy; URL completa e caminho do site ficam (Z-068)', async () => {
    const ficha = {
      sku: '02469',
      atualizadoEm: '2026-12-15',
      videoUso: { mp4: 'produtos/02469/uso.mp4', poster: 'produtos/02469/uso.jpg' },
      tamanhoNaMao: { foto: 'produtos/02469/mao.jpg' },
      texturas: [{ foto: 'produtos/02469/tex1.jpg', origem: 'promo' as const, alt: 'Capa de PU' }],
      tecnicas: [{ id: 'laser', amostra: 'tecnicas/laser-pu.jpg' }, { id: 'silk', amostra: '/images/silk.jpg' }],
      naVidaReal: [{ foto: 'https://cdn.exemplo/uso.jpg', origem: 'promo' as const, legenda: 'Na mesa', autorizacao: { arquivo: 'a.pdf', data: '2026-12-01' } }],
    };
    const content = await loadProductContent('02469', { '../../content/produtos/02469.json': async () => ficha });
    const proxy = 'https://promo-brindes-images.adm01.workers.dev';
    expect(content?.videoUso).toEqual({ mp4: `${proxy}/produtos/02469/uso.mp4`, poster: `${proxy}/produtos/02469/uso.jpg` });
    expect(content?.tamanhoNaMao?.foto).toBe(`${proxy}/produtos/02469/mao.jpg`);
    expect(content?.texturas?.[0]?.foto).toBe(`${proxy}/produtos/02469/tex1.jpg`);
    expect(content?.tecnicas?.map((item) => item.amostra)).toEqual([`${proxy}/tecnicas/laser-pu.jpg`, '/images/silk.jpg']);
    expect(content?.naVidaReal?.[0]?.foto).toBe('https://cdn.exemplo/uso.jpg');
    // O modulo importado nao muda: a segunda leitura nao pode duplicar o prefixo.
    expect(ficha.videoUso.mp4).toBe('produtos/02469/uso.mp4');
  });

  test('nenhuma ficha publica desenho provisorio como foto do produto (Z-146/Z-147)', () => {
    const fichas = import.meta.glob('../../content/produtos/*.json', { eager: true, import: 'default' });
    const comDesenho = Object.entries(fichas)
      .filter(([, ficha]) => JSON.stringify(ficha).includes('content-media/'))
      .map(([arquivo]) => arquivo);
    expect(Object.keys(fichas).length).toBeGreaterThan(0);
    expect(comDesenho).toEqual([]);
  });
});
