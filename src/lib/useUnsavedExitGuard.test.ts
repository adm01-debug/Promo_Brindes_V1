import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useUnsavedExitGuard } from './useUnsavedExitGuard';

function clickAnchor(href: string) {
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.textContent = 'ir';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
}

describe('guarda de saída com dados não salvos (N-047)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sem conteúdo digitado não interrompe nada', () => {
    const confirm = vi.spyOn(window, 'confirm');
    renderHook(() => useUnsavedExitGuard(false));
    clickAnchor('/orcamento');
    expect(confirm).not.toHaveBeenCalled();
  });

  it('pede confirmação ao sair da página com conteúdo digitado', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { unmount } = renderHook(() => useUnsavedExitGuard(true));
    clickAnchor('/catalogo');
    expect(confirm).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('confirmação recusada cancela a navegação', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderHook(() => useUnsavedExitGuard(true));
    const anchor = document.createElement('a');
    anchor.href = '/catalogo';
    document.body.append(anchor);
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    anchor.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    // Outra consulta na mesma rota não é saída da página.
    const samePage = document.createElement('a');
    // jsdom mantém about:blank como endereço; a origem é ajustada para casar com a página.
    Object.defineProperty(window, 'location', { configurable: true, value: { ...window.location, href: 'http://localhost/catalogo', origin: 'http://localhost', pathname: '/catalogo' } });
    samePage.href = 'http://localhost/catalogo?q=kit';
    document.body.append(samePage);
    const sameEvent = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    samePage.dispatchEvent(sameEvent);
    expect(sameEvent.defaultPrevented).toBe(false);
    samePage.remove();
    anchor.remove();
  });

  it('avisa o navegador ao recarregar', () => {
    renderHook(() => useUnsavedExitGuard(true));
    const event = new Event('beforeunload', { cancelable: true }) as BeforeUnloadEvent;
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});
