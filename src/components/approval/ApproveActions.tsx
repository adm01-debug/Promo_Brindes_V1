/**
 * Z-213: quem recebe o link diz "aprovo" ou "pedir ajuste" pelo WhatsApp, sem
 * conta e sem gravar nada (D17). Sem WhatsApp no aparelho, a mesma mensagem vai
 * para a area de transferencia (G23).
 */
import { Check, Copy, MessageCircle, PencilLine, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuoteCart } from '../../context/quoteCart';
import { trackFunnelEvent } from '../../lib/analytics';
import { celebrate } from '../../lib/celebration';
import { APPROVAL_MERGE_LABEL, APPROVAL_REQUEST_LABEL } from '../../lib/approvalRequest';
import { approvalMarkMessage, approvalWhatsAppHref, type ApprovalMarkAction } from '../../lib/approvalMark';
import { mergeSelectionItems } from '../../lib/handoffLink';
import { recordApprovalResponse } from '../../lib/approvalResponse';
import { approvalResponseLabel, type ApprovalResponseAction } from '../../lib/approvalResponses';
import type { QuoteItem } from '../../types';

interface ApproveActionsProps {
  campaignName: string;
  items: ReadonlyArray<{ name: string; quantity: number }>;
  link?: string | null;
  /** Itens completos: "Pedir preço" e "Juntar" precisam da seleção inteira. */
  selection?: readonly QuoteItem[];
  className?: string;
  /** Z-217: token do link. Sem ele, nada e gravado e a tela segue como na Z-213. */
  token?: string | null;
}

