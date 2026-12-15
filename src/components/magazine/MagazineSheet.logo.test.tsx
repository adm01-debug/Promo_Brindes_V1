import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import MagazineSheet from './MagazineSheet';
import type { MagazineEdition, MagazineItem, MagazinePage } from '../../lib/pg4/magazine/types';

const capa: MagazinePage = { index: 0, kind: 'capa', items: [] };

function item(): MagazineItem {
  return {
    key: 'p1::sem-cor',
    productId: 'p1',
    slug: 'mochila',
    name: 'Mochila',
    sku: 'MO-42',
    category: 'Outros',
    imageUrl: '',
    quantity: 100,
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

const logoUrl = 'https://xlzmclcjdncjfdrjxclt.supabase.co/storage/v1/object/sign/customer-briefing-assets/brand-kit/x/logo.png?token=abc';

describe('MagazineSheet — logo do titular na capa (Z-194)', () => {
  it('mostra o logo autorizado em vez de só nome e cores', () => {
    render(<MagazineSheet page={capa} edition={edition({ brand: 'Acme Ltda' })} total={3} logoSrc={logoUrl} />);
    const logo = screen.getByRole('img', { name: 'Logotipo de Acme Ltda' });
    expect(logo).toHaveAttribute('src', logoUrl);
  });

  it('a capa sai sem logo quando o link não autoriza o uso', () => {
    render(<MagazineSheet page={capa} edition={edition()} total={3} logoSrc={null} />);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});