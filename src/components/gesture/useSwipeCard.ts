/**
 * Z-111: gesto de arrastar do modo escolha.
 *
 * Direita salva, esquerda descarta, cima abre. A decisão só acontece depois de
 * 35% da largura, de uma sacudida rápida (toque) ou de 80 px com mouse/touchpad
 * — no desktop, um deslize de touchpad não pode salvar produto sem querer (X16).
 * A trava de eixo entra aos 10 px: rolagem vertical continua sendo rolagem.
 */
import { useCallback, useRef, useState } from 'react';

export type SwipeDirection = 'save' | 'discard' | 'open';

export const SWIPE_COMMIT_RATIO = 0.35;
export const SWIPE_AXIS_LOCK_PX = 10;
export const SWIPE_NON_TOUCH_MIN_PX = 80;
/** px por ms: uma sacudida curta vale tanto quanto um arrasto longo. */
export const SWIPE_VELOCITY = 0.6;
const VELOCITY_MIN_PX = 20;

export interface SwipeCardPoint {
  clientX: number;
  clientY: number;
  /** `TimeEvent.timeStamp` do evento; só a diferença importa. */
  time: number;
  pointerType?: string;
}

export interface SwipeCardFrame {
  dx: number;
  dy: number;
  /** Eixo travado depois da histerese; `null` antes de 10 px. */
  axis: 'x' | 'y' | null;
  dragging: boolean;
}

export interface SwipeCardTracker {
  down: (point: SwipeCardPoint) => void;
  move: (point: SwipeCardPoint) => SwipeCardFrame;
  up: (point: SwipeCardPoint) => SwipeDirection | null;
  cancel: () => void;
}

export interface SwipeCardTrackerOptions {
  /** Largura da carta em px, para o limiar de 35%. */
  width: number;
  /** Falso para o cartão de trás da pilha: só a primeira carta aceita gesto. */
  enabled?: boolean;
}

function requiredDistance(width: number, pointerType: string): number {
  const ratio = Math.max(width, 1) * SWIPE_COMMIT_RATIO;
  if (pointerType === 'touch') return ratio;
  return Math.max(SWIPE_NON_TOUCH_MIN_PX, ratio);
}

export function createSwipeCardTracker(
  options: SwipeCardTrackerOptions,
  onCommit: (direction: SwipeDirection) => void,
): SwipeCardTracker {
  let start: SwipeCardPoint | null = null;
  let axis: 'x' | 'y' | null = null;

  const reset = () => {
    start = null;
    axis = null;
  };

  return {
    down(point) {
      if (options.enabled === false) return;
      start = point;
      axis = null;
    },
    move(point) {
      const origin = start;
      if (!origin) return { dx: 0, dy: 0, axis: null, dragging: false };
      const dx = point.clientX - origin.clientX;
      const dy = point.clientY - origin.clientY;
      if (!axis) {
        const biggest = Math.max(Math.abs(dx), Math.abs(dy));
        if (biggest < SWIPE_AXIS_LOCK_PX) return { dx, dy, axis: null, dragging: false };
        axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      }
      // Eixo vertical para baixo é rolagem da página; só a subida abre a ficha.
      const dragging = axis === 'x' || (axis === 'y' && dy < 0);
      return { dx: axis === 'x' ? dx : 0, dy: axis === 'y' ? dy : 0, axis, dragging };
    },
    up(point) {
      const origin = start;
      const locked = axis;
      reset();
      if (!origin || !locked) return null;
      const dx = point.clientX - origin.clientX;
      const dy = point.clientY - origin.clientY;
      const elapsed = Math.max(1, point.time - origin.time);
      const pointerType = point.pointerType ?? origin.pointerType ?? 'touch';

      if (locked === 'x') {
        const distance = Math.abs(dx);
        const velocityCommit = pointerType === 'touch'
          && distance >= VELOCITY_MIN_PX
          && distance / elapsed > SWIPE_VELOCITY;
        if (distance < requiredDistance(options.width, pointerType) && !velocityCommit) return null;
        const direction: SwipeDirection = dx > 0 ? 'save' : 'discard';
        onCommit(direction);
        return direction;
      }

      // Cima abre, mas precisa ser claramente vertical para não roubar a rolagem.
      if (dy >= 0 || Math.abs(dy) < Math.abs(dx) * 1.5) return null;
      if (Math.abs(dy) < requiredDistance(options.width, pointerType)) return null;
      onCommit('open');
      return 'open';
    },
    cancel: reset,
  };
}

/** Teclado equivalente ao gesto — a mesma API para botão e tecla. */
export function swipeDirectionFor(key: string): SwipeDirection | null {
  if (key === 'ArrowRight') return 'save';
  if (key === 'ArrowLeft') return 'discard';
  if (key === 'ArrowUp') return 'open';
  return null;
}

export interface SwipeCardHandlers {
  onPointerDown: (event: React.PointerEvent) => void;
  onPointerMove: (event: React.PointerEvent) => void;
  onPointerUp: (event: React.PointerEvent) => void;
  onPointerCancel: () => void;
}

export interface SwipeCardState {
  handlers: SwipeCardHandlers;
  /** Deslocamento visual da carta enquanto o dedo arrasta. */
  offset: { x: number; y: number };
  dragging: boolean;
}

export function useSwipeCard(
  width: number,
  onCommit: (direction: SwipeDirection) => void,
  enabled = true,
): SwipeCardState {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const commitRef = useRef(onCommit);
  commitRef.current = onCommit;
  const widthRef = useRef(width);
  widthRef.current = width;
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const trackerRef = useRef<SwipeCardTracker | null>(null);
  if (!trackerRef.current) {
    // A tela só mede a carta depois da primeira renderização: o tracker lê o valor atual.
    trackerRef.current = createSwipeCardTracker({
      get width() { return widthRef.current; },
      get enabled() { return enabledRef.current; },
    }, (direction) => commitRef.current(direction));
  }
  const tracker = trackerRef.current;

  const onPointerDown = useCallback((event: React.PointerEvent) => {
    tracker.down({ clientX: event.clientX, clientY: event.clientY, time: event.timeStamp, pointerType: event.pointerType });
  }, [tracker]);

  const onPointerMove = useCallback((event: React.PointerEvent) => {
    const frame = tracker.move({ clientX: event.clientX, clientY: event.clientY, time: event.timeStamp, pointerType: event.pointerType });
    if (frame.axis === null) return;
    setDragging(frame.dragging);
    setOffset({ x: frame.dragging ? frame.dx : 0, y: frame.axis === 'y' && frame.dragging ? frame.dy : 0 });
  }, [tracker]);

  const onPointerUp = useCallback((event: React.PointerEvent) => {
    tracker.up({ clientX: event.clientX, clientY: event.clientY, time: event.timeStamp, pointerType: event.pointerType });
    setDragging(false);
    setOffset({ x: 0, y: 0 });
  }, [tracker]);

  const onPointerCancel = useCallback(() => {
    tracker.cancel();
    setDragging(false);
    setOffset({ x: 0, y: 0 });
  }, [tracker]);

  return { handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel }, offset, dragging };
}
