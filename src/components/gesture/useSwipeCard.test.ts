import type { PointerEvent as ReactPointerEvent } from 'react';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  SWIPE_AXIS_LOCK_PX,
  SWIPE_NON_TOUCH_MIN_PX,
  createSwipeCardTracker,
  swipeDirectionFor,
  useSwipeCard,
} from './useSwipeCard';

const WIDTH = 320;

function tracker(onCommit = vi.fn()) {
  return { onCommit, instance: createSwipeCardTracker({ width: WIDTH }, onCommit) };
}

describe('gesto da carta (Z-111)', () => {
  it('direita salva, esquerda descarta e cima abre', () => {
    const save = tracker();
    save.instance.down({ clientX: 100, clientY: 200, time: 0, pointerType: 'touch' });
    save.instance.move({ clientX: 100 + WIDTH * 0.4, clientY: 202, time: 120, pointerType: 'touch' });
    expect(save.instance.up({ clientX: 100 + WIDTH * 0.4, clientY: 202, time: 160, pointerType: 'touch' })).toBe('save');

    const discard = tracker();
    discard.instance.down({ clientX: 200, clientY: 200, time: 0, pointerType: 'touch' });
    discard.instance.move({ clientX: 200 - WIDTH * 0.4, clientY: 200, time: 120, pointerType: 'touch' });
    expect(discard.instance.up({ clientX: 200 - WIDTH * 0.4, clientY: 200, time: 160, pointerType: 'touch' }))
      .toBe('discard');

    const open = tracker();
    open.instance.down({ clientX: 160, clientY: 300, time: 0, pointerType: 'touch' });
    open.instance.move({ clientX: 160, clientY: 300 - WIDTH * 0.4, time: 120, pointerType: 'touch' });
    expect(open.instance.up({ clientX: 160, clientY: 300 - WIDTH * 0.4, time: 160, pointerType: 'touch' }))
      .toBe('open');
  });

  it('soltar antes do limiar não decide nada', () => {
    const { instance, onCommit } = tracker();
    instance.down({ clientX: 100, clientY: 200, time: 0, pointerType: 'touch' });
    instance.move({ clientX: 130, clientY: 200, time: 400, pointerType: 'touch' });
    expect(instance.up({ clientX: 130, clientY: 200, time: 500, pointerType: 'touch' })).toBeNull();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('trava de eixo: abaixo de 10 px nada arrasta e o vertical para baixo não decide', () => {
    const { instance, onCommit } = tracker();
    instance.down({ clientX: 100, clientY: 200, time: 0, pointerType: 'touch' });
    const early = instance.move({ clientX: 100 + SWIPE_AXIS_LOCK_PX - 1, clientY: 200, time: 30, pointerType: 'touch' });
    expect(early.axis).toBeNull();
    expect(early.dragging).toBe(false);

    instance.down({ clientX: 100, clientY: 200, time: 0, pointerType: 'touch' });
    const scroll = instance.move({ clientX: 104, clientY: 260, time: 40, pointerType: 'touch' });
    expect(scroll.axis).toBe('y');
    expect(scroll.dragging).toBe(false);
    expect(instance.up({ clientX: 104, clientY: 260, time: 60, pointerType: 'touch' })).toBeNull();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('mouse e touchpad exigem 80 px; sacudida só vale no toque (X16)', () => {
    const mouse = tracker();
    mouse.instance.down({ clientX: 100, clientY: 200, time: 0, pointerType: 'mouse' });
    mouse.instance.move({ clientX: 100 + SWIPE_NON_TOUCH_MIN_PX - 6, clientY: 200, time: 600, pointerType: 'mouse' });
    expect(mouse.instance.up({ clientX: 100 + SWIPE_NON_TOUCH_MIN_PX - 6, clientY: 200, time: 620, pointerType: 'mouse' }))
      .toBeNull();
    expect(mouse.onCommit).not.toHaveBeenCalled();

    const shake = tracker();
    shake.instance.down({ clientX: 100, clientY: 200, time: 0, pointerType: 'mouse' });
    shake.instance.move({ clientX: 100 + SWIPE_NON_TOUCH_MIN_PX - 6, clientY: 200, time: 8, pointerType: 'mouse' });
    expect(shake.instance.up({ clientX: 100 + SWIPE_NON_TOUCH_MIN_PX - 6, clientY: 200, time: 12, pointerType: 'mouse' }))
      .toBeNull();
    expect(shake.onCommit).not.toHaveBeenCalled();
  });

  it('sacudida curta no toque decide pela velocidade', () => {
    const { instance, onCommit } = tracker();
    instance.down({ clientX: 100, clientY: 200, time: 0, pointerType: 'touch' });
    instance.move({ clientX: 150, clientY: 202, time: 10, pointerType: 'touch' });
    expect(instance.up({ clientX: 150, clientY: 202, time: 30, pointerType: 'touch' })).toBe('save');
    expect(onCommit).toHaveBeenCalledWith('save');
  });

  it('cancelar e carta desabilitada não decidem', () => {
    const { instance, onCommit } = tracker();
    instance.down({ clientX: 100, clientY: 200, time: 0, pointerType: 'touch' });
    instance.cancel();
    expect(instance.up({ clientX: 300, clientY: 200, time: 100, pointerType: 'touch' })).toBeNull();

    const disabledCommit = vi.fn();
    const disabled = createSwipeCardTracker({ width: WIDTH, enabled: false }, disabledCommit);
    disabled.down({ clientX: 100, clientY: 200, time: 0, pointerType: 'touch' });
    disabled.move({ clientX: 300, clientY: 200, time: 80, pointerType: 'touch' });
    expect(disabled.up({ clientX: 300, clientY: 200, time: 100, pointerType: 'touch' })).toBeNull();
    expect(disabledCommit).not.toHaveBeenCalled();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('teclado usa a mesma decisão do gesto', () => {
    expect(swipeDirectionFor('ArrowRight')).toBe('save');
    expect(swipeDirectionFor('ArrowLeft')).toBe('discard');
    expect(swipeDirectionFor('ArrowUp')).toBe('open');
    expect(swipeDirectionFor('Enter')).toBeNull();
  });
});

describe('useSwipeCard', () => {
  it('o limiar de 35% acompanha a largura medida depois da primeira renderização', () => {
    const onCommit = vi.fn();
    const { result, rerender } = renderHook(({ width }) => useSwipeCard(width, onCommit), { initialProps: { width: 320 } });
    rerender({ width: 480 });

    const event = (clientX: number, timeStamp: number) => (
      { clientX, clientY: 200, timeStamp, pointerType: 'touch' } as unknown as ReactPointerEvent
    );
    const drag = (distance: number) => act(() => {
      result.current.handlers.onPointerDown(event(100, 0));
      result.current.handlers.onPointerMove(event(100 + distance, 900));
      result.current.handlers.onPointerUp(event(100 + distance, 1000));
    });

    // 130 px passa de 35% de 320 (112), mas não de 35% de 480 (168).
    drag(130);
    expect(onCommit).not.toHaveBeenCalled();
    drag(180);
    expect(onCommit).toHaveBeenCalledWith('save');
  });
});
