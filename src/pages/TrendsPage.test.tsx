import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import TrendsPage from './TrendsPage';
import { STORAGE_KEYS } from '../lib/storageKeys';

const SAVED_KEY = STORAGE_KEYS.trendIdeas.name;

function renderPage() {
  return render(<MemoryRouter initialEntries={['/tendencias']}><TrendsPage /></MemoryRouter>);
}

describe('pagina de tendencias (Z-283)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('lista o cartao ativo com a data do proximo acontecimento e a fonte', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tend');
    const natal = screen.getByRole('heading', { level: 3, name: /Natal/ }).closest('.trends-card') as HTMLElement;
    expect(within(natal).getByText('Todo ano em 25/12')).toBeInTheDocument();
    expect(within(natal).getByRole('link', { name: 'Calendário Promocional Sebrae' })).toHaveAttribute('href', 'https://cliente.sebraees.com.br/calendario-promocional');
  });

  it('salvar ideia guarda o cartao no navegador e mostra o estado salvo', async () => {
    renderPage();
    const natal = screen.getByRole('heading', { level: 3, name: /Natal/ }).closest('.trends-card') as HTMLElement;
    const save = within(natal).getByRole('button', { name: /Salvar ideia/ });
    expect(save).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(save);
    expect(within(natal).getByRole('button', { name: /Ideia salva/ })).toHaveAttribute('aria-pressed', 'true');
    expect(JSON.parse(window.localStorage.getItem(SAVED_KEY) ?? '[]')).toHaveLength(1);
  });

  it('o cartao leva a busca do catalogo pela categoria', () => {
    renderPage();
    const natal = screen.getByRole('heading', { level: 3, name: /Natal/ }).closest('.trends-card') as HTMLElement;
    expect(within(natal).getByRole('link', { name: /Ver produtos para essa data/ })).toHaveAttribute('href', '/catalogo?q=Fim%20de%20ano');
  });
});
