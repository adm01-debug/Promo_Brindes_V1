import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { normalizeCampaignBrief } from '../lib/campaignBrief';
import { localDateInputValue } from '../lib/quoteCalendar';

const mocks = vi.hoisted(() => {
  const items = [{
    key: '11111111-1111-4111-8111-111111111111::sem-cor', productId: '11111111-1111-4111-8111-111111111111',
    slug: 'mochila', name: 'Mochila', sku: 'MO-42', imageUrl: '/images/product-placeholder.svg',
    minQuantity: 50, quantity: 100, productUnavailable: false, variantUnavailable: false,
  }];
  let listeners: Array<() => void> = [];
  let campaign: ReturnType<typeof normalizeCampaignBrief> = { source: 'finder', moment: 'evento', audience: 'clientes', scale: '51-200', mood: 'util' };
  const emit = () => { for (const listener of [...listeners]) listener(); };
  return {
    items,
    subscribe: (listener: () => void) => { listeners.push(listener); return () => { listeners = listeners.filter((candidate: () => void) => candidate !== listener); }; },
    getCampaign: () => campaign,
    setCampaign: vi.fn((next: ReturnType<typeof normalizeCampaignBrief>) => { campaign = normalizeCampaignBrief(next); emit(); }),
    resetCampaign: () => { campaign = { source: 'finder', moment: 'evento', audience: 'clientes', scale: '51-200', mood: 'util' }; emit(); },
    clearSubmissionAttempt: vi.fn(),
    setSelectionTitle: vi.fn(),
    user: null as { id: string; email?: string } | null,
    track: vi.fn(),
    submitQuoteRequest: vi.fn(),
    // N-160: a idade do rascunho recuperado é o que decide o evento de retomada.
    draftAgeMs: undefined as number | undefined,
  };
});

vi.mock('../context/quoteCart', async () => {
  const { useSyncExternalStore } = await import('react');
  return {
    useQuoteCart: () => {
      const campaign = useSyncExternalStore(mocks.subscribe, mocks.getCampaign, mocks.getCampaign);
      return {
        items: mocks.items,
        itemCount: 1,
        selectionTitle: 'Feira de outubro',
        campaign,
        setCampaign: mocks.setCampaign,
        setSelectionTitle: mocks.setSelectionTitle,
        totalUnits: 0,
        setDrawerOpen: vi.fn(),
        clear: vi.fn(),
        reset: vi.fn(),
        replaceItems: vi.fn(),
      };
    },
  };
});
vi.mock('../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: mocks.user }) }));
vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../components/ContextualFaq', () => ({ ContextualFaq: () => null }));
vi.mock('../components/BriefingAssetUploader', () => ({ BriefingAssetUploader: () => null }));
vi.mock('../lib/quoteRequest', () => ({ buildQuotePayload: vi.fn(() => ({})), submitQuoteRequest: mocks.submitQuoteRequest, sanitizeLeadPageUrl: vi.fn() }));
vi.mock('../lib/quoteSubmission', () => ({
  sameQuoteSelectionContext: vi.fn(() => true), sameQuoteSelection: vi.fn(() => true), remainingItemsAfterSubmission: vi.fn(),
}));
vi.mock('../lib/briefingAssets', () => ({ attachMyBriefingAssetsToQuote: vi.fn() }));
vi.mock('../lib/http', () => ({
  ClientRequestError: class extends Error { constructor(message: string, readonly status?: number, readonly code?: string, readonly fields: Array<{ field: string; code: string; message: string }> = []) { super(message); } }, getOrCreateSubmissionAttempt: () => ({ submittedAt: new Date(0).toISOString(), id: 'a1b2c3' }), clearSubmissionAttempt: mocks.clearSubmissionAttempt,
}));
// N-160: `draftAgeBand` vem do módulo real de propósito — quem traduz
// milissegundos em faixa é a função de produção, não um substituto do teste.
vi.mock('../lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/analytics')>()),
  trackFunnelEvent: mocks.track,
}));
vi.mock('../lib/quoteDraft', () => ({
  EMPTY_QUOTE_CONTACT: { name: '', company: '', email: '', phone: '', city: '', deadline: '', notes: '', privacyAccepted: false, whatsappCopyAccepted: false },
  QUOTE_DRAFT_RETENTION_LABEL: '7 dias neste navegador',
  loadQuoteDraft: () => ({ contact: { name: '', company: '', email: '', phone: '', city: '', deadline: '', notes: '', privacyAccepted: false, whatsappCopyAccepted: false }, briefing: { actionName: '', budgetRange: '', budgetScope: '', eventDate: '', deadlineFlexibility: '', responseChannel: '', brandAssetStatus: '' }, ageMs: mocks.draftAgeMs }),
  saveQuoteDraft: vi.fn(), clearQuoteDraft: vi.fn(),
}));
vi.mock('../lib/quoteRepeat', async (importOriginal) => ({ ...(await importOriginal<typeof import('../lib/quoteRepeat')>()), loadQuoteRepeat: () => undefined, clearQuoteRepeat: vi.fn() }));
vi.mock('../lib/personalDataReset', () => ({ clearPersonalQuoteStorage: vi.fn() }));
vi.mock('../lib/quoteConfirmation', () => ({
  confirmationDeliveryLabel: () => '', quoteConfirmationTitle: () => '',
  quoteAnalysisPromise: () => 'Nosso time vai analisar a sua solicitacao.',
}));
// N-014: a confirmação é lida do recibo gravado no envio; para o teste, o
// armazenamento da sessão vive só na memória.
const receiptStore = new Map<string, string>();
vi.mock('../lib/quoteReceipt', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/quoteReceipt')>()),
  saveQuoteReceipt: (receipt: object) => { receiptStore.set('promo:quote-receipt', JSON.stringify(receipt)); },
  loadQuoteReceipt: () => {
    const raw = receiptStore.get('promo:quote-receipt');
    if (!raw) return null;
    const receipt = JSON.parse(raw) as { createdAt: string };
    return { ...receipt, createdAt: new Date().toISOString() };
  },
  clearQuoteReceipt: () => { receiptStore.delete('promo:quote-receipt'); },
}));
vi.mock('../lib/useInitialSuccessScroll', () => ({ useInitialSuccessScroll: vi.fn() }));
import QuotePage from './QuotePage';
import QuoteSentPage from './QuoteSentPage';
import { ClientRequestError } from '../lib/http';

