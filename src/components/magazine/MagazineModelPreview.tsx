import { useMemo } from 'react';
import { magazineModelSpec } from '../../lib/pg4/magazine/models';
import { MAGAZINE_MODEL_IDS } from '../../lib/magazineModelPreference';
import { paginateMagazine } from '../../lib/pg4/magazine/pagination';
import type { MagazineEdition, MagazineItem, MagazinePage } from '../../lib/pg4/magazine/types';
import MagazineSheet from './MagazineSheet';
import './magazine.css';

interface MagazineModelPreviewProps {
  items: MagazineItem[];
  model: string;
  /** Z-243: marca do titular (nome no topo da capa) e cor de destaque do kit. */
  brand?: string | null;
  accent?: string | null;
  onModel: (id: string) => void;
  onOpen: () => void;
  opening?: boolean;
}

function firstSheet(pages: MagazinePage[], items: MagazineItem[]): MagazinePage {
  return pages.find((page) => page.kind === 'itens') ?? pages.find((page) => page.kind === 'secao') ?? pages[0] ?? {
    index: 0,
    kind: 'capa',
    items,
  };
}

/**
 * Z-193: a previa usa o primeiro brinde da selecao em cada um dos quatro modelos,
 * do mesmo jeito que o `MagazineCardThumbnail` do V4: a pessoa escolhe olhando a
 * folha pronta, nao um nome de modelo.
 */export default function MagazineModelPreview({ items, model, brand = null, accent = null, onModel, onOpen, opening = false }: MagazineModelPreviewProps) {
  const previews = useMemo(() => MAGAZINE_MODEL_IDS.map((id) => {
    const previewItems = items.slice(0, 1);
    const pages = paginateMagazine(previewItems, id);
    const page = firstSheet(pages, previewItems);
    const edition: MagazineEdition = {
      title: 'Sua revista',
      subject: null,
      createdAt: new Date().toISOString(),
      model: id,
      items: previewItems,
      unavailable: 0,
      ...(brand && brand.trim() ? { brand } : {}),
      ...(accent ? { accent } : {}),
      pages,
    };
    return { id, page, edition, spec: magazineModelSpec(id) };
  }), [items, brand, accent]);

  return (
    <div className="magazine-model-preview">
      <p className="magazine-model-preview__intro">Escolha o modelo da revista; a pr&eacute;via mostra o primeiro brinde da sele&ccedil;&atilde;o.</p>
      <div className="magazine-model-preview__grid" role="group" aria-label="Modelos da revista">
        {previews.map(({ id, page, edition, spec }) => (
          <button
            key={id}
            type="button"
            className="magazine-model-card"
            aria-pressed={model === id}
            aria-label={`Modelo ${spec.label}`}
            onClick={() => onModel(id)}
          >
            <span className="magazine-model-card__sheet" aria-hidden="true">
              <MagazineSheet page={page} edition={edition} total={edition.pages.length} />
            </span>
            <span className="magazine-model-card__label">{spec.label}</span>
          </button>
        ))}
      </div>
      <button type="button" className="button button--dark" onClick={onOpen} disabled={opening}>
        {opening ? 'Abrindo a revista\u2026' : 'Abrir revista'}
      </button>
    </div>
  );
}