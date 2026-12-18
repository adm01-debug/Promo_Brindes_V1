import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveQuoteReceipt, type QuoteReceipt } from '../lib/quoteReceipt';

/**
 * NV-099: quando o vínculo do arquivo privado falha, a confirmação do briefing
 * precisa oferecer a nova tentativa ali mesmo. Antes destes testes a tela dizia
 * ao visitante para "abrir a solicitação no histórico" e o histórico não tinha
 * ação nenhuma — a promessa não existia em lugar algum do código.
 */
const mocks = vi.hoisted(() => ({
  user: null as { id: string } | null,
  attach: vi.fn(async () => 2),
  claimHistory: vi.fn(async () => 0),
}));

vi.mock('../context/customerAuth', () => ({
  useCustomerAuth: () => ({ user: mocks.user, claimHistory: mocks.claimHistory }),
}));
vi.mock('../lib/briefingAssets', () => ({ attachMyBriefingAssetsToQuote: mocks.attach }));
vi.mock('../lib/analytics', () => ({ trackFunnelEvent: vi.fn() }));
vi.mock('../lib/useInitialSuccessScroll', () => ({ useInitialSuccessScroll: vi.fn() }));

import QuoteSentPage from './QuoteSentPage';

const base: QuoteReceipt = {
  protocol: 'PRM-777',
  contactName: 'Ana Souza',
  itemCount: 3,
  confirmations: { email: 'sent', whatsapp: 'unavailable' },
  assets: { status: 'pending', count: 2, ids: ['a1', 'b2'] },
  feedback: null,
  hasCampaign: false,
  createdAt: new Date().toISOString(),
};

function renderTela(receipt: QuoteReceipt = base) {
  saveQuoteReceipt(receipt);
  return render(
    <MemoryRouter initialEntries={[`/orcamento/enviado/${receipt.protocol}`]}>
      <Routes>
        <Route path="/orcamento/enviado/:protocol" element={<QuoteSentPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('nova tentativa de vincular o arquivo do briefing (NV-099)', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    mocks.user = { id: 'u1' };
    mocks.attach.mockClear();
    mocks.attach.mockImplementation(async () => 2);
    mocks.claimHistory.mockClear();
  });
  afterEach(() => { cleanup(); window.sessionStorage.clear(); });

  it('vincula o arquivo sem reenviar o briefing e troca o aviso por confirmação', async () => {
    renderTela();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar vincular novamente' }));
    await waitFor(() => expect(screen.getByText('Arquivos protegidos vinculados')).toBeTruthy());
    expect(mocks.claimHistory).toHaveBeenCalledTimes(1);
    expect(mocks.attach).toHaveBeenCalledWith('PRM-777', ['a1', 'b2']);
    expect(screen.getByText('2 arquivos acompanham este briefing.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Tentar vincular novamente' })).toBeNull();
  });

  it('grava o vínculo no recibo, então recarregar não volta para pendente', async () => {
    renderTela();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar vincular novamente' }));
    await waitFor(() => expect(screen.getByText('Arquivos protegidos vinculados')).toBeTruthy());
    const gravado = JSON.parse(window.sessionStorage.getItem('promo:quote-receipt') || '{}');
    expect(gravado.assets).toMatchObject({ status: 'attached', count: 2 });
  });

  it('responder ao feedback depois do vínculo não desfaz o vínculo gravado', async () => {
    renderTela();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar vincular novamente' }));
    await waitFor(() => expect(screen.getByText('Arquivos protegidos vinculados')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Ficou claro' }));
    const gravado = JSON.parse(window.sessionStorage.getItem('promo:quote-receipt') || '{}');
    expect(gravado.feedback).toBe('sim');
    expect(gravado.assets).toMatchObject({ status: 'attached', count: 2 });
  });

  it('na falha fala em linguagem comum, sem termo técnico, e deixa tentar de novo', async () => {
    mocks.attach.mockImplementation(async () => { throw new Error('rpc 500 attach_my_briefing_assets_to_quote'); });
    renderTela();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar vincular novamente' }));
    await waitFor(() => expect(screen.getByText(/Ainda não deu certo/)).toBeTruthy());
    const aviso = screen.getByText(/Ainda não deu certo/).textContent || '';
    for (const termo of ['rpc', '500', 'attach_my_briefing_assets_to_quote', 'error', 'undefined']) {
      expect(aviso.toLowerCase()).not.toContain(termo);
    }
    expect(screen.getByRole('button', { name: 'Tentar vincular novamente' }).hasAttribute('disabled')).toBe(false);
  });

  it('sem sessão não oferece o botão e manda entrar, que é o que a tela entrega', () => {
    mocks.user = null;
    renderTela();
    expect(screen.queryByRole('button', { name: 'Tentar vincular novamente' })).toBeNull();
    expect(screen.getByText(/Entre com o mesmo e-mail do briefing para vinculá-los/)).toBeTruthy();
    expect(mocks.attach).not.toHaveBeenCalled();
  });

  it('sem os ids no recibo o aviso não promete ação nenhuma', () => {
    renderTela({ ...base, assets: { status: 'pending', count: 2 } });
    expect(screen.queryByRole('button', { name: 'Tentar vincular novamente' })).toBeNull();
    const aviso = screen.getByText(/o briefing foi recebido do mesmo jeito/);
    expect(aviso).toBeTruthy();
    // O aviso do anexo não pode mandar a pessoa a um lugar sem a ação: era
    // exatamente isso que a tela fazia antes ("abra a solicitação no histórico").
    expect(aviso.closest('.sp-asset')?.textContent || '').not.toContain('histórico');
  });

  it('com o vínculo já feito não mostra botão nem aviso de pendência', () => {
    renderTela({ ...base, assets: { status: 'attached', count: 1 } });
    expect(screen.getByText('1 arquivo acompanha este briefing.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Tentar vincular novamente' })).toBeNull();
  });
});
