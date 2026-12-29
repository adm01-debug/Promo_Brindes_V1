import { ArrowRight, Palette } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCustomerAuth } from '../../context/customerAuth';
import { readBrandKitDraft, writeBrandKitDraft } from '../../lib/brandKit';
import {
  listMyBrandKits,
  revokeMyBrandKitConsent,
  type BrandKitConsentRevoke,
  type SavedBrandKit,
} from '../../lib/brandKits';
import './brand-kit-card.css';

/**
 * Z-240: a porta de entrada do estúdio dentro da área do Cliente.
 * Z-243: quando a conta já tem marcas guardadas, mostra o que está na conta
 * (nãao apenas o rascunho deste navegador) e leva para a tela do estúdio.
 * Z-253 (MG6/I21): o consentimento que autoriza guardar a marca pode ser
 * retirado aqui; a retirada tira de uso as marcas, os mockups e os arquivos
 * enviados, que ficam guardados com acesso restrito (20261227060000).
 */

function plural(quantidade: number, singular: string, muitos: string): string {
  return `${quantidade} ${quantidade === 1 ? singular : muitos}`;
}

function recadoDaRetirada({ brandKitsDeleted, mockupsDeleted }: BrandKitConsentRevoke): string {
  if (brandKitsDeleted === 0 && mockupsDeleted === 0) {
    return 'Consentimento retirado. Não havia marca guardada nesta conta; nada mais é usado pelo estúdio.';
  }
  return `Consentimento retirado: ${plural(brandKitsDeleted, 'marca', 'marcas')} e ${plural(mockupsDeleted, 'mockup', 'mockups')} saíram da sua conta e não são mais usados. Ficam guardados, com acesso restrito, como explica o aviso de privacidade.`;
}

export function BrandKitCard() {
  const auth = useCustomerAuth();
  const [conta, setConta] = useState<SavedBrandKit[] | null>(null);
  const [retirada, setRetirada] = useState<'parada' | 'confirmar' | 'enviando'>('parada');
  const [recado, setRecado] = useState<string | null>(null);
  const [falha, setFalha] = useState<string | null>(null);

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
  const marcasNaConta = conta?.length ?? 0;

  async function retirarConsentimento() {
    setRetirada('enviando');
    setFalha(null);
    setRecado(null);
    try {
      const resultado = await revokeMyBrandKitConsent();
      writeBrandKitDraft(null);
      setConta([]);
      setRetirada('parada');
      setRecado(recadoDaRetirada(resultado));
    } catch (erro) {
      setRetirada('confirmar');
      setFalha(erro instanceof Error ? erro.message : 'Não foi possível retirar o consentimento agora. Tente de novo.');
    }
  }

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
                {guardada.consentAt ? ' — consentimento registrado' : ''}
                {outras > 0 ? ` — mais ${outras} marca${outras > 1 ? 's' : ''} guardada${outras > 1 ? 's' : ''}` : ''}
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
                {kit.primary ? ` — cor primária ${kit.primary.hex}` : ''}
                {kit.secondary ? ` — cor secundária ${kit.secondary.hex}` : ''}
              </span>
            </div>
          </div>
        ) : (
          <p className="customer-data-note">
            <Palette size={16} /> Nenhum logo guardado ainda. O estúdio limpa o fundo branco e tira as cores do
            próprio logo sem enviar o arquivo para servidor nenhum — salvar na conta é opcional.
          </p>
        )}
        {guardada?.consentAt ? (
          <div className="customer-brand-consent">
            {retirada === 'parada' ? (
              <button
                type="button"
                className="text-button text-button--danger"
                onClick={() => {
                  setRecado(null);
                  setFalha(null);
                  setRetirada('confirmar');
                }}
              >
                Retirar consentimento do estúdio
              </button>
            ) : (
              <div className="customer-brand-consent__confirm">
                <p>
                  Retirar o consentimento tira de uso {plural(marcasNaConta, 'marca guardada', 'marcas guardadas')} e os
                  mockups feitos com elas, junto com os arquivos enviados. Tudo sai da sua conta e fica guardado,
                  com acesso restrito. Por aqui não dá para desfazer.
                </p>
                <div className="customer-brand-consent__actions">
                  <button
                    type="button"
                    className="button button--ghost"
                    onClick={() => void retirarConsentimento()}
                    disabled={retirada === 'enviando'}
                  >
                    {retirada === 'enviando' ? 'Retirando…' : 'Confirmar retirada'}
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setRetirada('parada')}
                    disabled={retirada === 'enviando'}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}
        {recado ? (
          <p className="customer-brand-consent__notice" role="status">
            {recado}
          </p>
        ) : null}
        {falha ? (
          <p className="customer-brand-consent__error" role="alert">
            {falha}
          </p>
        ) : null}
      </div>
    </section>
  );
}

export default BrandKitCard;
