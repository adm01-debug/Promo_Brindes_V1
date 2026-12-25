import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  REVEAL_MIN_POINTS,
  REVEAL_SECONDS,
  drawRevealFrame,
  prefersReducedMotion,
  revealLayout,
  revealPhotoColor,
  sampleRevealPoints,
  startParticleReveal,
  type RevealPoint,
} from './particleReveal';

type Rgba = [number, number, number, number];

/** Imagem RGBA sintética: `pintar` decide a cor de cada pixel. */
function imagem(width: number, height: number, pintar: (x: number, y: number) => Rgba): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      data.set(pintar(x, y), (y * width + x) * 4);
    }
  }
  return data;
}

/** Sorteio com semente: o mesmo teste dá sempre os mesmos pontos. */
function sorteio(semente = 7): () => number {
  let estado = semente;
  return () => {
    estado = (estado * 1664525 + 1013904223) >>> 0;
    return estado / 4294967296;
  };
}

const BRANCO: Rgba = [255, 255, 255, 255];
const VAZIO: Rgba = [0, 0, 0, 0];
const BEGE: Rgba = [214, 202, 176, 255];
const VERDE: Rgba = [31, 90, 82, 255];

const dentroDoProduto = (x: number, y: number) => x >= 20 && x < 60 && y >= 20 && y < 60;
const dentroDoLogo = (x: number, y: number) => x >= 34 && x < 46 && y >= 34 && y < 46;

describe('sampleRevealPoints', () => {
  it('em foto de fundo branco, os pontos caem só sobre o produto', () => {
    const data = imagem(80, 80, (x, y) => (dentroDoProduto(x, y) ? BEGE : BRANCO));
    const pontos = sampleRevealPoints(data, 80, 80, sorteio());
    expect(pontos.length).toBeGreaterThan(REVEAL_MIN_POINTS);
    expect(pontos.every((p) => dentroDoProduto(p.tx, p.ty))).toBe(true);
  });

  it('em PNG transparente, usa o alfa para separar o produto', () => {
    const data = imagem(80, 80, (x, y) => (dentroDoProduto(x, y) ? BEGE : VAZIO));
    const pontos = sampleRevealPoints(data, 80, 80, sorteio());
    expect(pontos.length).toBeGreaterThan(REVEAL_MIN_POINTS);
    expect(pontos.every((p) => dentroDoProduto(p.tx, p.ty))).toBe(true);
  });

  it('o contorno do logo vira ponto forte, não some dentro do produto', () => {
    const data = imagem(80, 80, (x, y) => {
      if (dentroDoLogo(x, y)) return VERDE;
      return dentroDoProduto(x, y) ? BEGE : BRANCO;
    });
    const pontos = sampleRevealPoints(data, 80, 80, sorteio());
    const fortesNoLogo = pontos.filter((p) => p.alpha === 0.9 && p.tx >= 31 && p.tx < 47 && p.ty >= 31 && p.ty < 47);
    expect(fortesNoLogo.length).toBeGreaterThan(20);
  });

  it('foto de cena (cantos diferentes entre si) não perde o produto: tudo conta', () => {
    const data = imagem(80, 80, (x) => (x < 40 ? [20, 20, 20, 255] : [240, 240, 240, 255]));
    const pontos = sampleRevealPoints(data, 80, 80, sorteio());
    expect(pontos.length).toBeGreaterThan(REVEAL_MIN_POINTS);
    expect(pontos.some((p) => p.tx < 40)).toBe(true);
    expect(pontos.some((p) => p.tx >= 40)).toBe(true);
  });

  it('produto da cor do fundo não rende pontos (quem chama desiste de animar)', () => {
    const data = imagem(80, 80, () => BRANCO);
    expect(sampleRevealPoints(data, 80, 80, sorteio())).toEqual([]);
  });

  it('recusa imagem pequena demais ou buffer incompleto', () => {
    expect(sampleRevealPoints(new Uint8ClampedArray(4 * 4 * 4), 4, 4)).toEqual([]);
    expect(sampleRevealPoints(new Uint8ClampedArray(10), 80, 80)).toEqual([]);
  });

  it('monta de baixo para cima: quem está embaixo começa antes', () => {
    const data = imagem(80, 80, (x, y) => (dentroDoProduto(x, y) ? BEGE : BRANCO));
    const pontos = sampleRevealPoints(data, 80, 80, sorteio());
    const media = (lista: RevealPoint[]) => lista.reduce((soma, p) => soma + p.delay, 0) / lista.length;
    expect(media(pontos.filter((p) => p.ty > 50))).toBeLessThan(media(pontos.filter((p) => p.ty < 30)));
    expect(Math.max(...pontos.map((p) => p.delay + 0.9))).toBeLessThan(REVEAL_SECONDS);
  });
});

