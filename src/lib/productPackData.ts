// Z-020: junta a view publica (`CatalogProduct`), a camada editorial por SKU
// (`ProductContent`) e os canais de contato num `PackData` que o motor
// (`productPack.ts`) transforma em PDF. Nenhuma chamada de rede aqui — foto e
// QR sao resolvidos pelo botao.
import type { ProductContent } from '../../shared/productContentTypes';
import type { CatalogProduct, ProductColor } from '../types';
import { COMMERCIAL_HOURS, COMMERCIAL_PHONE_DISPLAY, COMMERCIAL_PHONE_E164 } from './contactChannels';
import { publicSiteOrigin } from './siteOrigin';
import type { PackData, PackField, PackTechnique } from './productPack';

const LEAD_TIME_FALLBACK = 'Consulte gravação e prazo com nosso time de especialistas';
const COLOR_FALLBACK = 'A definir com nosso time';

function formatDimensions(dimensions: CatalogProduct['dimensions']): string | null {
  const { widthCm, heightCm, lengthCm, capacityMl } = dimensions;
  const parts: string[] = [];
  const measure = [widthCm, heightCm, lengthCm].filter((value): value is number => typeof value === 'number' && value > 0);
  if (measure.length > 0) parts.push(`${measure.join(' × ')} cm`);
  if (typeof capacityMl === 'number' && capacityMl > 0) parts.push(`${capacityMl} ml`);
  return parts.length > 0 ? parts.join(' · ') : null;
}

function formatWeight(weightG?: number): string | null {
  if (typeof weightG !== 'number' || weightG <= 0) return null;
  return weightG >= 1000 ? `${(weightG / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg` : `${weightG} g`;
}

/** `marca-laser` -> `Marca laser`: os ids da camada de conteudo viram nome legivel. */
function techniqueName(id: string): string {
  const clean = id.replace(/[-_]+/g, ' ').trim();
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function singleColorName(product: CatalogProduct): string | null {
  return product.colors.length === 1 ? product.colors[0]?.name ?? null : null;
}

export function packFields(product: CatalogProduct): PackField[] {
  const fields: PackField[] = [];
  const dimensions = formatDimensions(product.dimensions);
  if (dimensions) fields.push({ label: 'Medidas', value: dimensions });
  if (product.materials.length > 0) fields.push({ label: 'Material', value: product.materials.join(', ') });
  const weight = formatWeight(product.dimensions.weightG);
  if (weight) fields.push({ label: 'Peso', value: weight });
  if (product.packagingInfo) fields.push({ label: 'Embalagem', value: product.packagingInfo.trim() });
  else if (product.hasCommercialPackaging) fields.push({ label: 'Embalagem', value: 'Embalagem comercial disponível' });
  if (product.engravingType) fields.push({ label: 'Personalização', value: product.engravingType });
  else if (product.allowsPersonalization) fields.push({ label: 'Personalização', value: 'Aceita sua marca' });
  return fields;
}

export function packTechniques(content: ProductContent | null): PackTechnique[] {
  const techniques = content?.tecnicas ?? [];
  return techniques.slice(0, 4).map((technique) => ({
    name: techniqueName(technique.id),
    note: technique.serveParaLogoPequeno ? 'funciona com logo pequeno' : undefined,
  }));
}

export function packLeadTime(product: CatalogProduct): string {
  if (typeof product.leadTimeDays === 'number' && product.leadTimeDays > 0) {
    return `cerca de ${product.leadTimeDays} ${product.leadTimeDays === 1 ? 'dia útil' : 'dias úteis'} depois da arte aprovada`;
  }
  return LEAD_TIME_FALLBACK;
}

export function packMinQuantity(product: CatalogProduct): string | null {
  if (product.minQuantity > 1) return `${product.minQuantity.toLocaleString('pt-BR')} unidades`;
  return null;
}

export function buildPackData(input: {
  product: CatalogProduct;
  color?: ProductColor | null;
  content?: ProductContent | null;
  origin?: string;
  generatedAt?: Date;
}): PackData {
  const { product, color, content } = input;
  const origin = input.origin ?? publicSiteOrigin();
  const whatsappNumber = COMMERCIAL_PHONE_E164.replace(/\D/g, '');
  return {
    siteOrigin: origin,
    productPath: `/produto/${product.slug}`,
    name: product.name,
    sku: product.sku,
    category: product.isKit ? 'Kit corporativo' : null,
    // Produto de cor única não tem escolha a fazer: o pack já sai com ela.
    colorName: color?.name ?? singleColorName(product) ?? (product.colors.length === 0 ? null : COLOR_FALLBACK),
    photoNote: color?.imageUrl
      ? 'A foto desta cor não pôde ser carregada — abra a página do produto'
      : 'A foto desta cor está na página do produto',
    fields: packFields(product),
    techniques: packTechniques(content ?? null),
    leadTime: packLeadTime(product),
    minQuantity: packMinQuantity(product),
    contact: {
      phoneDisplay: COMMERCIAL_PHONE_DISPLAY,
      whatsappUrl: `https://wa.me/${whatsappNumber}`,
      hours: COMMERCIAL_HOURS,
    },
    noPriceNote: 'Preço sob consulta: a faixa de investimento está na página do produto, sempre atualizada.',
    generatedAt: input.generatedAt ?? new Date(),
  };
}
