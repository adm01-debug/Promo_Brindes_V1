// Z-149: técnicas lado a lado para o cliente comparar o que cabe no orçamento e
// no prazo antes de mandar a arte. Sem técnica no conteúdo, a seção não aparece.
import { Clock, HelpCircle, ImageOff } from 'lucide-react';
import type { TechniqueCard } from '../../lib/techniques';

interface TechniquesProps {
  cards: TechniqueCard[];
}

export function Techniques({ cards }: TechniquesProps) {
  if (!cards.length) return null;
  return (
    <section className="techniques section" aria-labelledby="techniques-title">
      <div className="container">
        <div className="section-heading">
          <span className="section-kicker">Como a sua marca aparece</span>
          <h2 id="techniques-title">As técnicas lado a lado.</h2>
          <p>Mesmo produto, acabamentos diferentes. Compare o efeito, para que serve e o tempo de cada um.</p>
        </div>
        <ul className="techniques__grid">
          {cards.map((card) => (
            <li className="techniques__card" key={card.id}>
              <div className="techniques__sample">
                {card.amostra ? (
                  <img src={card.amostra} alt={`Amostra de ${card.nome} aplicado neste produto`} loading="lazy" decoding="async" />
                ) : (
                  <span className="techniques__no-sample">
                    <ImageOff size={18} aria-hidden="true" />
                    Amostra a caminho
                  </span>
                )}
              </div>
              <h3>{card.nome}</h3>
              {card.servePara ? <p className="techniques__serve">{card.servePara}</p> : null}
              <ul className="techniques__facts">
                {card.prazo ? (
                  <li>
                    <Clock size={15} aria-hidden="true" />
                    <span>Prazo da técnica: {card.prazo}</span>
                  </li>
                ) : null}
                {card.logoPequeno ? <li>Funciona com logo pequeno</li> : null}
              </ul>
              {card.jargao ? (
                <p className="techniques__jargon">
                  <HelpCircle size={15} aria-hidden="true" />
                  <span>{card.jargao}</span>
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}