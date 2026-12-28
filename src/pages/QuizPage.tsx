import { ArrowLeft, ArrowRight, BookOpen, Check, RotateCcw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { publicPageMeta } from '../../shared/pageMeta';
import { InternalBreadcrumbs } from '../components/InternalBreadcrumbs';
import { Seo } from '../components/Seo';
import { ShareResult } from '../components/quiz/ShareResult';
import { useQuoteCart } from '../context/quoteCart';
import { positionBand, trackFunnelEvent } from '../lib/analytics';
import { isRoutePublished } from '../lib/featureFlags';
import { loadQuoteDraft, saveQuoteDraft } from '../lib/quoteDraft';
import type { QuoteBriefingForm } from '../types';
import {
  buildCampaignCatalogUrl,
  campaignBriefFromSelection,
  CAMPAIGN_FIRST_QUESTION,
  CAMPAIGN_MOODS,
  CAMPAIGN_MOMENTS,
  CAMPAIGN_QUANTITIES,
  CAMPAIGN_SCALES,
  type CampaignSelection,
} from '../lib/campaignPresets';
import { BUDGET_RANGE_OPTIONS, BUDGET_SCOPE_OPTIONS } from '../lib/quoteBriefing';
import { budgetFit } from '../lib/budgetFit';
import { CAMPAIGN_NAME_LIMIT, campaignResult, cleanCampaignName } from '../lib/campaignResult';
import { ideaPathFromCampaign } from '../lib/ideaCampaign';
import { useCatalog } from '../lib/hooks';
import { STORAGE_KEYS } from '../lib/storageKeys';
import { previewItemsFromProducts } from '../lib/magazinePreview';
import { readMagazineModel } from '../lib/magazineModelPreference';
import { createPersistentSharedSelection, MAX_SHARED_SELECTION_ITEMS } from '../lib/sharedSelection';
import { persistentSharedSelectionsEnabled } from '../lib/siteFeatureFlags';
import './quiz.css';

const ANSWERS_KEY = STORAGE_KEYS.quizAnswers.name;

interface QuizState {
  selection: CampaignSelection;
  deadline: string;
  campaignName: string;
  budgetRange: QuoteBriefingForm['budgetRange'];
  budgetScope: QuoteBriefingForm['budgetScope'];
  step: number;
  done: boolean;
}

const EMPTY_STATE: QuizState = {
  selection: {},
  deadline: '',
  campaignName: '',
  budgetRange: '',
  budgetScope: '',
  step: 0,
  done: false,
};

type StepKey = keyof CampaignSelection | 'deadline' | 'name' | 'budget';

interface QuizStep {
  key: StepKey;
  eyebrow: string;
  title: string;
  help: string;
  options: ReadonlyArray<{ value: string; label: string; description: string }>;
}

/** Z-089: oito perguntas, uma por tela; as quatro do briefing mais quantidade
 * (Z-087), verba (Z-087), prazo (Z-088) e nome (C04). */
const STEPS: readonly QuizStep[] = [
  { key: 'audience', eyebrow: '01 / PESSOAS', title: CAMPAIGN_FIRST_QUESTION.title, help: CAMPAIGN_FIRST_QUESTION.help, options: CAMPAIGN_FIRST_QUESTION.options },
  { key: 'moment', eyebrow: '02 / MOMENTO', title: 'O que está acontecendo?', help: 'Um toque responde. Dá para voltar e trocar depois.', options: CAMPAIGN_MOMENTS },
  { key: 'scale', eyebrow: '03 / ESCALA', title: 'Quantas pessoas, aproximadamente?', help: 'Faixa aproximada basta — não trava nenhum orçamento.', options: CAMPAIGN_SCALES },
  { key: 'mood', eyebrow: '04 / CLIMA', title: 'Que sensação a escolha deve passar?', help: 'O clima guia material, cor e acabamento.', options: CAMPAIGN_MOODS },
  { key: 'quantity', eyebrow: '05 / QUANTIDADE', title: 'Quantas peças você imagina?', help: 'A faixa orienta o mínimo de cada produto; o número exato fecha depois.', options: CAMPAIGN_QUANTITIES },
  { key: 'budget', eyebrow: '06 / VERBA', title: 'Como você pensa o investimento?', help: 'Faixa e alcance bastam para o time montar a curadoria.', options: [] },
  { key: 'deadline', eyebrow: '07 / PRAZO', title: 'Tem data em mente?', help: 'Sem data também vale: o time sugere um caminho com folga.', options: [] },
  { key: 'name', eyebrow: '08 / NOME', title: 'Como você chama esta campanha?', help: 'O nome aparece no resultado e no cartão que você compartilha.', options: [] },
];

function isBudgetRange(value: unknown): value is QuoteBriefingForm['budgetRange'] {
  return BUDGET_RANGE_OPTIONS.some((option) => option.value === value);
}

function isBudgetScope(value: unknown): value is QuoteBriefingForm['budgetScope'] {
  return BUDGET_SCOPE_OPTIONS.some((option) => option.value === value);
}

function readState(): QuizState {
  if (typeof window === 'undefined') return EMPTY_STATE;
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(ANSWERS_KEY) ?? 'null');
    if (!parsed || typeof parsed !== 'object') return EMPTY_STATE;
    const raw = parsed as Partial<QuizState>;
    const step = typeof raw.step === 'number' ? Math.min(Math.max(Math.trunc(raw.step), 0), STEPS.length - 1) : 0;
    return {
      selection: raw.selection && typeof raw.selection === 'object' ? raw.selection : {},
      deadline: typeof raw.deadline === 'string' ? raw.deadline : '',
      campaignName: cleanCampaignName(raw.campaignName),
      budgetRange: isBudgetRange(raw.budgetRange) ? raw.budgetRange : '',
      budgetScope: isBudgetScope(raw.budgetScope) ? raw.budgetScope : '',
      step,
      done: raw.done === true,
    };
  } catch {
    return EMPTY_STATE;
  }
}

