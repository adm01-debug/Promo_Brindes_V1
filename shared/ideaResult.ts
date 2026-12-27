/**
 * Z-267/Z-270 · contrato do resultado de `api/ideas.ts`.
 *
 * O formulário da tela e o endpoint compartilham estes tipos: o que o visitante
 * vê no cartão é exatamente o que a função devolveu, sem tradução no meio.
 * Preço não existe aqui por decisão (ZD-03): quem responde valor é o orçamento.
 */
import { IDEA_AUDIENCES, IDEA_BUDGET_BANDS, IDEA_DEADLINE_BANDS, IDEA_ORIGINS, IDEA_QUANTITY_BANDS, type IdeaAudience, type IdeaBudgetBand, type IdeaDeadlineBand, type IdeaOrigin, type IdeaQuantityBand } from './ideaBands.js';

export interface IdeaRequest {
  texto: string;
  verba: IdeaBudgetBand;
  quantidade: IdeaQuantityBand;
  publico: IdeaAudience;
  prazo?: IdeaDeadlineBand;
  origem: IdeaOrigin;
}

/**
 * O caminho que a função devolve é o `IdeaPath` composto no servidor; a única
 * diferença é que o SKU chega ao navegador com nome e link para a ficha.
 */
export interface IdeaPathSku {
  sku: string;
  nome: string;
  slug: string | null;
}

export interface IdeaPath {
  nome: string;
  ideia: string;
  mecanica: string;
  tecnica: { id: string; nome: string } | null;
  skus: readonly string[];
  /** Nome e link de cada SKU do caminho, na mesma ordem de `skus`. */
  itens?: IdeaPathSku[];
  minimoUnidades: number | null;
  prazoDiasUteis: { minimo: number; maximo: number } | null;
  reuniao: string;
  /** Z-269: o guard de persuasão reescreveu este caminho antes de responder. */
  ajustado?: boolean;
  /** Z-269: reprovado duas vezes — o caminho volta só com dado do código. */
  semTexto?: boolean;
}

export interface IdeaResponse {
  caminhos: IdeaPath[];
  faixas: { verba: string; quantidade: string };
  semTexto: boolean;
  /** Número de frases que o guard removeu; a tela só usa para o rodapé. */
  descartado: number;
}

/**
 * Z-275 · texto aprovado do teto diário. Fica aqui para a tela e a função
 * dizerem a mesma frase; `api/ideas.ts` reexporta como `IDEA_CLOSED_MESSAGE`.
 */
export const IDEAS_CLOSED_MESSAGE = 'Hoje o limite de ideias acabou; amanhã volta. Enquanto isso, o catálogo e o quiz de campanha continuam abertos.';

/** O quiz só existe com a flag ligada (`shared/flagRoutes.ts`); sem ele, a frase não o promete. */
export function ideasClosedMessage(quizAberto: boolean): string {
  return quizAberto ? IDEAS_CLOSED_MESSAGE : 'Hoje o limite de ideias acabou; amanhã volta. Enquanto isso, o catálogo continua aberto.';
}

/** O navegador da pessoa não é lugar de prometer: número vai com a ressalva. */
export const IDEA_PRICE_NOTE = 'O valor do caminho escolhido é confirmado no atendimento — aqui não há preço nem estoque prometidos.';

function isBand<T extends string>(list: readonly { value: T }[], value: unknown): value is T {
  return typeof value === 'string' && list.some((item) => item.value === value);
}

function isListItem<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && list.some((item) => item === value);
}

/**
 * Leitura tolerante da resposta: o servidor é a fonte, mas uma resposta velha em
 * cache ou um deploy parcial não podem quebrar a tela. Devolve `null` quando não
 * há caminho algum para mostrar (a tela então mostra o estado vazio honesto).
 */
export function parseIdeaResponse(value: unknown): IdeaResponse | null {
  if (!value || typeof value !== 'object') return null;
  const body = value as Record<string, unknown>;
  if (!Array.isArray(body.caminhos)) return null;
  const caminhos = body.caminhos.filter((entry): entry is IdeaPath => {
    if (!entry || typeof entry !== 'object') return false;
    const path = entry as Record<string, unknown>;
    return typeof path.nome === 'string' && typeof path.ideia === 'string' && Array.isArray(path.skus);
  });
  const faixas = (body.faixas ?? {}) as Record<string, unknown>;
  return {
    caminhos,
    faixas: { verba: typeof faixas.verba === 'string' ? faixas.verba : '', quantidade: typeof faixas.quantidade === 'string' ? faixas.quantidade : '' },
    semTexto: body.semTexto === true,
    descartado: typeof body.descartado === 'number' && body.descartado > 0 ? body.descartado : 0,
  };
}

/** Valida o corpo do pedido no navegador antes de gastar uma chamada de IA. */
export function ideaRequestError(input: Partial<IdeaRequest>): string | null {
  const texto = (input.texto ?? '').trim();
  if (texto.length < 12) return 'Escreva um pouco mais: doze caracteres dão conta de contar o que você tem em mente.';
  if (texto.length > 600) return 'O pedido cabe em 600 caracteres. Resuma um pouco — o que importa é a ideia.';
  if (input.verba && !isBand(IDEA_BUDGET_BANDS, input.verba)) return 'Escolha uma faixa de verba da lista.';
  if (input.quantidade && !isBand(IDEA_QUANTITY_BANDS, input.quantidade)) return 'Escolha uma faixa de quantidade da lista.';
  if (input.publico && !isBand(IDEA_AUDIENCES, input.publico)) return 'Escolha para quem é a campanha da lista.';
  if (input.prazo && !isBand(IDEA_DEADLINE_BANDS, input.prazo)) return 'Escolha um prazo da lista.';
  if (input.origem && !isListItem(IDEA_ORIGINS, input.origem)) return 'Origem desconhecida para este pedido.';
  return null;
}
