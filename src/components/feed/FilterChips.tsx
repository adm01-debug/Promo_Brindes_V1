import { SlidersHorizontal, X } from 'lucide-react';

export interface FilterChip {
  key: string;
  label: string;
  origin?: string;
  remove: () => void;
}

export interface FilterChipsProps {
  filters: FilterChip[];
  count?: number;
  onOpenFilters: () => void;
  onClear?: () => void;
}

/**
 * Z-062: no celular os filtros aplicados ficam no topo do catalogo, em uma
 * faixa que rola na horizontal. Cada chip remove so o que aplicou e o
 * "mais filtros" abre o painel completo, sem tirar a lista da tela.
 *
 * Z-051 (X12): cada texto que muda fica no proprio <span>. A traducao do Chrome
 * troca o no de texto por um <font>; solto ao lado do icone, o React continuaria
 * atualizando o no descartado e a tela mostraria o valor antigo.
 */
export function FilterChips({ filters, count, onOpenFilters, onClear }: FilterChipsProps) {
  const total = count ?? filters.length;
  return (
    <div className="active-filters filter-chips" role="group" aria-label="Filtros aplicados">
      <button type="button" className="button button--outline button--compact" aria-haspopup="dialog" onClick={onOpenFilters}>
        <SlidersHorizontal size={14} aria-hidden="true" />
        <span>{total > 0 ? `Mais filtros (${total})` : 'Mais filtros'}</span>
      </button>
      {filters.map((item, index) => (
        <button
          key={item.key}
          type="button"
          data-chip={index}
          title={item.origin}
          aria-label={`Remover filtro ${item.label}`}
          onClick={item.remove}
        >
          <span>{item.label}</span>
          <X size={14} aria-hidden="true" />
        </button>
      ))}
      {filters.length > 0 && onClear && <button className="active-filters__clear" type="button" onClick={onClear}>Limpar filtros</button>}
    </div>
  );
}
