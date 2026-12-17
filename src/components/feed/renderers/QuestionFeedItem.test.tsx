import { fireEvent, render, screen } from '@testing-library/react';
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
    fireEvent.change(screen.getByLabelText('Seu nome'), { target: { value: 'Ana' } });
    fireEvent.change(screen.getByLabelText('Empresa'), { target: { value: 'Acme' } });
    const form = screen.getByRole('button', { name: 'Guardar neste aparelho' }).closest('form');
    if (form) fireEvent.submit(form);
    expect(loadJourneyIdentity()).toEqual({ name: 'Ana', company: 'Acme' });
  });
});
