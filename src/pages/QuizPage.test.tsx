import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const setCampaign = vi.fn();
const cartState = vi.hoisted(() => ({ campaign: undefined as { source: string; audience?: string } | undefined }));

vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../context/quoteCart', () => ({
  useQuoteCart: () => ({ items: [], campaign: cartState.campaign, setCampaign, addKit: vi.fn(), setDrawerOpen: vi.fn() }),
}));
const trackMock = vi.hoisted(() => vi.fn());
vi.mock('../lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/analytics')>()),
  trackFunnelEvent: trackMock,
}));
vi.mock('../lib/hooks', () => ({
  useCatalog: () => ({
    data: {
      products: [{ id: 'p1', slug: 'mochila', name: 'Mochila Aurora', sku: 'MO-42', imageUrl: '/x.svg', minQuantity: 10, colors: [] }],
      total: 1, page: 1, pageSize: 6,
    },
    loading: false, error: null, stale: false,
  }),
}));

import QuizPage from './QuizPage';
import { STORAGE_KEYS } from '../lib/storageKeys';
import { loadQuoteDraft } from '../lib/quoteDraft';

const ANSWERS_KEY = STORAGE_KEYS.quizAnswers.name;

function renderPage() {
  return render(<MemoryRouter initialEntries={['/quiz']}><QuizPage /></MemoryRouter>);
}

async function responderate(step: number) {
  // Clica sempre na primeira opcao da etapa, que avanca em um toque.
  const options = screen.getAllByRole('listitem').flatMap((item) => Array.from(item.querySelectorAll('button'))).filter((button) => button.hasAttribute('aria-pressed'));
  await userEvent.click(options[0]!);
  expect(screen.getByRole('status')).toHaveTextContent(`${step + 1} de 8`);
}

/** Z-087/Z-088: a verba avança ao escolher a faixa; o alcance é opcional. */
async function avancarVerba(step: number, alcance?: 'Por pessoa' | 'Total da ação') {
  if (alcance) await userEvent.click(screen.getByRole('button', { name: alcance }));
  await userEvent.click(screen.getByRole('button', { name: /^Até R\$ 25/ }));
  expect(screen.getByRole('status')).toHaveTextContent(`${step + 1} de 8`);
}

