import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const styles = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');
const layout = readFileSync(join(process.cwd(), 'src/components/Layout.tsx'), 'utf8');

/**
 * N-107: o botão de seleção só existia quando havia itens, então o visitante
 * não descobria o mecanismo. Agora fica sempre no cabeçalho e, vazio, entra em
 * estado educativo reduzido.
 */
describe('N-107 · acesso permanente à seleção no celular', () => {
  it('o botão é sempre renderizado, com o estado vazio declarado', () => {
    expect(layout).toMatch(/selection-button\$\{cart\.itemCount === 0 \? ' selection-button--empty' : ''\}/);
    expect(layout).toMatch(/<button className=\{`selection-button/);
  });

  it('o estado vazio tem alvo reduzido mas ainda tocável', () => {
    expect(styles).toMatch(/\.selection-button--empty \{ min-width: 44px; height: 44px/);
  });
});
