import { describe, expect, it } from 'vitest';
import { confirmationContext, itemDescription } from '../../api/_lib/notificationProviders';
import { normalizeSharedSelectionReferences } from '../../api/_lib/sharedSelections';
import type { NotificationJob } from '../../api/_lib/notificationTypes';

// Z-174: caixa, recado e embalagem personalizada são parte do pedido — a
// confirmação que o cliente recebe e o alerta do time precisam mostrá-los.
const job = {
  id: '11111111-1111-4111-8111-111111111111',
  leaseToken: '55555555-5555-4555-8555-555555555555',
  existingProvider: null, existingProviderMessageId: null,
  requestId: '22222222-2222-4222-8222-222222222222',
  channel: 'email', attempt: 1, protocol: '22222222', recipientEmail: 'cliente@example.test',
  recipientPhone: '(11) 99999-9999', contactName: 'Ana', company: 'Marca Teste',
  submittedAt: '2026-09-12T12:00:00Z',
  items: [
    {
      name: 'Mochila', sku: 'MO-1', quantity: 100, colorName: null, decisionGroup: 'primary',
      kitGroupId: '33333333-3333-4333-8333-333333333333', kitName: 'Boas-vindas',
      kitQuantity: 100, unitsPerKit: 1,
      kitBoxName: 'Caixa padrão', kitMessage: 'Bem-vindo ao time!', kitCustomPackaging: true,
    },
    {
      name: 'Caneca', sku: 'CA-1', quantity: 100, colorName: null, decisionGroup: 'primary',
      kitGroupId: '33333333-3333-4333-8333-333333333333', kitName: 'Boas-vindas',
      kitQuantity: 100, unitsPerKit: 1,
      kitBoxName: 'Caixa padrão', kitMessage: 'Bem-vindo ao time!', kitCustomPackaging: true,
    },
  ],
} as unknown as NotificationJob;

describe('caixa e recado do kit na confirmação (Z-174)', () => {
  it('o item diz a caixa e o pedido de embalagem personalizada', () => {
    expect(itemDescription(job.items[0]!)).toContain('caixa Caixa padrão');
    expect(itemDescription(job.items[0]!)).toContain('embalagem personalizada a combinar');
  });

  it('o recado aparece uma vez, não uma vez por componente', () => {
    const recados = confirmationContext(job).filter((line) => line.startsWith('Mensagem na caixa'));
    expect(recados).toEqual(['Mensagem na caixa: "Bem-vindo ao time!"']);
  });

  it('kit sem caixa nem recado não inventa linha', () => {
    const semKit = {
      ...job,
      items: [{ name: 'Mochila', sku: 'MO-1', quantity: 100, colorName: null, decisionGroup: 'primary' }],
    } as unknown as NotificationJob;
    expect(itemDescription(semKit.items[0]!)).toBe('100 un. · Mochila · cód. MO-1');
    expect(confirmationContext(semKit).some((line) => line.startsWith('Mensagem na caixa'))).toBe(false);
  });
});

describe('recado com quebra de linha no servidor (Z-174)', () => {
  const kit = { k: '33333333-3333-4333-8333-333333333333', kn: 'Boas-vindas', kq: 50, ku: 1 };

  it('o link aceita o recado no formato em que o navegador o envia (⏎ no lugar da linha)', () => {
    const [reference] = normalizeSharedSelectionReferences([
      { id: '11111111-1111-4111-8111-111111111111', q: 50, ...kit, km: 'Bem-vindo!⏎Equipe Promo' },
      { id: '22222222-2222-4222-8222-222222222222', q: 50, ...kit, km: 'Bem-vindo!⏎Equipe Promo' },
    ]);
    expect(reference?.km).toBe('Bem-vindo!⏎Equipe Promo');
  });
});
