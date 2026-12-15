/**
 * N-068 — fonte única do mapa do site.
 *
 * A página `/mapa-do-site`, o shell pré-renderizado (`api/site-page.ts`) e o
 * `api/sitemap.ts` leem daqui: a lista de seções publicadas não pode divergir
 * entre o que o visitante vê e o que o buscador recebe.
 */
import { IDEA_INDEX_PATH } from './ideaLandingPages.js';

export const SITE_MAP_PATH = '/mapa-do-site';

/** Rotas fixas publicadas, na ordem em que o site apresenta as seções. */
export const siteMapFixedLinks: Array<{ path: string; label: string }> = [
  { path: '/', label: 'Página inicial' },
  { path: '/catalogo', label: 'Produtos' },
  { path: '/catalogos', label: 'Catálogos' },
  { path: '/datas-comemorativas', label: 'Datas comemorativas' },
  { path: '/tendencias', label: 'Tendências' },
  { path: '/quiz', label: 'Quiz de campanha' },
  { path: '/escolher', label: 'Modo escolha' },
  { path: '/ideia', label: 'Me dá uma ideia' },
  { path: '/montar-kit', label: 'Montar kit' },
  { path: IDEA_INDEX_PATH, label: 'Ideias' },
  { path: '/sobre', label: 'Como funciona' },
  { path: '/contato', label: 'Contato' },
  { path: '/privacidade', label: 'Privacidade' },
  { path: SITE_MAP_PATH, label: 'Mapa do site' },
];
