import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { trackMock } = vi.hoisted(() => ({ trackMock: vi.fn() }));
vi.mock('@vercel/analytics', () => ({ track: trackMock }));

import appSource from '../App.tsx?raw';
// O anexo C é lido como texto pelo bundler: o teste roda no ambiente do site,
// onde `node:fs` não existe e o tsconfig não carrega tipos de Node.
import anexoC from '../../docs/plano-z/06-lotes-e-anexos.md?raw';
import { ALLOWED_PROPERTIES, briefingAssetSizeBand, draftAgeBand, FEED_VIEW_ITEM_LIMIT, firstSelectionBand, positionBand, redactAnalyticsPathname, redactAnalyticsUrl, redactSpeedInsightsUrl, redactTelemetryUrl, selectFeedViewSession, shouldTrackFeedItemView, trackFunnelEvent, trackNavigationUsed, Z_FUNNEL_EVENTS } from './analytics';

describe('instrumentação segura', () => {
  beforeEach(() => trackMock.mockClear());

  it('remove query string e fragmento antes de enviar pageview', () => {
    expect(redactAnalyticsUrl({ type: 'pageview', url: 'https://promo.test/catalogo?q=email%40empresa.com#filtro' })).toEqual({
      type: 'pageview',
      url: 'https://promo.test/catalogo',
    });
    expect(redactAnalyticsUrl({ type: 'event', url: 'http://[' })).toBeNull();
  });

  it('normaliza identificadores da área privada antes do pageview', () => {
    expect(redactAnalyticsUrl({ type: 'pageview', url: 'https://promo.test/minha-conta/orcamentos/11111111-1111-4111-8111-111111111111?utm=teste' })).toMatchObject({
      url: 'https://promo.test/minha-conta/orcamentos/:id',
    });
    expect(redactAnalyticsUrl({ type: 'pageview', url: 'https://promo.test/selecoes/compartilhada?s=segredo' })).toMatchObject({
      url: 'https://promo.test/selecoes/compartilhada',
    });
    expect(redactAnalyticsUrl({ type: 'pageview', url: 'https://promo.test/produto/bolsa-personalizada-123' })).toMatchObject({
      url: 'https://promo.test/produto/:identifier',
    });
    expect(redactAnalyticsUrl({ type: 'pageview', url: 'https://promo.test/interno/cliente@empresa.test' })).toMatchObject({
      url: 'https://promo.test/pagina-nao-encontrada',
    });
  });

  it('aplica a mesma minimização de URL aos eventos de desempenho', () => {
    expect(redactTelemetryUrl({ name: 'LCP', value: 1800, url: 'https://promo.test/minha-conta/orcamentos/11111111-1111-4111-8111-111111111111?email=cliente%40teste' }))
      .toMatchObject({ name: 'LCP', value: 1800, url: 'https://promo.test/minha-conta/orcamentos/:id' });
  });

  it('emite somente propriedades agregadas do contrato fechado', () => {
    let observed: unknown;
    window.addEventListener('promo:analytics', (event) => { observed = (event as CustomEvent).detail; }, { once: true });
    trackFunnelEvent('search_started', { source: 'home', query_length: 18, suggestion: false, email: 'nao-enviar@empresa.com' } as never);
    expect(trackMock).toHaveBeenCalledWith('search_started', { source: 'home', query_length: 18, suggestion: false });
    expect(JSON.stringify(observed)).not.toMatch(/email|telefone|query_text|nome/i);
  });

  it('mede o conteudo editorial sem vazar a URL da curadoria', () => {
    trackFunnelEvent('idea_landing_viewed', { topic: 'onboarding', result_count: 7931 });
    expect(trackMock).toHaveBeenCalledWith('idea_landing_viewed', { topic: 'onboarding', result_count: 7931 });
    trackFunnelEvent('idea_catalog_opened', { topic: 'eventos', placement: 'hero', catalog_url: '/catalogo?momento=evento' } as never);
    expect(trackMock).toHaveBeenCalledWith('idea_catalog_opened', { topic: 'eventos', placement: 'hero' });
  });

  it('registra clareza, resumo editado e conflito sem aceitar texto livre', () => {
    trackFunnelEvent('feedback_answered', { scope: 'envio', answer: 'parcial', has_campaign: true, comment: 'achei confuso' } as never);
    expect(trackMock).toHaveBeenCalledWith('feedback_answered', { scope: 'envio', answer: 'parcial', has_campaign: true });
    trackFunnelEvent('feedback_declined', { scope: 'envio', has_campaign: false, comment: 'prefiro nao' } as never);
    expect(trackMock).toHaveBeenCalledWith('feedback_declined', { scope: 'envio', has_campaign: false });
    trackFunnelEvent('summary_edited', { field: 'actionName', filled: true, value: 'Kit Confidencial 2027' } as never);
    expect(trackMock).toHaveBeenCalledWith('summary_edited', { field: 'actionName', filled: true });
    trackFunnelEvent('campaign_context_adjusted', { resolution: 'removida', fields: 3, moment: 'evento' } as never);
    expect(trackMock).toHaveBeenCalledWith('campaign_context_adjusted', { resolution: 'removida', fields: 3 });
    expect(JSON.stringify(trackMock.mock.calls)).not.toMatch(/Kit Confidencial|achei confuso|prefiro nao/);
  });

  it('mede a biblioteca sem enviar o texto pesquisado', () => {
    trackFunnelEvent('catalog_library_filtered', {
      theme: 'events',
      has_query: true,
      result_count: 2,
      query: 'evento da Empresa Secreta',
    } as never);
    expect(trackMock).toHaveBeenCalledWith('catalog_library_filtered', {
      theme: 'events',
      has_query: true,
      result_count: 2,
    });
  });

  it('mede a área do cliente sem enviar identidade ou protocolo', () => {
    trackFunnelEvent('customer_history_viewed', { result_count: 3, has_filter: true, email: 'cliente@empresa.com' } as never);
    expect(trackMock).toHaveBeenCalledWith('customer_history_viewed', { result_count: 3, has_filter: true });
  });
});