// N-014: depois do envio a tela de confirmação tem rota própria
// (`/orcamento/enviado/:protocol`), então o teste monta a rota real e renderiza
// a tela de confirmação junto do formulário no mesmo router.
const renderPage = () => render(
  <MemoryRouter initialEntries={['/orcamento']}>
    <QuotePage />
    <Routes>
      <Route path="/orcamento/enviado/:protocol" element={<QuoteSentPage />} />
    </Routes>
  </MemoryRouter>,
);

describe('data mínima do briefing', () => {
  it('usa o calendário comercial brasileiro em vez de converter o instante para UTC', () => {
    expect(localDateInputValue(new Date('2026-09-09T02:45:00.000Z'))).toBe('2026-09-08');
    expect(localDateInputValue(new Date('2026-01-02T03:05:00.000Z'))).toBe('2026-01-02');
  });

  it('permanece no dia de São Paulo durante a virada UTC', () => {
    expect(localDateInputValue(new Date('2026-09-13T01:30:00.000Z'))).toBe('2026-09-12');
  });
});

describe('editor do contexto da campanha no orçamento (PF-41)', () => {
  beforeEach(() => {
    mocks.resetCampaign();
    mocks.setCampaign.mockClear();
  });
  afterEach(() => {
    cleanup();
    mocks.setCampaign.mockClear();
    mocks.clearSubmissionAttempt.mockClear();
  });

  it('deixa ajustar uma dimensão do contexto e salva no carrinho', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Ajustar contexto' }));
    fireEvent.change(screen.getByLabelText('Clima'), { target: { value: 'premium' } });
    expect(mocks.setCampaign).toHaveBeenCalledWith(expect.objectContaining({ mood: 'premium', moment: 'evento', source: 'finder' }));
  });

  it('distingue a retenção do rascunho e da seleção (N-159)', () => {
    renderPage();
    const aviso = document.querySelector('.quote-draft-notice');
    expect(aviso?.textContent).toContain('salvos por 7 dias neste navegador');
    expect(aviso?.textContent).toContain('a seleção de produtos acima fica guardada separadamente');
  });

  it('permite remover o contexto recuperado do carrinho sem abrir o editor (CA 040)', () => {
    renderPage();
    // O botao tem de estar na superficie visivel, nao atras de "Ajustar contexto".
    expect(screen.queryByLabelText('Editor do contexto da campanha')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Remover contexto' }));
    expect(mocks.setCampaign).toHaveBeenCalledWith(undefined);
  });

  it('invalida a tentativa de envio ao editar o contexto (reenvio sem 409)', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Ajustar contexto' }));
    fireEvent.change(screen.getByLabelText('Clima'), { target: { value: 'premium' } });
    expect(mocks.clearSubmissionAttempt).toHaveBeenCalledWith('promo-brindes:quote-attempt');
  });

  it('invalida a tentativa de envio ao remover o contexto', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Ajustar contexto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remover contexto' }));
    expect(mocks.clearSubmissionAttempt).toHaveBeenCalledWith('promo-brindes:quote-attempt');
  });

  it('mantém o editor visível ao limpar o último campo do contexto', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Ajustar contexto' }));
    fireEvent.change(screen.getByLabelText('Momento'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Público'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Escala'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Clima'), { target: { value: '' } });
    expect(screen.getByLabelText('Clima')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Concluir' })).toBeInTheDocument();
  });
});

