import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RelationshipMoments } from './RelationshipMoments';

const listMyMoments = vi.fn();
const saveMyMoment = vi.fn();
const deleteMyMoment = vi.fn();
const trackFunnelEvent = vi.fn();

vi.mock('../lib/relationshipMoments', async () => {
  const actual = await vi.importActual<typeof import('../lib/relationshipMoments')>('../lib/relationshipMoments');
  return {
    ...actual,
    listMyMoments: (...args: unknown[]) => listMyMoments(...args),
    saveMyMoment: (...args: unknown[]) => saveMyMoment(...args),
    deleteMyMoment: (...args: unknown[]) => deleteMyMoment(...args),
  };
});

vi.mock('../lib/analytics', () => ({
  trackFunnelEvent: (...args: unknown[]) => trackFunnelEvent(...args),
}));

function renderComponent(props: { userId?: string; authLoading?: boolean } = {}) {
  return render(
    <MemoryRouter>
      <RelationshipMoments userId={props.userId} authLoading={props.authLoading ?? false} nextPath="/datas-comemorativas" />
    </MemoryRouter>,
  );
}

/** Data futura e estavel, para nao depender do relogio do runner. */
function futureDate(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

describe('RelationshipMoments (Z-225)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it('mostra o estado vazio com convite para cadastrar o primeiro momento', async () => {
    renderComponent();
    expect(await screen.findByText(/Nenhum momento guardado ainda/)).toBeTruthy();
    expect(screen.getByText('0 de 50 momentos')).toBeTruthy();
  });

  it('grava no navegador quem não está logado', async () => {
    const user = userEvent.setup();
    renderComponent();
    await user.click(screen.getByRole('button', { name: /Novo momento/ }));
    await user.type(screen.getByLabelText(/Nome do momento/), 'Contrato com a Aurora');
    await user.type(screen.getByLabelText(/Quando foi ou quando será/), futureDate(30));
    await user.click(screen.getByRole('button', { name: /Guardar momento/ }));

    expect(await screen.findByText('Contrato com a Aurora')).toBeTruthy();
    expect(screen.getByText('1 de 50 momentos')).toBeTruthy();
    expect(listMyMoments).not.toHaveBeenCalled();
    expect(trackFunnelEvent).toHaveBeenCalledWith('moment_save', { origem: 'contrato', account: false });
  });

  it('oferece levar os momentos para o WhatsApp depois do primeiro', async () => {
    const user = userEvent.setup();
    renderComponent();
    expect(screen.queryByRole('link', { name: /me lembrar no whatsapp/i })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Novo momento/ }));
    await user.type(screen.getByLabelText(/Nome do momento/), 'Aniversário de contrato');
    await user.type(screen.getByLabelText(/Quando foi ou quando será/), futureDate(30));
    await user.click(screen.getByRole('button', { name: /Guardar momento/ }));

    const link = await screen.findByRole('link', { name: /me lembrar no whatsapp/i });
    expect(link.getAttribute('href')).toContain('https://wa.me/');
    expect(decodeURIComponent(link.getAttribute('href') ?? '')).toContain('Aniversário de contrato');
    await user.click(link);
    expect(trackFunnelEvent).toHaveBeenCalledWith('calendar_whatsapp', { moments: 1 });
  });

  it('mede o mesmo gesto com o nome do anexo C (Z-229)', async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn(() => 'blob:ics');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });
    renderComponent();
    await user.click(screen.getByRole('button', { name: /Novo momento/ }));
    await user.type(screen.getByLabelText(/Nome do momento/), 'Meta batida no trimestre');
    await user.type(screen.getByLabelText(/Quando foi ou quando será/), futureDate(20));
    await user.click(screen.getByRole('button', { name: /Guardar momento/ }));

    await user.click(await screen.findByRole('button', { name: /Levar para a agenda/ }));
    expect(trackFunnelEvent).toHaveBeenCalledWith('moment_ics', { total: 1, account: false });
    expect(trackFunnelEvent).toHaveBeenCalledWith('calendar_ics', { moments: 1 });
  });

  it('recusa data fora da janela de um ano atrás a dez à frente', async () => {
    const user = userEvent.setup();
    renderComponent();
    await user.click(screen.getByRole('button', { name: /Novo momento/ }));
    await user.type(screen.getByLabelText(/Nome do momento/), 'Data distante');
    await user.type(screen.getByLabelText(/Quando foi ou quando será/), '2099-01-01');
    await user.click(screen.getByRole('button', { name: /Guardar momento/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Escolha uma data entre um ano atrás e dez anos à frente.');
    expect(screen.queryByText('Data distante')).toBeNull();
  });

  it('carrega da conta e grava pela RPC quem está logado', async () => {
    listMyMoments.mockResolvedValue([
      { id: 'm1', titulo: 'Meta de dezembro', data: futureDate(60), remindAt: null, origem: null, createdAt: '' },
    ]);
    saveMyMoment.mockResolvedValue({ id: 'm2', titulo: 'Aniversário de casa', data: futureDate(90), remindAt: null, origem: null, createdAt: '' });
    const user = userEvent.setup();
    renderComponent({ userId: 'user-1' });

    expect(await screen.findByText('Meta de dezembro')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Novo momento/ }));
    await user.type(screen.getByLabelText(/Nome do momento/), 'Aniversário de casa');
    await user.type(screen.getByLabelText(/Quando foi ou quando será/), futureDate(90));
    await user.click(screen.getByRole('button', { name: /Guardar momento/ }));

    expect(await screen.findByText('Aniversário de casa')).toBeTruthy();
    expect(saveMyMoment).toHaveBeenCalledWith({ titulo: 'Aniversário de casa', data: futureDate(90) });
    expect(screen.getByText('2 de 50 momentos')).toBeTruthy();
  });

  it('apaga só depois da confirmação em dois toques', async () => {
    listMyMoments.mockResolvedValue([
      { id: 'm1', titulo: 'Meta de dezembro', data: futureDate(10), remindAt: null, origem: null, createdAt: '' },
    ]);
    deleteMyMoment.mockResolvedValue(true);
    const user = userEvent.setup();
    renderComponent({ userId: 'user-1' });

    await user.click(await screen.findByRole('button', { name: 'Apagar Meta de dezembro' }));
    expect(deleteMyMoment).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Confirmar exclusão de Meta de dezembro' }));

    await waitFor(() => expect(deleteMyMoment).toHaveBeenCalledWith('m1'));
    expect(await screen.findByText(/Nenhum momento guardado ainda/)).toBeTruthy();
  });

  it('mostra o erro traduzido quando a conta está no limite', async () => {
    listMyMoments.mockResolvedValue([]);
    saveMyMoment.mockRejectedValue(new Error('Você chegou a 50 momentos. Apague um para guardar outro.'));
    const user = userEvent.setup();
    renderComponent({ userId: 'user-1' });

    await user.click(await screen.findByRole('button', { name: /Novo momento/ }));
    await user.type(screen.getByLabelText(/Nome do momento/), 'O 51º');
    await user.type(screen.getByLabelText(/Quando foi ou quando será/), futureDate(5));
    await user.click(screen.getByRole('button', { name: /Guardar momento/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Você chegou a 50 momentos.');
  });
});
