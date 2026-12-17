import { ArrowLeft, ArrowRight, BookOpen, Check, Download, RotateCcw, Share2, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { publicPageMeta } from '../../shared/pageMeta';
import { InternalBreadcrumbs } from '../components/InternalBreadcrumbs';
import { Seo } from '../components/Seo';
import { ShareResult } from '../components/quiz/ShareResult';
import { useQuoteCart } from '../context/quoteCart';
import { positionBand, trackFunnelEvent } from '../lib/analytics';
import { loadQuoteDraft, saveQuoteDraft } from '../lib/quoteDraft';
import {
  buildCampaignCatalogUrl,
  campaignBriefFromSelection,
  CAMPAIGN_AUDIENCES,
  CAMPAIGN_MOODS,
  CAMPAIGN_MOMENTS,
  CAMPAIGN_SCALES,
  type CampaignSelection,
} from '../lib/campaignPresets';
import { CAMPAIGN_NAME_LIMIT, campaignResult, cleanCampaignName } from '../lib/campaignResult';
import { buildCampaignCard, campaignCardFileName } from '../lib/campaignShareCard';
import { publicSiteOrigin } from '../lib/siteOrigin';
import { withShareOrigin } from '../lib/shareLanding';
import { campaignStoriesSocialImage } from '../../shared/socialImages';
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
  step: number;
  done: boolean;
}

const EMPTY_STATE: QuizState = { selection: {}, deadline: '', campaignName: '', step: 0, done: false };

type StepKey = keyof CampaignSelection | 'deadline' | 'name';

interface QuizStep {
  key: StepKey;
  eyebrow: string;
  title: string;
  help: string;
  options: ReadonlyArray<{ value: string; label: string; description: string }>;
}

