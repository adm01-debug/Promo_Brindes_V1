// Z-020 / Z-027: busca da foto com CORS e download do arquivo gerado no
// navegador. Ficava dentro do botão do pack; virou módulo quando a folha de
// compartilhamento passou a precisar das mesmas duas operações.

export type PhotoMime = 'image/png' | 'image/jpeg';

export interface PhotoBytes {
  bytes: Uint8Array;
  mime: PhotoMime;
}

function mimeFromHeader(value: string | null): PhotoMime | null {
  const type = (value ?? '').split(';')[0]?.trim().toLowerCase();
  // WebP fica de fora: o motor só embute JPEG ou PNG convertido; sem isso a
  // página sai com o aviso da foto em vez de uma imagem corrompida.
  if (type === 'image/png') return 'image/png';
  if (type === 'image/jpeg' || type === 'image/jpg') return 'image/jpeg';
  return null;
}

export async function loadPhoto(url?: string): Promise<PhotoBytes | null> {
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

export function saveBlob(blob: Blob, fileName: string): void {
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = fileName;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(href), 4000);
}
