import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { IdeaFeedItem } from './IdeaFeedItem';
import { KitFeedItem } from './KitFeedItem';
import type { CatalogProduct } from '../../../types';

const product = {
  id: 'p1',
  name: 'Caneca térmica',
  imageUrl: 'https://example.test/caneca.webp',
} as unknown as CatalogProduct;

const context = { index: 0, count: 1 };

describe('IdeaFeedItem (Z-059)', () => {
  it('mostra as pecas, a ideia inteira e a saida para o catalogo', () => {
    render(
      <MemoryRouter>
        <IdeaFeedItem
          item={{
            kind: 'ideia',
            id: 'ideia-onboarding',
            title: 'Onboarding que fica',
            summary: 'Uma frase curta.',
            href: '/ideias/onboarding',
            catalogHref: '/catalogo?momento=onboarding',
            products: [product],
          }}
          context={context}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole('img', { name: 'Caneca térmica' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ver a ideia' }).getAttribute('href')).toBe('/ideias/onboarding');
    expect(screen.getByRole('link', { name: 'Ver o catálogo desta ideia' }).getAttribute('href')).toBe('/catalogo?momento=onboarding');
  });

  it('sem pecas ainda abre a ideia', () => {
    render(
      <MemoryRouter>
        <IdeaFeedItem
          item={{ kind: 'ideia', id: 'ideia-x', title: 'Sem peças', summary: 'Uma frase.', href: '/ideias/onboarding' }}
          context={context}
        />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByRole('link', { name: 'Ver a ideia' })).toBeTruthy();
  });
});

describe('KitFeedItem (Z-059)', () => {
  it('mostra os itens do modelo e o catalogo como saida', () => {
    render(
      <MemoryRouter>
        <KitFeedItem
          item={{
            kind: 'kit',
            id: 'kit-experiencia',
            name: 'Trio de experiência',
            description: 'Três pontos de contato.',
            itemCount: 3,
            slotLabels: ['Item principal', 'Item de rotina', 'Item surpresa (opcional)'],
            href: '/montar-kit?modelo=experiencia',
            catalogHref: '/catalogo',
          }}
          context={context}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole('list', { name: 'Itens deste kit' }).querySelectorAll('li')).toHaveLength(3);
    expect(screen.getByRole('link', { name: 'Montar este kit' }).getAttribute('href')).toBe('/montar-kit?modelo=experiencia');
    expect(screen.getByRole('link', { name: 'Escolher peças no catálogo' }).getAttribute('href')).toBe('/catalogo');
  });
});
