import { createContext, useContext } from 'react';
import type { SavedBrandKit } from '../lib/brandKits';

/**
 * Z-243: a marca da conta vira contexto. A revista, a pagina de aprovacao e a
 * previa usam nome e cor do kit escolhido; sem conta (ou sem kit), fica o padrao
 * do site — nenhum componente muda de cor por conta propria.
 */
export interface ActiveBrand {
  id: string | null;
  nome: string;
  /** Cor de destaque em `#rrggbb`, ja validada pela paleta do kit. */
  acento: string | null;
  /** Blob da conta (o download passa pelo caminho de anexos do titular). */
  logoAssetId: string | null;
  /** Rascunho local: o PNG inteiro em data URL, só no aparelho. */
  logoDataUrl: string | null;
  /** Cores na ordem do logo, para quem precisa da paleta inteira. */
  paleta: string[];
}

export interface BrandKitValue {
  kits: SavedBrandKit[];
  active: ActiveBrand | null;
  loading: boolean;
  setActiveKit(id: string | null): void;
  reload(): void;
}

export const BrandKitContext = createContext<BrandKitValue | null>(null);

/** Telas renderizadas fora do provedor (teste, ilha) ficam sem marca, nunca quebram. */
const SEM_MARCA: BrandKitValue = {
  kits: [],
  active: null,
  loading: false,
  setActiveKit: () => undefined,
  reload: () => undefined,
};

export function useBrandKit(): BrandKitValue {
  return useContext(BrandKitContext) ?? SEM_MARCA;
}
