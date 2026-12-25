/**
 * Revelação em pontos da prévia "ver com minha marca".
 *
 * O produto com o logo se forma em pontos e a imagem pronta aparece por baixo.
 * É só apresentação: o canvas composto (o que o cliente salva) não é alterado.
 * Quando o aparelho pede menos movimento, quando não há canvas 2D ou quando a
 * foto não rende pontos suficientes, nada toca e a imagem aparece direto.
 */

/** Duração total, em segundos. */
export const REVEAL_SECONDS = 2.6;
/** Lado máximo da cópia reduzida usada para achar o contorno. */
export const REVEAL_SAMPLE_SIDE = 280;
/** Abaixo disso a foto não forma figura reconhecível: melhor não animar. */
export const REVEAL_MIN_POINTS = 200;

const INNER_POINTS = 4200;
const EDGE_POINTS = 2600;
const BACKGROUND_DISTANCE = 42;
const EDGE_CONTRAST = 30;
const TILE_COLOR = '#f4f2ec';
const INK_COLOR = '#111410';

export interface RevealPoint {
  /** Destino, em pixels da cópia reduzida. */
  tx: number;
  ty: number;
  /** Partida, na mesma escala (pode cair fora da foto). */
  sx: number;
  sy: number;
  size: number;
  alpha: number;
  delay: number;
  phase: number;
}

export interface RevealLayout {
  /** Largura do quadro, em pixels do canvas. */
  side: number;
  /** Altura do quadro; igual a `side` no quadro quadrado da janela do produto. */
  boxHeight: number;
  /** Onde a foto cai dentro do quadro (`object-fit: contain`). */
  offsetX: number;
  offsetY: number;
  scale: number;
  /** Tamanho da foto dentro do quadro. */
  width: number;
  height: number;
  /** Fundo liso da foto (ex.: branco), para a tampa não trocar de cor na revelação. */
  photoColor: string | null;
}

