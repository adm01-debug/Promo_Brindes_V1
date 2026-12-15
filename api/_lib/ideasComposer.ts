/**
 * Z-267 · Do texto do cliente para os três caminhos
 *
 * O modelo escolhe; o código decide o que pode sair. Aqui ficam as quatro
 * regras que sustentam o bloco J:
 *  1. SKU só sai se estiver entre os candidatos que o código filtrou (por
 *     material e faixa de quantidade) — o modelo não inventa catálogo;
 *  2. técnica só sai das fichas de conhecimento — não inventa acabamento;
 *  3. preço, prazo e mínimo nunca vêm do modelo: `minimoUnidades` e
 *     `prazoDiasUteis` são copiados da ficha e do catálogo;
 *  4. o texto passa pelo guard (Z-269); reprovado, a saída é reescrita sem o
 *     trecho e, na segunda reprovação, devolvida sem o texto.
 */

import { z } from 'zod';
import type { KnowledgeEntry } from '../../shared/knowledge.js';
import {
  bandLabel,
  IDEA_BUDGET_BANDS,
  IDEA_QUANTITY_BANDS,
  type IdeaBudgetBand,
  type IdeaQuantityBand,
} from '../../shared/ideaBands.js';
import { guardIdeaText, stripGuarded } from './persuasionGuard.js';
import type { IdeaCandidate } from './ideasPrompt.js';

export const IDEA_PATHS = 3;
/** Z-267: três SKUs por caminho, escolhidos entre os candidatos. */
export const IDEA_SKUS_PER_PATH = 3;

export const ideaModelSchema = z.object({
  caminhos: z.array(z.object({
    nome: z.string().trim().min(3).max(60),
    ideia: z.string().trim().min(10).max(240),
    mecanica: z.string().trim().min(5).max(240),
    tecnicaId: z.string().trim().max(60).nullable().optional(),
    skus: z.array(z.string().trim()).min(1).max(6),
    reuniao: z.string().trim().min(5).max(240),
  })).min(IDEA_PATHS).max(6),
});

export type IdeaModelOutput = z.infer<typeof ideaModelSchema>;

export interface IdeaPathSku {
  readonly sku: string;
  readonly nome: string;
  readonly slug: string | null;
}

export interface IdeaPath {
  readonly nome: string;
  readonly ideia: string;
  readonly mecanica: string;
  readonly tecnica: { readonly id: string; readonly nome: string } | null;
  readonly skus: readonly string[];
  /**
   * Z-270: nome e link de cada SKU, para o cartão da tela abrir a ficha.
   * Sempre do catálogo — o modelo não fornece nome nem slug.
   */
  readonly itens: readonly IdeaPathSku[];
  readonly minimoUnidades: number | null;
  readonly prazoDiasUteis: { readonly minimo: number; readonly maximo: number } | null;
  readonly reuniao: string;
}

export interface IdeaResult {
  readonly caminhos: IdeaPath[];
  readonly faixas: { readonly verba: string; readonly quantidade: string };
  /** Texto que o guard removeu, para o log de qualidade (nunca o texto do cliente). */
  readonly descartado: number;
  /** Verdadeiro quando nenhum texto passou e a resposta sai só com os dados do código. */
  readonly semTexto: boolean;
}

export interface ComposeInput {
  readonly model: IdeaModelOutput;
  readonly candidates: readonly IdeaCandidate[];
  readonly knowledge: readonly KnowledgeEntry[];
  /** SKUs que existem no catálogo, independentes dos candidatos (validação final). */
  readonly catalogSkus: ReadonlySet<string>;
  readonly verba: IdeaBudgetBand;
  readonly quantidade: IdeaQuantityBand;
  readonly companies?: readonly string[];
}

function allowedNumbers(knowledge: readonly KnowledgeEntry[]) {
  // O mínimo e o prazo que podem aparecer são os das peças e técnicas oferecidas.
  const units = new Set<number>(knowledge.flatMap((entry) => (entry.minimoUnidades ? [entry.minimoUnidades] : [])));
  const days = knowledge.flatMap((entry) => (entry.prazoDiasUteis ? [entry.prazoDiasUteis.minimo, entry.prazoDiasUteis.maximo] : []));
  return { units: [...units], days };
}

function techniqueOf(model: IdeaModelOutput['caminhos'][number], knowledge: readonly KnowledgeEntry[]) {
  if (!model.tecnicaId) return null;
  const entry = knowledge.find((item) => item.id === model.tecnicaId && item.tipo === 'tecnica');
  return entry ? { entry, value: { id: entry.id, nome: entry.nome } } : null;
}