describe('quiz de campanha (Z-089/Z-090)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    setCampaign.mockClear();
    trackMock.mockClear();
    cartState.campaign = undefined;
  });
  afterEach(() => vi.clearAllMocks());

  it('mostra uma pergunta por tela com progresso e aceita pular para o catálogo', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Para quem é a sua campanha?');
    expect(screen.getByRole('status')).toHaveTextContent('1 de 8');
    expect(screen.getByRole('link', { name: /Ver o catálogo/ })).toHaveAttribute('href', '/catalogo');
    expect(screen.getByRole('button', { name: /Pular esta pergunta/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Voltar/ })).toBeDisabled();
  });

  it('uma resposta avanca, guarda no navegador e o botao volta preserva a escolha', async () => {
    renderPage();
    await responderate(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('O que está acontecendo?');
    const saved = JSON.parse(window.localStorage.getItem(ANSWERS_KEY) ?? '{}');
    expect(saved.selection.audience).toBe('clientes');
    await responderate(2);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Quantas pessoas, aproximadamente?');
    expect(JSON.parse(window.localStorage.getItem(ANSWERS_KEY) ?? '{}').selection.moment).toBe('onboarding');
    await userEvent.click(screen.getByRole('button', { name: /Voltar/ }));
    const onboarding = screen.getByRole('button', { name: /Onboarding/ });
    expect(onboarding).toHaveAttribute('aria-pressed', 'true');
  });

  // Z-102: a resposta do feed já é a pergunta 1; o quiz não repete o público.
  it('abre na pergunta 2 quando o público já veio do feed', async () => {
    cartState.campaign = { source: 'feed', audience: 'colaboradores' };
    renderPage();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('O que está acontecendo?');
    expect(screen.getByRole('status')).toHaveTextContent('2 de 8');
    expect(screen.queryByRole('button', { name: 'Colaboradores' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Voltar/ }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Para quem é a sua campanha?');
    expect(screen.getByRole('button', { name: /Colaboradores/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('termina no resultado imprimivel e leva as respostas e o prazo ao briefing', async () => {
    renderPage();
    await responderate(1);
    await responderate(2);
    await responderate(3);
    await responderate(4);
    await responderate(5);
    expect(screen.getByRole('status')).toHaveTextContent('6 de 8');
    await avancarVerba(6, 'Por pessoa');
    const date = screen.getByLabelText(/Data pretendida/);
    await userEvent.type(date, '2027-03-10');
    await userEvent.click(screen.getByRole('button', { name: /Continuar/ }));
    // `type` no elemento `date`/`text` interpreta espaço como tecla ignorada; aqui o
    // nome chega colando, como no celular.
    await userEvent.click(screen.getByLabelText(/Nome da campanha/));
    await userEvent.paste('Kickoff 2027');
    await userEvent.click(screen.getByRole('button', { name: /Ver o resultado/ }));

    const card = document.querySelector('.quiz-result__card') as HTMLElement;
    expect(within(card).getByRole('heading', { level: 1 })).toHaveTextContent('Kickoff 2027');
    expect(within(card).getByText(/Três mecânicas para a experiência/)).toBeInTheDocument();
    expect(within(card).getAllByRole('listitem').length).toBeGreaterThanOrEqual(3);
    expect(within(card).getByText(/^promobrindes\.com\.br/)).toBeInTheDocument();
    expect(setCampaign).toHaveBeenCalledWith(expect.objectContaining({ source: 'finder', moment: 'onboarding' }));
    await waitFor(() => expect(loadQuoteDraft().briefing.eventDate).toBe('2027-03-10'));
    // Z-091: o nome dado no quiz vira o nome da acao no briefing do pedido.
    expect(loadQuoteDraft().briefing.actionName).toBe('Kickoff 2027');
    // Z-087: a verba e o alcance escolhidos no quiz chegam ao pedido.
    expect(loadQuoteDraft().briefing.budgetRange).toBe('ate-25');
    expect(loadQuoteDraft().briefing.budgetScope).toBe('por-pessoa');
    expect(trackMock).toHaveBeenCalledWith('quiz_finish', expect.anything());
  });

  it('pular todas as perguntas entrega o resultado neutro e nao grava campanha', async () => {
    renderPage();
    // C12: "ainda não sei" em tudo — cada etapa é pulada, nenhuma é respondida.
    for (const step of [1, 2, 3, 4, 5]) {
      await userEvent.click(screen.getByRole('button', { name: /Pular esta pergunta/ }));
      expect(screen.getByRole('status')).toHaveTextContent(`${step + 1} de 8`);
    }
    await userEvent.click(screen.getByRole('button', { name: /Pular esta pergunta/ }));
    await userEvent.click(screen.getByRole('button', { name: /Sem data/ }));
    await userEvent.click(screen.getByRole('button', { name: /Ver o resultado/ }));
    const card = document.querySelector('.quiz-result__card') as HTMLElement;
    expect(within(card).getByRole('heading', { level: 1 })).toHaveTextContent('Explorar com calma');
    expect(card.querySelectorAll('.quiz-result__mechanics li')).toHaveLength(3);
    expect(setCampaign).not.toHaveBeenCalled();
  });

  it('a verba escolhida vira numero na tela e conversa com o alcance (Z-155)', async () => {
    renderPage();
    // Z-155 mora na pergunta 6 de 8: chega l? respondendo as cinco anteriores.
    for (let passo = 0; passo < 5; passo += 1) await responderate(passo + 1);

    // A verba ainda n?o foi escolhida: nada de n?mero inventado.
    expect(document.querySelector('.quiz-step__budget-fit')).toBeNull();

    // Escolher a faixa avanca (Z-087), ent?o a conversa aparece antes do clique final:
    // volta uma etapa para ver a mensagem com a verba j? escolhida.
    await userEvent.click(screen.getByRole('button', { name: /^R\$ 51 a R\$ 100/ }));
    expect(screen.getByRole('status')).toHaveTextContent('7 de 8');
    await userEvent.click(screen.getByRole('button', { name: /voltar/i }));

    // toLocaleString('pt-BR') usa espa?o n?o separ?vel entre "R$" e o n?mero.
    const encaixe = await screen.findByText(/a pe\S?a fica em torno de R\$\s*100 por pessoa/u);
    expect(encaixe).toBeVisible();
    // C13: a frase mostra o caminho e nunca bloqueia a pessoa.
    expect(encaixe).toHaveTextContent('cabe para');
  });

  it('baixa o cartao do resultado e anuncia quando termina (Z-094)', async () => {
    const toBlob = vi.fn((callback: BlobCallback) => callback(new Blob(['png'], { type: 'image/png' })));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      fillRect: vi.fn(),
      fillText: vi.fn(),
      measureText: (text: string) => ({ width: text.length * 20 }),
      fillStyle: '',
      font: '',
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(toBlob);
    const createObjectURL = vi.fn(() => 'blob:cartao');
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    renderPage();
    for (const step of [1, 2, 3, 4, 5]) {
      await userEvent.click(screen.getByRole('button', { name: /Pular esta pergunta/ }));
      expect(screen.getByRole('status')).toHaveTextContent(`${step + 1} de 8`);
    }
    await userEvent.click(screen.getByRole('button', { name: /Pular esta pergunta/ }));
    await userEvent.click(screen.getByRole('button', { name: /Sem data/ }));
    await userEvent.click(screen.getByRole('button', { name: /Ver o resultado/ }));

    await userEvent.click(screen.getByRole('button', { name: /Baixar cartão/ }));
    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/png');
    const link = click.mock.instances[0] as unknown as HTMLAnchorElement;
    expect(link.download).toMatch(/^promo-brindes-.*-story\.png$/);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:cartao');
    await waitFor(() => expect(screen.getByText(/Cartão salvo/)).toBeInTheDocument());
  });

  it('o cartão baixado leva a etiqueta de quantidade que aparece no resultado', async () => {
    const fillText = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      fillRect: vi.fn(),
      fillText,
      measureText: (text: string) => ({ width: text.length * 20 }),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => callback(new Blob(['png'])));
    Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:cartao'), revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    renderPage();
    for (const step of [1, 2, 3, 4, 5]) await responderate(step);
    await userEvent.click(screen.getByRole('button', { name: /Pular esta pergunta/ }));
    await userEvent.click(screen.getByRole('button', { name: /Sem data/ }));
    await userEvent.click(screen.getByRole('button', { name: /Ver o resultado/ }));
    const chips = screen.getByRole('list', { name: 'Resumo das respostas' });
    expect(within(chips).getByText('Até 50 peças')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Baixar cartão/ }));
    await waitFor(() => expect(screen.getByText(/Cartão salvo/)).toBeInTheDocument());
    expect(fillText.mock.calls.map(([text]) => text)).toContain('Até 50 peças');
  });

  it('sem canvas abre a capa publicada em tamanho de story (Z-092)', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);

    renderPage();
    for (const step of [1, 2, 3, 4, 5]) {
      await userEvent.click(screen.getByRole('button', { name: /Pular esta pergunta/ }));
      expect(screen.getByRole('status')).toHaveTextContent(`${step + 1} de 8`);
    }
    await userEvent.click(screen.getByRole('button', { name: /Pular esta pergunta/ }));
    await userEvent.click(screen.getByRole('button', { name: /Sem data/ }));
    await userEvent.click(screen.getByRole('button', { name: /Ver o resultado/ }));

    await userEvent.click(screen.getByRole('button', { name: /Baixar cartão/ }));
    await waitFor(() => expect(open).toHaveBeenCalledWith('/images/og/campanha-stories.png', '_blank', 'noopener'));
    await waitFor(() => expect(screen.getByText(/Abrindo a capa/)).toBeInTheDocument());
  });
});

describe('quiz — convite para "Me dá uma ideia"', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    cartState.campaign = undefined;
    window.localStorage.setItem(ANSWERS_KEY, JSON.stringify({
      selection: { moment: 'evento', audience: 'clientes', scale: 'pequeno', mood: 'sofisticado' },
      deadline: '', campaignName: 'Campanha Aurora', step: 5, done: true,
    }));
  });
  afterEach(() => vi.unstubAllEnvs());

  it('com a tela desligada, o resultado não leva a ela', () => {
    vi.stubEnv('VITE_IDEAS_AI', '');
    renderPage();
    expect(screen.getByRole('link', { name: 'Montar um kit' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Quero caminhos de campanha/ })).toBeNull();
  });

  it('com a tela ligada, o resultado leva a ela com a faixa preenchida', () => {
    vi.stubEnv('VITE_IDEAS_AI', 'on');
    renderPage();
    expect(screen.getByRole('link', { name: /Quero caminhos de campanha/ })).toHaveAttribute('href', expect.stringContaining('/ideia?origem=quiz'));
  });
});
