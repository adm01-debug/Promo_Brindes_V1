import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const layout = readFileSync(join(process.cwd(), 'src/components/Layout.tsx'), 'utf8');
const styles = readFileSync(join(process.cwd(), 'src/styles.css'), 'utf8');

/**
 * N-113: telefone e contato por mensagem desapareciam no celular, porque só
 * existiam na barra de utilidades e no rodapé.
 */
describe('N-113 · contato acessível no celular', () => {
  it('o menu de celular termina com telefone e WhatsApp', () => {
    const menu = layout.slice(layout.indexOf('aria-label="Navegação móvel"'));
    const contato = menu.slice(menu.indexOf('mobile-nav-contact'), menu.indexOf('</header>'));
    expect(contato).toContain('commercialPhoneHref()');
    expect(contato).toContain('buildDefaultWhatsAppHref()');
    expect(contato).toContain('COMMERCIAL_PHONE_DISPLAY');
  });

  it('o bloco tem alvo de 48px', () => {
    expect(styles).toMatch(/\.mobile-nav-contact a \{[^}]*min-height: 48px/);
  });
});
