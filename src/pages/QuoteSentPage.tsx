import { CheckCircle2, Clock3, Mail, MessageCircle, Minus } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { useCustomerAuth } from '../context/customerAuth';
import { trackFunnelEvent } from '../lib/analytics';
import { attachMyBriefingAssetsToQuote } from '../lib/briefingAssets';
import { confirmationDeliveryLabel, quoteAnalysisPromise, quoteConfirmationTitle, type ConfirmationDeliveryStatus } from '../lib/quoteConfirmation';
import { clearQuoteReceipt, loadQuoteReceipt, receiptPath, saveQuoteReceipt, type QuoteReceipt } from '../lib/quoteReceipt';
import { useInitialSuccessScroll } from '../lib/useInitialSuccessScroll';

function ConfirmationStatusIcon({ status }: { status: ConfirmationDeliveryStatus }) {
  if (status === 'sent') return <CheckCircle2 size={18} aria-hidden="true" />;
  if (status === 'pending') return <Clock3 size={18} className="sp-confirm__pending" aria-hidden="true" />;
  return <Minus size={18} className="sp-confirm__pending" aria-hidden="true" />;
}

/** NV-099: o aviso de vínculo pendente só promete o que a tela entrega. Com os
 * ids no recibo e sessão aberta, a nova tentativa acontece aqui mesmo; sem
 * sessão, o caminho é entrar (o botão da conta já fica logo abaixo); sem os ids
 * — recibo antigo —, o aviso não promete ação nenhuma. */
function assetRetryCopy(hasIds: boolean, signedIn: boolean): string {
  if (hasIds && signedIn) return 'Os arquivos continuam privados na sua conta. Tente vinculá-los novamente sem reenviar o briefing.';
  if (hasIds) return 'Os arquivos continuam privados na sua conta. Entre com o mesmo e-mail do briefing para vinculá-los sem reenviar nada.';
  return 'Os arquivos continuam privados na sua conta e o briefing foi recebido do mesmo jeito.';
}

/** N-014: a confirmação do briefing tem endereço próprio e lê o recibo gravado no
 * armazenamento da sessão, então recarregar a página não apaga o protocolo. */
