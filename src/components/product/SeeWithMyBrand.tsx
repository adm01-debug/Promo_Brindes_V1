import { Image as ImageIcon, Loader2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useBrandKit } from '../../context/brandKit';
import { useCustomerAuth } from '../../context/customerAuth';
import { brandLogoSource } from '../../lib/brandKit';
import { siteSupabase } from '../../lib/siteSupabase';
import { trackFunnelEvent, type TechniqueGroup } from '../../lib/analytics';
import { uploadMyBriefingAsset } from '../../lib/briefingAssets';
import { saveMyMockup } from '../../lib/customerMockups';
import { composeMockup, composeUnavailable, downloadMockup, fitBitmap, mockupFileName } from '../../lib/mockup/compose';
import type { LogoArea } from '../../lib/mockup/compose';

/**
 * O grupo da técnica é decidido pelo catálogo; a técnica exata nunca vai no evento.
 */
export function techniqueGroup(techniqueId: string | null | undefined): TechniqueGroup {
  const id = (techniqueId ?? '').toLowerCase();
  if (/bordad|embroider/.test(id)) return 'bordado';
  if (/laser|grav/.test(id)) return 'gravacao';
  if (/silk|serigraf|tampograf|pad-|sublima|digital|transfer|uv|hot|stamp|doming|offset|flexo|print/.test(id)) return 'impressao';
  return 'outra';
}

/** Converte o canvas da prévia em PNG para enviar ao bucket privado de anexos. */
function canvasToPngFile(canvas: HTMLCanvasElement, sku: string): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Não conseguimos preparar a imagem para salvar.'));
        return;
      }
      resolve(new File([blob], `previa-${sku.toLowerCase().slice(0, 40)}.png`, { type: 'image/png' }));
    }, 'image/png');
  });
}

/**
 * Z-245: "Ver com minha marca" na página do produto. Só aparece nos produtos
 * que declaram `areaLogo` na ficha. Usa o kit da marca de quem está logado ou,
 * sem conta, o logo guardado neste aparelho. Antes e depois lado a lado e
 * download do PNG — a composição inteira acontece no navegador.
 * Z-247: logado também guarda a prévia na conta ("Salvar na conta").
 */
