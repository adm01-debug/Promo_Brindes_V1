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

  it('submit com o código vazio não fura o intervalo nem reinicia a contagem', async () => {
    vi.useFakeTimers();
    try {
      renderPage();
      await requestAccess();
      await act(async () => {
        vi.advanceTimersByTime(10_000);
      });
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /Enviar acesso por e-mail/ }));
      });
      expect(signInWithOtp).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('status').textContent).toContain(`Reenvio disponível em ${RESEND_COOLDOWN_SECONDS - 10}s.`);
      expect(screen.getByRole('button', { name: `Reenviar em ${RESEND_COOLDOWN_SECONDS - 10}s` })).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('o aviso de espera sai quando a contagem termina', async () => {
    vi.useFakeTimers();
    try {
      renderPage();
      await requestAccess();
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /Enviar acesso por e-mail/ }));
      });
      expect(screen.getByRole('status').textContent).toContain('Reenvio disponível em');
      await act(async () => {
        vi.advanceTimersByTime(RESEND_COOLDOWN_SECONDS * 1000);
      });
      expect(screen.queryByText(/Reenvio disponível em/)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('reenvio que falhou não bloqueia a nova tentativa nem passa por enviado', async () => {
    vi.useFakeTimers();
    try {
      renderPage();
      await requestAccess();
      await act(async () => {
        vi.advanceTimersByTime(RESEND_COOLDOWN_SECONDS * 1000);
      });
      signInWithOtp.mockRejectedValueOnce(new Error('Failed to fetch'));
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Reenviar link e código' }));
      });
      expect(screen.getByRole('alert')).toBeTruthy();
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /Enviar acesso por e-mail/ }));
      });
      expect(signInWithOtp).toHaveBeenCalledTimes(3);
      expect(screen.queryByText(/Reenvio disponível em/)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('quem corrige o e-mail envia na hora, sem esperar a contagem', async () => {
    renderPage();
    await requestAccess('clinete@empresa.com');
    await requestAccess('cliente@empresa.com');
    expect(signInWithOtp).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('customer-auth-resend').textContent).toContain('cliente@empresa.com');
  });

  it('devolve o foco ao campo de código a cada reenvio', async () => {
    vi.useFakeTimers();
    try {
      renderPage();
      await requestAccess();
      await act(async () => {
        vi.advanceTimersByTime(RESEND_COOLDOWN_SECONDS * 1000);
      });
      const resend = screen.getByRole('button', { name: 'Reenviar link e código' });
      resend.focus();
      await act(async () => {
        fireEvent.click(resend);
      });
      expect(document.activeElement).toBe(screen.getByLabelText(/Código recebido/));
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
