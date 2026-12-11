import { describe, test, expect, afterEach } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readProductContent, resetProductContentCacheForTests } from '../../api/_lib/productContent';

describe('readProductContent (Z-138)', () => {
  afterEach(() => {
    resetProductContentCacheForTests();
  });

  test('retorna null quando o indice nao existe', () => {
    const dir = mkdtempSync(join(tmpdir(), 'content-index-'));
    const indexPath = join(dir, 'ausente.json');
    expect(readProductContent('02469', indexPath)).toBeNull();
    rmSync(dir, { recursive: true, force: true });
  });

  test('retorna null quando o SKU nao esta no indice', () => {
    const dir = mkdtempSync(join(tmpdir(), 'content-index-'));
    const indexPath = join(dir, 'indice.json');
    writeFileSync(indexPath, JSON.stringify({ '00001': { sku: '00001', atualizadoEm: '2026-12-15' } }));
    expect(readProductContent('02469', indexPath)).toBeNull();
    rmSync(dir, { recursive: true, force: true });
  });

  test('retorna o conteudo do SKU quando presente', () => {
    const dir = mkdtempSync(join(tmpdir(), 'content-index-'));
    const indexPath = join(dir, 'indice.json');
    writeFileSync(indexPath, JSON.stringify({ '02469': { sku: '02469', atualizadoEm: '2026-12-15', seo: { titulo: 'Caneca' } } }));
    const content = readProductContent('02469', indexPath);
    expect(content?.seo?.titulo).toBe('Caneca');
    rmSync(dir, { recursive: true, force: true });
  });

  test('indice invalido (JSON corrompido) retorna null em vez de lancar', () => {
    const dir = mkdtempSync(join(tmpdir(), 'content-index-'));
    const indexPath = join(dir, 'indice.json');
    writeFileSync(indexPath, '{ invalido');
    expect(readProductContent('02469', indexPath)).toBeNull();
    rmSync(dir, { recursive: true, force: true });
  });

  test('SKU vazio retorna null sem tocar no indice', () => {
    expect(readProductContent('', 'caminho/que/nao/existe.json')).toBeNull();
  });
});