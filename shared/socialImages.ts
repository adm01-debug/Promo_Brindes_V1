import type { CatalogEditorialId } from './catalogEditorial.js';

// Capa social (1200x630) de cada coleção de /catalogos. O Record é exaustivo
// por tipo de propósito: uma coleção nova quebra o typecheck até ganhar card,
// em vez de cair em silêncio na capa genérica. Os arquivos são gerados por
// scripts/generate-social-cards.mjs a partir da paleta de src/lib/catalogLibrary.ts.
export const catalogSocialImages: Record<CatalogEditorialId, string> = {
  'onboarding-com-cultura': '/images/og/colecao-onboarding-com-cultura.png',
  'eventos-que-continuam': '/images/og/colecao-eventos-que-continuam.png',
  'reconhecimento-com-desejo': '/images/og/colecao-reconhecimento-com-desejo.png',
  'relacionamento-que-fica': '/images/og/colecao-relacionamento-que-fica.png',
  'novas-tendencias': '/images/og/colecao-novas-tendencias.png',
  'escolhas-de-menor-impacto': '/images/og/colecao-escolhas-de-menor-impacto.png',
  'tech-que-resolve': '/images/og/colecao-tech-que-resolve.png',
  'celebracoes-com-significado': '/images/og/colecao-celebracoes-com-significado.png',
  'kits-prontos-para-combinar': '/images/og/colecao-kits-prontos-para-combinar.png',
  'sua-marca-em-cena': '/images/og/colecao-sua-marca-em-cena.png',
};

export function catalogSocialImage(id: CatalogEditorialId | null | undefined): string | undefined {
  return id ? catalogSocialImages[id] : undefined;
}
// Capa social (1200x630) de cada data da agenda aberta em
// /datas-comemorativas?data=<id>. A fonte dos ids e api/_lib/curatedPagePreviews.ts,
// que tambem alimenta o HTML inicial de api/site-page.ts; o teste
// tests/api/site-page.test.ts falha se um id publicado ficar sem card ou sem arquivo.
// Os arquivos saem de scripts/generate-social-cards.mjs.
export const occasionSocialImages: Record<string, string> = {
  'ano-novo': '/images/og/data-ano-novo.png',
  'volta-ao-trabalho': '/images/og/data-volta-ao-trabalho.png',
  'carnaval': '/images/og/data-carnaval.png',
  'dia-da-mulher': '/images/og/data-dia-da-mulher.png',
  'dia-do-consumidor': '/images/og/data-dia-do-consumidor.png',
  'dia-da-felicidade': '/images/og/data-dia-da-felicidade.png',
  'pascoa': '/images/og/data-pascoa.png',
  'dia-da-terra': '/images/og/data-dia-da-terra.png',
  'dia-do-trabalho': '/images/og/data-dia-do-trabalho.png',
  'dia-do-marketing': '/images/og/data-dia-do-marketing.png',
  'dia-das-maes': '/images/og/data-dia-das-maes.png',
  'dia-da-industria': '/images/og/data-dia-da-industria.png',
  'dia-do-meio-ambiente': '/images/og/data-dia-do-meio-ambiente.png',
  'dia-dos-namorados': '/images/og/data-dia-dos-namorados.png',
  'festas-juninas': '/images/og/data-festas-juninas.png',
  'dia-do-amigo': '/images/og/data-dia-do-amigo.png',
  'dia-da-amizade': '/images/og/data-dia-da-amizade.png',
  'dia-dos-pais': '/images/og/data-dia-dos-pais.png',
  'dia-do-estudante': '/images/og/data-dia-do-estudante.png',
  'dia-do-estagiario': '/images/og/data-dia-do-estagiario.png',
  'dia-do-cliente': '/images/og/data-dia-do-cliente.png',
  'dia-da-arvore': '/images/og/data-dia-da-arvore.png',
  'dia-da-secretaria': '/images/og/data-dia-da-secretaria.png',
  'dia-do-vendedor': '/images/og/data-dia-do-vendedor.png',
  'dia-das-criancas': '/images/og/data-dia-das-criancas.png',
  'dia-do-professor': '/images/og/data-dia-do-professor.png',
  'halloween': '/images/og/data-halloween.png',
  'empreendedorismo-feminino': '/images/og/data-empreendedorismo-feminino.png',
  'consciencia-negra': '/images/og/data-consciencia-negra.png',
  'black-friday': '/images/og/data-black-friday.png',
  'dia-da-pessoa-com-deficiencia': '/images/og/data-dia-da-pessoa-com-deficiencia.png',
  'natal': '/images/og/data-natal.png',
  'confraternizacao': '/images/og/data-confraternizacao.png',
};

export function occasionSocialImage(id: string | null | undefined): string | undefined {
  return id ? occasionSocialImages[id] : undefined;
}
