import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { User } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { MyKits } from './MyKits';
import { CustomerAuthContext, type CustomerAuthValue } from '../../context/customerAuth';
import { trackFunnelEvent } from '../../lib/analytics';
import type { SavedKit } from '../../lib/customerKits';
import { deleteMyKit, duplicateMyKit, listMyKits, setMyKitArchived } from '../../lib/customerKits';
import { isKitRouteParam, kitBuilderUrl } from '../../lib/kitRoutes';
import { createPersistentSharedSelectionFromReferences } from '../../lib/sharedSelection';
import { fetchCatalog, fetchProductsByIds } from '../../lib/catalog';
import { CURADOS_SKUS } from '../../lib/feedCurados';

vi.mock('../../lib/analytics', () => ({ trackFunnelEvent: vi.fn() }));
vi.mock('../../lib/catalog', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/catalog')>();
  return { ...real, fetchProductsByIds: vi.fn(), fetchCatalog: vi.fn() };
});
vi.mock('../../lib/customerKits', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/customerKits')>();
  return {
    ...real,
    listMyKits: vi.fn(),
    duplicateMyKit: vi.fn(),
    setMyKitArchived: vi.fn(),
    deleteMyKit: vi.fn(),
  };
});
vi.mock('../../lib/sharedSelection', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/sharedSelection')>();
  return { ...real, createPersistentSharedSelectionFromReferences: vi.fn() };
});

const usuario = { id: 'u-1', email: 'cliente@exemplo.com' } as User;

function authValue(user: User | null): CustomerAuthValue {
  return {
    configured: true,
    loading: false,
    initializationFailed: false,
    user,
    identityEpoch: 0,
    retryInitialization: () => undefined,
    claimHistory: async () => 0,
    signOut: async () => undefined,
  };
}

function renderKits(user: User | null = usuario) {
  return render(
    <MemoryRouter initialEntries={['/minha-conta']}>
      <CustomerAuthContext.Provider value={authValue(user)}>
        <MyKits />
      </CustomerAuthContext.Provider>
    </MemoryRouter>,
  );
}

const produtoId = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;

function produtoVivo(id: string, grupo: string) {
  return { id, sku: 'VIVO', name: 'Caneca viva', slug: 'caneca-viva', categoryId: null, mainCategoryId: grupo } as never;
}
function outroProduto(id: string, sku: string, grupo: string) {
  return { id, sku, name: 'Caneca parecida', slug: 'caneca-parecida', categoryId: null, mainCategoryId: grupo } as never;
}

const kitSalvo: SavedKit = {
  id: '11111111-1111-4111-8111-111111111111',
  nome: 'Onboarding',
  itemCount: 2,
  items: [
    { id: produtoId(1), q: 4, u: 2 },
    { id: produtoId(2), q: 3, u: 3 },
  ],
  identity: { tag: 'Aurora', cor: '#123456', icone: null },
  box: 'Caixa rígida',
  mensagem: 'Bem-vindo ao time',
  archived: false,
  createdAt: '2026-12-14T00:00:00.000Z',
  updatedAt: '2026-12-14T00:00:00.000Z',
};

beforeEach(() => {
  vi.mocked(fetchProductsByIds).mockReset().mockResolvedValue([]);
  vi.mocked(fetchCatalog).mockReset().mockResolvedValue({ products: [], total: 0 } as never);
  vi.mocked(listMyKits).mockReset().mockResolvedValue([]);
  vi.mocked(duplicateMyKit).mockReset().mockResolvedValue(kitSalvo);
  vi.mocked(setMyKitArchived).mockReset().mockResolvedValue(true);
  vi.mocked(deleteMyKit).mockReset().mockResolvedValue(true);
  vi.mocked(createPersistentSharedSelectionFromReferences).mockReset().mockResolvedValue({
    token: '22222222-2222-4222-8222-222222222222',
    expiresAt: '2027-01-14T00:00:00.000Z',
    url: 'https://promo.test/selecoes/compartilhada?s=22222222-2222-4222-8222-222222222222',
  });
  vi.mocked(trackFunnelEvent).mockClear();
});

/**
 * Z-248: a memoria de fotos (`rememberKitImages`) so era alimentada ao duplicar
 * um kit, entao `kitImageFor` nunca era lida e o cartao mostrava so texto.
 */
