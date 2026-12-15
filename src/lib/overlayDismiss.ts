/**
 * N-042: o fundo de uma sobreposição só fecha num clique completo nele, ou seja,
 * pressionar e soltar no próprio fundo. Antes, fechava no `mousedown`, e quem
 * selecionava texto num campo do painel e soltava o mouse fora perdia o painel.
 */
const pressedOnBackdrop = new WeakSet<EventTarget>();
const dismissedByPointer = new WeakSet<EventTarget>();

interface BackdropEvent {
  target: EventTarget;
  currentTarget: EventTarget;
}

export function backdropDismissProps(onDismiss: () => void) {
  return {
    onMouseDown(event: BackdropEvent) {
      if (event.target === event.currentTarget) pressedOnBackdrop.add(event.currentTarget);
      else pressedOnBackdrop.delete(event.currentTarget);
    },
    onMouseUp(event: BackdropEvent) {
      // Apertou no fundo e soltou dentro do painel: o navegador ainda dispara o
      // clique no fundo (ancestral comum), mas não foi um clique no fundo.
      if (event.target !== event.currentTarget) pressedOnBackdrop.delete(event.currentTarget);
    },
    // N-187: no iOS o `click` em elemento sem indicação de clique não é
    // confiável; o par de eventos de ponteiro no próprio fundo é.
    onPointerDown(event: BackdropEvent) {
      if (event.target === event.currentTarget) pressedOnBackdrop.add(event.currentTarget);
      else pressedOnBackdrop.delete(event.currentTarget);
    },
    onPointerUp(event: BackdropEvent) {
      const startedHere = pressedOnBackdrop.has(event.currentTarget);
      pressedOnBackdrop.delete(event.currentTarget);
      if (!startedHere || event.target !== event.currentTarget) return;
      dismissedByPointer.add(event.currentTarget);
      onDismiss();
    },
    onClick(event: BackdropEvent) {
      // O `click` que segue o gesto de ponteiro já foi tratado; não fecha duas vezes.
      if (dismissedByPointer.has(event.currentTarget)) { dismissedByPointer.delete(event.currentTarget); return; }
      const startedHere = pressedOnBackdrop.has(event.currentTarget);
      pressedOnBackdrop.delete(event.currentTarget);
      if (startedHere && event.target === event.currentTarget) onDismiss();
    },
  };
}

/**
 * N-040: devolve o foco ao gatilho só se ele ainda estiver na página. Se o gatilho
 * saiu da tela (lista refeita, rota trocada), o foco vai para o conteúdo principal
 * em vez de cair no `body`, onde o leitor de tela perde o lugar.
 * `preventScroll`: devolver o foco nunca mexe na rolagem. Na troca de rota, um
 * focus que rola interrompe a ida ao topo do ScrollManager e o cliente chega à
 * página nova rolado (no Firefox, com o título fora da tela).
 */
export function restoreFocus(target: HTMLElement | null | undefined): void {
  if (target?.isConnected) {
    target.focus({ preventScroll: true });
    return;
  }
  document.getElementById('conteudo')?.focus({ preventScroll: true });
}
