import { useEffect, useRef } from 'react';

/** N-047: evita perder o que já foi digitado no recarregamento, no fechamento da aba e na navegação interna. */
const message = 'Você tem dados não enviados. Quer sair e descartar o que digitou?';

export function useUnsavedExitGuard(dirty: boolean) {
  // Espelha o estado para os ouvintes não se remontarem a cada mudança.
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = message;
      return message;
    };
    const onDocumentClick = (event: MouseEvent) => {
      // N-015: `defaultPrevented` não entra nesta condição. O react-router em
      // modo dados cancela o clique antes da fase de bolha, e a guarda pulava a
      // ida ao briefing e a volta dele — o rascunho saía sem aviso. Origem e
      // rota iguais, abaixo, já descartam o clique que não muda de página.
      if (!dirtyRef.current || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return;
      const destination = new URL(anchor.href, window.location.href);
      if (destination.origin !== window.location.origin || destination.pathname === window.location.pathname) return;
      // Um `confirm()` nativo bloqueia a página, como o `beforeunload`.
      if (!window.confirm(message)) event.preventDefault();
    };
    const onPopState = () => {
      if (!dirtyRef.current || window.confirm(message)) return;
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
  }, []);
}
