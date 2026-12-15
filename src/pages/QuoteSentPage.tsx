import { CheckCircle2, Clock3, Mail, MessageCircle, Minus } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { trackFunnelEvent } from '../lib/analytics';
import { confirmationDeliveryLabel, quoteAnalysisPromise, quoteConfirmationTitle, type ConfirmationDeliveryStatus } from '../lib/quoteConfirmation';
import { clearQuoteReceipt, loadQuoteReceipt, receiptPath, saveQuoteReceipt } from '../lib/quoteReceipt';
import { useInitialSuccessScroll } from '../lib/useInitialSuccessScroll';

function ConfirmationStatusIcon({ status }: { status: ConfirmationDeliveryStatus }) {
  if (status === 'sent') return <CheckCircle2 size={18} aria-hidden="true" />;
  if (status === 'pending') return <Clock3 size={18} className="sp-confirm__pending" aria-hidden="true" />;
  return <Minus size={18} className="sp-confirm__pending" aria-hidden="true" />;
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
  useInitialSuccessScroll(Boolean(confirmed), titleRef);

  function answerFeedback(answer: 'sim' | 'parcial' | 'nao' | 'recusado') {
    if (!confirmed) return;
    saveQuoteReceipt({ ...confirmed, feedback: answer });
    setStoredFeedback(answer);
    if (answer === 'recusado') trackFunnelEvent('feedback_declined', { scope: 'envio', has_campaign: confirmed.hasCampaign });
    else trackFunnelEvent('feedback_answered', { scope: 'envio', answer, has_campaign: confirmed.hasCampaign });
    window.requestAnimationFrame(() => feedbackReplyRef.current?.focus());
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

        {confirmed.assets && <div className={`sp-asset ${confirmed.assets.status === 'pending' ? 'sp-asset--warning' : ''}`} role={confirmed.assets.status === 'pending' ? 'alert' : 'status'}><strong>{confirmed.assets.status === 'attached' ? 'Arquivos protegidos vinculados' : 'Briefing recebido; vínculo dos arquivos pendente'}</strong><span>{confirmed.assets.status === 'attached' ? `${confirmed.assets.count} ${confirmed.assets.count === 1 ? 'arquivo acompanha' : 'arquivos acompanham'} este briefing.` : 'Os arquivos continuam privados na sua conta. Abra a solicitação no histórico para vinculá-los novamente sem reenviar o briefing.'}</span></div>}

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
