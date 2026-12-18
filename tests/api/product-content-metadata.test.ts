import { describe, test, expect, afterEach, beforeEach, vi } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { productMetadata, type PublicProductRow } from '../../api/_lib/publicProductPage';

const BASE_ROW: PublicProductRow = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Caneca térmica',
  sku: '02469',
  slug: 'caneca-termica',
  short_description: 'Caneca de 350 ml',
  description: null,
  ai_summary: null,
  ai_description: null,
  primary_image_url: null,
  primary_image_fallback_url: null,
  set_image_url: null,
  og_image_url: null,
  images: [],
};

describe('productMetadata lê a camada de conteúdo por SKU (Z-138/Z-141)', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://www.promobrindes.com.br');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('sem indice de conteudo, usa o titulo/descricao do catalogo (comportamento atual)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'content-metadata-'));
    const metadata = productMetadata(BASE_ROW, join(dir, 'ausente.json'));
    expect(metadata.title).toBe('Caneca térmica | Promo Brindes');
    expect(metadata.description).toContain('Caneca de 350 ml');
    rmSync(dir, { recursive: true, force: true });
  });

  test('com SEO proprio no indice, usa o titulo e a descricao do conteudo', () => {
    const dir = mkdtempSync(join(tmpdir(), 'content-metadata-'));
    const indexPath = join(dir, 'indice.json');
    writeFileSync(indexPath, JSON.stringify({
      '02469': { sku: '02469', atualizadoEm: '2026-12-15', seo: { titulo: 'Abre com uma mão', descricao: 'Vai para a mesa no primeiro dia.' } },
    }));
    const metadata = productMetadata(BASE_ROW, indexPath);
    expect(metadata.title).toBe('Abre com uma mão | Promo Brindes');
    expect(metadata.description).toBe('Vai para a mesa no primeiro dia.');
    rmSync(dir, { recursive: true, force: true });
  });

  test('SEO do conteudo chega ao JSON-LD Product, que segue sem preco (Z-165)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'content-metadata-'));
    const indexPath = join(dir, 'indice.json');
    writeFileSync(indexPath, JSON.stringify({
      '02469': { sku: '02469', atualizadoEm: '2026-12-15', seo: { titulo: 'Abre com uma mao', descricao: 'Vai para a mesa no primeiro dia.' } },
    }));
    const metadata = productMetadata(BASE_ROW, indexPath);
    const texto = JSON.stringify(metadata.jsonLd);
    // O titulo aparece na tag <title>; o JSON-LD leva a descricao do conteudo.
    expect(metadata.title).toBe('Abre com uma mao | Promo Brindes');
    expect(texto).toContain('Vai para a mesa no primeiro dia.');
    expect(texto).not.toContain('"offers"');
    expect(texto).not.toContain('"price"');
    rmSync(dir, { recursive: true, force: true });
  });

  test('SKU que saiu do catalogo nunca chega aqui: handler responde 404 antes de ler o conteudo (Z-141)', async () => {
    // Guarda de regressão por leitura de código, não de execução: o handler só
    // chama productMetadata() depois de confirmar `product` não nulo
    // (api/product-page.ts), então um SKU ausente na view nunca aciona a
    // leitura da camada de conteúdo — ela não pode "vazar" resíduo.
    const handlerSource = await import('node:fs').then((fs) => fs.readFileSync('api/product-page.ts', 'utf8'));
    const notFoundBlock = handlerSource.indexOf('if (!product) {');
    const metadataCall = handlerSource.indexOf('productMetadata(product)');
    expect(notFoundBlock).toBeGreaterThan(-1);
    expect(metadataCall).toBeGreaterThan(notFoundBlock);
  });
});