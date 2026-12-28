import { Link } from 'react-router-dom';
import { InternalBreadcrumbs } from '../components/InternalBreadcrumbs';
import { Seo } from '../components/Seo';
import { ideaLandings } from '../lib/ideaLandings';
import { isRoutePublished } from '../lib/featureFlags';
import { navSections } from '../lib/navigation';
import { catalogPreviews, occasionPreviews } from '../../api/_lib/curatedPagePreviews';
import { currentCampaignYear } from '../../shared/campaignYears';
import { SITE_MAP_PATH, siteMapFixedLinks } from '../../shared/siteMap';
import { publicPageMeta } from '../../shared/pageMeta';
import './idea.css';

/**
 * N-068 — mapa do site.
 *
 * Lista as seções publicadas a partir das mesmas fontes do `api/sitemap.ts`:
 * rotas fixas (`shared/siteMap.ts`), landings de ideias, coleções editoriais e
 * datas comemorativas. Quem se perdeu encontra aqui qualquer porta do site, e a
 * lista não pode crescer em um lugar só.
 */
export default function SiteMapPage() {
  const year = currentCampaignYear();
  // `siteMapFixedLinks` é a mesma lista do `api/sitemap.ts`; o rótulo/descrição
  // vem do menu para o mapa não divergir do cabeçalho.
  const fixedLinks = siteMapFixedLinks.filter((link) => isRoutePublished(link.path)).map((link) => {
    const section = navSections.find((item) => item.to === link.path);
    return { path: link.path, label: section?.label ?? link.label, description: section?.description };
  });
  const groups: Array<{ heading: string; links: Array<{ path: string; label?: string; description?: string }> }> = [
    { heading: 'Navegar', links: fixedLinks },
    { heading: 'Ideias por contexto', links: ideaLandings.map((landing) => ({ path: `/ideias/${landing.id}`, label: landing.title, description: landing.description })) },
    { heading: 'Coleções prontas', links: Object.entries(catalogPreviews()).map(([id, preview]) => ({ path: `/catalogos?colecao=${encodeURIComponent(id)}`, label: preview.title, description: preview.description })) },
    { heading: 'Datas comemorativas', links: Object.entries(occasionPreviews).map(([id, preview]) => ({ path: `/datas-comemorativas?ano=${year}&data=${encodeURIComponent(id)}`, label: preview.title, description: preview.description })) },
  ];

  return <>
    <Seo title={publicPageMeta.mapasite.title} description={publicPageMeta.mapasite.description} path={SITE_MAP_PATH} />
    <header className="idea-index-hero"><div className="container"><span className="section-kicker">Mapa do site · todas as portas</span><h1>Tudo o que existe <em>aqui.</em></h1><p>{publicPageMeta.mapasite.description}</p></div></header>
    <div className="container"><InternalBreadcrumbs steps={[{ label: 'Mapa do site' }]} /></div>
    <section className="site-map section" aria-labelledby="site-map-title">
      <div className="container">
        <h2 id="site-map-title" className="sr-only">Seções publicadas</h2>
        {groups.map((group) => (
          <div className="site-map__group" key={group.heading}>
            <h3>{group.heading}</h3>
            <ul>
              {group.links.map((link) => (
                <li key={link.path}>
                  <Link to={link.path}>{link.label ?? link.path}</Link>
                  {link.description && <span>{link.description}</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p className="idea-index__catalog"><Link to="/catalogo">Abrir todos os produtos</Link> · ou <Link to="/contato">falar com a Promo</Link> para um briefing urgente.</p>
      </div>
    </section>
  </>;
}
