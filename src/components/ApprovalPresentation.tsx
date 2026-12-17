import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronsLeft, Grid3X3, Maximize, Minimize, X } from 'lucide-react';
import type { QuoteItem } from '../types';
import type { ApprovalSummary } from '../lib/approval';
import type { ApprovalUsageLine } from '../lib/approvalUsage';
import { replaceBrokenProductImage } from '../lib/images';
import './approval-presentation.css';

interface ApprovalPresentationProps {
  title: string;
  idea: string;
  author: string;
  version: number;
  items: QuoteItem[];
  reasons: Record<string, ApprovalUsageLine>;
  summary: ApprovalSummary;
  onClose: () => void;
}

/**
 * Z-208: modo apresentaÃ§Ã£o da aprovaÃ§Ã£o.
 *
 * Quem monta a campanha mostra a tela para a diretoria, ou manda o celular
 * espelhado na TV. Um item por slide, setas e toque, sem menu e sem preÃ§o
 * (ZD-03). Nada de transiÃ§Ã£o automÃ¡tica: quem apresenta decide quando virar.
 */
export default function ApprovalPresentation({ title, idea, author, version, items, reasons, summary, onClose }: ApprovalPresentationProps) {
  const [current, setCurrent] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [cursorHidden, setCursorHidden] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const cursorTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const total = items.length + 1;

  const goTo = useCallback((index: number) => {
    setCurrent(Math.max(0, Math.min(index, total - 1)));
    setShowGrid(false);
  }, [total]);
  const goNext = useCallback(() => goTo(current + 1), [current, goTo]);
  const goPrev = useCallback(() => goTo(current - 1), [current, goTo]);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen?.();
    else void shellRef.current?.requestFullscreen?.().catch(() => undefined);
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      switch (event.key) {
        case 'ArrowRight':
        case 'PageDown':
        case ' ':
          event.preventDefault();
          goNext();
          break;
        case 'ArrowLeft':
        case 'PageUp':
          event.preventDefault();
          goPrev();
          break;
        case 'Home':
          event.preventDefault();
          goTo(0);
          break;
        case 'End':
          event.preventDefault();
          goTo(total - 1);
          break;
        case 'g':
        case 'G':
          event.preventDefault();
          setShowGrid((value) => !value);
          break;
        case 'f':
        case 'F':
          event.preventDefault();
          toggleFullscreen();
          break;
        case 'Escape':
          if (showGrid) {
            event.preventDefault();
            setShowGrid(false);
            return;
          }
          // Em tela cheia o navegador sai da tela cheia primeiro; a segunda
          // tecla fecha o modo apresentacao.
          if (document.fullscreenElement) return;
          onClose();
          break;
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev, goTo, onClose, showGrid, toggleFullscreen, total]);

  useEffect(() => {
    function onChange() { setIsFullscreen(Boolean(document.fullscreenElement)); }
    function onMove() {
      setCursorHidden(false);
      clearTimeout(cursorTimer.current);
      cursorTimer.current = setTimeout(() => setCursorHidden(true), 3000);
    }
    document.addEventListener('fullscreenchange', onChange);
    window.addEventListener('mousemove', onMove);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      window.removeEventListener('mousemove', onMove);
      clearTimeout(cursorTimer.current);
    };
  }, []);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => { document.body.style.overflow = previous; };
  }, []);

  // Celular espelhado na TV: deslizar o dedo troca de slide.
  const touch = useRef<{ x: number; y: number } | null>(null);
  function onTouchStart(event: React.TouchEvent) {
    const point = event.touches[0];
    if (point) touch.current = { x: point.clientX, y: point.clientY };
  }
  function onTouchEnd(event: React.TouchEvent) {
    const start = touch.current;
    const point = event.changedTouches[0];
    touch.current = null;
    if (!start || !point) return;
    const dx = point.clientX - start.x;
    const dy = point.clientY - start.y;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    if (dx < 0) goNext(); else goPrev();
  }

  const item = current === 0 ? null : items[current - 1];
  const facts = useMemo(() => [
    summary.units ? `${summary.units.toLocaleString('pt-BR')} ${summary.units === 1 ? 'peÃ§a' : 'peÃ§as'}` : '',
    summary.items ? `${summary.kinds} ${summary.kinds === 1 ? 'item' : 'tipos de item'}` : '',
    summary.kits ? `${summary.kits} ${summary.kits === 1 ? 'kit' : 'kits'}` : '',
    summary.deadlineLabel ? `Prazo pretendido: ${summary.deadlineLabel}` : '',
  ].filter(Boolean), [summary]);

  return (
    <div
      ref={shellRef}
      className={`presentation${cursorHidden ? ' presentation--quiet' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Modo apresentaÃ§Ã£o da campanha"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="presentation__bar">
        <span className="presentation__brand">{author || 'Promo Brindes'}</span>
        <div className="presentation__tools">
          <button type="button" onClick={() => setShowGrid((value) => !value)} aria-pressed={showGrid} title="Todos os itens (G)">
            <Grid3X3 size={19} />
          </button>
          <button type="button" onClick={toggleFullscreen} title={isFullscreen ? 'Sair da tela cheia (F)' : 'Tela cheia (F)'}>
            {isFullscreen ? <Minimize size={19} /> : <Maximize size={19} />}
          </button>
          <button ref={closeRef} type="button" onClick={onClose} title="Sair (Esc)" aria-label="Sair do modo apresentaÃ§Ã£o">
            <X size={20} />
          </button>
        </div>
      </div>

      {showGrid ? (
        <div className="presentation__grid">
          <button type="button" className={current === 0 ? 'is-current' : ''} onClick={() => goTo(0)}>
            <span className="presentation__grid-title">{title}</span>
            <small>Capa</small>
          </button>
          {items.map((entry, index) => (
            <button key={entry.key} type="button" className={current === index + 1 ? 'is-current' : ''} onClick={() => goTo(index + 1)}>
              <img src={entry.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" onError={replaceBrokenProductImage} />
              <span>{entry.name}</span>
            </button>
          ))}
        </div>
      ) : (
        <div key={current} className="presentation__slide">
          {item ? (
            <>
              <div className="presentation__media">
                <img src={item.imageUrl} alt={item.name} referrerPolicy="no-referrer" onError={replaceBrokenProductImage} />
              </div>
              <div className="presentation__copy">
                <span className="presentation__step">{current} de {items.length}</span>
                <h2>{item.name}</h2>
                {item.colorName ? <p className="presentation__meta">Cor: {item.colorName}</p> : null}
                {item.kitGroupId ? <p className="presentation__meta">{item.kitName} Â· {item.kitQuantity} kits Ã— {item.unitsPerKit} un.</p> : null}
                {reasons[item.sku]?.motivo ? <p className="presentation__why">{reasons[item.sku]?.motivo}</p> : null}
                <p className="presentation__quantity">{item.quantity.toLocaleString('pt-BR')} un.</p>
              </div>
            </>
          ) : (
            <div className="presentation__cover">
              <h2>{title}</h2>
              {idea ? <p className="presentation__idea">â€œ{idea}â€</p> : null}
              <ul>
                {facts.map((fact) => <li key={fact}>{fact}</li>)}
              </ul>
              {author || version ? (
                <p className="presentation__signature">
                  {author ? `Montado por ${author}` : ''}{author && version ? ' Â· ' : ''}{version ? `versÃ£o ${version}` : ''}
                </p>
              ) : null}
            </div>
          )}
        </div>
      )}

      {!showGrid && (
        <>
          <button className="presentation__nav presentation__nav--prev" type="button" onClick={goPrev} disabled={current === 0} aria-label="Item anterior">
            <ArrowLeft size={26} />
          </button>
          <button className="presentation__nav presentation__nav--next" type="button" onClick={goNext} disabled={current >= total - 1} aria-label="PrÃ³ximo item">
            <ArrowRight size={26} />
          </button>
          <div className="presentation__dots" aria-hidden="true">
            {Array.from({ length: total }, (_, index) => (
              <span key={index} className={index === current ? 'is-current' : ''} />
            ))}
          </div>
          <p className="presentation__hint"><ChevronsLeft size={14} /> setas ou toque Â· G para ver todos Â· Esc para sair</p>
        </>
      )}
      <span className="sr-only" role="status" aria-live="polite">{item ? `${item.name}, item ${current} de ${items.length}` : `Capa: ${title}`}</span>
    </div>
  );
}
