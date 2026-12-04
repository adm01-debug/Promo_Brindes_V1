import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import PrivacyPage from './PrivacyPage';
import { confirmationDeliveryLabel } from '../lib/quoteConfirmation';

function renderPage() {
  return render(
    <MemoryRouter>
      <PrivacyPage />
    </MemoryRouter>,
  );
}

describe('PrivacyPage', () => {
  it('declara que a entrega pode estar indisponível em vez de prometer envio', () => {
    renderPage();
    const section = screen.getByRole('heading', { name: /confirmações por e-mail e whatsapp/i }).closest('section');
    expect(section).not.toBeNull();
    const text = section?.textContent ?? '';
    // Os três estados que a tela de confirmação realmente mostra precisam estar
    // nomeados na política — senão ela volta a prometer entrega incondicional.
    expect(text).toContain(confirmationDeliveryLabel('sent'));
    expect(text).toContain(confirmationDeliveryLabel('pending'));
    expect(text).toContain(confirmationDeliveryLabel('unavailable'));
  });

  it('não promete que a cópia por WhatsApp sempre será entregue', () => {
    renderPage();
    const section = screen.getByRole('heading', { name: /confirmações por e-mail e whatsapp/i }).closest('section');
    const text = section?.textContent ?? '';
    expect(text).not.toMatch(/sempre (?:será|sera) entr/i);
    expect(text).toContain('Indisponível no momento');
  });

  it('nomeia controlador, encarregado, autoridade nacional e base legal (E-186)', () => {
    renderPage();
    const section = screen.getByRole('heading', { name: /quem trata seus dados/i }).closest('section');
    expect(section).not.toBeNull();
    const text = section?.textContent ?? '';
    expect(text).toMatch(/controlador dos dados pessoais/i);
    expect(text).toContain('Promo Brindes');
    expect(text).toMatch(/encarregado/i);
    expect(within(section as HTMLElement).getByRole('link', { name: /@/ })).toHaveAttribute('href', expect.stringMatching(/^mailto:/));
    expect(text).toContain('Autoridade Nacional de Proteção de Dados');
    expect(text).toMatch(/bases legais por tratamento/i);
    expect(text).toMatch(/legítimo interesse/i);
    expect(text).toMatch(/consentimento/i);
  });

  it('declara a transferência internacional de dados e a salvaguarda adotada (E-187)', () => {
    renderPage();
    const section = screen.getByRole('heading', { name: /compartilhamento e transferência internacional/i }).closest('section');
    expect(section).not.toBeNull();
    const text = section?.textContent ?? '';
    expect(text).toContain('fora do Brasil');
    expect(text).toContain('transferência internacional');
    // As três categorias de operadores precisam estar nomeadas, não só "fornecedores".
    expect(text).toMatch(/hospedagem/i);
    expect(text).toMatch(/banco de dados/i);
    expect(text).toMatch(/atendimento/i);
    // A salvaguarda: base legal e medidas contratadas.
    expect(text).toContain('art. 33');
    expect(text).toMatch(/cláusulas de proteção de dados/i);
  });
});
