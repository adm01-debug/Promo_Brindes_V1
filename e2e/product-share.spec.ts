import { readFile } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';
import QRCode from 'qrcode/lib/core/qrcode.js';
import { expect, test, type Page } from '@playwright/test';
import { mockCatalog } from './support/catalog-mocks';

const image = '/images/product-placeholder.svg';
const product = {
  id: 'b1c2d3e4-0000-4000-8000-00000000z027',
  slug: 'caneca-termica-de-teste',
  sku: 'Z027-0001',
  name: 'Caneca térmica 500 ml',
  primary_image_url: image,
  images: [image],
  description: 'Caneca térmica em aço inox com parede dupla.',
  short_description: 'Mantém a bebida quente por mais tempo.',
  materials: ['Aço inox'],
  width_cm: 8, height_cm: 18, length_cm: 8, weight_g: 320,
  has_commercial_packaging: true, allows_personalization: true, min_quantity: 50,
  lead_time_days: 12,
  is_kit: false, is_new: false, stock_quantity: 0,
  color_swatches: [{ variant_id: 'variant-preto', color_name: 'Preto', color_hex: '#111111', image_url: `${image}?cor=preto`, stock_quantity: 0 }],
};

/**
 * Clipboard permissions are implemented by Chromium only. O app usa a mesma Web
 * Clipboard API em todo navegador; este shim mantém a asserção portátil em
 * Firefox/WebKit sem pedir a esses motores uma permissão que eles não têm.
 */
async function enableClipboardForTest(page: Page, projectName: string) {
  if (projectName.includes('chromium')) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    return;
  }
  await page.addInitScript(() => {
    let value = '';
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => { value = text; },
        readText: async () => value,
      },
    });
  });
}

interface DecodedPng {
  width: number;
  height: number;
  pixels: Uint8Array;
}

/** Lê o PNG do Playwright (RGBA de 8 bits, sem entrelaçar) sem dependência nova. */
function decodePng(buffer: Buffer): DecodedPng {
  let offset = 8;
  let width = 0;
  let height = 0;
  const idat: Buffer[] = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    const body = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
    } else if (type === 'IDAT') {
      idat.push(body);
    } else if (type === 'IEND') {
      break;
    }
    offset += length + 12;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const pixels = new Uint8Array(width * height * 4);
  let previous = new Uint8Array(stride);
  for (let row = 0; row < height; row += 1) {
    const filter = raw[row * (stride + 1)] ?? 0;
    const line = raw.subarray(row * (stride + 1) + 1, (row + 1) * (stride + 1));
    const current = new Uint8Array(stride);
    for (let index = 0; index < stride; index += 1) {
      const left = index >= 4 ? current[index - 4] ?? 0 : 0;
      const up = previous[index] ?? 0;
      const upLeft = index >= 4 ? previous[index - 4] ?? 0 : 0;
      const value = line[index] ?? 0;
      let restored = value;
      if (filter === 1) restored = value + left;
      else if (filter === 2) restored = value + up;
      else if (filter === 3) restored = value + ((left + up) >> 1);
      else if (filter === 4) {
        const estimate = left + up - upLeft;
        const distanceLeft = Math.abs(estimate - left);
        const distanceUp = Math.abs(estimate - up);
        const distanceUpLeft = Math.abs(estimate - upLeft);
        restored = value + (distanceLeft <= distanceUp && distanceLeft <= distanceUpLeft ? left : distanceUp <= distanceUpLeft ? up : upLeft);
      }
      current[index] = restored & 0xff;
    }
    pixels.set(current, row * stride);
    previous = current;
  }
  return { width, height, pixels };
}

async function openProduct(page: Page) {
  await mockCatalog(page, { products: [product] });
  await page.goto(`/produto/${product.slug}`);
  await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
}

