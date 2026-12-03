/**
 * N-033: trava de rolagem da página com contagem de camadas. Cada sobreposição
 * guardava o `overflow` "anterior" e o restaurava ao fechar; com duas camadas
 * abertas (ex.: painel de seleção + confirmação), a primeira a fechar destravava
 * a página por baixo da outra, ou a última devolvia um `hidden` antigo e a
 * página ficava sem rolagem. Agora a página só destrava quando a última fecha.
 */
let locks = 0;
let originalOverflow = '';

export function lockBodyScroll(): () => void {
  if (locks === 0) {
    originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  locks += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks = Math.max(0, locks - 1);
    if (locks === 0) document.body.style.overflow = originalOverflow;
  };
}

/** Só para testes: zera o contador entre casos. */
export function resetBodyScrollLocksForTests(): void {
  locks = 0;
  originalOverflow = '';
  document.body.style.overflow = '';
}