describe('feedback de clareza do envio (PF-54)', () => {
  const fillContact = () => {
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('Empresa *'), { target: { value: 'Empresa Teste' } });
    fireEvent.change(screen.getByLabelText('Seu e-mail *'), { target: { value: 'ana@empresa.test' } });
    fireEvent.change(screen.getByLabelText('Telefone / WhatsApp *'), { target: { value: '11999999999' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
  };

  beforeEach(() => {
    mocks.resetCampaign();
    mocks.track.mockClear();
    mocks.submitQuoteRequest.mockReset();
    mocks.submitQuoteRequest.mockResolvedValue({
      mode: 'endpoint',
      requestId: 'e2e-1',
      confirmations: { email: 'sent', whatsapp: 'unavailable' },
    });
  });
  afterEach(() => {
    cleanup();
    mocks.track.mockClear();
  });

  it('oferece uma resposta opcional e envia so a escolha, nunca texto livre', async () => {
    renderPage();
    fillContact();
    fireEvent.click(screen.getByRole('button', { name: /Enviar briefing/ }));

    await waitFor(() => expect(mocks.submitQuoteRequest).toHaveBeenCalled());
    const choice = await screen.findByRole('button', { name: 'Ficou claro' });
    mocks.track.mockClear();
    fireEvent.click(choice);

    expect(mocks.track).toHaveBeenCalledWith('feedback_answered', {
      scope: 'envio',
      answer: 'sim',
      has_campaign: true,
    });
    const thanks = await screen.findByText(/Obrigado/);
    expect(thanks.closest('[role="status"]')).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Ficou claro' })).not.toBeInTheDocument();
  });

  it('permite recusar sem alterar o atendimento ja confirmado', async () => {
    renderPage();
    fillContact();
    fireEvent.click(screen.getByRole('button', { name: /Enviar briefing/ }));

    const decline = await screen.findByRole('button', { name: /Prefiro n.o responder/ });
    mocks.track.mockClear();
    fireEvent.click(decline);

    expect(mocks.track).toHaveBeenCalledWith('feedback_declined', { scope: 'envio', has_campaign: true });
    const thanks = await screen.findByText(/nada muda no seu atendimento/);
    expect(thanks.closest('[role="status"]')).not.toBeNull();
    // Os quatro botoes deixam de existir ao responder: sem mover o foco, o
    // teclado perde a posicao e o leitor de tela nao anuncia nada.
    await waitFor(() => expect(thanks).toHaveFocus());
    expect(screen.getByRole('link', { name: /Acompanhar meus briefings e orçamentos/ })).toBeInTheDocument();
  });

  it('registra qual dimensao do resumo foi editada e se ficou preenchida', () => {
    renderPage();
    fireEvent.change(screen.getByLabelText(/Como voc\u00ea chama esta a\u00e7\u00e3o/), { target: { value: 'Kit 2027' } });
    expect(mocks.track).toHaveBeenCalledWith('summary_edited', { field: 'actionName', filled: true });
  });

  it('mede o conflito ao ajustar e ao remover o contexto recuperado', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Ajustar contexto' }));
    fireEvent.change(screen.getByLabelText('Clima'), { target: { value: 'premium' } });
    expect(mocks.track).toHaveBeenCalledWith('campaign_context_adjusted', { resolution: 'editada', fields: 4 });
    mocks.track.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Remover contexto' }));
    expect(mocks.track).toHaveBeenCalledWith('campaign_context_adjusted', { resolution: 'removida', fields: 4 });
  });
});

describe('confirmação visível no modo e-mail (N-095)', () => {
  const fillContact = () => {
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('Empresa *'), { target: { value: 'Empresa Teste' } });
    fireEvent.change(screen.getByLabelText('Seu e-mail *'), { target: { value: 'ana@empresa.test' } });
    fireEvent.change(screen.getByLabelText('Telefone / WhatsApp *'), { target: { value: '11999999999' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
  };

  beforeEach(() => {
    mocks.resetCampaign();
    mocks.submitQuoteRequest.mockReset();
    // Sem endpoint configurado, o envio cai no modo e-mail: ninguém redireciona.
    mocks.submitQuoteRequest.mockResolvedValue({ mode: 'email', href: 'mailto:orcamento@promobrindes.com.br?subject=Orcamento' });
  });
  afterEach(() => { cleanup(); });

  it('avisa que o e-mail foi preparado e leva o foco ao título', async () => {
    renderPage();
    fillContact();
    fireEvent.click(screen.getByRole('button', { name: /Enviar briefing/ }));

    const titulo = await screen.findByRole('heading', { name: 'Falta só o envio do e-mail.' });
    await waitFor(() => expect(titulo).toHaveFocus());
    expect(screen.getByRole('status')).toHaveTextContent(/e-mail foi preparado/);
    expect(screen.getByRole('link', { name: 'Abrir e-mail novamente' }))
      .toHaveAttribute('href', expect.stringContaining('mailto:'));
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao briefing' }));
    expect(screen.queryByRole('heading', { name: 'Falta só o envio do e-mail.' })).toBeNull();
    expect(screen.getByLabelText('Seu nome *')).toBeInTheDocument();
  });

  it('registra o rascunho aberto como etapa própria, nunca como pedido recebido (N-191)', async () => {
    renderPage();
    mocks.track.mockClear();
    fillContact();
    fireEvent.click(screen.getByRole('button', { name: /Enviar briefing/ }));

    await screen.findByRole('heading', { name: 'Falta só o envio do e-mail.' });
    expect(mocks.track.mock.calls.filter(([name]) => name === 'quote_email_draft_opened'))
      .toEqual([['quote_email_draft_opened', { item_count: 1 }]]);
    expect(mocks.track.mock.calls.filter(([name]) => name === 'quote_submitted')).toEqual([]);
  });
});

describe('e-mail da conta no formulario', () => {
  afterEach(() => { mocks.user = null; });

  it('preenche o e-mail da conta quando o campo ainda esta vazio', async () => {
    mocks.user = { id: 'u1', email: 'ana@empresa.com.br' };
    renderPage();
    await waitFor(() => expect(screen.getByLabelText(/Seu e-mail/)).toHaveValue('ana@empresa.com.br'));
  });

  it('nao sobrescreve o e-mail que a pessoa ja digitou', async () => {
    renderPage();
    fireEvent.change(screen.getByLabelText(/Seu e-mail/), { target: { value: 'outro@empresa.com.br' } });
    mocks.user = { id: 'u1', email: 'ana@empresa.com.br' };
    renderPage();
    expect(screen.getAllByLabelText(/Seu e-mail/).pop()).toHaveValue('outro@empresa.com.br');
  });
});

describe('validacao antecipada por campo (CA 075)', () => {
  beforeEach(() => {
    mocks.resetCampaign();
    mocks.track.mockClear();
    mocks.submitQuoteRequest.mockReset();
  });
  afterEach(() => cleanup());

  it('avisa o e-mail invalido ao sair do campo, sem esperar o envio', async () => {
    renderPage();
    const email = screen.getByLabelText('Seu e-mail *');
    fireEvent.change(email, { target: { value: 'ana@' } });
    expect(screen.queryByText(/Confira o e-mail/, { selector: '.field-error' })).toBeNull();
    fireEvent.blur(email);

    expect(await screen.findByText(/Confira o e-mail/, { selector: '.field-error' })).toBeInTheDocument();
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(mocks.submitQuoteRequest).not.toHaveBeenCalled();
  });

  it('limpa o aviso assim que o valor fica valido', async () => {
    renderPage();
    const phone = screen.getByLabelText('Telefone / WhatsApp *');
    fireEvent.change(phone, { target: { value: '11' } });
    fireEvent.blur(phone);
    expect(await screen.findByText(/Inclua o DDD/, { selector: '.field-error' })).toBeInTheDocument();

    fireEvent.change(phone, { target: { value: '11999999999' } });
    await waitFor(() => expect(screen.queryByText(/Inclua o DDD/, { selector: '.field-error' })).toBeNull());
    expect(phone).toHaveAttribute('aria-invalid', 'false');
  });

  it('mostra o resumo dos campos pendentes com atalho para cada um', async () => {

    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /Enviar briefing/ }));

    const resumo = await screen.findByText('Revise os 5 campos abaixo para enviar:');
    const bloco = resumo.closest('.quote-form-errors') as HTMLElement;
    expect(bloco.querySelectorAll('li')).toHaveLength(5);
    expect(resumo).toHaveTextContent('Revise os 5 campos abaixo para enviar:');
    expect(screen.getByRole('link', { name: 'Seu e-mail' })).toHaveAttribute('href', '#email');
    expect(screen.getByRole('link', { name: 'Telefone / WhatsApp' })).toHaveAttribute('href', '#phone');
    expect(mocks.submitQuoteRequest).not.toHaveBeenCalled();
  });

  it('aponta o CNPJ incompleto no próprio campo, uma única vez (Z-105)', () => {
    renderPage();
    const cnpj = screen.getByLabelText('CNPJ opcional');
    fireEvent.change(cnpj, { target: { value: '11222333000100' } });
    fireEvent.blur(cnpj);
    fireEvent.click(screen.getByRole('button', { name: 'Buscar dados' }));

    expect(cnpj).toHaveAttribute('aria-invalid', 'true');
    expect(cnpj).toHaveAccessibleDescription('Esse CNPJ não confere; confira os números.');
    expect(screen.getAllByText(/Esse CNPJ não confere/, { selector: 'span' })).toHaveLength(1);

    fireEvent.change(cnpj, { target: { value: '' } });
    fireEvent.blur(cnpj);
    expect(cnpj).toHaveAttribute('aria-invalid', 'false');
  });

  it('aponta a data do evento no passado ao sair do campo (Z-105)', () => {
    renderPage();
    const eventDate = screen.getByLabelText('Quando é o evento? opcional');
    fireEvent.change(eventDate, { target: { value: '2020-01-01' } });
    fireEvent.blur(eventDate);

    expect(eventDate).toHaveAttribute('aria-invalid', 'true');
    expect(eventDate).toHaveAccessibleDescription('Escolha uma data de evento a partir de hoje.');
    expect(mocks.track).toHaveBeenCalledWith('quote_validation_failed', { field: 'eventDate' });
    expect(mocks.submitQuoteRequest).not.toHaveBeenCalled();
    // O resumo do topo é do envio: aqui ele empurraria o formulário sob o clique.
    expect(screen.queryByText(/para enviar:/)).toBeNull();
  });

  it('mudar o recebimento não apaga o erro de evento no passado (Z-105)', () => {
    renderPage();
    const eventDate = screen.getByLabelText('Quando é o evento? opcional');
    fireEvent.change(eventDate, { target: { value: '2020-01-01' } });
    fireEvent.blur(eventDate);

    fireEvent.change(screen.getByLabelText('Quando você precisa receber? opcional'), { target: { value: '2099-01-01' } });

    expect(eventDate).toHaveAccessibleDescription('Escolha uma data de evento a partir de hoje.');
  });

  it('mudar o recebimento mantém o conflito que continua e limpa o resolvido (Z-105)', () => {
    renderPage();
    const eventDate = screen.getByLabelText('Quando é o evento? opcional');
    const deadline = screen.getByLabelText('Quando você precisa receber? opcional');
    fireEvent.change(deadline, { target: { value: '2099-03-10' } });
    fireEvent.change(eventDate, { target: { value: '2099-03-01' } });
    fireEvent.blur(eventDate);

    fireEvent.change(deadline, { target: { value: '2099-03-05' } });
    expect(eventDate).toHaveAccessibleDescription('A data de recebimento não pode ficar depois da data do evento.');

    fireEvent.change(deadline, { target: { value: '2099-02-20' } });
    expect(eventDate).toHaveAttribute('aria-invalid', 'false');
  });

  it('sair do recebimento volta a cobrar o conflito que uma data intermediária tinha apagado (Z-105)', () => {
    renderPage();
    const eventDate = screen.getByLabelText('Quando é o evento? opcional');
    const deadline = screen.getByLabelText('Quando você precisa receber? opcional');
    fireEvent.change(deadline, { target: { value: '2099-03-10' } });
    fireEvent.change(eventDate, { target: { value: '2099-03-01' } });
    fireEvent.blur(eventDate);

    // digitar o dia no teclado passa por um valor sem conflito antes do final
    fireEvent.change(deadline, { target: { value: '2099-03-01' } });
    fireEvent.change(deadline, { target: { value: '2099-03-15' } });
    fireEvent.blur(deadline);

    expect(eventDate).toHaveAccessibleDescription('A data de recebimento não pode ficar depois da data do evento.');
  });

  it('só cobra o par de verba quando o foco sai dos dois campos (Z-105)', () => {
    renderPage();
    const scope = screen.getByLabelText('Investimento considerado opcional');
    const range = screen.getByLabelText('Faixa de investimento opcional');

    fireEvent.change(scope, { target: { value: 'total' } });
    fireEvent.blur(scope, { relatedTarget: range });
    expect(range).toHaveAttribute('aria-invalid', 'false');

    fireEvent.blur(range);
    expect(range).toHaveAttribute('aria-invalid', 'true');
    expect(range).toHaveAccessibleDescription(/Escolha também uma faixa de investimento/);

    // Deixar os dois em branco também resolve: o aviso do outro campo some junto.
    fireEvent.change(scope, { target: { value: '' } });
    fireEvent.blur(scope);
    expect(range).toHaveAttribute('aria-invalid', 'false');
  });
});

