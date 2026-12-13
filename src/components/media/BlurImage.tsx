import { useEffect, useRef, useState } from 'react';
import { decodeBlurhash } from '../../lib/blurhash';
import { reportClientError } from '../../lib/clientObservability';
import { replaceBrokenProductImage } from '../../lib/images';
import './media.css';

const PLACEHOLDER_SIZE = 32;

interface BlurImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  blurhash?: string | null;
  className?: string;
  /** Z-068 ? foto que veio do proxy de mídia já ganhou hash no nome; só foto local fica em cache curto. */
  imageClassName?: string;
  loading?: 'lazy' | 'eager';
  style?: React.CSSProperties;
}

/** Z-069 ? blurhash decodificado em canvas 32x32 enquanto a foto chega; o layout não salta. */
export function BlurImage({ src, alt, width, height, blurhash, className, imageClassName, loading = 'lazy', style }: BlurImageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(false);
  }, [src]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    if (!blurhash) {
      canvas.hidden = true;
      return;
    }
    const pixels = decodeBlurhash(blurhash, PLACEHOLDER_SIZE, PLACEHOLDER_SIZE);
    if (!pixels) {
      canvas.hidden = true;
      return;
    }
    canvas.hidden = false;
    const image = context.createImageData(PLACEHOLDER_SIZE, PLACEHOLDER_SIZE);
    image.data.set(pixels);
    context.putImageData(image, 0, 0);
  }, [blurhash]);

  return (
    <span
      className={className ? `blur-image ${className}` : 'blur-image'}
      style={{ ...style, aspectRatio: `${width} / ${height}` }}
      data-loaded={loaded ? 'true' : 'false'}
    >
      <canvas ref={canvasRef} className="blur-image__placeholder" width={PLACEHOLDER_SIZE} height={PLACEHOLDER_SIZE} aria-hidden="true" />
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        decoding="async"
        referrerPolicy="no-referrer"
        className={imageClassName ? `blur-image__photo ${imageClassName}` : 'blur-image__photo'}
        onLoad={() => setLoaded(true)}
        onError={(event) => {
          // B07: a falha da foto vai para o painel de Analytics sem dado pessoal.
          reportClientError(Object.assign(new Error('product_image_unavailable'), { code: 'product_image_unavailable' }));
          replaceBrokenProductImage(event);
        }}
      />
    </span>
  );
}