export default function ApproveActions({ campaignName, items, link, selection, className, token }: ApproveActionsProps) {
  const cart = useQuoteCart();
  const navigate = useNavigate();
  const [mergeStatus, setMergeStatus] = useState('');
  const [adjusting, setAdjusting] = useState(false);
  const [adjustment, setAdjustment] = useState('');
  const [copied, setCopied] = useState<ApprovalMarkAction | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);
  const [saved, setSaved] = useState<ApprovalResponseAction | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  // Z-217: o gesto vale mesmo sem WhatsApp; o registro e best-effort e nunca
  // atrasa a ida para o aplicativo ou para a area de transferencia.
  function save(action: ApprovalResponseAction, recado?: string | null) {
    if (!token) return;
    setSaveFailed(false);
    void recordApprovalResponse(token, action, null, recado)
      .then((ok) => { if (ok) setSaved(action); else setSaveFailed(true); })
      .catch(() => setSaveFailed(true));
  }

  function mark(action: ApprovalMarkAction) {
    trackFunnelEvent('approval_marked', { item_count: items.length, acao: action });
    // Z-228: só o "aprovo" celebra; ajuste e cópia são registros sem festa.
    if (action === 'aprovo') celebrate();
    // Z-210: o ajuste leva junto o que a pessoa escreveu, para quem abriu o link
    // nao depender de garimpar a conversa do WhatsApp para saber o pedido.
    save(action === 'aprovo' ? 'aprovo' : 'quero-mudar', action === 'ajuste' ? adjustment : null);
  }

  const base = { campaignName, items, link };
  const approveMessage = approvalMarkMessage('aprovo', base);
  const adjustMessage = approvalMarkMessage('ajuste', { ...base, adjustment });

  // Z-214: "Pedir preço" leva à seleção; sem seleção completa, o link ainda abre o orçamento.
  function requestQuote() {
    if (selection?.length) {
      cart.replaceItems([...selection]);
      trackFunnelEvent('quote_started', { item_count: selection.length, via: 'aprovacao' });
    }
    void navigate('/orcamento');
  }

  // Z-214/S08: união sem duplicar SKU, como no link compartilhado (Z-098).
  function mergeIntoSaved() {
    if (!selection?.length) return;
    const { items: merged, somados, descartados } = mergeSelectionItems(cart.items, [...selection]);
    cart.replaceItems(merged);
    const partes = [`${somados} ${somados === 1 ? 'referência somada' : 'referências somadas'} à sua seleção`];
    if (descartados) partes.push(`${descartados} ${descartados === 1 ? 'ficou de fora' : 'ficaram de fora'} pelo limite de itens`);
    setMergeStatus(`${partes.join('; ')}.`);
  }

  async function copy(action: ApprovalMarkAction) {
    const message = action === 'ajuste' ? adjustMessage : approveMessage;
    try {
      await navigator.clipboard.writeText(message);
      trackFunnelEvent('approval_marked', { item_count: items.length, acao: action });
      // Z-210: o ajuste leva junto o que a pessoa escreveu, para quem abriu o link
    // nao depender de garimpar a conversa do WhatsApp para saber o pedido.
    save(action === 'aprovo' ? 'aprovo' : 'quero-mudar', action === 'ajuste' ? adjustment : null);
      setCopied(action);
      setCopyFailed(false);
      window.setTimeout(() => setCopied(null), 4000);
    } catch {
      setCopyFailed(true);
    }
  }

  return (
    <div className={`approve-actions${className ? ` ${className}` : ''}`}>
      <div className="approve-actions__row">
        <a className="button button--green" href={approvalWhatsAppHref(approveMessage)} target="_blank" rel="noopener noreferrer" onClick={() => mark('aprovo')}>
          <Check size={18} /> Aprovo
        </a>
        <button className="button button--light" type="button" aria-expanded={adjusting} onClick={() => setAdjusting((open) => !open)}>
          <PencilLine size={17} /> Pedir ajuste
        </button>
      </div>
      <div className="approve-actions__row approve-actions__row--request">
        <button className="button button--light" type="button" onClick={requestQuote}>
          <ShoppingBag size={17} /> {APPROVAL_REQUEST_LABEL}
        </button>
        {selection?.length && cart.itemCount > 0 ? (
          <button className="button button--ghost-dark" type="button" onClick={mergeIntoSaved}>
            {APPROVAL_MERGE_LABEL}
          </button>
        ) : null}
      </div>
      {adjusting && (
        <div className="approve-actions__adjust">
          <label htmlFor="approval-adjustment">O que precisa mudar?</label>
          <textarea
            id="approval-adjustment"
            value={adjustment}
            maxLength={280}
            rows={3}
            placeholder="Ex.: trocar a cor da garrafa e aumentar a caneca para 40 unidades."
            onChange={(event) => setAdjustment(event.target.value)}
          />
          <a
            className="button button--dark"
            href={approvalWhatsAppHref(adjustMessage)}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={adjustment.trim() ? undefined : true}
            onClick={() => { if (adjustment.trim()) mark('ajuste'); }}
          >
            <MessageCircle size={17} /> Mandar no WhatsApp
          </a>
        </div>
      )}
      {mergeStatus ? <p className="approve-actions__merged" role="status">{mergeStatus}</p> : null}
      {saved ? (
        <p className="approve-actions__saved" role="status">
          <Check size={15} /> {approvalResponseLabel(saved)} — a resposta aparece neste link para quem o abrir.
        </p>
      ) : null}
      {saveFailed && !saved ? (
        <p className="approve-actions__saved approve-actions__saved--off">Sua resposta não ficou registrada no link desta vez; a mensagem pelo WhatsApp continua valendo.</p>
      ) : null}
      {token ? <p className="approve-actions__fallback">Sua resposta, sem o seu nome, fica visível para quem tiver este link.</p> : null}
      <p className="approve-actions__fallback">
        Sem WhatsApp aqui?
        <button type="button" onClick={() => void copy(adjusting ? 'ajuste' : 'aprovo')}>
          <Copy size={15} /> {copied ? 'Mensagem copiada' : 'Copiar mensagem de aprovação'}
        </button>
      </p>
      <p className="sr-only" role="status" aria-live="polite">{copied ? 'Mensagem de aprovação copiada.' : ''}</p>
      {copyFailed ? <p className="approve-actions__error" role="alert">Não foi possível copiar. Selecione o texto da página.</p> : null}
    </div>
  );
}