export default function QuoteSentPage() {
  const { protocol = '' } = useParams();
  const navigate = useNavigate();
  const [receipt] = useState(loadQuoteReceipt);
  const feedbackReplyRef = useRef<HTMLParagraphElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const confirmed = receipt && receipt.protocol === protocol ? receipt : null;
  const [storedFeedback, setStoredFeedback] = useState(() => confirmed?.feedback ?? null);
  const auth = useCustomerAuth();
  // NV-099: o vínculo do arquivo pode mudar depois do primeiro render, então o
  // estado do anexo sai do recibo e passa a viver aqui.
  const [assets, setAssets] = useState<QuoteReceipt['assets']>(() => confirmed?.assets);
  const [retryState, setRetryState] = useState<'idle' | 'running' | 'failed'>('idle');
  useInitialSuccessScroll(Boolean(confirmed), titleRef);

  function answerFeedback(answer: 'sim' | 'parcial' | 'nao' | 'recusado') {
    if (!confirmed) return;
    // `confirmed` é o retrato do primeiro render: sem reaproveitar o estado
    // atual do anexo, responder ao feedback desfaria um vínculo recém-feito.
    saveQuoteReceipt({ ...confirmed, assets, feedback: answer });
    setStoredFeedback(answer);
    if (answer === 'recusado') trackFunnelEvent('feedback_declined', { scope: 'envio', has_campaign: confirmed.hasCampaign });
    else trackFunnelEvent('feedback_answered', { scope: 'envio', answer, has_campaign: confirmed.hasCampaign });
    window.requestAnimationFrame(() => feedbackReplyRef.current?.focus());
  }

  /** NV-099: nova tentativa de vincular o arquivo privado já enviado, sem
   * reenviar o briefing — o orçamento já existe e não pode ser duplicado. */
  async function retryAssetAttachment() {
    const ids = assets?.ids ?? [];
    if (!confirmed || assets?.status !== 'pending' || !ids.length || retryState === 'running') return;
    setRetryState('running');
    try {
      await auth.claimHistory();
      const count = await attachMyBriefingAssetsToQuote(confirmed.protocol, ids);
      const attached = { status: 'attached' as const, count };
      setAssets(attached);
      setRetryState('idle');
      saveQuoteReceipt({ ...confirmed, assets: attached, feedback: storedFeedback });
    } catch {
      // D29: a falha vira recado em linguagem comum; o arquivo segue privado na
      // conta e o briefing continua recebido.
      setRetryState('failed');
    }
  }

  if (!confirmed) {
    return (
      <div className="success-page container">
        <Seo title="Confirmação do briefing" path={protocol ? receiptPath(protocol) : '/orcamento/enviado'} noIndex />
        <div className="sp-panel">
          <span className="section-kicker">Briefing enviado</span>
          <h1>Esta confirmação já saiu daqui.</h1>
          <p>O recibo fica guardado neste navegador durante a sessão. Para ver o protocolo e o andamento, abra o histórico da sua conta.</p>
          <div className="success-page__actions">
            <Link className="button button--green" to="/entrar?next=/minha-conta">Acompanhar meus briefings e orçamentos</Link>
            <button type="button" className="button button--outline" onClick={() => { clearQuoteReceipt(); void navigate('/orcamento', { replace: true }); }}>Enviar outra seleção</button>
            <Link className="button button--outline" to="/catalogo">Voltar ao catálogo</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="success-page container">
      <Seo title="Briefing enviado" path={receiptPath(confirmed.protocol)} noIndex />
      <div className="sp-panel">
        <span className="success-page__icon"><CheckCircle2 size={42} /></span>
        <span className="section-kicker">Briefing enviado</span>
        <h1 ref={titleRef} tabIndex={-1}>{quoteConfirmationTitle(confirmed.contactName, confirmed.itemCount)}</h1>
        <p>{quoteAnalysisPromise(confirmed.confirmations)}</p>
        <span className="success-page__protocol">Protocolo: {confirmed.protocol}</span>

        <section className="sp-next" aria-labelledby="success-next-title">
          <h2 id="success-next-title">O que acontece agora</h2>
          <ol>
            <li><span>1</span><div><strong>Analisamos sua seleção</strong><small>Entendemos referências, quantidades e contexto.</small></div></li>
            <li><span>2</span><div><strong>Confirmamos os detalhes</strong><small>Alinhamos personalização, prazo e possibilidades.</small></div></li>
            <li><span>3</span><div><strong>Preparamos seu orçamento</strong><small>Você recebe o orçamento com valores e prazo.</small></div></li>
          </ol>
        </section>

        {/* Estas linhas espelham apenas o estado devolvido pela API; não
        prometem uma cópia integral do briefing nem antecipam um envio. */}
        {confirmed.confirmations && (
          <section className="sp-confirm" aria-labelledby="success-confirmations-title" role="status">
            <h2 id="success-confirmations-title">Confirmações</h2>
            <div><Mail size={19} aria-hidden="true" /><span><strong>E-mail</strong><small>{confirmationDeliveryLabel(confirmed.confirmations.email)}</small></span><ConfirmationStatusIcon status={confirmed.confirmations.email} /></div>
            <div><MessageCircle size={19} aria-hidden="true" /><span><strong>WhatsApp</strong><small>{confirmationDeliveryLabel(confirmed.confirmations.whatsapp)}</small></span><ConfirmationStatusIcon status={confirmed.confirmations.whatsapp} /></div>
          </section>
        )}

        {assets && <div className={`sp-asset ${assets.status === 'pending' ? 'sp-asset--warning' : ''}`} role={assets.status === 'pending' ? 'alert' : 'status'}>
          <strong>{assets.status === 'attached' ? 'Arquivos protegidos vinculados' : 'Briefing recebido; vínculo dos arquivos pendente'}</strong>
          <span>{assets.status === 'attached'
            ? `${assets.count} ${assets.count === 1 ? 'arquivo acompanha' : 'arquivos acompanham'} este briefing.`
            : assetRetryCopy(Boolean(assets.ids?.length), Boolean(auth.user))}</span>
          {assets.status === 'pending' && Boolean(assets.ids?.length) && Boolean(auth.user) && (
            <button type="button" className="text-button" onClick={() => void retryAssetAttachment()} disabled={retryState === 'running'}>
              {retryState === 'running' ? 'Vinculando…' : 'Tentar vincular novamente'}
            </button>
          )}
          {retryState === 'failed' && <span role="alert">Ainda não deu certo. O briefing segue recebido e o arquivo continua privado na sua conta — dá para tentar de novo em instantes.</span>}
        </div>}

        <div className="success-page__actions">
          <Link className="button button--green" to="/entrar?next=/minha-conta">Acompanhar meus briefings e orçamentos</Link>
          <Link className="button button--outline" to="/catalogo">Voltar ao catálogo</Link>
        </div>
        <p className="success-page__account-note">Entre com o mesmo e-mail informado no briefing para ver este envio no seu histórico.</p>

        <section className="sp-feedback" aria-labelledby="success-feedback-title">
          {storedFeedback ? (
            <p className="sp-feedback__thanks" role="status" tabIndex={-1} ref={feedbackReplyRef}>
              {storedFeedback === 'recusado'
                ? 'Sem problema — nada muda no seu atendimento.'
                : 'Obrigado. Sua resposta ajuda a melhorar a clareza do próximo briefing.'}
            </p>
          ) : (
            <>
              <h2 id="success-feedback-title">O envio ficou claro?</h2>
              <p>Uma resposta rápida e opcional. Recusar não altera o atendimento.</p>
              <div className="sp-feedback__options">
                <button type="button" className="button button--outline button--compact" onClick={() => answerFeedback('sim')}>Ficou claro</button>
                <button type="button" className="button button--outline button--compact" onClick={() => answerFeedback('parcial')}>Ficou mais ou menos</button>
                <button type="button" className="button button--outline button--compact" onClick={() => answerFeedback('nao')}>Não ficou claro</button>
                <button type="button" className="text-button" onClick={() => answerFeedback('recusado')}>Prefiro não responder</button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