describe('revealPhotoColor', () => {
  it('devolve o fundo liso da foto', () => {
    expect(revealPhotoColor(imagem(80, 80, (x, y) => (dentroDoProduto(x, y) ? BEGE : BRANCO)), 80, 80)).toBe('rgb(255, 255, 255)');
  });

  it('não inventa fundo em PNG transparente, foto de cena ou buffer incompleto', () => {
    expect(revealPhotoColor(imagem(80, 80, () => VAZIO), 80, 80)).toBeNull();
    expect(revealPhotoColor(imagem(80, 80, (x) => (x < 40 ? [20, 20, 20, 255] : [240, 240, 240, 255])), 80, 80)).toBeNull();
    expect(revealPhotoColor(new Uint8ClampedArray(8), 80, 80)).toBeNull();
  });
});

describe('revealLayout', () => {
  it('encaixa foto deitada como object-fit: contain', () => {
    expect(revealLayout(400, 200, 100)).toEqual({ side: 400, boxHeight: 400, scale: 2, offsetX: 0, offsetY: 100, width: 400, height: 200, photoColor: null });
  });

  it('encaixa foto em pé centralizada na horizontal', () => {
    expect(revealLayout(400, 100, 200, 'rgb(255, 255, 255)')).toEqual({ side: 400, boxHeight: 400, scale: 2, offsetX: 100, offsetY: 0, width: 200, height: 400, photoColor: 'rgb(255, 255, 255)' });
  });
});

function contextoFalso() {
  const chamadas: { alpha: number; estilo: string; x: number; y: number; w: number; h: number }[] = [];
  const ctx = {
    globalAlpha: 1,
    fillStyle: '',
    clearRect: vi.fn(),
    drawImage: vi.fn(),
    getImageData: vi.fn(),
    fillRect(x: number, y: number, w: number, h: number) {
      chamadas.push({ alpha: ctx.globalAlpha, estilo: String(ctx.fillStyle), x, y, w, h });
    },
  };
  return { ctx, chamadas };
}

const ponto: RevealPoint = { tx: 10, ty: 20, sx: 100, sy: 100, size: 1.3, alpha: 0.9, delay: 0, phase: 0 };
const layout = revealLayout(200, 100, 100);

describe('drawRevealFrame', () => {
  it('no começo tampa a imagem pronta e ainda não mostra pontos', () => {
    const { ctx, chamadas } = contextoFalso();
    drawRevealFrame(ctx as unknown as CanvasRenderingContext2D, [ponto], 0, layout);
    expect(chamadas).toEqual([{ alpha: 1, estilo: '#f4f2ec', x: 0, y: 0, w: 200, h: 200 }]);
  });

  it('foto de fundo liso: a tampa usa a cor da foto só onde a foto está', () => {
    const { ctx, chamadas } = contextoFalso();
    drawRevealFrame(ctx as unknown as CanvasRenderingContext2D, [], 0, revealLayout(400, 200, 100, 'rgb(255, 255, 255)'));
    expect(chamadas).toEqual([
      { alpha: 1, estilo: '#f4f2ec', x: 0, y: 0, w: 400, h: 400 },
      { alpha: 1, estilo: 'rgb(255, 255, 255)', x: 0, y: 100, w: 400, h: 200 },
    ]);
  });

  it('com os pontos no lugar, cada um cai no destino dentro do quadro', () => {
    const { ctx, chamadas } = contextoFalso();
    drawRevealFrame(ctx as unknown as CanvasRenderingContext2D, [ponto], 1.2, layout);
    const desenhado = chamadas.find((c) => c.estilo === '#111410');
    expect(desenhado).toBeDefined();
    expect(Math.abs((desenhado?.x ?? 0) - 20)).toBeLessThan(1.5);
    expect(Math.abs((desenhado?.y ?? 0) - 40)).toBeLessThan(1.5);
    expect(desenhado?.alpha).toBeCloseTo(0.9);
  });

  it('no fim não sobra nada por cima da imagem pronta', () => {
    const { ctx, chamadas } = contextoFalso();
    drawRevealFrame(ctx as unknown as CanvasRenderingContext2D, [ponto], REVEAL_SECONDS, layout);
    expect(chamadas).toEqual([]);
    expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 200, 200);
    expect(ctx.globalAlpha).toBe(1);
  });
});

