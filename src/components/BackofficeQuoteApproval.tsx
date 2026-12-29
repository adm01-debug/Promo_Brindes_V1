/**
 * Z-218: quem atende vê, no próprio pedido, se o link de aprovação já foi respondido -- e por quem.
 *
 * Até aqui o comercial só descobria isso colando o token à mão em outra tela
 * (`BackofficeApprovalActivity`). O vínculo pedido ↔ link já existe no banco desde
 * 20261227020000 (`shared_selections.person_email_sha256`), então a leitura usa o e-mail do
 * pedido que a tela já tem: só o sha256 sai do navegador, o endereço não.
 */
import { useEffect, useState } from 'react';
import { fetchApprovalActivityByEmail } from '../lib/commercialBackoffice';
import {
  isSiteOperatorError,
  siteOperatorErrorMessage,
  type SiteApprovalActivity,
} from '../lib/commercialBackofficeContract';
import { approvalResponseLabel } from '../lib/approvalResponses';

type Phase = 'loading' | 'ok' | 'unreadable' | 'denied';

function whenLabel(value: string): string {
  const when = new Date(value);
  if (Number.isNaN(when.getTime())) return '';
  try {
    return when.toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
  } catch {
    return '';
  }
}

/** A mesma frase da tela do link: ação, nome opcional e data. */
export function approvalEntryLine(entry: SiteApprovalActivity['eventos'][number]): string {
  const action = approvalResponseLabel(entry.acao) ?? 'Respondeu';
  const who = entry.nome ? ` por ${entry.nome}` : '';
  const when = whenLabel(entry.em);
  return when ? `${action}${who} em ${when}` : `${action}${who}`;
}

/**
 * O que o comercial precisa saber em uma linha: se já tem resposta, se o link foi enviado e nada
 * voltou, ou se não há link ligado a este e-mail. `links` conta os links com ou sem resposta.
 */
export function approvalActivitySummary(activity: SiteApprovalActivity): string {
  if (activity.eventos.length > 0) {
    const total = activity.eventos.length;
    return total === 1 ? 'O link já recebeu 1 resposta:' : `O link já recebeu ${total} respostas:`;
  }
  if (activity.links > 0) {
    return 'O link de aprovação foi enviado a este e-mail e ainda não teve resposta.';
  }
  return 'Nenhum link de aprovação foi ligado a este e-mail. Se você mandou o link, ele foi aberto por outra pessoa.';
}

export function BackofficeQuoteApproval({ email }: { email: string }) {
  const [phase, setPhase] = useState<Phase>('loading');
  const [activity, setActivity] = useState<SiteApprovalActivity | null>(null);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (!email.trim()) { setPhase('unreadable'); return; }
    let active = true;
    setPhase('loading');
    fetchApprovalActivityByEmail(email)
      .then((result) => { if (active) { setActivity(result); setPhase('ok'); } })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause);
        setPhase(isSiteOperatorError(cause) ? 'denied' : 'unreadable');
      });
    return () => { active = false; };
  }, [email]);

  return (
    <section className="customer-detail-section" aria-labelledby="backoffice-approval-of-quote">
      <h2 id="backoffice-approval-of-quote">Resposta da aprovação</h2>
      {phase === 'loading' ? <p className="customer-data-note" role="status">Buscando respostas do link?</p> : null}
      {phase === 'denied' ? <p className="customer-data-note" role="alert">{siteOperatorErrorMessage(error)}</p> : null}
      {phase === 'unreadable' ? (
        <p className="customer-data-note" role="alert">
          Não foi possível ler as respostas do link agora{error === 'commercial_backoffice_invalid_approval_activity' ? ' (a resposta veio fora do formato esperado)' : ''}. Recarregue a página.
        </p>
      ) : null}
      {phase === 'ok' && activity ? (
        activity.eventos.length > 0 ? (
          <>
            <p className="customer-data-note">{approvalActivitySummary(activity)}</p>
            <ul className="customer-proposals">
              {activity.eventos.map((entry) => (
                <li key={`${entry.selecao}-${entry.em}`}>
                  {approvalEntryLine(entry)}
                  {entry.item ? ` — item ${entry.item}` : ''}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="customer-data-note">{approvalActivitySummary(activity)}</p>
        )
      ) : null}
    </section>
  );
}