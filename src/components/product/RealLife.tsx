// Z-161/D15: fotos de quem ja usa o brinde. ZD-11 (02/12) vale aqui: nenhum
// cliente nomeado enquanto a autorizacao nao chegar, entao a legenda e a
// descricao anonima da ficha. Sem foto autorizada, a secao nao aparece.
import { Camera } from 'lucide-react';
import { realLifePhotos, type RealLifePhoto } from '../../lib/realLife';

interface RealLifeProps {
  fotos: RealLifePhoto[] | undefined;
}

export function RealLife({ fotos }: RealLifeProps) {
  const lista = realLifePhotos(fotos);
  if (!lista.length) return null;
  return (
    <section className="real-life section" aria-labelledby="real-life-title">
      <div className="container">
        <div className="section-heading">
          <span className="section-kicker">Na vida real</span>
          <h2 id="real-life-title">Onde ele fica depois da entrega.</h2>
          <p>Fotos de quem ja recebeu o brinde, publicadas com autorizacao escrita.</p>
        </div>
        <ul className="real-life__grid">
          {lista.map((item) => (
            <li className="real-life__item" key={item.foto}>
              <img src={item.foto} alt={item.legenda} loading="lazy" decoding="async" />
              <p className="real-life__caption">
                <Camera size={16} aria-hidden="true" />
                {item.legenda}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