function pickSkus(raw: readonly string[], candidates: readonly IdeaCandidate[], catalogSkus: ReadonlySet<string>): IdeaPathSku[] {
  const allowed = new Map(candidates.map((item) => [item.sku, item]));
  const picked: IdeaPathSku[] = [];
  for (const sku of raw) {
    const normalized = sku.trim().toUpperCase();
    const candidate = allowed.get(normalized) ?? allowed.get(sku.trim());
    if (!candidate || picked.some((item) => item.sku === candidate.sku)) continue;
    if (!catalogSkus.has(candidate.sku)) continue;
    picked.push({ sku: candidate.sku, nome: candidate.nome, slug: candidate.slug ?? null });
    if (picked.length === IDEA_SKUS_PER_PATH) break;
  }
  return picked;
}

export function composeIdeaPaths(input: ComposeInput): IdeaResult {
  const numbers = allowedNumbers(input.knowledge);
  let descartado = 0;
  let semTexto = false;
  const caminhos: IdeaPath[] = [];
  for (const raw of input.model.caminhos) {
    if (caminhos.length === IDEA_PATHS) break;
    const itens = pickSkus(raw.skus, input.candidates, input.catalogSkus);
    if (!itens.length) continue;
    const tecnica = techniqueOf(raw, input.knowledge);
    const findings = guardIdeaText([raw.nome, raw.ideia, raw.mecanica, raw.reuniao].join(' '), { numbers, companies: input.companies });
    const clean = (text: string) => stripGuarded(text, findings.filter((finding) => text.includes(finding.trecho)));
    const nome = clean(raw.nome);
    if (findings.length) descartado += findings.length;
    if (!nome) {
      // Nome é o que identifica o caminho; sem ele a peça inteira é descartada.
      semTexto = true;
      continue;
    }
    caminhos.push({
      nome,
      ideia: clean(raw.ideia),
      mecanica: clean(raw.mecanica),
      tecnica: tecnica?.value ?? null,
      skus: itens.map((item) => item.sku),
      itens,
      minimoUnidades: tecnica?.entry.minimoUnidades ?? null,
      prazoDiasUteis: tecnica?.entry.prazoDiasUteis ?? null,
      reuniao: clean(raw.reuniao),
    });
  }
  return {
    caminhos,
    faixas: {
      verba: bandLabel(IDEA_BUDGET_BANDS, input.verba),
      quantidade: bandLabel(IDEA_QUANTITY_BANDS, input.quantidade),
    },
    descartado,
    // Z-269: reprovou tudo, devolve os caminhos sem o texto reprovado, não um erro.
    semTexto: semTexto || caminhos.every((path) => !path.ideia && !path.mecanica),
  };
}

/** Z-269: se a segunda tentativa também reprova inteira, a resposta sai só com dados do código. */
export function fallbackPaths(
  candidates: readonly IdeaCandidate[],
  knowledge: readonly KnowledgeEntry[],
  catalogSkus: ReadonlySet<string>,
  verba: IdeaBudgetBand,
  quantidade: IdeaQuantityBand,
): IdeaResult {
  const tecnicas = knowledge.filter((entry) => entry.tipo === 'tecnica');
  const pool = candidates.filter((item) => catalogSkus.has(item.sku));
  // Candidato suficiente para três caminhos, três caminhos; catálogo pequeno,
  // um caminho por produto, para a resposta continuar sendo uma escolha.
  const pathCount = Math.min(IDEA_PATHS, Math.max(1, pool.length));
  const perPath = Math.max(1, Math.min(IDEA_SKUS_PER_PATH, Math.floor(pool.length / pathCount)));
  const caminhos: IdeaPath[] = [];
  for (let index = 0; index < pathCount; index += 1) {
    const slice = pool.slice(index * perPath, index * perPath + perPath);
    if (!slice.length) continue;
    const tecnica = tecnicas.length ? tecnicas[index % tecnicas.length] : undefined;
    caminhos.push({
      nome: tecnica ? `Campanha com ${tecnica.nome.toLowerCase()}` : `Caminho ${index + 1}`,
      ideia: '',
      mecanica: '',
      tecnica: tecnica ? { id: tecnica.id, nome: tecnica.nome } : null,
      skus: slice.map((item) => item.sku),
      itens: slice.map((item) => ({ sku: item.sku, nome: item.nome, slug: item.slug ?? null })),
      minimoUnidades: tecnica?.minimoUnidades ?? null,
      prazoDiasUteis: tecnica?.prazoDiasUteis ?? null,
      reuniao: '',
    });
  }
  return {
    caminhos,
    faixas: { verba: bandLabel(IDEA_BUDGET_BANDS, verba), quantidade: bandLabel(IDEA_QUANTITY_BANDS, quantidade) },
    descartado: 0,
    semTexto: true,
  };
}
