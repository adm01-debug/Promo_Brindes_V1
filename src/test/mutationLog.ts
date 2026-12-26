/**
 * E-102: em teste não há leitor de tela, então a prova de que a região viva é
 * anunciada está na ordem das mutações do DOM — a região entra primeiro e o
 * texto entra depois, dentro dela. Se o componente voltar a renderizar a
 * mensagem no mesmo commit em que monta a região, não existe mutação posterior
 * dentro dela e `textoEntrouDepoisDaRegiao` reprova.
 */
export function observarMutacoes(): () => MutationRecord[] {
  const registros: MutationRecord[] = [];
  const observer = new MutationObserver((lote) => registros.push(...lote));
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  return () => {
    // `takeRecords` pega o que ainda não foi entregue ao callback (a fila é
    // esvaziada numa microtarefa, que pode não ter rodado até aqui).
    registros.push(...observer.takeRecords());
    observer.disconnect();
    return registros;
  };
}

export function textoEntrouDepoisDaRegiao(registros: MutationRecord[], regiao: Element | null): boolean {
  if (!regiao) return false;
  const entrada = registros.findIndex((registro) =>
    Array.from(registro.addedNodes).some((node) => node === regiao || (node instanceof Element && node.contains(regiao))),
  );
  if (entrada < 0) return false;
  return registros.some(
    (registro, indice) => indice > entrada && (registro.target === regiao || registro.target.parentNode === regiao),
  );
}
