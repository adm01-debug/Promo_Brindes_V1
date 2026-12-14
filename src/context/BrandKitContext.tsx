import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { readBrandKitDraft } from '../lib/brandKit';
import type { SavedBrandKit } from '../lib/brandKits';
import { getLocal, removeLocal, setLocal } from '../lib/localStore';
import { BrandKitContext, type ActiveBrand, type BrandKitValue } from './brandKit';
import { useCustomerAuth } from './customerAuth';

const HEAT = /^#[0-9a-f]{6}$/i;
const ACTIVE_KEY = 'brand-kit-active';

function fromKit(kit: SavedBrandKit): ActiveBrand {
  const principal = HEAT.test(kit.cores.principal ?? '') ? (kit.cores.principal as string) : null;
  const primeira = kit.cores.paleta.find((cor) => HEAT.test(cor)) ?? null;
  return {
    id: kit.id,
    nome: kit.nome,
    acento: principal ?? primeira,
    logoAssetId: kit.logoAssetId,
    logoDataUrl: null,
    paleta: kit.cores.paleta.filter((cor) => HEAT.test(cor)).slice(0, 5),
  };
}

/** Sem conta, o rascunho local ainda da nome e cor e nao sai do aparelho. */
function fromDraft(): ActiveBrand | null {
  const draft = readBrandKitDraft();
  if (!draft) return null;
  const acento = draft.primary?.hex ?? draft.palette[0]?.hex ?? null;
  return {
    id: null,
    nome: draft.name.trim(),
    acento: acento && HEAT.test(acento) ? acento.toLowerCase() : null,
    logoAssetId: null,
    logoDataUrl: draft.logoDataUrl || null,
    paleta: draft.palette.map((cor) => cor.hex).filter((cor) => HEAT.test(cor)).slice(0, 5),
  };
}

export function BrandKitProvider({ children }: { children: ReactNode }) {
  const { user } = useCustomerAuth();
  const [kits, setKits] = useState<SavedBrandKit[]>([]);
  const [activeId, setActiveId] = useState<string | null>(() => getLocal(ACTIVE_KEY));
  const [loading, setLoading] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [draftMarca, setDraftMarca] = useState<ActiveBrand | null>(() => fromDraft());

  useEffect(() => {
    if (!user) {
      setKits([]);
      setDraftMarca(fromDraft());
      setLoading(false);
      return;
    }
    let activeSearch = true;
    setLoading(true);
    // Import dinamico: o cliente do Supabase (~227 KiB) nao pode entrar no
    // bundle de entrada por causa da marca — este provider vive no App.
    void import('../lib/brandKits')
      .then(({ listMyBrandKits }) => listMyBrandKits())
      .then((lista) => { if (activeSearch) setKits(lista); })
      // A marca nunca derruba a tela: sem kit, o site usa o padrao.
      .catch(() => { if (activeSearch) setKits([]); })
      .finally(() => { if (activeSearch) setLoading(false); });
    return () => { activeSearch = false; };
  }, [user, nonce]);

  const setActiveKit = useCallback((id: string | null) => {
    setActiveId(id);
    if (id) setLocal(ACTIVE_KEY, id);
    else removeLocal(ACTIVE_KEY);
  }, []);

  const active = useMemo<ActiveBrand | null>(() => {
    if (kits.length) {
      const escolhido = (activeId && kits.find((kit) => kit.id === activeId)) || kits[0];
      return escolhido ? fromKit(escolhido) : null;
    }
    return draftMarca;
  }, [kits, activeId, draftMarca]);

  const value = useMemo<BrandKitValue>(
    () => ({ kits, active, loading, setActiveKit, reload: () => setNonce((n) => n + 1) }),
    [kits, active, loading, setActiveKit],
  );

  return <BrandKitContext.Provider value={value}>{children}</BrandKitContext.Provider>;
}