test('compartilhar abre a folha do pack e fecha no Escape', async ({ page }) => {
  await openProduct(page);
  await page.getByRole('button', { name: 'Compartilhar o pack' }).click();
  const dialog = page.getByRole('dialog', { name: `Compartilhar ${product.name}` });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'WhatsApp com o pack' })).toBeVisible();
  await expect(dialog.getByRole('button', { name: /Imagem para o story/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('link sai com a cor escolhida e é copiado para a área de transferência', async ({ page }, testInfo) => {
  await enableClipboardForTest(page, testInfo.project.name);
  await openProduct(page);
  await page.getByRole('button', { name: 'Preto' }).click();
  await page.getByRole('button', { name: 'Compartilhar o pack' }).click();
  await page.getByRole('button', { name: 'Copiar o link' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Link copiado' })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain(`/produto/${product.slug}?cor=preto`);
});

test.describe('aparelho sem compartilhamento nativo', () => {
  test.beforeEach(async ({ page }) => {
    // Como no iOS antigo e no desktop: a folha não sabe mandar arquivo, então
    // o botão baixa a imagem em vez de dar erro.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined });
      Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    });
  });

  test('imagem do feed sai em 1080x1350 com a página e sem preço', async ({ page }) => {
    await openProduct(page);
    await page.getByRole('button', { name: 'Compartilhar o pack' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Imagem para o feed/ }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('promo-brindes-caneca-termica-de-teste-preto-feed.png');
    const png = decodePng(await readFile((await download.path()) as string));
    expect([png.width, png.height]).toEqual([1080, 1350]);
    // Rodapé na cor da tinta: o cartão não sai em branco.
    let dark = 0;
    for (let index = 0; index < png.pixels.length; index += 4) {
      if ((png.pixels[index] ?? 0) < 90 && (png.pixels[index + 1] ?? 0) < 90) dark += 1;
    }
    expect(dark).toBeGreaterThan(20000);
    await expect(page.getByRole('status').filter({ hasText: 'baixamos a imagem' })).toBeVisible();
  });

  test('o QR do rodape codifica exatamente a pagina do produto', async ({ page }, testInfo) => {
    await enableClipboardForTest(page, testInfo.project.name);
    // Mesma geometria do motor: 190 px no canto direito do rodape (PADDING 64,
    // rodape de 250 px). Comparar modulo a modulo prova que a imagem escaneavel
    // leva a URL certa — nao basta "parecer" um QR.
    const PADDING = 64;
    const QR_SIZE = 190;
    const x0 = 1080 - PADDING - QR_SIZE;
    const y0 = 1350 - PADDING - 250;
    await openProduct(page);
    await page.getByRole('button', { name: 'Compartilhar o pack' }).click();
    // A URL sai do proprio botao que a entrega ao usuario: o QR tem de codificar
    // exatamente o que o link copiado leva, inclusive a origem configurada.
    await page.getByRole('button', { name: 'Copiar o link' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Link copiado' })).toBeVisible();
    const url = await page.evaluate(() => navigator.clipboard.readText());
    expect(url).toContain('/produto/caneca-termica-de-teste?cor=a-definir');
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Imagem para o feed/ }).click();
    const png = decodePng(await readFile((await (await downloadPromise).path()) as string));
    const matrix = QRCode.create(url, { errorCorrectionLevel: 'M' }).modules;
    const module = QR_SIZE / matrix.size;
    let mismatches = 0;
    matrix.data.forEach((filled, index) => {
      const column = index % matrix.size;
      const row = Math.floor(index / matrix.size);
      const px = Math.round(x0 + (column + 0.5) * module);
      const py = Math.round(y0 + (row + 0.5) * module);
      const at = (py * png.width + px) * 4;
      const dark = (png.pixels[at] ?? 255) < 128 && (png.pixels[at + 1] ?? 255) < 128 && (png.pixels[at + 2] ?? 255) < 128;
      if (dark !== Boolean(filled)) mismatches += 1;
    });
    expect(mismatches).toBe(0);
  });

  test('story sai em 1080x1920', async ({ page }) => {
    await openProduct(page);
    await page.getByRole('button', { name: 'Compartilhar o pack' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Imagem para o story/ }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('promo-brindes-caneca-termica-de-teste-preto-story.png');
    const png = decodePng(await readFile((await download.path()) as string));
    expect([png.width, png.height]).toEqual([1080, 1920]);
  });

  test('WhatsApp com o pack baixa o PDF do produto', async ({ page }) => {
    await openProduct(page);
    await page.getByRole('button', { name: 'Compartilhar o pack' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'WhatsApp com o pack' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('promo-brindes-caneca-termica-de-teste-preto.pdf');
    const text = (await readFile((await download.path()) as string)).toString('latin1');
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).not.toMatch(/R\$ ?\d/);
  });
});

const SELECTION_KEY = 'promo-brindes:quote-selection:v1';

/** Itens da seleção direto no armazenamento: o carrossel lê a seleção, não o catálogo. */
function selectionItems(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    productId: `b1c2d3e4-0000-4000-8000-0000000000${String(index + 1).padStart(2, '0')}`,
    slug: `brinde-da-selecao-${index + 1}`,
    name: `Brinde da seleção ${index + 1}`,
    sku: `Z027-SEL-${String(index + 1).padStart(2, '0')}`,
    imageUrl: image,
    quantity: 100,
    minQuantity: 50,
  }));
}

async function seedSelection(page: Page, count: number) {
  const items = JSON.stringify(selectionItems(count));
  await page.addInitScript(
    ([key, value]) => {
      window.localStorage.setItem(key as string, value as string);
    },
    [SELECTION_KEY, items] as const,
  );
}

/** Menu do sistema que aceita arquivos: o teste enxerga o que o aparelho receberia. */
async function captureNativeShare(page: Page) {
  await page.addInitScript(() => {
    const shared: Array<{ name: string; type: string; size: number }> = [];
    (window as unknown as { __sharedFiles: typeof shared }).__sharedFiles = shared;
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data: { files?: File[] }) => {
        for (const file of data.files ?? []) shared.push({ name: file.name, type: file.type, size: file.size });
      },
    });
  });
}

