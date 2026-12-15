import { useEffect, useRef, type RefObject } from 'react';
import { restoreFocus } from './overlayDismiss';
import { lockBodyScroll } from './scrollLock';

/**
 * N-032: uma única implementação do papel de diálogo modal — trava de rolagem,
 * tecla de escape, armadilha de foco e devolução de foco. Antes, cada
 * sobreposição (painel de seleção, menu do celular, filtros, confirmações das
 * seleções salvas e da seleção compartilhada) repetia as mesmas ~35 linhas com
 * pequenas diferenças; qualquer correção de foco precisava ser feita cinco vezes.
 *
 * Fica em `lib`, e não em `components`, porque o estado do painel de filtros do
 * catálogo mora em `useCatalogPageState` (também `lib`) — um componente não pode
 * ser importado por um hook sem inverter as camadas.
 *
 * O que continua fora do hook, porque é específico de cada tela: o histórico
 * (`useOverlayHistory`), o clique no fundo (`backdropDismissProps`), a
 * instrumentação de abertura/fechamento e o conteúdo do diálogo.
 */
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

export interface DialogLayerOptions {
  /** A camada está na tela. */
  open: boolean;
  /** Elemento que declara `role="dialog"`. */
  layerRef: RefObject<HTMLElement | null>;
  /** Escape pressionado: quem chama decide como fechar (e por qual via). */
  onEscape: () => void;
  /** Onde pôr o foco ao abrir. Sem isto, vai para o primeiro focável da camada. */
  focusOnOpen?: () => void;
  /** Seletor próprio de focáveis. */
  focusable?: string;
  /** Ignora focáveis escondidos (`offsetParent` nulo). */
  visibleOnly?: boolean;
  /** Devolução de foco ao fechar. Sem isto, volta ao gatilho registrado ao abrir. */
  onClosedFocus?: () => void;
  /**
   * `inside` devolve o foco só quando ele ainda está na camada ou caiu no
   * `body`: numa troca de rota o cleanup roda depois que a página nova já está
   * na tela e não pode tirar o foco de quem já começou a digitar nela.
   */
  restoreWhen?: 'always' | 'inside';
  /** Camada de baixo: outra sobreposição está aberta por cima e cuida do teclado. */
  suspended?: () => boolean;
  /**
   * Muda quando a camada por cima muda (ex.: confirmação → conflito). O papel de
   * diálogo é remontado nessa troca, para a armadilha e o foco seguirem o novo
   * diálogo, como quando cada sobreposição tinha o próprio efeito.
   */
  layerKey?: string;
}

export function useDialogLayer(options: DialogLayerOptions): void {
  const { open, layerKey } = options;
  const latest = useRef(options);
  latest.current = options;

  useEffect(() => {
    if (!open) return;
    const current = latest.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    const releaseScroll = lockBodyScroll();
    const focusFrame = current.focusOnOpen ? 0 : window.requestAnimationFrame(() => {
      const target = current.layerRef.current?.querySelector<HTMLElement>(current.focusable ?? FOCUSABLE);
      target?.focus();
    });
    current.focusOnOpen?.();

    const onKeyDown = (event: KeyboardEvent) => {
      if (latest.current.suspended?.()) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        latest.current.onEscape();
        return;
      }
      if (event.key !== 'Tab') return;
      const layer = latest.current.layerRef.current;
      if (!layer) return;
      const focusable = Array.from(layer.querySelectorAll<HTMLElement>(latest.current.focusable ?? FOCUSABLE))
        .filter((element) => !latest.current.visibleOnly || element.offsetParent !== null);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      releaseScroll();
      window.removeEventListener('keydown', onKeyDown);
      const cleanup = latest.current;
      if (cleanup.onClosedFocus) { cleanup.onClosedFocus(); return; }
      if (cleanup.restoreWhen === 'inside') {
        const active = document.activeElement;
        if (!active || active === document.body || cleanup.layerRef.current?.contains(active)) restoreFocus(previousFocus);
        return;
      }
      restoreFocus(previousFocus);
    };
  }, [open, layerKey]);
}
