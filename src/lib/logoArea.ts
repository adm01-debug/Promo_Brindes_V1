/**
 * Z-162/E10: a area do logo e marcada sobre uma foto especifica. Guardar o
 * hash dessa foto permite detectar a troca depois: foto nova sem remarcar
 * desliga o mockup daquele SKU em vez de pintar o logo no lugar errado.
 */

/** Hash curto e estavel do endereco da foto. Nao e criptografico: serve para comparar. */
export function photoHash(url: string): string {
  const texto = url.trim();
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < texto.length; i += 1) {
    const c = texto.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 + c, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(36)}${h2.toString(36)}`.padStart(4, '0').slice(0, 16);
}

export type AreaStatus = 'marcada' | 'sem-area' | 'foto-trocada';

/**
 * Estado da marcacao daquele SKU. `foto-trocada` e o caso que o validador
 * avisa: a area existe, mas foi desenhada sobre outra foto.
 */
export function areaStatus(area: { x: number; y: number; w: number; h: number; fotoHash?: string } | null | undefined, fotoAtual: string): AreaStatus {
  if (!area) return 'sem-area';
  if (!area.fotoHash) return 'marcada';
  return area.fotoHash === photoHash(fotoAtual) ? 'marcada' : 'foto-trocada';
}
