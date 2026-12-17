import type { AiAgentKey } from './aiProvider.js';

/**
 * Z-291 · O agente de busca não é um agente novo no Fator X
 *
 * Criar agente lá é configuração do dono. A busca usa o mesmo agente de ideias,
 * porque a persona já é a de alguém da Promo que conhece o catálogo — e a
 * instrução da busca manda responder em JSON curto, que é o formato que o
 * site espera. Trocar depois é configurar `FATORX_AGENT_BUSCA` e apontar aqui.
 */
export function searchIntentAgent(env: Record<string, string | undefined> = process.env): AiAgentKey {
  return ((env.FATORX_AGENT_BUSCA ?? '').trim() ? 'busca' : 'ideias') as AiAgentKey;
}
