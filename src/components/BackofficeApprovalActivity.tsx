/**
 * Z-218: quem atende consulta, no back-office, o que a pessoa do link respondeu.
 *
 * O link de aprovacao e publico e nao pede conta: a leitura usa o proprio
 * token, pela mesma RPC que a tela do link usa (Z-216/Z-217). Nada de Bitrix24
 * e nada digitado a mao — so o link que a pessoa ja recebeu.
 */
import { useId, useState } from 'react';
import {
  approvalResponseLabel,
  fetchApprovalResponses,
  type ApprovalResponseEntry,
} from '../lib/approvalResponses';

type Phase = 'idle' | 'loading' | 'ok' | 'unavailable' | 'invalid';

const UUID_SOURCE = '[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const UUID = new RegExp(`^${UUID_SOURCE}$`, 'i');
const ANY_UUID = new RegExp(UUID_SOURCE, 'i');

/** Aceita o link inteiro (`/aprovar/<token>?c=...`) ou so o codigo colado. */
export function approvalTokenFromInput(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  const found = trimmed.match(ANY_UUID);
  if (found) return found[0].toLowerCase();
  const segment = trimmed.replace(/[?#].*$/, '').split('/').filter(Boolean).pop() ?? '';
  return UUID.test(segment) ? segment.toLowerCase() : '';
}

function whenLabel(value: string): string {
  const when = new Date(value);
  if (Number.isNaN(when.getTime())) return '';
  try {
    return when.toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
  } catch {
    return '';
  }
}

/** Uma linha por resposta, igual a da tela do link: acao, nome opcional e data. */
export function approvalActivityLine(entry: ApprovalResponseEntry): string {
  const action = approvalResponseLabel(entry.acao) ?? 'Respondeu';
  const who = entry.nome ? ` por ${entry.nome}` : '';
  const when = whenLabel(entry.em);
  // Z-210: o recado do ajuste aparece na mesma linha, para o vendedor nao
  // precisar abrir a conversa do WhatsApp.
  const note = entry.recado ? `: ${entry.recado}` : '';
  return when ? `${action}${who}${note} em ${when}` : `${action}${who}${note}`;
}

export function BackofficeApprovalActivity({ initialToken = '' }: { initialToken?: string }) {
  const inputId = useId();
  const [input, setInput] = useState(initialToken);
  const [phase, setPhase] = useState<Phase>('idle');
  const [entries, setEntries] = useState<ApprovalResponseEntry[]>([]);

  async function read(raw: string) {
    const token = approvalTokenFromInput(raw);
    if (!token) { setPhase('invalid'); return; }
    setPhase('loading');
    const result = await fetchApprovalResponses(token);
    if (result.status !== 'ok') { setEntries([]); setPhase('unavailable'); return; }
    setEntries(result.entries);
    setPhase('ok');
  }

  return (
    <section className="customer-detail-section" aria-labelledby="backoffice-approval-title">
      <h2 id="backoffice-approval-title">
        Respostas do link de aprovação
      </h2>
      <p className="customer-data-note">
        Cole o link que você enviou (ou só o código dele) para ver quem já respondeu, quando, e se pediu ajuste.
      </p>
      <form
        className="suppression-card suppression-form"
        onSubmit={(event) => { event.preventDefault(); void read(input); }}
        noValidate
      >
        <div className="suppression-form__field">
          <label htmlFor={inputId}>Link ou código da seleção</label>
          <input
            id={inputId}
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="/aprovar/00000000-0000-0000-0000-000000000000"
          />
        </div>
        <button type="submit" className="button button--dark" disabled={phase === 'loading' || !input.trim()}>
          {phase === 'loading' ? 'Lendo…' : 'Ver respostas'}
        </button>
      </form>
      <div aria-live="polite">
        {phase === 'invalid' ? (
          <p className="customer-data-error" role="alert">Não encontrei um código válido nesse link. Copie o link inteiro que você enviou.</p>
        ) : null}
        {phase === 'unavailable' ? (
          <p className="customer-data-error" role="alert">Não conseguimos ler as respostas agora. Tente de novo em instantes.</p>
        ) : null}
        {phase === 'ok' && !entries.length ? (
          <p className="suppression-note">Ninguém respondeu este link ainda.</p>
        ) : null}
        {phase === 'ok' && entries.length ? (
          <ul className="suppression-results">
            {entries.map((entry, index) => (
              <li key={`${entry.em}-${index}`}>{approvalActivityLine(entry)}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
