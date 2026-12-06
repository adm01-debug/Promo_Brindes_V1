import { useEffect } from 'react';

/**
 * N-047: confirmação antes de perder o que já foi digitado. Cobre o recarregamento
 * ou fechamento da aba (evento do navegador, sem texto próprio) e a navegação
 * interna feita por link ou pelo histórico, quando o conteúdo ainda não foi enviado.
 */
export const UNSAVED_EXIT_MESSAGE = 'Você tem dados não enviados. Quer sair e descartar o que digitou?';

export function isLeavingPath(from: string, to: string): boolean {
  return from !== to;
}

export function useUnsavedExitGuard(dirty: boolean, message = UNSAVED_EXIT_MESSAGE) {
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = message;
      return message;
    };
    const onDocumentClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return;
      const destination = new URL(anchor.href, window.location.href);
      if (destination.origin !== window.location.origin || !isLeavingPath(window.location.pathname, destination.pathname)) return;
      if (!window.confirm(message)) event.preventDefault();
    };
    const onPopState = () => {
      if (window.confirm(message)) return;
      // Recusou: refaz o avanço que o histórico acabou de desfazer.
      window.history.go(1);
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onDocumentClick, true);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onDocumentClick, true);
      window.removeEventListener('popstate', onPopState);
    };
  }, [dirty, message]);
}
