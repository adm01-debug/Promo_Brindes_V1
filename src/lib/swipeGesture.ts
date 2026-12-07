/**
 * N-185: deslize horizontal para trocar a foto do produto.
 *
 * O gesto só conta quando o movimento é claramente horizontal e passa do piso de
 * distância; assim a rolagem vertical da página continua funcionando e um toque
 * acidental não troca a imagem. Ponteiro de mouse fica de fora para não capturar
 * arrastos de seleção de texto no computador.
 */
export type SwipePoint = { clientX: number; clientY: number };

export type SwipeTracker = {
  onPointerDown: (event: SwipePoint & { pointerType?: string }) => void;
  onPointerUp: (event: SwipePoint) => void;
  onPointerCancel: () => void;
};

export const SWIPE_MIN_DISTANCE = 40;

export function createSwipeTracker(onSwipe: (direction: -1 | 1) => void, minDistance = SWIPE_MIN_DISTANCE): SwipeTracker {
  let origin: SwipePoint | null = null;
  return {
    onPointerDown(event) {
      if (event.pointerType === 'mouse') return;
      origin = { clientX: event.clientX, clientY: event.clientY };
    },
    onPointerUp(event) {
      const start = origin;
      origin = null;
      if (!start) return;
      const dx = event.clientX - start.clientX;
      const dy = event.clientY - start.clientY;
      if (Math.abs(dx) < minDistance || Math.abs(dx) <= Math.abs(dy)) return;
      // Deslizar para a esquerda avança para a foto seguinte, como as setas.
      onSwipe(dx < 0 ? 1 : -1);
    },
    onPointerCancel() {
      origin = null;
    },
  };
}
