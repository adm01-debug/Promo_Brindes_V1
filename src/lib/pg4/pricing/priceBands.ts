// Portado de Promo_Gifts_V4/src/lib/pg4/pricing/priceBands.ts @ 4d1c7c6 em 2026-12-24; alterações: leitura da faixa de preço por volume direto de v_site_price_bands, com estimativa por quantidade e aviso de faixa.
// Z-154: faixas de preço "a partir de" por volume (100 / 300 / 500 un.), lidas
// da view `v_site_price_bands` do BD Gold (ZD-03 respondida em 02/12/2026).
// A view tem UMA linha por SKU e uma coluna por volume (`a_partir_de_100`,
// `a_partir_de_300`, `a_partir_de_500`, `moeda`, `valid_until`).
// A view devolve valor JÁ arredondado para a dezena — é faixa, não preço: o
// número exato depende de técnica, prazo e frete e só o orçamento fecha.
// Sem view publicada (ou SKU fora dela), a camada devolve `[]` e a página não
// ganha bloco vazio — mesma regra das outras camadas do plano Z.
import { rest } from '../../catalogTransport';

export const PRICE_BAND_QUANTITIES = [100, 300, 500] as const;

export interface PriceBand {
  quantidade: number;
  moeda: string;
  /** Valor unitário "a partir de", já arredondado pela view. */
  aPartirDe: number;
  /** Data até quando a faixa vale (`valid_until` da view), ISO sem hora. */
  validoAte: string | null;
}

type LinhaView = {
  a_partir_de_100?: number | string | null;
  a_partir_de_300?: number | string | null;
  a_partir_de_500?: number | string | null;
  moeda?: string | null;
  valid_until?: string | null;
};

const MOEDA_PADRAO = 'BRL';

function numero(valor: number | string | null | undefined): number | null {
  if (typeof valor === 'number') return Number.isFinite(valor) && valor > 0 ? valor : null;
  if (typeof valor !== 'string' || !valor.trim()) return null;
  const convertido = Number(valor.replace(',', '.'));
  return Number.isFinite(convertido) && convertido > 0 ? convertido : null;
}

/** Z-154: abre a linha da view nas faixas da tela; volume sem valor fica de fora. */
export function parsePriceBandRow(linha: LinhaView): PriceBand[] {
  const moeda = linha.moeda?.trim() || MOEDA_PADRAO;
  const validoAte = linha.valid_until?.slice(0, 10) ?? null;
  return PRICE_BAND_QUANTITIES.flatMap((quantidade) => {
    const aPartirDe = numero(linha[`a_partir_de_${quantidade}` as const]);
    return aPartirDe === null ? [] : [{ quantidade, moeda, aPartirDe, validoAte }];
  });
}

/** Ordena por quantidade e descarta repetição da mesma faixa. */
export function sortPriceBands(faixas: PriceBand[]): PriceBand[] {
  const vistos = new Set<number>();
  return [...faixas]
    .sort((a, b) => a.quantidade - b.quantidade)
    .filter((faixa) => {
      if (vistos.has(faixa.quantidade)) return false;
      vistos.add(faixa.quantidade);
      return true;
    });
}

/**
 * Z-154: calcula o custo estimado para a quantidade pedida usando a MAIOR
 * faixa cabível — a mesma regra comercial do V4 (`price_tiers`): 250 unidades
 * custam como a faixa de 100, 400 como a de 300. Quantidade abaixo da primeira
 * faixa devolve `null`: o site não inventa preço para volume que a tabela não cobre.
 */
export function estimateForQuantity(faixas: PriceBand[], quantidade: number): PriceBand | null {
  if (!Number.isFinite(quantidade) || quantidade <= 0) return null;
  const cabiveis = sortPriceBands(faixas).filter((faixa) => faixa.quantidade <= quantidade);
  return cabiveis.length ? cabiveis[cabiveis.length - 1] ?? null : null;
}

/** Aviso aprovado (G04): o orçamento fecha o número, a faixa só orienta. */
export const PRICE_BAND_NOTICE =
  'O preço final depende da gravação e do prazo: a gente confirma em até 4 h úteis.';

export function formatarMoeda(valor: number, moeda = MOEDA_PADRAO): string {
  try {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: moeda, maximumFractionDigits: 2 });
  } catch {
    return `R$ ${valor.toFixed(2).replace('.', ',')}`;
  }
}

interface FetchOptions {
  signal?: AbortSignal;
  // E-185/ZD-03: a view pode não existir ainda (migration pendente). Erro de
  // leitura nunca quebra a ficha: sem faixa, a seção inteira fica de fora.
  fetcher?: typeof rest;
}

export async function fetchPriceBands(sku: string, options: FetchOptions = {}): Promise<PriceBand[]> {
  const chave = sku?.trim();
  if (!chave) return [];
  const params = new URLSearchParams({
    select: 'a_partir_de_100,a_partir_de_300,a_partir_de_500,moeda,valid_until',
    sku: `eq.${chave}`,
    limit: '1',
  });
  const buscar = options.fetcher ?? rest;
  try {
    const { data } = await buscar<LinhaView[]>('v_site_price_bands', params, options.signal);
    const linha = Array.isArray(data) ? data[0] : undefined;
    return linha ? parsePriceBandRow(linha) : [];
  } catch {
    return [];
  }
}
