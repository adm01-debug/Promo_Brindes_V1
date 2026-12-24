import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import {
  FEED_RENDERERS,
  feedAnalyticsType,
  feedRendererFor,
  isFeedItemKind,
  type FeedItem,
  type FeedItemKind,
} from './feedItems';
import type { CatalogProduct } from '../../types';

// Z-250: a gaveta e o feed leem a sessao para saber o nome de quem esta aqui.
vi.mock('../../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: null }) }));

vi.mock('../../context/quoteCart', () => ({
  useQuoteCart: () => ({ items: [], itemCount: 0, addProduct: vi.fn(), setDrawerOpen: vi.fn() }),
}));

const product = {
  id: 'p1', name: 'Caneca térmica', sku: 'P-1', slug: 'caneca-termica',
  imageUrl: 'https://example.test/caneca.webp', shortDescription: 'Aço inox 500 ml',
} as unknown as CatalogProduct;

const samples: Record<FeedItemKind, FeedItem> = {
  produto: { kind: 'produto', id: 'i-produto', product },
  ideia: { kind: 'ideia', id: 'i-ideia', title: 'Onboarding que fica', summary: 'Uma frase.', href: '/ideias/onboarding', products: [product] },
  kit: { kind: 'kit', id: 'i-kit', name: 'Trio de experiência', itemCount: 3, href: '/montar-kit' },
  tendencia: { kind: 'tendencia', id: 'i-tendencia', title: 'Brindes de rotina', summary: 'Uma frase.', href: '/catalogo' },
  pergunta: {
    kind: 'pergunta',
    id: 'i-pergunta',
    question: 'Para quem é a sua campanha?',
    options: [{ id: 'time', label: 'Meu time', href: '/catalogo?publico=time' }],
    skipHref: '/catalogo',
  },
  bastidores: { kind: 'bastidores', id: 'i-bastidores', title: 'Como gravamos', line: 'Gravura a laser na bancada.' },
  conta: { kind: 'conta', id: 'i-conta' },
  prazo: { kind: 'prazo', id: 'i-prazo', occasionName: 'Natal', occasionDay: '25/12', deadlineDay: '13/11', late: false, href: '/datas-comemorativas?q=Natal' },
  novidade: { kind: 'novidade', id: 'i-novidade', title: 'Chegou esta semana', summary: 'Duas pecas novas.', products: [product], href: '/catalogo?perfil=novos&origem=novidades' },
  fecho: {
    kind: 'fecho',
    id: 'i-fecho',
    title: 'Você chegou ao fim do feed',
    summary: 'Escolha o próximo passo.',
    links: [{ label: 'Falar com o time', href: '/contato' }],
  },
};

describe('registro do feed (Z-052)', () => {
  it('todo tipo da união tem renderizador', () => {
    for (const kind of Object.keys(samples) as FeedItemKind[]) {
      expect(FEED_RENDERERS[kind], `sem renderizador para ${kind}`).toBeTypeOf('function');
      expect(feedRendererFor(kind)).toBe(FEED_RENDERERS[kind]);
    }
  });

  it('tipo desconhecido não quebra: devolve undefined em vez de renderizador', () => {
    expect(feedRendererFor('podcast')).toBeUndefined();
    expect(isFeedItemKind('podcast')).toBe(false);
    expect(isFeedItemKind('bastidores')).toBe(true);
  });

  it('todo tipo vira um dos três tipos do funil', () => {
    for (const kind of Object.keys(samples) as FeedItemKind[]) {
      expect(['produto', 'tendencia', 'combinacao']).toContain(feedAnalyticsType(kind));
    }
  });

  it.each(Object.keys(samples) as FeedItemKind[])('renderiza o item %s', (kind) => {
    const Renderer = FEED_RENDERERS[kind];
    const { container } = render(
      <MemoryRouter>
        <Renderer item={samples[kind]} context={{ index: 0, count: 1 }} />
      </MemoryRouter>,
    );
    expect(container.firstElementChild, `${kind} não renderizou`).not.toBeNull();
  });

  it('bastidores mostra a linha de "como fazemos" e não toca o vídeo sozinho', () => {
    const Renderer = FEED_RENDERERS.bastidores;
    render(
      <MemoryRouter>
        <Renderer
          item={{ ...(samples.bastidores as Extract<FeedItem, { kind: 'bastidores' }>), videoUrl: 'https://example.test/bts.mp4', posterUrl: 'https://example.test/bts.jpg' }}
          context={{ index: 0, count: 1 }}
        />
      </MemoryRouter>,
    );
    expect(screen.getByText('Gravura a laser na bancada.')).toBeInTheDocument();
    const video = document.querySelector('video');
    expect(video).not.toBeNull();
    expect(video!.hasAttribute('autoplay')).toBe(false);
    expect(video!.getAttribute('preload')).toBe('none');
    expect(video!.hasAttribute('playsinline')).toBe(true);
  });

  it('pergunta deixa "pular" visível', () => {
    const Renderer = FEED_RENDERERS.pergunta;
    render(
      <MemoryRouter>
        <Renderer item={samples.pergunta} context={{ index: 0, count: 1 }} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Pular esta pergunta' })).toHaveAttribute('href', '/catalogo');
  });
});
