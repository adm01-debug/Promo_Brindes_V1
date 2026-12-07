import { describe, expect, it, vi } from 'vitest';
import { backdropDismissProps, restoreFocus } from './overlayDismiss';

describe('fechamento pelo fundo (N-042)', () => {
  const backdrop = document.createElement('div');
  const panel = document.createElement('div');
  backdrop.append(panel);

  it('fecha só quando pressionar e soltar acontecem no próprio fundo', () => {
    const dismiss = vi.fn();
    const props = backdropDismissProps(dismiss);
    props.onMouseDown({ target: backdrop, currentTarget: backdrop });
    props.onClick({ target: backdrop, currentTarget: backdrop });
    expect(dismiss).toHaveBeenCalledTimes(1);
  });

  it('não fecha quando o gesto começa dentro do painel e termina no fundo (seleção de texto)', () => {
    const dismiss = vi.fn();
    const props = backdropDismissProps(dismiss);
    props.onMouseDown({ target: panel, currentTarget: backdrop });
    props.onClick({ target: backdrop, currentTarget: backdrop });
    expect(dismiss).not.toHaveBeenCalled();
  });

  it('não fecha quando aperta no fundo e solta dentro do painel', () => {
    const dismiss = vi.fn();
    const props = backdropDismissProps(dismiss);
    props.onMouseDown({ target: backdrop, currentTarget: backdrop });
    props.onMouseUp({ target: panel, currentTarget: backdrop });
    props.onClick({ target: backdrop, currentTarget: backdrop });
    expect(dismiss).not.toHaveBeenCalled();
  });

  it('não fecha num clique dentro do painel', () => {
    const dismiss = vi.fn();
    const props = backdropDismissProps(dismiss);
    props.onMouseDown({ target: panel, currentTarget: backdrop });
    props.onClick({ target: panel, currentTarget: backdrop });
    expect(dismiss).not.toHaveBeenCalled();
  });
});

describe('fechamento por ponteiro no fundo (N-187)', () => {
  const backdrop = document.createElement('div');
  const panel = document.createElement('div');
  backdrop.append(panel);

  it('fecha ao pressionar e soltar no fundo, antes de qualquer clique', () => {
    const dismiss = vi.fn();
    const props = backdropDismissProps(dismiss);
    props.onPointerDown({ target: backdrop, currentTarget: backdrop });
    props.onPointerUp({ target: backdrop, currentTarget: backdrop });
    expect(dismiss).toHaveBeenCalledTimes(1);
  });

  it('o clique que segue o gesto de ponteiro nao fecha uma segunda vez', () => {
    const dismiss = vi.fn();
    const props = backdropDismissProps(dismiss);
    props.onPointerDown({ target: backdrop, currentTarget: backdrop });
    props.onPointerUp({ target: backdrop, currentTarget: backdrop });
    props.onMouseDown({ target: backdrop, currentTarget: backdrop });
    props.onClick({ target: backdrop, currentTarget: backdrop });
    expect(dismiss).toHaveBeenCalledTimes(1);
  });

  it('nao fecha quando o gesto comeca no painel e solta no fundo', () => {
    const dismiss = vi.fn();
    const props = backdropDismissProps(dismiss);
    props.onPointerDown({ target: panel, currentTarget: backdrop });
    props.onPointerUp({ target: backdrop, currentTarget: backdrop });
    expect(dismiss).not.toHaveBeenCalled();
  });
});

describe('devolução de foco (N-040)', () => {
  it('volta ao gatilho quando ele ainda existe e ao conteúdo quando ele sumiu', () => {
    const main = document.createElement('main');
    main.id = 'conteudo';
    main.tabIndex = -1;
    const trigger = document.createElement('button');
    document.body.append(main, trigger);
    restoreFocus(trigger);
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
    restoreFocus(trigger);
    expect(document.activeElement).toBe(main);
    main.remove();
  });

  it('não rola a página ao devolver o foco, nem no gatilho nem no conteúdo', () => {
    const main = document.createElement('main');
    main.id = 'conteudo';
    main.tabIndex = -1;
    const trigger = document.createElement('button');
    document.body.append(main, trigger);
    const triggerFocus = vi.spyOn(trigger, 'focus');
    const mainFocus = vi.spyOn(main, 'focus');
    restoreFocus(trigger);
    expect(triggerFocus).toHaveBeenCalledWith({ preventScroll: true });
    trigger.remove();
    restoreFocus(trigger);
    expect(mainFocus).toHaveBeenCalledWith({ preventScroll: true });
    main.remove();
  });
});
