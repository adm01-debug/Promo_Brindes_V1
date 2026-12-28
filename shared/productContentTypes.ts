// Z-136/Z-138: tipos da camada de conteudo editorial por SKU (Anexo A de
// docs/plano-z/03-blocos-E-F.md). Vive em shared/ (sem imports de Node) para
// que api/_lib/productContent.ts (servidor) e src/lib/productContent.ts
// (cliente, projeto tsconfig.app.json sem `types: node`) possam importar o
// mesmo tipo sem puxar `node:fs`/`node:path` para o bundle do navegador.

export interface ProductContentMedia {
  foto?: string;
  origem?: 'promo' | 'cliente-autorizado';
  blurhash?: string;
}

export interface ProductContent {
  sku: string;
  atualizadoEm: string;
  /** Z-169: dia (UTC) em que a primeira camada editorial do SKU ficou visível em produção. */
  camadaNoArEm?: string;
  fimDeVida?: { material?: string; reciclavel: boolean; durabilidadeEsperada?: string; fonte: string };
  seo?: { titulo?: string; descricao?: string };
  videoUso?: { mp4?: string; poster?: string; posterOrigem?: 'promo' | 'cliente-autorizado'; legenda?: string; duracaoS?: number };
  tamanhoNaMao?: ProductContentMedia;
  texturas?: Array<{ foto: string; origem: 'promo' | 'cliente-autorizado'; alt: string; blurhash?: string }>;
  tecnicas?: Array<{
    id: string;
    amostra?: string;
    amostraOrigem?: 'promo' | 'cliente-autorizado';
    serveParaLogoPequeno?: boolean;
    // Z-149: os quatro campos abaixo alimentam a descrição lado a lado; sem eles
    // o nome vem do id e o resto fica omitido, nunca inventado.
    nomeAmigavel?: string;
    servePara?: string;
    prazoDias?: number;
    jargao?: string;
  }>;
  vidaDoBrinde?: { resumo?: string; umDia?: string; umaSemana?: string; umMes?: string };
  // Z-126: esquema pronto para dado próprio (`propria`); nenhuma ficha declara um ainda.
  indiceDeUso?: { valor: number; fonte: 'asi' | 'cliente' | 'interno' | 'propria' };
  combinaCom?: string[];
  naVidaReal?: Array<{ foto: string; origem: 'promo' | 'cliente-autorizado'; legenda: string; autorizacao: { arquivo: string; data: string } }>;
  // Z-162: `fotoHash` amarra a area a uma foto. Foto trocada sem remarcar
  // desliga o mockup daquele SKU em vez de pintar o logo no lugar errado.
  areaLogo?: { x: number; y: number; w: number; h: number; rotacao?: number; superficie?: 'plana' | 'curva' | 'tecido' | 'irregular'; fotoHash?: string };
  giro360?: string | null;
  fontes?: Array<{ afirmacao: string; url: string; data: string }>;
}