describe('envio que estoura o tempo (CA 079)', () => {
  beforeEach(() => {
    mocks.resetCampaign();
    mocks.track.mockClear();
    mocks.user = null;
    mocks.submitQuoteRequest.mockReset();
    // D29: a tela decide "incerto" pelo código do erro, não mais pela frase.
    mocks.submitQuoteRequest.mockRejectedValue(new ClientRequestError('timeout', undefined, 'client_timeout'));
  });
  afterEach(() => { cleanup(); mocks.user = null; });

  it('diz que o recebimento e incerto (sem área do cliente, sem link de WhatsApp) e não oferece o botão de reenvio sem conferir', async () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('Empresa *'), { target: { value: 'Empresa Teste' } });
    fireEvent.change(screen.getByLabelText('Seu e-mail *'), { target: { value: 'ana@empresa.test' } });
    fireEvent.change(screen.getByLabelText('Telefone / WhatsApp *'), { target: { value: '11999999999' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Enviar briefing/ }));

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('não sabemos se chegou');
    expect(alerta).toHaveTextContent('nesta mesma aba, sem mudar os dados');
    expect(alerta).not.toHaveTextContent('Meus orçamentos');
    expect(screen.queryByRole('link', { name: /Confira seus pedidos em Minha conta/ })).toBeNull();
    expect(screen.queryByRole('link', { name: /fale com a gente pelo WhatsApp/ })).toBeNull();
    expect(mocks.track).toHaveBeenCalledWith('quote_submission_failed', { item_count: 1, reason: 'timeout' });
  });

  it('com área do cliente, o texto de incerteza aponta para Meus orçamentos', async () => {
    mocks.user = { id: 'u1', email: 'ana@empresa.test' };
    renderPage();
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('Empresa *'), { target: { value: 'Empresa Teste' } });
    fireEvent.change(screen.getByLabelText('Seu e-mail *'), { target: { value: 'ana@empresa.test' } });
    fireEvent.change(screen.getByLabelText('Telefone / WhatsApp *'), { target: { value: '11999999999' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Enviar briefing/ }));

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('Confira em Meus orçamentos');
  });
});

