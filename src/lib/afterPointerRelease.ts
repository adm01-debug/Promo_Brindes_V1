// Z-105: o `blur` acontece no meio do clique (depois do `mousedown`). Um erro
// desenhado ali empurra o formulário e o `mouseup` cai em outro lugar. Com o
// ponteiro pressionado, a mudança espera soltar (o alvo do clique já está
// decidido); sem ponteiro (teclado), vale na hora. `mousedown`, e não
// `pointerdown`: no toque o `pointerup` vem antes do `blur`.
// Lista suspensa fica de fora: ela abre no `mousedown` (não há clique a perder) e o
// menu pode fechar sem `mouseup`, o que deixaria a fila presa.
let pressed = false;
let pending: Array<() => void> = [];

function release() {
  pressed = false;
  const queue = pending;
  pending = [];
  queue.forEach((apply) => apply());
}

if (typeof window !== 'undefined') {
  window.addEventListener('mousedown', (event) => {
    const onSelect = event.target instanceof Element && event.target.closest('select') !== null;
    if (event.button === 0 && !onSelect) pressed = true;
  }, true);
  window.addEventListener('mouseup', release, true);
  // Tecla pressionada depois de um clique sem `mouseup` (menu, diálogo) solta a fila.
  window.addEventListener('keydown', release, true);
  // Arrastar uma seleção de texto encerra o clique sem `mouseup`.
  window.addEventListener('dragend', release, true);
}

export function afterPointerRelease(apply: () => void) {
  if (pressed) pending.push(apply);
  else apply();
}
