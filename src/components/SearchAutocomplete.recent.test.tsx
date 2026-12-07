import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../lib/storageKeys';
import { SearchAutocomplete } from './SearchAutocomplete';

const KEY = STORAGE_KEYS.recentSearches.name;

// Campo controlado, como em Layout/CatalogPage: o valor chega de fora.
function CampoControlado({ onSubmit }: { onSubmit: (termo: string) => void }) {
  const [valor, setValor] = useState('');
  return (
    <SearchAutocomplete
      variant="catalog"
      inputId="busca"
      label="Buscar produtos"
      value={valor}
      placeholder="Buscar"
      categories={[]}
      onChange={setValor}
      onSubmit={onSubmit}
      onSelect={vi.fn()}
    />
  );
}

afterEach(() => window.localStorage.removeItem(KEY));

describe('buscas recentes (N-170)', () => {
  it('lista os termos guardados e permite limpar o histórico', async () => {
    window.localStorage.setItem(KEY, JSON.stringify(['caneca', 'squeeze']));
    render(<CampoControlado onSubmit={vi.fn()} />);
    fireEvent.focus(screen.getByRole('combobox'));

    expect(await screen.findByText('caneca')).toBeTruthy();
    expect(screen.getAllByText('Busca recente')).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'Limpar buscas recentes' }));
    await waitFor(() => expect(screen.queryByText('caneca')).toBeNull());
    expect(window.localStorage.getItem(KEY)).toBe('[]');
  });

  it('guarda o termo submetido e reenvia ao escolher a recente', async () => {
    const onSubmit = vi.fn();
    render(<CampoControlado onSubmit={onSubmit} />);
    const campo = screen.getByRole('combobox');

    fireEvent.change(campo, { target: { value: 'garrafa' } });
    fireEvent.submit(campo.closest('form') as HTMLFormElement);
    expect(JSON.parse(window.localStorage.getItem(KEY) || '[]')).toEqual(['garrafa']);
    expect(onSubmit).toHaveBeenCalledWith('garrafa');

    fireEvent.change(campo, { target: { value: '' } });
    fireEvent.click(await screen.findByText('garrafa'));
    expect(onSubmit).toHaveBeenLastCalledWith('garrafa');
  });
});