describe('gravação do rascunho com atraso (E-085)', () => {
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it('dez teclas rápidas gravam o rascunho uma vez, depois da pausa', async () => {
    const { saveQuoteDraft } = await import('../lib/quoteDraft');
    const save = vi.mocked(saveQuoteDraft);
    vi.useFakeTimers();
    renderPage();
    act(() => { vi.advanceTimersByTime(1_000); });
    save.mockClear();
    const name = screen.getByLabelText('Seu nome *');
    for (const value of ['A', 'An', 'Ana', 'Ana ', 'Ana S', 'Ana So', 'Ana Sou', 'Ana Souz', 'Ana Souza', 'Ana Souza!']) {
      fireEvent.change(name, { target: { value } });
      act(() => { vi.advanceTimersByTime(50); });
    }
    expect(save).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(400); });
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ contact: expect.objectContaining({ name: 'Ana Souza!' }) }));
  });
});

describe('falha de envio comum oferece canal alternativo (E-159)', () => {
  beforeEach(() => {
    mocks.resetCampaign();
    mocks.track.mockClear();
    mocks.submitQuoteRequest.mockReset();
    mocks.submitQuoteRequest.mockRejectedValue(new Error('Não conseguimos enviar agora. Tente novamente em instantes.'));
  });
  afterEach(() => cleanup());

  // D29: o parágrafo normal vira só o link de WhatsApp, sem repetir "sua
  // seleção continua salva" (isso já está no texto do erro quando o caso pede).
  it('mostra o link do WhatsApp no bloco de erro, sem repetir que a seleção segue salva', async () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('Empresa *'), { target: { value: 'Empresa Teste' } });
    fireEvent.change(screen.getByLabelText('Seu e-mail *'), { target: { value: 'ana@empresa.test' } });
    fireEvent.change(screen.getByLabelText('Telefone / WhatsApp *'), { target: { value: '11999999999' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Enviar briefing/ }));

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('Não conseguimos enviar agora. Tente novamente em instantes.');
    expect(alerta).not.toHaveTextContent('sua seleção continua salva');
    expect(screen.getByRole('link', { name: 'fale com a gente pelo WhatsApp' })).toHaveAttribute('href', expect.stringMatching(/^https:\/\/wa\.me\//));
  });
});

