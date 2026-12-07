import { ArrowRight } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { InternalBreadcrumbs } from '../components/InternalBreadcrumbs';
import { Seo } from '../components/Seo';
import { trackFunnelEvent } from '../lib/analytics';
import { ideaCatalogUrl, ideaLandings } from '../lib/ideaLandings';
import { navLabelFor } from '../lib/navigation';
import { publicSiteOrigin } from '../lib/siteOrigin';
import { ideaLandingMeta } from '../../shared/ideaLandingPages';
import { breadcrumbJsonLd, ideaIndexBreadcrumbs, jsonLdGraph } from '../../shared/structuredData';
import './idea.css';

/**
 * N-065 — índice da seção de ideias.
 *
 * As quatro landings existiam sem porta de entrada própria: só apareciam no
 * rodapé e na trilha uma da outra. Este índice é o nível do meio dessa trilha e
 * o destino do item "Ideias" do menu — quem chega pelo menu encontra a seção
 * inteira, não uma landing escolhida no acaso.
 */
export default function IdeaIndexPage() {
  const breadcrumbLd = useMemo(() => jsonLdGraph(breadcrumbJsonLd(publicSiteOrigin(), ideaIndexBreadcrumbs())), []);
  const sectionLabel = navLabelFor('/ideias');

  return <>
    <Seo title={ideaLandingMeta.ideias.title} description={ideaLandingMeta.ideias.description} path="/ideias" jsonLd={breadcrumbLd} />
    <div className="container"><InternalBreadcrumbs steps={[{ label: sectionLabel ?? 'Ideias' }]} /></div>
    <header className="idea-index-hero"><div className="container"><span className="section-kicker">{sectionLabel ?? 'Ideias'} · pontos de partida</span><h1>Não comece pela <em>lista.</em></h1><p>{ideaLandingMeta.ideias.description} Cada ideia abre uma curadoria com referências reais — sem preço, estoque ou prazo prometidos antes do briefing.</p></div></header>
    <section className="idea-index section" aria-labelledby="idea-index-title">
      <div className="container">
        <div className="section-heading section-heading--split"><div><span className="section-kicker">Quatro contextos</span><h2 id="idea-index-title">Escolha o momento da ação.<br /><em>A curadoria vem depois.</em></h2></div><p>As referências de cada ideia não representam preço, estoque ou prazo. Salve o que faz sentido e use o briefing para receber orientação real.</p></div>
        <ul className="idea-index__grid">
          {ideaLandings.map((landing, index) => (
            <li key={landing.id}>
              <Link className="idea-index__card" to={`/ideias/${landing.id}`} onClick={() => trackFunnelEvent('idea_index_opened', { topic: landing.id, placement: 'card' })}>
                <span>0{index + 1} · {landing.eyebrow}</span>
                <h3>{landing.title}</h3>
                <p>{landing.description}</p>
                <span className="idea-index__action">Ver a ideia <ArrowRight size={16} aria-hidden="true" /></span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="idea-index__catalog"><Link to="/catalogo">Prefere ver todos os produtos? Abra o Radar de produtos</Link> · ou use uma curadoria direta: {ideaLandings.map((landing, index) => <span key={landing.id}>{index > 0 && ' · '}<Link to={ideaCatalogUrl(landing)} onClick={() => trackFunnelEvent('idea_index_opened', { topic: landing.id, placement: 'atalho' })}>{landing.eyebrow}</Link></span>)}.</p>
      </div>
    </section>
  </>;
}
