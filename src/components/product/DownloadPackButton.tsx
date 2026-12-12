// Z-020: "Baixar o pack" — gera o PDF do produto no proprio navegador, sem
// funcao serverless e sem custo. O motor (`productPack`) e o junta-dados vao
// num chunk separado (import dinamico): a pagina do produto nao paga esse peso
// antes do clique. A busca da foto e o download do arquivo vivem em
// `productPackMedia`, compartilhados com a folha de compartilhamento (Z-027).
import { useState } from 'react';
import { Download } from 'lucide-react';
import type { CatalogProduct, ProductColor } from '../../types';
import { trackFunnelEvent } from '../../lib/analytics';
import { loadPhoto, saveBlob } from '../../lib/productPackMedia';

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

export function DownloadPackButton({ product, color }: { product: CatalogProduct; color?: ProductColor | null }) {
  const [state, setState] = useState<PackState>('idle');

  async function download(): Promise<void> {
    setState('working');
    try {
      const [{ buildPackPdf, packFileName }, { buildPackData }, { loadProductContent }] = await Promise.all([
        import('../../lib/productPack'),
        import('../../lib/productPackData'),
        import('../../lib/productContent'),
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
