import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useBackgroundInert } from './useBackgroundInert';

function Layer({ open }: { open: boolean }) {
  useBackgroundInert(open);
  return null;
}

function landmarks(): [HTMLElement, HTMLElement, HTMLElement] {
  document.body.innerHTML = '';
  for (const tag of ['header', 'main', 'footer']) document.body.appendChild(document.createElement(tag));
  const elements = Array.from(document.querySelectorAll<HTMLElement>('header, main, footer'));
  if (elements.length !== 3) throw new Error('Marcos da página não montados.');
  return elements as [HTMLElement, HTMLElement, HTMLElement];
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('fundo inerte enquanto há sobreposição (N-043)', () => {
  it('marca cabeçalho, conteúdo e rodapé enquanto a camada está aberta', () => {
    const [header, main, footer] = landmarks();
    const first = render(<Layer open />);
    expect([header.inert, main.inert, footer.inert]).toEqual([true, true, true]);
    first.rerender(<Layer open={false} />);
    expect([header.inert, main.inert, footer.inert]).toEqual([false, false, false]);
  });

  it('só libera o fundo quando a última camada fecha', () => {
    const [header] = landmarks();
    const menu = render(<Layer open />);
    const drawer = render(<Layer open />);
    menu.rerender(<Layer open={false} />);
    expect(header.inert).toBe(true);
    drawer.unmount();
    expect(header.inert).toBe(false);
  });

  it('libera o fundo ao desmontar com a camada aberta', () => {
    const [main] = landmarks();
    const layer = render(<Layer open />);
    expect(main.inert).toBe(true);
    layer.unmount();
    expect(main.inert).toBe(false);
  });
});