function movimento(reduzido: boolean) {
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: reduzido })));
}

/** jsdom 31.1+ traz `matchMedia` nativo; para simular um ambiente sem ele e preciso apagar. */
function semMatchMedia() {
  vi.stubGlobal('matchMedia', undefined);
}

/** Liga canvas 2D falso no jsdom: a amostra devolve `data`, o overlay registra o desenho. */
function canvasFalso(data: Uint8ClampedArray | null) {
  const { ctx, chamadas } = contextoFalso();
  ctx.getImageData.mockImplementation(() => {
    if (!data) throw new Error('canvas tainted');
    return { data };
  });
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = (() => ctx) as unknown as typeof original;
  return { chamadas, restaurar: () => { HTMLCanvasElement.prototype.getContext = original; } };
}

function quadros() {
  const fila: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', vi.fn((callback: FrameRequestCallback) => fila.push(callback)));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  return { rodar: (agora: number) => fila.shift()?.(agora), pendentes: () => fila.length };
}

function compostoFalso(width = 80, height = 80): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

describe('startParticleReveal', () => {
  let restaurar: (() => void) | undefined;

  afterEach(() => {
    restaurar?.();
    restaurar = undefined;
    vi.unstubAllGlobals();
  });

  const produto = () => imagem(80, 80, (x, y) => (dentroDoProduto(x, y) ? BEGE : BRANCO));

  it('sem matchMedia ou com movimento reduzido, não anima', () => {
    semMatchMedia();
    expect(prefersReducedMotion()).toBe(true);
    movimento(true);
    expect(prefersReducedMotion()).toBe(true);
    const onDone = vi.fn();
    expect(startParticleReveal(document.createElement('canvas'), compostoFalso(), onDone)).toBeNull();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('toca até o fim e avisa uma vez', () => {
    movimento(false);
    const raf = quadros();
    const falso = canvasFalso(produto());
    restaurar = falso.restaurar;
    const onDone = vi.fn();
    const overlay = document.createElement('canvas');
    const cancelar = startParticleReveal(overlay, compostoFalso(), onDone);
    expect(cancelar).toBeTypeOf('function');
    // Primeiro quadro síncrono: a tampa cobre a imagem antes da pintura.
    expect(falso.chamadas[0]).toMatchObject({ estilo: '#f4f2ec', alpha: 1 });
    expect(overlay.width).toBe(overlay.height);
    raf.rodar(1000);
    raf.rodar(2000);
    expect(falso.chamadas.some((c) => c.estilo === '#111410')).toBe(true);
    expect(onDone).not.toHaveBeenCalled();
    raf.rodar(1000 + REVEAL_SECONDS * 1000);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(raf.pendentes()).toBe(0);
  });

  it('cancelar para na hora: não desenha mais nem avisa', () => {
    movimento(false);
    const raf = quadros();
    const falso = canvasFalso(produto());
    restaurar = falso.restaurar;
    const onDone = vi.fn();
    const cancelar = startParticleReveal(document.createElement('canvas'), compostoFalso(), onDone);
    const antes = falso.chamadas.length;
    cancelar?.();
    raf.rodar(1000);
    raf.rodar(9000);
    expect(cancelAnimationFrame).toHaveBeenCalled();
    expect(falso.chamadas.length).toBe(antes);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('foto sem figura reconhecível não anima', () => {
    movimento(false);
    quadros();
    const falso = canvasFalso(imagem(80, 80, () => BRANCO));
    restaurar = falso.restaurar;
    expect(startParticleReveal(document.createElement('canvas'), compostoFalso(), vi.fn())).toBeNull();
  });

  it('canvas bloqueado (CORS) não derruba a prévia: só não anima', () => {
    movimento(false);
    quadros();
    const falso = canvasFalso(null);
    restaurar = falso.restaurar;
    expect(startParticleReveal(document.createElement('canvas'), compostoFalso(), vi.fn())).toBeNull();
  });

  it('composto vazio ou navegador sem canvas 2D não anima', () => {
    movimento(false);
    quadros();
    expect(startParticleReveal(document.createElement('canvas'), compostoFalso(0, 0), vi.fn())).toBeNull();
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof original;
    restaurar = () => { HTMLCanvasElement.prototype.getContext = original; };
    expect(startParticleReveal(document.createElement('canvas'), compostoFalso(), vi.fn())).toBeNull();
  });
});

describe('miniaturas da conta (quadro 4:3, ritmo curto)', () => {
  let restaurar: (() => void) | undefined;

  afterEach(() => {
    restaurar?.();
    restaurar = undefined;
    vi.unstubAllGlobals();
  });

  const produto = () => imagem(80, 80, (x, y) => (dentroDoProduto(x, y) ? BEGE : BRANCO));

  it('encaixa foto quadrada num quadro deitado, com faixas dos lados', () => {
    expect(revealLayout(400, 100, 100, null, 300)).toEqual({ side: 400, boxHeight: 300, scale: 3, offsetX: 50, offsetY: 0, width: 300, height: 300, photoColor: null });
  });

  it('share reduz a quantidade de pontos e nunca passa do total', () => {
    const data = imagem(280, 280, (x, y) => (x >= 20 && x < 260 && y >= 20 && y < 260 ? BEGE : BRANCO));
    const cheio = sampleRevealPoints(data, 280, 280, sorteio()).length;
    const parte = sampleRevealPoints(data, 280, 280, sorteio(), 0.45).length;
    expect(parte).toBeLessThan(cheio * 0.6);
    expect(parte).toBeGreaterThan(REVEAL_MIN_POINTS);
    expect(sampleRevealPoints(data, 280, 280, sorteio(), 5).length).toBe(cheio);
    expect(sampleRevealPoints(data, 280, 280, sorteio(), -1)).toEqual([]);
  });

  it('aceita <img> como origem, usa a cor do quadro pedida e termina no tempo curto', () => {
    movimento(false);
    const raf = quadros();
    const falso = canvasFalso(produto());
    restaurar = falso.restaurar;
    const foto = document.createElement('img');
    Object.defineProperty(foto, 'naturalWidth', { value: 80 });
    Object.defineProperty(foto, 'naturalHeight', { value: 80 });
    const overlay = document.createElement('canvas');
    Object.defineProperty(overlay, 'clientWidth', { value: 200 });
    Object.defineProperty(overlay, 'clientHeight', { value: 150 });
    const onDone = vi.fn();
    expect(startParticleReveal(overlay, foto, onDone, { seconds: 1.6, tileColor: '#fffef8' })).toBeTypeOf('function');
    expect(falso.chamadas[0]).toMatchObject({ estilo: '#fffef8', alpha: 1, w: overlay.width, h: overlay.height });
    expect(overlay.height / overlay.width).toBeCloseTo(0.75, 2);
    raf.rodar(1000);
    raf.rodar(2500);
    expect(onDone).not.toHaveBeenCalled();
    raf.rodar(2600);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('<img> que ainda não carregou não anima', () => {
    movimento(false);
    quadros();
    expect(startParticleReveal(document.createElement('canvas'), document.createElement('img'), vi.fn())).toBeNull();
  });
});
