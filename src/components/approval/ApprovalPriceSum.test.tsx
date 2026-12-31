import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ApprovalPriceSum, { sumPriceBands } from './ApprovalPriceSum';

const mocks = vi.hoisted(() => ({ fetch: vi.fn() }));

vi.mock('../../lib/pg4/pricing/priceBands', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/pg4/pricing/priceBands')>();
  return { ...actual, fetchPriceBands: mocks.fetch };
});

const BANDAS = {
  'SKU-A': [{ quantidade: 100, moeda: 'BRL', aPartirDe: 10, validoAte: null }],
  'SKU-B': [{ quantidade: 100, moeda: 'BRL', aPartirDe: 20, validoAte: null }],
  'SKU-C': [{ quantidade: 500, moeda: 'BRL', aPartirDe: 5, validoAte: null }, { quantidade: 100, moeda: 'BRL', aPartirDe: 10, validoAte: null }],
};

afterEach(() => {
  mocks.fetch.mockReset();
  localStorage.clear();
});

describe('sumPriceBands', () => {
  it('usa a maior faixa cabivel e multiplica pela quantidade', () => {
    const somas = sumPriceBands(
      [{ sku: 'SKU-C', name: 'Caneca', quantity: 400 }, { sku: 'SKU-A', name: 'Caneta', quantity: 150 }],
      BANDAS,
    );
    expect(somas.map((s) => [s.sku, s.faixa.quantidade, s.total])).toEqual([
      ['SKU-C', 100, 4000],
      ['SKU-A', 100, 1500],
    ]);
  });

  it('deixa de fora o item sem faixa publicada para o volume', () => {
    expect(sumPriceBands([{ sku: 'SKU-A', name: 'Caneta', quantity: 50 }], BANDAS)).toEqual([]);
  });
});

describe('ApprovalPriceSum', () => {
  it('não renderiza nada quando nenhum item tem faixa', async () => {
    mocks.fetch.mockResolvedValue([]);
    const { container } = render(<ApprovalPriceSum items={[{ sku: 'SKU-A', name: 'Caneta', quantity: 100 }]} />);
    await waitFor(() => expect(mocks.fetch).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('mostra a soma total e o aviso aprovado', async () => {
    mocks.fetch.mockImplementation((sku: string) => Promise.resolve(BANDAS[sku as keyof typeof BANDAS] ?? []));
    render(<ApprovalPriceSum items={[{ sku: 'SKU-A', name: 'Caneta', quantity: 100 }, { sku: 'SKU-B', name: 'Garrafa', quantity: 100 }]} />);
    expect(await screen.findByText(/Soma estimada/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(/1\.000,00|1\.500,00/)).toBeInTheDocument());
    expect(screen.getByText(/O preço final depende da gravação/)).toBeInTheDocument();
  });

  it('a pessoa desliga a soma e a escolha fica guardada', async () => {
    mocks.fetch.mockResolvedValue(BANDAS['SKU-A']);
    const { unmount } = render(<ApprovalPriceSum items={[{ sku: 'SKU-A', name: 'Caneta', quantity: 100 }]} />);
    await userEvent.click(await screen.findByRole('button', { name: /Ocultar a soma/ }));
    expect(screen.queryByText(/O preço final depende/)).not.toBeInTheDocument();
    unmount();
    mocks.fetch.mockResolvedValue(BANDAS['SKU-A']);
    render(<ApprovalPriceSum items={[{ sku: 'SKU-A', name: 'Caneta', quantity: 100 }]} />);
    expect(await screen.findByRole('button', { name: /Mostrar a soma/ })).toBeInTheDocument();
  });

  it('avisa quantas peças ficaram fora da soma', async () => {
    mocks.fetch.mockImplementation((sku: string) => Promise.resolve(BANDAS[sku as keyof typeof BANDAS] ?? []));
    render(<ApprovalPriceSum items={[{ sku: 'SKU-A', name: 'Caneta', quantity: 200 }, { sku: 'SKU-Z', name: 'Kit', quantity: 50 }]} />);
    expect(await screen.findByText(/1 peça fica fora da soma/)).toBeInTheDocument();
  });

  it('na revista usa classe propria e nao herda a caixa da pagina de aprovacao', async () => {
    mocks.fetch.mockResolvedValue(BANDAS['SKU-A']);
    render(<ApprovalPriceSum variant="revista" items={[{ sku: 'SKU-A', name: 'Caneta', quantity: 100 }]} />);
    const bloco = await screen.findByRole('complementary', { name: 'Soma estimada' });
    expect(bloco).toHaveClass('price-sum--revista', { exact: true });
    expect(screen.getByRole('heading', { level: 3, name: 'Soma estimada' })).toBeInTheDocument();
  });

  it('soma o mesmo produto em duas cores como duas linhas', async () => {
    mocks.fetch.mockResolvedValue(BANDAS['SKU-A']);
    const erro = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<ApprovalPriceSum variant="revista" items={[{ sku: 'SKU-A', name: 'Caneta', quantity: 100 }, { sku: 'SKU-A', name: 'Caneta', quantity: 200 }]} />);
    expect(await screen.findAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText(/3\.000,00/)).toBeInTheDocument();
    expect(erro).not.toHaveBeenCalled();
    erro.mockRestore();
  });
});
