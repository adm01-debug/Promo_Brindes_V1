/**
 * Z-228: comemoração só onde existe motivo, e sem custo para quem pediu menos
 * movimento. Sem biblioteca: uns poucos quadrados em canvas, desenhados uma vez
 * e removidos sozinhos. `prefers-reduced-motion` e aba oculta desligam tudo.
 */

const PREFERE_MENOS_MOVIMENTO = '(prefers-reduced-motion: reduce)';

function podeCelebrar(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (document.visibilityState === 'hidden') return false;
  return typeof window.matchMedia === 'function' ? !window.matchMedia(PREFERE_MENOS_MOVIMENTO).matches : true;
}

export interface CelebrationOptions {
  /** Quantidade de peças; a comemoração é discreta de propósito. */
  pieces?: number;
  /** Duração total em ms. */
  duration?: number;
}

/**
 * Solta peças coloridas a partir do topo. Devolve `true` quando celebrou —
 * quem chama pode registrar evento só quando a celebração aconteceu.
 */
export function celebrate(options: CelebrationOptions = {}): boolean {
  if (!podeCelebrar()) return false;
  const total = Math.max(4, Math.min(40, options.pieces ?? 18));
  const duracao = Math.max(600, Math.min(3000, options.duration ?? 1600));
  const canvas = document.createElement('canvas');
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed', inset: '0', width: '100%', height: '100%',
    pointerEvents: 'none', zIndex: '60',
  } satisfies Partial<CSSStyleDeclaration>);
  document.body.appendChild(canvas);
  const context = canvas.getContext('2d');
  if (!context) {
    canvas.remove();
    return false;
  }
  context.scale(ratio, ratio);
  const cores = ['#1e6f4f', '#f0b429', '#2c8a63', '#e8e2d4'];
  const largura = window.innerWidth;
  const pecas = Array.from({ length: total }, (_, index) => ({
    x: (largura / total) * index + Math.random() * 12,
    y: -20 - Math.random() * 120,
    tamanho: 5 + Math.random() * 5,
    velocidade: 1.6 + Math.random() * 1.8,
    giro: Math.random() * Math.PI,
    cor: cores[index % cores.length] ?? cores[0] ?? '#1e6f4f',
  }));
  const inicio = performance.now();
  let quadro = 0;

  const desenhar = (agora: number) => {
    const decorrido = agora - inicio;
    context.clearRect(0, 0, canvas.width / ratio, canvas.height / ratio);
    for (const peca of pecas) {
      peca.y += peca.velocidade;
      peca.giro += 0.08;
      context.save();
      context.translate(peca.x, peca.y);
      context.rotate(peca.giro);
      context.fillStyle = peca.cor;
      context.fillRect(-peca.tamanho / 2, -peca.tamanho / 2, peca.tamanho, peca.tamanho);
      context.restore();
    }
    if (decorrido < duracao) quadro = window.requestAnimationFrame(desenhar);
    else canvas.remove();
  };
  quadro = window.requestAnimationFrame(desenhar);
  window.setTimeout(() => {
    window.cancelAnimationFrame(quadro);
    canvas.remove();
  }, duracao + 200);
  return true;
}