describe('D29: conflito de idempotência (409) apaga a tentativa guardada', () => {
  beforeEach(() => {
    mocks.resetCampaign();
    mocks.track.mockClear();
    mocks.clearSubmissionAttempt.mockClear();
    mocks.user = null;
    mocks.submitQuoteRequest.mockReset();
    mocks.submitQuoteRequest.mockRejectedValue(new ClientRequestError('conflict', 409, 'idempotency_conflict'));
  });
  afterEach(() => { cleanup(); mocks.user = null; });

  it('sem área do cliente, pede para clicar em Solicitar orçamento de novo e apaga a tentativa', async () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('Empresa *'), { target: { value: 'Empresa Teste' } });
    fireEvent.change(screen.getByLabelText('Seu e-mail *'), { target: { value: 'ana@empresa.test' } });
    fireEvent.change(screen.getByLabelText('Telefone / WhatsApp *'), { target: { value: '11999999999' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Enviar briefing/ }));

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('clique em Solicitar orçamento de novo');
    expect(alerta).not.toHaveTextContent('Meus orçamentos');
    expect(mocks.clearSubmissionAttempt).toHaveBeenCalled();
    expect(mocks.track).toHaveBeenCalledWith('quote_submission_failed', { item_count: 1, reason: 'conflict' });
  });

  it('com área do cliente, menciona Meus orçamentos', async () => {
    mocks.user = { id: 'u1', email: 'ana@empresa.test' };
    renderPage();
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('Empresa *'), { target: { value: 'Empresa Teste' } });
    fireEvent.change(screen.getByLabelText('Seu e-mail *'), { target: { value: 'ana@empresa.test' } });
    fireEvent.change(screen.getByLabelText('Telefone / WhatsApp *'), { target: { value: '11999999999' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Enviar briefing/ }));

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('Confira se ele chegou em Meus orçamentos');
  });
});

describe('anexo pendente anunciado como impedimento (CA 077)', () => {
  const fillBasics = () => {
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('Empresa *'), { target: { value: 'Empresa Teste' } });
    fireEvent.change(screen.getByLabelText('Seu e-mail *'), { target: { value: 'ana@empresa.test' } });
    fireEvent.change(screen.getByLabelText('Telefone / WhatsApp *'), { target: { value: '11999999999' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
  };

  beforeEach(() => {
    mocks.submitQuoteRequest.mockReset();
    mocks.submitQuoteRequest.mockResolvedValue({ mode: 'endpoint', requestId: 'r-1', confirmations: { email: 'sent', whatsapp: 'unavailable' } });
  });
  afterEach(cleanup);

  it('mantem o anuncio como status quando nao ha impedimento', async () => {
    renderPage();
    fillBasics();
    fireEvent.click(screen.getByRole('button', { name: /Enviar briefing/ }));
    expect(await screen.findByRole('link', { name: /Acompanhar meus briefings e orçamentos/ })).toBeInTheDocument();
    expect(screen.queryByText(/v.inculo dos arquivos pendente/)).toBeNull();
  });
});

describe('conta como beneficio opcional no formulario (PF-28)', () => {
  afterEach(() => {
    cleanup();
    mocks.user = null;
  });

  it('explica o beneficio e deixa claro que a conta e opcional', () => {
    renderPage();
    const aviso = screen.getByText(/n.o exige conta/);
    expect(aviso).toHaveTextContent('histórico');
    expect(screen.getByRole('link', { name: 'Entrar ou criar conta' })).toHaveAttribute('href', '/entrar?next=/orcamento');
  });

  it('nao convida a entrar quem ja esta logado', () => {
    mocks.user = { id: 'u-1', email: 'ana@empresa.test' } as { id: string };
    renderPage();
    expect(screen.queryByText(/n.o exige conta/)).toBeNull();
  });
});

// E-184: o nome técnico do campo (`items[0].quantity`) não pode aparecer na
// tela; o visitante lê o convite a revisar os campos marcados.
describe('mensagem técnica do servidor (E-184)', () => {
  beforeEach(() => {
    mocks.resetCampaign();
    mocks.track.mockClear();
    mocks.submitQuoteRequest.mockReset();
    mocks.submitQuoteRequest.mockRejectedValue(Object.assign(new Error('Confira os campos destacados e tente novamente.'), { fields: [] }));
  });
  afterEach(() => cleanup());

  it('mostra o texto genérico em vez da frase com o nome interno do campo', async () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('Empresa *'), { target: { value: 'Empresa Teste' } });
    fireEvent.change(screen.getByLabelText('Seu e-mail *'), { target: { value: 'ana@empresa.test' } });
    fireEvent.change(screen.getByLabelText('Telefone / WhatsApp *'), { target: { value: '11999999999' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Enviar briefing/ }));

    await screen.findByText('Confira os campos destacados e tente novamente.');
    expect(screen.queryByText(/items\[0\]\.quantity/)).toBeNull();
  });
});