function clamp01(value: number): number {
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

/**
 * Cor de fundo da foto, pela média dos quatro cantos. Devolve `null` quando a
 * foto tem transparência de verdade (o alfa já separa o produto) ou quando os
 * cantos não combinam entre si (foto de cena, sem fundo liso).
 */
function backgroundColor(data: Uint8ClampedArray, width: number, height: number): [number, number, number] | null {
  if (width < 1 || height < 1 || data.length < width * height * 4) return null;
  const cantos = [0, width - 1, (height - 1) * width, (height - 1) * width + width - 1];
  let r = 0;
  let g = 0;
  let b = 0;
  for (const canto of cantos) {
    const p = canto * 4;
    if ((data[p + 3] ?? 0) < 240) return null;
    r += data[p] ?? 0;
    g += data[p + 1] ?? 0;
    b += data[p + 2] ?? 0;
  }
  r /= 4;
  g /= 4;
  b /= 4;
  for (const canto of cantos) {
    const p = canto * 4;
    const dr = (data[p] ?? 0) - r;
    const dg = (data[p + 1] ?? 0) - g;
    const db = (data[p + 2] ?? 0) - b;
    if (dr * dr + dg * dg + db * db > BACKGROUND_DISTANCE * BACKGROUND_DISTANCE) return null;
  }
  return [r, g, b];
}

/** Cor CSS do fundo liso da foto, ou `null` quando ela não tem fundo liso. */
export function revealPhotoColor(data: Uint8ClampedArray, width: number, height: number): string | null {
  const fundo = backgroundColor(data, width, height);
  return fundo ? `rgb(${Math.round(fundo[0])}, ${Math.round(fundo[1])}, ${Math.round(fundo[2])})` : null;
}

/**
 * Escolhe os pontos a partir dos pixels RGBA da cópia reduzida. Pontos de
 * borda (contorno do produto e do logo) saem mais fortes; o miolo, mais leve.
 * `random` é injetável para o teste ser determinístico; `share` (0 a 1) reduz a
 * quantidade de pontos para quadros pequenos, como as miniaturas da conta.
 */
export function sampleRevealPoints(data: Uint8ClampedArray, width: number, height: number, random: () => number = Math.random, share = 1): RevealPoint[] {
  const total = width * height;
  if (width < 5 || height < 5 || data.length < total * 4) return [];
  const fundo = backgroundColor(data, width, height);
  const mascara = new Uint8Array(total);
  const brilho = new Float32Array(total);
  for (let i = 0; i < total; i += 1) {
    const p = i * 4;
    const r = data[p] ?? 0;
    const g = data[p + 1] ?? 0;
    const b = data[p + 2] ?? 0;
    brilho[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    if ((data[p + 3] ?? 0) <= 20) continue;
    if (fundo) {
      const dr = r - fundo[0];
      const dg = g - fundo[1];
      const db = b - fundo[2];
      if (dr * dr + dg * dg + db * db < BACKGROUND_DISTANCE * BACKGROUND_DISTANCE) continue;
    }
    mascara[i] = 1;
  }

  const miolo: number[] = [];
  const borda: number[] = [];
  for (let y = 2; y < height - 2; y += 1) {
    for (let x = 2; x < width - 2; x += 1) {
      const q = y * width + x;
      if (!mascara[q]) continue;
      const naBorda = !mascara[q - 2] || !mascara[q + 2] || !mascara[q - 2 * width] || !mascara[q + 2 * width]
        || Math.abs((brilho[q] ?? 0) - (brilho[q + 2] ?? 0)) > EDGE_CONTRAST
        || Math.abs((brilho[q] ?? 0) - (brilho[q + 2 * width] ?? 0)) > EDGE_CONTRAST;
      (naBorda ? borda : miolo).push(q);
    }
  }

  const pontos: RevealPoint[] = [];
  const centroX = width / 2;
  const centroY = height / 2;
  const alcance = Math.max(width, height);
  const criar = (lista: number[], quantidade: number, ehBorda: boolean) => {
    const limite = Math.min(quantidade, lista.length);
    for (let k = 0; k < limite; k += 1) {
      const q = lista[Math.min(lista.length - 1, Math.floor(random() * lista.length))] ?? 0;
      const tx = q % width;
      const ty = Math.floor(q / width);
      const angulo = random() * Math.PI * 2;
      const raio = alcance * (0.3 + random() * 0.42);
      pontos.push({
        tx,
        ty,
        sx: centroX + Math.cos(angulo) * raio,
        sy: centroY + Math.sin(angulo) * raio,
        size: ehBorda ? 1.3 : 0.85 + random() * 0.45,
        alpha: ehBorda ? 0.9 : 0.22 + random() * 0.4,
        // Monta de baixo para cima, como na proposta aprovada.
        delay: (1 - ty / height) * 0.45 + random() * 0.25,
        phase: random() * Math.PI * 2,
      });
    }
  };
  const parte = Math.min(1, Math.max(0, share));
  criar(miolo, Math.round(INNER_POINTS * parte), false);
  criar(borda, Math.round(EDGE_POINTS * parte), true);
  return pontos;
}

/** Encaixa a foto no quadro do mesmo jeito que o `object-fit: contain` da `<img>`; sem `boxHeight` o quadro é quadrado. */
export function revealLayout(side: number, sampleWidth: number, sampleHeight: number, photoColor: string | null = null, boxHeight: number = side): RevealLayout {
  const scale = Math.min(side / Math.max(sampleWidth, 1), boxHeight / Math.max(sampleHeight, 1));
  return {
    side,
    boxHeight,
    scale,
    offsetX: (side - sampleWidth * scale) / 2,
    offsetY: (boxHeight - sampleHeight * scale) / 2,
    width: sampleWidth * scale,
    height: sampleHeight * scale,
    photoColor,
  };
}

/**
 * Desenha um instante da revelação. O quadro começa tampando a imagem pronta
 * com a cor do quadro (e, sobre a foto, com o fundo liso dela); os pontos chegam, a tampa some e os pontos somem depois.
 */
export function drawRevealFrame(ctx: CanvasRenderingContext2D, pontos: readonly RevealPoint[], seconds: number, layout: RevealLayout, tileColor: string = TILE_COLOR): void {
  const { side, boxHeight, scale, offsetX, offsetY } = layout;
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, side, boxHeight);
  const tampa = 1 - clamp01((seconds - 1.5) / 0.8);
  if (tampa > 0) {
    ctx.globalAlpha = tampa;
    ctx.fillStyle = tileColor;
    ctx.fillRect(0, 0, side, boxHeight);
    if (layout.photoColor) {
      ctx.fillStyle = layout.photoColor;
      ctx.fillRect(offsetX, offsetY, layout.width, layout.height);
    }
  }
  const some = 1 - clamp01((seconds - 1.8) / 0.8);
  if (some > 0) {
    ctx.fillStyle = INK_COLOR;
    for (const ponto of pontos) {
      const avanco = clamp01((seconds - ponto.delay) / 0.9);
      if (avanco <= 0) continue;
      const suave = 1 - (1 - avanco) ** 3;
      const tremor = avanco >= 1 ? 0.35 : 0;
      const x = ponto.sx + (ponto.tx - ponto.sx) * suave + Math.sin(seconds * 5 + ponto.phase) * tremor;
      const y = ponto.sy + (ponto.ty - ponto.sy) * suave + Math.cos(seconds * 4 + ponto.phase) * tremor;
      const lado = Math.max(1, ponto.size * scale);
      ctx.globalAlpha = ponto.alpha * avanco * some;
      ctx.fillRect(offsetX + x * scale, offsetY + y * scale, lado, lado);
    }
  }
  ctx.globalAlpha = 1;
}

export interface RevealOptions {
  /** Duração total, em segundos; o ritmo interno acompanha. Padrão: `REVEAL_SECONDS`. */
  seconds?: number;
  /** Parte dos pontos a usar (0 a 1), para quadros pequenos. Padrão: 1. */
  share?: number;
  /** Cor do quadro por baixo da foto. Padrão: a da janela do produto. */
  tileColor?: string;
}

/** `true` quando o aparelho pede menos movimento (ou não sabe responder). */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Toca a revelação em `overlay`, que fica por cima da `<img>` da prévia.
 * Devolve a função que cancela, ou `null` quando não é para animar — nesse
 * caso quem chamou tira o overlay e a imagem pronta aparece direto.
 */
export function startParticleReveal(
  overlay: HTMLCanvasElement,
  source: HTMLCanvasElement | HTMLImageElement,
  onDone: () => void,
  options: RevealOptions = {},
): (() => void) | null {
  if (prefersReducedMotion() || typeof requestAnimationFrame !== 'function') return null;
  const origemLargura = 'naturalWidth' in source ? source.naturalWidth : source.width;
  const origemAltura = 'naturalHeight' in source ? source.naturalHeight : source.height;
  if (!origemLargura || !origemAltura) return null;
  const duracao = options.seconds && options.seconds > 0 ? options.seconds : REVEAL_SECONDS;
  const velocidade = REVEAL_SECONDS / duracao;
  try {
    const escala = Math.min(1, REVEAL_SAMPLE_SIDE / Math.max(origemLargura, origemAltura));
    const largura = Math.max(1, Math.round(origemLargura * escala));
    const altura = Math.max(1, Math.round(origemAltura * escala));
    const amostra = document.createElement('canvas');
    amostra.width = largura;
    amostra.height = altura;
    const leitura = amostra.getContext('2d', { willReadFrequently: true });
    if (!leitura) return null;
    leitura.drawImage(source, 0, 0, largura, altura);
    const pixels = leitura.getImageData(0, 0, largura, altura).data;
    const pontos = sampleRevealPoints(pixels, largura, altura, Math.random, options.share ?? 1);
    if (pontos.length < REVEAL_MIN_POINTS) return null;

    const densidade = Math.min(typeof window.devicePixelRatio === 'number' ? window.devicePixelRatio : 1, 2);
    const lado = Math.max(1, Math.round((overlay.clientWidth || REVEAL_SAMPLE_SIDE) * densidade));
    const alto = overlay.clientHeight ? Math.max(1, Math.round(overlay.clientHeight * densidade)) : lado;
    overlay.width = lado;
    overlay.height = alto;
    const ctx = overlay.getContext('2d');
    if (!ctx) return null;
    const layout = revealLayout(lado, largura, altura, revealPhotoColor(pixels, largura, altura), alto);

    let quadro = 0;
    let inicio = -1;
    let cancelado = false;
    // O primeiro quadro sai já, antes da pintura: a imagem pronta não pisca.
    drawRevealFrame(ctx, pontos, 0, layout, options.tileColor);
    const passo = (agora: number) => {
      if (cancelado) return;
      if (inicio < 0) inicio = agora;
      const segundos = ((agora - inicio) / 1000) * velocidade;
      if (segundos >= REVEAL_SECONDS) {
        onDone();
        return;
      }
      drawRevealFrame(ctx, pontos, segundos, layout, options.tileColor);
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => {
      cancelado = true;
      cancelAnimationFrame(quadro);
    };
  } catch {
    // Canvas bloqueado (CORS) ou sem memória: a prévia continua valendo sem o efeito.
    return null;
  }
}
