import { useEffect } from 'react';

/**
 * N-043: enquanto existe sobreposição aberta, o conteúdo de fundo fica `inert`.
 *
 * A armadilha de foco só cobria a tecla de tabulação; o leitor de tela continuava
 * lendo e alcançando o que o visitante não consegue usar. `inert` tira da árvore de
 * acessibilidade e do foco tudo o que não é a camada do topo, sem esconder
 * visualmente e sem quebrar o `aria-modal` das sobreposições.
 *
 * Quem abre a camada avisa por aqui; o conteúdo de fundo volta a ser alcançável
 * quando a última camada fecha.
 */
// O cabeçalho também carrega o botão que abre o menu, e `inert` desce a árvore:
// bloquear o marco inteiro tirava o foco de quem acabara de abrir a camada. O
// `skip-link`, que vive fora dos marcos, era o primeiro focável alcançável por
// cima do menu.
const BACKGROUND_SELECTOR = 'header, main, footer';
const SKIP_LINK_SELECTOR = '.skip-link';

let openLayers = 0;

// O cabeçalho hospeda o menu móvel e o conteúdo hospeda o filtro: bloquear o
// marco inteiro tirava a própria camada da árvore de acessibilidade.
const LAYER_SELECTOR = '[aria-modal="true"]';

function sync(): void {
  const backgrounds = Array.from(document.querySelectorAll<HTMLElement>(BACKGROUND_SELECTOR));
  backgrounds.forEach((element) => {
    element.inert = openLayers > 0 && !element.querySelector(LAYER_SELECTOR);
  });
  document.querySelectorAll<HTMLElement>(SKIP_LINK_SELECTOR).forEach((link) => {
    link.inert = openLayers > 0;
  });
}

export function useBackgroundInert(open: boolean): void {
  useEffect(() => {
    if (!open) return;
    openLayers += 1;
    sync();
    return () => {
      openLayers -= 1;
      sync();
    };
  }, [open]);
}

