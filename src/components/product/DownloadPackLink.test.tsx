import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { CatalogProduct } from '../../types';
import { DownloadPackLink } from './DownloadPackLink';

const { fetchProduct, downloadProductPack } = vi.hoisted(() => ({ fetchProduct: vi.fn(), downloadProductPack: vi.fn() }));
vi.mock('../../lib/catalog', () => ({ fetchProduct }));
vi.mock('../../lib/productPackDownload', () => ({ downloadProductPack }));

const PRODUCT: CatalogProduct = {
  id: 'p1', name: 'Caneca térmica', sku: '02469', slug: 'caneca-termica', description: '', shortDescription: '',
  imageUrl: 'https://cdn.test/caneca.png', images: [], categoryId: null, mainCategoryId: null, brand: null,
  minQuantity: 50, isNew: false, isFeatured: false, isBestseller: false, isKit: false, allowsPersonalization: false,
  hasCommercialPackaging: false, engravingType: null, engravingDescription: null, packagingInfo: null, leadTimeDays: 10,
  colors: [{ name: 'Preto', hex: '#000', imageUrl: 'https://cdn.test/preto.png' }], materials: [], dimensions: {},
};

describe('DownloadPackLink', () => {
  beforeEach(() => {
    fetchProduct.mockReset();
    downloadProductPack.mockReset();
  });

  it('busca o produto so no clique e monta o pack com a cor da selecao', async () => {
    fetchProduct.mockResolvedValue(PRODUCT);
    downloadProductPack.mockResolvedValue(undefined);
    render(<DownloadPackLink productId="p1" slug="caneca-termica" name="Caneca térmica" colorName="Preto" colorHex="#000" />);
    expect(fetchProduct).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /^pack pdf de caneca térmica$/i }));
    await waitFor(() => expect(downloadProductPack).toHaveBeenCalledWith({ product: PRODUCT, color: PRODUCT.colors[0] }));
    expect(fetchProduct).toHaveBeenCalledWith('p1');
    await waitFor(() => expect(screen.getByRole('button', { name: /^pack pdf de caneca térmica$/i })).toBeEnabled());
  });

  it('usa o slug quando o item salvo nao tem id do catalogo', async () => {
    fetchProduct.mockResolvedValue(PRODUCT);
    downloadProductPack.mockResolvedValue(undefined);
    render(<DownloadPackLink productId="" slug="caneca-termica" name="Caneca térmica" />);
    fireEvent.click(screen.getByRole('button', { name: /^pack pdf de caneca térmica$/i }));
    await waitFor(() => expect(fetchProduct).toHaveBeenCalledWith('caneca-termica'));
    expect(downloadProductPack).toHaveBeenCalledWith({ product: PRODUCT, color: null });
  });

  it('produto fora do catalogo vira tentativa de novo, sem baixar arquivo', async () => {
    fetchProduct.mockResolvedValue(null);
    render(<DownloadPackLink productId="p1" slug="caneca-termica" name="Caneca térmica" />);
    fireEvent.click(screen.getByRole('button', { name: /^pack pdf de caneca térmica$/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /^tentar o pack de caneca térmica$/i })).toBeInTheDocument());
    expect(downloadProductPack).not.toHaveBeenCalled();
  });

  it('falha ao montar o PDF nao deixa o botao travado', async () => {
    fetchProduct.mockResolvedValue(PRODUCT);
    downloadProductPack.mockRejectedValue(new Error('pdf'));
    render(<DownloadPackLink productId="p1" slug="caneca-termica" name="Caneca térmica" />);
    fireEvent.click(screen.getByRole('button', { name: /^pack pdf de caneca térmica$/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /^tentar o pack de caneca térmica$/i })).toBeEnabled());
  });

  it('o nome acessivel contem o texto visivel nos dois estados (WCAG 2.5.3)', async () => {
    fetchProduct.mockResolvedValue(null);
    render(<DownloadPackLink productId="p1" slug="caneca-termica" name="Caneca térmica" />);
    const read = () => {
      const button = screen.getByRole('button');
      return { visible: (button.textContent ?? '').trim(), name: button.getAttribute('aria-label') ?? '' };
    };
    const idle = read();
    expect(idle.visible).toBe('Pack PDF');
    expect(idle.name.toLowerCase()).toContain(idle.visible.toLowerCase());
    fireEvent.click(screen.getByRole('button', { name: /^pack pdf de caneca térmica$/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /^tentar o pack de caneca térmica$/i })).toBeInTheDocument());
    const failed = read();
    expect(failed.visible).toBe('Tentar o pack');
    expect(failed.name.toLowerCase()).toContain(failed.visible.toLowerCase());
  });
});
