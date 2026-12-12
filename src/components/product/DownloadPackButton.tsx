// Z-020: "Baixar o pack" — gera o PDF do produto no proprio navegador, sem
// funcao serverless e sem custo. O motor (`productPack`) e o junta-dados vao
// num chunk separado (import dinamico): a pagina do produto nao paga esse peso
// antes do clique.
import { useState } from 'react';
import { Download } from 'lucide-react';
import type { CatalogProduct, ProductColor } from '../../types';

type PackState = 'idle' | 'working' | 'error';

export function DownloadPackButton({ product, color }: { product: CatalogProduct; color?: ProductColor | null }) {
  const [state, setState] = useState<PackState>('idle');

  async function download(): Promise<void> {
    setState('working');
    try {
      const { downloadProductPack } = await import('../../lib/productPackDownload');
      await downloadProductPack({ product, color });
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
