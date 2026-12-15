/**
 * Z-270/Z-271 · o caminho escolhido vira texto de campanha.
 *
 * A mesma frase alimenta o campo livre do briefing e a mensagem pré-preenchida
 * do WhatsApp: o que a pessoa escolheu na tela é o que o time lê, sem
 * reescrever no meio. Sem preço, sem promessa — só nome, ideia e SKUs.
 */
import { IDEA_TEXT_LIMIT, quantityBandFromScale } from '../../shared/ideaBands';
import type { IdeaPath } from '../../shared/ideaResult';

/** Título do briefing quando o caminho leva o nome que veio do servidor. */
/**
 * Z-273: o fim do quiz e do swipe manda a pessoa para `/ideia` já com a faixa
 * de verba e de quantidade preenchida. Só viajam as opções já publicadas nas
 * duas telas, então valor adulterado no endereço é descartado na leitura
 * (`budgetBandFromScale`/`quantityBandFromScale`).
 */
export function ideaPathFromCampaign(
  selection: { audience?: string; scale?: string },
  origem: 'quiz' | 'swipe',
  texto?: string,
): string {
  const params = new URLSearchParams({ origem });
  if (selection.scale) params.set('quantidade', quantityBandFromScale(selection.scale));
  if (selection.audience) params.set('publico', selection.audience);
  if (texto) params.set('texto', texto.slice(0, IDEA_TEXT_LIMIT));
  return `/ideia?${params.toString()}`;
}

export const IDEA_BRIEFING_PREFIX = 'Ideia de campanha';

export interface IdeaCampaignInput {
  path: IdeaPath;
  /** Nome que a pessoa deu ao caminho (renomear) ou o do servidor. */
  nome: string;
  verba: string;
  quantidade: string;
}

/** Uma linha por parte conhecida; o que faltou simplesmente não aparece. */
export function ideaCampaignText({ path, nome, verba, quantidade }: IdeaCampaignInput): string {
  const linhas: string[] = [`${IDEA_BRIEFING_PREFIX}: ${nome.trim() || path.nome}`];
  if (path.ideia) linhas.push(`Ideia: ${path.ideia}`);
  if (path.mecanica) linhas.push(`Como funciona: ${path.mecanica}`);
  if (path.tecnica) linhas.push(`Personalização: ${path.tecnica.nome}`);
  const itens = path.itens?.length ? path.itens.map((item) => `${item.nome} (${item.sku})`) : path.skus;
  if (itens.length) linhas.push(`Produtos: ${itens.join(', ')}`);
  if (verba) linhas.push(`Verba: ${verba}`);
  if (quantidade) linhas.push(`Quantidade: ${quantidade}`);
  return linhas.join('\n');
}

/**
 * Dois caminhos combinados viram um só texto: o nome de cada um e a ideia que
 * o time precisa ouvir. A mecânica fica de fora para o texto não virar parede.
 */
export function combinedIdeaText(picked: readonly { path: IdeaPath; nome: string }[], verba: string, quantidade: string): string {
  const linhas = [`${IDEA_BRIEFING_PREFIX} combinada: ${picked.map((item) => item.nome.trim() || item.path.nome).join(' + ')}`];
  for (const { path, nome } of picked) {
    const titulo = nome.trim() || path.nome;
    const detalhe = path.ideia || path.skus.join(', ');
    linhas.push(`- ${titulo}: ${detalhe}`);
  }
  const itens = picked.flatMap(({ path }) => (path.itens?.length ? path.itens.map((item) => `${item.nome} (${item.sku})`) : path.skus));
  const unicos = [...new Set(itens)];
  if (unicos.length) linhas.push(`Produtos: ${unicos.join(', ')}`);
  if (verba) linhas.push(`Verba: ${verba}`);
  if (quantidade) linhas.push(`Quantidade: ${quantidade}`);
  return linhas.join('\n');
}

/** Quantidade de itens que a mensagem leva, para o evento `idea_to_briefing`. */
export function ideaItemCount(path: IdeaPath | null, combined: readonly IdeaPath[]): number {
  const paths = combined.length ? combined : path ? [path] : [];
  return new Set(paths.flatMap((item) => item.skus)).size;
}
