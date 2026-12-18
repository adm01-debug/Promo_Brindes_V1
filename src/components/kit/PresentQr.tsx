import './present-qr.css';
import QRCode from 'qrcode/lib/core/qrcode.js';
import { useMemo } from 'react';

/**
 * Z-290/K05: o QR que vai impresso na caixa do kit.
 *
 * Nivel de correcao M, o mesmo dos cartoes de produto (Z-027), porque a caixa
 * viaja e o QR fica exposto a dobra e a riscos. Sai como SVG de path unico:
 * imprime nitido a 2 cm e nao vira centenas de nos no DOM.
 */
export const PRESENT_QR_ERROR_CORRECTION_LEVEL = 'M';

export function presentQrPath(url: string): { size: number; path: string } {
  const qr = QRCode.create(url, { errorCorrectionLevel: PRESENT_QR_ERROR_CORRECTION_LEVEL });
  const { size, data } = qr.modules;
  const parts: string[] = [];
  data.forEach((filled, index) => {
    if (!filled) return;
    parts.push(`M${index % size} ${Math.floor(index / size)}h1v1h-1z`);
  });
  return { size, path: parts.join('') };
}

interface PresentQrProps {
  url: string;
  /** Lado em pixels na tela; o SVG escala sem perder definicao no papel. */
  size?: number;
  caption?: string;
}

export default function PresentQr({ url, size = 168, caption }: PresentQrProps) {
  const qr = useMemo(() => presentQrPath(url), [url]);
  return (
    <figure className="present-qr">
      <svg
        viewBox={`0 0 ${qr.size} ${qr.size}`}
        width={size}
        height={size}
        role="img"
        aria-label="QR do presente para imprimir e colar na caixa"
        shapeRendering="crispEdges"
      >
        <rect width={qr.size} height={qr.size} fill="#ffffff" />
        <path d={qr.path} fill="#171a18" />
      </svg>
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  );
}
