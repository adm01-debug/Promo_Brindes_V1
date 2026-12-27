// N-075: páginas que ainda estão baixando. A barra de progresso só existe
// enquanto há uma; a troca de rota em si não serve de sinal, porque o roteador
// só publica o novo endereço quando a página já está pronta.
let pending = 0;
const listeners = new Set<(loading: boolean) => void>();

function notify() {
  listeners.forEach((listener) => listener(pending > 0));
}

export function trackRouteLoad<T>(load: Promise<T>): Promise<T> {
  pending += 1;
  notify();
  return load.finally(() => {
    pending -= 1;
    notify();
  });
}

export function subscribeRouteLoad(listener: (loading: boolean) => void): () => void {
  listeners.add(listener);
  listener(pending > 0);
  return () => { listeners.delete(listener); };
}
