import { Image as ImageIcon, Loader2, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useBrandKit } from '../../context/brandKit';
import { useCustomerAuth } from '../../context/customerAuth';
import { brandLogoSource } from '../../lib/brandKit';
import { featureFlagEnabled } from '../../lib/featureFlags';
import { siteSupabase } from '../../lib/siteSupabase';
import { trackFunnelEvent, type MockupSurface } from '../../lib/analytics';
import { uploadMyBriefingAsset } from '../../lib/briefingAssets';
import { saveMyMockup } from '../../lib/customerMockups';
import { composeMockup, composeUnavailable, downloadMockup, fitBitmap, mockupFileName } from '../../lib/mockup/compose';
import { startParticleReveal } from '../../lib/mockup/particleReveal';
import { LOGO_STEP, directionFromKey, nudgeLogoArea, placementLabel, resizeLogoArea } from '../../lib/mockup/logoPlacement';
import { techniqueGroup } from '../../lib/mockup/techniqueGroup';
import type { LogoArea } from '../../lib/mockup/compose';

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
export function SeeWithMyBrand({ photoUrl, area, sku, productName, techniqueId, superficie = 'produto' }: { photoUrl: string | null; area: LogoArea | null; sku: string; productName: string; techniqueId?: string | null; superficie?: MockupSurface }) {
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
  // A prévia recém-criada se forma em pontos antes de aparecer; ajuste de posição não repete.
  const [revelando, setRevelando] = useState(false);
  const revealRef = useRef<HTMLCanvasElement | null>(null);
  // Z-258: posição ajustável por teclado; nasce na área da ficha do produto.
  const [posicao, setPosicao] = useState<LogoArea | null>(area);
  const [ajuste, setAjuste] = useState('');
  const indisponivel = composeUnavailable(area);
  const marcaAtiva = active?.id ?? null;
  const logoLocal = active?.logoDataUrl ?? null;

  useEffect(() => {
    setResultado(null);
    setEstado('idle');
    setMensagem('');
    setSalvo('');
    setErroSalvar('');
    setPosicao(area);
    setAjuste('');
    setRevelando(false);
  }, [photoUrl, marcaAtiva, logoLocal, area]);

  // Layout effect: o primeiro quadro tampa a imagem pronta antes de ela ser pintada.
  useLayoutEffect(() => {
    if (!revelando) return undefined;
    const overlay = revealRef.current;
    const composto = canvasRef.current;
    const cancelar = overlay && composto ? startParticleReveal(overlay, composto, () => setRevelando(false)) : null;
    if (!cancelar) {
      setRevelando(false);
      return undefined;
    }
    return cancelar;
  }, [revelando]);

  const desenhar = useCallback(async (rect: LogoArea, anunciar: boolean) => {
    if (!photoUrl) return;
    const logoSrc = await brandLogoSource(active);
    if (!logoSrc) {
      setEstado('erro');
      setMensagem('Envie o logo da sua marca na sua conta para ver esta prévia.');
      return;
    }
    const [foto, logo] = await Promise.all([carregarImagem(photoUrl), carregarImagem(logoSrc)]);
    if (!foto || !logo) {
      setEstado('erro');
      // Foto que abre na página mas não deixa ler os pixels (servidor sem CORS):
      // tentar de novo nunca resolve, então a mensagem não manda tentar.
      const bloqueada = !foto && await fotoAbreSemLeitura(photoUrl);
      setMensagem(bloqueada ? 'Este produto ainda não tem prévia com marca.' : 'Não conseguimos carregar a foto agora. Tente de novo em instantes.');
      return;
    }
    try {
      const fotoFinal = 'close' in foto ? await fitBitmap(foto as ImageBitmap) : foto;
      const canvas = composeMockup({ photo: fotoFinal, logo, area: rect });
      canvasRef.current = canvas;
      setResultado(canvas.toDataURL('image/png'));
      setRevelando(anunciar);
      setEstado('pronto');
      // Z-256: prévia composta de fato — o evento mede o uso real, dizendo de
      // onde veio a prévia (página do produto hoje). O ajuste de posição (Z-258)
      // refaz só a imagem, sem contar outra criação.
      if (anunciar) trackFunnelEvent('mockup_create', { superficie: superficie });
    } catch {
      setEstado('erro');
      setMensagem('A foto deste produto não permite gerar o arquivo no navegador. Baixe o pack para mostrar sua marca ao time.');
    }
  }, [photoUrl, active, superficie]);

  const compor = useCallback(async () => {
    if (!posicao) return;
    setEstado('gerando');
    setMensagem('');
    await desenhar(posicao, true);
  }, [desenhar, posicao]);

  /**
   * Z-258: aplica o ajuste e redesenha na mesma área. Sem o `await` aqui, dois
   * cliques seguidos disputam o canvas e a última imagem pode vencer com a
   * posição antiga (`SeeWithMyBrand.save.test.tsx` cobre a regravação).
   */
  const ajustar = async (patch: (current: LogoArea) => LogoArea) => {
    if (!posicao) return;
    const proxima = patch(posicao);
    setPosicao(proxima);
    setAjuste(placementLabel(proxima));
    await desenhar(proxima, false);
  };

  /**
   * Z-247: guarda a prévia na conta. A imagem composta entra no bucket privado de
   * anexos (referência) e a RPC amarra o mockup ao SKU, à área e ao logo usado.
   * Regravar o mesmo produto atualiza o registro do próprio cliente (I16).
   */
  const salvarNaConta = useCallback(async () => {
    if (!posicao || !canvasRef.current || salvando) return;
    setSalvando(true);
    setErroSalvar('');
    setSalvo('');
    try {
      if (!siteSupabase) throw new Error('Entre na sua conta para guardar esta prévia.');
      const upload = await uploadMyBriefingAsset(await canvasToPngFile(canvasRef.current, sku), 'reference');
      await saveMyMockup({
        sku,
        area: posicao,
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
  }, [active?.logoAssetId, posicao, salvando, sku, techniqueId]);

  // O logo só é enviado em /estudio: com `VITE_BRAND_STUDIO` desligada, o botão só serve a quem já tem um.
  const semOndeEnviar = !featureFlagEnabled('brandStudio') && !logoLocal && !active?.logoAssetId;
  if (indisponivel || semOndeEnviar) return null;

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
          <button type="button" className="see-brand__close" onClick={() => { setAberto(false); setRevelando(false); }} aria-label="Fechar prévia"><X size={18} /></button>
          <h3>Assim fica com a sua marca</h3>
          {estado === 'gerando' && <p className="see-brand__status" role="status"><Loader2 size={16} /> Montando a prévia…</p>}
          {estado === 'erro' && <p className="see-brand__status" role="alert">{mensagem}</p>}
          {resultado && photoUrl && (
            <div className="see-brand__compare">
              <figure><img src={photoUrl} alt={`${productName} sem marca`} loading="lazy" /><figcaption>Sem marca</figcaption></figure>
              <figure className="see-brand__result">
                <img src={resultado} alt={`${productName} com a sua marca`} />
                {revelando ? <canvas ref={revealRef} className="see-brand__reveal" aria-hidden="true" /> : null}
                <figcaption>Com a sua marca</figcaption>
              </figure>
            </div>
          )}
          {resultado && posicao && (
            // eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions -- grupo de botões: a tecla chega pelos botões focados e move o logo (Z-258)
            <div
              className="see-brand__adjust"
              role="group"
              aria-label="Ajustar a posição do logo"
              onKeyDown={(evento) => {
                const direcao = directionFromKey(evento.key);
                if (!direcao) return;
                evento.preventDefault();
                void ajustar((current) => nudgeLogoArea(current, direcao, evento.shiftKey));
              }}
            >
              <span className="see-brand__adjust-label" id="see-brand-adjust-label">Posição do logo</span>
              <div className="see-brand__adjust-buttons" role="group" aria-labelledby="see-brand-adjust-label">
                <button type="button" aria-label="Mover o logo para a esquerda" onClick={() => void ajustar((current) => nudgeLogoArea(current, 'left'))}>←</button>
                <button type="button" aria-label="Mover o logo para cima" onClick={() => void ajustar((current) => nudgeLogoArea(current, 'up'))}>↑</button>
                <button type="button" aria-label="Mover o logo para baixo" onClick={() => void ajustar((current) => nudgeLogoArea(current, 'down'))}>↓</button>
                <button type="button" aria-label="Mover o logo para a direita" onClick={() => void ajustar((current) => nudgeLogoArea(current, 'right'))}>→</button>
              </div>
              <div className="see-brand__adjust-buttons">
                <button type="button" onClick={() => void ajustar((current) => resizeLogoArea(current, -LOGO_STEP))}>Logo menor</button>
                <button type="button" onClick={() => void ajustar((current) => resizeLogoArea(current, LOGO_STEP))}>Logo maior</button>
              </div>
              <p className="see-brand__note">Cada seta acima move o logo 1%. Use as setas do teclado se preferir (com Shift, 5%). O ajuste entra na imagem que você salva.</p>
              <span className="see-brand__status" role="status" aria-live="polite">{ajuste}</span>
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
            <p className="see-brand__note"><Link to="/entrar">Entre na sua conta</Link> para guardar esta prévia em “Meus mockups”.</p>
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

/** `true` quando a foto existe mas o servidor dela não deixa ler os pixels (sem CORS). */
function fotoAbreSemLeitura(src: string): Promise<boolean> {
  return new Promise((resolve) => {
    const imagem = new Image();
    imagem.onload = () => resolve(true);
    imagem.onerror = () => resolve(false);
    imagem.src = src;
  });
}
