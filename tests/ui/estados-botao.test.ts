import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const styles = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');

/**
 * N-109: o botão de texto era usado com `disabled`, mas não tinha passagem nem
 * estado desabilitado próprios.
 * N-110: todo botão desabilitado mostrava cursor de espera, mesmo sem esperar rede.
 */
describe('N-109 · estados do botão de texto', () => {
  it('tem passagem e desabilitado próprios', () => {
    expect(styles).toMatch(/\.text-button:hover:not\(:disabled\) \{[^}]*color:/);
    expect(styles).toMatch(/\.text-button:disabled \{[^}]*cursor: not-allowed/);
  });
});

describe('N-110 · cursor coerente com o motivo do bloqueio', () => {
  it('bloqueio comum usa cursor de indisponível; espera só no estado ocupado', () => {
    expect(styles).toMatch(/\.button:disabled,[^{]*\{ cursor: not-allowed/);
    expect(styles).toMatch(/\.button\[aria-busy='true'\]:disabled[^{]*\{ cursor: progress/);
    expect(styles).not.toMatch(/\.button:disabled, \.button\[aria-disabled='true'\] \{ cursor: wait/);
    // aria-disabled sem o atributo nativo (anexo processando) também deixa de mostrar espera.
    expect(styles).toMatch(/\.button\[aria-disabled='true'\]:not\(:disabled\) \{ cursor: not-allowed/);
  });
});
