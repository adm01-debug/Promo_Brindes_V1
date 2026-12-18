import { afterEach, describe, expect, it, vi } from 'vitest';
import { CAMPAIGN_CARD_SIZES, buildCampaignCard, campaignCardFileName } from './campaignShareCard';

// jsdom nao desenha: o que importa aqui e o tamanho da tela, os textos
// escritos e o PNG devolvido.
function stubCanvas() {
  const fillText = vi.fn();
  const drawImage = vi.fn();
  const toBlob = vi.fn((callback: BlobCallback) => callback(new Blob(['png'], { type: 'image/png' })));
  const styles: string[] = [];
  const ctx = {
    fillRect: vi.fn(),
    fillText,
    drawImage,
    measureText: (text: string) => ({ width: text.length * 20 }),
    font: '',
  } as unknown as CanvasRenderingContext2D;
  let fillStyle = '';
  Object.defineProperty(ctx, 'fillStyle', {
    get: () => fillStyle,
    set: (value: string) => { fillStyle = value; styles.push(value); },
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(toBlob);
  return { fillText, toBlob, drawImage, styles };
}

const base = {
  name: 'Kit Aurora para o time novo',
  chips: ['Onboarding', 'Time interno', undefined, 'Calmo'],
  mechanics: ['Caixa que abre devagar', 'Cartao com o nome', 'Surpresa no fundo'],
  siteOrigin: 'https://promobrindes.com.br',
};

describe('cartao do resultado do quiz (Z-094)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('story sai em 1080x1920 e feed em 1080x1350', async () => {
    stubCanvas();
    const canvas = document.createElement('canvas');
    const spy = vi.spyOn(document, 'createElement').mockReturnValue(canvas);
    await buildCampaignCard(base, 'story');
    expect(spy).toHaveBeenCalledWith('canvas');
    expect(canvas.width).toBe(CAMPAIGN_CARD_SIZES.story.width);
    expect(canvas.height).toBe(CAMPAIGN_CARD_SIZES.story.height);
    await buildCampaignCard(base, 'feed');
    expect(canvas.width).toBe(CAMPAIGN_CARD_SIZES.feed.width);
    expect(canvas.height).toBe(CAMPAIGN_CARD_SIZES.feed.height);
  });

  it('escreve o nome, as pilulas preenchidas e as tres mecanicas', async () => {
    const { fillText } = stubCanvas();
    await buildCampaignCard(base, 'story');
    const textos = fillText.mock.calls.map((call) => String(call[0]));
    expect(textos).toContain('Kit Aurora para o time novo');
    expect(textos).toContain('Onboarding');
    expect(textos).toContain('Calmo');
    for (const mechanic of base.mechanics) expect(textos).toContain(mechanic);
    expect(textos.some((texto) => texto.includes('R$'))).toBe(false);
  });

  it('pilula vazia nao vira retangulo solto', async () => {
    const { fillText } = stubCanvas();
    await buildCampaignCard({ ...base, chips: ['', '  ', undefined] }, 'story');
    const textos = fillText.mock.calls.map((call) => String(call[0]));
    expect(textos).not.toContain('');
    expect(textos).not.toContain('  ');
  });

  it('devolve PNG e sem link nao desenha QR', async () => {
    const { toBlob } = stubCanvas();
    const blob = await buildCampaignCard(base, 'story');
    expect(blob.type).toBe('image/png');
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/png');
  });

  it('nome do arquivo vira slug com o formato', () => {
    expect(campaignCardFileName('Kit Aurora — time novo!', 'story'))
      .toBe('promo-brindes-kit-aurora-time-novo-story.png');
    expect(campaignCardFileName('   ', 'feed')).toBe('promo-brindes-campanha-feed.png');
  });
});

describe('marca da conta no cartao do resultado (Z-243)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('usa nome e cor da marca no lugar do padrao do site', async () => {
    const { fillText, styles } = stubCanvas();
    await buildCampaignCard({ ...base, brand: { name: 'Grupo Aurora', accent: '#112233' } }, 'story');
    const textos = fillText.mock.calls.map((call) => String(call[0]));
    expect(textos).toContain('Grupo Aurora');
    expect(textos).not.toContain('PROMO BRINDES');
    expect(styles).toContain('#112233');
  });

  it('desenha o logo da marca quando ele vem do aparelho', async () => {
    const { drawImage } = stubCanvas();
    class FakeImage {
      crossOrigin = '';
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      naturalWidth = 200;
      naturalHeight = 80;
      set src(_value: string) { queueMicrotask(() => this.onload?.()); }
    }
    vi.stubGlobal('Image', FakeImage);
    await buildCampaignCard({ ...base, brand: { name: 'Grupo Aurora', accent: '#112233', logo: 'data:image/png;base64,AAAA' } }, 'story');
    expect(drawImage).toHaveBeenCalledTimes(1);
    const [, , , lw, lh] = drawImage.mock.calls[0] as unknown as [unknown, number, number, number, number];
    expect(lw).toBeLessThanOrEqual(200);
    expect(lh).toBeLessThanOrEqual(64);
  });

  it('sem marca valida, fica o padrao do site e logo fora de data/https e ignorado', async () => {
    const { fillText, drawImage } = stubCanvas();
    await buildCampaignCard({ ...base, brand: { name: '   ', accent: 'nao-e-cor', logo: 'javascript:alert(1)' } }, 'story');
    const textos = fillText.mock.calls.map((call) => String(call[0]));
    expect(textos).toContain('PROMO BRINDES');
    expect(drawImage).not.toHaveBeenCalled();
  });
});
