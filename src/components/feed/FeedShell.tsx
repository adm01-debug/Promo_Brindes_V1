import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { positionBand, selectFeedViewSession, shouldTrackFeedItemView, trackFunnelEvent } from '../../lib/analytics';
import { FEED_VIEW_DWELL_MS, hasSeenFeedItem, markFeedItemSeen } from '../../lib/feedViews';
import type { CampaignAudience, CampaignBrief } from '../../types';
import { feedAnalyticsType, feedRendererFor, type FeedItem } from './feedItems';
import {
  FEED_DWELL_MS,
  rankFeedTail,
  readFeedAffinityProfile,
  recordFeedAffinity,
  writeFeedAffinityProfile,
} from '../../lib/feedRanking';
import { FeedItemSlot } from './FeedItemActions';
import { FeedJourneyChip } from './FeedJourneyChip';
import { useFeedPosition } from './useFeedPosition';
import { preloadFeedWindow, resetFeedPreload } from './feedPreload';
import { ideaLandings } from '../../lib/ideaLandings';
import { ideaFeedItem } from '../../lib/feedEditorial';
import { featureFlagEnabled } from '../../lib/featureFlags';
import { catalogEditorialEntries } from '../../../shared/catalogEditorial';
import './feed.css';

export interface FeedShellProps {
  items: FeedItem[];
  /** Nome do feed anunciado ao leitor de tela; vem da página. */
  label: string;
  loading?: boolean;
  failed?: boolean;
  onRetry?: () => void;
  /** Z-058: jornada escolhida no item pergunta, exibida no chip do topo. */
  campaign?: CampaignBrief;
  onAnswer?: (audience: CampaignAudience) => void;
  onChangeJourney?: () => void;
}

/** Z-079: o que existe no aparelho — ideia do arquivo editorial e o radar de
 * novidades do catalogo. Serve de tela quando o catalogo nao responde. */
function offlineFeedItems(): FeedItem[] {
  const items: FeedItem[] = [];
  const idea = ideaLandings[0];
  if (idea) items.push(ideaFeedItem(idea, []));
  const trend = catalogEditorialEntries['novas-tendencias'];
  if (trend && featureFlagEnabled('trendsFeed')) {
    items.push({
      kind: 'tendencia',
      id: 'tendencia-offline',
      title: trend.title,
      summary: trend.description,
      href: '/catalogo?perfil=novos&origem=colecao',
    });
  }
  return items;
}

/** G16: esqueleto com a forma do item — nunca spinner — e sem salto na troca. */
function FeedSkeleton() {
  return (
    <div className="feed-skeleton" aria-hidden="true">
      <span className="feed-skeleton__media" />
      <span className="feed-skeleton__line" />
      <span className="feed-skeleton__line feed-skeleton__line--short" />
      <span className="feed-skeleton__actions" />
    </div>
  );
}

/**
 * Mede o que fica acima do feed (cabeçalho e faixas do layout) para o feed
 * ocupar o resto da tela sem número mágico: em tela baixa ou fonte grande o
 * cabeçalho cresce e o item encolhe.
 */
function useHeaderOffset() {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    // Z-077: medir só o cabeçalho deixava de fora a trilha de progresso da
    // seleção, que fica entre ele e o <main>; o feed passava por baixo da barra
    // inferior. O topo do <main> cobre o cabeçalho e todas as faixas.
    const measure = () => {
      const main = document.querySelector('main');
      // getBoundingClientRect guarda a fração de pixel: offsetTop é inteiro e
      // sobrava uma faixa de 0,3 px entre o feed e a barra.
      if (main) setOffset(main.getBoundingClientRect().top + window.scrollY);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    const header = document.querySelector('.site-header');
    if (header) observer.observe(header);
    // Faixa que aparece depois (trilha de progresso) muda a altura do body.
    observer.observe(document.body);
    return () => observer.disconnect();
  }, []);
  return offset;
}

/**
 * Z-051: casca do feed — um item por tela, com a janela virtual de cinco itens
 * (atual + dois de cada lado) e a posição devolvida ao voltar para a aba.
 */
