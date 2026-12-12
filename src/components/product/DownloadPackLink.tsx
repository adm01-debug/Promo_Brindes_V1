import { useState } from 'react';
import { Download } from 'lucide-react';
import type { CatalogProduct, ProductColor } from '../../types';
import { fetchProduct } from '../../lib/catalog';

type PackState = 'idle' | 'working' | 'error';

function resolveColor(product: CatalogProduct, colorName?: string, colorHex?: string): ProductColor | null {
  if (!colorName) return null;
  const match = product.colors.find((color) => color.name.trim().toLowerCase() === colorName.trim().toLowerCase());
  return match ?? { name: colorName, hex: colorHex ?? '' };
}

/**
 * Z-020: o pack também sai da selecao (um por referencia) e do link
 * compartilhado, sem abrir a pagina do produto. O item salvo guarda apenas
 * id/slug/cor, entao o produto publicado e lido no clique — nunca no render.
 */
export function DownloadPackLink({ productId, slug, name, colorName, colorHex }: {
  productId: string;
  slug: string;
  name: string;
  colorName?: string;
  colorHex?: string;
}) {
  const [state, setState] = useState<PackState>('idle');

  async function download(): Promise<void> {
    setState('working');
    try {
      const product = await fetchProduct(productId || slug);
      if (!product) throw new Error('produto indisponivel');
      const { downloadProductPack } = await import('../../lib/productPackDownload');
      await downloadProductPack({ product, color: resolveColor(product, colorName, colorHex) });
      setState('idle');
    } catch {
      setState('error');
    }
  }

  return (
    <button
      className="text-button"
      type="button"
      onClick={() => { void download(); }}
      disabled={state === 'working'}
      aria-label={state === 'error' ? `Não foi possível montar o pack de ${name}; tentar de novo` : `Baixar o pack em PDF de ${name}`}
    >
      <Download size={15} /> {state === 'working' ? 'Montando…' : state === 'error' ? 'Tentar o pack' : 'Pack PDF'}
    </button>
  );
}