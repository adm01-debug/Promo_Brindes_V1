import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { CatalogProduct } from '../../types';
import { DownloadPackButton } from './DownloadPackButton';

const { trackFunnelEvent } = vi.hoisted(() => ({ trackFunnelEvent: vi.fn() }));
vi.mock('../../lib/analytics', () => ({ trackFunnelEvent }));

const PRODUCT: CatalogProduct = {
  id: 'p1', name: 'Caneca térmica', sku: '02469', slug: 'caneca-termica', description: '', shortDescription: '',
  imageUrl: 'https://cdn.test/caneca.png', images: [], categoryId: null, mainCategoryId: null, brand: null,
  minQuantity: 50, isNew: false, isFeatured: false, isBestseller: false, isKit: false, allowsPersonalization: false,
  hasCommercialPackaging: false, engravingType: null, engravingDescription: null, packagingInfo: null, leadTimeDays: 10,
  colors: [], materials: [], dimensions: {},
};

describe('DownloadPackButton', () => {
  beforeEach(() => {
    trackFunnelEvent.mockClear();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, headers: new Headers({ 'content-type': 'image/png' }), arrayBuffer: async () => new ArrayBuffer(8) }));
    URL.createObjectURL = vi.fn(() => 'blob:pack');
    URL.revokeObjectURL = vi.fn();
  });

  it('gera o PDF no clique, salva o arquivo e registra o evento com sku e cor', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(<DownloadPackButton product={PRODUCT} color={{ name: 'Preto', hex: '#000' }} />);
    fireEvent.click(screen.getByRole('button', { name: /baixar o pack/i }));
    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(trackFunnelEvent).toHaveBeenCalledWith('product_pack_download', { product_id: 'p1', cor: 'preto' });
    expect(screen.getByRole('button', { name: /baixar o pack/i })).toBeEnabled();
  });

  it('falha de rede na foto não trava o pack', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('cors')));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(<DownloadPackButton product={PRODUCT} />);
    fireEvent.click(screen.getByRole('button', { name: /baixar o pack/i }));
    await waitFor(() => expect(click).toHaveBeenCalled());
  });
});
