import { useEffect } from 'react';

/**
 * N-043: enquanto existe sobreposição aberta, o conteúdo de fundo fica `inert`.
 *
 * A armadilha de foco só cobria a tecla de tabulação; o leitor de tela continuava
 * lendo e alcançando o que o visitante não consegue usar. `inert` tira da árvore de
 * acessibilidade e do foco tudo o que não é a camada do topo, sem esconder
 * visualmente e sem quebrar o `aria-modal` das sobreposições.
 *
 * Quem abre a camada avisa por aqui; o cabeçalho, o conteúdo e o rodapé voltam a
 * ser alcançáveis quando a última camada fecha.
 */
const BACKGROUND_SELECTOR = 'header, main, footer';

let openLayers = 0;

function sync(): void {
  document.querySelectorAll<HTMLElement>(BACKGROUND_SELECTOR).forEach((element) => {
    element.inert = openLayers > 0;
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

