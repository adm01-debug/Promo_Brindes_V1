/**
 * Diz ao site de quem são os links criados neste navegador, para que o pedido de apagamento
 * da pessoa alcance o que ela escreveu neles (recado da caixa, nome do kit, marca).
 *
 * A prova de posse é a chave de gestão guardada aqui ao criar o link. Tudo é melhor esforço:
 * falhar não atrapalha o envio do pedido, a entrada na conta nem o compartilhamento.
 */
import { managedSharedSelectionToken, managedSharedSelectionTokens } from './sharedSelection';
import { runSiteRpc } from './siteRpc';
// Fixo de propósito: o SDK já está na entrada, e importá-lo sob demanda daqui o separaria dela.
import { siteSupabase } from './siteSupabase';

const MAX_LINKS = 50;
const TIMEOUT_MS = 5_000;

function managedLinks(): Array<{ token: string; managementToken: string }> {
  return managedSharedSelectionTokens().flatMap((token) => {
    const managementToken = managedSharedSelectionToken(token);
    return managementToken ? [{ token, managementToken }] : [];
  }).slice(0, MAX_LINKS);
}

/** Quem não tem conta: o pedido ou contato que acabou de ser aceito diz quem é. */
export async function linkSelectionsToRequest(requestId: string | undefined, clientRequestId: string): Promise<void> {
  const links = managedLinks();
  if (!requestId || !links.length) return;
  try {
    await fetch('/api/shared-selections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ action: 'link-request', requestId, clientRequestId, links }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      // A tela muda logo depois do envio; sem isto o navegador cancelaria a chamada.
      keepalive: true,
    });
  } catch { /* melhor esforço */ }
}

/** Quem está na conta. */
export async function linkSelectionsToAccount(): Promise<void> {
  const links = managedLinks();
  if (!links.length) return;
  try {
    if (!siteSupabase) return;
    const { data } = await siteSupabase.auth.getSession();
    if (!data.session) return;
    await runSiteRpc(siteSupabase.rpc('link_my_shared_selections', { p_links: links }), { timeoutMs: TIMEOUT_MS });
  } catch { /* melhor esforço */ }
}
