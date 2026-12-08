export type ConfirmationDeliveryStatus = 'sent' | 'pending' | 'not_requested' | 'unavailable';

export function quoteConfirmationTitle(name: string, itemCount: number): string {
  const firstName = name.trim().split(/\s+/u)[0] || '';
  const safeCount = Number.isFinite(itemCount) ? Math.max(0, Math.trunc(itemCount)) : 0;
  const subject = firstName ? `${firstName}, recebemos` : 'Recebemos';
  return `${subject} sua seleção com ${safeCount} ${safeCount === 1 ? 'produto' : 'produtos'}.`;
}

export function confirmationDeliveryLabel(status: ConfirmationDeliveryStatus): string {
  if (status === 'sent') return 'Enviada';
  if (status === 'pending') return 'Registrado para envio';
  // O canal não tem provedor configurado: dizer "registrado para envio" seria
  // prometer ao lead uma mensagem que nunca sai.
  if (status === 'unavailable') return 'Indisponível no momento';
  return 'Não solicitado';
}

export function quoteAnalysisPromise(confirmations?: { email?: ConfirmationDeliveryStatus; whatsapp?: ConfirmationDeliveryStatus }): string {
  // A promessa so existe se algo saiu: e-mail 'sent'/'pending' ou WhatsApp idem.
  const entregue = confirmations?.email === 'sent' || confirmations?.email === 'pending'
    || confirmations?.whatsapp === 'sent' || confirmations?.whatsapp === 'pending';
  if (entregue) {
    return 'Nosso time de especialistas vai analisar suas referências e confirmar as possibilidades de personalização e prazo. Você recebe o próximo passo no e-mail informado.';
  }
  return 'Sua solicitação foi registrada aqui. O aviso automático por e-mail ou WhatsApp está temporariamente indisponível; acompanhe pelo histórico da conta ou fale com a equipe se precisar de resposta rápida.';
}
