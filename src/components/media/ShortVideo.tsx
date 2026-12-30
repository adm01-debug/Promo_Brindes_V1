import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { trackFunnelEvent } from '../../lib/analytics';
import { hasSoundOptIn, markSoundOptIn } from '../../lib/soundSession';
import './media.css';

// Z-067: video curto de uso do brinde. O quadro so ocupa a tela quando o
// visitante chega nele (60% visivel) e vai embora calado: sem som por padrao,
// sem download antecipado e sem tocar para quem pediu menos animacao ou menos
// dados no sistema operacional.
export interface ShortVideoSource {
  mp4?: string;
  poster?: string;
  legenda?: string;
  duracaoS?: number;
}

const VISIBLE_RATIO = 0.6;

function matchMediaSafe(query: string): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(query).matches;
}

function asksLessMotion(): boolean {
  return matchMediaSafe('(prefers-reduced-motion: reduce)');
}

function asksLessData(): boolean {
  if (typeof navigator !== 'undefined') {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return true;
  }
  return matchMediaSafe('(prefers-reduced-data: reduce)');
}

export function ShortVideo({
  video,
  productId,
  productName,
  corMostrada,
  temOutrasCores = false,
}: {
  video: ShortVideoSource;
  productId: string;
  productName: string;
  corMostrada?: string;
  temOutrasCores?: boolean;
}) {
  const elementRef = useRef<HTMLVideoElement>(null);
  const playedRef = useRef(false);
  const faixaEnviadaRef = useRef(false);
  const [autoplayAllowed] = useState(() => !asksLessMotion() && !asksLessData());
  const [blocked, setBlocked] = useState(false);
  const [failed, setFailed] = useState(false);
  const [muted, setMuted] = useState(true);
  // Z-071: quem ja pediu som nesta visita ve "Reproduzir com som"; os outros
  // videos seguem mudos ate o proprio toque.
  const [soundKnown] = useState(() => hasSoundOptIn());

  const play = useCallback(() => {
    const element = elementRef.current;
    if (!element) return;
    const result = element.play() as Promise<void> | undefined;
    // iOS em modo de economia recusa o play sem gesto: o botao fica no lugar.
    if (result?.catch) void result.catch(() => setBlocked(true));
  }, []);

  useEffect(() => {
    const element = elementRef.current;
    if (!element || !autoplayAllowed || failed) return;
    if (typeof IntersectionObserver !== 'function') return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= VISIBLE_RATIO) {
          if (element.paused) play();
        } else if (!element.paused) {
          element.pause();
        }
      }
    }, { threshold: [VISIBLE_RATIO] });
    observer.observe(element);
    return () => observer.disconnect();
  }, [autoplayAllowed, failed, play]);

  // Z-145: o evento leva a faixa de duracao assistida. Sem ela o funil so
  // sabia que o video abriu, nao se alguem passou dos primeiros segundos. A
  // faixa e fechada quando o visitante pausa, sai da tela ou o video termina:
  // cada exibicao conta uma vez, no ponto mais adiantado que chegou.
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return undefined;
    const faixa = () => {
      const total = element.duration;
      if (!Number.isFinite(total) || total <= 0) return null;
      const visto = element.currentTime / total;
      if (visto >= 0.75) return '75+' as const;
      if (visto >= 0.5) return '50-75' as const;
      if (visto >= 0.25) return '25-50' as const;
      return '0-25' as const;
    };
    const fechar = (inicial = false) => {
      if (!playedRef.current || faixaEnviadaRef.current) return;
      const atual = faixa();
      // Z-145: ao tocar, a faixa pode nao existir ainda (duracao nao carregada);
      // nesse caso o evento sai sem faixa, como era antes, e o fechamento real
      // acontece na pausa ou no fim.
      if (!atual && !inicial) return;
      faixaEnviadaRef.current = true;
      trackFunnelEvent('product_video_play', atual ? { product_id: productId, faixa: atual } : { product_id: productId });
    };
    const onPlay = () => {
      if (playedRef.current) return;
      playedRef.current = true;
      faixaEnviadaRef.current = false;
      fechar(true);
    };
    const onFim = () => {
      faixaEnviadaRef.current = false;
      fechar();
    };
    const onSaida = () => {
      if (!element.paused) return;
      faixaEnviadaRef.current = false;
      fechar();
    };
    element.addEventListener('play', onPlay);
    element.addEventListener('pause', onSaida);
    element.addEventListener('ended', onFim);
    return () => {
      element.removeEventListener('play', onPlay);
      element.removeEventListener('pause', onSaida);
      element.removeEventListener('ended', onFim);
      fechar();
    };
  }, [productId]);

  function toggleSound() {
    const element = elementRef.current;
    if (!element) return;
    const nextMuted = !muted;
    element.muted = nextMuted;
    setMuted(nextMuted);
    if (!nextMuted) markSoundOptIn();
    if (!nextMuted && element.paused) play();
  }

  // Z-071: toque com som num item so, a pedido; o estado do proximo item nao muda.
  function playWithSound() {
    const element = elementRef.current;
    if (element) {
      element.muted = false;
      setMuted(false);
    }
    markSoundOptIn();
    play();
  }

  if (!video.mp4) return null;

  return (
    <figure className="short-video">
      <div className="short-video__frame">
        {/* O video nasce mudo e decorativo: a descricao vai no figcaption. Fala so entra com WebVTT junto. */}
        {/* eslint-disable-next-line jsx-a11y-x/media-has-caption */}
        <video
          ref={elementRef}
          className="short-video__media"
          src={video.mp4}
          poster={video.poster}
          muted={muted}
          playsInline
          loop
          preload="none"
          aria-label={`Vídeo de uso: ${productName}`}
          onError={() => setFailed(true)}
        />
        {failed && (
          <p className="short-video__fallback" role="status">
            Vídeo indisponível agora. A foto continua valendo.
          </p>
        )}
        {!failed && (blocked || !autoplayAllowed) && (
          <button type="button" className="short-video__play" onClick={soundKnown ? playWithSound : play}>
            {soundKnown ? <Volume2 size={18} aria-hidden /> : <Play size={18} aria-hidden />}
            {soundKnown ? 'Reproduzir com som' : 'Reproduzir'}
          </button>
        )}
        {!failed && (
          <button
            type="button"
            className="short-video__sound"
            aria-pressed={!muted}
            aria-label={muted ? 'Ativar som do vídeo' : 'Desativar som do vídeo'}
            onClick={toggleSound}
          >
            {muted ? <VolumeX size={16} aria-hidden /> : <Volume2 size={16} aria-hidden />}
          </button>
        )}
      </div>
      {video.legenda && <figcaption className="short-video__caption">{video.legenda}</figcaption>}
      {/* E03 (Z-145): o video foi gravado numa cor. Sem isso o visitante acha que a unica cor e a da tela. */}
      {corMostrada && temOutrasCores && (
        <p className="short-video__color-note">Cor mostrada: {corMostrada}; outras cores na ficha.</p>
      )}
    </figure>
  );
}