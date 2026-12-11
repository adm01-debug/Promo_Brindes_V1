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
});