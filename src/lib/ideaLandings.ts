import { ideaLandingContent, ideaLandingIds, ideaLandingMeta, type IdeaLandingId } from '../../shared/ideaLandingPages';
import type { CatalogQuery } from './catalog';

export interface IdeaLanding {
  id: IdeaLandingId;
  title: string;
  eyebrow: string;
  description: string;
  detail: string;
  catalogQuery: CatalogQuery;
  catalogUrl: string;
  checkpoints: Array<{ title: string; text: string }>;
}

// Z-022: título, texto e curadoria vêm de `shared/ideaLandingPages.ts` — a
// página e o shell servido no HTML leem o mesmo conteúdo.
export const ideaLandings: IdeaLanding[] = ideaLandingIds.map((id) => ({
  id,
  ...ideaLandingMeta[id],
  ...ideaLandingContent[id],
}));

export function getIdeaLanding(id?: string): IdeaLanding | null {
  return ideaLandings.find((landing) => landing.id === id) || null;
}

/** N-056: destino do catálogo carregando a ideia de origem, para o catálogo
 * devolver o visitante ao contexto certo em vez de afirmar briefing inexistente. */
export function ideaCatalogUrl(landing: IdeaLanding): string {
  const separator = landing.catalogUrl.includes('?') ? '&' : '?';
  return `${landing.catalogUrl}${separator}origem=${encodeURIComponent(`ideia:${landing.id}`)}`;
}
