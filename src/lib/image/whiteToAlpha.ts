/**
 * Z-241 · Fundo branco → transparente (plano-z bloco I)
 *
 * Remove pixels próximos ao branco de uma imagem, tornando-os transparentes.
 * Roda inteiramente no navegador antes do upload.
 * O limiar (threshold) é ajustável; padrão 245 cobre JPEGs com leve compressão.
 */

export interface WhiteToAlphaOptions {
  threshold?: number;
}

export interface WhiteToAlphaResult {
  dataUrl: string;
  pixelsRemoved: number;
  totalPixels: number;
}

export function whiteToAlpha(
  img: HTMLImageElement,
  options: WhiteToAlphaOptions = {},
): WhiteToAlphaResult {
  const { threshold = 245 } = options;

  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D não disponível');

  ctx.drawImage(img, 0, 0);

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  let pixelsRemoved = 0;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;

    if (r >= threshold && g >= threshold && b >= threshold) {
      data[i + 3] = 0;
      pixelsRemoved++;
    }
  }

  ctx.putImageData(imageData, 0, 0);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    pixelsRemoved,
    totalPixels: canvas.width * canvas.height,
  };
}

/**
 * Z-240: mesma correção, mas devolvendo o canvas antes da serialização. O
 * rascunho do kit de marca guarda o PNG e a paleta vem do mesmo canvas, sem
 * recodificar a imagem de novo para cada leitura.
 */
export function whiteToAlphaCanvas(
  img: HTMLImageElement | HTMLCanvasElement,
  options: WhiteToAlphaOptions = {},
): { canvas: HTMLCanvasElement; pixelsRemoved: number; totalPixels: number } {
  const { threshold = 245 } = options;

  const width = img instanceof HTMLCanvasElement ? img.width : img.naturalWidth;
  const height = img instanceof HTMLCanvasElement ? img.height : img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D não disponível');

  ctx.drawImage(img, 0, 0);

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  let pixelsRemoved = 0;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;

    if (r >= threshold && g >= threshold && b >= threshold) {
      data[i + 3] = 0;
      pixelsRemoved++;
    }
  }

  ctx.putImageData(imageData, 0, 0);

  return { canvas, pixelsRemoved, totalPixels: canvas.width * canvas.height };
}

export async function whiteToAlphaFromUrl(
  url: string,
  options: WhiteToAlphaOptions = {},
): Promise<WhiteToAlphaResult> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(whiteToAlpha(img, options));
    img.onerror = () => reject(new Error('Falha ao carregar imagem: ' + url));
    img.src = url;
  });
}