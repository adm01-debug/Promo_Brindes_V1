import { clearQuoteDraft } from './quoteDraft';
import { clearSubmissionAttempt } from './http';
import { clearQuoteRepeat } from './quoteRepeat';
import { clearContactDraft } from './contactDraft';
import { STORAGE_KEYS } from './storageKeys';
import { clearLocalPrefix } from './localStore';
import { clearFeedAffinityProfile } from './feedRanking';
import { forgetSoundOptIn } from './soundSession';
import { clearFeedViews } from './feedViews';

const QUOTE_ATTEMPT_STORAGE_KEY = STORAGE_KEYS.quoteAttempt.name;
const CONTACT_ATTEMPT_STORAGE_KEY = STORAGE_KEYS.contactAttempt.name;

/**
 * Contrato único de limpeza de dados pessoais ao trocar de titular (login,
 * logout ou troca de conta, em qualquer aba). Cobre o lado do storage; o lado
 * do estado React (contact, briefing, errors, etc. do QuotePage) é resetado
 * separadamente por quem consome CustomerAuthContext.identityEpoch, pois
 * setState só pode ser chamado de dentro do componente dono do estado.
 *
 * Sempre que um novo campo pessoal for adicionado ao rascunho de orçamento ou
 * à tentativa de envio, ele precisa ser contemplado aqui OU no efeito de reset
 * que reage a identityEpoch — os dois lados deste contrato mudam juntos.
 *
 * A seleção de produtos (carrinho) é preservada deliberadamente: pertence ao
 * navegador, não ao titular da conta.
 */
export function clearPersonalQuoteStorage(): void {
  // Z-013: dados do titular saem primeiro por chave explícita; a varredura do
  // prefixo `pb:` fica por último, para que nada que ela alcance seja pulado
  // caso um dia uma chave pessoal passe a viver no localStore.
  clearFeedAffinityProfile();
  clearLocalPrefix();
  // Z-071: a memoria de "ja pedi som" tambem e do titular, nao do navegador.
  forgetSoundOptIn();
  clearQuoteDraft();
  clearSubmissionAttempt(QUOTE_ATTEMPT_STORAGE_KEY);
  clearQuoteRepeat();
  // E-171: chaves que existiam no navegador e esta rotina não alcançava.
  clearContactDraft();
  clearSubmissionAttempt(CONTACT_ATTEMPT_STORAGE_KEY);
  // Z-075: a mem?ria de itens j? vistos ? comportamento do titular.
  clearFeedViews();
}
