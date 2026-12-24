// Z-147: dois (ou mais) closes que mostram o material de perto. O zoom é o
// nativo do navegador via `touch-action: pinch-zoom` — sem biblioteca, sem
// gesto inventado, e funcionando também com teclado e leitor de tela porque
// cada close tem `alt` descritivo exigido pelo schema.
import { BlurImage } from '../media/BlurImage';
import { texturas } from '../../lib/productLayers';
import type { ProductContent } from '../../lib/productContent';

export interface TextureCloseupsProps {
  content: ProductContent | null | undefined;
}

export function TextureCloseups({ content }: TextureCloseupsProps) {
  const lista = texturas(content);
  if (!lista.length) return null;
  return (
    <section className="texture-closeups section" aria-labelledby="texture-closeups-title">
      <div className="container">
        <div className="section-heading">
          <span className="section-kicker">De perto</span>
          <h2 id="texture-closeups-title">Textura e acabamento.</h2>
          <p>Dois toques com os dedos para aproximar, como na galeria do celular.</p>
        </div>
        <ul className="texture-closeups__grid">
          {lista.map((item) => (
            <li className="texture-closeups__item" key={item.foto}>
              <BlurImage
                src={item.foto}
                alt={item.alt}
                blurhash={item.blurhash}
                width={600}
                height={600}
                className="texture-closeups__frame"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
