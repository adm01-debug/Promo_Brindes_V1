import { Star } from 'lucide-react';
import { businessHoursLabel, firstName, firstReplyLabel, googleRating, whoAnswersPerson } from '../../lib/atendimento';

/**
 * Z-220: bloco "quem atende você" da página de contato. Sem foto e nome com
 * autorização no `content`, mostra só o horário oficial e o prazo de resposta.
 * A nota do Google só aparece quando lida pelo script semanal e com menos de
 * 30 dias (G19); caso contrário o bloco some.
 */
export function WhoAnswers() {
  const pessoa = whoAnswersPerson();
  const nota = googleRating();
  const horario = businessHoursLabel();
  const prazo = firstReplyLabel();

  return (
    <section className="who-answers" aria-labelledby="quem-atende-titulo">
      <div className="container who-answers__inner">
        <div className="who-answers__pessoa">
          {pessoa ? (
            <>
              {pessoa.photo ? <img src={pessoa.photo} alt={`Foto de ${firstName(pessoa.name)}`} width={72} height={72} loading="lazy" /> : null}
              <div>
                <h2 id="quem-atende-titulo">Quem atende você: {firstName(pessoa.name)}</h2>
                {pessoa.role ? <p className="who-answers__role">{pessoa.role}</p> : <p className="who-answers__role">seu ponto de contato na Promo Brindes</p>}
              </div>
            </>
          ) : (
            <h2 id="quem-atende-titulo">Quem atende você</h2>
          )}
        </div>
        <ul className="who-answers__fatos">
          <li>{horario.charAt(0).toUpperCase() + horario.slice(1)}</li>
          <li>{prazo.charAt(0).toUpperCase() + prazo.slice(1)}</li>
          {nota ? (
            <li className="who-answers__nota">
              <a href={nota.profileUrl} target="_blank" rel="noopener noreferrer">
                <Star size={16} aria-hidden="true" />
                {nota.rating.toFixed(1)} de 5 · {nota.count} {nota.count === 1 ? 'avaliação' : 'avaliações'} no Google
              </a>
            </li>
          ) : null}
        </ul>
      </div>
    </section>
  );
}
