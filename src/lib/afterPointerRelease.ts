// Z-105: o `blur` acontece no meio do clique (depois do `mousedown`). Um erro
// desenhado ali empurra o formulário e o `mouseup` cai em outro lugar. Com o
// ponteiro pressionado, a mudança espera soltar (o alvo do clique já está
// decidido); sem ponteiro (teclado), vale na hora. `mousedown`, e não
// `pointerdown`: no toque o `pointerup` vem antes do `blur`.
// Vale também para a lista suspensa: se o layout muda enquanto o menu abre, soltar o
// botão pode escolher uma opção sozinho. Como o menu pode fechar sem `mouseup`, quem
// chama calcula a mensagem só na hora de aplicar, com o estado daquele momento.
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
  // Sem `mouseup` (menu da lista, diálogo), a próxima tecla ou a escolha soltam a fila.
  // Na escolha, espera o React gravar o valor novo antes de avaliar.
  window.addEventListener('keydown', release, true);
  window.addEventListener('change', () => { if (pending.length) window.setTimeout(release, 0); }, true);
  // Arrastar uma seleção de texto encerra o clique sem `mouseup`.
  window.addEventListener('dragend', release, true);
}

export function afterPointerRelease(apply: () => void) {
  if (pressed) pending.push(apply);
  else apply();
}
