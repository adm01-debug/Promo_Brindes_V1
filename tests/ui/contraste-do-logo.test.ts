import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(process.cwd(), 'src/components/brand/logo-upload.css'), 'utf8');

/** No celular a lista de cores tem duas colunas (36px + resto): o texto não pode cair na de 36px. */
describe('paleta do logo no celular', () => {
  it('o texto de contraste ocupa a linha inteira, não a coluna do quadrado de cor', () => {
    const celular = css.slice(css.indexOf('@media (max-width: 700px)'));
    expect(celular).toMatch(/\.brand-logo-upload__contrast,[^{}]*\{ grid-column: 1 \/ -1; \}/);
  });
});
