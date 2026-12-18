import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ApprovalPresentation from './ApprovalPresentation';
import type { QuoteItem } from '../types';

function item(overrides: Partial<QuoteItem>): QuoteItem {
  return {
    key: overrides.sku ?? 'k', productId: overrides.sku ?? 'p', sku: 'SK-1', name: 'Caneca tÃ©rmica',
    slug: 'caneca', imageUrl: '/foto.webp', quantity: 120, ...overrides,
  } as QuoteItem;
}

const items = [
  item({ key: 'a', productId: 'a', sku: 'SK-A', name: 'Caneca tÃ©rmica', quantity: 120 }),
  item({ key: 'b', productId: 'b', sku: 'SK-B', name: 'Caderno', quantity: 40, colorName: 'Verde' }),
];

function setup(overrides: Partial<React.ComponentProps<typeof ApprovalPresentation>> = {}) {
  const onClose = vi.fn();
  render(
    <ApprovalPresentation
      title="Kit Boas-vindas 2027"
      idea="Util no primeiro dia."
      author="Marina"
      version={2}
      items={items}
      reasons={{ 'SK-A': { motivo: 'Fica na mesa o ano todo.', rotulo: '', fonte: '', valor: null } }}
      summary={{ items: 2, kinds: 2, units: 160, kits: 0, deadlineLabel: '', issuedLabel: '' }}
      onClose={onClose}
      {...overrides}
    />,
  );
  return { onClose };
}

describe('ApprovalPresentation (Z-208)', () => {
  it('abre na capa com o resumo, sem preÃ§o', () => {
    setup();
    expect(screen.getByRole('dialog', { name: /Modo apresenta/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Kit Boas-vindas 2027' })).toBeInTheDocument();
    expect(screen.getByText('Util no primeiro dia.', { exact: false })).toBeInTheDocument();
    expect(screen.getByText(/160 peÃ§as/)).toBeInTheDocument();
    expect(screen.getByText(/Montado por Marina Â· versÃ£o 2/)).toBeInTheDocument();
    expect(screen.queryByText(/R\$/)).not.toBeInTheDocument();
  });

  it('passa um item por slide com seta do teclado e mostra o porquÃª', async () => {
    setup();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(await screen.findByRole('heading', { name: 'Caneca tÃ©rmica' })).toBeInTheDocument();
    expect(screen.getByText('Fica na mesa o ano todo.')).toBeInTheDocument();
    expect(screen.getByText('120 un.')).toBeInTheDocument();
  });

  it('volta e para no Ãºltimo item', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'PrÃ³ximo item' }));
    await user.click(screen.getByRole('button', { name: 'PrÃ³ximo item' }));
    expect(await screen.findByRole('heading', { name: 'Caderno' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'PrÃ³ximo item' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Item anterior' }));
    expect(await screen.findByRole('heading', { name: 'Caneca tÃ©rmica' })).toBeInTheDocument();
  });

  it('troca de slide no toque (celular espelhado na TV)', async () => {
    setup();
    const dialog = screen.getByRole('dialog');
    fireEvent.touchStart(dialog, { touches: [{ clientX: 300, clientY: 400 }] });
    fireEvent.touchEnd(dialog, { changedTouches: [{ clientX: 120, clientY: 405 }] });
    expect(await screen.findByRole('heading', { name: 'Caneca tÃ©rmica' })).toBeInTheDocument();
  });

  it('sai com Esc e com o botÃ£o de fechar', async () => {
    const user = userEvent.setup();
    const { onClose } = setup();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Sair do modo apresentaÃ§Ã£o' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('mostra a grade de itens e volta direto para o escolhido', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByTitle('Todos os itens (G)'));
    await user.click(screen.getByRole('button', { name: /Caderno/ }));
    expect(await screen.findByRole('heading', { name: 'Caderno' })).toBeInTheDocument();
  });
});
