import { useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Bookmark, Check, Info, Link2, Share2 } from 'lucide-react';
import { useQuoteCart } from '../../context/quoteCart';
import { trackFunnelEvent, type FeedItemType, type ShareMode } from '../../lib/analytics';
import { useDialogLayer } from '../../lib/dialogLayer';
import { backdropDismissProps } from '../../lib/overlayDismiss';
import { productLinkState } from '../../lib/catalogReturn';
import { replaceBrokenProductImage } from '../../lib/images';
import { MAX_QUOTE_ITEMS, quoteItemKey } from '../../lib/quoteItems';
import { reportClientError } from '../../lib/clientObservability';
import { publicSiteOrigin } from '../../lib/siteOrigin';
import { externalBrowserUrl, feedItemTarget, isInAppWebview } from '../../lib/feedItemShare';
import { withShareOrigin } from '../../lib/shareLanding';
import { OverlayCloseButton } from '../OverlayCloseButton';
import { QuoteReasonPicker } from '../QuoteReasonPicker';
import { feedAnalyticsType, feedRendererFor, type FeedItem, type FeedRenderContext } from './feedItems';
import type { CatalogProduct } from '../../types';

/** Z-054: janela do toque duplo. Fica acima dos 300 ms da animação para o
 *  segundo toque ainda contar num aparelho lento. */
const DOUBLE_TAP_MS = 400;
const LONG_PRESS_MS = 500;
const MOVE_TOLERANCE_PX = 10;

function isTouchDevice(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(pointer: coarse)').matches;
}

function vibrate() {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(10);
}

function shareType(item: FeedItem): FeedItemType {
  return feedAnalyticsType(item.kind);
}

interface FeedItemActionsProps {
  item: FeedItem;
  onPreview: () => void;
  onNotice?: (message: string) => void;
  /** Z-074: guardar conta mais que so ver, e o ranking local usa isso. */
  onEngage?: () => void;
}

/**
 * Z-054: barra lateral do item — guardar, compartilhar e abrir. Ela mora à
 * direita da foto, com 44 px de toque e rótulo embaixo do ícone.
 */
