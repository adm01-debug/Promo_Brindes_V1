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
    window.addEventListener('popstate', handlePop);

    return () => {
      window.removeEventListener('popstate', handlePop);
      // Desmontou com a sobreposição aberta (troca de rota, fechamento por
      // botão/escape/clique fora): desfaz a entrada empilhada. `history.back()`
      // gera um popstate que já não tem ouvinte, por isso é seguro.
      if (markerRef.current !== null) {
        markerRef.current = null;
        window.history.back();
      }
    };
  }, [open]);
}
