import { describe, expect, it } from 'vitest';
import { attachmentOrProposalErrorMessage, isUncertain, SiteRpcError, visitorErrorMessage } from './visitorErrors';

// D29: nenhum texto do mapa pode parecer código técnico (snake_case, caminho
// de campo, ou o próprio código em si).
function looksTechnical(text: string): boolean {
  return /[a-z]_[a-z]/.test(text) || /items\[\d+\]/.test(text) || /^[a-z_]+$/.test(text);
}

describe('D29: SiteRpcError', () => {
  it('guarda o código e usa como mensagem quando nenhuma é dada', () => {
    const error = new SiteRpcError('quote_not_found');
    expect(error.code).toBe('quote_not_found');
    expect(error.message).toBe('quote_not_found');
    expect(error).toBeInstanceOf(Error);
  });

  it('aceita uma mensagem própria sem perder o código', () => {
    const error = new SiteRpcError('selection_version_conflict', 'Conflito de versão.');
    expect(error.code).toBe('selection_version_conflict');
    expect(error.message).toBe('Conflito de versão.');
  });
});

describe('D29: isUncertain', () => {
  it('timeout, database_unavailable e resposta inválida são incertos', () => {
    expect(isUncertain('client_timeout', undefined)).toBe(true);
    expect(isUncertain('database_unavailable', undefined)).toBe(true);
    expect(isUncertain('invalid_response', 200)).toBe(true);
  });

  it('qualquer 5xx desconhecido é incerto (500, 502, 503 de prazo)', () => {
    expect(isUncertain('internal_error', 500)).toBe(true);
    expect(isUncertain('invalid_database_response', 502)).toBe(true);
    expect(isUncertain('request_deadline_exceeded', 503)).toBe(true);
    expect(isUncertain(undefined, 503)).toBe(true);
  });

  it('recusa conhecida com 5xx não é incerta: a gravação nunca foi tentada', () => {
    expect(isUncertain('backend_not_configured', 503)).toBe(false);
    expect(isUncertain('backend_misconfigured', 503)).toBe(false);
  });

  it('rede, 429 e 409 não são incertos', () => {
    expect(isUncertain('client_network_error', undefined)).toBe(false);
    expect(isUncertain('rate_limit_exceeded', 429)).toBe(false);
    expect(isUncertain('idempotency_conflict', 409)).toBe(false);
    expect(isUncertain('idempotency_key_mismatch', 409)).toBe(false);
  });

  it('4xx comuns não são incertos', () => {
    expect(isUncertain('validation_failed', 422)).toBe(false);
    expect(isUncertain('origin_not_allowed', 403)).toBe(false);
    expect(isUncertain(undefined, 400)).toBe(false);
  });
});

