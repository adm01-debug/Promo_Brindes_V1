/**
 * Z-267 · Faixas fechadas do pedido de ideia
 *
 * O visitante escolhe entre poucas faixas de verba, quantidade e público, e o
 * pedido viaja com a faixa, nunca com o valor exato. Duas razões: o modelo não
 * recebe número de preço (ZD-03) e o evento `idea_request` não guarda dado
 * financeiro do visitante.
 *
 * O texto livre é a única parte aberta; ele é limitado e vai inteiro só para o
 * gerador — o log e o evento levam apenas a faixa.
 */

export const IDEA_TEXT_LIMIT = 600;

export interface IdeaBand<Value extends string> {
  readonly value: Value;
  readonly label: string;
}

export const IDEA_BUDGET_BANDS = [
  { value: 'ate-2-mil', label: 'Até R$ 2 mil' },
  { value: '2-a-10-mil', label: 'R$ 2 mil a 10 mil' },
  { value: '10-a-30-mil', label: 'R$ 10 mil a 30 mil' },
  { value: 'acima-30-mil', label: 'Acima de R$ 30 mil' },
  { value: 'a-definir', label: 'Ainda não sei' },
] as const satisfies readonly IdeaBand<string>[];
export type IdeaBudgetBand = (typeof IDEA_BUDGET_BANDS)[number]['value'];

export const IDEA_QUANTITY_BANDS = [
  { value: 'ate-50', label: 'Até 50 peças' },
  { value: '51-200', label: '51 a 200 peças' },
  { value: '201-500', label: '201 a 500 peças' },
  { value: '501-2-mil', label: '501 a 2 mil peças' },
  { value: 'acima-2-mil', label: 'Mais de 2 mil peças' },
  { value: 'a-definir', label: 'Ainda não sei' },
] as const satisfies readonly IdeaBand<string>[];
export type IdeaQuantityBand = (typeof IDEA_QUANTITY_BANDS)[number]['value'];

export const IDEA_AUDIENCES = [
  { value: 'colaboradores', label: 'Colaboradores' },
  { value: 'clientes', label: 'Clientes' },
  { value: 'lideranca', label: 'Liderança' },
  { value: 'parceiros', label: 'Parceiros' },
  { value: 'publico-evento', label: 'Público de evento' },
  { value: 'a-definir', label: 'Ainda não sei' },
] as const satisfies readonly IdeaBand<string>[];
export type IdeaAudience = (typeof IDEA_AUDIENCES)[number]['value'];

export const IDEA_DEADLINE_BANDS = [
  { value: 'ate-15-dias', label: 'Até 15 dias' },
  { value: 'ate-1-mes', label: 'Até 1 mês' },
  { value: '1-a-3-meses', label: '1 a 3 meses' },
  { value: 'acima-3-meses', label: 'Mais de 3 meses' },
  { value: 'a-definir', label: 'Sem data definida' },
] as const satisfies readonly IdeaBand<string>[];
export type IdeaDeadlineBand = (typeof IDEA_DEADLINE_BANDS)[number]['value'];

/** De onde o pedido partiu; entra no evento para medir a ponte com quiz e baralho. */
export const IDEA_ORIGINS = ['pagina', 'quiz', 'swipe', 'dica'] as const;
export type IdeaOrigin = (typeof IDEA_ORIGINS)[number];

export const IDEA_OPENING =
  'Conta o que a campanha precisa fazer acontecer, com as palavras do seu dia, e eu devolvo três caminhos para levar à reunião.';

/** Texto da espera (J06): a tela pode cancelar e a frase diz quanto tempo. */
export const IDEA_THINKING_MESSAGE = 'Pensando, leva uns 10 segundos. Dá para cancelar se quiser reformular.';

export const IDEA_EMPTY_MESSAGE =
  'Não achei caminho que honre o seu pedido com o catálogo de agora. Tente contar por outro ângulo ou monte a sua seleção no catálogo.';

/** Z-269: caminho reprovado duas vezes volta só com o dado do código. */
export const IDEA_GUARDED_NOTE = 'Este caminho voltou só com o conteúdo confirmado do catálogo.';

export const IDEA_AI_LABEL = 'Gerado com IA, revisado pelas regras do site.';

export function bandLabel<Value extends string>(bands: readonly IdeaBand<Value>[], value: Value): string {
  return bands.find((band) => band.value === value)?.label ?? value;
}

/** Faixa em rótulo curto para pedido de quem chega pelo quiz ou pelo baralho. */
export function budgetBandFromScale(scale: string | undefined): IdeaBudgetBand {
  switch (scale) {
    case 'ate-50': return 'ate-2-mil';
    case '51-200': return '2-a-10-mil';
    case '201-500': return '10-a-30-mil';
    case '500-mais': return 'acima-30-mil';
    default: return 'a-definir';
  }
}

export function quantityBandFromScale(scale: string | undefined): IdeaQuantityBand {
  switch (scale) {
    case 'ate-50': return 'ate-50';
    case '51-200': return '51-200';
    case '201-500': return '201-500';
    // A escala do quiz é aberta ("500+"), então a faixa fechada seguinte
    // (501 a 2 mil) é a que a contém — `acima-2-mil` excluiria 500 a 2 mil.
    case '500-mais': return '501-2-mil';
    default: return 'a-definir';
  }
}
