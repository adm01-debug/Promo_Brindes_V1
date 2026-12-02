import { afterEach, describe, expect, it } from 'vitest';
import { lockBodyScroll, resetBodyScrollLocksForTests } from './scrollLock';

describe('trava de rolagem com camadas (N-033)', () => {
  afterEach(() => resetBodyScrollLocksForTests());

  it('só destrava quando a última camada fecha, em qualquer ordem', () => {
    const drawer = lockBodyScroll();
    const confirm = lockBodyScroll();
    drawer();
    expect(document.body.style.overflow).toBe('hidden');
    confirm();
    expect(document.body.style.overflow).toBe('');
  });

  it('devolve o overflow original e ignora liberação repetida', () => {
    document.body.style.overflow = 'clip';
    const release = lockBodyScroll();
    const other = lockBodyScroll();
    release();
    release();
    expect(document.body.style.overflow).toBe('hidden');
    other();
    expect(document.body.style.overflow).toBe('clip');
  });
});
