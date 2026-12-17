// Z-238: o estado que a pessoa montou sem conta (seleção, nome, briefing, quiz,
// rascunho de kit) mora no navegador. No primeiro login ele vira dado da conta —
// sem apagar o que já estava lá e sem duplicar a seleção se o login acontecer
// outra vez. Depois do envio, o local só é limpo quando o servidor confirmou.
import { normalizeCampaignBrief } from './campaignBrief';
import { getLocal, removeLocal } from './localStore';
import { STORAGE_KEYS } from './storageKeys';

export interface LocalStateEnvelope {
  /** Seleção (itens do carrinho) que existia no aparelho. */
  items: number;
  /** Título da campanha dado pelo visitante, quando havia. */
  title: string | null;
}

function parseJson(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as unknown;
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

/** Lê o estado local sem enviar nada: a tela de login mostra o que será importado. */
export function peekLocalState(): LocalStateEnvelope {
  const selection = parseJson(getLocal(STORAGE_KEYS.quoteSelection.name));
  const items = Array.isArray(selection?.items) ? selection.items.length : 0;
  const title = typeof selection?.selectionTitle === 'string' && selection.selectionTitle.trim() ? selection.selectionTitle.trim() : null;
  return { items, title };
}

export function hasLocalState(): boolean {
  const snapshot = peekLocalState();
  if (snapshot.items > 0 || snapshot.title) return true;
  return Boolean(
    getLocal(STORAGE_KEYS.quizAnswers.name)
    || getLocal(STORAGE_KEYS.quoteDraft.name)
    || getLocal(STORAGE_KEYS.kitDraft.name),
  );
}

export function localCampaignBrief(): ReturnType<typeof normalizeCampaignBrief> {
  const selection = parseJson(getLocal(STORAGE_KEYS.quoteSelection.name));
  return normalizeCampaignBrief(selection?.campaign);
}

/**
 * Limpa o navegador depois que a conta confirmou o estado. O rascunho de
 * orçamento (`quoteDraft`) e o de kit (`kitDraft`) são do formulário em
 * andamento e continuam onde estão; só sai o que já virou dado da conta.
 */
export function clearImportedLocalState(): void {
  removeLocal(STORAGE_KEYS.quoteSelection.name);
  removeLocal(STORAGE_KEYS.quizAnswers.name);
}
