import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');

/** Regressão: os rótulos novos de N-140 herdavam a cor clara da etapa e reprovavam o contraste. */
function luminance(hex: string) {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.split('').map((channel) => channel + channel).join('') : value;
  const channels = [0, 2, 4].map((offset) => Number.parseInt(full.slice(offset, offset + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map((channel) => (channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

describe('rótulos das etapas do orçamento', () => {
  it('o rótulo textual não herda a cor nem o círculo da etapa', () => {
    expect(css).toContain('.quote-steps li > .quote-steps__label { width: auto; height: auto; display: block; z-index: auto; font-size: inherit; color: inherit; background: transparent; border-radius: 0; }');
  });

  it('cada tipo de etapa mantém o texto branco sobre o cabeçalho azul', () => {
    expect(css).toContain('.quote-steps .is-complete > .quote-steps__label, .quote-steps .is-pending > .quote-steps__label { color: #fff; }');
    expect(css).toContain('.quote-steps .is-current > .quote-steps__label { color: #fff; }');
  });

  it('a legenda não usa o cinza de apoio mais claro', () => {
    expect(css).toContain('.quote-steps small { display: block; font-size: .74rem; letter-spacing: .06em; text-transform: uppercase; color: #fff; }');
  });

  it('o branco das etapas atinge 4,5:1 sobre o azul do cabeçalho', () => {
    const blue = /--blue:\s*(#[0-9a-f]{6})/i.exec(css)?.[1];
    expect(blue).toBeTruthy();
    const ratio = (luminance('#fff') + 0.05) / (luminance(blue ?? '#000000') + 0.05);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });
});
