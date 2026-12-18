import type { CatalogProduct } from '../types';

export interface ProductLimit {
  label: string;
  value: string;
}

const ENGRAVING_LABEL: Record<string, string> = {
  laser: 'Gravação a laser',
  laser_engraving: 'Gravação a laser',
  silk: 'Serigrafia',
  silkscreen: 'Serigrafia',
  pad: 'Tampografia',
  pad_printing: 'Tampografia',
  pad_print: 'Tampografia',
  embroidery: 'Bordado',
  bordado: 'Bordado',
  sublimation: 'Sublimação',
  digital: 'Impressão digital',
  digital_print: 'Impressão digital',
  transfer: 'Transfer',
  uv: 'Impressão UV',
  uv_print: 'Impressão UV',
  hot_stamping: 'Hot stamping',
  doming: 'Doming',
  offset: 'Offset',
  flexo: 'Flexografia',
};

/** Nome amigavel de uma tecnica pelo id (`marca-laser`, `hot_stamping`...). */
export function techniqueLabel(raw: string): string {
  return engravingLabel(raw);
}

function engravingLabel(raw: string): string {
  const key = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
  return ENGRAVING_LABEL[key] ?? raw.trim();
}

function formatDays(days: number): string {
  return days === 1 ? '1 dia útil' : `${days} dias úteis`;
}

/**
 * Limites que o produto de fato tem, na ordem em que o cliente decide:
 * quantidade, personalização (onde e como), embalagem e prazo.
 * Campo vazio no catálogo não vira linha: mostrar "não informado" no
 * lugar de um limite esconde que o dado falta e sugere restrição inexistente.
 */
export function productLimits(product: Pick<CatalogProduct,
  'minQuantity' | 'allowsPersonalization' | 'engravingType' | 'engravingDescription' | 'hasCommercialPackaging' | 'packagingInfo' | 'leadTimeDays'>): ProductLimit[] {
  const limits: ProductLimit[] = [];

  if (product.minQuantity > 1) {
    limits.push({ label: 'Quantidade mínima', value: `${product.minQuantity.toLocaleString('pt-BR')} peças` });
  }

  if (product.allowsPersonalization) {
    if (product.engravingType) {
      limits.push({ label: 'Personalização', value: engravingLabel(product.engravingType) });
    }
    if (product.engravingDescription) {
      limits.push({ label: 'Onde a marca aparece', value: product.engravingDescription });
    }
  }

  limits.push({
    label: 'Embalagem individual',
    value: product.hasCommercialPackaging
      ? (product.packagingInfo || 'Disponível para este item')
      : (product.packagingInfo ? `A confirmar — ${product.packagingInfo}` : 'A confirmar com nosso time'),
  });

  if (product.leadTimeDays && product.leadTimeDays > 0) {
    limits.push({ label: 'Prazo de produção', value: `cerca de ${formatDays(product.leadTimeDays)}` });
  }

  return limits;
}
