import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MagazineModelPreview from './MagazineModelPreview';
import { readMagazineModel, rememberMagazineModel } from '../../lib/magazineModelPreference';
import type { MagazineItem } from '../../lib/pg4/magazine/types';

const item: MagazineItem = {
  key: '42::Azul',
  productId: '42',
  slug: 'caneca-termica',
  name: 'Caneca t\u00e9rmica',
  sku: 'CAN-42',
  category: 'Canecas',
  imageUrl: '',
  quantity: 24,
  colorName: 'Azul',
};

describe('MagazineModelPreview', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('mostra os quatro modelos com a folha real de cada um', () => {
    render(<MagazineModelPreview items={[item]} model="editorial" onModel={() => {}} onOpen={() => {}} />);

    const cards = screen.getAllByRole('button', { name: /^Modelo / });
    expect(cards).toHaveLength(4);
    expect(screen.getByRole('button', { name: 'Modelo Editorial' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Modelo Grade de cat\u00e1logo' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getAllByText('Caneca t\u00e9rmica').length).toBeGreaterThan(0);
  });

  it('escolhe o modelo ao clicar no cart\u00e3o', async () => {
    const onModel = vi.fn();
    render(<MagazineModelPreview items={[item]} model="editorial" onModel={onModel} onOpen={() => {}} />);

    await userEvent.click(screen.getByRole('button', { name: 'Modelo Corporativo' }));
    expect(onModel).toHaveBeenCalledWith('corporativo');
  });

  it('abre a revista pelo bot\u00e3o do rodap\u00e9', async () => {
    const onOpen = vi.fn();
    render(<MagazineModelPreview items={[item]} model="editorial" onModel={() => {}} onOpen={onOpen} />);

    await userEvent.click(screen.getByRole('button', { name: 'Abrir revista' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('desabilita a abertura enquanto o link \u00e9 criado', () => {
    render(<MagazineModelPreview items={[item]} model="editorial" onModel={() => {}} onOpen={() => {}} opening />);
    expect(screen.getByRole('button', { name: /Abrindo a revista/ })).toBeDisabled();
  });

  it('lembra o modelo escolhido e cai no editorial quando o valor \u00e9 desconhecido', () => {
    expect(readMagazineModel()).toBe('editorial');

    rememberMagazineModel('conjunto');
    expect(readMagazineModel()).toBe('conjunto');

    window.localStorage.setItem('promo-brindes:magazine-model:v1', 'inventado');
    expect(readMagazineModel()).toBe('editorial');
  });

  it('segue funcionando com a sele\u00e7\u00e3o vazia', () => {
    render(<MagazineModelPreview items={[]} model="grade" onModel={() => {}} onOpen={() => {}} />);
    expect(screen.getAllByRole('button', { name: /^Modelo / })).toHaveLength(4);
  });
});