describe('uso da orientacao (N-073)', () => {
  it('mede o item de menu ativo e a trilha com origem e destino redigidos', () => {
    window.history.pushState({}, '', '/catalogo?q=caneca&cor=preto');
    trackNavigationUsed('header', '/catalogo');
    expect(trackMock).toHaveBeenCalledWith('navigation_used', { surface: 'header', destination: '/catalogo', origin: '/catalogo' });
    trackMock.mockClear();
    trackNavigationUsed('breadcrumb', '/ideias/eventos');
    expect(trackMock).toHaveBeenCalledWith('navigation_used', { surface: 'breadcrumb', destination: '/ideias/:topic', origin: '/catalogo' });
    window.history.pushState({}, '', '/');
  });

  // N-027: o "voltar" pelo histórico e o retorno a um destino nomeado não podem
  // cair na mesma fatia; a superficie `back` é a que separa os dois.
  it('mede o voltar pelo histórico como superficie separada (N-027)', () => {
    trackNavigationUsed('back', '/catalogo');
    expect(trackMock).toHaveBeenCalledWith('navigation_used', { surface: 'back', destination: '/catalogo', origin: '/' });
  });

  it('distingue o retorno aos resultados do nivel anterior da trilha', () => {
    trackNavigationUsed('back_to_results', '/catalogo');
    expect(trackMock).toHaveBeenCalledWith('navigation_used', expect.objectContaining({ surface: 'back_to_results', destination: '/catalogo' }));
  });
});

describe('eventos de selecao e link compartilhado', () => {
  it('nao deixa passar propriedade fora da allowlist nos eventos novos', () => {
    trackFunnelEvent('selection_item_removed', { item_count: 2, via: 'clear', product_id: 'segredo' } as never);
    expect(trackMock).toHaveBeenCalledWith('selection_item_removed', { item_count: 2, via: 'clear' });
    trackMock.mockClear();
    trackFunnelEvent('shared_selection_opened', { item_count: 3, persistent: true, token: 'abc' } as never);
    expect(trackMock).toHaveBeenCalledWith('shared_selection_opened', { item_count: 3, persistent: true });
  });
});

describe('faixa de tamanho do anexo', () => {
  it('agrupa o byte em faixas para nao virar identificador do arquivo', () => {
    expect(briefingAssetSizeBand(1024 * 1024)).toBe('ate-1mb');
    expect(briefingAssetSizeBand(1024 * 1024 + 1)).toBe('ate-5mb');
    expect(briefingAssetSizeBand(5 * 1024 * 1024)).toBe('ate-5mb');
    expect(briefingAssetSizeBand(5 * 1024 * 1024 + 1)).toBe('acima-5mb');
  });
});

