import { ArrowRight, Paintbrush, Palette, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandKitAccount } from '../components/brand/BrandKitAccount';
import { LogoUpload } from '../components/brand/LogoUpload';
import { Seo } from '../components/Seo';
import { readBrandKitDraft, type BrandKitDraft } from '../lib/brandKit';
import './studio.css';

/**
 * Z-240/Z-241/Z-242: a tela que faltava para o código de imagem sair do limbo.
 * O logo entra com consentimento, o fundo branco sai, as cores saem do próprio
 * logo e o resultado fica guardado no navegador da pessoa.
 */
export function StudioPage() {
  const [draft, setDraft] = useState<BrandKitDraft | null>(() => readBrandKitDraft());
  const primary = draft?.primary ?? null;
  const secondary = draft?.secondary ?? null;

  return (
    <>
      <Seo
        title="Estúdio da marca"
        description="Envie o logo da sua empresa, veja a paleta que sai dele e aplique nas campanhas de brindes."
        path="/estudio"
        noIndex
      />
      <div className="studio-hero" role="group" aria-label="Estúdio da marca">
        <div className="container studio-hero__inner">
          <span className="section-kicker">Estúdio da marca</span>
          <h1>
            Sua marca
            <br />
            <em>dentro do brinde.</em>
          </h1>
          <p>
            Envie o logo uma vez. O estúdio limpa o fundo branco, tira as cores da própria marca e guarda tudo para
            aplicar nas campanhas, na revista e na aprovação.
          </p>
        </div>
      </div>

      <section className="studio-section section" aria-labelledby="studio-logo-title">
        <div className="container">
          <div className="studio-section__heading">
            <span className="section-kicker">Passo 1</span>
            <h2 id="studio-logo-title">Seu logo</h2>
            <p>O arquivo é lido no seu aparelho. Nada é enviado para servidor nenhum.</p>
          </div>
          <LogoUpload initial={draft} onSaved={setDraft} onRemoved={() => setDraft(null)} />
        </div>
      </section>

      <section className="studio-section section" aria-labelledby="studio-kit-title">
        <div className="container">
          <div className="studio-section__heading">
            <span className="section-kicker">Passo 2</span>
            <h2 id="studio-kit-title">Sua marca hoje</h2>
            <p>O que vai aparecer nas campanhas deste navegador.</p>
          </div>
          {draft?.logoDataUrl ? (
            <div className="studio-kit">
              <div className="studio-kit__logo">
                <img src={draft.logoDataUrl} alt={draft.name ? `Logo de ${draft.name}` : 'Logo enviado'} width={draft.logoWidth} height={draft.logoHeight} />
                <strong>{draft.name || 'Marca sem nome'}</strong>
                <span>{draft.backgroundRemoved ? 'Fundo branco removido' : 'Fundo original mantido'}</span>
              </div>
              <ul className="studio-kit__colors">
                {primary && (
                  <li>
                    <span className="studio-kit__chip" style={{ background: primary.hex }} aria-hidden="true" />
                    <div>
                      <span className="section-kicker">Primária</span>
                      <code>{primary.hex}</code>
                    </div>
                  </li>
                )}
                {secondary && (
                  <li>
                    <span className="studio-kit__chip" style={{ background: secondary.hex }} aria-hidden="true" />
                    <div>
                      <span className="section-kicker">Secundária</span>
                      <code>{secondary.hex}</code>
                    </div>
                  </li>
                )}
              </ul>
              <div className="studio-kit__actions">
                <Link className="button button--green" to="/catalogo">
                  Escolher brindes com esta marca <ArrowRight size={17} />
                </Link>
              </div>
            </div>
          ) : (
            <div className="studio-empty">
              <Palette size={42} />
              <span>AINDA SEM LOGO</span>
              <h2>Envie o logo para o estúdio começar.</h2>
              <p>Sem logo, as campanhas seguem com as cores padrão do site.</p>
            </div>
          )}
        </div>
      </section>

      <section className="studio-section section" aria-labelledby="studio-account-title">
        <div className="container">
          <div className="studio-section__heading">
            <span className="section-kicker">Passo 3</span>
            <h2 id="studio-account-title">Na sua conta</h2>
            <p>
              Guarde o logo e as cores na Área do Cliente para usar em qualquer aparelho. A conta aceita até cinco
              marcas.
            </p>
          </div>
          <BrandKitAccount draft={draft} />
        </div>
      </section>

      <section className="studio-section studio-section--note section" aria-labelledby="studio-privacy-title">
        <div className="container">
          <h2 id="studio-privacy-title">
            <ShieldCheck size={20} /> Onde a marca fica
          </h2>
          <ul>
            <li>O logo e as cores ficam só neste navegador, até você apagar.</li>
            <li>"Apagar logo e cores" remove o arquivo e a paleta na hora.</li>
            <li>Guardar na conta é opcional: o rascunho deste navegador continua funcionando sem login.</li>
          </ul>
          <p className="studio-section__hint">
            <Paintbrush size={16} /> Dica: logo com fundo transparente fica melhor nos brindes escuros.
          </p>
        </div>
      </section>
    </>
  );
}

export default StudioPage;