describe('Z-248 · foto dos itens no kit guardado', () => {
  function produtoComFoto(id: string, foto: string) {
    return { id, sku: 'FOTO', name: 'Caneca', slug: 'caneca', categoryId: null, mainCategoryId: 'g1', images: [foto], imageUrl: foto } as never;
  }

  it('pede ao catalogo as fotos dos itens que a lista exibe', async () => {
    vi.mocked(listMyKits).mockResolvedValue([kitSalvo]);
    renderKits();
    await screen.findByText('Onboarding');
    await waitFor(() => expect(fetchProductsByIds).toHaveBeenCalled());
    const [ids] = vi.mocked(fetchProductsByIds).mock.calls[0]!;
    expect(ids).toEqual([produtoId(1), produtoId(2)]);
  });

  it('mostra a foto de cada item no cartao', async () => {
    vi.mocked(listMyKits).mockResolvedValue([kitSalvo]);
    vi.mocked(fetchProductsByIds).mockResolvedValue([
      produtoComFoto(produtoId(1), '/fotos/caneca-1.jpg'),
      produtoComFoto(produtoId(2), '/fotos/caneca-2.jpg'),
    ] as never);
    const { container } = renderKits();
    await screen.findByText('Onboarding');
    await waitFor(() => expect(container.querySelectorAll('.my-kits__thumbs img')).toHaveLength(2));
    const fontes = [...container.querySelectorAll('.my-kits__thumbs img')].map((img) => img.getAttribute('src'));
    expect(fontes).toEqual(['/fotos/caneca-1.jpg', '/fotos/caneca-2.jpg']);
  });

  it('catalogo fora do ar deixa o cartao sem foto, nunca sem kit', async () => {
    vi.mocked(listMyKits).mockResolvedValue([kitSalvo]);
    vi.mocked(fetchProductsByIds).mockRejectedValue(new Error('catalogo fora do ar'));
    const { container } = renderKits();
    expect(await screen.findByText('Onboarding')).toBeInTheDocument();
    await waitFor(() => expect(fetchProductsByIds).toHaveBeenCalled());
    expect(container.querySelectorAll('.my-kits__thumbs img')).toHaveLength(0);
  });
});

