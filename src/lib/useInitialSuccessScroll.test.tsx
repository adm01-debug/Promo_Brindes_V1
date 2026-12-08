import { act, render, renderHook } from '@testing-library/react';
import { useRef } from 'react';
import { useInitialSuccessScroll } from './useInitialSuccessScroll';

describe('rolagem inicial da confirmação', () => {
  it('reposiciona apenas na entrada do sucesso, não em atualizações posteriores', async () => {
    vi.useFakeTimers();
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const requestAnimationFrame = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 1;
    });
    const cancelAnimationFrame = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);
    const { rerender, unmount } = renderHook(({ active }) => useInitialSuccessScroll(active), { initialProps: { active: false } });

    rerender({ active: true });
    await act(async () => vi.runAllTimers());
    expect(scrollTo).toHaveBeenCalled();

    scrollTo.mockClear();
    rerender({ active: true });
    await act(async () => vi.runAllTimers());
    expect(scrollTo).not.toHaveBeenCalled();

    unmount();
    scrollTo.mockRestore();
    requestAnimationFrame.mockRestore();
    cancelAnimationFrame.mockRestore();
    vi.useRealTimers();
  });

  it.each(['wheel', 'touchstart', 'pointerdown', 'keydown'])('respeita a interação %s antes das tentativas atrasadas', async (eventName) => {
    vi.useFakeTimers();
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const requestAnimationFrame = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => window.setTimeout(() => callback(0), 16));
    const cancelAnimationFrame = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((handle) => window.clearTimeout(handle));
    const previousScrollBehavior = document.documentElement.style.scrollBehavior;
    const { unmount } = renderHook(() => useInitialSuccessScroll(true));

    expect(scrollTo).toHaveBeenCalledTimes(1);
    await act(async () => { window.dispatchEvent(new Event(eventName)); });
    await act(async () => { vi.runAllTimers(); });
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(document.documentElement.style.scrollBehavior).toBe(previousScrollBehavior);

    unmount();
    scrollTo.mockRestore();
    requestAnimationFrame.mockRestore();
    cancelAnimationFrame.mockRestore();
    vi.useRealTimers();
  });
});

// N-095: ao chegar à confirmação do orçamento, a rolagem ia para o topo mas o
// foco ficava onde estava — no botão de enviar, que acabou de sair da tela.
// Quem usa teclado perdia a posição e quem usa leitor de tela não ouvia a
// confirmação. Os casos de rolagem acima são anteriores a esta etapa e seguem
// como estavam; abaixo entra só o foco.
function Confirmacao({ active, comRef = true }: { active: boolean; comRef?: boolean }) {
  const titulo = useRef<HTMLHeadingElement>(null);
  useInitialSuccessScroll(active, comRef ? titulo : undefined);
  return (
    <>
      <h1 ref={titulo} tabIndex={-1}>Recebemos sua solicitação</h1>
      <button type="button">outro elemento focável</button>
    </>
  );
}

describe('useInitialSuccessScroll (N-095)', () => {
  let focusSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    focusSpy = vi.spyOn(HTMLHeadingElement.prototype, 'focus');
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it('põe o foco no título quando a confirmação aparece', () => {
    const { getByRole } = render(<Confirmacao active />);
    expect(getByRole('heading', { level: 1 })).toHaveFocus();
  });

  it('pede foco sem rolagem: o foco não pode disputar com o scrollToTop', () => {
    render(<Confirmacao active />);
    expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('não mexe no foco antes de haver confirmação', () => {
    const { getByRole } = render(<Confirmacao active={false} />);
    expect(getByRole('heading', { level: 1 })).not.toHaveFocus();
    expect(focusSpy).not.toHaveBeenCalled();
  });

  it('sem título, a rolagem continua funcionando e nada estoura', () => {
    const scrollSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    expect(() => render(<Confirmacao active comRef={false} />)).not.toThrow();
    expect(scrollSpy).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });
    expect(focusSpy).not.toHaveBeenCalled();
  });
});
