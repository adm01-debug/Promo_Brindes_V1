/**
 * Z-266 · Base de conhecimento própria da Promo
 *
 * O que o ChatGPT não sabe: qual técnica combina com qual material, o mínimo de
 * personalização e o prazo de produção. A fonte editorial é uma ficha por
 * arquivo em `content/conhecimento/`; o índice é gerado por
 * `scripts/build-knowledge.mjs`.
 *
 * Regra do bloco J: número de preço, prazo e mínimo nunca vem do modelo de IA,
 * vem daqui. Por isso as fichas não têm preço (ZD-03 ainda em aberto).
 */

export type KnowledgeKind = 'tecnica' | 'material' | 'caixa' | 'prazo' | 'minimo';

export interface KnowledgeEntry {
  readonly id: string;
  readonly tipo: KnowledgeKind;
  readonly nome: string;
  readonly resumo: string;
  readonly aplicacoes: readonly string[];
  readonly materiaisCompativeis?: readonly string[];
  readonly minimoUnidades?: number;
  readonly prazoDiasUteis?: { readonly minimo: number; readonly maximo: number };
  readonly fonte: { readonly tipo: 'conteudo' | 'view' | 'catalogo'; readonly referencia: string };
}

export interface KnowledgeIndexFile {
  readonly geradoPor: string;
  readonly fichas: readonly KnowledgeEntry[];
}

export const KNOWLEDGE_GENERATOR = 'scripts/build-knowledge.mjs';

const KINDS: readonly KnowledgeKind[] = ['tecnica', 'material', 'caixa', 'prazo', 'minimo'];

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
}

/**
 * Compara sem acento e sem caixa: o catálogo grava `Metal` e `Papelao`, a ficha
 * descreve a peça em português acentuado, e as duas precisam se reconhecer.
 */
export function sameTerm(a: string, b: string): boolean {
  return normalize(a) === normalize(b);
}

function isEntry(value: unknown): value is KnowledgeEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Record<string, unknown>;
  return typeof entry.id === 'string'
    && typeof entry.nome === 'string'
    && typeof entry.resumo === 'string'
    && KINDS.includes(entry.tipo as KnowledgeKind)
    && Array.isArray(entry.aplicacoes)
    && Boolean(entry.fonte && typeof entry.fonte === 'object');
}

/**
 * Serializa o índice em ordem fixa de chaves: regerar o arquivo com as mesmas
 * fichas tem de produzir o mesmo byte, senão todo `content:check` acusa diff.
 */
export function buildKnowledgeIndex(entries: readonly unknown[]): string {
  const fichas = entries.filter(isEntry).sort((a, b) => a.id.localeCompare(b.id));
  const ordered = fichas.map((entry) => ({
    id: entry.id,
    tipo: entry.tipo,
    nome: entry.nome,
    resumo: entry.resumo,
    aplicacoes: entry.aplicacoes,
    ...(entry.materiaisCompativeis ? { materiaisCompativeis: entry.materiaisCompativeis } : {}),
    ...(entry.minimoUnidades !== undefined ? { minimoUnidades: entry.minimoUnidades } : {}),
    ...(entry.prazoDiasUteis ? { prazoDiasUteis: entry.prazoDiasUteis } : {}),
    fonte: entry.fonte,
  }));
  return `${JSON.stringify({ geradoPor: KNOWLEDGE_GENERATOR, fichas: ordered }, null, 2)}\n`;
}

export function parseKnowledgeIndex(value: unknown): readonly KnowledgeEntry[] {
  const fichas = (value as KnowledgeIndexFile | null)?.fichas;
  if (!Array.isArray(fichas)) return [];
  return fichas.filter(isEntry);
}

/** Técnica cujo material compatível bate com o material do produto. */
export function techniquesForMaterial(entries: readonly KnowledgeEntry[], material: string): KnowledgeEntry[] {
  return entries.filter((entry) => entry.tipo === 'tecnica'
    && (entry.materiaisCompativeis ?? []).some((candidate) => sameTerm(candidate, material)));
}

/** Técnica do catálogo pelo rótulo de gravação e pela categoria de aplicação. */
export function techniqueForProduct(
  entries: readonly KnowledgeEntry[],
  options: { material?: string | null; aplicacao?: string | null },
): KnowledgeEntry | undefined {
  // A ordem da lista decide o empate; ordenar pelo id faz o resultado depender
  // do conteúdo, não da ordem em que as fichas foram lidas do disco.
  const tecnicas = entries
    .filter((entry) => entry.tipo === 'tecnica')
    .sort((a, b) => a.id.localeCompare(b.id));
  const byMaterial = options.material
    ? tecnicas.filter((entry) => (entry.materiaisCompativeis ?? []).some((candidate) => sameTerm(candidate, options.material!)))
    : [];
  if (byMaterial.length === 1) return byMaterial[0];
  const pool = byMaterial.length ? byMaterial : tecnicas;
  if (!options.aplicacao) return pool[0];
  return pool.find((entry) => entry.aplicacoes.some((aplicacao) => sameTerm(aplicacao, options.aplicacao!))) ?? pool[0];
}

/** Mínimo de personalização da técnica, quando a ficha declara um. */
export function minimumForTechnique(entries: readonly KnowledgeEntry[], techniqueId: string): number | undefined {
  return entries.find((entry) => entry.id === techniqueId)?.minimoUnidades;
}
