import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClearSelectionConfirm } from './ClearSelectionConfirm';

afterEach(cleanup);

describe('confirmacao ao limpar a selecao (PF-44)', () => {
  it('pede confirmacao antes de limpar e deixa a pessoa desistir', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ClearSelectionConfirm open itemCount={3} onCancel={onCancel} onConfirm={onConfirm} idSuffix="t" />);

    const dialog = screen.getByRole('alertdialog', { name: 'Limpar todos os produtos?' });
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveTextContent('os 3 produtos selecionados');
    expect(screen.getByRole('button', { name: 'Manter sele\u00e7\u00e3o' })).toHaveFocus();

    fireEvent.click(screen.getByRole('button', { name: 'Manter sele\u00e7\u00e3o' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Limpar produtos' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('cancela com Escape e descreve o item unico no singular', () => {
    const onCancel = vi.fn();
    render(<ClearSelectionConfirm open itemCount={1} onCancel={onCancel} onConfirm={vi.fn()} idSuffix="u" />);

    expect(screen.getByRole('alertdialog')).toHaveTextContent('o \u00fanico produto selecionado');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('nao renderiza nada quando esta fechado', () => {
    render(<ClearSelectionConfirm open={false} itemCount={2} onCancel={vi.fn()} onConfirm={vi.fn()} />);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
});
