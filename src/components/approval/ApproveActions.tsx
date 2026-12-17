/**
 * Z-213: quem recebe o link diz "aprovo" ou "pedir ajuste" pelo WhatsApp, sem
 * conta e sem gravar nada (D17). Sem WhatsApp no aparelho, a mesma mensagem vai
 * para a area de transferencia (G23).
 */
import { Check, Copy, MessageCircle, PencilLine } from 'lucide-react';
import { useState } from 'react';
import { trackFunnelEvent } from '../../lib/analytics';
import { approvalMarkMessage, approvalWhatsAppHref, type ApprovalMarkAction } from '../../lib/approvalMark';

interface ApproveActionsProps {
  campaignName: string;
  items: ReadonlyArray<{ name: string; quantity: number }>;
  link?: string | null;
  className?: string;
}

export default function ApproveActions({ campaignName, items, link, className }: ApproveActionsProps) {
  const [adjusting, setAdjusting] = useState(false);
  const [adjustment, setAdjustment] = useState('');
  const [copied, setCopied] = useState<ApprovalMarkAction | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);

  function mark(action: ApprovalMarkAction) {
    trackFunnelEvent('approval_marked', { item_count: items.length, acao: action });
  }

  const base = { campaignName, items, link };
  const approveMessage = approvalMarkMessage('aprovo', base);
  const adjustMessage = approvalMarkMessage('ajuste', { ...base, adjustment });

  async function copy(action: ApprovalMarkAction) {
    const message = action === 'ajuste' ? adjustMessage : approveMessage;
    try {
      await navigator.clipboard.writeText(message);
      trackFunnelEvent('approval_marked', { item_count: items.length, acao: action });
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
