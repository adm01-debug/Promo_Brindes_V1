import { useEffect, useState } from 'react';
import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCustomerAuth } from '../../../context/customerAuth';
import { loadJourneyIdentity, saveJourneyIdentity, type JourneyIdentity } from '../../../lib/feedJourneyIdentity';
import { loadKnownIdentity } from '../../../lib/journeyIdentityStore';
import type { FeedItem, FeedRenderContext } from '../feedItems';

/**
 * Z-052/Z-058: pergunta de campanha. Cada resposta é um toque só e já grava o
 * público; "pular" fica visível e não bloqueia o feed. "Ainda não sei" segue sem
 * gravar nada, para o feed continuar com ideia e tendência.
 */
export function QuestionFeedItem({ item, context }: { item: FeedItem; context: FeedRenderContext }) {
  const { user } = useCustomerAuth();
  const [identity, setIdentity] = useState<JourneyIdentity>(() => loadJourneyIdentity());
  const [rascunho, setRascunho] = useState<JourneyIdentity>({});
  // Z-250: quem já tem conta não digita de novo — nome e empresa vêm do perfil.
  useEffect(() => {
    if (!user) return;
    let vivo = true;
    void loadKnownIdentity({ signedIn: true }).then((conhecida) => { if (vivo) setIdentity(conhecida); });
    return () => { vivo = false; };
  }, [user]);
  // Com nome e empresa já conhecidos, o pedido some: nada de formulário vazio.
  const [jaGuardou, setJaGuardou] = useState(false);
  if (item.kind !== 'pergunta') return null;
  const pedeIdentidade = !jaGuardou && (!identity.name || !identity.company);
  // O rascunho sobrevive à identidade da conta chegar em cima do que foi digitado.
  const nome = rascunho.name ?? identity.name ?? '';
  const empresa = rascunho.company ?? identity.company ?? '';
  return (
    <section className="feed-card" aria-label={item.question}>
      <div className="feed-card__body">
        <p className="feed-card__eyebrow"><Compass size={15} aria-hidden="true" /><span>Sua campanha</span></p>
        <h2 className="feed-card__title"><span>{item.question}</span></h2>
        <ul className="feed-card__options">
          {item.options.map((option) => (
            <li key={option.id}>
              {option.audience && context.onAnswer ? (
                <button
                  type="button"
                  className="button button--outline button--compact"
                  onClick={() => context.onAnswer?.(option.audience!)}
                >
                  {option.label}
                </button>
              ) : (
                <Link className="button button--outline button--compact" to={option.href ?? '/catalogo'}>
                  {option.label}
                </Link>
              )}
            </li>
          ))}
        </ul>
        <Link className="feed-card__skip" to={item.skipHref}>Pular esta pergunta</Link>
        {item.quizHref && <Link className="feed-card__skip" to={item.quizHref}>Continuar o quiz</Link>}
        {pedeIdentidade && <details className="feed-card__identity" open>
          <summary>Chamar a jornada pelo seu nome (opcional)</summary>
          <form
            data-feed-identity=""
            onSubmit={(event) => {
              event.preventDefault();
              const guardada = saveJourneyIdentity({ name: nome, company: empresa });
              setIdentity(guardada);
              // Z-250: guardado no aparelho, o formulário sai de cena.
              setJaGuardou(Boolean(guardada.name && guardada.company));
            }}
          >
            <label>
              <span>Seu nome</span>
              <input
                value={nome}
                maxLength={80}
                autoComplete="name"
                onChange={(event) => setRascunho((current) => ({ ...current, name: event.target.value }))}
              />
            </label>
            <label>
              <span>Empresa</span>
              <input
                value={empresa}
                maxLength={80}
                autoComplete="organization"
                onChange={(event) => setRascunho((current) => ({ ...current, company: event.target.value }))}
              />
            </label>
            <button type="submit" className="button button--outline button--compact">Guardar neste aparelho</button>
          </form>
        </details>}
        <Link className="feed-card__skip" to="/catalogo">Ver o catálogo inteiro</Link>
      </div>
    </section>
  );
}
