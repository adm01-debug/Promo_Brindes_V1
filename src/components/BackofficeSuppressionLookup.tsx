import { ShieldAlert } from 'lucide-react';
import { type FormEvent, useId, useRef, useState } from 'react';
import { lookupSiteNotificationSuppression } from '../lib/commercialBackoffice';
import {
  isSiteOperatorError,
  siteOperatorErrorMessage,
  type SiteNotificationSuppression,
} from '../lib/commercialBackofficeContract';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 254;
const MAX_RESULTS = 5;

const CHANNEL_LABELS: Record<string, string> = { email: 'E-mail', whatsapp: 'WhatsApp' };

// `site_private.normalize_email` é lower(btrim()) do Postgres; o hash só casa com o do navegador em ASCII.
const NON_ASCII_PATTERN = /[^\p{ASCII}]/u;
const NON_ASCII_WARNING =
  'Consulta exata só para endereços ASCII; o resultado pode não refletir endereços com acentos.';

/**
 * Motivos que chegam em `bounce_reason`: o webhook do Resend grava só `bounce.type`
 * (Permanent, Transient, Undetermined; api/notification-events-resend.ts) e o do WhatsApp grava
 * o `errors[0].title` da Meta em texto livre (api/notification-events-whatsapp.ts). Valor fora do
 * mapa aparece cru, sem tradução inventada.
 */
const BOUNCE_REASON_LABELS: Record<string, string> = {
  permanent: 'devolução permanente (endereço inexistente ou inválido)',
  transient: 'devolução temporária (caixa cheia ou servidor indisponível)',
  undetermined: 'devolução sem causa identificada',
};

function bounceReasonLabel(reason: string): string {
  return BOUNCE_REASON_LABELS[reason.trim().toLowerCase()] ?? reason;
}

interface LookupResult {
  key: number;
  email: string;
  suppression: SiteNotificationSuppression;
  nonAscii: boolean;
}

function dateLabel(value: string | null): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(parsed);
}

interface SuppressionRow {
  key: string;
  reason: string;
  at: string | null;
}

function suppressionRows(suppression: SiteNotificationSuppression): SuppressionRow[] {
  const rows: SuppressionRow[] = [];
  if (suppression.bouncedAt) rows.push({ key: 'bounce', reason: 'Devolvido (bounce)', at: suppression.bouncedAt });
  if (suppression.complainedAt) rows.push({ key: 'complaint', reason: 'Marcou como spam', at: suppression.complainedAt });
  // O banco pode registrar o bounce sem data: a restrição existe e não pode sumir da tela.
  if (rows.length === 0) rows.push({ key: 'unknown', reason: 'Restrição registrada', at: null });
  return rows;
}

function channelsLabel(channels: string[]): string {
  if (channels.length === 0) return '—';
  return channels.map((channel) => CHANNEL_LABELS[channel] ?? channel).join(', ');
}

