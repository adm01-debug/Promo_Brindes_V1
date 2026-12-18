import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const styles = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');
const layout = readFileSync(join(process.cwd(), 'src/components/Layout.tsx'), 'utf8');

/**
 * N-111: o alvo de adicionar do cartão de produto tinha 40px no celular.
 * N-112: os links do rodapé não tinham altura mínima nem indicavam a página atual.
 */
describe('N-111 · alvo de adicionar no cartão', () => {
  it('sobe para 44px só na tela pequena', () => {
    const bloco = styles.slice(styles.indexOf('@media (max-width: 47.5em)'));
    expect(bloco).toMatch(/\.product-card__actions > \.button \{ min-height: 44px; \}/);
    expect(styles).toMatch(/\.button--compact \{ min-height: 40px/);
  });
});

describe('N-112 · rodapé com alvo e página atual', () => {
  it('links do rodapé têm 44px de altura', () => {
    expect(styles).toMatch(/\.footer-grid a \{ min-height: 44px; display: inline-flex/);
  });

  it('a página atual fica marcada no rodapé', () => {
    // N-131: a regra de página atual passou a ser compartilhada (navSectionForPath).
    // Z-104: o rodape passou a agrupar por tarefa, entao a fonte e
    // `navSectionsForTask`; o que importa e o link marcar a pagina atual.
    expect(layout).toMatch(/navSectionsForTask\(task\.id\)\.map\(\(section\) => <Link[^>]*aria-current=\{isCurrentNavPath\(location\.pathname, section\.to\) \? 'page'/);
    for (const rota of ['/sobre', '/contato', '/privacidade']) {
      expect(layout).toContain(`isCurrentNavPath(location.pathname, '${rota}') ? 'page'`);
    }
    expect(styles).toMatch(/\.footer-grid a\[aria-current='page'\]/);
  });
});
