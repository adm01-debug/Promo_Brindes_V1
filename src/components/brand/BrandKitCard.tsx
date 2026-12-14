import { ArrowRight, Palette } from 'lucide-react';
import { Link } from 'react-router-dom';
import { readBrandKitDraft } from '../../lib/brandKit';
import './brand-kit-card.css';

/**
 * Z-240: a porta de entrada do estúdio dentro da Área do Cliente.
 * Mostra o que já está guardado neste navegador e leva para a tela do estúdio.
 */
export function BrandKitCard() {
  const draft = readBrandKitDraft();
  const kit = draft?.logoDataUrl ? draft : null;

  return (
    <section className="customer-dashboard section" aria-labelledby="customer-brand-title">
      <div className="container">
        <div className="customer-dashboard__heading">
          <div>
            <span className="section-kicker">Estúdio</span>
            <h2 id="customer-brand-title">Minha marca</h2>
            <p>O logo e as cores que aplicamos nas suas peças.</p>
          </div>
          <Link className="button button--green" to="/estudio">
            {kit ? 'Abrir o estúdio' : 'Enviar meu logo'} <ArrowRight size={17} />
          </Link>
        </div>
        {kit ? (
          <div className="customer-brand-card">
            <img
              src={kit.logoDataUrl}
              alt={kit.name ? `Logo de ${kit.name}` : 'Logo guardado neste navegador'}
              width={kit.logoWidth}
              height={kit.logoHeight}
            />
            <div>
              <strong>{kit.name || 'Marca sem nome'}</strong>
              <span>
                Guardada neste navegador
                {kit.primary ? ` · cor primária ${kit.primary.hex}` : ''}
                {kit.secondary ? ` · cor secundária ${kit.secondary.hex}` : ''}
              </span>
            </div>
          </div>
        ) : (
          <p className="customer-data-note">
            <Palette size={16} /> Nenhum logo guardado neste navegador ainda. O estúdio limpa o fundo branco e tira as
            cores do próprio logo sem enviar o arquivo para servidor nenhum.
          </p>
        )}
      </div>
    </section>
  );
}

export default BrandKitCard;