describe('etapas do briefing no topo (E-094)', () => {
  beforeEach(() => {
    mocks.resetCampaign();
    mocks.items[0]!.productUnavailable = false;
    mocks.items[0]!.variantUnavailable = false;
  });
  afterEach(() => { cleanup(); mocks.items[0]!.productUnavailable = false; mocks.items[0]!.variantUnavailable = false; });

  it('marca o passo futuro com a classe que recebe a cor de contraste suficiente', () => {
    renderPage();
    const steps = screen.getAllByRole('listitem').filter((item) => item.closest('.quote-steps'));
    expect(steps.map((item) => item.className)).toEqual(['is-complete', 'is-current', 'is-pending']);
    expect(steps[2]).toHaveTextContent('Curadoria');
  });
});

describe('foco no alerta de indisponibilidade (E-093)', () => {
  beforeEach(() => {
    mocks.resetCampaign();
    mocks.items[0]!.productUnavailable = true;
  });
  afterEach(() => { cleanup(); mocks.items[0]!.productUnavailable = false; });

  it('envio com referência indisponível leva o foco para o alerta', async () => {
    renderPage();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveClass('quote-availability-alert');
    fireEvent.click(screen.getByRole('button', { name: /Enviar briefing/ }));
    await waitFor(() => expect(alert).toHaveFocus());
    expect(mocks.submitQuoteRequest).not.toHaveBeenCalled();
  });
});

describe('campo recusado pelo servidor (E-034)', () => {
  beforeEach(async () => {
    mocks.resetCampaign();
    mocks.track.mockClear();
    mocks.submitQuoteRequest.mockReset();
    const { ClientRequestError } = await import('../lib/http');
    mocks.submitQuoteRequest.mockRejectedValue(new ClientRequestError('Informe um telefone com DDD válido.', 422, 'validation_failed', [
      { field: 'contact.phone', code: 'invalid_format', message: 'Informe um telefone com DDD válido.' },
      { field: 'items[0].quantity', code: 'out_of_range', message: 'O campo items[0].quantity é inválido.' },
    ]));
  });
  afterEach(() => cleanup());

  it('marca o telefone recusado com aria-invalid, descreve o motivo e leva o foco até ele', async () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.change(screen.getByLabelText('Empresa *'), { target: { value: 'Empresa Teste' } });
    fireEvent.change(screen.getByLabelText('Seu e-mail *'), { target: { value: 'ana@empresa.test' } });
    fireEvent.change(screen.getByLabelText('Telefone / WhatsApp *'), { target: { value: '11999999999' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Enviar briefing/ }));

    const phone = screen.getByLabelText('Telefone / WhatsApp *');
    await waitFor(() => expect(phone).toHaveAttribute('aria-invalid', 'true'));
    expect(screen.getAllByText('Informe um telefone com DDD válido.').length).toBeGreaterThan(0);
    await waitFor(() => expect(phone).toHaveFocus(), { timeout: 3000 });
  });
});

// PF-120: `briefing_abandoned` estava declarado em src/lib/analytics.ts, com
// teste de unidade do contrato, e sem nenhum chamador de produção. Sem ele,
// briefing aberto e abandonado não se distingue de briefing nunca aberto: o
// funil ficava sem o denominador do par `briefing_started`.
describe('abandono do briefing (PF-120)', () => {
  const abandonCalls = () => mocks.track.mock.calls.filter(([name]) => name === 'briefing_abandoned');

  beforeEach(() => {
    mocks.resetCampaign();
    mocks.track.mockClear();
    mocks.submitQuoteRequest.mockReset();
    mocks.submitQuoteRequest.mockResolvedValue({
      mode: 'endpoint', requestId: 'aband-1', confirmations: { email: 'sent', whatsapp: 'unavailable' },
    });
  });
  afterEach(() => { cleanup(); mocks.track.mockClear(); });

  it('sai ao deixar a rota sem enviar, sem nenhum campo tocado', () => {
    // `filled_fields` nasce em 1: o nome da ação vem do título da seleção
    // salva no carrinho, não de digitação nesta tela.
    const view = renderPage();
    view.unmount();
    expect(abandonCalls()).toEqual([['briefing_abandoned', { last_field: 'none', filled_fields: 1 }]]);
  });

  it('informa o último campo de contato tocado e quantos ficaram preenchidos', () => {
    const view = renderPage();
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana' } });
    fireEvent.change(screen.getByLabelText('Seu e-mail *'), { target: { value: 'ana@empresa.test' } });
    view.unmount();
    expect(abandonCalls()).toEqual([['briefing_abandoned', { last_field: 'email', filled_fields: 3 }]]);
  });

  it('também reconhece campo do resumo, não só do contato', () => {
    const view = renderPage();
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana' } });
    fireEvent.change(screen.getByLabelText(/Investimento considerado/), { target: { value: 'por-pessoa' } });
    view.unmount();
    expect(abandonCalls()).toEqual([['briefing_abandoned', { last_field: 'budgetScope', filled_fields: 3 }]]);
  });

  it('não sai quando o briefing foi enviado: envio confirmado não é abandono', async () => {
    const view = renderPage();
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana' } });
    fireEvent.change(screen.getByLabelText('Empresa *'), { target: { value: 'Empresa Teste' } });
    fireEvent.change(screen.getByLabelText('Seu e-mail *'), { target: { value: 'ana@empresa.test' } });
    fireEvent.change(screen.getByLabelText('Telefone / WhatsApp *'), { target: { value: '(11) 99999-9999' } });
    fireEvent.click(screen.getByLabelText(/Li o aviso de privacidade/));
    fireEvent.click(screen.getByRole('button', { name: /Enviar briefing/ }));
    await waitFor(() => expect(mocks.submitQuoteRequest).toHaveBeenCalled());
    await screen.findByRole('button', { name: 'Ficou claro' });
    view.unmount();
    expect(abandonCalls()).toEqual([]);
  });
});

