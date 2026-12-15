// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// N-076: a primeira visita não pode esperar o bundle para mostrar algo.
const html = readFileSync('index.html', 'utf8');
const main = readFileSync('src/main.tsx', 'utf8');

describe('conteúdo inicial no documento (N-076)', () => {
  it('o contêiner traz um esqueleto decorativo antes do script', () => {
    const raiz = html.slice(html.indexOf('<div id="app-boot"'), html.indexOf('<div id="root">'));
    expect(raiz).not.toBe('');
    expect(raiz).toContain('aria-hidden="true"');
    expect(raiz).toContain('Promo Brindes');
    expect(html.indexOf('id="app-boot"')).toBeLessThan(html.indexOf('<script type="module"'));
  });

  it('o esqueleto é removido quando a aplicação monta', () => {
    expect(main).toMatch(/document\.getElementById\('app-boot'\)\?\.remove\(\)/);
    expect(main.indexOf("getElementById('app-boot')")).toBeLessThan(main.indexOf('createRoot(root).render'));
  });
});