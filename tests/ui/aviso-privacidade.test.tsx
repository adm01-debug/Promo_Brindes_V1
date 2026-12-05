import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/components/Seo', () => ({ Seo: () => null }));

async function renderPage() {
  const { default: PrivacyPage } = await import('../../src/pages/PrivacyPage');
  return render(
    <MemoryRouter initialEntries={['/privacidade']}>
      <PrivacyPage />
    </MemoryRouter>,
  );
}

/**
 * E-186: o aviso precisa nomear controlador, encarregado, autoridade e a base
 * legal de cada tratamento. A identidade cadastral vem do ambiente; o teste
 * confere com e sem configuração.
 */
describe('E-186: aviso de privacidade nomeia quem trata os dados', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('mostra controlador, encarregado, autoridade e bases legais', async () => {
    vi.stubEnv('VITE_SITE_CONTROLLER_LEGAL_NAME', 'Promo Brindes Comercio de Brindes Ltda.');
    vi.stubEnv('VITE_SITE_CONTROLLER_TAX_ID', '00.000.000/0001-00');
    vi.stubEnv('VITE_SITE_DPO_NAME', 'Maria Souza');
    vi.stubEnv('VITE_SITE_DPO_EMAIL', 'privacidade@promobrindes.com.br');
    await renderPage();
    const text = document.body.textContent ?? '';
    expect(text).toContain('Promo Brindes Comercio de Brindes Ltda.');
    expect(text).toContain('inscrição fiscal 00.000.000/0001-00');
    expect(text).toContain('Maria Souza');
    expect(text).toContain('Autoridade Nacional de Proteção de Dados (ANPD)');
    expect(text).toMatch(/art\. 7º, V/);
    expect(text).toMatch(/art\. 7º, IX/);
    expect(screen.queryByTestId('controller-identity-pending')).toBeNull();
    const dpoLinks = screen.getAllByRole('link', { name: 'privacidade@promobrindes.com.br' });
    expect(dpoLinks.length).toBeGreaterThanOrEqual(1);
    for (const link of dpoLinks) expect(link.getAttribute('href')).toBe('mailto:privacidade@promobrindes.com.br');
  });

  it('sem configuração, não inventa razão social e declara a pendência', async () => {
    vi.stubEnv('VITE_SITE_CONTROLLER_LEGAL_NAME', '');
    vi.stubEnv('VITE_SITE_CONTROLLER_TAX_ID', '');
    vi.stubEnv('VITE_SITE_DPO_NAME', '');
    await renderPage();
    const pending = screen.getByTestId('controller-identity-pending').textContent ?? '';
    expect(pending).toContain('razão social');
    expect(pending).toContain('inscrição fiscal');
    expect(document.body.textContent).not.toMatch(/inscrição fiscal \d/);
  });
});
