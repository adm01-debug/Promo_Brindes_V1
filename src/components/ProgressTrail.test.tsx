import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CampaignBrief, Category, QuoteItem } from '../types';
import { ProgressTrail } from './ProgressTrail';

function item(id: string, categoryId?: string | null, kitGroupId?: string): QuoteItem {
  return {
    key: `${id}-sem-cor`,
    productId: id,
    slug: id,
    name: `Produto ${id}`,
    sku: `SKU-${id}`,
    imageUrl: '/produto.webp',
    quantity: 50,
    minQuantity: 50,
    categoryId: categoryId ?? null,
    ...(kitGroupId ? { kitGroupId } : {}),
  };
}

const categories: Category[] = [
  { id: 'c-escritorio', name: 'Escritório', parentId: null },
  { id: 'c-viagem', name: 'Viagem', parentId: null },
  { id: 'c-canecas', name: 'Canecas', parentId: null },
  { id: 'c-casa', name: 'Casa', parentId: null },
];

const campaign: CampaignBrief = {
  source: 'commemorative_date',
  occasion: { id: 'fim-de-ano', name: 'Fim de ano', date: '2026-12-25' },
};

describe('ProgressTrail (Z-108)', () => {
  it('marca a etapa atual e as anteriores sem elogiar a escolha', () => {
    const { container } = render(<ProgressTrail items={[item('a', 'c-viagem')]} categories={categories} />);
    const steps = [...container.querySelectorAll('.progress-trail__step')];
    expect(steps.map((step) => step.textContent)).toEqual(['ideia', 'seleção', 'kit', 'briefing']);
    expect(container.querySelector('[aria-current="step"]')?.textContent).toBe('seleção');
    expect(container.querySelectorAll('.is-done')).toHaveLength(1);
    expect(container.querySelector('.progress-trail__sentence')?.textContent).not.toMatch(/parab[ée]ns|excelente escolha|ótima escolha/i);
  });

  it('diz quantas frentes a seleção cobre, com o nome real da categoria', () => {
    render(<ProgressTrail items={[item('a', 'c-viagem'), item('b', 'c-escritorio')]} categories={categories} />);
    expect(screen.getByText('Sua seleção cobre 2 frentes de uso: viagem, escritório.')).toBeTruthy();
  });

  it('vira kit a partir da terceira frente, nomeando até três e resumindo o resto', () => {
    const items = [item('a', 'c-viagem'), item('b', 'c-escritorio'), item('c', 'c-canecas'), item('d', 'c-casa')];
    const { container } = render(<ProgressTrail items={items} categories={categories} />);
    expect(container.querySelector('[aria-current="step"]')?.textContent).toBe('kit');
    expect(screen.getByText('Seu kit já cobre 4 frentes: viagem, escritório, canecas e mais 1.')).toBeTruthy();
  });

  it('reconhece a composição explícita do cliente como kit antes das três frentes', () => {
    const { container } = render(<ProgressTrail items={[item('a', 'c-viagem'), item('b', null, 'kit-1')]} categories={categories} />);
    expect(container.querySelector('[aria-current="step"]')?.textContent).toBe('kit');
  });

  it('sem categorias carregadas não inventa nome de frente', () => {
    render(<ProgressTrail items={[item('a', null)]} />);
    expect(screen.getByText('Sua seleção tem 1 peça; junte as frentes e feche o kit.')).toBeTruthy();
  });

  it('no briefing em andamento a frase fala de prazo e gravação, não de conclusão', () => {
    const { container } = render(<ProgressTrail items={[item('a', 'c-viagem')]} campaign={campaign} categories={categories} />);
    expect(container.querySelector('[aria-current="step"]')?.textContent).toBe('briefing');
    expect(container.querySelectorAll('.is-done')).toHaveLength(3);
    expect(screen.getByText(/prazo, gravação e quantidade/)).toBeTruthy();
  });

  it('na etapa inicial convida a começar por uma ideia', () => {
    render(<ProgressTrail items={[]} categories={categories} />);
    expect(screen.getByText('Comece por uma ideia: escolha um brinde e a gente monta o resto com você.')).toBeTruthy();
  });
});
