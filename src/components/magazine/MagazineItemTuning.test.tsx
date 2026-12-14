import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { MagazineItem } from '../../lib/pg4/magazine/types';
import MagazineItemTuning from './MagazineItemTuning';

function item(key: string, name: string): MagazineItem {
  return {
    key,
    productId: key,
    slug: key,
    name,
    sku: key.toUpperCase(),
    category: 'Brindes',
    imageUrl: `https://cdn.test/${key}.webp`,
    quantity: 1,
  };
}

const items = [item('a', 'Caneca'), item('b', 'Camiseta')];

describe('MagazineItemTuning', () => {
  it('pede a troca de ordem com as setas', async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(<MagazineItemTuning items={items} hiddenKeys={[]} keyOf={(item) => item.key} labelOf={(item) => item.name} onMove={onMove} onToggle={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Mover Caneca para baixo na revista' }));
    expect(onMove).toHaveBeenCalledWith('a', 1);
  });

  it('desabilita as setas nas bordas', () => {
    render(<MagazineItemTuning items={items} hiddenKeys={[]} keyOf={(item) => item.key} labelOf={(item) => item.name} onMove={vi.fn()} onToggle={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Mover Caneca para cima na revista' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Mover Camiseta para baixo na revista' })).toBeDisabled();
  });

  it('alterna item oculto e nomeia o botao pelo estado', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(<MagazineItemTuning items={items} hiddenKeys={['b']} keyOf={(item) => item.key} labelOf={(item) => item.name} onMove={vi.fn()} onToggle={onToggle} />);

    expect(screen.getByRole('button', { name: 'Mostrar Camiseta na revista' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'Ocultar Caneca na revista' }));
    expect(onToggle).toHaveBeenCalledWith('a');
  });

  it('nao renderiza nada com um produto so', () => {
    const { container } = render(<MagazineItemTuning items={[items[0]!]} hiddenKeys={[]} keyOf={(item) => item.key} labelOf={(item) => item.name} onMove={vi.fn()} onToggle={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});