function SuppressionResult({ result, first }: { result: LookupResult; first: boolean }) {
  const { suppression, nonAscii } = result;
  const unconfirmed = !suppression.suppressed && nonAscii;
  const headingId = useId();
  return (
    <li className="suppression-card" aria-labelledby={headingId}>
      <h3 id={headingId}>
        {first ? 'Resultado' : 'Outro endereço'}{' '}
        <span className={`suppression-tag ${suppression.suppressed ? 'suppression-tag--bad' : unconfirmed ? 'suppression-tag--warn' : 'suppression-tag--ok'}`}>
          {suppression.suppressed ? 'Suprimido' : unconfirmed ? 'Não confirmado' : 'Sem restrição'}
        </span>
      </h3>
      <p className="suppression-card__email">{result.email}</p>
      {nonAscii ? <p className="suppression-note">{NON_ASCII_WARNING}</p> : null}
      {suppression.suppressed ? (
        <>
          <div className="suppression-table-wrap">
            <table className="suppression-table">
              <caption className="sr-only">Motivos de supressão de {result.email}</caption>
              <thead>
                <tr><th scope="col">Motivo</th><th scope="col">Quando</th></tr>
              </thead>
              <tbody>
                {suppressionRows(suppression).map((row) => (
                  <tr key={row.key}>
                    <td>{row.reason}</td>
                    <td>{dateLabel(row.at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="suppression-note">
            <strong>Canais afetados:</strong> {channelsLabel(suppression.channels)}.{' '}
            {suppression.lastBounceReason ? `Último motivo: ${bounceReasonLabel(suppression.lastBounceReason)}. ` : ''}
            As confirmações ao cliente para este endereço não são enviadas, e o painel não reabre entregas suprimidas.
          </p>
        </>
      ) : (
        <p className="suppression-note">Nenhum bounce ou reclamação registrado.</p>
      )}
    </li>
  );
}

/**
 * Consulta de supressão de e-mail para o operador. O e-mail digitado é convertido em
 * sha256 no navegador (`lookupSiteNotificationSuppression`): só o hash vai ao banco.
 * Os resultados ficam apenas em memória — nada é gravado no navegador.
 */
export function BackofficeSuppressionLookup({ onOperatorError }: { onOperatorError: () => void }) {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const counter = useRef(0);
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<LookupResult[]>([]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    const normalized = email.trim().toLowerCase();
    setError('');
    if (!normalized || normalized.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(normalized)) {
      setFieldError('Informe um e-mail válido, como nome@empresa.com.br.');
      return;
    }
    setFieldError('');
    setLoading(true);
    try {
      const suppression = await lookupSiteNotificationSuppression(normalized);
      counter.current += 1;
      const entry: LookupResult = { key: counter.current, email: normalized, suppression, nonAscii: NON_ASCII_PATTERN.test(normalized) };
      setResults((current) => [entry, ...current.filter((item) => item.email !== normalized)].slice(0, MAX_RESULTS));
    } catch (cause) {
      if (isSiteOperatorError(cause)) onOperatorError();
      else setError(siteOperatorErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="customer-detail-section suppression-lookup" aria-labelledby="backoffice-suppression-title">
      <h2 id="backoffice-suppression-title">
        <ShieldAlert aria-hidden="true" size={18} /> Entregas de e-mail · Consulta de supressão
      </h2>
      <p className="customer-data-note" id={hintId}>
        Back-office comercial · só operadores ativos. O e-mail digitado é convertido em hash no
        navegador; nada em claro vai ao servidor. Cada consulta fica registrada na auditoria de leitura.
      </p>

      <form className="suppression-card suppression-form" onSubmit={(event) => { void submit(event); }} noValidate>
        <div className="suppression-form__field">
          <label htmlFor={inputId}>E-mail do cliente</label>
          <input
            id={inputId}
            type="email"
            inputMode="email"
            autoComplete="off"
            spellCheck={false}
            maxLength={MAX_EMAIL_LENGTH}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={fieldError ? `${hintId} ${errorId}` : hintId}
            placeholder="nome@empresa.com.br"
          />
        </div>
        <button type="submit" className="button button--dark" disabled={loading}>
          {loading ? 'Consultando…' : 'Consultar'}
        </button>
        {fieldError ? <p className="suppression-form__error" id={errorId} role="alert">{fieldError}</p> : null}
      </form>

      {error ? <div className="customer-data-error" role="alert"><p>{error}</p></div> : null}

      {/* Região sempre montada: o leitor de tela anuncia o resultado novo assim que ele entra. */}
      <div aria-live="polite">
        {loading ? <p className="customer-data-note" role="status">Consultando a lista de supressão…</p> : null}
        {results.length === 0 && !loading && !error ? (
          <p className="suppression-note">Nenhum endereço consultado ainda. Digite um e-mail acima para ver se ele já devolveu ou reclamou.</p>
        ) : (
          <ul className="suppression-results">
            {results.map((result, index) => (
              <SuppressionResult key={result.key} result={result} first={index === 0} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