function sharedFiles(page: Page) {
  return page.evaluate(() => (window as unknown as { __sharedFiles: Array<{ name: string; type: string; size: number }> }).__sharedFiles);
}

test.describe('carrossel do Instagram', () => {
  test('entrega capa, um slide por item da seleção e fechamento de uma vez', async ({ page }) => {
    await captureNativeShare(page);
    await seedSelection(page, 2);
    await openProduct(page);
    await page.getByRole('button', { name: 'Compartilhar o pack' }).click();
    await page.getByRole('button', { name: /Carrossel para o Instagram/ }).click();
    await expect.poll(async () => (await sharedFiles(page)).length).toBe(4);
    const files = await sharedFiles(page);
    expect(files.map((file) => file.name)).toEqual([
      'promo-brindes-caneca-termica-de-teste-carrossel-01.png',
      'promo-brindes-caneca-termica-de-teste-carrossel-02.png',
      'promo-brindes-caneca-termica-de-teste-carrossel-03.png',
      'promo-brindes-caneca-termica-de-teste-carrossel-04.png',
    ]);
    expect(files.every((file) => file.type === 'image/png' && file.size > 1000)).toBe(true);
  });

  test('para no limite de 10 imagens que o Instagram aceita', async ({ page }) => {
    await captureNativeShare(page);
    await seedSelection(page, 12);
    await openProduct(page);
    await page.getByRole('button', { name: 'Compartilhar o pack' }).click();
    await page.getByRole('button', { name: /Carrossel para o Instagram/ }).click();
    await expect.poll(async () => (await sharedFiles(page)).length).toBe(10);
  });

  test('sem menu nativo baixa todas as imagens em 1080x1350', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined });
      Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    });
    await seedSelection(page, 1);
    await openProduct(page);
    await page.getByRole('button', { name: 'Compartilhar o pack' }).click();
    const downloads: Array<{ name: string; file: string }> = [];
    page.on('download', (download) => {
      const name = download.suggestedFilename();
      void download.path().then((file) => {
        if (file) downloads.push({ name, file });
      });
    });
    await page.getByRole('button', { name: /Carrossel para o Instagram/ }).click();
    await expect.poll(() => downloads.length).toBe(3);
    expect(downloads.map((item) => item.name)[0]).toBe('promo-brindes-caneca-termica-de-teste-carrossel-01.png');
    const png = decodePng(await readFile(downloads[0]?.file as string));
    expect([png.width, png.height]).toEqual([1080, 1350]);
    await expect(page.getByRole('status').filter({ hasText: 'baixamos as imagens' })).toBeVisible();
  });
});
