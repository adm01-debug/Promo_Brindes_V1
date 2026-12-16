import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MagazinePage from './pages/MagazinePage';

const mocks = vi.hoisted(() => ({ track: vi.fn(), fetchProductsByIds: vi.fn(), fetchAllCategories: vi.fn(), fetchPersistent: vi.fn() }));
vi.mock('./lib/analytics', async (io) => ({ ...(await io<typeof import('./lib/analytics')>()), trackFunnelEvent: mocks.track }));
vi.mock('./lib/catalog', () => ({ fetchProductsByIds: mocks.fetchProductsByIds, fetchAllCategories: mocks.fetchAllCategories }));
vi.mock('./lib/siteFeatureFlags', async (io) => ({ ...(await io<typeof import('./lib/siteFeatureFlags')>()), persistentSharedSelectionsEnabled: true }));
vi.mock('./lib/sharedSelection', async (io) => ({ ...(await io<typeof import('./lib/sharedSelection')>()), fetchPersistentSharedSelection: mocks.fetchPersistent }));
const token = '11111111-1111-4111-8111-111111111111';
function product(id: string, name: string) {
  return { id, name, sku: `SK-${id}`, slug: `s-${id}`, description: '', shortDescription: '', imageUrl: '/f.webp', images: [], categoryId: 'c1', mainCategoryId: null, brand: null, minQuantity: 50, isNew: false, isFeatured: false, isBestseller: false, isKit: false, allowsPersonalization: false, hasCommercialPackaging: false, engravingType: null, engravingDescription: null, packagingInfo: null, leadTimeDays: null, colors: [], materials: [], dimensions: {} };
}
describe('repro', () => {
  beforeEach(() => { mocks.track.mockClear(); mocks.fetchPersistent.mockReset(); mocks.fetchProductsByIds.mockReset(); mocks.fetchAllCategories.mockReset(); mocks.fetchAllCategories.mockResolvedValue([{ id: 'c1', name: 'Canecas', parentId: null }]); window.localStorage.clear(); window.sessionStorage.clear(); });
  it('conta paginas', async () => {
    mocks.fetchPersistent.mockResolvedValue({ expiresAt: '2026-12-21T00:00:00.000Z', items: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', q: 100 }, { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', q: 50 }] });
    mocks.fetchProductsByIds.mockResolvedValue([product('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Mochila'), product('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Caneca')]);
    render(<MemoryRouter initialEntries={[`/revista/${token}`]}><Routes><Route path="/revista/:token" element={<MagazinePage />} /></Routes></MemoryRouter>);
    await screen.findByRole('heading', { level: 1 });
    console.log('COUNTER=', document.querySelector('.magazine-reader__counter')?.textContent);
    await new Promise((r) => setTimeout(r, 300));
    console.log('TRACK CALLS=', JSON.stringify(mocks.track.mock.calls));
    expect(mocks.track).toHaveBeenCalled();
  });
});
