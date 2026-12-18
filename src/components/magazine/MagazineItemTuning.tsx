import './magazine.css';

interface MagazineItemTuningProps<T> {
  /** Itens na ordem escolhida, incluindo os ocultos. */
  items: T[];
  hiddenKeys: readonly string[];
  /** Nome mostrado na lista; a selecao salva pode nao guardar o nome do produto. */
  labelOf: (item: T) => string;
  keyOf: (item: T) => string;
  onMove: (key: string, delta: -1 | 1) => void;
  onToggle: (key: string) => void;
}

/**
 * Z-193 (G14, G24): reordenar e ocultar acontecem so na revista. O produto
 * oculto continua na selecao e no orcamento, por isso o texto fala em "revista".
 */
export default function MagazineItemTuning<T>({ items, hiddenKeys, labelOf, keyOf, onMove, onToggle }: MagazineItemTuningProps<T>) {
  if (items.length < 2) return null;
  const hidden = new Set(hiddenKeys);

  return (
    <div className="magazine-tuning">
      <p className="magazine-tuning__hint">
        A ordem e o que entra na revista. Ocultar um produto tira ele s&oacute; da revista &mdash; a sele&ccedil;&atilde;o
        continue com ele.
      </p>
      <ol className="magazine-tuning__list">
        {items.map((item, index) => {
          const key = keyOf(item);
          const isHidden = hidden.has(key);
          return (
            <li key={key} className={`magazine-tuning__row${isHidden ? ' magazine-tuning__row--hidden' : ''}`}>
              <span className="magazine-tuning__name">{labelOf(item)}</span>
              <span className="magazine-tuning__actions">
                <button
                  type="button"
                  className="text-button"
                  disabled={index === 0}
                  onClick={() => onMove(key, -1)}
                  aria-label={`Mover ${labelOf(item)} para cima na revista`}
                >
                  <span aria-hidden="true">&uarr;</span>
                </button>
                <button
                  type="button"
                  className="text-button"
                  disabled={index === items.length - 1}
                  onClick={() => onMove(key, 1)}
                  aria-label={`Mover ${labelOf(item)} para baixo na revista`}
                >
                  <span aria-hidden="true">&darr;</span>
                </button>
                <button
                  type="button"
                  className="text-button"
                  aria-pressed={isHidden}
                  onClick={() => onToggle(key)}
                  aria-label={`${isHidden ? 'Mostrar' : 'Ocultar'} ${labelOf(item)} na revista`}
                >
                  {isHidden ? 'Mostrar na revista' : 'Ocultar na revista'}
                </button>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
