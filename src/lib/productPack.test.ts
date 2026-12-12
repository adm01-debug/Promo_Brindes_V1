import { describe, expect, it } from 'vitest';
import { buildPackPdf, packFileName, type PackData } from './productPack';

// Leitor minimo de PDF para os testes: devolve os objetos e os streams crus,
// sem depender de PDF.js so para conferir o que o motor escreveu.
function readObjects(bytes: Uint8Array): { text: string; objects: Map<number, string> } {
  const text = new TextDecoder('latin1').decode(bytes);
  const objects = new Map<number, string>();
  for (const match of text.matchAll(/(\d+) 0 obj\r?\n([\s\S]*?)\r?\nendobj/g)) {
    objects.set(Number(match[1]), match[2] ?? '');
  }
  return { text, objects };
}

function streamOf(body: string): string | null {
  const start = body.indexOf('stream\n');
  if (start < 0) return null;
  const end = body.lastIndexOf('\nendstream');
  return body.slice(start + 7, end);
}

function textOperators(text: string): string[] {
  const found: string[] = [];
  for (const match of text.matchAll(/\((?:[^()\\]|\\.)*\)\s*Tj/g)) {
    found.push(match[0].replace(/\s*Tj$/, '').slice(1, -1));
  }
  return found;
}

const BASE: PackData = {
  siteOrigin: 'https://promobrindes.com.br',
  productPath: '/produto/caneca-termica',
  name: 'Caneca térmica 500 ml',
  sku: '02469',
  category: null,
  colorName: 'Preto',
  photo: null,
  photoNote: 'A foto desta cor está na página do produto',
  fields: [
    { label: 'Medidas', value: '8 × 18 cm' },
    { label: 'Material', value: 'Aço inox' },
  ],
  techniques: [{ name: 'Marca laser', note: 'funciona com logo pequeno' }],
  leadTime: 'cerca de 12 dias úteis depois da arte aprovada',
  minQuantity: '50 unidades',
  contact: {
    phoneDisplay: '(11) 4637-5517',
    whatsappUrl: 'https://wa.me/551146375517',
    hours: 'atendimento de segunda a sexta, das 9h às 18h',
  },
  noPriceNote: 'Preço sob consulta.',
  generatedAt: new Date('2026-12-13T12:00:00.000Z'),
};

describe('buildPackPdf', () => {
  it('gera um PDF de uma página com o nome, o código e os acentos no conteúdo', async () => {
    const bytes = await buildPackPdf(BASE);
    const { objects } = readObjects(bytes);
    const pages = [...objects.values()].filter((body) => body.includes('/Type /Page '));
    expect(pages).toHaveLength(1);
    const fonts = [...objects.values()].filter((body) => body.includes('/BaseFont /Helvetica'));
    expect(fonts).toHaveLength(2);

    const content = [...objects.values()].find((body) => body.includes('stream\n')) ?? '';
    const stream = streamOf(content) ?? '';
    const drawn = textOperators(stream).join(' ');
    // WinAnsi: "Caneca t\351rmica 500 ml" — o acento sai como um byte Latin-1.
    expect(drawn).toContain('Caneca t\\351rmica 500 ml');
    expect(drawn).toContain('C\\363d. 02469');
  });

  it('não carrega preço e nomeia o arquivo com slug e cor', async () => {
    const bytes = await buildPackPdf(BASE);
    const { text } = readObjects(bytes);
    expect(text).not.toMatch(/R\$\s?\d/);
    expect(packFileName('caneca-termica', 'Preto Fosco')).toBe('promo-brindes-caneca-termica-preto-fosco.pdf');
    expect(packFileName('kit-Ação', null)).toBe('promo-brindes-kit-acao.pdf');
  });

  it('nunca trava quando a foto falta ou o conteúdo é mínimo', async () => {
    const bytes = await buildPackPdf({ ...BASE, fields: [], techniques: [], leadTime: null, minQuantity: null, colorName: null });
    expect(bytes.byteLength).toBeGreaterThan(800);
    expect(new TextDecoder('latin1').decode(bytes)).toContain('%%EOF');
  });

  it('embute a foto em JPEG como XObject e mantém a estrutura válida', async () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x20, 0x00, 0x20, 0x03, 0xff, 0xd9]);
    const bytes = await buildPackPdf({ ...BASE, photo: { bytes: jpeg, mime: 'image/jpeg' } });
    const { objects } = readObjects(bytes);
    const image = [...objects.values()].find((body) => body.includes('/Subtype /Image'));
    expect(image).toContain('/DCTDecode');
    expect(image).toContain('/Width 32');
  });
});