describe('redacao cobre o que sai da conta sem virar identificador', () => {
  it('rota privada com slug de produto nao vaza o nome do produto', () => {
    const out = redactTelemetryUrl({ url: 'https://promo.test/produto/garrafa-inox-cliente-x?utm_source=email' });
    expect(out?.url).toBe('https://promo.test/produto/:identifier');
    expect(out?.url).not.toContain('garrafa');
  });

  it('id de orcamento de outra conta some, mas a rota continua contavel', () => {
    const a = redactTelemetryUrl({ url: 'https://promo.test/minha-conta/orcamentos/aaaaaaaa-1111-4111-8111-111111111111' });
    const b = redactTelemetryUrl({ url: 'https://promo.test/minha-conta/orcamentos/bbbbbbbb-2222-4222-8222-222222222222' });
    expect(a?.url).toBe(b?.url);
  });

  it('rota desconhecida nao atravessa a redacao', () => {
    expect(redactTelemetryUrl({ url: 'https://promo.test/checkout/segredo-do-cliente' })?.url).toBe('https://promo.test/pagina-nao-encontrada');
  });

  it('URL relativa usa a origem da janela e preserva o caminho publico', () => {
    expect(redactTelemetryUrl({ url: '/catalogo?q=caneca' })?.url).toBe(`${window.location.origin}/catalogo`);
  });
});

describe('página não encontrada separada de rota não listada (N-196)', () => {
  it('a 404 tem nome próprio e a rota interna conhecida continua fora do painel', () => {
    expect(redactAnalyticsPathname('/link-quebrado')).toBe('/pagina-nao-encontrada');
    expect(redactAnalyticsPathname('/produto/a/b')).toBe('/pagina-nao-encontrada');
    expect(redactAnalyticsPathname('/admin/orcamentos')).toBe('/rota-nao-listada');
  });

  it('segue o roteador em caixa e barra final, sem contar rota válida como 404', () => {
    expect(redactAnalyticsPathname('/catalogo/')).toBe('/catalogo');
    expect(redactAnalyticsPathname('/Catalogo')).toBe('/catalogo');
    expect(redactAnalyticsPathname('/admin/orcamentos/')).toBe('/rota-nao-listada');
  });

  it('nenhuma rota aparece duas vezes no App.tsx', () => {
    // Rota repetida e residuo de merge: o React Router fica com a primeira e a
    // segunda vira codigo morto. Silencioso, por isso o guard fica aqui.
    const paths = [...appSource.matchAll(/<Route path="([^"]+)"/g)].map((match) => match[1] ?? '');
    const repetidas = paths.filter((path, index) => paths.indexOf(path) !== index);
    expect(repetidas).toEqual([]);
  });

  it('toda rota declarada no App.tsx é reconhecida, nunca vira 404', () => {
    const paths = [...appSource.matchAll(/<Route path="([^"]+)"/g)].map((match) => match[1] ?? '').filter((path) => path && path !== '*');
    expect(paths.length).toBeGreaterThan(10);
    for (const path of paths) {
      expect(redactAnalyticsPathname(path.replace(/:[^/]+/g, 'valor-qualquer')), path).not.toBe('/pagina-nao-encontrada');
    }
  });
});

