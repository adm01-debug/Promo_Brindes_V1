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

  it('clique que outra camada já cancelou ainda pede confirmação (N-015)', () => {
    // O react-router em modo dados cancela o clique antes de a guarda vê-lo.
    // A guarda lia "já cancelado" como "já tratado" e deixava o rascunho sair
    // sem aviso ao voltar do briefing.
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderHook(() => useUnsavedExitGuard(true));
    // jsdom mantém about:blank como endereço; a origem é ajustada para casar com a página.
    Object.defineProperty(window, 'location', { configurable: true, value: { ...window.location, href: 'http://localhost/catalogo', origin: 'http://localhost', pathname: '/catalogo' } });
    const anchor = document.createElement('a');
    // jsdom resolve âncoras relativas pelo `baseURI`, que continua :3000.
    anchor.href = 'http://localhost/produto/mochila';
    document.body.append(anchor);
    // Captura no documento: roda antes da guarda, que escuta na fase de bolha.
    const routerCancels = (event: MouseEvent) => event.preventDefault();
    document.addEventListener('click', routerCancels, true);
    anchor.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
    document.removeEventListener('click', routerCancels, true);
    anchor.remove();
    expect(confirm).toHaveBeenCalledTimes(1);
  });

  it('avisa o navegador ao recarregar', () => {
    renderHook(() => useUnsavedExitGuard(true));
    const event = new Event('beforeunload', { cancelable: true }) as BeforeUnloadEvent;
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});
