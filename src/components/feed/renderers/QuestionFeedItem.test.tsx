import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QuestionFeedItem } from './QuestionFeedItem';
import type { FeedItem, FeedRenderContext } from '../feedItems';
import { loadJourneyIdentity } from '../../../lib/feedJourneyIdentity';
import { removeLocal } from '../../../lib/localStore';

vi.mock('../../../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: null }) }));

const item: FeedItem = {
  kind: 'pergunta',
  id: 'pergunta-campanha',
  question: 'Para quem é a sua campanha?',
  options: [
    { id: 'time', label: 'Time', audience: 'colaboradores' },
    { id: 'clientes', label: 'Clientes', audience: 'clientes' },
    { id: 'nao-sei', label: 'Ainda não sei', href: '/catalogo' },
  ],
  skipHref: '/catalogo',
};

const context: FeedRenderContext = { index: 0, count: 5 };

afterEach(() => {
  cleanup();
  removeLocal('feed:jornada-nome');
  removeLocal('feed:jornada-empresa');
});

describe('QuestionFeedItem (Z-058)', () => {
  it('grava o publico escolhido sem sair do feed', () => {
    const onAnswer = vi.fn();
    render(<MemoryRouter><QuestionFeedItem item={item} context={{ ...context, onAnswer }} /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Clientes' }));
    expect(onAnswer).toHaveBeenCalledWith('clientes');
  });

  it('opcao sem publico continua sendo link para o catalogo', () => {
    render(<MemoryRouter><QuestionFeedItem item={item} context={context} /></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Ainda não sei' })).toHaveAttribute('href', '/catalogo');
    expect(screen.getByRole('link', { name: 'Ver o catálogo inteiro' })).toHaveAttribute('href', '/catalogo');
  });

  it('oferece pular a pergunta', () => {
    render(<MemoryRouter><QuestionFeedItem item={item} context={context} /></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Pular esta pergunta' })).toHaveAttribute('href', '/catalogo');
  });

  it('guarda nome e empresa no aparelho quando a pessoa aceita', () => {
    render(<MemoryRouter><QuestionFeedItem item={item} context={context} /></MemoryRouter>);
    // `fireEvent.change` só é refletido se o valor for atribuído no elemento.
    const nome = screen.getByLabelText('Seu nome') as HTMLInputElement;
    const empresa = screen.getByLabelText('Empresa') as HTMLInputElement;
    fireEvent.change(nome, { target: { value: 'Ana' } });
    console.log('VALOR', nome.value);
    fireEvent.change(empresa, { target: { value: 'Acme' } });
    // jsdom não expõe o que está dentro de `<details>` para buscar por papel ou
    // texto; o envio é feito pelo próprio formulário (o resto da jornada não muda).
    const form = document.getElementsByClassName('feed-card__identity')[0]?.querySelector('form');
    expect(form).not.toBeNull();
    if (form) fireEvent.submit(form);
    expect(loadJourneyIdentity()).toEqual({ name: 'Ana', company: 'Acme' });
  });
});
