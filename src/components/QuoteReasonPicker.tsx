import { useState } from 'react';
import { Check } from 'lucide-react';
import { normalizeQuoteReason, QUOTE_REASON_CHOICES, QUOTE_REASON_MAX } from '../lib/quoteItems';

interface QuoteReasonPickerProps {
  itemName: string;
  value?: string;
  onSave: (motivo?: string) => void;
  onSkip: () => void;
  titleId?: string;
}

/**
 * Z-073: três motivos de um toque e um texto curto. O motivo ajuda o time a
 * montar a proposta e fica só na seleção local — não viaja no pedido.
 */
export function QuoteReasonPicker({ itemName, value, onSave, onSkip, titleId }: QuoteReasonPickerProps) {
  const [text, setText] = useState(value || '');
  const typedReason = normalizeQuoteReason(text);

  return (
    <div className="quote-reason">
      <p className="quote-reason__title" id={titleId}>Por que {itemName}?</p>
      <small className="quote-reason__hint">Opcional. Fica na sua seleção e ajuda quem prepara a proposta.</small>
      <div className="quote-reason__chips" role="group" aria-label={`Motivos para ${itemName}`}>
        {QUOTE_REASON_CHOICES.map((choice) => (
          <button
            key={choice.id}
            type="button"
            className={`quote-reason__chip${value === choice.label ? ' is-selected' : ''}`}
            aria-pressed={value === choice.label}
            onClick={() => onSave(choice.label)}
          >
            {value === choice.label && <Check size={14} aria-hidden="true" />}
            {choice.label}
          </button>
        ))}
      </div>
      <label className="quote-reason__text">
        <span>Ou escreva com suas palavras</span>
        <input
          type="text"
          value={text}
          maxLength={QUOTE_REASON_MAX}
          placeholder="Ex.: combina com o kit de boas-vindas"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && typedReason) {
              event.preventDefault();
              onSave(typedReason);
            }
          }}
        />
      </label>
      <div className="quote-reason__actions">
        <button
          type="button"
          className="text-button"
          disabled={!typedReason || typedReason === value}
          onClick={() => onSave(typedReason)}
        >
          Salvar motivo
        </button>
        <button type="button" className="text-button" onClick={onSkip}>
          {value ? 'Remover motivo' : 'Agora não'}
        </button>
      </div>
    </div>
  );
}
