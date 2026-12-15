import { Image as ImageIcon, Loader2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useBrandKit } from '../../context/brandKit';
import { brandLogoSource } from '../../lib/brandKit';
import { composeMockup, composeUnavailable, downloadMockup, fitBitmap, mockupFileName } from '../../lib/mockup/compose';
import type { LogoArea } from '../../lib/mockup/compose';

/**
 * Z-245: "Ver com minha marca" na página do produto. Só aparece nos produtos
 * que declaram `areaLogo` na ficha. Usa o kit da marca de quem está logado ou,
 * sem conta, o logo guardado neste aparelho. Antes e depois lado a lado e
 * download do PNG — a composição inteira acontece no navegador.
 */
export function SeeWithMyBrand({ photoUrl, area, sku, productName }: { photoUrl: string | null; area: LogoArea | null; sku: string; productName: string }) {
  const { active } = useBrandKit();
  const [aberto, setAberto] = useState(false);
  const [estado, setEstado] = useState<'idle' | 'gerando' | 'pronto' | 'erro'>('idle');
  const [mensagem, setMensagem] = useState<string>('');
  const [resultado, setResultado] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const indisponivel = composeUnavailable(area);

  useEffect(() => {
    setResultado(null);
    setEstado('idle');
    setMensagem('');
  }, [photoUrl, active?.id, active?.logoDataUrl]);

  const compor = useCallback(async () => {
    if (!area || !photoUrl) return;
    const logoSource = brandLogoSource(active);
    if (!logoSource) {
      setEstado('erro');
      setMensagem('Envie o logo da sua marca na sua conta para ver esta prévia.');
      return;
    }
    setEstado('gerando');
    setMensagem('');
    const bitmapFoto = await carregarImagem(photoUrl);
    const bitmapLogo = await carregarImagem(logoSource);
    if (!bitmapFoto || !bitmapLogo) {
      setEstado('erro');
      setMensagem('Não conseguimos carregar a foto com segurança agora. Tente de novo em instantes.');
      return;
    }
    try {
      const foto = 'close' in bitmapFoto ? await fitBitmap(bitmapFoto as ImageBitmap) : bitmapFoto;
      const final = 'close' in bitmapLogo ? bitmapLogo : bitmapLogo;
      const canvas = composeMockup({ photo: foto, logo: final, area });
      canvasRef.current = canvas;
      setResultado(canvas.toDataURL('image/png'));
      setEstado('pronto');
    } catch {
      setEstado('erro');
      setMensagem('A foto deste produto não permite gerar o arquivo no navegador. Baixe o pack para mostrar sua marca ao time.');
    }
  }, [area, photoUrl, active]);

  if (indisponivel) return null;

  return (
    <div className="see-brand">
      <button type="button" className="button button--paper button--wide" onClick={() => { setAberto(true); if (estado === 'idle') void compor(); }}>
        <ImageIcon size={17} /> Ver com minha marca
      </button>
      {active?.nome ? <p className="see-brand__hint">Usa a marca <strong>{active.nome}</strong> deste aparelho ou da sua conta.</p> : <p className="see-brand__hint">Sem conta? Envie o logo na página de marca e ele fica só neste aparelho.</p>}
      {aberto && (
        <div className="see-brand__sheet" role="dialog" aria-modal="true" aria-label={`Prévia de ${productName} com a sua marca`}>
          <button type="button" className="see-brand__close" onClick={() => setAberto(false)} aria-label="Fechar prévia"><X size={18} /></button>
          <h3>Assim fica com a sua marca</h3>
          {estado === 'gerando' && <p className="see-brand__status"><Loader2 size={16} className="spin" /> Montando a prévia…</p>}
          {estado === 'erro' && <p className="see-brand__status" role="alert">{mensagem}</p>}
          {resultado && photoUrl && (
            <div className="see-brand__compare">
              <figure><img src={photoUrl} alt={`${productName} sem marca`} loading="lazy" /><figcaption>Sem marca</figcaption></figure>
              <figure><img src={resultado} alt={`${productName} com a sua marca`} /><figcaption>Com a sua marca</figcaption></figure>
            </div>
          )}
          {resultado && (
            <button type="button" className="button button--green button--wide" onClick={() => { if (canvasRef.current) downloadMockup(canvasRef.current, mockupFileName(sku)); }}>Salvar imagem</button>
          )}
          <p className="see-brand__note">Prévia ilustrativa. A gravação final é confirmada pelo time com o arquivo vetorial do seu logo.</p>
        </div>
      )}
    </div>
  );
}

function carregarImagem(src: string): Promise<CanvasImageSource | null> {
  return new Promise((resolve) => {
    const imagem = new Image();
    imagem.crossOrigin = 'anonymous';
    imagem.onload = () => { void createImageBitmap(imagem).then(resolve).catch(() => resolve(imagem)); };
    imagem.onerror = () => resolve(null);
    imagem.src = src;
  });
}
