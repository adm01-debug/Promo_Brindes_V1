import { CalendarHeart, CalendarPlus, Loader2, MessageCircle, Plus, Trash2, X } from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { trackFunnelEvent } from '../lib/analytics';
import { buildIcs } from '../lib/ics';
import { momentReminderHref } from '../lib/momentReminder';
import {
  MOMENT_LIMIT,
  MOMENT_TITLE_MAX,
  deleteMyMoment,
  listMyMoments,
  localMoments,
  momentDateLabel,
  momentOriginLabels,
  momentOrigins,
  removeLocalMoment,
  saveLocalMoment,
  saveMyMoment,
  sortMoments,
  validateMomentDraft,
  type MomentOrigin,
  type RelationshipMoment,
} from '../lib/relationshipMoments';
import { OverlayCloseButton } from './OverlayCloseButton';
import './relationship-moments.css';

interface RelationshipMomentsProps {
  /** `undefined` enquanto a sessão carrega: nada é lido nem gravado antes disso. */
  userId: string | undefined;
  authLoading: boolean;
  /** Rota atual, para voltar ao entrar. */
  nextPath: string;
}

function download(content: string, fileName: string) {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

/**
 * Z-225: os momentos que só a pessoa sabe (aniversário de contrato, meta
 * batida, aniversário de casa) ao lado das datas públicas. Visitante fica
 * neste navegador; logado vai para a conta. Mesmo formulário nos dois casos,
 * para não haver caminho de segunda classe.
 */
export function RelationshipMoments({ userId, authLoading, nextPath }: RelationshipMomentsProps) {
  const [moments, setMoments] = useState<RelationshipMoment[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [open, setOpen] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [titulo, setTitulo] = useState('');
  const [data, setData] = useState('');
  const [origem, setOrigem] = useState<MomentOrigin>('contrato');

  const logged = Boolean(userId);
  const today = useMemo(() => new Date(), []);

  useEffect(() => {
    if (authLoading) return;
    setError('');
    setNotice('');
    if (!userId) {
      setMoments(localMoments());
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    listMyMoments()
      .then((items) => {
        if (active) setMoments(items);
      })
      .catch((reason: Error) => {
        if (active) setError(reason.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, userId]);

  function resetForm() {
    setTitulo('');
    setData('');
    setOrigem('contrato');
    setError('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    const draft = { titulo, data, origem };
    const problem = validateMomentDraft(draft, today);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (logged) {
        const saved = await saveMyMoment({ titulo: draft.titulo, data: draft.data });
        setMoments((current) => sortMoments([...current.filter((item) => item.id !== saved.id), saved]));
      } else {
        setMoments(saveLocalMoment({ titulo: draft.titulo, data: draft.data }));
      }
      setNotice(`“${draft.titulo.trim()}” entrou no seu calendário de momentos.`);
      trackFunnelEvent('moment_save', { origem: draft.origem, account: logged });
      resetForm();
      setOpen(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível guardar agora.');
    } finally {
      setSaving(false);
    }
  }

  async function remove(moment: RelationshipMoment) {
    if (confirmingId !== moment.id) {
      setConfirmingId(moment.id);
      return;
    }
    setConfirmingId(null);
    setError('');
    try {
      if (logged) {
        const removed = await deleteMyMoment(moment.id);
        if (!removed) throw new Error('Este momento já não estava na sua conta.');
        setMoments((current) => current.filter((item) => item.id !== moment.id));
      } else {
        setMoments(removeLocalMoment(moment.id));
      }
      setNotice(`“${moment.titulo}” saiu do calendário.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível apagar agora.');
    }
  }

  /** O .ics leva os momentos do ano corrente para o Google Agenda ou Outlook. */
  function exportMoments() {
    if (!moments.length) return;
    const year = today.getUTCFullYear();
    const content = buildIcs({
      name: 'Momentos da empresa',
      events: moments.map((moment) => ({
        uid: `momento-${moment.id}@promobrindes.com.br`,
        date: moment.data,
        title: moment.titulo,
        description: 'Momento da relação com a sua empresa, guardado no Promo Brindes.',
      })),
    });
    download(content, `momentos-da-empresa-${year}.ics`);
    trackFunnelEvent('moment_ics', { total: moments.length, account: logged });
    // Z-229: o anexo C mede o mesmo gesto com o nome `calendar_ics`.
    trackFunnelEvent('calendar_ics', { moments: moments.length });
  }

  return (
    <div className="relationship-moments">
      <div className="relationship-moments__header">
        <div>
          <span className="section-kicker">Datas que só a sua empresa tem</span>
          <h3>Meus momentos</h3>
          <p>
            {logged
              ? 'Aniversário de contrato, meta batida, tempo de casa: estes momentos acompanham sua conta.'
              : <>Guardado neste dispositivo. <Link to={`/entrar?next=${encodeURIComponent(nextPath)}`}>Entre para levar para todos os aparelhos.</Link></>}
          </p>
        </div>
        <div className="relationship-moments__actions">
          {moments.length > 0 && (
            <button type="button" onClick={exportMoments}>
              <CalendarPlus size={16} /> Levar para a agenda
            </button>
          )}
          {moments.length > 0 && (
            <a
              className="relationship-moments__whatsapp"
              href={momentReminderHref(moments)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackFunnelEvent('calendar_whatsapp', { moments: moments.length })}
            >
              <MessageCircle size={16} /> Me lembrar no WhatsApp
            </a>
          )}
          <button type="button" className="button button--dark" onClick={() => { setOpen(true); resetForm(); }}>
            <Plus size={16} /> Novo momento
          </button>
        </div>
      </div>

      {error && <p className="relationship-moments__error" role="alert">{error}</p>}
      {notice && <p className="relationship-moments__notice" role="status">{notice}</p>}

      {loading ? (
        <p className="relationship-moments__loading" role="status"><Loader2 className="spin" size={18} /> Carregando seus momentos…</p>
      ) : moments.length ? (
        <ul className="relationship-moments__list">
          {moments.map((moment) => (
            <li key={moment.id}>
              <span className="relationship-moments__date">{momentDateLabel(moment.data, today)}</span>
              <strong>{moment.titulo}</strong>
              {moment.origem && <span className="relationship-moments__origin">{moment.origem}</span>}
              <button
                type="button"
                className={confirmingId === moment.id ? 'is-confirming' : ''}
                aria-label={confirmingId === moment.id ? `Confirmar exclusão de ${moment.titulo}` : `Apagar ${moment.titulo}`}
                onClick={() => void remove(moment)}
              >
                {confirmingId === moment.id ? <><X size={14} /> Apagar?</> : <Trash2 size={15} />}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="relationship-moments__empty">
          <CalendarHeart size={27} />
          <p>Nenhum momento guardado ainda. Contrato assinado, primeira meta batida, aniversário da marca — comece pelo que for mais importante.</p>
        </div>
      )}

      <p className="relationship-moments__limit">{moments.length} de {MOMENT_LIMIT} momentos</p>

      {open && (
        <div className="relationship-moments__backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <form className="relationship-moments__form" onSubmit={(event) => void submit(event)} aria-label="Novo momento da empresa">
            <OverlayCloseButton aria-label="Fechar formulário" onClick={() => setOpen(false)} />
            <h4>Novo momento</h4>
            <label>
              Que momento é este?
              <select value={origem} onChange={(event) => setOrigem(event.target.value as MomentOrigin)}>
                {momentOrigins.map((option) => <option key={option} value={option}>{momentOriginLabels[option]}</option>)}
              </select>
            </label>
            <label>
              Nome do momento
              <input
                type="text"
                value={titulo}
                maxLength={MOMENT_TITLE_MAX}
                placeholder="Ex.: Contrato com a Aurora"
                onChange={(event) => setTitulo(event.target.value)}
                required
              />
            </label>
            <label>
              Quando foi ou quando será
              <input type="date" value={data} onChange={(event) => setData(event.target.value)} required />
            </label>
            <div className="relationship-moments__form-actions">
              <button type="button" onClick={() => setOpen(false)}>Cancelar</button>
              <button type="submit" className="button button--dark" disabled={saving}>
                {saving ? <><Loader2 className="spin" size={16} /> Guardando…</> : 'Guardar momento'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
