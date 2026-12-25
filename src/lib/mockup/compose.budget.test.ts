import { afterEach, describe, expect, it, vi } from 'vitest';
import { composeMockup } from './compose';

// Z-259: a prévia precisa ser instantânea para quem rola o feed. O alvo do
// plano é 150 ms com a CPU 4× mais lenta; medir em jsdom (sem GPU) somaria
// ruído do ambiente ao número, então o teto aqui é folgado de propósito —
// ele pega regressão grosseira (loop quadrático, redesenho a cada pixel), não
// variação de máquina.

interface ContextoFalso {
  drawImage: ReturnType<typeof vi.fn>;
  save: ReturnType<typeof vi.fn>;
  restore: ReturnType<typeof vi.fn>;
  translate: ReturnType<typeof vi.fn>;
  rotate: ReturnType<typeof vi.fn>;
  fillRect: ReturnType<typeof vi.fn>;
}

function montarCanvas() {
  const contexto: ContextoFalso = {
    drawImage: vi.fn(), save: vi.fn(), restore: vi.fn(), translate: vi.fn(), rotate: vi.fn(), fillRect: vi.fn(),
  };
  const original = document.createElement.bind(document);
  vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
    const elemento = original(tag) as HTMLElement & { getContext?: unknown };
    if (tag === 'canvas') elemento.getContext = () => contexto;
    return elemento;
  });
  return contexto;
}

afterEach(() => vi.restoreAllMocks());

describe('custo da composição (Z-259)', () => {
  it('compõe a foto com o logo sem desenho proporcional ao número de pixels', () => {
    const contexto = montarCanvas();
    const foto = { width: 2400, height: 2400 } as unknown as CanvasImageSource;
    const logo = { width: 400, height: 120 } as unknown as CanvasImageSource;
    const area = { x: 30, y: 33, w: 40, h: 20, superficie: 'plana' as const };

    const inicio = performance.now();
    for (let rodada = 0; rodada < 20; rodada += 1) composeMockup({ photo: foto, logo, area });
    const porComposicao = (performance.now() - inicio) / 20;

    // Uma foto e um logo: duas chamadas a drawImage por composição, nada mais.
    expect(contexto.drawImage).toHaveBeenCalledTimes(40);
    expect(porComposicao).toBeLessThan(50);
  });
});
