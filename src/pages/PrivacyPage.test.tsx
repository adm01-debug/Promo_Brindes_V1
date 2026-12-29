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
  it('ao encerrar a conta diz que bloqueou, com protocolo, e a quem recorrer', () => {
    render(
      <MemoryRouter initialEntries={[{ pathname: '/privacidade', state: { lgpdAccountClosed: { protocol: 'BL261227-0A1B2C3D', blockedAt: '2026-12-27T17:00:00Z' } } }]}>
        <PrivacyPage />
      </MemoryRouter>,
    );
    const aviso = screen.getByRole('status').textContent ?? '';
    expect(aviso).toContain('bloqueados em 27/12/2026');
    expect(aviso).toContain('Protocolo BL261227-0A1B2C3D');
    expect(aviso).toMatch(/exclusão definitiva, escreva para \S+@\S+/);
    expect(aviso).not.toMatch(/apagad/);
  });

  it('diz que guarda por tempo indeterminado, como pedir exclusão ou bloqueio, e não promete apagar por prazo', () => {
    const { container } = renderPage();
    const guarda = screen.getByRole('heading', { name: /armazenamento, prazo e segurança/i }).closest('section')?.textContent ?? '';
    expect(guarda).toContain('por tempo indeterminado');
    expect(guarda).toContain('Nenhum desses dados é apagado automaticamente por prazo');
    expect(guarda).toContain('atendido pelo encarregado, por e-mail');
    const direitos = screen.getByRole('heading', { name: /seus direitos/i }).closest('section')?.textContent ?? '';
    expect(direitos).toMatch(/exclusão ou o bloqueio, escreva para o encarregado: \S+@\S+/);
    // A limpeza por prazo está pausada por regra: nenhuma frase pode voltar a dizer que apaga sozinha.
    expect(container.textContent).not.toMatch(/(eliminad|apagad|expira|purgad)\w* (após|em|cerca de|depois de) \d+ dias/i);
    // Nem uma seção pode contradizer a outra: guardar sem prazo não é "só o necessário".
    expect(container.textContent).not.toMatch(/(apenas|somente) (o necessário|pelo período necessário)|devem ser eliminad/i);
  });

  it('conta que as respostas do link de aprovação ficam guardadas com a seleção', () => {
    const { container } = renderPage();
    const texto = container.textContent ?? '';
    expect(texto).toContain('Quando você responde por esse link');
    expect(texto).toContain('o item ressalvado');
    expect(texto).toContain('o nome que informar');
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