export function FeedShell({
  items,
  label,
  loading = false,
  failed = false,
  onRetry,
  campaign,
  onAnswer,
  onChangeJourney,
}: FeedShellProps) {
  // Z-074: a ordem comeca igual ao que veio do servidor e so a cauda muda,
  // conforme o que a pessoa le, guarda ou abre nesta visita.
  const [order, setOrder] = useState<FeedItem[]>(items);
  const affinityRef = useRef(readFeedAffinityProfile());
  const count = order.length;
  const headerOffset = useHeaderOffset();
  const { containerRef, itemHeight, activeIndex, window: visible, goTo } = useFeedPosition(count);

  useEffect(() => {
    setOrder(items);
  }, [items]);

  const engage = useCallback((item: FeedItem, weight: number) => {
    const profile = recordFeedAffinity(affinityRef.current, item, weight);
    affinityRef.current = profile;
    writeFeedAffinityProfile(profile);
    setOrder((current) => {
      const index = current.findIndex((entry) => entry.id === item.id);
      if (index < 0) return current;
      const tail = rankFeedTail(current.slice(index + 1), profile);
      return [...current.slice(0, index + 1), ...tail];
    });
  }, []);

  // Z-074: ler por 3 s ja conta; nunca reordena o item que esta na tela.
  useEffect(() => {
    const item = order[activeIndex];
    if (!item) return;
    const timer = window.setTimeout(() => engage(item, 1), FEED_DWELL_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex, order, engage]);
  // Z-079: `recovered` solta a tela do aviso assim que a pessoa tenta de novo —
  // sem isso o aviso de falha ficaria preso mesmo depois da recarga.
  const [recovered, setRecovered] = useState(false);
  useEffect(() => {
    if (failed) return;
    setRecovered(false);
    attemptedRef.current = false;
  }, [failed]);
  // `sequence` reinicia a contagem quando o mesmo aviso chega duas vezes seguidas.
  const [notice, setNotice] = useState<{ message: string; sequence: number } | null>(null);

  // Z-070: o item seguinte tem poster e video pedidos antes de o visitante
  // rolar. A memoria fica presa a dois videos e volta a zero ao sair do feed.
  useEffect(() => {
    preloadFeedWindow(items, activeIndex);
  }, [activeIndex, items]);

  useEffect(() => resetFeedPreload, []);

  // Z-079: sem servidor, o proprio navegador avisa quando a rede volta e essa e
  // a deixa para tentar de novo — uma tentativa por episodio de falha.
  const attemptedRef = useRef(false);
  useEffect(() => {
    if (!failed || !onRetry || typeof window === 'undefined') return;
    const attempt = () => {
      if (attemptedRef.current) return;
      attemptedRef.current = true;
      setRecovered(true);
      onRetry();
    };
    window.addEventListener('online', attempt);
    return () => window.removeEventListener('online', attempt);
  }, [failed, onRetry]);

  // Z-054: a confirmação de guardar/copiar some sozinha e não depende do rodapé
  // da seleção, que fica fora da rota do feed.
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // Z-075: a visualização só conta depois de o item ficar 1 s na tela e uma vez
  // por item na sessão (memória + sessionStorage); o StrictMode remonta o efeito
  // e o segundo timer encontra o item já marcado. Z-008 mantém a amostragem: os
  // 20 primeiros itens sempre, o resto em 20% das sessões.
  const sampledSession = useRef<boolean | null>(null);
  if (sampledSession.current === null) sampledSession.current = selectFeedViewSession();
  useEffect(() => {
    const item = order[activeIndex];
    if (!item || !feedRendererFor(item.kind)) return;
    if (!shouldTrackFeedItemView(activeIndex + 1, sampledSession.current === true)) return;
    if (hasSeenFeedItem(item.id)) return;
    const timer = window.setTimeout(() => {
      if (hasSeenFeedItem(item.id)) return;
      markFeedItemSeen(item.id);
      trackFunnelEvent('feed_item_view', {
        item_tipo: feedAnalyticsType(item.kind),
        posicao_faixa: positionBand(activeIndex + 1),
      });
    }, FEED_VIEW_DWELL_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex, order]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.key === 'ArrowDown' || event.key === 'PageDown' ? 1
      : event.key === 'ArrowUp' || event.key === 'PageUp' ? -1 : 0;
    if (step !== 0) {
      event.preventDefault();
      goTo(activeIndex + step);
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      goTo(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      goTo(count - 1);
    }
  }

  const offsetStyle = { '--feed-top-offset': `${headerOffset}px` } as CSSProperties;

  if (loading) {
    return (
    <div className="feed" style={offsetStyle}>
        <FeedSkeleton />
      </div>
    );
  }

  // Z-079: catalogo fora do ar nao deixa a tela vazia — a ideia e a tendencia
  // sao conteudo local (mesmo `ideaLandings` do item editorial) e aparecem junto
  // com o aviso honesto; a tentativa automatica entra quando a rede volta.
  if (failed && !recovered) {
    const fallback = offlineFeedItems();
    return (
      <div className="feed" style={offsetStyle}>
        <h1 className="sr-only">Feed de brindes</h1>
        <p className="feed-offline" role="status">
          A loja está fora do ar agora. Estes conteúdos ficam no seu aparelho e você pode seguir por eles.
        </p>
        <div className="feed-offline__list">
          {fallback.map((item, index) => (
            <div key={item.id} className="feed-offline__item">
              <FeedItemSlot item={item} context={{ index, count: fallback.length, onAnswer }} onNotice={() => {}} />
            </div>
          ))}
        </div>
        {onRetry && <button type="button" className="button button--outline feed-offline__retry" onClick={onRetry}>Tentar de novo</button>}
      </div>
    );
  }

  if (!count) {
    return (
      <div className="feed feed--message" style={offsetStyle}>
        <p>Nenhum item para mostrar agora.</p>
        <Link className="button button--outline" to="/catalogo">Ver o catálogo</Link>
      </div>
    );
  }

  return (
    <div className="feed" style={offsetStyle}>
      {/* O feed é visual: o título existe para leitores de tela e para as
          checagens de "toda rota tem h1" da suíte. */}
      <h1 className="sr-only">Feed de brindes</h1>
      {/* Z-058: a jornada escolhida fica visível e trocável sem sair do feed. */}
      <FeedJourneyChip campaign={campaign} onChange={() => onChangeJourney?.()} />
      {/* WCAG 2.1.1: a lista rola por teclado, então precisa receber foco e
        escutar as setas; o container é o próprio controle de rolagem. */}
      {/* eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions */}
      <div
        className="feed__viewport"
        ref={containerRef}
        // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
        tabIndex={0}
        role="group"
        aria-roledescription="carrossel vertical"
        aria-label={label}
        onKeyDown={handleKeyDown}
      >
        <div className="feed__track" style={{ height: itemHeight > 0 ? `${count * itemHeight}px` : undefined }}>
          {itemHeight > 0 && order.slice(visible.start, visible.end + 1).map((item, offset) => {
            const index = visible.start + offset;
            return (
              <div
                key={item.id}
                className="feed__item"
                role="group"
                aria-roledescription="item"
                aria-label={`Item ${index + 1} de ${count}`}
                style={{ height: `${itemHeight}px`, transform: `translateY(${index * itemHeight}px)` }}
              >
                <FeedItemSlot item={item} context={{ index, count, onAnswer }} onNotice={(message) => setNotice((current) => ({ message, sequence: (current?.sequence ?? 0) + 1 }))} onEngage={() => engage(item, 2)} />
              </div>
            );
          })}
        </div>
      </div>
      <p className="feed__status" role="status" aria-live="polite">
        <span>Item </span><span>{activeIndex + 1}</span><span> de </span><span>{count}</span>
      </p>
      {notice && <p className="feed-toast" role="status">{notice.message}</p>}
    </div>
  );
}
