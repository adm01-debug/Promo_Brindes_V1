import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import MagazineSheet from './MagazineSheet';
import type { MagazineEdition, MagazineItem, MagazinePage } from '../../lib/pg4/magazine/types';

function item(overrides: Partial<MagazineItem> = {}): MagazineItem {
  return {
    key: 'p1::sem-cor',
    productId: 'p1',
    slug: 'mochila',
    name: 'Mochila',
    sku: 'MO-42',
    category: 'Outros',
    imageUrl: '',
    quantity: 100,
    ...overrides,
  };
}

function edition(overrides: Partial<MagazineEdition> = {}): MagazineEdition {
  return {
    title: 'Revista Promo Brindes',
    subject: null,
    createdAt: '2026-12-14T10:00:00.000Z',
    model: 'editorial',
    items: [item()],
    unavailable: 0,
    pages: [],
    ...overrides,
  };
}

const capa: MagazinePage = { index: 0, kind: 'capa', items: [] };
const fecho: MagazinePage = { index: 2, kind: 'fecho', items: [] };

describe('MagazineSheet — capa e aprovação (Z-190)', () => {
  it('anuncia o destinatário na capa quando a edição informa', () => {
    render(<MagazineSheet page={capa} edition={edition({ brand: 'Acme Ltda' })} total={3} />);
    expect(screen.getByText('Catálogo exclusivo para Acme Ltda')).toBeInTheDocument();
  });

  it('não mostra o aviso de exclusividade quando não há destinatário', () => {
    render(<MagazineSheet page={capa} edition={edition()} total={3} />);
    expect(screen.queryByText(/Catálogo exclusivo para/)).not.toBeInTheDocument();
  });

  it('resume o que a pessoa aprova: itens, peças, prazo e contato', () => {
    render(
      <MagazineSheet
        page={fecho}
        edition={edition({
          items: [item({ quantity: 100 }), item({ key: 'p2::sem-cor', productId: 'p2', quantity: 50 })],
          deadline: '2026-12-20',
          contact: 'Carla, (11) 99999-0000',
        })}
        total={3}
      />,
    );

    expect(screen.getByRole('heading', { name: 'O que você aprova' })).toBeInTheDocument();
    expect(screen.getByText('2 referências')).toBeInTheDocument();
    expect(screen.getByText('150 unidades')).toBeInTheDocument();
    expect(screen.getByText('20/12/2026')).toBeInTheDocument();
    expect(screen.getByText('Carla, (11) 99999-0000')).toBeInTheDocument();
  });

  it('esconde prazo e contato quando a edição não os tem', () => {
    render(<MagazineSheet page={fecho} edition={edition()} total={2} />);

    expect(screen.getByText('1 referência')).toBeInTheDocument();
    expect(screen.getByText('100 unidades')).toBeInTheDocument();
    expect(screen.queryByText('Prazo pretendido')).not.toBeInTheDocument();
    expect(screen.queryByText('Falar com')).not.toBeInTheDocument();
  });

  it('mostra a soma estimada só na última página e só quando o leitor a passa', () => {
    const soma = <p>Soma de teste</p>;
    const { rerender } = render(<MagazineSheet page={fecho} edition={edition()} total={2} priceSum={soma} />);
    expect(screen.getByText('Soma de teste')).toBeInTheDocument();
    rerender(<MagazineSheet page={capa} edition={edition()} total={2} priceSum={soma} />);
    expect(screen.queryByText('Soma de teste')).not.toBeInTheDocument();
    rerender(<MagazineSheet page={fecho} edition={edition()} total={2} />);
    expect(screen.queryByText('Soma de teste')).not.toBeInTheDocument();
  });

  it('não erra o dia do prazo informado sem hora', () => {
    render(<MagazineSheet page={fecho} edition={edition({ deadline: '2026-01-01' })} total={2} />);
    expect(screen.getByText('01/01/2026')).toBeInTheDocument();
  });
});

describe('MagazineSheet — numeração da folha', () => {
  it('numera a folha como o contador do leitor, com a capa sendo a página 1', () => {
    render(<MagazineSheet page={{ index: 1, kind: 'itens', items: [item()] }} edition={edition()} total={3} />);
    expect(screen.getByText('2 / 3')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Página 2 de 3' })).toBeInTheDocument();
  });
});
