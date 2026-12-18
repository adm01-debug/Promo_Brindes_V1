import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { publicPageMeta } from '../../shared/pageMeta';
import { contactEmailHref } from '../lib/contactEmail';
import { replaceBrokenProductImage } from '../lib/images';
import { trackFunnelEvent } from '../lib/analytics';
import { fetchPresentLink, type PresentLink } from '../lib/presentLink';
import { buildWhatsAppHref } from '../lib/whatsappContact';
import './present.css';

type Phase = 'carregando' | 'pronto' | 'indisponivel' | 'erro';

/**
 * Z-290: a pagina que abre pelo QR colado na caixa do kit.
 *
 * Mostra so o que quem mandou escreveu: nome da campanha, uma frase e as pecas
 * da caixa. Nada do recebedor e pedido nem guardado, e o conteudo vem do
 * servidor porque a chave do envelope nao existe no navegador (Z17).
 */
export default function PresentPage() {
  const { token = '' } = useParams<{ token: string }>();
  const [phase, setPhase] = useState<Phase>('carregando');
  const [present, setPresent] = useState<PresentLink | null>(null);

  useEffect(() => {
    if (!token) {
      setPhase('indisponivel');
      return;
    }
    const controller = new AbortController();
    setPhase('carregando');
    void (async () => {
      try {
        const result = await fetchPresentLink(token, controller.signal);
        if (controller.signal.aborted) return;
        if (!result) {
          setPhase('indisponivel');
          return;
        }
        setPresent(result);
        setPhase('pronto');
        // Z-290: a abertura do presente e o unico sinal de que o QR da caixa foi
        // lido. Sem ela nao da para saber se alguem escaneou.
        trackFunnelEvent('present_page_open', { slide_count: result.i.length });
      } catch {
        if (!controller.signal.aborted) setPhase('erro');
      }
    })();
    return () => controller.abort();
  }, [token]);

  const meta = publicPageMeta.presente;
  const title = present?.c ?? meta.title;
  const description = present?.m ?? meta.description;

  return (
    <main className="present-page">
      <Seo title={title} description={description} path={`/presente/${token}`} noIndex />

      {phase === 'carregando' ? (
        <p className="present-status" role="status">Abrindo o presente…</p>
      ) : null}

      {phase === 'indisponivel' ? (
        <section className="present-empty">
          <p className="present-kicker">Presente da Promo Brindes</p>
          <h1>Este QR não abre mais um presente</h1>
          <p>O link vale um ano. Se o QR veio na caixa, peça o link de novo para quem mandou o kit.</p>
          <Link className="present-button" to="/feed">Ver brindes como este</Link>
        </section>
      ) : null}

      {phase === 'erro' ? (
        <section className="present-empty">
          <p className="present-kicker">Presente da Promo Brindes</p>
          <h1>Não conseguimos abrir agora</h1>
          <p>A conexão falhou no meio do caminho. Tente de novo em instantes.</p>
          <button className="present-button" type="button" onClick={() => window.location.reload()}>Tentar de novo</button>
        </section>
      ) : null}

      {phase === 'pronto' && present ? (
        <>
          <header className="present-head">
            <p className="present-kicker">Presente da Promo Brindes</p>
            <h1>{present.c}</h1>
            {present.m ? <blockquote className="present-message">{present.m}</blockquote> : null}
          </header>

          <section className="present-box" aria-labelledby="present-box-title">
            <h2 id="present-box-title">O que tem na caixa</h2>
            <ul className="present-items">
              {present.i.map((item, index) => (
                <li key={`${item.n}-${index}`} className="present-item">
                  {item.i ? (
                    <img src={item.i} alt="" loading="lazy" width={320} height={320} onError={replaceBrokenProductImage} />
                  ) : null}
                  <p className="present-item__name">{item.n}</p>
                  {item.q && item.q > 1 ? <p className="present-item__units">{item.q} por kit</p> : null}
                </li>
              ))}
            </ul>
          </section>

          <section className="present-actions" aria-labelledby="present-actions-title">
            <h2 id="present-actions-title">Gostou? Conte para a gente</h2>
            <a
              className="present-button"
              href={buildWhatsAppHref(`Olá! Recebi um kit da campanha ${present.c} e quero mandar uma foto.`)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackFunnelEvent('contact_whatsapp_prefilled', { origem: 'kit' })}
            >
              Mandar uma foto no WhatsApp
            </a>
            <p className="present-note">Ao enviar a foto você confirma que as pessoas nela autorizam o uso.</p>
            <Link className="present-button present-button--ghost" to="/feed">Quero um para o meu time</Link>
            <p className="present-report"><a href={contactEmailHref()}>Falar com a Promo Brindes</a></p>
          </section>
        </>
      ) : null}
    </main>
  );
}