// N-160: três eventos estavam declarados no contrato de src/lib/analytics.ts e
// nunca eram disparados. O funil não via em qual campo o visitante para, nem
// quantos retomam rascunho, nem quantos o descartam.
describe('eventos de funil dentro do briefing (N-160)', () => {
  const chamadas = (nome: string) => mocks.track.mock.calls.filter(([evento]) => evento === nome);

  beforeEach(() => {
    mocks.resetCampaign();
    mocks.track.mockClear();
    mocks.draftAgeMs = undefined;
  });
  afterEach(() => { cleanup(); mocks.track.mockClear(); mocks.draftAgeMs = undefined; });

  it('valida\u00e7\u00e3o falhada nomeia o campo, nunca o valor digitado', () => {
    renderPage();
    const telefone = screen.getByLabelText('Telefone / WhatsApp *');
    fireEvent.change(telefone, { target: { value: '119' } });
    fireEvent.blur(telefone);
    expect(chamadas('quote_validation_failed')).toEqual([['quote_validation_failed', { field: 'phone' }]]);
    expect(JSON.stringify(chamadas('quote_validation_failed'))).not.toContain('119');
  });

  it('campo v\u00e1lido no blur n\u00e3o gera evento de falha', () => {
    renderPage();
    const nome = screen.getByLabelText('Seu nome *');
    fireEvent.change(nome, { target: { value: 'Ana Souza' } });
    fireEvent.blur(nome);
    expect(chamadas('quote_validation_failed')).toEqual([]);
  });

  it('rascunho recuperado anuncia a faixa de idade, uma vez s\u00f3', () => {
    mocks.draftAgeMs = 2 * 60 * 60 * 1000;
    renderPage();
    expect(chamadas('quote_draft_resumed')).toEqual([['quote_draft_resumed', { age_band: 'ate-1d', item_count: 1 }]]);
  });

  it('sem rascunho recuperado n\u00e3o h\u00e1 retomada: a aus\u00eancia de idade \u00e9 a guarda', () => {
    renderPage();
    expect(chamadas('quote_draft_resumed')).toEqual([]);
  });

  it('descartar o rascunho a pedido do visitante anuncia a faixa', () => {
    mocks.draftAgeMs = 30 * 60 * 1000;
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /Apagar rascunho/i }));
    expect(chamadas('quote_draft_discarded')).toEqual([['quote_draft_discarded', { age_band: 'ate-1h' }]]);
  });

// N-143: apagar o rascunho era a unica acao sem volta da tela; agora devolve o
// que o visitante digitou e regrava o rascunho.
describe('desfazer ao apagar o rascunho (N-143)', () => {
  afterEach(() => cleanup());

  it('devolve o que foi digitado e regrava o rascunho', async () => {
    const draftModule = await import('../lib/quoteDraft');
    renderPage();
    fireEvent.change(screen.getByLabelText('Seu nome *'), { target: { value: 'Ana Souza' } });
    fireEvent.click(screen.getByRole('button', { name: /Apagar rascunho/i }));

    const esvaziado = screen.getByLabelText('Seu nome *') as HTMLInputElement;
    expect(esvaziado.value).toBe('');
    fireEvent.click(screen.getByRole('button', { name: /^Desfazer$/i }));

    expect((screen.getByLabelText('Seu nome *') as HTMLInputElement).value).toBe('Ana Souza');
    expect(screen.queryByRole('button', { name: /^Desfazer$/i })).toBeNull();
    expect(vi.mocked(draftModule.saveQuoteDraft)).toHaveBeenCalledWith(
      expect.objectContaining({ contact: expect.objectContaining({ name: 'Ana Souza' }) }),
    );
  });
});

describe('conversa com contexto no orçamento (Z-229)', () => {
  beforeEach(() => {
    mocks.resetCampaign();
    mocks.track.mockClear();
  });
  afterEach(() => { cleanup(); mocks.track.mockClear(); });

  it('mede o clique no WhatsApp pré-preenchido com o nome do anexo C', () => {
    renderPage();
    const link = screen.getByRole('link', { name: /Prefere falar direto\? Abrir no WhatsApp com este contexto/ });
    fireEvent.click(link);
    expect(mocks.track).toHaveBeenCalledWith('whatsapp_opened', { placement: 'utility' });
    expect(mocks.track).toHaveBeenCalledWith('contact_whatsapp_prefilled', { origem: 'catalogo' });
  });
});
});
