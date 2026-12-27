import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BackToTop } from './BackToTop';

const rolar = (y: number) => {
  Object.defineProperty(window, 'scrollY', { configurable: true, value: y });
  fireEvent.scroll(window);
};
const atalho = () => screen.queryByRole('button', { name: 'Voltar ao topo e ao início do conteúdo' });

describe('BackToTop', () => {
  afterEach(() => rolar(0));

  it('sai da frente enquanto a pessoa preenche um campo e volta depois', () => {
    render(<><input aria-label="Telefone" /><textarea aria-label="Recado" /><input type="checkbox" aria-label="Aceito" /><BackToTop /></>);
    act(() => rolar(2000));
    expect(atalho()).not.toBeNull();

    for (const nome of ['Telefone', 'Recado']) {
      const campo = screen.getByRole('textbox', { name: nome });
      act(() => campo.focus());
      expect(atalho()).toBeNull();
      // Rolar com o campo em foco não traz o botão de volta.
      act(() => rolar(2400));
      expect(atalho()).toBeNull();
      act(() => campo.blur());
      expect(atalho()).not.toBeNull();
    }

    act(() => screen.getByRole('checkbox', { name: 'Aceito' }).focus());
    expect(atalho()).not.toBeNull();
  });

  it('volta a aparecer quando o campo focado já saiu da tela', () => {
    render(<><input aria-label="Ordem" /><BackToTop /></>);
    const campo = screen.getByRole('textbox', { name: 'Ordem' });
    campo.getBoundingClientRect = () => ({ top: -1900, bottom: -1850 } as DOMRect);
    act(() => campo.focus());
    act(() => rolar(2000));
    expect(atalho()).not.toBeNull();
  });
});
