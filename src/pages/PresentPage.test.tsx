import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PresentPage from './PresentPage';

const fetchPresentLink = vi.fn();
const trackFunnelEvent = vi.fn();

vi.mock('../lib/presentLink', async () => {
  const actual = await vi.importActual<typeof import('../lib/presentLink')>('../lib/presentLink');
  return { ...actual, fetchPresentLink: (...args: unknown[]) => fetchPresentLink(...args) };
});

vi.mock('../lib/analytics', () => ({
  trackFunnelEvent: (...args: unknown[]) => trackFunnelEvent(...args),
}));

function abrir() {
  return render(
    <MemoryRouter initialEntries={['/presente/tok-123']}>
      <Routes>
        <Route path="/presente/:token" element={<PresentPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('Z-290 · o presente aberto pelo QR da caixa avisa o funil', () => {
  beforeEach(() => {
    fetchPresentLink.mockReset();
    trackFunnelEvent.mockReset();
  });

  it('abrir o presente conta quantas peças a caixa tinha', async () => {
    fetchPresentLink.mockResolvedValue({
      c: 'Festa de fim de ano',
      m: 'Obrigado por 2026!',
      i: [{ n: 'Caneca' }, { n: 'Caderno', q: 2 }, { n: 'Ecobag' }],
      t: 1,
    });
    abrir();
    await waitFor(() => expect(screen.getByText('Festa de fim de ano')).toBeInTheDocument());
    expect(trackFunnelEvent).toHaveBeenCalledWith('present_page_open', { slide_count: 3 });
  });

  it('o presente que não existe não vira abertura no funil', async () => {
    fetchPresentLink.mockResolvedValue(null);
    abrir();
    await screen.findByRole('heading', { name: /Este QR não abre mais um presente/i });
    expect(trackFunnelEvent).not.toHaveBeenCalledWith('present_page_open', expect.anything());
  });

  it('mandar a foto no WhatsApp conta como contato com mensagem pronta', async () => {
    fetchPresentLink.mockResolvedValue({ c: 'Festa de fim de ano', i: [{ n: 'Caneca' }], t: 1 });
    abrir();
    const botao = await screen.findByRole('link', { name: /Mandar uma foto no WhatsApp/i });
    await userEvent.click(botao);
    expect(trackFunnelEvent).toHaveBeenCalledWith('contact_whatsapp_prefilled', { origem: 'kit' });
  });
});