describe('contrato dos eventos do lote L02', () => {
  beforeEach(() => trackMock.mockClear());

  it('origem e destino de navegação saem redigidos, sem query nem identificador', () => {
    trackFunnelEvent('navigation_used', {
      surface: 'breadcrumb',
      destination: '/produto/caneca-cliente-x?utm_source=email#topo',
      origin: '/minha-conta/orcamentos/11111111-1111-4111-8111-111111111111?email=cliente%40empresa.test',
      label: 'Caneca da Empresa X',
    } as never);
    expect(trackMock).toHaveBeenCalledWith('navigation_used', {
      surface: 'breadcrumb',
      destination: '/produto/:identifier',
      origin: '/minha-conta/orcamentos/:id',
    });
    expect(JSON.stringify(trackMock.mock.calls)).not.toMatch(/caneca|cliente|utm|Empresa X/i);
  });

  it('abertura da seleção e das sobreposições leva o gatilho, não o conteúdo', () => {
    trackFunnelEvent('selection_opened', { trigger: 'header', item_count: 2, items: ['segredo'] } as never);
    expect(trackMock).toHaveBeenCalledWith('selection_opened', { trigger: 'header', item_count: 2 });
    trackFunnelEvent('overlay_opened', { overlay: 'filters', trigger: 'button' });
    expect(trackMock).toHaveBeenCalledWith('overlay_opened', { overlay: 'filters', trigger: 'button' });
    trackFunnelEvent('overlay_closed', { overlay: 'selection', via: 'escape' });
    expect(trackMock).toHaveBeenCalledWith('overlay_closed', { overlay: 'selection', via: 'escape' });
  });

  it('falha de carregamento e nova tentativa levam superfície, rota redigida e motivo', () => {
    trackFunnelEvent('load_failed', { surface: 'product', route: '/produto/mochila-cliente', reason: 'network', message: 'falhou para cliente@empresa.test' } as never);
    expect(trackMock).toHaveBeenCalledWith('load_failed', { surface: 'product', route: '/produto/:identifier', reason: 'network' });
    trackFunnelEvent('load_retried', { surface: 'catalog', route: '/catalogo?q=segredo' });
    expect(trackMock).toHaveBeenCalledWith('load_retried', { surface: 'catalog', route: '/catalogo' });
  });

  it('filtro aplicado leva dimensão e contagem, nunca o valor escolhido', () => {
    trackFunnelEvent('filter_changed', { dimension: 'cor', action: 'applied', active_filters: 2, value: 'azul-da-marca-x' } as never);
    expect(trackMock).toHaveBeenCalledWith('filter_changed', { dimension: 'cor', action: 'applied', active_filters: 2 });
  });

  it('briefing mede campo, rascunho e e-mail de reserva sem o que foi digitado', () => {
    trackFunnelEvent('quote_validation_failed', { field: 'email', value: 'cliente@empresa' } as never);
    expect(trackMock).toHaveBeenCalledWith('quote_validation_failed', { field: 'email' });
    trackFunnelEvent('quote_email_draft_opened', { item_count: 3, href: 'mailto:vendas@promo.test?body=Pessoa' } as never);
    expect(trackMock).toHaveBeenCalledWith('quote_email_draft_opened', { item_count: 3 });
    trackFunnelEvent('quote_draft_resumed', { age_band: draftAgeBand(3 * 60 * 60 * 1000), item_count: 1 });
    expect(trackMock).toHaveBeenCalledWith('quote_draft_resumed', { age_band: 'ate-1d', item_count: 1 });
    trackFunnelEvent('quote_draft_discarded', { age_band: 'ate-1h' });
    trackFunnelEvent('briefing_abandoned', { last_field: 'phone', filled_fields: 3, phone: '11999999999' } as never);
    expect(trackMock).toHaveBeenCalledWith('briefing_abandoned', { last_field: 'phone', filled_fields: 3 });
    trackFunnelEvent('kit_composition_started', { component_count: 1 });
    trackFunnelEvent('first_selection_made', { elapsed_band: firstSelectionBand(45_000) });
    expect(trackMock).toHaveBeenCalledWith('first_selection_made', { elapsed_band: 'ate-2min' });
    expect(JSON.stringify(trackMock.mock.calls)).not.toMatch(/cliente@|11999999999|mailto|Pessoa/);
  });

  it('origem editorial acompanha visita e seleção quando informada (NOVO-UX-06)', () => {
    trackFunnelEvent('product_saved', { product_id: 'p1', category_id: 'c1', has_color: false, source: 'idea', collection_id: 'onboarding' });
    expect(trackMock).toHaveBeenCalledWith('product_saved', { product_id: 'p1', category_id: 'c1', has_color: false, source: 'idea', collection_id: 'onboarding' });
    trackFunnelEvent('product_viewed', { product_id: 'p1', category_id: 'c1' });
    expect(trackMock).toHaveBeenLastCalledWith('product_viewed', { product_id: 'p1', category_id: 'c1' });
  });
});

