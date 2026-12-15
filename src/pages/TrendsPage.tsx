import { Bookmark, BookmarkCheck, CalendarDays, TrendingUp } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { publicPageMeta } from '../../shared/pageMeta';
import { InternalBreadcrumbs } from '../components/InternalBreadcrumbs';
import { Seo } from '../components/Seo';
import { positionBand, trackFunnelEvent } from '../lib/analytics';
import { navLabelFor } from '../lib/navigation';
import { STORAGE_KEYS } from '../lib/storageKeys';
import { activeTrends, TREND_CARDS, trendCatalogHref, trendDateLabel, type ActiveTrend } from '../lib/trends';
import './trends.css';

const SAVED_KEY = STORAGE_KEYS.trendIdeas.name;

function readSaved(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(SAVED_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function writeSaved(ids: string[]) {
  try {
    window.localStorage.setItem(SAVED_KEY, JSON.stringify(ids));
  } catch {
    // Salvacao local e conveniencia; navegador sem storage nao pode quebrar a pagina.
  }
}

/**
 * Z-283: a rota `/tendencias` faltava — o item de tendencia existia so dentro do
 * feed. Aqui os cartões de `content/tendencias` ganham página própria: a data do
 * próximo acontecimento aparece, o cartão vencido sai (regra da Z-281) e "salvar
 * ideia" guarda no navegador para voltar depois.
 */
export default function TrendsPage() {
  const sectionLabel = navLabelFor('/tendencias');
  const trends = useMemo<ActiveTrend[]>(() => activeTrends(TREND_CARDS), []);
  const [saved, setSaved] = useState<string[]>(readSaved);

  useEffect(() => {
    setSaved(readSaved());
  }, []);

  const toggleSaved = useCallback((trend: ActiveTrend, position: number) => {
    setSaved((current) => {
      const has = current.includes(trend.card.id);
      const next = has ? current.filter((id) => id !== trend.card.id) : [...current, trend.card.id];
      writeSaved(next);
      if (!has) trackFunnelEvent('trend_save', { posicao_faixa: positionBand(position) });
      return next;
    });
  }, []);

  return (
    <>
      <Seo
        title={publicPageMeta.tendencias.title}
        description={publicPageMeta.tendencias.description}
        path="/tendencias"
      />
      <div className="container">
        <InternalBreadcrumbs steps={[{ label: sectionLabel ?? 'Tendências' }]} />
      </div>
      <header className="trends-hero">
        <div className="container">
          <span className="section-kicker">{sectionLabel ?? 'Tendências'} · o que está acontecendo</span>
          <h1>Tendência não é <em>previsão.</em></h1>
          <p>
            Cada cartão aponta um momento real do calendário, com fonte declarada e prazo de validade. O cartão
            vencido sai do ar sozinho — o que ficou aqui ainda vale hoje.
          </p>
        </div>
      </header>
      <section className="section" aria-labelledby="trends-title">
        <div className="container">
          <div className="section-heading section-heading--split">
            <div>
              <span className="section-kicker">
                <TrendingUp size={15} aria-hidden="true" /> {trends.length} {trends.length === 1 ? 'cartão ativo' : 'cartões ativos'}
              </span>
              <h2 id="trends-title">Comece pelo momento,<br /><em>não pelo produto.</em></h2>
            </div>
            <p>
              Os produtos aparecem depois do briefing. Salve a ideia que faz sentido para a sua próxima campanha e
              volte a ela quando a data estiver perto.
            </p>
          </div>

          {trends.length === 0 ? (
            <div className="trends-empty">
              <h3>Nenhuma tendência ativa agora</h3>
              <p>
                Os cartões são publicados com fonte e prazo, e saem do ar quando perdem validade. Enquanto isso, o
                calendário de datas mostra o que já está planejável.
              </p>
              <p>
                <Link className="button button--outline" to="/datas-comemorativas">Ver datas comemorativas</Link>
                <Link className="button button--outline" to="/catalogo">Abrir o catálogo</Link>
              </p>
            </div>
          ) : (
            <ul className="trends-list">
              {trends.map((trend, index) => {
                const isSaved = saved.includes(trend.card.id);
                return (
                  <li key={trend.card.id}>
                    <article className="trends-card" aria-labelledby={`trend-${trend.card.id}-title`}>
                      <p className="trends-card__eyebrow">
                        <TrendingUp size={15} aria-hidden="true" />
                        <span>
                          {trend.card.tipo === 'bastidores' ? 'Bastidores' : 'Tendência'}
                          {trend.card.categoria ? ` · ${trend.card.categoria}` : ''}
                        </span>
                      </p>
                      <h3 id={`trend-${trend.card.id}-title`}>{trend.card.titulo}</h3>
                      {trend.card.oQueEstaAcontecendo ? <p>{trend.card.oQueEstaAcontecendo}</p> : null}
                      {trend.card.porQueImportaParaUmaCampanha ? (
                        <p className="trends-card__why">{trend.card.porQueImportaParaUmaCampanha}</p>
                      ) : null}
                      <p className="trends-card__date">
                        <CalendarDays size={15} aria-hidden="true" />
                        <span>{trendDateLabel(trend)}</span>
                      </p>
                      <div className="trends-card__actions">
                        <Link
                          className="button button--outline"
                          to={trendCatalogHref(trend.card)}
                          onClick={() =>
                            trackFunnelEvent('trend_view', { posicao_faixa: positionBand(index + 1) })
                          }
                        >
                          Ver produtos para essa data
                        </Link>
                        <button
                          type="button"
                          className="button button--ghost trends-card__save"
                          aria-pressed={isSaved}
                          onClick={() => toggleSaved(trend, index + 1)}
                        >
                          {isSaved ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}
                          {isSaved ? 'Ideia salva' : 'Salvar ideia'}
                        </button>
                      </div>
                      <p className="trends-card__source">
                        Fonte: <a href={trend.card.fonte.url} target="_blank" rel="noreferrer">{trend.card.fonte.nome}</a>
                      </p>
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
