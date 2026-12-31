import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ApprovalResponses from './ApprovalResponses';

const token = '11111111-1111-4111-8111-111111111111';

function respondWith(body: unknown, status = 200) {
  const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('quem já respondeu (Z-217)', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it('não aparece enquanto ninguém respondeu', async () => {
    const fetchMock = respondWith({ eventos: [] });
    const { container } = render(<ApprovalResponses token={token} />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('lista a ação, o nome e ignora nome acima do limite', async () => {
    respondWith({
      eventos: [
        { acao: 'aprovo', nome: 'Ana', em: '2026-12-25T22:00:00.000Z' },
        { acao: 'quero-mudar', nome: 'x'.repeat(61), em: '2026-12-25T21:00:00.000Z' },
        { acao: 'inventado', nome: 'Zé', em: '' },
      ],
    });
    render(<ApprovalResponses token={token} />);

    expect(await screen.findByText(/Aprovou/)).toBeInTheDocument();
    expect(screen.getByText(/Ana/)).toBeInTheDocument();
    expect(screen.getByText(/Pediu ajuste/)).toBeInTheDocument();
    expect(screen.getByText('Qualquer pessoa com este link vê esta lista.')).toBeInTheDocument();
    expect(screen.queryByText(/inventado|Aprovou com ressalva/)).not.toBeInTheDocument();
    expect(screen.queryByText(/x{61}/)).not.toBeInTheDocument();
  });

  it('mostra o recado de quem pediu ajuste (Z-210)', async () => {
    respondWith({
      eventos: [
        { acao: 'quero-mudar', nome: 'Ana', recado: 'trocar o azul por verde', em: '2026-12-25T22:00:00.000Z' },
        { acao: 'aprovo', nome: 'Bia', recado: null, em: '2026-12-25T21:00:00.000Z' },
      ],
    });
    render(<ApprovalResponses token={token} />);

    expect(await screen.findByText('trocar o azul por verde')).toBeInTheDocument();
    expect(screen.queryByText('null')).not.toBeInTheDocument();
  });

  it('falha de rede não quebra a página', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>(async () => { throw new Error('offline'); }));
    const { container } = render(<ApprovalResponses token={token} />);
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });
});
