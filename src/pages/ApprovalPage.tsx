import { ArrowRight, Check, Copy, Link2, PackageOpen, Play, Printer, ShieldCheck, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { ReturnActions } from '../components/ReturnActions';
import { trackFunnelEvent } from '../lib/analytics';
import { isRoutePublished } from '../lib/featureFlags';
import {
  approvalReason,
  approvalSummary,
  approvalUrl,
  hasApprovalCover,
  readApprovalCover,
  readApprovalVersion,
  rememberApprovalVersion,
  requestApprovalCover,
} from '../lib/approval';
import { fetchProductsByIds } from '../lib/catalog';
import { readableMagazineAccent } from '../lib/magazineAccent';
import { linkBrand } from '../lib/sharedBrand';
import { useQuoteCart } from '../context/quoteCart';
import { replaceBrokenProductImage } from '../lib/images';
import { loadProductContent } from '../lib/productContent';
import {
  fetchPersistentSharedSelection,
  hydrateSharedSelectionDetails,
  isPersistentSharedSelectionToken,
  type SharedSelectionBranding,
} from '../lib/sharedSelection';
import { persistentSharedSelectionsEnabled } from '../lib/siteFeatureFlags';
import { usageIndex } from '../lib/usageIndex';
import { approvalUsageLine, approvalUsageSummary, type ApprovalUsageLine } from '../lib/approvalUsage';
import { approvalLeadTime, approvalLeadTimeSentence } from '../lib/approvalLeadTime';
import type { QuoteItem } from '../types';
import { approvalCardImage, kitBoxSocialImage } from '../../shared/socialImages';
import ApprovalPresentation from '../components/ApprovalPresentation';
import ApproveActions from '../components/approval/ApproveActions';
import ApprovalResponses from '../components/approval/ApprovalResponses';
import ApprovalPriceSum from '../components/approval/ApprovalPriceSum';
import '../components/approval/approve-actions.css';
import './approval.css';

type Phase = 'carregando' | 'pronto' | 'indisponivel' | 'erro';

/**
 * Z-206: página de aprovação de uma seleção compartilhada.
 *
 * Quem recebe o link precisa decidir em 30 segundos: o que é a campanha, para
 * que serve, quantas peças tem, quando precisa chegar e o que está sendo
 * aprovado. Depois disso, item a item, com a foto e o "por que" da curadoria.
 * Sem preço: valor só depois do briefing (ZD-03).
 */
export default function ApprovalPage() {
  const { token = '' } = useParams<{ token: string }>();
  const [params] = useSearchParams();
  const coverToken = params.get('c');
  const cover = useMemo(() => readApprovalCover(coverToken), [coverToken]);
  const [phase, setPhase] = useState<Phase>('carregando');
  const [items, setItems] = useState<QuoteItem[]>([]);
  // Z-211: prazo publicado vem do produto hidratado, junto do item.
  const [leadTimes, setLeadTimes] = useState<(number | null)[]>([]);
  const [unavailable, setUnavailable] = useState(0);
  // Z-243: marca que viaja no link (nome, acento e logo consentido).
  const [linkBranding, setLinkBranding] = useState<SharedSelectionBranding | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  // Z-210: motivo da cunhagem + indice de uso com fonte, por SKU.
  const [reasons, setReasons] = useState<Record<string, ApprovalUsageLine>>({});
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  // Z-208: quem monta a campanha vai mostrar na sala (ou na TV via celular).
  const [presenting, setPresenting] = useState(false);
  const cart = useQuoteCart();
  // Z-207: a capa ou a selecao guardada no carrinho ja preenchem nome e ideia.
  const [builder, setBuilder] = useState(() => ({
    open: false,
    name: (cover.name || cart.selectionTitle?.trim() || '').slice(0, 40),
    idea: (cover.idea || cart.selectionIdea?.trim() || '').slice(0, 140),
    author: cover.author || '',
    busy: false,
    error: '',
  }));
  const [localVersion, setLocalVersion] = useState(0);
  const liveRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!persistentSharedSelectionsEnabled || !isPersistentSharedSelectionToken(token)) {
      setPhase('indisponivel');
      return;
    }
    let active = true;
    const controller = new AbortController();
    setPhase('carregando');
    void fetchPersistentSharedSelection(token)
      .then(async (selection) => {
        if (!active) return;
        if (!selection || !selection.items.length) {
          setPhase('indisponivel');
          return;
        }
        const products = await fetchProductsByIds(selection.items.map((item) => item.id), controller.signal, selection.items.length);
        if (!active || controller.signal.aborted) return;
        const hydration = hydrateSharedSelectionDetails(selection.items, products);
        setItems(hydration.items);
        setLeadTimes(products.map((product) => product.leadTimeDays));
        setLinkBranding(selection.branding ?? null);
        setLogoUrl(selection.logoUrl ?? null);
        setUnavailable(hydration.unavailableProductReferences.length + hydration.unavailableVariantReferences.length);
        setPhase('pronto');
      })
      .catch(() => { if (active && !controller.signal.aborted) setPhase('erro'); });
    return () => { active = false; controller.abort(); };
  }, [token]);

  useEffect(() => {
    if (phase !== 'pronto' || !items.length) return;
    let active = true;
    const skus = [...new Set(items.map((item) => item.sku))].slice(0, 50);
    void Promise.all(skus.map(async (sku) => [sku, await loadProductContent(sku)] as const))
      .then((entries) => {
        if (!active) return;
        const next: Record<string, ApprovalUsageLine> = {};
        for (const [sku, content] of entries) {
          const indice = usageIndex(content);
          const line = approvalUsageLine(indice, approvalReason(indice?.porque));
          if (line) next[sku] = line;
        }
        setReasons(next);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [items, phase]);

  // S03: quem montou vê a versão guardada no próprio navegador; o link aberto
  // por outra pessoa mostra a versão que veio na capa.
  useEffect(() => {
    if (!token) return;
    setLocalVersion(Math.max(readApprovalVersion(token), cover.version));
  }, [cover.version, token]);

  useEffect(() => {
    if (phase !== 'pronto') return;
    // Z-229: com o token da capa (`?c=`) quem abre recebeu o link; sem ele, é quem montou.
    trackFunnelEvent('approval_open', { item_count: items.length, origem: coverToken ? 'link' : 'propria' });
  }, [cover, coverToken, items.length, phase]);

  useEffect(() => {
    if (presenting) trackFunnelEvent('approval_present', { item_count: items.length });
  }, [items.length, presenting]);

  const summary = approvalSummary(items, cover);
  // Z-210: uma frase sobre uso com a fonte, sem elogio automatico.
  const usageFrase = approvalUsageSummary(Object.values(reasons).map((line) => line.valor));
  // Z-211: prazo só existe quando a seleção publica lead_time_days.
  const lead = useMemo(
    () => approvalLeadTime(leadTimes.map((leadTimeDays) => ({ leadTimeDays })), cover.deadline),
    [leadTimes, cover.deadline],
  );
  const leadFrase = approvalLeadTimeSentence(lead);

  async function copyApprovalLink() {
    const url = new URL(approvalUrl(token, coverToken), window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(url);
      setCopyState('copied');
      trackFunnelEvent('approval_share', { acao: 'copiar' });
    } catch {
      setCopyState('error');
    }
    window.setTimeout(() => setCopyState('idle'), 4000);
  }

  async function submitBuilder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = builder.name.trim();
    if (!name) {
      setBuilder((state) => ({ ...state, error: 'Dê um nome para a campanha.' }));
      return;
    }
    setBuilder((state) => ({ ...state, busy: true, error: '' }));
    const version = Math.max(readApprovalVersion(token), cover.version) + 1;
    const signed = await requestApprovalCover({ name, idea: builder.idea.trim(), author: builder.author.trim(), version });
    if (!signed) {
      setBuilder((state) => ({ ...state, busy: false, error: 'Não deu para gerar o resumo agora. Tente de novo em instantes.' }));
      return;
    }
    rememberApprovalVersion(token, version);
    window.location.assign(approvalUrl(token, signed));
  }

  // Sem a flag do Modo escolha, /escolher não existe: a saída vai para o montador de kit.
  const montarHref = isRoutePublished('/escolher') ? '/escolher' : '/montar-kit';

  if (phase === 'carregando') {
    return (
      <div className="approval-state container" role="status">
        <Seo title="Preparando a aprovação" path="/aprovar" noIndex />
        <PackageOpen size={42} />
        <p>Carregando a campanha…</p>
      </div>
    );
  }

  if (phase === 'indisponivel' || phase === 'erro') {
    const terminal = phase === 'indisponivel';
    return (
      <div className="approval-state container" role="alert">
        <Seo title="Campanha não encontrada" path="/aprovar" noIndex />
        <PackageOpen size={42} />
        <span>{terminal ? 'LINK EXPIRADO OU REVOGADO' : 'NÃO DEU PARA ABRIR AGORA'}</span>
        <h1>{terminal ? 'Esta campanha não está mais disponível.' : 'Tente de novo em instantes.'}</h1>
        <p>{terminal
          ? 'Peça um novo link de aprovação a quem montou a campanha, ou monte a sua do zero.'
          : 'A seleção não respondeu desta vez. O link continua válido.'}</p>
        {terminal
          ? <Link className="button button--dark" to={montarHref}>Montar a minha campanha</Link>
          : <button className="button button--dark" type="button" onClick={() => window.location.reload()}>Tentar novamente</button>}
        <ReturnActions fallbackTo={montarHref} fallbackLabel="Montar a minha campanha" backLabel="Voltar à página anterior" />
      </div>
    );
  }

  const brand = linkBrand(linkBranding, logoUrl);
  const brandAccent = readableMagazineAccent(brand?.accent);

  return (
    <>
      <Seo
        title={cover.name ? `${cover.name} | Aprovação` : 'Aprovação de campanha'}
        description={cover.idea || 'Confira e aprove a campanha montada para o seu time.'}
        image={items.length ? kitBoxSocialImage : approvalCardImage(coverToken)}
        path="/aprovar"
        noIndex
      />
      <header
        className={brandAccent ? 'approval-hero approval-hero--brand' : 'approval-hero'}
        style={brandAccent ? ({ '--approval-brand': brandAccent } as CSSProperties) : undefined}
      >
        <div className="container">
          {brand ? (
            <div className="approval-hero__brand">
              {brand.logoUrl ? (
                <img
                  className="approval-hero__logo"
                  src={brand.logoUrl}
                  alt={brand.name ? `Logotipo de ${brand.name}` : 'Logotipo da marca'}
                  decoding="async"
                  onError={(event) => { event.currentTarget.style.display = 'none'; }}
                />
              ) : null}
              {brand.name ? <span className="approval-hero__brand-name">{brand.name}</span> : null}
            </div>
          ) : null}
          <span className="section-kicker">Para aprovar</span>
          <h1>{cover.name || 'Campanha para o seu time'}</h1>
          {cover.idea ? <p className="approval-hero__idea">“{cover.idea}”</p> : null}
          <ul className="approval-hero__facts">
            <li><strong>{summary.units.toLocaleString('pt-BR')}</strong> {summary.units === 1 ? 'peça' : 'peças'} em {summary.items} {summary.items === 1 ? 'item' : 'itens'}</li>
            {summary.kits ? <li><strong>{summary.kits}</strong> {summary.kits === 1 ? 'kit montado' : 'kits montados'}</li> : null}
            {summary.deadlineLabel ? <li>Prazo pretendido: <strong>{summary.deadlineLabel}</strong></li> : null}
            {leadFrase ? <li className={lead?.apertado ? 'approval-hero__lead approval-hero__lead--tight' : 'approval-hero__lead'}>{leadFrase}</li> : null}
            {cover.author ? <li>Montado por <strong>{cover.author}</strong></li> : null}
            {localVersion ? (
              <li>
                Versão <strong>{localVersion}</strong>{summary.issuedLabel ? ` · gerada em ${summary.issuedLabel}` : ''}
              </li>
            ) : null}
          </ul>
          <div className="approval-hero__actions">
            <button className="button button--light" type="button" onClick={() => void copyApprovalLink()}>
              {copyState === 'copied' ? <Check size={18} /> : <Copy size={18} />}
              {copyState === 'copied' ? 'Link copiado' : copyState === 'error' ? 'Copie da barra de endereço' : 'Copiar link de aprovação'}
            </button>
            <button className="button button--light" type="button" onClick={() => setPresenting(true)}><Play size={17} /> Apresentar</button>
            <a className="button button--ghost-light" href={coverToken ? `${approvalUrl(token)}/imprimir?c=${encodeURIComponent(coverToken)}` : `${approvalUrl(token)}/imprimir`} target="_blank" rel="noopener noreferrer"><Printer size={17} /> Versão para imprimir</a>
            <Link className="button button--ghost-light" to={`/selecoes/compartilhada?s=${encodeURIComponent(token)}${coverToken ? `&c=${encodeURIComponent(coverToken)}` : ''}`}><Link2 size={17} /> Ver a seleção completa</Link>
          </div>
          <span ref={liveRef} className="sr-only" role="status" aria-live="polite">{copyState === 'copied' ? 'Link copiado.' : ''}</span>
        </div>
      </header>

      <section className="section approval">
        <div className="container">
          <aside className="approval__brief">
            <ShieldCheck size={19} />
            <p>
              <strong>O que está sendo aprovado:</strong> as referências e as quantidades desta campanha.
              Preço, prazo de produção e personalização são confirmados no briefing — nada aqui é cobrança.
            </p>
          </aside>
          {!hasApprovalCover(cover) && (
            <section className="approval__builder" aria-labelledby="approval-builder-title">
              <h2 id="approval-builder-title"><Sparkles size={18} /> Deixe esta campanha apresentável</h2>
              <p>De um nome à campanha e explique em uma frase por que ela faz sentido. Quem recebe entende em 30 segundos e o link já sai pronto para aprovação.</p>
              {builder.open || builder.busy ? (
                <form onSubmit={(event) => void submitBuilder(event)}>
                  <label>Nome da campanha
                    <input value={builder.name} maxLength={40} required onChange={(event) => setBuilder((state) => ({ ...state, name: event.target.value }))} placeholder="Ex.: Kit boas-vindas 2027" />
                  </label>
                  <label>A ideia em uma frase
                    <input value={builder.idea} maxLength={140} onChange={(event) => setBuilder((state) => ({ ...state, idea: event.target.value }))} placeholder="Ex.: Algo útil no primeiro dia e que fique na mesa o ano todo." />
                  </label>
                  <label>Seu primeiro nome (opcional)
                    <input value={builder.author} maxLength={24} onChange={(event) => setBuilder((state) => ({ ...state, author: event.target.value }))} placeholder="Ex.: Marina" />
                  </label>
                  {builder.error ? <p className="approval__builder-error" role="alert">{builder.error}</p> : null}
                  <button className="button button--green" type="submit" disabled={builder.busy}>{builder.busy ? 'Gerando…' : 'Gerar link de aprovação'}</button>
                </form>
              ) : (
                <button className="button button--dark" type="button" onClick={() => setBuilder((state) => ({ ...state, open: true }))}>Preparar a capa</button>
              )}
            </section>
          )}
          {unavailable > 0 && (
            <aside className="approval__brief approval__brief--warning" role="alert">
              <PackageOpen size={19} />
              <p>{unavailable === 1 ? 'Uma referência não está mais publicada' : `${unavailable} referências não estão mais publicadas`}. A aprovação vale para o que aparece abaixo.</p>
            </aside>
          )}
          <ol className="approval__list">
            {items.map((item, index) => (
              <li key={item.key} className="approval__item">
                <span className="approval__index">{String(index + 1).padStart(2, '0')}</span>
                <img src={item.imageUrl} alt="" width="220" height="220" loading="lazy" referrerPolicy="no-referrer" onError={replaceBrokenProductImage} />
                <div className="approval__copy">
                  <p className="approval__sku">{item.sku}</p>
                  <h2>{item.name}</h2>
                  {item.colorName && <p className="approval__meta">Cor: {item.colorName}</p>}
                  {item.kitGroupId && <p className="approval__meta">{item.kitName} · {item.kitQuantity} kits × {item.unitsPerKit} un.</p>}
                  {reasons[item.sku]?.motivo ? <p className="approval__why"><strong>Por que:</strong> {reasons[item.sku]?.motivo}</p> : null}
                  {reasons[item.sku]?.rotulo ? (
                    <p className="approval__usage">
                      <span>{reasons[item.sku]?.rotulo}</span>
                      <small>{reasons[item.sku]?.fonte}</small>
                    </p>
                  ) : null}
                  <Link to={`/produto/${item.slug}`} className="approval__link">Ver o produto <ArrowRight size={15} /></Link>
                </div>
                <strong className="approval__quantity">{item.quantity.toLocaleString('pt-BR')}<small> un.</small></strong>
              </li>
            ))}
          </ol>
          {usageFrase ? (
            <p className="approval__usage-summary">
              {usageFrase} <span className="approval__usage-source">— índice de uso: como o conteúdo de cada peça declara o tempo de uso</span>
            </p>
          ) : null}
          {hasApprovalCover(cover) && items.length ? (
            <ApproveActions
              className="approval__decide"
              campaignName={cover.name || 'a campanha'}
              items={items.map((item) => ({ name: item.name, quantity: item.quantity }))}
              selection={items}
              token={token}
              link={typeof window !== 'undefined' ? window.location.href : null}
            />
          ) : null}
          <ApprovalPriceSum items={items.map((item) => ({ sku: item.sku, name: item.name, quantity: item.quantity }))} />
          <ApprovalResponses token={token} />
          <aside className="approval__cta">
            <div>
              <h2>Gostou do caminho?</h2>
              <p>Monte a campanha do seu time: em poucos minutos você tem uma direção para levar à diretoria.</p>
            </div>
            <div className="approval__cta-actions">
              {items.length ? <button className="button button--light" type="button" onClick={() => setPresenting(true)}><Play size={17} /> Apresentar na sala</button> : null}
              <Link className="button button--green" to={montarHref}>Montar a minha campanha <ArrowRight size={17} /></Link>
            </div>
          </aside>
        </div>
      </section>
      {presenting && items.length ? (
        <ApprovalPresentation
          title={cover.name || 'Campanha para o seu time'}
          idea={cover.idea}
          author={cover.author}
          version={localVersion}
          items={items}
          reasons={reasons}
          summary={summary}
          onClose={() => setPresenting(false)}
        />
      ) : null}
    </>
  );
}
