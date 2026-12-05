import { useEffect, useRef } from 'react';

/**
 * N-029 — prende uma sobreposição ao histórico do navegador.
 *
 * No celular o gesto de voltar é o controle mais usado para fechar um painel.
 * Sem entrada no histórico, esse gesto sai da página e a pessoa perde o
 * contexto que estava lendo — no meio da decisão de compra. O painel de datas
 * comemorativas já resolvia isso vivendo na URL; este hook dá o mesmo
 * comportamento às sobreposições que continuam em estado de componente.
 *
 * Contrato:
 * - ao abrir, empilha uma entrada própria;
 * - o retorno do histórico fecha a sobreposição em vez de navegar;
 * - fechar pelo botão, pela tecla de escape ou pelo clique fora consome a
 *   entrada, para o histórico não acumular passos que não fazem nada.
 *
 * O fechamento pedido pelo histórico não chama `onClose` de volta: quem
 * controla o estado é o chamador, e uma segunda chamada só causaria um
 * fechamento redundante.
 */
export function useOverlayHistory(open: boolean, onClose: () => void): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  // Marcador da entrada empilhada. `null` = sobreposição aberta sem entrada
  // própria (o histórico não mudou de estado depois que ela abriu).
  const markerRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const marker = `overlay-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    markerRef.current = marker;
    window.history.pushState({ ...window.history.state, promoOverlay: marker }, '');

    const handlePop = () => {
      // O navegador já removeu a entrada: só resta fechar a sobreposição.
      markerRef.current = null;
      onCloseRef.current();
    };
    // A entrada empilhada por este efeito ainda está no histórico. `history.back()`
    // é assíncrono, então a saída do efeito só desempilha; o `popstate` que ele
    // dispara é reconhecido pelo marcador e ignorado, em vez de fechar a próxima
    // sobreposição que a pessoa já abriu.
    window.addEventListener('popstate', handlePop);

    return () => {
      window.removeEventListener('popstate', handlePop);
      // Desmontou com a sobreposição aberta (troca de rota, fechamento por
      // botão/escape/clique fora): desfaz a entrada empilhada sem mexer na
      // posição atual. `history.back()` aqui é assíncrono e atropelaria uma
      // navegação feita logo depois (sair do produto rumo ao briefing), então
      // só a posição vizinha é apagada.
      if (markerRef.current !== null) {
        markerRef.current = null;
        try {
          window.history.replaceState(null, '');
        } catch {
          // Ambiente sem history (teste/SSR): nada a desempilhar.
        }
      }
    };
  }, [open]);
}
