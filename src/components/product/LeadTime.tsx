// Z-159: prazo em data, com a fonte ao lado. Sem prazo publicado no catálogo,
// a camada fica ausente — promessa inventada custa mais caro que o silêncio.
import { CalendarClock } from 'lucide-react';
import { LEAD_TIME_IMPOSSIBLE, LEAD_TIME_SOURCE, leadTimePromise } from '../../lib/leadTime';

interface LeadTimeProps {
  leadTimeDays: number | null | undefined;
  /** Data que o visitante quer receber, em AAAA-MM-DD. Quando cai antes do prazo, avisa sem bloquear. */
  desiredDate?: string;
  today?: string;
}

export function LeadTime({ leadTimeDays, desiredDate, today }: LeadTimeProps) {
  const promise = leadTimePromise(leadTimeDays, today);
  if (!promise) return null;
  const impossible = Boolean(desiredDate && /^\d{4}-\d{2}-\d{2}$/.test(desiredDate) && desiredDate < promise.chegaAte);
  return (
    <section className="lead-time" aria-label="Prazo de produção">
      <CalendarClock size={18} aria-hidden="true" />
      <div>
        <p className="lead-time__text">{promise.texto}</p>
        {impossible ? <p className="lead-time__impossible">{LEAD_TIME_IMPOSSIBLE}</p> : null}
        <p className="lead-time__source">{LEAD_TIME_SOURCE}</p>
      </div>
    </section>
  );
}