function writeState(state: QuizState) {
  try {
    window.localStorage.setItem(ANSWERS_KEY, JSON.stringify(state));
  } catch {
    // Sem storage o quiz continua na aba; só não volta depois de recarregar.
  }
}

/**
 * Z-089/Z-090: uma pergunta por tela no celular, respostas no navegador e o
 * resultado desenhado para print. A lógica do briefing continua em
 * `campaignPresets`, a mesma que o `CampaignFinder` e o catálogo consomem.
 */
export default function QuizPage() {
  const navigate = useNavigate();
  const cart = useQuoteCart();
  // Z-102: se o público já veio do feed, o quiz começa na pergunta 2 sem repetir.
  const [state, setState] = useState<QuizState>(() => {
    const saved = readState();
    const audience = cart.campaign?.audience;
    if (saved.done || saved.selection.audience || !audience) return saved;
    return { ...saved, selection: { ...saved.selection, audience }, step: Math.max(saved.step, 1) };
  });
  const [resumed, setResumed] = useState(() => {
    const saved = readState();
    return !saved.done && (saved.step > 0 || Boolean(saved.deadline) || Boolean(saved.campaignName) || Boolean(saved.budgetRange));
  });
  const [openingMagazine, setOpeningMagazine] = useState(false);
  const [magazineStatus, setMagazineStatus] = useState('');
  const step = STEPS[state.step] ?? STEPS[0]!;
  const result = useMemo(() => campaignResult(state.selection, state.campaignName), [state.selection, state.campaignName]);
  const products = useCatalog(
    { profile: 'all', page: 1, pageSize: 6, skus: result.skus },
    0,
    state.done && result.skus.length > 0,
  );

  // Z-097: o funil comeca na primeira pergunta visivel; nenhum texto digitado
  // entra nos eventos, so a etapa e a contagem de respostas.
  useEffect(() => {
    trackFunnelEvent('quiz_start', { origem: 'quiz' });
    // Só na montagem: a etapa seguinte é medida em `answer`.
  }, []);

  const update = useCallback((patch: Partial<QuizState>) => {
    setState((current) => {
      const next = { ...current, ...patch };
      writeState(next);
      return next;
    });
  }, []);

  /**
   * Z-087: a verba entra no rascunho do pedido no instante da escolha — a mesma
   * fonte que `finish` usa — para nao depender de mais um campo no estado do quiz.
   */
  function chooseBudget(range: QuizState['budgetRange']) {
    const draft = loadQuoteDraft();
    saveQuoteDraft({ ...draft, briefing: { ...draft.briefing, budgetRange: range } });
    update({ budgetRange: range });
  }

  function chooseBudgetScope(scope: QuizState['budgetScope']) {
    const draft = loadQuoteDraft();
    saveQuoteDraft({ ...draft, briefing: { ...draft.briefing, budgetScope: scope } });
    update({ budgetScope: scope });
  }

  useEffect(() => {
    if (state.done) document.title = `${result.name} · ${publicPageMeta.quiz.title}`;
  }, [state.done, result.name]);

  function answer(key: StepKey, value: string) {
    trackFunnelEvent('quiz_step', { posicao_faixa: positionBand(state.step + 1) });
    const nextStep = Math.min(state.step + 1, STEPS.length - 1);
    if (key === 'deadline') {
      update({ deadline: value, step: nextStep });
      return;
    }
    if (key === 'budget') {
      // Z-087: a faixa vai para o rascunho no instante da escolha.
      chooseBudget(value as QuizState['budgetRange']);
      update({ step: nextStep });
      return;
    }
    if (key === 'name') return;
    update({ selection: { ...state.selection, [key]: value }, step: nextStep });
  }

  function back() {
    if (state.done) {
      update({ done: false, step: STEPS.length - 1 });
      return;
    }
    update({ step: Math.max(state.step - 1, 0) });
  }

  // Z-091: o que o quiz recolheu chega ao briefing e ao catalogo pelos campos
  // que ja existem (contexto de campanha + detalhes do pedido); nada de canal
  // paralelo. O prazo so e gravado quando a pessoa informou uma data.
  function finish() {
    const brief = campaignBriefFromSelection(state.selection);
    if (brief) cart.setCampaign(brief);
    if (state.deadline || state.campaignName) {
      const draft = loadQuoteDraft();
      saveQuoteDraft({
        ...draft,
        briefing: {
          ...draft.briefing,
          ...(state.deadline ? { eventDate: state.deadline, deadlineFlexibility: 'data-fixa' as const } : {}),
          ...(state.campaignName ? { actionName: state.campaignName } : {}),
        },
      });
    }
    trackFunnelEvent('quiz_finish', {
      posicao_faixa: positionBand(Object.values(state.selection).filter(Boolean).length),
    });
    update({ done: true });
  }

  function reset() {
    setResumed(false);
    update({ ...EMPTY_STATE });
  }

  // Z-195: o resultado do quiz também é uma seleção — a revista mostra os seis
  // produtos sugeridos no modelo já escolhido, sem gravar nada na seleção de
  // quem está olhando (mesmo link persistente do Compartilhar).
  async function openMagazine() {
    if (openingMagazine) return;
    const suggested = products.data.products;
    if (!suggested.length) {
      setMagazineStatus('Sem produtos para montar a revista agora. Tente de novo em instantes.');
      return;
    }
    if (suggested.length > MAX_SHARED_SELECTION_ITEMS) {
      setMagazineStatus(`A revista aceita até ${MAX_SHARED_SELECTION_ITEMS} itens.`);
      return;
    }
    try {
      setOpeningMagazine(true);
      setMagazineStatus('Preparando a revista.');
      const persistent = await createPersistentSharedSelection(previewItemsFromProducts(suggested));
      void navigate(`/revista/${persistent.token}?modelo=${encodeURIComponent(readMagazineModel())}`);
    } catch {
      setMagazineStatus('Não foi possível abrir a revista agora. Tente de novo.');
    } finally {
      setOpeningMagazine(false);
    }
  }


  if (state.done) {
    return (
      <main className="quiz-page">
        <Seo title={publicPageMeta.quiz.title} description={publicPageMeta.quiz.description} path="/quiz" />
        <div className="container">
          <InternalBreadcrumbs steps={[{ label: 'Quiz de campanha' }]} />
        </div>
        <section className="container quiz-result" aria-labelledby="quiz-result-title">
          <div className="quiz-result__card">
            <span className="quiz-result__kicker"><Sparkles aria-hidden /> Resultado da sua campanha</span>
            <h1 id="quiz-result-title" className="quiz-result__name">{result.name}</h1>
            <ul className="quiz-result__chips" aria-label="Resumo das respostas">
              {result.momentLabel && <li>{result.momentLabel}</li>}
              {result.audienceLabel && <li>{result.audienceLabel}</li>}
              {result.scaleLabel && <li>{result.scaleLabel} pessoas</li>}
              {result.quantityLabel && <li>{result.quantityLabel} peças</li>}
              {result.moodLabel && <li>{result.moodLabel}</li>}
              {state.deadline && <li>Data: {formatDate(state.deadline)}</li>}
            </ul>
            <h2 className="quiz-result__section">Três mecânicas para a experiência</h2>
            <ol className="quiz-result__mechanics">
              {result.mechanics.map((mechanic) => <li key={mechanic}>{mechanic}</li>)}
            </ol>
            <p className="quiz-result__footer">promobrindes.com.br · feito no site da Promo</p>
          </div>

          <div className="quiz-actions">
            <button
              type="button"
              className="quiz-actions__primary"
              onClick={() => {
                trackFunnelEvent('quiz_to_catalog', { result_count: result.skus.length });
                void navigate(buildCampaignCatalogUrl(state.selection));
              }}
            >
              Ver produtos para esta campanha <ArrowRight aria-hidden />
            </button>
            <Link className="quiz-actions__secondary" to="/montar-kit">Montar um kit</Link>
            {/* Z-273: o resultado já sabe público e escala, então a tela de
                ideias abre com a faixa preenchida em vez de perguntar de novo. */}
            {isRoutePublished('/ideia') ? (
              <Link
                className="quiz-actions__secondary"
                to={ideaPathFromCampaign(state.selection, 'quiz')}
                onClick={() => trackFunnelEvent('quiz_to_ideas', { result_count: result.skus.length })}
              >
                <Sparkles aria-hidden /> Quero caminhos de campanha
              </Link>
            ) : null}
            {persistentSharedSelectionsEnabled && products.data.products.length > 0 && (
              <button
                type="button"
                className="quiz-actions__secondary"
                onClick={() => void openMagazine()}
                disabled={openingMagazine}
              >
                <BookOpen aria-hidden /> {openingMagazine ? 'Preparando a revista…' : 'Ver como revista'}
              </button>
            )}
            {/* Z-094 + #707: cartão e compartilhamento vivem só no `ShareResult`
                (o mesmo bloco do Modo escolha) para não duplicar os botões e o
                anuncio de cópia na mesma tela. */}
            <ShareResult
              name={state.campaignName}
              suggestedName={result.suggestedName}
              labels={[
                result.momentLabel,
                result.audienceLabel,
                result.scaleLabel && `${result.scaleLabel} pessoas`,
                result.moodLabel,
                // O link leva só as quatro primeiras; a quantidade entra depois para o cartão.
                result.quantityLabel && `${result.quantityLabel} peças`,
                state.deadline && formatDate(state.deadline),
              ].filter((label): label is string => Boolean(label))}
              skus={result.skus}
              mechanics={result.mechanics}
              deadline={state.deadline}
              onNameChange={(value) => update({ campaignName: cleanCampaignName(value) })}
            />
            <button type="button" className="quiz-actions__link" onClick={reset}>
              <RotateCcw aria-hidden /> Refazer o quiz
            </button>
            <span className="sr-only" role="status" aria-live="polite">{magazineStatus}</span>
          </div>

          <section className="quiz-products" aria-labelledby="quiz-products-title">
            <h2 id="quiz-products-title">Seis produtos que combinam</h2>
            <p className="quiz-products__hint">Escolhas dos 40 curados, pela sua resposta — sem preço na tela.</p>
            {products.loading && <p role="status">Carregando produtos…</p>}
            {products.error && <p role="status">Não foi possível carregar os produtos agora. <Link to="/catalogo">Ver o catálogo inteiro</Link>.</p>}
            <ul className="quiz-products__list">
              {products.data.products.map((product) => (
                <li key={product.id} className="quiz-products__item">
                  <Link to={`/produto/${product.slug}`}>
                    <img src={product.imageUrl} alt="" width={96} height={96} loading="lazy" />
                    <span>{product.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </section>
      </main>
    );
  }

  // Z-087: a verba reaproveita as faixas do briefing no lugar de mais um campo em STEPS.
  const currentOptions: ReadonlyArray<{ value: string; label: string; description: string }> =
    step.key === 'budget' ? BUDGET_RANGE_OPTIONS : step.options;
  const selectedValue = step.key === 'budget' ? state.budgetRange : step.key === 'deadline' || step.key === 'name' ? undefined : state.selection[step.key];
  // Z-155: a verba respondida vira n?mero e conversa com o alcance j? escolhido.
  const encaixeDeVerba = budgetFit({
    budgetRange: state.budgetRange,
    budgetScope: state.budgetScope,
    quantity: state.selection.scale ?? null,
  });
  return (
    <main className="quiz-page">
      <Seo title={publicPageMeta.quiz.title} description={publicPageMeta.quiz.description} path="/quiz" />
      <div className="container">
        <InternalBreadcrumbs steps={[{ label: 'Quiz de campanha' }]} />
      </div>
      <section className="container quiz-step" aria-labelledby="quiz-step-title">
        <div className="quiz-step__top">
          <button type="button" className="quiz-step__back" onClick={back} disabled={state.step === 0}>
            <ArrowLeft aria-hidden /> Voltar
          </button>
          <div className="quiz-step__skip-group">
            <button type="button" className="quiz-step__link" onClick={() => update({ step: Math.min(state.step + 1, STEPS.length - 1) })}>
              Pular esta pergunta
            </button>
            <Link className="quiz-step__skip" to="/catalogo">Ver o catálogo</Link>
          </div>
        </div>
        <p className="quiz-step__progress" role="status" aria-live="polite">{`${state.step + 1} de ${STEPS.length}`}</p>
        <div className="quiz-step__bar" aria-hidden><span style={{ width: `${((state.step + 1) / STEPS.length) * 100}%` }} /></div>
        {resumed && state.step > 0 && (
          <p className="quiz-step__resume" role="status">Continuando de onde você parou. <button type="button" onClick={reset}>Começar do zero</button></p>
        )}
        <p className="quiz-step__eyebrow">{step.eyebrow}</p>
        <h1 id="quiz-step-title" className="quiz-step__title">{step.title}</h1>
        <p className="quiz-step__help">{step.help}</p>

        {currentOptions.length > 0 && (
          <ul className="quiz-step__options">
            {currentOptions.map((option) => {
              const selected = selectedValue === option.value;
              return (
                <li key={option.value}>
                  <button
                    type="button"
                    className={selected ? 'is-selected' : ''}
                    aria-pressed={selected}
                    onClick={() => answer(step.key, option.value)}
                  >
                    <strong>{option.label}</strong>
                    <span>{option.description}</span>
                    {selected && <Check aria-hidden />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {step.key === 'budget' && (
          <div className="quiz-step__field">
            <p className="quiz-step__hint" id="quiz-budget-scope-label">Esse valor é</p>
            <div className="quiz-step__scope" role="group" aria-labelledby="quiz-budget-scope-label">
              {BUDGET_SCOPE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={state.budgetScope === option.value ? 'is-selected' : ''}
                  aria-pressed={state.budgetScope === option.value}
                  onClick={() => chooseBudgetScope(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {encaixeDeVerba && (
              <p className="quiz-step__budget-fit" role="status" aria-live="polite">{encaixeDeVerba.mensagem}</p>
            )}
          </div>
        )}

        {step.key === 'deadline' && (
          <div className="quiz-step__field">
            <label htmlFor="quiz-deadline">Data pretendida (opcional)</label>
            <input
              id="quiz-deadline"
              type="date"
              value={state.deadline}
              onChange={(event) => update({ deadline: event.target.value })}
            />
            <div className="quiz-step__field-actions">
              <button type="button" className="quiz-step__primary" onClick={() => answer('deadline', state.deadline)}>
                Continuar <ArrowRight aria-hidden />
              </button>
              <button type="button" className="quiz-step__link" onClick={() => answer('deadline', '')}>Sem data</button>
            </div>
          </div>
        )}

        {step.key === 'name' && (
          <div className="quiz-step__field">
            <label htmlFor="quiz-name">Nome da campanha (opcional)</label>
            <input
              id="quiz-name"
              type="text"
              value={state.campaignName}
              maxLength={CAMPAIGN_NAME_LIMIT}
              enterKeyHint="done"
              onChange={(event) => update({ campaignName: cleanCampaignName(event.target.value) })}
            />
            <p className="quiz-step__hint">Em branco, a gente sugere um nome como “{campaignResult(state.selection).suggestedName}”.</p>
            <button type="button" className="quiz-step__primary quiz-step__primary--sticky" onClick={finish}>
              Ver o resultado <ArrowRight aria-hidden />
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

function formatDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return value;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}
