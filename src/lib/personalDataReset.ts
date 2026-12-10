import { clearQuoteDraft } from './quoteDraft';
import { clearSubmissionAttempt } from './http';
import { clearQuoteRepeat } from './quoteRepeat';
import { clearContactDraft } from './contactDraft';
import { STORAGE_KEYS } from './storageKeys';
import { clearReturning } from './session';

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
  clearQuoteDraft();
  clearSubmissionAttempt(QUOTE_ATTEMPT_STORAGE_KEY);
  clearQuoteRepeat();
  // E-171: chaves que existiam no navegador e esta rotina não alcançava.
  clearContactDraft();
  clearSubmissionAttempt(CONTACT_ATTEMPT_STORAGE_KEY);
  // E-171: chaves que existiam no navegador e esta rotina não alcançava.
  // Z-019: o `clearLocalPrefix()` inteiro apagaria a seleção de produtos, que o
  // contrato acima preserva de propósito; só a marca de retorno sai.
  clearReturning();
}
