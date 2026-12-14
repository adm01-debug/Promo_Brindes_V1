import { ArrowRight, Palette } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCustomerAuth } from '../../context/customerAuth';
import { readBrandKitDraft } from '../../lib/brandKit';
import { listMyBrandKits, type SavedBrandKit } from '../../lib/brandKits';
import './brand-kit-card.css';

/**
 * Z-240: a porta de entrada do estúdio dentro da Área do Cliente.
 * Z-243: quando a conta já tem marcas guardadas, mostra o que está na conta
 * (não apenas o rascunho deste navegador) e leva para a tela do estúdio.
 */
export function BrandKitCard() {
  const auth = useCustomerAuth();
  const [conta, setConta] = useState<SavedBrandKit[] | null>(null);

  useEffect(() => {
    if (!auth.user) {
      setConta(null);
      return;
    }
    let vivo = true;
    void listMyBrandKits()
      .then((lista) => {
        if (vivo) setConta(lista);
      })
      .catch(() => {
        if (vivo) setConta([]);
      });
    return () => {
      vivo = false;
    };
  }, [auth.user, auth.identityEpoch]);

  const draft = readBrandKitDraft();
  const kit = draft?.logoDataUrl ? draft : null;
  const guardada = conta?.[0] ?? null;
  const outras = conta ? conta.length - 1 : 0;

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
            {guardada || kit ? 'Abrir o estúdio' : 'Enviar meu logo'} <ArrowRight size={17} />
          </Link>
        </div>
        {guardada ? (
          <div className="customer-brand-card">
            <Palette size={28} aria-hidden="true" />
            <div>
              <strong>{guardada.nome}</strong>
              <span>
                Guardada na sua conta
                {guardada.consentAt ? ' · consentimento registrado' : ''}
                {outras > 0 ? ` · mais ${outras} marca${outras > 1 ? 's' : ''} guardada${outras > 1 ? 's' : ''}` : ''}
              </span>
            </div>
          </div>
        ) : kit ? (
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
            <Palette size={16} /> Nenhum logo guardado ainda. O estúdio limpa o fundo branco e tira as cores do
            próprio logo sem enviar o arquivo para servidor nenhum — salvar na conta é opcional.
          </p>
        )}
      </div>
    </section>
  );
}

export default BrandKitCard;