describe('eventos das experiências novas (Z-008)', () => {
  beforeEach(() => trackMock.mockClear());

  // Nomes de propriedade que o contrato aceita nos eventos do anexo C: faixa,
  // enum, contagem ou identificador que o catálogo já usa. Texto livre não entra.
  const Z_PROPERTY_ALLOWLIST = new Set([
    'item_tipo', 'posicao_faixa', 'origem', 'surface', 'mode', 'tecnica_grupo', 'reason',
    'retorno', 'faixa_dias', 'result_count', 'quantity', 'item_count', 'template', 'pages',
    'moments', 'colors', 'slide_count', 'product_id',
    // Z-118: direcao da carta (guardar/descartar) e enum, nao texto livre.
    'direcao',
    // Z-181: se a pessoa pulou a abertura da caixa, tambem e enum sim/nao.
    'pulou',
    // Z-225: se o momento foi gravado na conta ou no navegador, enum sim/nao.
    'account',
    'total',
    // Z-145: quanto do video de uso foi assistido, em faixas de 25%.
    'faixa',
    // Z-206: o que a pessoa fez com a capa de aprovacao (copiar/imprimir).
    'acao',
    // Z-128: qual lado do duelo foi para a selecao, enum fechado.
    'escolha',
    // Z-256: de onde veio o pedido da previa com a marca (produto/feed/catalogo).
    'superficie',
    // Z-274: faixa de verba e de quantidade do pedido de ideia, par de enums fechados.
    'faixa_verba_qtd',
  ]);

  // Z-094: `swipe_campaign_link` mede o link da campanha do Modo escolha. Ele
  // nasceu nesta sessao, entao nao esta no documento do anexo C; sai da
  // comparacao literal para nao inventar linha no plano.
  const DEPOIS_DO_ANEXO = new Set(['swipe_campaign_link', 'moment_save', 'moment_ics', 'approval_share', 'approval_print']);

  it('os eventos do anexo C estão todos no mapa, sem repetição', () => {
    // A lista do anexo é o contrato: o texto do plano fala em "45 eventos", mas
    // ela enumera 46 ate a Z-072 somar `share_landing`. Comparar com o documento
    // impede que os dois divirjam.
    const anexo = anexoC
      .split('\n')
      .find((linha) => linha.startsWith('`feed_item_view`')) ?? '';
    const doAnexo = [...anexo.matchAll(/`([a-z_]+)`/g)].map((match) => match[1]);
    // A contagem do anexo acompanha o mapa: um lote novo que acrescente evento
    // não deixa este teste vermelho só porque o número ficou para trás.
    const noMapa = Z_FUNNEL_EVENTS.filter((name) => !DEPOIS_DO_ANEXO.has(name));
    expect(doAnexo).toHaveLength(noMapa.length);
    expect([...noMapa].sort()).toEqual([...doAnexo].sort());
    expect(new Set(Z_FUNNEL_EVENTS).size).toBe(Z_FUNNEL_EVENTS.length);
    for (const name of Z_FUNNEL_EVENTS) {
      expect(ALLOWED_PROPERTIES[name]).toBeDefined();
    }
  });

  it('nenhum evento novo aceita mais de duas propriedades', () => {
    for (const name of Z_FUNNEL_EVENTS) {
      expect(ALLOWED_PROPERTIES[name].length, name).toBeLessThanOrEqual(2);
      expect(ALLOWED_PROPERTIES[name].length, name).toBeGreaterThan(0);
    }
  });

  it('nenhuma propriedade nova é texto livre', () => {
    for (const name of Z_FUNNEL_EVENTS) {
      for (const key of ALLOWED_PROPERTIES[name]) {
        expect(Z_PROPERTY_ALLOWLIST.has(String(key)), `${name}.${String(key)}`).toBe(true);
      }
    }
  });

  it('descarta propriedade fora da lista branca e não vaza título nem nome de item', () => {
    trackFunnelEvent('feed_item_view', {
      item_tipo: 'produto',
      posicao_faixa: '6-20',
      titulo: 'Caneca da Empresa X',
      sku: '02469',
    } as never);
    expect(trackMock).toHaveBeenCalledWith('feed_item_view', { item_tipo: 'produto', posicao_faixa: '6-20' });
    expect(JSON.stringify(trackMock.mock.calls)).not.toMatch(/Caneca|Empresa X|02469/);
  });

  it('pedido de ideia sai com as faixas em uma propriedade, sem o texto do visitante (Z-274)', () => {
    trackFunnelEvent('idea_request', { origem: 'quiz', faixa_verba_qtd: '2-a-10-mil/201-500', texto: 'Empresa X' } as never);
    expect(trackMock).toHaveBeenCalledWith('idea_request', { origem: 'quiz', faixa_verba_qtd: '2-a-10-mil/201-500' });
  });

  it('mede início de sessão uma vez, com retorno em booleano e faixa de dias', () => {
    trackFunnelEvent('session_start', { retorno: 'sim', faixa_dias: '8-30', first_seen: '2026-11-01T10:00:00Z' } as never);
    expect(trackMock).toHaveBeenCalledWith('session_start', { retorno: 'sim', faixa_dias: '8-30' });
    trackFunnelEvent('session_start', { retorno: 'nao' });
    expect(trackMock).toHaveBeenLastCalledWith('session_start', { retorno: 'nao' });
    expect(JSON.stringify(trackMock.mock.calls)).not.toMatch(/2026-11-01/);
  });

  it('agrupa a posição em faixas fechadas nas bordas', () => {
    expect(positionBand(1)).toBe('1-5');
    expect(positionBand(5)).toBe('1-5');
    expect(positionBand(6)).toBe('6-20');
    expect(positionBand(20)).toBe('6-20');
    expect(positionBand(21)).toBe('21+');
  });

  it('amostra feed_item_view: 20 primeiros itens sempre, resto em 20% das sessões', () => {
    expect(FEED_VIEW_ITEM_LIMIT).toBe(20);
    expect(shouldTrackFeedItemView(1, false)).toBe(true);
    expect(shouldTrackFeedItemView(20, false)).toBe(true);
    expect(shouldTrackFeedItemView(21, false)).toBe(false);
    expect(shouldTrackFeedItemView(999, true)).toBe(true);
    // O sorteio entra por parâmetro: 0.19 mede, 0.2 não mede.
    expect(selectFeedViewSession(0.19)).toBe(true);
    expect(selectFeedViewSession(0.2)).toBe(false);
  });

  it('redação de URL cobre as rotas das experiências novas', () => {
    expect(redactAnalyticsPathname('/catalogo')).toBe('/catalogo');
    expect(redactAnalyticsPathname('/catalogo/')).toBe('/catalogo');
    expect(redactAnalyticsPathname('/montar-kit')).toBe('/montar-kit');
    expect(redactAnalyticsPathname('/datas-comemorativas')).toBe('/datas-comemorativas');
    expect(redactAnalyticsPathname('/ideias/brindes-para-eventos')).toBe('/ideias/:topic');
  });
});

