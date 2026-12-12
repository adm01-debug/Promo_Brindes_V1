// Z-020: "Baixar o pack" — gera o PDF do produto no proprio navegador, sem
// funcao serverless e sem custo. O motor (`productPack`) e o junta-dados vao
// num chunk separado (import dinamico): a pagina do produto nao paga esse peso
// antes do clique.
import { useState } from 'react';
import { Download } from 'lucide-react';
import type { CatalogProduct, ProductColor } from '../../types';
import { trackFunnelEvent } from '../../lib/analytics';
import { loadPhoto, saveBlob } from '../../lib/productPackMedia';
import { loadProductContent } from '../../lib/productContent';

type PackState = 'idle' | 'working' | 'error';

function colorSlug(color?: ProductColor | null): string {
  if (!color?.name) return 'a-definir';
  return color.name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'a-definir';
}

function mimeFromHeader(value: string | null): 'image/png' | 'image/jpeg' | null {
  const type = (value ?? '').split(';')[0]?.trim().toLowerCase();
  // WebP fica de fora: o motor so embute JPEG ou PNG convertido; sem isso a
  // pagina sai com o aviso da foto em vez de uma imagem corrompida.
  if (type === 'image/png') return 'image/png';
  if (type === 'image/jpeg' || type === 'image/jpg') return 'image/jpeg';
  return null;
}

async function loadPhoto(url?: string): Promise<{ bytes: Uint8Array; mime: 'image/png' | 'image/jpeg' } | null> {
  if (!url) return null;
  try {
    const response = await fetch(url, { mode: 'cors' });
    if (!response.ok) return null;
    const mime = mimeFromHeader(response.headers.get('content-type'));
    if (!mime) return null;
    return { bytes: new Uint8Array(await response.arrayBuffer()), mime };
  } catch {
    // Sem CORS ou rede fora: o pack sai com o aviso da etapa, nunca travado.
    return null;
  }
}

function saveBlob(blob: Blob, fileName: string): void {
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = fileName;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(href), 4000);
}

export function DownloadPackButton({ product, color }: { product: CatalogProduct; color?: ProductColor | null }) {
  const [state, setState] = useState<PackState>('idle');

  async function download(): Promise<void> {
    setState('working');
    try {
      const [{ buildPackPdf, packFileName }, { buildPackData }] = await Promise.all([
        import('../../lib/productPack'),
        import('../../lib/productPackData'),
      ]);
      const content = await loadProductContent(product.sku);
      const photo = await loadPhoto(color?.imageUrl || product.imageUrl);
      const data = buildPackData({ product, color, content });
      const bytes = await buildPackPdf({ ...data, photo });
      const buffer = new Uint8Array(bytes).buffer;
      saveBlob(new Blob([buffer], { type: 'application/pdf' }), packFileName(product.slug, data.colorName));
      trackFunnelEvent('product_pack_download', { product_id: product.id, cor: colorSlug(color) });
      setState('idle');
    } catch {
      setState('error');
    }
  }

  return (
    <div className="product-pack">
      <button
        className="button button--paper button--wide"
        type="button"
        onClick={() => { void download(); }}
        disabled={state === 'working'}
        aria-describedby="product-pack-hint"
      >
        <Download size={17} /> {state === 'working' ? 'Montando o pack…' : 'Baixar o pack'}
      </button>
      <p className="product-pack__hint" id="product-pack-hint">
        {state === 'error'
          ? 'Não conseguimos montar o pack agora. Tente de novo ou fale com nosso time.'
          : 'Ficha, foto, gravação, prazo e QR em PDF.'}
      </p>
    </div>
  );
}
