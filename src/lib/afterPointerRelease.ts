// Z-105: o `blur` acontece no meio do clique (depois do `mousedown`). Um erro
// desenhado ali empurra o formulário e o `mouseup` cai em outro lugar. Com o
// ponteiro pressionado, a mudança espera soltar (o alvo do clique já está
// decidido); sem ponteiro (teclado), vale na hora. `mousedown`, e não
// `pointerdown`: no toque o `pointerup` vem antes do `blur`.
let pressed = false;
let pending: Array<() => void> = [];

function release() {
  pressed = false;
  const queue = pending;
  pending = [];
  queue.forEach((apply) => apply());
}

if (typeof window !== 'undefined') {
  window.addEventListener('mousedown', (event) => { if (event.button === 0) pressed = true; }, true);
  window.addEventListener('mouseup', release, true);
  // Arrastar uma seleção de texto encerra o clique sem `mouseup`.
  window.addEventListener('dragend', release, true);
}

export function afterPointerRelease(apply: () => void) {
  if (pressed) pending.push(apply);
  else apply();
}
