import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';

// E-172: erro de uma rota não pode derrubar cabeçalho e navegação. A barreira
// de erro fica DENTRO do layout; a externa só cobre uma falha do próprio layout.
const boom = vi.hoisted(() => ({ active: false }));

vi.mock('../../src/pages/PrivacyPage', async () => {
  const { default: React } = await import('react');
  return {
    default: function ExplodingPrivacyPage() {
      if (boom.active) throw new Error('falha sintética na rota');
      return React.createElement('h1', null, 'Aviso de privacidade');
    },
  };
});

describe('barreira de erro da rota dentro do layout (E-172)', () => {
  const errorSpy = vi.spyOn(console, 'error');

  beforeEach(() => {
    errorSpy.mockImplementation(() => {});
  });

  afterEach(() => {
    boom.active = false;
    cleanup();
    window.history.replaceState({}, '', '/');
    errorSpy.mockReset();
  });

  it('mantém cabeçalho e rodapé visíveis quando a página quebra', async () => {
    boom.active = true;
    window.history.replaceState({}, '', '/privacidade');
    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Essa página não carregou como deveria.');
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /principal/i })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('mostra a página normalmente quando não há erro', async () => {
    window.history.replaceState({}, '', '/privacidade');
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Aviso de privacidade' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
