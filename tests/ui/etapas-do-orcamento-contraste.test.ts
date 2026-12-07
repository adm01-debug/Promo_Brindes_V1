import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');

/** Regressão: os rótulos novos de N-140 herdavam a cor clara da etapa e reprovavam o contraste. */
describe('rótulos das etapas do orçamento', () => {
  it('o rótulo textual não herda a cor nem o círculo da etapa', () => {
    expect(css).toContain('.quote-steps li > .quote-steps__label { width: auto; height: auto; display: block; z-index: auto; font-size: inherit; color: inherit; background: transparent; border-radius: 0; }');
  });

  it('cada tipo de etapa tem cor de texto própria', () => {
    expect(css).toContain('.quote-steps .is-complete > .quote-steps__label, .quote-steps .is-pending > .quote-steps__label { color: var(--ink); }');
    expect(css).toContain('.quote-steps .is-current > .quote-steps__label { color: var(--ink); }');
  });

  it('a legenda não usa o cinza de apoio mais claro', () => {
    expect(css).toContain('.quote-steps small { display: block; font-size: .74rem; letter-spacing: .06em; text-transform: uppercase; color: #454a47; }');
  });
});
