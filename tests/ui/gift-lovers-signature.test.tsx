import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GiftLoversSignature } from '../../src/components/GiftLoversSignature';

// E-124: a fonte do crédito é um subconjunto com só os glifos de "by Promo".
const SUBSET_TEXT = 'by Promo';

describe('assinatura Gift Lovers', () => {
  it('usa o subconjunto de 1 KB da Inter, não o arquivo latino de 24 KB', () => {
    const css = readFileSync(join(process.cwd(), 'src/components/GiftLoversSignature.css'), 'utf8');
    expect(css).toContain("src: url('/fonts/inter-500-by-promo.woff2') format('woff2');");
    expect(css).not.toContain("url('@fontsource/inter");
    expect(statSync(join(process.cwd(), 'public/fonts/inter-500-by-promo.woff2')).size).toBeLessThan(4 * 1024);
  });

  it('o crédito só usa caracteres presentes no subconjunto', () => {
    for (const variant of ['manifesto', 'footer'] as const) {
      const { container, unmount } = render(<GiftLoversSignature variant={variant} />);
      const credit = container.querySelector('.gift-lovers__credit')?.textContent ?? '';
      expect(credit).toBe(SUBSET_TEXT);
      expect([...credit].every((character) => SUBSET_TEXT.includes(character))).toBe(true);
      unmount();
    }
  });
});
