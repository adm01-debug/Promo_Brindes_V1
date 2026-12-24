// Z-146: a foto de escala responde a pergunta que o catalogo deixa no ar
// ("cabe na mao?"). Ao lado dela vao as medidas da ficha tecnica — numero
// declarado pelo fornecedor, nunca estimado a partir da foto.
import { Ruler } from 'lucide-react';
import { BlurImage } from '../media/BlurImage';
import { tamanhoNaMao } from '../../lib/productLayers';
import type { ProductContent } from '../../lib/productContent';

export interface SizeInHandProps {
  content: ProductContent | null | undefined;
  medidas?: { widthCm?: number | null; heightCm?: number | null; lengthCm?: number | null };
}

export function SizeInHand({ content, medidas }: SizeInHandProps) {
  const foto = tamanhoNaMao(content);
  if (!foto) return null;
  const cm = (valor: number | null | undefined) =>
    typeof valor === 'number' && Number.isFinite(valor) && valor > 0 ? valor.toLocaleString('pt-BR') + ' cm' : null;
  const lista = [cm(medidas?.heightCm), cm(medidas?.widthCm), cm(medidas?.lengthCm)].filter(
    (item): item is string => item !== null,
  );
  return (
    <section className="size-in-hand section" aria-labelledby="size-in-hand-title">
      <div className="container">
        <div className="section-heading">
          <span className="section-kicker">Escala</span>
          <h2 id="size-in-hand-title">Tamanho na mao.</h2>
          <p>Foto ao lado de um celular e de uma folha A4, para comparar de relance.</p>
        </div>
        <div className="size-in-hand__grid">
          <BlurImage
            src={foto.foto}
            alt="O brinde ao lado de um celular e de uma folha A4, para mostrar o tamanho real"
            blurhash={foto.blurhash}
            width={800}
            height={600}
            className="size-in-hand__frame"
          />
          {lista.length > 0 && (
            <ul className="size-in-hand__medidas">
              {cm(medidas?.heightCm) && <li><Ruler size={16} aria-hidden="true" /> Altura: {cm(medidas?.heightCm)}</li>}
              {cm(medidas?.widthCm) && <li><Ruler size={16} aria-hidden="true" /> Largura: {cm(medidas?.widthCm)}</li>}
              {cm(medidas?.lengthCm) && <li><Ruler size={16} aria-hidden="true" /> Comprimento: {cm(medidas?.lengthCm)}</li>}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