describe('sessão de aba e marca de retorno (Z-019)', () => {
  it('o App monta o rastreador de sessão acima do Analytics', () => {
    expect(appSource).toMatch(/<SessionStartTracker \/>/);
    expect(appSource).toContain('trackSessionStartOnce()');
    expect(appSource).toMatch(/<SessionStartTracker \/>\s*<Analytics/);
  });
});

describe('faixas de idade do rascunho e de tempo até a primeira seleção', () => {
  it('agrupa a duração em faixas fechadas nas bordas', () => {
    const hour = 60 * 60 * 1000;
    expect(draftAgeBand(hour)).toBe('ate-1h');
    expect(draftAgeBand(hour + 1)).toBe('ate-1d');
    expect(draftAgeBand(24 * hour + 1)).toBe('ate-7d');
    expect(draftAgeBand(7 * 24 * hour + 1)).toBe('acima-7d');
    expect(firstSelectionBand(30_000)).toBe('ate-30s');
    expect(firstSelectionBand(120_001)).toBe('ate-10min');
    expect(firstSelectionBand(600_001)).toBe('acima-10min');
  });
});

describe('D18: GPC/DNT bloqueia pageview e Speed Insights igual ao funil', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('page view e medida de desempenho saem normalmente sem o sinal', () => {
    vi.stubGlobal('navigator', { ...navigator, doNotTrack: null });
    expect(redactAnalyticsUrl({ type: 'pageview', url: 'https://promo.test/catalogo' })).toMatchObject({ url: 'https://promo.test/catalogo' });
    expect(redactSpeedInsightsUrl({ url: 'https://promo.test/catalogo' })).toMatchObject({ url: 'https://promo.test/catalogo' });
  });

  it('Global Privacy Control bloqueia o page view e a medida de desempenho', () => {
    vi.stubGlobal('navigator', { ...navigator, doNotTrack: null, globalPrivacyControl: true });
    expect(redactAnalyticsUrl({ type: 'pageview', url: 'https://promo.test/catalogo' })).toBeNull();
    expect(redactSpeedInsightsUrl({ url: 'https://promo.test/catalogo' })).toBeNull();
  });

  it('Do Not Track bloqueia o page view e a medida de desempenho', () => {
    vi.stubGlobal('navigator', { ...navigator, doNotTrack: '1' });
    expect(redactAnalyticsUrl({ type: 'pageview', url: 'https://promo.test/catalogo' })).toBeNull();
    expect(redactSpeedInsightsUrl({ url: 'https://promo.test/catalogo' })).toBeNull();
  });
});