export function FeedItemActions({ item, onPreview, onNotice, onEngage }: FeedItemActionsProps) {
  const cart = useQuoteCart();
  const saved = item.kind === 'produto' && cart.items.some((entry) => entry.productId === item.product.id);
  const location = useLocation();
  const target = feedItemTarget(item);
  const limited = cart.selectionLimitReached || cart.itemCount >= MAX_QUOTE_ITEMS;
  // Z-073: depois de guardar, o item pergunta o motivo uma vez, sem obrigar.
  const [reasonFor, setReasonFor] = useState<CatalogProduct | null>(null);
  const webview = isInAppWebview();

  function save() {
    if (item.kind !== 'produto' || limited) return;
    cart.addProduct(item.product);
    trackFunnelEvent('feed_item_save', { item_tipo: shareType(item), origem: 'feed' });
    vibrate();
    onNotice?.(`${item.product.name} entrou na seleção.`);
    onEngage?.();
    setReasonFor(item.product);
  }

  async function share() {
    if (!target) return;
    // Z-072: o link leva a origem para a página aberta contar `share_landing`.
    const url = `${publicSiteOrigin()}${withShareOrigin(target.href, 'feed')}`;
    const nav = navigator as Navigator & { share?: (data: ShareData) => Promise<void> };
    if (!webview && typeof nav.share === 'function') {
      try {
        await nav.share({ title: target.title, text: target.text, url });
        trackFunnelEvent('feed_item_share', { item_tipo: shareType(item), mode: 'native' satisfies ShareMode });
        return;
      } catch (error) {
        // AbortError = quem desistiu no menu do sistema; não é falha nem cópia.
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      trackFunnelEvent('feed_item_share', { item_tipo: shareType(item), mode: 'copy' satisfies ShareMode });
      onNotice?.('Link copiado.');
    } catch {
      onNotice?.('Não foi possível copiar agora.');
    }
  }

  function openInBrowser() {
    if (!target) return;
    window.location.href = externalBrowserUrl(`${publicSiteOrigin()}${withShareOrigin(target.href, 'feed')}`);
  }

  return (
    <>
      <div className="feed-actions" role="group" aria-label="Ações do item">
        {item.kind === 'produto' && (
          <button
            type="button"
            className={`feed-actions__action${saved ? ' feed-actions__action--done' : ''}`}
            onClick={save}
            disabled={limited && !saved}
            aria-label={saved ? `Na seleção: revisar ${item.product.name}` : `Guardar ${item.product.name}`}
          >
            {saved ? <Check size={20} aria-hidden="true" /> : <Bookmark size={20} aria-hidden="true" />}
            <span className="feed-actions__label">{saved ? 'Guardado' : 'Guardar'}</span>
          </button>
        )}
        {target && (
          <button
            type="button"
            className="feed-actions__action"
            onClick={() => void share()}
            aria-label={webview ? `Copiar o link de ${target.title}` : `Compartilhar ${target.title}`}
          >
            {webview ? <Link2 size={20} aria-hidden="true" /> : <Share2 size={20} aria-hidden="true" />}
            <span className="feed-actions__label">{webview ? 'Copiar' : 'Enviar'}</span>
          </button>
        )}
        {target && (
          <>
            {webview ? (
              <button type="button" className="feed-actions__action" onClick={openInBrowser} aria-label={`Abrir ${target.title} no navegador`}>
                <ArrowUpRight size={20} aria-hidden="true" />
                <span className="feed-actions__label">Navegador</span>
              </button>
            ) : (
              <Link
                className="feed-actions__action"
                to={target.href}
                state={item.kind === 'produto' ? productLinkState(location.pathname, location.search) : undefined}
                aria-label={target.openLabel}
              >
                <ArrowUpRight size={20} aria-hidden="true" />
                <span className="feed-actions__label">Abrir</span>
              </Link>
            )}
          </>
        )}
        <button
          type="button"
          className="feed-actions__action feed-actions__action--quiet"
          onClick={onPreview}
          aria-label="Ver a ficha do item"
        >
          <Info size={20} aria-hidden="true" />
          <span className="feed-actions__label">Ficha</span>
        </button>
      </div>
      {limited && (
        <p className="feed-limit" role="status">
          <span>Limite de {MAX_QUOTE_ITEMS} itens atingido.</span>
          <Link to="/orcamento">Pedir briefing</Link>
        </p>
      )}
      {/* A folha sai para o body: o trilho do feed anima com `transform`, que
          prende `position: fixed` e deixaria a folha abaixo do painel de seleção. */}
      {reasonFor && createPortal(<FeedReasonSheet product={reasonFor} onClose={() => setReasonFor(null)} />, document.body)}
    </>
  );
}

/** Z-073: folha do motivo, aberta uma vez depois de guardar. */
function FeedReasonSheet({ product, onClose }: { product: CatalogProduct; onClose: () => void }) {
  const cart = useQuoteCart();
  const layerRef = useRef<HTMLDivElement | null>(null);
  useDialogLayer({ open: true, layerRef, onEscape: onClose });
  const key = quoteItemKey(product.id);

  function done(motivo?: string) {
    cart.setItemReason(key, motivo);
    onClose();
  }

  return (
    <div className="feed-sheet" {...backdropDismissProps(onClose)}>
      <div className="feed-sheet__panel" ref={layerRef} role="dialog" aria-modal="true" aria-labelledby="feed-reason-title">
        <OverlayCloseButton onClick={onClose} aria-label="Fechar o motivo" />
        <QuoteReasonPicker
          itemName={product.name}
          titleId="feed-reason-title"
          onSave={done}
          onSkip={() => done(undefined)}
        />
      </div>
    </div>
  );
}

/** Prévia em folha inferior: o toque longo abre a ficha sem sair do feed. */
function FeedPreviewSheet({ item, onClose }: { item: FeedItem; onClose: () => void }) {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const target = feedItemTarget(item);
  useDialogLayer({ open: true, layerRef, onEscape: onClose });

  const product = item.kind === 'produto' ? item.product : null;

  return (
    <div className="feed-sheet" {...backdropDismissProps(onClose)}>
      <div className="feed-sheet__panel" ref={layerRef} role="dialog" aria-modal="true" aria-labelledby="feed-sheet-title">
        <OverlayCloseButton onClick={onClose} aria-label="Fechar a ficha" />
        {product && (
          <img
            className="feed-sheet__image"
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            decoding="async"
            onError={replaceBrokenProductImage}
          />
        )}
        <h2 id="feed-sheet-title">{target?.title || 'Este item'}</h2>
        <p>{target?.text || 'Escolha uma resposta para seguir no feed.'}</p>
        {target && <Link className="button button--primary" to={target.href} onClick={onClose}>{target.openLabel}</Link>}
      </div>
    </div>
  );
}

interface FeedItemSlotProps {
  item: FeedItem;
  context: FeedRenderContext;
  onNotice: (message: string) => void;
  /** Z-074: sinal de interesse para o ranking local da visita. */
  onEngage?: () => void;
}

/**
 * Z-054/G14: o item com os gestos. Toque duplo guarda (produto), toque longo
 * abre a ficha. Num link, o primeiro toque espera a janela do duplo toque — no
 * desktop (`pointer: fine`) a navegação continua acontecendo no mesmo toque.
 */
export function FeedItemSlot({ item, context, onNotice, onEngage }: FeedItemSlotProps) {
  const cart = useQuoteCart();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [flash, setFlash] = useState(false);
  const longPressTimer = useRef<number | null>(null);
  const tapTimer = useRef<number | null>(null);
  const pressedAnchor = useRef<HTMLAnchorElement | null>(null);
  const replaying = useRef(false);
  const suppressClick = useRef(false);
  const startPoint = useRef<{ x: number; y: number } | null>(null);
  const Renderer = feedRendererFor(item.kind);

  if (!Renderer) {
    reportClientError(new Error(`Tipo de item do feed sem renderizador: ${String(item.kind)}`));
    return null;
  }

  function clearLongPress() {
    if (longPressTimer.current !== null) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }

  function save() {
    if (item.kind !== 'produto') return;
    if (cart.selectionLimitReached || cart.itemCount >= MAX_QUOTE_ITEMS) {
      cart.setDrawerOpen(true, 'button');
      return;
    }
    cart.addProduct(item.product);
    trackFunnelEvent('feed_item_save', { item_tipo: shareType(item), origem: 'feed' });
    vibrate();
    setFlash(true);
    window.setTimeout(() => setFlash(false), 280);
    onEngage?.();
    onNotice(`${item.product.name} entrou na seleção.`);
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'touch') return;
    startPoint.current = { x: event.clientX, y: event.clientY };
    clearLongPress();
    longPressTimer.current = window.setTimeout(() => {
      longPressTimer.current = null;
      suppressClick.current = true;
      if (tapTimer.current !== null) {
        window.clearTimeout(tapTimer.current);
        tapTimer.current = null;
        pressedAnchor.current = null;
      }
      vibrate();
      setPreviewOpen(true);
    }, LONG_PRESS_MS);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const start = startPoint.current;
    if (!start) return;
    if (Math.abs(event.clientX - start.x) > MOVE_TOLERANCE_PX || Math.abs(event.clientY - start.y) > MOVE_TOLERANCE_PX) {
      clearLongPress();
    }
  }

  function endPress() {
    startPoint.current = null;
    clearLongPress();
  }

  function handleClickCapture(event: ReactMouseEvent<HTMLDivElement>) {
    if (replaying.current) {
      replaying.current = false;
      return;
    }
    if (suppressClick.current) {
      suppressClick.current = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const element = event.target as HTMLElement;
    if (element.closest('.feed-actions')) return;
    if (item.kind !== 'produto') return;
    if (tapTimer.current !== null) {
      window.clearTimeout(tapTimer.current);
      tapTimer.current = null;
      pressedAnchor.current = null;
      event.preventDefault();
      event.stopPropagation();
      save();
      return;
    }
    const anchor = element.closest('a');
    if (!anchor || !isTouchDevice()) return;
    event.preventDefault();
    event.stopPropagation();
    pressedAnchor.current = anchor;
    tapTimer.current = window.setTimeout(() => {
      tapTimer.current = null;
      const pending = pressedAnchor.current;
      pressedAnchor.current = null;
      if (!pending) return;
      replaying.current = true;
      pending.click();
    }, DOUBLE_TAP_MS);
  }

  return (
    <>
      <div
        className="feed-slot"
        onClickCapture={handleClickCapture}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endPress}
        onPointerCancel={endPress}
        onContextMenu={(event) => { if (isTouchDevice()) event.preventDefault(); }}
      >
        <Renderer item={item} context={context} />
        <FeedItemActions item={item} onPreview={() => setPreviewOpen(true)} onNotice={onNotice} onEngage={onEngage} />
        {flash && <span className="feed-slot__saved" aria-hidden="true"><Bookmark size={34} /></span>}
      </div>
      {previewOpen && createPortal(<FeedPreviewSheet item={item} onClose={() => setPreviewOpen(false)} />, document.body)}
    </>
  );
}
