import { CalendarPlus, CalendarDays, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCustomerAuth } from '../../context/customerAuth';
import { trackFunnelEvent } from '../../lib/analytics';
import { downloadMomentsIcs } from '../../lib/momentCalendar';
import { listMyMoments, momentDateLabel, type RelationshipMoment } from '../../lib/relationshipMoments';

/** Z-252: a agenda da conta vira arquivo de calendário, para o aniversário da empresa não depender de lembrar. */
function futureFirst(moments: RelationshipMoment[], today = new Date()): RelationshipMoment[] {
  const todayKey = today.toISOString().slice(0, 10);
  const upcoming = moments.filter((moment) => moment.data >= todayKey).sort((a, b) => a.data.localeCompare(b.data));
  const past = moments.filter((moment) => moment.data < todayKey).sort((a, b) => b.data.localeCompare(a.data));
  return [...upcoming, ...past];
}

export function CompanyCalendar() {
  const { user } = useCustomerAuth();
  const [moments, setMoments] = useState<RelationshipMoment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const loadedRef = useRef(false);

  const load = useCallback(async () => {
    if (!loadedRef.current) setLoading(true);
    setError('');
    try {
      const items = await listMyMoments();
      setMoments(futureFirst(items));
      loadedRef.current = true;
    } catch (cause) {
      setError(cause instanceof Error && cause.message ? cause.message : 'Não conseguimos carregar suas datas agora.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setMoments([]);
      setLoading(false);
      loadedRef.current = false;
      return;
    }
    loadedRef.current = false;
    void load();
  }, [load, user]);

  if (!user) return null;

  const exportCalendar = () => {
    const count = downloadMomentsIcs(moments);
    if (!count) {
      setNotice('Guarde uma data primeiro: o calendário sai com as datas que estiverem aqui.');
      return;
    }
    trackFunnelEvent('moment_ics', { total: count, account: true });
    setNotice(`Calendário gerado com ${count} ${count === 1 ? 'data' : 'datas'}. Abra o arquivo para adicionar ao seu calendário.`);
  };

  const upcoming = moments.filter((moment) => moment.data >= new Date().toISOString().slice(0, 10));

  return (
    <section className="customer-dashboard section company-calendar" aria-labelledby="company-calendar-title">
      <div className="container">
        <div className="customer-dashboard__heading">
          <div>
            <span className="section-kicker">Agenda</span>
            <h2 id="company-calendar-title">O calendário da sua empresa</h2>
            <p>As datas que você guardou no calendário de campanhas, prontas para entrar na agenda do trabalho.</p>
          </div>
          <Link className="button button--dark" to="/datas-comemorativas">
            <CalendarDays size={17} /> Guardar outra data
          </Link>
        </div>
        {loading && (
          <p className="company-calendar__note" role="status">
            <Loader2 size={16} aria-hidden /> Carregando suas datas…
          </p>
        )}
        {!loading && error && (
          <div className="company-calendar__note" role="alert">
            <p>{error}</p>
            <button className="button button--dark" type="button" onClick={() => void load()}>Tentar de novo</button>
          </div>
        )}
        {!loading && !error && moments.length === 0 && (
          <div className="customer-empty">
            <CalendarDays size={42} />
            <span>AGENDA VAZIA</span>
            <h2>Nenhuma data guardada ainda.</h2>
            <p>Guarde o aniversário da empresa, a data do próximo evento ou o dia em que a campanha começa e volte aqui para levar tudo ao seu calendário.</p>
            <Link className="button button--green" to="/datas-comemorativas">Ver datas comemorativas</Link>
          </div>
        )}
        {!loading && !error && moments.length > 0 && (
          <>
            <ul className="company-calendar__list">
              {moments.slice(0, 6).map((moment) => (
                <li key={moment.id}>
                  <strong>{moment.titulo}</strong>
                  <span>{momentDateLabel(moment.data)}</span>
                </li>
              ))}
            </ul>
            <div className="company-calendar__actions">
              <button className="button button--green" type="button" onClick={exportCalendar}>
                <CalendarPlus size={17} /> Adicionar {upcoming.length === 1 ? 'a próxima data' : 'as datas'} ao meu calendário
              </button>
              <span className="company-calendar__hint">Gera um arquivo de calendário com {moments.length} {moments.length === 1 ? 'data' : 'datas'}. Funciona em Outlook, Google Agenda e no calendário do celular.</span>
            </div>
          </>
        )}
        {notice && <p className="company-calendar__note" role="status">{notice}</p>}
      </div>
    </section>
  );
}
