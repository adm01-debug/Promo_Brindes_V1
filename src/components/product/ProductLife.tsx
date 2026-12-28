// Z-152: a camada "vida do brinde" da ficha — texto curto, indice de uso com a
// fonte e a pergunta rapida (Z-125). Sem conteudo declarado pelo SKU, a secao
// nao aparece (Z-140): a pagina de um produto sem camadas fica igual a atual.
import { useMemo } from 'react';
import type { ProductContent } from '../../../shared/productContentTypes';
import { usageIndex, usageIndexLinha } from '../../lib/usageIndex';
import { UsageQuickCheck } from './UsageQuickCheck';

const DEGRAUS = [
  ['umDia', 'No primeiro dia'],
  ['umaSemana', 'Na primeira semana'],
  ['umMes', 'Depois de um mês'],
] as const;

interface ProductLifeProps {
  content: ProductContent | null;
}

export function ProductLife({ content }: ProductLifeProps) {
  const vidaBrinde = content?.vidaDoBrinde;
  // Z-121/Z-123: indice 1-5 com a fonte que o sustenta, so quando o SKU declara algo.
  const uso = useMemo(() => usageIndex(content), [content]);
  const degrausVida = useMemo(
    () => DEGRAUS.filter(([chave]) => Boolean(vidaBrinde?.[chave])),
    [vidaBrinde],
  );
  if (!uso && !vidaBrinde) return null;
  return (
    <div className="product-life">
      <h3>Vida do brinde</h3>
      {uso && (
        <p className="product-life__index">
          <span className="product-life__dots" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((degrau) => <span key={degrau} className={degrau <= uso.valor ? 'is-on' : undefined} />)}
          </span>
          <span>{usageIndexLinha(uso)}</span>
        </p>
      )}
      {vidaBrinde?.resumo && <p className="product-life__resumo">{vidaBrinde.resumo}</p>}
      {uso && <UsageQuickCheck />}
      {degrausVida.length > 0 && (
        <dl className="product-life__steps">
          {degrausVida.map(([chave, rotulo]) => (
            <div key={chave}><dt>{rotulo}</dt><dd>{vidaBrinde?.[chave]}</dd></div>
          ))}
        </dl>
      )}
    </div>
  );
}