/** Z-089: seis perguntas, uma por tela; as quatro do briefing mais prazo e nome (Z-088, C04). */
const STEPS: readonly QuizStep[] = [
  { key: 'moment', eyebrow: '01 / MOMENTO', title: 'O que está acontecendo?', help: 'Um toque responde. Dá para voltar e trocar depois.', options: CAMPAIGN_MOMENTS },
  { key: 'audience', eyebrow: '02 / PESSOAS', title: 'Quem precisa ser encantado?', help: 'Escolha quem vai receber; o resto a gente ajusta junto.', options: CAMPAIGN_AUDIENCES },
  { key: 'scale', eyebrow: '03 / ESCALA', title: 'Quantas pessoas, aproximadamente?', help: 'Faixa aproximada basta — não trava nenhum orçamento.', options: CAMPAIGN_SCALES },
  { key: 'mood', eyebrow: '04 / CLIMA', title: 'Que sensação a escolha deve passar?', help: 'O clima guia material, cor e acabamento.', options: CAMPAIGN_MOODS },
  { key: 'deadline', eyebrow: '05 / PRAZO', title: 'Tem data em mente?', help: 'Sem data também vale: o time sugere um caminho com folga.', options: [] },
  { key: 'name', eyebrow: '06 / NOME', title: 'Como você chama esta campanha?', help: 'O nome aparece no resultado e no cartão que você compartilha.', options: [] },
];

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
  const [state, setState] = useState<QuizState>(readState);
  const [resumed, setResumed] = useState(() => {
    const saved = readState();
    return !saved.done && (saved.step > 0 || Boolean(saved.deadline) || Boolean(saved.campaignName));
  });
  const [openingMagazine, setOpeningMagazine] = useState(false);
  const [magazineStatus, setMagazineStatus] = useState('');
  // Z-094: link do resultado (seleção persistente), cartão e aviso de cópia.
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [savingCard, setSavingCard] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [shareStatus, setShareStatus] = useState('');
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

  useEffect(() => {
    if (state.done) document.title = `${result.name} · ${publicPageMeta.quiz.title}`;
  }, [state.done, result.name]);

  function answer(key: StepKey, value: string) {
    trackFunnelEvent('quiz_step', { posicao_faixa: positionBand(state.step + 1) });
    if (key === 'deadline') {
      update({ deadline: value, step: Math.min(state.step + 1, STEPS.length - 1) });
      return;
    }
    if (key === 'name') return;
    update({ selection: { ...state.selection, [key]: value }, step: Math.min(state.step + 1, STEPS.length - 1) });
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

  // Z-094: o link do resultado e a mesma selecao persistente da revista; o
  // cache evita criar link novo a cada clique.
  async function ensureShareUrl(): Promise<string | null> {
    if (shareUrl) return shareUrl;
    const suggested = products.data.products;
    if (!suggested.length) {
      setShareStatus('Sem produtos para montar o link agora. Tente de novo em instantes.');
      return null;
    }
    if (suggested.length > MAX_SHARED_SELECTION_ITEMS) {
      setShareStatus(`O link aceita até ${MAX_SHARED_SELECTION_ITEMS} itens.`);
      return null;
    }
    try {
      const persistent = await createPersistentSharedSelection(previewItemsFromProducts(suggested));
      setShareUrl(persistent.url);
      return persistent.url;
    } catch {
      setShareStatus('Não foi possível gerar o link agora. Tente de novo.');
      return null;
    }
  }

  async function shareResult() {
    if (sharing) return;
    setSharing(true);
    setShareStatus('Preparando o link.');
    try {
      const url = await ensureShareUrl();
      if (!url) return;
      const tracked = withShareOrigin(url, 'quiz');
      const title = result.name;
      const text = `Montei "${title}" no quiz da Promo Brindes. Dá uma olhada:`;
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share({ title, text, url: tracked });
          trackFunnelEvent('quiz_share', { mode: 'native' });
          setShareStatus('Link enviado.');
          return;
        } catch (error) {
          // Cancelou: nada aconteceu, e o link já existe para copiar depois.
          if ((error as { name?: string }).name === 'AbortError') {
            setShareStatus('');
            return;
          }
        }
      }
      await navigator.clipboard.writeText(tracked);
      trackFunnelEvent('quiz_share', { mode: 'copy' });
      setLinkCopied(true);
      setShareStatus('Link copiado — cole no WhatsApp ou no e-mail do time.');
    } catch {
      setShareStatus('Não consegui copiar. O link pode ser aberto pelo botão ao lado.');
    } finally {
      setSharing(false);
    }
  }

  // Z-094: cartao do resultado em 1080x1920 (story), sem preco (D16).
  async function downloadCard() {
    if (savingCard) return;
    setSavingCard(true);
    setShareStatus('Preparando o cartão.');
    try {
      const url = shareUrl;
      const blob = await buildCampaignCard({
        name: result.name,
        chips: [
          result.momentLabel,
          result.audienceLabel,
          result.scaleLabel ? `${result.scaleLabel} pessoas` : undefined,
          result.moodLabel,
          state.deadline ? `Data: ${formatDate(state.deadline)}` : '',
        ],
        mechanics: [...result.mechanics],
        url,
        siteOrigin: publicSiteOrigin(),
      }, 'story');
      const href = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = href;
      link.download = campaignCardFileName(result.name, 'story');
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(href);
      setShareStatus('Cartão salvo — pronto para o story.');
    } catch {
      // Z-092: sem canvas (WebView antigo, memoria curta) abre a capa vertical
      // publicada em vez de deixar a pessoa sem cartao.
      setShareStatus('Abrindo a capa em tamanho de story.');
      window.open(campaignStoriesSocialImage, '_blank', 'noopener');
    } finally {
      setSavingCard(false);
    }
  }

  // Z-094: copiar o link que o aparelho nao conseguiu abrir no menu nativo.
  async function copyResultLink() {
    const url = await ensureShareUrl();
    if (!url) return;
    try {
      await navigator.clipboard.writeText(withShareOrigin(url, 'quiz'));
      trackFunnelEvent('quiz_share', { mode: 'copy' });
      setLinkCopied(true);
      setShareStatus('Link copiado — cole no WhatsApp ou no e-mail do time.');
    } catch {
      setShareStatus('Não consegui copiar. O link está no botão "Abrir o link do resultado".');
    }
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
            <Link
              className="quiz-actions__secondary"
              to={ideaPathFromCampaign(state.selection, 'quiz')}
              onClick={() => trackFunnelEvent('quiz_to_ideas', { result_count: result.skus.length })}
            >
              <Sparkles aria-hidden /> Quero caminhos de campanha
            </Link>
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
            {/* Z-094: o cartão sai sempre; o link depende da seleção persistente. */}
            <button
              type="button"
              className="quiz-actions__secondary"
              onClick={() => void downloadCard()}
              disabled={savingCard}
            >
              <Download aria-hidden /> {savingCard ? 'Gerando o cartão…' : 'Baixar cartão'}
            </button>
            {persistentSharedSelectionsEnabled && products.data.products.length > 0 && (
              <>
                <button
                  type="button"
                  className="quiz-actions__secondary"
                  onClick={() => void shareResult()}
                  disabled={sharing}
                >
                  <Share2 aria-hidden /> {sharing ? 'Preparando o link…' : 'Mandar para o time'}
                </button>
                <button type="button" className="quiz-actions__secondary" onClick={() => void copyResultLink()}>
                  {linkCopied ? 'Link copiado' : 'Copiar link'}
                </button>
              </>
            )}
            {shareUrl && (
              <a className="quiz-actions__secondary" href={shareUrl} target="_blank" rel="noreferrer">
                Abrir o link do resultado
              </a>
            )}
            <button type="button" className="quiz-actions__link" onClick={reset}>
              <RotateCcw aria-hidden /> Refazer o quiz
            </button>
            <span className="sr-only" role="status" aria-live="polite">{magazineStatus}</span>
            <span className="sr-only" role="status" aria-live="polite">{shareStatus}</span>
          </div>

          <ShareResult
            name={state.campaignName}
            suggestedName={result.suggestedName}
            labels={[
              result.momentLabel,
              result.audienceLabel,
              result.scaleLabel && `${result.scaleLabel} pessoas`,
              result.moodLabel,
              state.deadline && formatDate(state.deadline),
            ].filter((label): label is string => Boolean(label))}
            skus={result.skus}
            deadline={state.deadline}
            onNameChange={(value) => update({ campaignName: cleanCampaignName(value) })}
          />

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

  const currentOptions = step.options;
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
              const selected = step.key !== 'deadline' && step.key !== 'name' && state.selection[step.key] === option.value;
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