describe('MyKits', () => {
  it('sem login convida a entrar e nao consulta a conta', async () => {
    renderKits(null);
    expect(await screen.findByText(/entre na sua conta para guardar kits/i)).toBeInTheDocument();
    expect(listMyKits).not.toHaveBeenCalled();
  });

  it('lista vazia explica o estado e leva ao montador', async () => {
    renderKits();
    expect(await screen.findByText(/nenhum kit guardado ainda/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /montar um kit/i })).toHaveAttribute('href', '/montar-kit');
    expect(listMyKits).toHaveBeenCalledWith(false);
  });

  it('mostra pecas, caixa, recado e identidade de cada kit guardado', async () => {
    vi.mocked(listMyKits).mockResolvedValue([kitSalvo]);
    renderKits();
    expect(await screen.findByText('Onboarding')).toBeInTheDocument();
    expect(screen.getByText(/2 produto\(s\) · 7 peça\(s\)/)).toBeInTheDocument();
    expect(screen.getByText(/Caixa: Caixa rígida · Recado: “Bem-vindo ao time”/)).toBeInTheDocument();
    expect(screen.getByText('Aurora')).toBeInTheDocument();
  });

  it('abre o kit da conta no montador com o id na rota', async () => {
    vi.mocked(listMyKits).mockResolvedValue([kitSalvo]);
    renderKits();
    const abrir = await screen.findByRole('link', { name: /abrir o kit onboarding no montador/i });
    expect(abrir).toHaveAttribute('href', `/montar-kit?kit=${kitSalvo.id}`);
    expect(kitBuilderUrl(kitSalvo.id)).toBe(`/montar-kit?kit=${kitSalvo.id}`);
  });

  it('duplica o kit e recarrega a lista', async () => {
    vi.mocked(listMyKits).mockResolvedValue([kitSalvo]);
    const vivas = [
      produtoVivo(produtoId(1), 'Canecas'),
      produtoVivo(produtoId(2), 'Canecas'),
    ];
    vi.mocked(fetchProductsByIds).mockResolvedValue(vivas);
    renderKits();
    fireEvent.click(await screen.findByRole('button', { name: /duplicar o kit "onboarding"/i }));
    await waitFor(() => expect(duplicateMyKit).toHaveBeenCalledWith(kitSalvo.id));
    expect(await screen.findByText(/Cópia criada na sua conta/i)).toBeInTheDocument();
    expect(trackFunnelEvent).toHaveBeenCalledWith('kit_save', { item_count: 2 });
    await waitFor(() => expect(listMyKits).toHaveBeenCalledTimes(2));
  });

  it('avisa quando um produto da cópia saiu de linha sem apagar o original (Z-248)', async () => {
    vi.mocked(listMyKits).mockResolvedValue([{ ...kitSalvo, itemCount: 1, items: [{ id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', q: 2 }] }]);
    vi.mocked(fetchProductsByIds).mockResolvedValue([produtoVivo('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'Canecas')]);
    vi.mocked(fetchCatalog).mockResolvedValue({
      products: [outroProduto('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', String(CURADOS_SKUS[3]), 'Canecas')],
      total: 1,
    } as never);
    renderKits();
    fireEvent.click(await screen.findByRole('button', { name: /duplicar o kit "onboarding"/i }));
    expect(await screen.findByText(/1 produto da cópia saiu de linha/i)).toBeInTheDocument();
    expect(screen.getByText(/continuam no kit original/i)).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /Caneca parecida/i })).toBeInTheDocument();
    expect(deleteMyKit).not.toHaveBeenCalled();
  });

  it('arquiva o kit e, com arquivados a vista, oferece restaurar', async () => {
    vi.mocked(listMyKits).mockResolvedValue([kitSalvo]);
    renderKits();
    fireEvent.click(await screen.findByRole('button', { name: /arquivar o kit "onboarding"/i }));
    await waitFor(() => expect(setMyKitArchived).toHaveBeenCalledWith(kitSalvo.id, true));
    expect(await screen.findByText(/Kit arquivado/i)).toBeInTheDocument();

    vi.mocked(listMyKits).mockResolvedValue([{ ...kitSalvo, archived: true }]);
    fireEvent.click(screen.getByLabelText(/mostrar arquivados/i));
    await waitFor(() => expect(listMyKits).toHaveBeenLastCalledWith(true));
    fireEvent.click(await screen.findByRole('button', { name: /restaurar o kit "onboarding"/i }));
    await waitFor(() => expect(setMyKitArchived).toHaveBeenLastCalledWith(kitSalvo.id, false));
    expect(await screen.findByText(/Kit restaurado na sua lista/i)).toBeInTheDocument();
  });

  it('so exclui depois da confirmacao', async () => {
    vi.mocked(listMyKits).mockResolvedValue([kitSalvo]);
    renderKits();
    fireEvent.click(await screen.findByRole('button', { name: /excluir o kit "onboarding"/i }));
    expect(deleteMyKit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /cancelar exclusão do kit "onboarding"/i }));
    expect(screen.queryByRole('button', { name: /confirmar exclusão/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /excluir o kit "onboarding"/i }));
    fireEvent.click(screen.getByRole('button', { name: /confirmar exclusão do kit "onboarding"/i }));
    await waitFor(() => expect(deleteMyKit).toHaveBeenCalledWith(kitSalvo.id));
    expect(await screen.findByText(/Kit excluído da conta/i)).toBeInTheDocument();
  });

  it('compartilha o kit como link de catalogo e registra o evento', async () => {
    vi.mocked(listMyKits).mockResolvedValue([kitSalvo]);
    renderKits();
    fireEvent.click(await screen.findByRole('button', { name: /compartilhar o kit "onboarding"/i }));
    await waitFor(() => expect(createPersistentSharedSelectionFromReferences).toHaveBeenCalledTimes(1));
    expect(vi.mocked(createPersistentSharedSelectionFromReferences).mock.calls[0]?.[0]).toEqual(kitSalvo.items);
    expect(await screen.findByText(/Link do kit copiado/i)).toBeInTheDocument();
    expect(trackFunnelEvent).toHaveBeenCalledWith('kit_share', { mode: 'copy' });
  });

  it('avisa quando o kit passa do limite de produtos do link publico', async () => {
    vi.mocked(listMyKits).mockResolvedValue([{
      ...kitSalvo,
      items: Array.from({ length: 9 }, (_, i) => ({ id: produtoId(i + 1), q: 1, u: 1 })),
    }]);
    renderKits();
    fireEvent.click(await screen.findByRole('button', { name: /compartilhar o kit "onboarding"/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/aceita até 8 produtos/i);
    expect(createPersistentSharedSelectionFromReferences).not.toHaveBeenCalled();
  });

  it('mostra o erro da conta sem esconder a secao', async () => {
    vi.mocked(listMyKits).mockRejectedValue(new Error('Entre na sua conta para ver os kits guardados.'));
    renderKits();
    expect(await screen.findByRole('alert')).toHaveTextContent(/entre na sua conta para ver os kits/i);
    expect(screen.getByText(/meus kits/i)).toBeInTheDocument();
  });

  it('aceita apenas id de kit valido na rota do montador', () => {
    expect(isKitRouteParam(kitSalvo.id)).toBe(true);
    expect(isKitRouteParam('abc')).toBe(false);
    expect(isKitRouteParam(null)).toBe(false);
  });
});