export function SeeWithMyBrand({ photoUrl, area, sku, productName, techniqueId }: { photoUrl: string | null; area: LogoArea | null; sku: string; productName: string; techniqueId?: string | null }) {
  const { active } = useBrandKit();
  const { user } = useCustomerAuth();
  const [aberto, setAberto] = useState(false);
  const [estado, setEstado] = useState<'idle' | 'gerando' | 'pronto' | 'erro'>('idle');
  const [mensagem, setMensagem] = useState('');
  const [resultado, setResultado] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [salvo, setSalvo] = useState('');
  const [erroSalvar, setErroSalvar] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const indisponivel = composeUnavailable(area);
  const marcaAtiva = active?.id ?? null;
  const logoLocal = active?.logoDataUrl ?? null;

  useEffect(() => {
    setResultado(null);
    setEstado('idle');
    setMensagem('');
    setSalvo('');
    setErroSalvar('');
  }, [photoUrl, marcaAtiva, logoLocal]);

  const compor = useCallback(async () => {
    if (!area || !photoUrl) return;
    setEstado('gerando');
    setMensagem('');
    const logoSrc = await brandLogoSource(active);
    if (!logoSrc) {
      setEstado('erro');
      setMensagem('Envie o logo da sua marca na sua conta para ver esta prévia.');
      return;
    }
    const [foto, logo] = await Promise.all([carregarImagem(photoUrl), carregarImagem(logoSrc)]);
    if (!foto || !logo) {
      setEstado('erro');
      setMensagem('Não conseguimos carregar a foto agora. Tente de novo em instantes.');
      return;
    }
    try {
      const fotoFinal = 'close' in foto ? await fitBitmap(foto as ImageBitmap) : foto;
      const canvas = composeMockup({ photo: fotoFinal, logo, area });
      canvasRef.current = canvas;
      setResultado(canvas.toDataURL('image/png'));
      setEstado('pronto');
    } catch {
      setEstado('erro');
      setMensagem('A foto deste produto não permite gerar o arquivo no navegador. Baixe o pack para mostrar sua marca ao time.');
    }
  }, [area, photoUrl, active]);

  /**
   * Z-247: guarda a prévia na conta. A imagem composta entra no bucket privado de
   * anexos (referência) e a RPC amarra o mockup ao SKU, à área e ao logo usado.
   * Regravar o mesmo produto atualiza o registro do próprio cliente (I16).
   */
  const salvarNaConta = useCallback(async () => {
    if (!area || !canvasRef.current || salvando) return;
    setSalvando(true);
    setErroSalvar('');
    setSalvo('');
    try {
      if (!siteSupabase) throw new Error('Entre na sua conta para guardar esta prévia.');
      const upload = await uploadMyBriefingAsset(await canvasToPngFile(canvasRef.current, sku), 'reference');
      await saveMyMockup({
        sku,
        area,
        imageAssetId: upload.id,
        logoAssetId: active?.logoAssetId ?? null,
      });
      trackFunnelEvent('mockup_save', { tecnica_grupo: techniqueGroup(techniqueId) });
      setSalvo('Prévia salva em “Meus mockups”, na sua conta.');
    } catch (failure) {
      setErroSalvar(failure instanceof Error && failure.message ? failure.message : 'Não conseguimos salvar esta prévia agora. Tente de novo.');
    } finally {
      setSalvando(false);
    }
  }, [active?.logoAssetId, area, salvando, sku, techniqueId]);

  if (indisponivel) return null;

  return (
    <div className="see-brand">
      <button type="button" className="button button--paper button--wide" onClick={() => { setAberto(true); if (estado === 'idle') void compor(); }}>
        <ImageIcon size={17} /> Ver com minha marca
      </button>
      {active?.nome
        ? <p className="see-brand__hint">Usa a marca <strong>{active.nome}</strong> da sua conta ou deste aparelho.</p>
        : <p className="see-brand__hint">Envie o logo na página de marca e ele fica só neste aparelho.</p>}
      {aberto && (
        <div className="see-brand__sheet" role="dialog" aria-modal="true" aria-label={`Prévia de ${productName} com a sua marca`}>
          <button type="button" className="see-brand__close" onClick={() => setAberto(false)} aria-label="Fechar prévia"><X size={18} /></button>
          <h3>Assim fica com a sua marca</h3>
          {estado === 'gerando' && <p className="see-brand__status" role="status"><Loader2 size={16} /> Montando a prévia…</p>}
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
          {resultado && user ? (
            salvando
              ? <p className="see-brand__status" role="status"><Loader2 size={16} /> Salvando na sua conta…</p>
              : <button type="button" className="button button--paper button--wide" onClick={() => { void salvarNaConta(); }}>Salvar na conta</button>
          ) : null}
          {resultado && !user ? (
            <p className="see-brand__note"><Link to="/conta">Entre na sua conta</Link> para guardar esta prévia em “Meus mockups”.</p>
          ) : null}
          {salvo ? <p className="see-brand__note" role="status">{salvo}</p> : null}
          {erroSalvar ? <p className="see-brand__status" role="alert">{erroSalvar}</p> : null}
          <p className="see-brand__note">Prévia ilustrativa. A gravação final é confirmada pelo time com o arquivo vetorial do seu logo.</p>
        </div>
      )}
    </div>
  );
}

/** Carrega a imagem com CORS; sem CORS o canvas ficaria "tainted" ao salvar. */
function carregarImagem(src: string): Promise<CanvasImageSource | null> {
  return new Promise((resolve) => {
    const imagem = new Image();
    imagem.crossOrigin = 'anonymous';
    imagem.onload = () => { void createImageBitmap(imagem).then(resolve).catch(() => resolve(imagem)); };
    imagem.onerror = () => resolve(null);
    imagem.src = src;
  });
}
