/**
 * Z-269 · As oito regras de persuasão, em tempo de execução
 *
 * O verificador da Z-009 (`scripts/validate-persuasion-limits.mjs`) varre a
 * interface no commit; esta é a mesma lista de regras aplicada ao texto que a IA
 * devolve e que ninguém revisou antes de publicar. As regras moram em
 * `shared/persuasionLimits.ts` justamente para os dois lados lerem a mesma coisa.
 *
 * Além das regras de texto, a saída passa por três conferências que dependem do
 * contexto do pedido:
 *  - dinheiro, prazo e mínimo só podem ser os números que o código preencheu;
 *  - nome de empresa só sai se estiver na lista autorizada (D15);
 *  - nada de promessa de resultado nem de preço ("a partir de").
 */

import {
  NEGATIVE_RESULT_LABELS,
  TEXT_LIMITS,
  type PersuasionLimit,
} from '../../shared/persuasionLimits.js';

export interface GuardFinding {
  readonly rule: 'texto' | 'numero' | 'empresa' | 'promessa';
  readonly id: string;
  readonly trecho: string;
}

/** Números que o código já calculou; o modelo não pode inventar outros. */
export interface AllowedNumbers {
  /** Mínimo de unidades aceito (vem do catálogo/conhecimento). */
  units: readonly number[];
  /** Prazo em dias úteis (vem do catálogo/conhecimento). */
  days: readonly number[];
}

const MONEY = /R\$\s?\d[\d.,]*|\b\d{1,3}(?:\.\d{3})+\s*(?:reais|milh(?:ão|oes|ões))\b/i;
const DAYS = /\b(\d{1,3})\s*(?:dias?\s*(?:úteis|uteis)?|d\.u\.)\b/gi;
const UNITS = /\b(\d{1,4})\s*(?:pe[çc]as?|unidades?|un\.)\b/gi;

/** Caixa alta no meio da frase: nome de empresa escrito pelo modelo. */
const PROPER_NOUN = /\b[A-ZÁÉÍÓÚÂÊÔÃÕÇ][\p{Ll}]+(?:\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ][\p{Ll}]+)*\s+(?:S\.?A\.?|Ltda\.?|LTDA|ME|EIRELI)\b/gu;

const PROMISED_RESULT = /\b(garant(?:e|imos|ido)|garantia de (?:vendas?|resultado)|vai vender mais|aumenta (?:as )?vendas|a partir de)\b/i;

const PRICE_QUESTION = /\b(pre[çc]o|quanto custa|valor|or[çc]amento)\b/i;

/** Nome de cidade e mês não são nome de empresa, e aparecem em qualquer resposta. */
const ALLOWED_CAPITALIZED = new Set([
  'Brasil', 'Sao Paulo', 'São Paulo', 'Rio de Janeiro', 'Belo Horizonte', 'Porto Alegre',
  'Curitiba', 'Salvador', 'Recife', 'Fortaleza', 'Goiania', 'Goiânia', 'Brasilia', 'Brasília',
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro',
  'Outubro', 'Novembro', 'Dezembro', 'Natal', 'Promo Brindes', 'Promo',
]);

function sentences(text: string): string[] {
  return text.split(/(?<=[.!?])\s+/).filter(Boolean);
}

/** Regras 1 a 6 e 8: padrões de texto do verificador, aplicados à saída. */
export function checkText(text: string): GuardFinding[] {
  const findings: GuardFinding[] = [];
  const normalized = text.normalize('NFC');
  for (const limit of TEXT_LIMITS as readonly PersuasionLimit[]) {
    for (const pattern of limit.patterns) {
      const match = normalized.match(pattern);
      if (match) findings.push({ rule: 'texto', id: limit.id, trecho: match[0] });
    }
  }
  for (const pattern of NEGATIVE_RESULT_LABELS) {
    const match = normalized.match(pattern);
    if (match) findings.push({ rule: 'texto', id: 'rotulo-resultado-negativo', trecho: match[0] });
  }
  return findings;
}

/**
 * Regra de número: preço nunca vem do modelo (ZD-03) e prazo/mínimo só podem ser
 * os valores que o código já preencheu a partir do catálogo.
 */
export function checkNumbers(text: string, allowed: AllowedNumbers): GuardFinding[] {
  const findings: GuardFinding[] = [];
  const money = text.match(MONEY);
  if (money) findings.push({ rule: 'numero', id: 'preco-gerado-pelo-modelo', trecho: money[0] });
  for (const match of text.matchAll(DAYS)) {
    const value = Number(match[1]);
    if (!allowed.days.includes(value)) findings.push({ rule: 'numero', id: 'prazo-gerado-pelo-modelo', trecho: match[0] });
  }
  for (const match of text.matchAll(UNITS)) {
    const value = Number(match[1]);
    if (!allowed.units.includes(value)) findings.push({ rule: 'numero', id: 'minimo-gerado-pelo-modelo', trecho: match[0] });
  }
  return findings;
}

/** J10/D15: nome de empresa só da lista autorizada. */
export function checkCompanies(text: string, allowedCompanies: readonly string[] = []): GuardFinding[] {
  const findings: GuardFinding[] = [];
  const allowed = new Set(allowedCompanies.map((name) => name.trim()));
  for (const match of text.matchAll(PROPER_NOUN)) {
    const candidate = match[0].replace(/\s+/g, ' ').trim();
    const base = candidate.replace(/\s*(?:S\.?A\.?|Ltda\.?|LTDA|ME|EIRELI)$/i, '').trim();
    if (allowed.has(candidate) || allowed.has(base) || ALLOWED_CAPITALIZED.has(base)) continue;
    findings.push({ rule: 'empresa', id: 'empresa-nao-autorizada', trecho: candidate });
  }
  return findings;
}

/** Promessa de resultado e "a partir de" (preço velado). */
export function checkPromises(text: string): GuardFinding[] {
  const match = text.match(PROMISED_RESULT);
  return match ? [{ rule: 'promessa', id: 'promessa-de-resultado', trecho: match[0] }] : [];
}

export function guardIdeaText(
  text: string,
  options: { numbers?: AllowedNumbers; companies?: readonly string[] } = {},
): GuardFinding[] {
  const numbers = options.numbers ?? { units: [], days: [] };
  return [...checkText(text), ...checkNumbers(text, numbers), ...checkCompanies(text, options.companies), ...checkPromises(text)];
}

/**
 * O texto reprovado sai da resposta: fica a frase limpa, e a frase com o padrão
 * proibido vira uma sem o trecho. Se sobra frase sem sentido, o campo é omitido.
 */
export function stripGuarded(text: string, findings: readonly GuardFinding[]): string {
  if (!findings.length) return text;
  return sentences(text)
    .filter((sentence) => !findings.some((finding) => sentence.includes(finding.trecho)))
    .join(' ')
    .trim();
}

/** J04: pedido de preço continua sendo respondido com caminhos, só sem número. */
export function asksForPrice(text: string): boolean {
  return PRICE_QUESTION.test(text);
}
