import { describe, expect, it } from 'vitest';
import {
  buildDefaultWhatsAppHref,
  buildSelectionWhatsAppHref,
  buildSelectionWhatsAppMessage,
  buildWhatsAppHref,
  DEFAULT_WHATSAPP_NUMBER,
  SELECTION_WHATSAPP_MAX_LENGTH,
} from './whatsappContact';

describe('contato via WhatsApp (F-47)', () => {
  it('monta link wa.me com mensagem codificada', () => {
    expect(buildWhatsAppHref('Olá!', '551146375517')).toBe('https://wa.me/551146375517?text=Ol%C3%A1!');
  });

  it('usa o numero padrao quando nao ha mensagem personalizada', () => {
    const href = buildDefaultWhatsAppHref('551146375517');
    expect(href).toMatch(/^https:\/\/wa\.me\/551146375517\?text=/);
    expect(decodeURIComponent(href)).toContain('Vim pelo site da Promo Brindes');
  });

  it('codifica espacos e caracteres especiais', () => {
    const href = buildWhatsAppHref('Vim pelo site', '551146375517');
    expect(href).toContain('https://wa.me/551146375517?text=');
    expect(href).toContain('Vim%20pelo%20site');
  });

  it('expoe um numero padrao em formato internacional', () => {
    expect(DEFAULT_WHATSAPP_NUMBER).toBe('551146375517');
    // Aceita fixo (DDD + 8 digitos) e celular (DDD + 9 digitos) brasileiros.
    expect(DEFAULT_WHATSAPP_NUMBER).toMatch(/^55\d{10,11}$/);
  });
});

describe('mensagem da seleção no WhatsApp (Z-219)', () => {
  it('leva campanha, briefing, itens e link sem inventar nada', () => {
    const mensagem = buildSelectionWhatsAppMessage({
      campaignName: 'Boas-vindas do time 2026',
      briefing: ['Onboarding', 'Colaboradores'],
      items: [
        { name: 'Mochila', quantity: 1500, sku: 'MO-42' },
        { name: 'Caneca', quantity: 50, sku: null },
      ],
      selectionUrl: 'https://promobrindes.com.br/selecoes/compartilhada?s=abc',
    });

    expect(mensagem).toContain('Campanha: Boas-vindas do time 2026');
    expect(mensagem).toContain('Briefing: Onboarding · Colaboradores');
    expect(mensagem).toContain('1.500× Mochila (MO-42)');
    expect(mensagem).toContain('50× Caneca');
    expect(mensagem).toContain('Seleção: https://promobrindes.com.br/selecoes/compartilhada?s=abc');
    expect(mensagem).not.toContain('amostra');
  });

  it('leva verba e prazo já rotulados, sem virar preço final', () => {
    const mensagem = buildSelectionWhatsAppMessage({
      items: [],
      budget: 'De R$ 51 a R$ 100 por pessoa',
      deadline: 'Evento em 20 de dezembro de 2026',
    });

    expect(mensagem).toContain('Verba: De R$ 51 a R$ 100 por pessoa');
    expect(mensagem).toContain('Prazo: Evento em 20 de dezembro de 2026');
  });

  it('resume a partir do nono item e aponta o link da seleção', () => {
    const items = Array.from({ length: 10 }, (_, index) => ({ name: `Produto ${index + 1}`, quantity: 10 }));
    const mensagem = buildSelectionWhatsAppMessage({ items, selectionUrl: 'https://promobrindes.com.br/selecoes/compartilhada?s=abc' });

    expect(mensagem).toContain('Produto 8');
    expect(mensagem).not.toContain('Produto 9');
    expect(mensagem).toContain('…(mais 2 itens no link)');
  });

  it('não passa do limite de caracteres', () => {
    const items = Array.from({ length: 8 }, (_, index) => ({ name: `Produto ${index + 1} ${'x'.repeat(220)}`, quantity: 10 }));
    const mensagem = buildSelectionWhatsAppMessage({ items, selectionUrl: `https://promobrindes.com.br/selecoes/compartilhada?s=${'a'.repeat(400)}` });

    expect(mensagem.length).toBeLessThanOrEqual(SELECTION_WHATSAPP_MAX_LENGTH);
    expect(mensagem.endsWith('…')).toBe(true);
  });

  it('só pede amostra quando a pessoa marcou o chip', () => {
    expect(buildSelectionWhatsAppMessage({ items: [], sample: true })).toContain('Quero avaliar uma amostra');
    expect(buildSelectionWhatsAppMessage({ items: [] })).not.toContain('amostra');
  });

  it('monta o link wa.me com a mensagem contextual codificada', () => {
    const href = buildSelectionWhatsAppHref({ items: [{ name: 'Mochila', quantity: 100, sku: 'MO-42' }] }, '551146375517');

    expect(href.startsWith('https://wa.me/551146375517?text=')).toBe(true);
    expect(decodeURIComponent(href)).toContain('100× Mochila (MO-42)');
  });
});

describe('ideia no WhatsApp (Z-271)', () => {
  it('leva nome, frase e SKUs do caminho escolhido', () => {
    const texto = 'Ideia de campanha: Café & pausa\nIdeia: presente para quem trabalha de casa\nProdutos: Caneca (CAN-01), Café (CAF-02)';
    const mensagem = buildSelectionWhatsAppMessage({ items: [], idea: texto });
    expect(mensagem).toContain('Ideia de campanha: Café & pausa');
    expect(mensagem).toContain('Produtos: Caneca (CAN-01), Café (CAF-02)');
    expect(mensagem).not.toContain('undefined');
  });

  it('sem ideia, a mensagem continua a de sempre', () => {
    const mensagem = buildSelectionWhatsAppMessage({ items: [] });
    expect(mensagem).not.toContain('Ideia de campanha');
    expect(mensagem.startsWith('Olá! Vim pelo site')).toBe(true);
  });

  it('a ideia não quebra a mensagem da seleção que já existia', () => {
    const mensagem = buildSelectionWhatsAppMessage({
      items: [{ name: 'Caneca', sku: 'CAN-01', quantity: 100 }],
      idea: 'Ideia de campanha: time de vendas',
    });
    expect(mensagem).toContain('Itens: 100× Caneca (CAN-01)');
    expect(mensagem).toContain('Ideia de campanha: time de vendas');
  });
});
