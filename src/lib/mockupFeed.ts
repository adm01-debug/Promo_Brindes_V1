/**
 * Z-246: "com minha marca" no feed. Compõe a foto do item com o logo que já
 * está na marca ativa (conta ou aparelho) e guarda o resultado em memória,
 * por SKU — rolar o feed para cima e para baixo não compõe de novo.
 *
 * A composição só acontece quando a pessoa liga o interruptor: o catálogo
 * chega sem a área de gravação, então nada é baixado nem composto por padrão.
 */
import type { ActiveBrand } from '../context/brandKit';
import { brandLogoSource } from './brandKit';
import type { LogoArea } from './mockup/compose';

type Compose = typeof import('./mockup/compose');

const cache = new Map<string, string>();
const pendentes = new Map<string, Promise<string | null>>();
const MAX_CACHE = 40;

function carregar(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const imagem = new Image();
    imagem.crossOrigin = 'anonymous';
    imagem.onload = () => resolve(imagem);
    imagem.onerror = () => resolve(null);
    imagem.src = src;
  });
}

/** Área usada enquanto o catálogo não manda a área real: peito, 40% da foto. */
export const MOCKUP_FALLBACK_AREA: LogoArea = { x: 30, y: 33, w: 40, h: 20, superficie: 'plana' };

function chave(sku: string, marca: ActiveBrand | null): string {
  return `${sku}|${marca?.id ?? 'local'}|${marca?.logoAssetId ?? ''}|${marca?.logoDataUrl ? marca.logoDataUrl.length : 0}`;
}

export function mockupCacheSize(): number {
  return cache.size;
}

export function clearMockupCache(): void {
  cache.clear();
  pendentes.clear();
}

/**
 * Devolve o data URL da foto com a marca. `null` quando não há logo (pessoa
 * sem marca salva), quando a foto não carrega ou quando o navegador bloqueia
 * o canvas — nesses casos o card segue com a foto original.
 */
export function productMockup(
  foto: string,
  marca: ActiveBrand | null,
  area: LogoArea = MOCKUP_FALLBACK_AREA,
  composeModule?: Compose,
): Promise<string | null> {
  if (!foto) return Promise.resolve(null);
  const id = chave(foto, marca);
  const guardado = cache.get(id);
  if (guardado) return Promise.resolve(guardado);
  const emAndamento = pendentes.get(id);
  if (emAndamento) return emAndamento;
  const tarefa = (async () => {
    const logo = await brandLogoSource(marca);
    if (!logo) return null;
    const [imagem, simbolo] = await Promise.all([carregar(foto), carregar(logo)]);
    if (!imagem || !simbolo) return null;
    try {
      const { composeMockup, fitBitmap } = composeModule ?? (await import('./mockup/compose'));
      const bitmap = typeof createImageBitmap === 'function' ? await fitBitmap(await createImageBitmap(imagem)).catch(() => imagem) : imagem;
      const canvas = composeMockup({ photo: bitmap, logo: simbolo, area });
      const url = canvas.toDataURL('image/jpeg', 0.86);
      if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value as string);
      cache.set(id, url);
      return url;
    } catch {
      return null;
    } finally {
      pendentes.delete(id);
    }
  })();
  pendentes.set(id, tarefa);
  return tarefa;
}
