import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendEmail } from '../../api/_lib/notificationProviders.js';
import type { NotificationJob } from '../../api/_lib/notificationTypes.js';
import { normalizeSharedSelectionReferences } from '../../api/_lib/sharedSelections.js';
import { sharedSelectionPreview } from '../../shared/sharedSelectionPreview.js';
import { buildKitQuoteItems, type KitComponent } from '../../src/lib/kitBuilder.js';
import { referencesFromCart } from '../../src/lib/customerSelections.js';
import { normalizeQuoteItemsForTransmission } from '../../src/lib/quoteItems.js';
import { decodeSharedSelection, encodeSharedSelection, hydrateSharedSelectionDetails } from '../../src/lib/sharedSelection.js';
import type { CatalogProduct } from '../../src/types.js';

/**
 * O campo do recado aceita Enter. O texto tem de chegar inteiro, com as linhas, a cada
 * lugar por onde o pedido passa; antes a quebra de linha fazia o recado sumir sem aviso.
 */
const RECADO = 'Bem-vindo ao time!\nConte com a gente.\n\nEquipe Promo';
const product = (id: string, slug: string) => ({ id, slug, name: slug, sku: slug.toUpperCase(), imageUrl: '/x.svg', minQuantity: 10, colors: [], materials: [] } as unknown as CatalogProduct);
const produtos = [product('11111111-1111-4111-8111-111111111111', 'garrafa'), product('22222222-2222-4222-8222-222222222222', 'caderno')];
const components = produtos.map((item) => ({ product: item, unitsPerKit: 1 })) as unknown as KitComponent[];
const kit = (message: string) => buildKitQuoteItems({ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Kit', quantity: 60, components, message });

describe('recado da caixa com quebra de linha', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('vai do montador ao pedido com todas as linhas', () => {
    expect(kit(RECADO).map((item) => item.kitMessage)).toEqual([RECADO, RECADO]);
    expect(normalizeQuoteItemsForTransmission(kit(RECADO)).map((item) => item.kitMessage)).toEqual([RECADO, RECADO]);
  });

  it('texto colado perde só o caractere invisível, nunca o recado', () => {
    expect(kit('Linha 1\r\nLinha\t2\u200b\u202e')[0]?.kitMessage).toBe('Linha 1\nLinha 2');
    expect(kit(' \n\u200b\n ')[0]).not.toHaveProperty('kitMessage');
  });

  it('atravessa o link compartilhado, que o servidor só aceita em uma linha', () => {
    const encoded = encodeSharedSelection(kit(RECADO));
    const references = decodeSharedSelection(encoded);
    expect(references).toHaveLength(2);
    expect(references[0]?.km).not.toMatch(/\n/);
    expect(normalizeSharedSelectionReferences(references)[0]?.km).toBe(references[0]?.km);
    expect(hydrateSharedSelectionDetails(references, produtos).items.map((item) => item.kitMessage)).toEqual([RECADO, RECADO]);
    expect(sharedSelectionPreview(encoded)?.kitMessage).toBe('Bem-vindo ao time! Conte com a gente. Equipe Promo');
  });

  it('acompanha a seleção salva na conta', () => {
    const references = referencesFromCart(kit(RECADO));
    expect(references[0]?.km).toBeDefined();
    expect(hydrateSharedSelectionDetails(references, produtos).items[0]?.kitMessage).toBe(RECADO);
  });

  it('chega ao e-mail do cliente com as linhas, no texto e no HTML', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_synthetic_test_key');
    vi.stubEnv('SITE_EMAIL_FROM', 'Promo Brindes <atendimento@example.test>');
    const fetchMock = vi.fn<typeof fetch>(async () => new Response('{"id":"email-1"}'));
    vi.stubGlobal('fetch', fetchMock);
    await sendEmail({
      requestId: '22222222-2222-4222-8222-222222222222', protocol: 'PB1', recipientEmail: 'cliente@example.test', contactName: 'Ana', company: 'Marca',
      items: [{ name: 'Garrafa', sku: 'G', quantity: 60, colorName: null, kitMessage: 'Oi <time>\nAté já' }],
    } as unknown as NotificationJob, new AbortController().signal);
    const corpo = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as { text: string; html: string };
    expect(corpo.text).toContain('Mensagem na caixa: "Oi <time>\nAté já"');
    expect(corpo.html).toContain('Oi &lt;time&gt;<br>Até já');
  });
});
