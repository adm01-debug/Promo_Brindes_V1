import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const signInWithOtp = vi.fn(async () => ({ error: null }));
const claimHistory = vi.fn(async () => {});

vi.mock('../../src/lib/siteSupabase', () => ({
  siteSupabase: {
    auth: {
      signInWithOtp: (...args: unknown[]) => signInWithOtp(...(args as [])),
      signInWithPassword: vi.fn(),
      verifyOtp: vi.fn(),
    },
  },
}));
vi.mock('../../src/context/customerAuth', () => ({
  useCustomerAuth: () => ({ user: null, claimHistory, configured: true }),
}));
vi.mock('../../src/lib/analytics', () => ({ trackFunnelEvent: vi.fn() }));

vi.mock('../../src/components/Seo', () => ({ Seo: () => null }));

const { default: CustomerLoginPage, RESEND_COOLDOWN_SECONDS } = await import('../../src/pages/CustomerLoginPage');

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/entrar']}>
      <CustomerLoginPage />
    </MemoryRouter>,
  );
}

async function requestAccess(email = 'cliente@empresa.com') {
  fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: email } });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: /Enviar acesso por e-mail/ }));
  });
}

/**
 * E-156: o reenvio funcionava escondido (submeter com o código vazio pedia
 * outro e-mail). Aqui se exige o bloco visível, a contagem entre tentativas,
 * o destino mostrado e o foco no campo de código.
 * E-189: o aviso de privacidade precisa estar junto de quem cria acesso.
 */
describe('E-156: bloco de reenvio do acesso por e-mail', () => {
  beforeEach(() => {
    signInWithOtp.mockClear();
    claimHistory.mockClear();
  });

  it('mostra o bloco, o destino e a contagem depois do primeiro envio', async () => {
    renderPage();
    expect(screen.queryByTestId('customer-auth-resend')).toBeNull();
    await requestAccess();
    const block = screen.getByTestId('customer-auth-resend');
    expect(block.textContent).toContain('cliente@empresa.com');
    expect(block.textContent).toContain('Não recebeu?');
    const resend = screen.getByRole('button', { name: new RegExp(`Reenviar em ${RESEND_COOLDOWN_SECONDS}s`) }) as HTMLButtonElement;
    expect(resend.disabled).toBe(true);
  });

  it('leva o foco para o campo de código', async () => {
    renderPage();
    await requestAccess();
    expect(document.activeElement).toBe(screen.getByLabelText(/Código recebido/));
  });

  it('libera o reenvio quando a contagem termina e pede outro e-mail', async () => {
    vi.useFakeTimers();
    try {
      renderPage();
      await requestAccess();
      await act(async () => {
        vi.advanceTimersByTime(RESEND_COOLDOWN_SECONDS * 1000);
      });
      const resend = screen.getByRole('button', { name: 'Reenviar link e código' }) as HTMLButtonElement;
      expect(resend.disabled).toBe(false);
      await act(async () => {
        fireEvent.click(resend);
      });
      expect(signInWithOtp).toHaveBeenCalledTimes(2);
      expect((screen.getByRole('button', { name: new RegExp(`Reenviar em ${RESEND_COOLDOWN_SECONDS}s`) }) as HTMLButtonElement).disabled).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('E-189: o aviso de privacidade aparece junto do formulário', () => {
    renderPage();
    const link = screen.getByRole('link', { name: /aviso de privacidade/i });
    expect(link.getAttribute('href')).toBe('/privacidade');
  });
});
