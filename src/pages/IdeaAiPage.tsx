/**
 * Z-270 · "Me dá uma ideia" — três caminhos de campanha a partir de uma frase.
 *
 * A tela não decide nada sozinha: manda o pedido para `api/ideas.ts`, mostra o
 * que voltou em cartões e leva o caminho escolhido para o briefing ou para o
 * atendimento. Preço, prazo e mínimo vêm da função (código + conhecimento) e o
 * rodapé repete isso em toda resposta (ZD-03).
 */
import { ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { InternalBreadcrumbs } from '../components/InternalBreadcrumbs';
import { Seo } from '../components/Seo';
import IdeaCard from '../components/ideas/IdeaCard';
import VoiceInput from '../components/ideas/VoiceInput';
import { publicPageMeta } from '../../shared/pageMeta';
import {
  IDEA_AI_LABEL,
  IDEA_AUDIENCES,
  IDEA_BUDGET_BANDS,
  IDEA_DEADLINE_BANDS,
  IDEA_EMPTY_MESSAGE,
  IDEA_GUARDED_NOTE,
  IDEA_OPENING,
  IDEA_ORIGINS,
  IDEA_QUANTITY_BANDS,
  IDEA_TEXT_LIMIT,
  IDEA_THINKING_MESSAGE,
  bandLabel,
  budgetBandFromScale,
  quantityBandFromScale,
  type IdeaAudience,
  type IdeaBudgetBand,
  type IdeaDeadlineBand,
  type IdeaOrigin,
  type IdeaQuantityBand,
} from '../../shared/ideaBands';
import { SectorDemand } from '../components/social/SectorDemand';
import { rememberSector, rememberedSector } from '../lib/sectorMemory';
import { ideasClosedMessage, IDEA_PRICE_NOTE, ideaRequestError, parseIdeaResponse, type IdeaPath, type IdeaRequest, type IdeaResponse } from '../../shared/ideaResult';
import { useQuoteCart } from '../context/quoteCart';
import { trackFunnelEvent, type ExperienceOrigin, type IdeaErrorReason } from '../lib/analytics';
import { isRoutePublished } from '../lib/featureFlags';
import { combinedIdeaText, ideaCampaignText, ideaItemCount, IDEA_BRIEFING_PREFIX } from '../lib/ideaCampaign';
import { buildSelectionWhatsAppHref } from '../lib/whatsappContact';
import { navLabelFor } from '../lib/navigation';
import { loadQuoteDraft, saveQuoteDraft } from '../lib/quoteDraft';
import './idea.css';

const EXAMPLE = 'Vou receber 60 clientes de construtora num evento de fim de ano, quero algo que fique na mesa do escritório.';

const ORIGEM_VALUES = new Set<string>(IDEA_ORIGINS);

function origemFromQuery(value: string | null): IdeaOrigin {
  return value && ORIGEM_VALUES.has(value) ? value as IdeaOrigin : 'pagina';
}

function errorReason(status: number): IdeaErrorReason {
  if (status === 429) return 'rate_limited';
  if (status === 422) return 'validation';
  if (status === 408 || status === 504) return 'timeout';
  if (status >= 500) return 'server';
  if (status === 0) return 'network';
  return 'unknown';
}

export default function IdeaAiPage() {
  const [params] = useSearchParams();
  // Z-273: quiz e swipe chegam com a faixa já preenchida e a origem no endereço.
  const origem = origemFromQuery(params.get('origem'));
  const [texto, setTexto] = useState(() => (params.get('texto') ?? '').slice(0, IDEA_TEXT_LIMIT));
  const [verba, setVerba] = useState<IdeaBudgetBand>(() => budgetBandFromScale(params.get('verba') ?? undefined));
  const [quantidade, setQuantidade] = useState<IdeaQuantityBand>(() => quantityBandFromScale(params.get('quantidade') ?? undefined));
  const [publico, setPublico] = useState<IdeaAudience>(() => (IDEA_AUDIENCES.find((item) => item.value === params.get('publico'))?.value ?? 'a-definir'));
  const [prazo, setPrazo] = useState<IdeaDeadlineBand | 'a-definir'>('a-definir');
  // Z-289: o setor é opcional e nunca deduzido; sem ele, a prova social não aparece.
  const [setor, setSetor] = useState(() => rememberedSector());
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [resultado, setResultado] = useState<IdeaResponse | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [nomes, setNomes] = useState<Record<number, string>>({});
  const [combinados, setCombinados] = useState<number[]>([]);
  const controllerRef = useRef<AbortController | null>(null);
  const cart = useQuoteCart();
  const sectionLabel = navLabelFor('/ideias');

  useEffect(() => () => controllerRef.current?.abort(), []);

  const faixas = useMemo(() => ({ verba: bandLabel(IDEA_BUDGET_BANDS, verba), quantidade: bandLabel(IDEA_QUANTITY_BANDS, quantidade) }), [verba, quantidade]);

  const nomeDoCaminho = (index: number, path: IdeaPath) => nomes[index]?.trim() || path.nome;

  const pedir = useCallback(async (event?: FormEvent) => {
    event?.preventDefault();
    const pedido: IdeaRequest = { texto: texto.trim(), verba, quantidade, publico, origem, ...(prazo === 'a-definir' ? {} : { prazo }) };
    const invalido = ideaRequestError(pedido);
    if (invalido) {
      setErro(invalido);
      setStatus('error');
      trackFunnelEvent('idea_error', { reason: 'validation' });
      return;
    }
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setStatus('loading');
    setErro(null);
    trackFunnelEvent('idea_request', { origem: (origem === 'quiz' || origem === 'swipe' ? origem : 'ideias') as ExperienceOrigin, faixa_verba_qtd: `${verba}/${quantidade}` });
    try {
      const response = await fetch('/api/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pedido),
        signal: controller.signal,
      });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = (body as { message?: unknown } | null)?.message;
        setErro(typeof message === 'string' && message ? message : 'Não deu para gerar ideias agora. Tente de novo em instantes.');
        setStatus('error');
        trackFunnelEvent('idea_error', { reason: errorReason(response.status) });
        return;
      }
      const parsed = parseIdeaResponse((body as { data?: unknown } | null)?.data ?? body);
      if (!parsed || !parsed.caminhos.length) {
        setResultado(parsed && parsed.caminhos.length ? parsed : null);
        setStatus('done');
        trackFunnelEvent('idea_result', { result_count: parsed?.caminhos.length ?? 0 });
        return;
      }
      setResultado(parsed);
      setNomes({});
      setCombinados([]);
      setStatus('done');
      trackFunnelEvent('idea_result', { result_count: parsed.caminhos.length });
    } catch (error) {
      if (controller.signal.aborted) return;
      setErro('A conexão caiu antes da resposta. Seu texto continua aqui: tente de novo.');
      setStatus('error');
      trackFunnelEvent('idea_error', { reason: (error as { name?: string }).name === 'AbortError' ? 'timeout' : 'network' });
    }
  }, [texto, verba, quantidade, publico, prazo, origem]);

  const cancelar = () => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setStatus('idle');
  };

  const caminhos = resultado?.caminhos ?? [];
  const escolhidos = combinados.map((index) => caminhos[index]).filter((path): path is IdeaPath => Boolean(path));
  const caminhoUnico = escolhidos.length > 1 ? null : escolhidos[0] ?? null;

  const textoSelecionado = () => (escolhidos.length > 1
    ? combinedIdeaText(escolhidos.map((path) => ({ path, nome: nomeDoCaminho(caminhos.indexOf(path), path) })), resultado?.faixas.verba ?? faixas.verba, resultado?.faixas.quantidade ?? faixas.quantidade)
    : caminhoUnico
      ? ideaCampaignText({ path: caminhoUnico, nome: nomeDoCaminho(caminhos.indexOf(caminhoUnico), caminhoUnico), verba: resultado?.faixas.verba ?? faixas.verba, quantidade: resultado?.faixas.quantidade ?? faixas.quantidade })
      : '');

  const levarParaBriefing = () => {
    if (!escolhidos.length) return;
    const detalhe = textoSelecionado();
    try {
      const draft = loadQuoteDraft();
      const notas = draft.contact.notes.trim();
      const notasNovas = notas ? `${notas}\n\n${detalhe}`.slice(0, 800) : detalhe.slice(0, 800);
      saveQuoteDraft({ ...draft, contact: { ...draft.contact, notes: notasNovas } });
    } catch {
      // Storage bloqueado não pode travar o caminho para o briefing.
    }
    trackFunnelEvent('idea_to_briefing', { item_count: ideaItemCount(caminhoUnico, escolhidos) });
    cart.setSelectionTitle(escolhidos.length > 1 ? `${IDEA_BRIEFING_PREFIX} combinada` : nomeDoCaminho(caminhos.indexOf(escolhidos[0] as IdeaPath), escolhidos[0] as IdeaPath));
    cart.setDrawerOpen(true, 'button');
  };

  const mandarParaAtendimento = () => {
    if (!escolhidos.length) return;
    trackFunnelEvent('idea_to_contact', { item_count: ideaItemCount(caminhoUnico, escolhidos) });
    // Z-271: a conversa aberta ja leva o nome do caminho, a frase da ideia e os SKUs.
    window.open(buildSelectionWhatsAppHref({ items: [], idea: textoSelecionado() }), '_blank', 'noopener,noreferrer');
  };

  /** Z-271: leva so este caminho para o briefing (notas do rascunho + titulo da selecao). */
  const levarUm = (index: number, path: IdeaPath) => {
    setCombinados([index]);
    const textoPath = ideaCampaignText({ path, nome: nomeDoCaminho(index, path), verba: resultado?.faixas.verba || faixas.verba, quantidade: resultado?.faixas.quantidade || faixas.quantidade });
    try {
      const draft = loadQuoteDraft();
      const notas = draft.contact.notes.trim();
      saveQuoteDraft({ ...draft, contact: { ...draft.contact, notes: (notas ? notas + '\n\n' + textoPath : textoPath).slice(0, 800) } });
    } catch {
      // Storage bloqueado nao pode travar o caminho para o briefing.
    }
    trackFunnelEvent('idea_to_briefing', { item_count: ideaItemCount(path, []) });
    cart.setSelectionTitle(nomeDoCaminho(index, path));
    cart.setDrawerOpen(true, 'button');
  };

  const alternarCombinado = (index: number) => {
    setCombinados((current) => {
      if (current.includes(index)) return current.filter((item) => item !== index);
      const next = (current.length >= 2 ? [current[current.length - 1] as number, index] : [...current, index]).sort((a, b) => a - b);
      trackFunnelEvent('idea_combine', { item_count: next.length });
      return next;
    });
  };

  const meta = publicPageMeta.ideia;

  return <>
    <Seo title={`${meta.title} | Promo Brindes`} description={meta.description} path="/ideia" />
    <div className="container"><InternalBreadcrumbs steps={[{ label: sectionLabel ?? 'Ideias' }, { label: meta.title }]} /></div>
    <header className="idea-ai-hero">
      <div className="container">
        <span className="section-kicker">Ideias · três caminhos em uma frase</span>
        <h1>Me dá uma <em>ideia.</em></h1>
        <p>{IDEA_OPENING}</p>
      </div>
    </header>
    <section className="idea-ai" aria-labelledby="idea-ai-title">
      <div className="container">
        <h2 id="idea-ai-title" className="sr-only">Descreva a campanha</h2>
        <form className="idea-ai__form" onSubmit={(event) => void pedir(event)} noValidate>
          <label className="idea-ai__label" htmlFor="idea-ai-texto">
            O que a campanha precisa
            <span className="idea-ai__field">
              <textarea
                id="idea-ai-texto"
                name="texto"
                value={texto}
                maxLength={IDEA_TEXT_LIMIT}
                placeholder={EXAMPLE}
                onChange={(event) => setTexto(event.target.value)}
                aria-describedby="idea-ai-dica"
              />
            </span>
          </label>
          <span className="idea-ai__hint" id="idea-ai-dica">Conte como contaria para um colega. Sem dado pessoal: o pedido fica só com o tema.</span>
          <span className="idea-ai__counter" data-over={texto.length > IDEA_TEXT_LIMIT}>{texto.length}/{IDEA_TEXT_LIMIT}</span>
          <VoiceInput onTranscript={(trecho) => setTexto((atual) => `${atual}${atual.trim() ? ' ' : ''}${trecho}`.slice(0, IDEA_TEXT_LIMIT))} />

          <fieldset className="idea-ai__bands">
            <legend>Verba por pessoa</legend>
            <div className="idea-ai__chips">
              {IDEA_BUDGET_BANDS.map((band) => (
                <button key={band.value} type="button" className="idea-ai__chip" aria-pressed={verba === band.value} onClick={() => setVerba(band.value)}>{band.label}</button>
              ))}
            </div>
          </fieldset>

          <fieldset className="idea-ai__bands">
            <legend>Quantidade</legend>
            <div className="idea-ai__chips">
              {IDEA_QUANTITY_BANDS.map((band) => (
                <button key={band.value} type="button" className="idea-ai__chip" aria-pressed={quantidade === band.value} onClick={() => setQuantidade(band.value)}>{band.label}</button>
              ))}
            </div>
          </fieldset>

          <fieldset className="idea-ai__bands">
            <legend>Para quem</legend>
            <div className="idea-ai__chips">
              {IDEA_AUDIENCES.map((item) => (
                <button key={item.value} type="button" className="idea-ai__chip" aria-pressed={publico === item.value} onClick={() => setPublico(item.value)}>{item.label}</button>
              ))}
            </div>
          </fieldset>

          <label className="idea-ai__bands" htmlFor="idea-setor">
            <span>Setor da sua empresa (opcional)</span>
            <input id="idea-setor" name="setor" maxLength={120} placeholder="Ex.: Fabricação de cosméticos" value={setor} onChange={(event) => { setSetor(event.target.value); rememberSector(event.target.value); }} />
            <span className="idea-ai__hint">Só serve para mostrar o que empresas parecidas pedem; nada é gravado com o seu nome.</span>
          </label>

          <fieldset className="idea-ai__bands">
            <legend>Prazo (opcional)</legend>
            <div className="idea-ai__chips">
              {IDEA_DEADLINE_BANDS.map((band) => (
                <button key={band.value} type="button" className="idea-ai__chip" aria-pressed={prazo === band.value} onClick={() => setPrazo(band.value)}>{band.label}</button>
              ))}
            </div>
          </fieldset>

          {erro ? <p className="idea-ai__error" role="alert">{erro}</p> : null}

          <div className="idea-ai__actions">
            <button className="button button--primary button--large" type="submit" aria-busy={status === 'loading'} disabled={status === 'loading' || !texto.trim()}>
              <Sparkles size={17} aria-hidden="true" /> {status === 'loading' ? 'Pensando…' : 'Ver três caminhos'}
            </button>
            <span className="idea-ai__hint">{IDEA_AI_LABEL}</span>
          </div>
        </form>

        {status === 'loading' ? (
          <div className="idea-ai__loading" role="status" aria-live="polite">
            <Loader2 className="spin" size={20} aria-hidden="true" />
            <p>{IDEA_THINKING_MESSAGE}</p>
            <button type="button" className="button button--outline" onClick={cancelar}>Cancelar</button>
          </div>
        ) : null}

        {status === 'done' && resultado && caminhos.length > 0 ? (
          <div className="idea-ai__result">
            <div className="idea-ai__result-head">
              <h2>Três caminhos para a reunião</h2>
              <span>{resultado.faixas.verba || faixas.verba} · {resultado.faixas.quantidade || faixas.quantidade}</span>
            </div>
            <ul className="idea-ai__paths">
              {caminhos.map((path, index) => (
                <IdeaCard
                  key={`${index}-${path.nome}`}
                  path={path}
                  nome={nomeDoCaminho(index, path)}
                  selecionado={combinados.length === 1 && combinados[0] === index}
                  combinando={combinados.includes(index)}
                  onCombinar={() => alternarCombinado(index)}
                  onRenomear={() => {
                    const atual = nomeDoCaminho(index, path);
                    const novo = window.prompt('Como você quer chamar este caminho?', atual);
                    if (novo === null) return;
                    setNomes((current) => ({ ...current, [index]: novo.slice(0, 80) }));
                  }}
                  onLevarParaBriefing={() => levarUm(index, path)}
                  onMandarParaAtendimento={() => {
                    trackFunnelEvent('idea_to_contact', { item_count: ideaItemCount(path, []) });
                    window.open(buildSelectionWhatsAppHref({
                      items: [],
                      idea: ideaCampaignText({ path, nome: nomeDoCaminho(index, path), verba: resultado.faixas.verba || faixas.verba, quantidade: resultado.faixas.quantidade || faixas.quantidade }),
                    }), '_blank', 'noopener,noreferrer');
                  }}
                />
              ))}
            </ul>

            {combinados.length > 1 ? (
              <div className="idea-ai__handoff">
                <button type="button" className="button button--primary" onClick={levarParaBriefing}>Levar combinado para o briefing</button>
                <button type="button" className="button button--outline" onClick={mandarParaAtendimento}>Mandar combinado para quem atende</button>
              </div>
            ) : null}

            <p className="idea-ai__note">{resultado.semTexto || caminhos.some((path) => path.semTexto) ? IDEA_GUARDED_NOTE : IDEA_AI_LABEL} {IDEA_PRICE_NOTE}</p>
            <SectorDemand sector={setor} />
            <p className="idea-ai__note"><Link to="/catalogo">Abrir o catálogo completo</Link>{isRoutePublished('/escolher') ? <> · <Link to="/escolher">Escolher produto a produto</Link></> : null}</p>
          </div>
        ) : null}

        {status === 'done' && (!resultado || caminhos.length === 0) ? (
          <div className="idea-ai__empty">
            <p>{resultado === null && erro === null ? ideasClosedMessage(isRoutePublished('/quiz')) : IDEA_EMPTY_MESSAGE}</p>
            <div className="idea-ai__empty-actions">
              <Link className="button button--primary" to="/catalogo">Ver o catálogo <ArrowRight size={16} aria-hidden="true" /></Link>
              {isRoutePublished('/quiz') ? <Link className="button button--outline" to="/quiz">Responder o quiz de campanha</Link> : null}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  </>;
}
