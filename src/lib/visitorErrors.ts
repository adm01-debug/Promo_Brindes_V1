/**
 * D29 (docs/decisoes/2026-12-01-decisoes-delegadas.md): o visitante nunca vê
 * mensagem técnica — nem caminho de campo ("items[0].quantity"), nem código
 * cru de banco ("quote_not_found"), nem texto cru do servidor. Esta é a única
 * tabela de tradução por status/código; o servidor (api/*.ts) não muda.
 */

/**
 * Erro de uma RPC ou endpoint do site com código estável, para quem hoje
 * compara `.message` passar a comparar `.code`. `message` cai para `code`
 * quando não há texto próprio — serve só para log/depuração, nunca é
 * mostrado ao visitante diretamente (a tela sempre traduz pelo `.code`).
 */
export class SiteRpcError extends Error {
  readonly code: string;

  constructor(code: string, message?: string) {
    super(message ?? code);
    this.name = 'SiteRpcError';
    this.code = code;
  }
}

/**
 * Casos em que a gravação pode ter dado certo mesmo com erro na resposta:
 * timeout do navegador, `database_unavailable`, resposta 2xx sem protocolo
 * válido, e qualquer 5xx (os nomeados pela decisão — 500, 502, 503 de prazo —
 * e qualquer outro desconhecido). Fica de fora o que tem 5xx mas é recusa
 * conhecida e definitiva (ex.: backend não configurado): nesses a gravação
 * nunca chegou a ser tentada, então reenviar não arrisca duplicar.
 */
const KNOWN_DEFINITIVE_CODES = new Set<string>([
  'backend_not_configured',
  'backend_misconfigured',
  'unsafe_database_target',
  'rate_limit_exceeded',
  'idempotency_conflict',
  'idempotency_key_mismatch',
  'unsupported_contract_version',
  'origin_not_allowed',
  'consent_required',
  'invalid_request',
]);

export function isUncertain(code: string | null | undefined, status: number | undefined): boolean {
  if (code === 'client_timeout' || code === 'database_unavailable' || code === 'invalid_response') return true;
  if (code && KNOWN_DEFINITIVE_CODES.has(code)) return false;
  return typeof status === 'number' && status >= 500;
}

export type VisitorErrorContext = 'quote' | 'contact';

function uncertaintyMessage(context: VisitorErrorContext, customerAccountAvailable: boolean): string {
  if (context === 'contact') {
    return 'O envio demorou mais que o esperado e não sabemos se chegou. Envie de novo nesta mesma aba, sem mudar os dados: se a primeira mensagem chegou, não vamos duplicá-la.';
  }
  return customerAccountAvailable
    ? 'O envio demorou mais que o esperado e não sabemos se chegou. Confira em Meus orçamentos. Se não aparecer, envie de novo nesta mesma aba, sem mudar os dados: não vamos duplicar o pedido.'
    : 'O envio demorou mais que o esperado e não sabemos se chegou. Envie de novo nesta mesma aba, sem mudar os dados: se o primeiro envio chegou, não vamos duplicar o pedido.';
}

// {salvo}: a decisão usa este placeholder para o mesmo aviso que a tela já
// dá em outro lugar — nenhuma frase nova, só o encaixe no texto certo.
function savedNotice(context: VisitorErrorContext): string {
  return context === 'contact' ? 'o que você escreveu continua salvo' : 'sua seleção continua salva';
}

export interface VisitorErrorInput {
  status?: number;
  code?: string | null;
  context: VisitorErrorContext;
  /** Só importa para `context: 'quote'`: existe "Meus orçamentos" para conferir. */
  customerAccountAvailable?: boolean;
}

/**
 * Traduz status+código para o texto que o visitante lê, nos casos que a
 * decisão redefine. Devolve `null` quando o caso não está nesta tabela — a
 * tela usa então o texto que o servidor/`http.ts` já monta (origem não
 * autorizada, 413, consentimento, item duplicado, erro por campo): a
 * decisão pede para esses ficarem como estão.
 */
export function visitorErrorMessage(input: VisitorErrorInput): string | null {
  const { status, code, context } = input;
  const customerAccountAvailable = input.customerAccountAvailable ?? false;

  if (status === 429) return 'Muitas tentativas seguidas. Aguarde até 15 minutos e tente de novo.';

  if (code === 'idempotency_conflict') {
    // Sem texto próprio da decisão para o contato (ela só cobre o orçamento,
    // com "Meus orçamentos"); contato cai no texto de falha nossa abaixo.
    if (context === 'quote') {
      return customerAccountAvailable
        ? 'Já existe um envio anterior desta seleção com dados diferentes. Confira se ele chegou em Meus orçamentos; para mandar esta versão também, clique em Solicitar orçamento de novo.'
        : 'Para mandar esta versão, clique em Solicitar orçamento de novo.';
    }
  }

  if (
    code === 'idempotency_key_mismatch'
    || code === 'unsupported_contract_version'
    || status === 405
    || status === 415
    || (status === 400 && code === 'invalid_request')
    || (context === 'contact' && code === 'idempotency_conflict')
  ) {
    return `Não conseguimos enviar por uma falha nossa. Tente de novo em alguns minutos; ${savedNotice(context)}.`;
  }

  if (code === 'backend_not_configured' || code === 'backend_misconfigured' || code === 'unsafe_database_target') {
    return `O envio pelo site está indisponível no momento. Fale com a gente pelo WhatsApp ou telefone; ${savedNotice(context)}.`;
  }

  if (code === 'client_network_error') {
    return `Não conseguimos conectar. Verifique sua internet e tente de novo; ${savedNotice(context)}.`;
  }

  if (isUncertain(code, status)) return uncertaintyMessage(context, customerAccountAvailable);

  return null;
}

const ATTACHMENT_AND_PROPOSAL_MESSAGES: Record<string, string> = {
  invalid_briefing_asset: 'Não conseguimos identificar este arquivo. Recarregue a página e tente de novo.',
  briefing_asset_not_found: 'Este arquivo não está mais disponível. Envie de novo.',
  invalid_proposal: 'Não conseguimos abrir esta proposta. Recarregue a página e tente de novo.',
  proposal_not_found: 'Esta proposta não está mais disponível. Fale com a gente para receber a versão atual.',
};

/**
 * Anexos e proposta: tradução só no cliente (servidor não muda). `code`
 * desconhecido cai no texto genérico do próprio chamador.
 */
export function attachmentOrProposalErrorMessage(code: string | null | undefined, fallback: string): string {
  return (code && ATTACHMENT_AND_PROPOSAL_MESSAGES[code]) || fallback;
}
