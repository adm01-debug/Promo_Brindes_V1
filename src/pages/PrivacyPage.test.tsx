import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import PrivacyPage from './PrivacyPage';
import { confirmationDeliveryLabel } from '../lib/quoteConfirmation';
import { QUOTE_DRAFT_RETENTION_LABEL } from '../lib/quoteDraft';

function renderPage() {
  return render(
    <MemoryRouter>
      <PrivacyPage />
    </MemoryRouter>,
  );
}

describe('PrivacyPage', () => {
  it('ao encerrar a conta diz o que foi apagado e o que não alcança', () => {
    render(
      <MemoryRouter initialEntries={[{ pathname: '/privacidade', state: { lgpdAccountClosed: true } }]}>
        <PrivacyPage />
      </MemoryRouter>,
    );
    const aviso = screen.getByRole('status').textContent ?? '';
    expect(aviso).toContain('apagados deste site');
    expect(aviso).toContain('equipe comercial já recebeu não são apagadas');
    expect(aviso).toMatch(/escreva para \S+@\S+/);
  });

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

  it('declara que o sinal Global Privacy Control/Do Not Track bloqueia métricas de uso e desempenho (D18)', () => {
    renderPage();
    const section = screen.getByRole('heading', { name: /métricas de uso/i }).closest('section');
    expect(section).not.toBeNull();
    const text = section?.textContent ?? '';
    expect(text).toMatch(/global privacy control/i);
    expect(text).toMatch(/do not track/i);
    expect(text).toContain('não enviamos eventos de uso nem métricas de desempenho');
  });
  // Z-107: o rascunho do orçamento passou de 24 h na aba para 7 dias no
  // navegador. A política precisa dizer o prazo que o código pratica — aqui a
  // frase usa a própria constante, então mudar o prazo sem mudar a política
  // não passa silencioso.
  it('declara o prazo real de retenção do rascunho de orçamento (Z-107)', () => {
    renderPage();
    const section = screen.getByRole('heading', { name: /catálogo e armazenamento local/i }).closest('section');
    expect(section).not.toBeNull();
    const text = section?.textContent ?? '';
    expect(text).toContain(`fica salvo por até ${QUOTE_DRAFT_RETENTION_LABEL}`);
    expect(text).not.toMatch(/sessão desta aba/i);
    expect(text).not.toMatch(/24 horas/i);
  });
});
