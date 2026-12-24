/**
 * Z-155: a verba do quiz vira n?mero. As faixas da Z-087 s?o de pre?o por
 * pessoa; o alcance (CAMPAIGN_SCALES) diz quantas pessoas recebem.
 *
 * Regras do plano que valem aqui:
 * - C13: verba baixa nunca bloqueia a pessoa; vira uma frase que mostra o caminho.
 * - ZD-03: s? existe pre?o em faixa. Nada de valor exato inventado.
 * - Alcance "no total da a??o" divide a verba pelo n?mero de pessoas.
 */
import type { CampaignScale, QuoteBriefingDetails } from '../types';

export type BudgetRange = NonNullable<QuoteBriefingDetails['budgetRange']>;
export type BudgetScope = NonNullable<QuoteBriefingDetails['budgetScope']>;

/** Teto em reais por pessoa. `acima-200` e `a-definir` n?o t?m teto fechado. */
const BUDGET_CEILING: Record<Exclude<BudgetRange, 'a-definir'>, number | null> = {
  'ate-25': 25,
  '26-50': 50,
  '51-100': 100,
  '101-200': 200,
  'acima-200': null,
};

/** Quantas pessoas cada faixa de alcance representa. */
const SCALE_PEOPLE: Record<CampaignScale, number> = {
  'ate-50': 50,
  '51-200': 200,
  '201-500': 500,
  '500-mais': 500,
};

const SCALE_LABEL: Record<CampaignScale, string> = {
  'ate-50': 'at? 50',
  '51-200': '51?200',
  '201-500': '201?500',
  '500-mais': 'mais de 500',
};

export interface BudgetFitInput {
  budgetRange?: BudgetRange | '' | null;
  budgetScope?: BudgetScope | '' | null;
  quantity?: CampaignScale | null;
}

export interface BudgetFit {
  /** Faixa por pessoa j? convertida quando o alcance ? do total da a??o. */
  porPessoa: number;
  /** Maior faixa de alcance que essa verba por pessoa atende. */
  alcanceQueCabe: CampaignScale;
  /** Frase honesta para a tela; nunca pede para a pessoa refazer a escolha. */
  mensagem: string;
}

function reais(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
}

/**
 * Devolve `null` quando n?o d? para calcular com honestidade: sem faixa, verba
 * "a definir" ou total da a??o sem alcance. Nesses casos a tela n?o mostra a
 * conversa de verba, e nada bloqueia.
 */
export function budgetFit(input: BudgetFitInput): BudgetFit | null {
  const faixa = input.budgetRange;
  if (!faixa || faixa === 'a-definir') return null;

  const teto = BUDGET_CEILING[faixa];
  const pessoas = input.quantity ? SCALE_PEOPLE[input.quantity] : null;

  if (input.budgetScope === 'total') {
    if (!pessoas) return null;
    const porPessoa = Math.floor((teto ?? 1000) / pessoas);
    if (porPessoa <= 0) {
      return {
        porPessoa: 0,
        alcanceQueCabe: 'ate-50',
        mensagem: 'Com essa verba no total da a??o, o caminho ? uma sele??o menor ou uma lembran?a de entrada. O time ajuda a ajustar.',
      };
    }
    return {
      porPessoa,
      alcanceQueCabe: input.quantity as CampaignScale,
      mensagem: `No total da a??o, essa verba deixa cerca de ${reais(porPessoa)} por pessoa para ${SCALE_LABEL[input.quantity as CampaignScale]} pessoas.`,
    };
  }

  const porPessoa = teto ?? 200;
  const alcanceQueCabe = peopleFor(porPessoa);
  const cabemPessoas = input.quantity ? peopleFor(porPessoa) : null;
  return {
    porPessoa,
    alcanceQueCabe,
    mensagem: cabemPessoas
      ? `Com essa verba, a pe?a fica em torno de ${reais(porPessoa)} por pessoa ? cabe para ${SCALE_LABEL[cabemPessoas]} pessoas.`
      : `Com essa verba, a pe?a fica em torno de ${reais(porPessoa)} por pessoa.`,
  };
}

/**
 * Quantas pessoas a verba atende. A faixa de pre?o limita a quantidade de
 * pe?as (ZD-03), e "acima de R$ 200" n?o fecha um teto: nesse caso devolve a
 * faixa que a pessoa escolheu, sem prometer alcance maior.
 */
/** Alcance que a verba por pessoa atende. Acima de R$ 101 a pe?a j? ? de time grande. */
export function peopleFor(porPessoa: number): CampaignScale {
  if (porPessoa >= 101) return '500-mais';
  if (porPessoa >= 51) return '201-500';
  if (porPessoa >= 26) return '51-200';
  return 'ate-50';
}
