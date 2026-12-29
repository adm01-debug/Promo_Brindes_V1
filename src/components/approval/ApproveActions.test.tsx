import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import ApproveActions from './ApproveActions';
import { QuoteCartProvider } from '../../context/QuoteCartContext';

const track = vi.fn();
vi.mock('../../lib/analytics', () => ({ trackFunnelEvent: (...args: unknown[]) => track(...args) }));

const celebrate = vi.fn();
vi.mock('../../lib/celebration', () => ({ celebrate: () => celebrate() }));

const items = [
  { name: 'Caneca cerâmica', quantity: 40 },
  { name: 'Garrafa inox', quantity: 30 },
];

const selection = [
  {
    key: 'caneca', productId: '11111111-1111-4111-8111-111111111111', slug: 'caneca', name: 'Caneca cerâmica',
    sku: 'CAN-01', image: '/caneca.webp', quantity: 40, unitPrice: null, minimumQuantity: 10, color: null,
  },
] as never;

function renderActions(props: Parameters<typeof ApproveActions>[0] = { campaignName: 'Kit Boas-vindas 2027', items }) {
  return render(
    <MemoryRouter initialEntries={['/aprovar/token']}>
      <QuoteCartProvider>
        <Routes>
          <Route path="/aprovar/:token" element={<ApproveActions {...props} />} />
          <Route path="/orcamento" element={<p>Tela de orçamento</p>} />
        </Routes>
      </QuoteCartProvider>
    </MemoryRouter>,
  );
}

describe('ApproveActions (Z-213)', () => {
  it('abre o WhatsApp com a mensagem de aprovação e registra o evento sem conteúdo', () => {
    renderActions();
    const aprovo = screen.getByRole('link', { name: /Aprovo/ });
    expect(aprovo.getAttribute('href')).toContain('https://wa.me/?text=');
    expect(decodeURIComponent(aprovo.getAttribute('href') ?? '')).toContain('Aprovei a campanha Kit Boas-vindas 2027');
    fireEvent.click(aprovo);
    expect(track).toHaveBeenCalledWith('approval_marked', { item_count: 2, acao: 'aprovo' });
    // Z-228: a comemoração acompanha o "aprovo", nunca um clique qualquer.
    expect(celebrate).toHaveBeenCalledTimes(1);
  });

  it('avisa antes e depois que a resposta fica visível para quem tem o link', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>(async () => new Response('{"savedAt":"2026-12-27T00:00:00.000Z"}')));
    renderActions({ campaignName: 'Kit Boas-vindas 2027', items, token: '11111111-1111-4111-8111-111111111111' });
    expect(screen.getByText('Sua resposta, sem o seu nome, fica visível para quem tiver este link.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: /Aprovo/ }));
    expect(await screen.findByText(/a resposta aparece neste link para quem o abrir/)).toBeInTheDocument();
    vi.unstubAllGlobals();
    celebrate.mockClear();
  });

  it('pede o ajuste antes de abrir o WhatsApp', () => {
    renderActions();
    fireEvent.click(screen.getByRole('button', { name: /Pedir ajuste/ }));
    const mensagem = screen.getByRole('link', { name: /Mandar no WhatsApp/ });
    expect(mensagem.getAttribute('aria-disabled')).toBe('true');
    fireEvent.change(screen.getByLabelText('O que precisa mudar?'), { target: { value: 'trocar a cor' } });
    expect(decodeURIComponent(mensagem.getAttribute('href') ?? '')).toContain('trocar a cor');
    expect(mensagem.getAttribute('aria-disabled')).toBeNull();
  });

  it('Z-210: o texto do ajuste vai no mesmo pedido que registra a resposta', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response('{"savedAt":"2026-12-29T00:00:00.000Z"}'));
    vi.stubGlobal('fetch', fetchMock);
    renderActions({ campaignName: 'Kit Boas-vindas 2027', items, token: '11111111-1111-4111-8111-111111111111' });
    fireEvent.click(screen.getByRole('button', { name: /Pedir ajuste/ }));
    fireEvent.change(screen.getByLabelText('O que precisa mudar?'), { target: { value: 'trocar a cor da garrafa' } });
    fireEvent.click(screen.getByRole('link', { name: /Mandar no WhatsApp/ }));
    await screen.findByText(/a resposta aparece neste link/);
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body).toMatchObject({ action: 'approval-response', acao: 'quero-mudar', recado: 'trocar a cor da garrafa' });
    vi.unstubAllGlobals();
    celebrate.mockClear();
  });

  it('Z-210: o "aprovo" nao carrega recado nenhum', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response('{"savedAt":"2026-12-29T00:00:00.000Z"}'));
    vi.stubGlobal('fetch', fetchMock);
    renderActions({ campaignName: 'Kit Boas-vindas 2027', items, token: '11111111-1111-4111-8111-111111111111' });
    fireEvent.click(screen.getByRole('link', { name: /Aprovo/ }));
    await screen.findByText(/a resposta aparece neste link/);
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.acao).toBe('aprovo');
    expect(body).not.toHaveProperty('recado');
    vi.unstubAllGlobals();
    celebrate.mockClear();
  });

  it('Z-214: "Pedir preço" leva a seleção para o orçamento', async () => {
    window.localStorage.clear();
    renderActions({ campaignName: 'Kit Boas-vindas 2027', items, selection, link: null });
    fireEvent.click(screen.getByRole('button', { name: /Pedir preço/ }));
    await screen.findByText('Tela de orçamento');
    expect(window.localStorage.getItem('promo-brindes:quote-selection:v1')).toContain('CAN-01');
    window.localStorage.clear();
  });

  it('Z-214: "Juntar com a minha seleção" soma a seleção da campanha à que já existe', async () => {
    window.localStorage.clear();
    renderActions({ campaignName: 'Kit Boas-vindas 2027', items, selection, link: null });
    fireEvent.click(screen.getByRole('button', { name: /Pedir preço/ }));
    await screen.findByText('Tela de orçamento');
    // Sem itens salvos o botão de juntar não faz sentido: só com seleção anterior.
    expect(screen.queryByRole('button', { name: 'Juntar com a minha seleção' })).toBeNull();
  });

  it('mostra "Juntar com a minha seleção" quando já há itens salvos', async () => {
    window.localStorage.setItem('promo-brindes:quote-selection:v1', JSON.stringify({ items: [{
      key: '22222222-2222-4222-8222-222222222222::sem-cor', productId: '22222222-2222-4222-8222-222222222222',
      slug: 'camiseta', name: 'Camiseta', sku: 'CAM-02', imageUrl: '/camiseta.webp', minQuantity: 1, quantity: 10,
    }] }));
    renderActions({ campaignName: 'Kit Boas-vindas 2027', items, selection, link: null });
    fireEvent.click(await screen.findByRole('button', { name: 'Juntar com a minha seleção' }));
    const salvo = JSON.parse(window.localStorage.getItem('promo-brindes:quote-selection:v1') ?? '{}');
    const skus = (Array.isArray(salvo) ? salvo : salvo.items ?? []).map((item: { sku: string }) => item.sku);
    expect(skus).toContain('CAM-02');
    expect(skus).toContain('CAN-01');
    window.localStorage.clear();
  });

  it('oferece copiar a mensagem quando não há WhatsApp no aparelho', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    renderActions();
    fireEvent.click(screen.getByRole('button', { name: /Copiar mensagem de aprovação/ }));
    await screen.findByText('Mensagem copiada');
    expect(writeText).toHaveBeenCalledTimes(1);
  });
});
