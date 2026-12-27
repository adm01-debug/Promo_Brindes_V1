import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const animation = vi.hoisted(() => ({ finish: undefined as (() => void) | undefined, targets: [] as string[] }));

vi.mock('gsap', () => ({
  gsap: {
    set: vi.fn(),
    timeline: ({ onComplete }: { onComplete: () => void }) => {
      animation.finish = onComplete;
      const note = (target: Element | NodeListOf<Element>) => {
        const element = target instanceof Element ? target : target[0]!;
        animation.targets.push(element.className);
      };
      return { to: note, fromTo: note, revert: vi.fn() };
    },
  },
}));

import BoxOpening from './BoxOpening';

const items = [{ name: 'Copo', quantity: 100 }];
const setReducedMotion = (matches: boolean) => {
  window.matchMedia = vi.fn(() => ({ matches })) as unknown as typeof window.matchMedia;
};

describe('abertura da caixa do kit', () => {
  const originalMatchMedia = window.matchMedia;
  beforeEach(() => { animation.finish = undefined; animation.targets = []; setReducedMotion(false); });
  afterEach(() => { cleanup(); window.matchMedia = originalMatchMedia; });

  it('a mensagem entra na animação depois dos itens', async () => {
    render(<BoxOpening kitName="Kit" items={items} message="Boas-vindas!" />);
    await waitFor(() => expect(animation.finish).toBeDefined());
    expect(animation.targets).toEqual(['box-opening__lid', 'box-opening__item', 'box-opening__message']);
  });

  it('quando os itens saem sozinhos, a caixa para de pedir o toque e conta uma abertura só', async () => {
    const onOpen = vi.fn();
    render(<BoxOpening kitName="Kit" items={items} onOpen={onOpen} />);
    expect(screen.getByText('Toque para abrir a caixa')).toBeInTheDocument();
    await waitFor(() => expect(animation.finish).toBeDefined());
    act(() => animation.finish!());
    expect(screen.getByText('Caixa aberta')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button'));
    expect(onOpen.mock.calls).toEqual([['nao']]);
  });

  it('sem movimento a caixa já aparece aberta', () => {
    setReducedMotion(true);
    const onOpen = vi.fn();
    render(<BoxOpening kitName="Kit" items={items} onOpen={onOpen} />);
    expect(screen.getByText('Caixa aberta')).toBeInTheDocument();
    expect(onOpen.mock.calls).toEqual([['sim']]);
  });
});
