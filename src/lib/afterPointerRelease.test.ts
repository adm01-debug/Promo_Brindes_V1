import { describe, expect, it, vi } from 'vitest';
import { afterPointerRelease } from './afterPointerRelease';

function fire(target: Element | Window, type: string, init: MouseEventInit = {}) {
  target.dispatchEvent(new MouseEvent(type, { bubbles: true, ...init }));
}

describe('afterPointerRelease (Z-105)', () => {
  it('espera o mouseup quando o botão principal está pressionado', () => {
    const apply = vi.fn();
    fire(document.body, 'mousedown');
    afterPointerRelease(apply);
    expect(apply).not.toHaveBeenCalled();
    fire(document.body, 'mouseup');
    expect(apply).toHaveBeenCalledTimes(1);
  });

  it('aplica na hora quando o clique é numa lista suspensa, que pode não devolver mouseup', () => {
    const select = document.body.appendChild(document.createElement('select'));
    const apply = vi.fn();
    fire(select, 'mousedown');
    afterPointerRelease(apply);
    expect(apply).toHaveBeenCalledTimes(1);
    select.remove();
  });

  it('não segura nada depois de um clique com o botão direito', () => {
    const apply = vi.fn();
    fire(document.body, 'mousedown', { button: 2 });
    afterPointerRelease(apply);
    expect(apply).toHaveBeenCalledTimes(1);
  });

  it('o teclado solta a fila se o mouseup nunca chegou', () => {
    const apply = vi.fn();
    fire(document.body, 'mousedown');
    afterPointerRelease(apply);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    expect(apply).toHaveBeenCalledTimes(1);
  });
});
