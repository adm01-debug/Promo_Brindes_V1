import { describe, expect, it, vi } from 'vitest';
import { SWIPE_MIN_DISTANCE, createSwipeTracker } from './swipeGesture';

describe('deslize na galeria (N-185)', () => {
  it('deslizar para a esquerda avança e para a direita volta', () => {
    const onSwipe = vi.fn();
    const tracker = createSwipeTracker(onSwipe);
    tracker.onPointerDown({ clientX: 200, clientY: 100, pointerType: 'touch' });
    tracker.onPointerUp({ clientX: 200 - SWIPE_MIN_DISTANCE - 20, clientY: 104 });
    tracker.onPointerDown({ clientX: 60, clientY: 100, pointerType: 'touch' });
    tracker.onPointerUp({ clientX: 60 + SWIPE_MIN_DISTANCE + 20, clientY: 96 });
    expect(onSwipe.mock.calls).toEqual([[1], [-1]]);
  });

  it('movimento curto ou predominantemente vertical não troca a foto', () => {
    const onSwipe = vi.fn();
    const tracker = createSwipeTracker(onSwipe);
    tracker.onPointerDown({ clientX: 100, clientY: 100, pointerType: 'touch' });
    tracker.onPointerUp({ clientX: 100 + SWIPE_MIN_DISTANCE - 1, clientY: 100 });
    tracker.onPointerDown({ clientX: 100, clientY: 100, pointerType: 'touch' });
    tracker.onPointerUp({ clientX: 100 + SWIPE_MIN_DISTANCE + 30, clientY: 100 + SWIPE_MIN_DISTANCE + 60 });
    expect(onSwipe).not.toHaveBeenCalled();
  });

  it('cancelar o gesto e soltar sem pressionar não disparam nada', () => {
    const onSwipe = vi.fn();
    const tracker = createSwipeTracker(onSwipe);
    tracker.onPointerDown({ clientX: 200, clientY: 100, pointerType: 'touch' });
    tracker.onPointerCancel();
    tracker.onPointerUp({ clientX: 20, clientY: 100 });
    expect(onSwipe).not.toHaveBeenCalled();
  });

  it('o mouse fica de fora, para não capturar arrasto de seleção', () => {
    const onSwipe = vi.fn();
    const tracker = createSwipeTracker(onSwipe);
    tracker.onPointerDown({ clientX: 200, clientY: 100, pointerType: 'mouse' });
    tracker.onPointerUp({ clientX: 20, clientY: 100 });
    expect(onSwipe).not.toHaveBeenCalled();
  });
});
