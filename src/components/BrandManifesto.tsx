import { ArrowDown } from 'lucide-react';
import { GiftLoversSignature } from './GiftLoversSignature';

/**
 * Z-055: o manifesto é institucional e precisa continuar alcançável por quem
 * entra pelo feed no celular, onde a home deixa de ser a primeira tela. Um
 * componente, dois lugares: home e /sobre — sem texto duplicado que envelhece
 * em uma cópia só.
 */
export function BrandManifesto({ showConversationCta = false }: { showConversationCta?: boolean }) {
  return (
    <section className="brand-manifesto section" aria-labelledby="brand-manifesto-title">
      <div className="container brand-manifesto__frame">
        <div className="brand-manifesto__intro">
          <div className="brand-manifesto__meta">
            <span className="section-kicker">O jeito Promo</span>
            <span aria-hidden="true">Manifesto 01—04</span>
          </div>
          <h2 id="brand-manifesto-title">Entender <span>para atender</span></h2>
          <p>Antes de falar em produto, a gente escuta a ideia, lê o contexto e entende quem precisa ser conquistado.</p>
        </div>

        <div className="brand-manifesto__grid">
          <article className="brand-statement brand-statement--connection">
            <span className="brand-statement__number" aria-hidden="true">02</span>
            <p>Nosso propósito</p>
            <h3>Conectando <em>Marcas</em> e <em>Pessoas</em></h3>
            <small>Brindes são pontos de contato: precisam carregar significado, não apenas um logo.</small>
          </article>
          <article className="brand-statement brand-statement--detail">
            <span className="brand-statement__number" aria-hidden="true">03</span>
            <p>Nosso padrão</p>
            <h3>Excelência em cada detalhe</h3>
            <small>Da curadoria ao acabamento, cada escolha trabalha para valorizar a experiência inteira.</small>
          </article>
          <article className="brand-statement brand-statement--delight">
            <span className="brand-statement__number" aria-hidden="true">04</span>
            <div>
              <p>É isso que nos move</p>
              <h3>Encantar pessoas, <em>somos bons nisso!</em></h3>
            </div>
            {showConversationCta && (
              <a className="button button--light button--large button--scroll" href="#conversa">Criar algo memorável <ArrowDown size={18} aria-hidden="true" /></a>
            )}
          </article>
        </div>
      </div>
      <div className="container brand-manifesto__signature">
        <GiftLoversSignature />
      </div>
    </section>
  );
}