describe('D29: visitorErrorMessage', () => {
  it('429 fala de espera, igual para orçamento e contato', () => {
    expect(visitorErrorMessage({ status: 429, context: 'quote' })).toBe('Muitas tentativas seguidas. Aguarde até 15 minutos e tente de novo.');
    expect(visitorErrorMessage({ status: 429, context: 'contact' })).toBe('Muitas tentativas seguidas. Aguarde até 15 minutos e tente de novo.');
  });

  it('rede pede para verificar a internet', () => {
    expect(visitorErrorMessage({ code: 'client_network_error', context: 'quote' }))
      .toBe('Não conseguimos conectar. Verifique sua internet e tente de novo; sua seleção continua salva.');
    expect(visitorErrorMessage({ code: 'client_network_error', context: 'contact' }))
      .toBe('Não conseguimos conectar. Verifique sua internet e tente de novo; o que você escreveu continua salvo.');
  });

  it('idempotency_conflict no orçamento varia com a área do cliente', () => {
    expect(visitorErrorMessage({ status: 409, code: 'idempotency_conflict', context: 'quote', customerAccountAvailable: true }))
      .toContain('Confira se ele chegou em Meus orçamentos');
    expect(visitorErrorMessage({ status: 409, code: 'idempotency_conflict', context: 'quote', customerAccountAvailable: false }))
      .toBe('Para mandar esta versão, clique em Solicitar orçamento de novo.');
  });

  it('idempotency_conflict no contato cai no texto de falha nossa (sem variante própria na decisão)', () => {
    expect(visitorErrorMessage({ status: 409, code: 'idempotency_conflict', context: 'contact' }))
      .toBe('Não conseguimos enviar por uma falha nossa. Tente de novo em alguns minutos; o que você escreveu continua salvo.');
  });

  it('idempotency_key_mismatch, 405, 415 e unsupported_contract_version caem na falha nossa', () => {
    expect(visitorErrorMessage({ status: 409, code: 'idempotency_key_mismatch', context: 'quote' })).toContain('falha nossa');
    expect(visitorErrorMessage({ status: 405, context: 'quote' })).toContain('falha nossa');
    expect(visitorErrorMessage({ status: 415, context: 'quote' })).toContain('falha nossa');
    expect(visitorErrorMessage({ status: 400, code: 'unsupported_contract_version', context: 'quote' })).toContain('falha nossa');
    expect(visitorErrorMessage({ status: 400, code: 'invalid_request', context: 'quote' })).toContain('falha nossa');
  });

  it('backend não configurado (e afins) pede para falar pelo WhatsApp ou telefone', () => {
    for (const code of ['backend_not_configured', 'backend_misconfigured', 'unsafe_database_target']) {
      expect(visitorErrorMessage({ status: 503, code, context: 'quote' })).toContain('WhatsApp ou telefone');
    }
  });

  it('incerteza varia entre orçamento com/sem conta e contato', () => {
    const comConta = visitorErrorMessage({ code: 'client_timeout', context: 'quote', customerAccountAvailable: true });
    const semConta = visitorErrorMessage({ code: 'client_timeout', context: 'quote', customerAccountAvailable: false });
    const contato = visitorErrorMessage({ code: 'client_timeout', context: 'contact' });
    expect(comConta).toContain('Meus orçamentos');
    expect(semConta).not.toContain('Meus orçamentos');
    expect(contato).not.toContain('Meus orçamentos');
    expect(contato).toContain('mensagem');
    expect(new Set([comConta, semConta, contato]).size).toBe(3);
  });

  it('caso fora da tabela devolve null para a tela usar o texto já existente', () => {
    expect(visitorErrorMessage({ status: 403, code: 'origin_not_allowed', context: 'quote' })).toBeNull();
    expect(visitorErrorMessage({ status: 413, context: 'quote' })).toBeNull();
    expect(visitorErrorMessage({ status: 422, code: 'consent_required', context: 'quote' })).toBeNull();
    expect(visitorErrorMessage({ status: 422, code: 'validation_failed', context: 'quote' })).toBeNull();
  });

  it('nenhum texto da tabela parece código técnico', () => {
    const casos: Array<Parameters<typeof visitorErrorMessage>[0]> = [
      { status: 429, context: 'quote' },
      { code: 'client_network_error', context: 'quote' },
      { code: 'client_network_error', context: 'contact' },
      { status: 409, code: 'idempotency_conflict', context: 'quote', customerAccountAvailable: true },
      { status: 409, code: 'idempotency_conflict', context: 'quote', customerAccountAvailable: false },
      { status: 405, context: 'quote' },
      { status: 503, code: 'backend_not_configured', context: 'quote' },
      { code: 'client_timeout', context: 'quote', customerAccountAvailable: true },
      { code: 'client_timeout', context: 'quote', customerAccountAvailable: false },
      { code: 'client_timeout', context: 'contact' },
    ];
    for (const caso of casos) {
      const texto = visitorErrorMessage(caso);
      expect(texto, JSON.stringify(caso)).not.toBeNull();
      expect(looksTechnical(texto!), `${JSON.stringify(caso)} -> ${texto}`).toBe(false);
    }
  });
});

describe('D29: attachmentOrProposalErrorMessage', () => {
  it('traduz os 4 códigos de anexo e proposta', () => {
    expect(attachmentOrProposalErrorMessage('invalid_briefing_asset', 'genérico')).toBe('Não conseguimos identificar este arquivo. Recarregue a página e tente de novo.');
    expect(attachmentOrProposalErrorMessage('briefing_asset_not_found', 'genérico')).toBe('Este arquivo não está mais disponível. Envie de novo.');
    expect(attachmentOrProposalErrorMessage('invalid_proposal', 'genérico')).toBe('Não conseguimos abrir esta proposta. Recarregue a página e tente de novo.');
    expect(attachmentOrProposalErrorMessage('proposal_not_found', 'genérico')).toBe('Esta proposta não está mais disponível. Fale com a gente para receber a versão atual.');
  });

  it('código desconhecido cai no texto genérico do chamador', () => {
    expect(attachmentOrProposalErrorMessage('briefing_asset_rate_limited', 'Muitas tentativas.')).toBe('Muitas tentativas.');
    expect(attachmentOrProposalErrorMessage(undefined, 'Muitas tentativas.')).toBe('Muitas tentativas.');
    expect(attachmentOrProposalErrorMessage(null, 'Muitas tentativas.')).toBe('Muitas tentativas.');
  });
});
