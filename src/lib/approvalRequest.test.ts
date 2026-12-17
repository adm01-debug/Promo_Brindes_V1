import { describe, expect, it } from 'vitest';
import { approvalRequestHref, APPROVAL_REQUEST_LABEL } from './approvalRequest';

describe('approvalRequestHref (Z-214)', () => {
  it('leva a campanha, os itens e a versão para o WhatsApp da Promo', () => {
    const href = approvalRequestHref({
      campaignName: 'Kit Café da Manhã',
      items: [{ name: 'Caneca', quantity: 40, sku: 'CAN-01' }],
      link: 'https://promo-brindes-v1.vercel.app/aprovar/abc',
      version: 3,
    });
    expect(href.startsWith('https://wa.me/551146375517?text=')).toBe(true);
    const text = decodeURIComponent(href.split('text=')[1] ?? '');
    expect(text).toContain('Kit Café da Manhã');
    expect(text).toContain('40× Caneca (CAN-01)');
    expect(text).toContain('versão 3 da campanha');
    expect(text).toContain('/aprovar/abc');
  });

  it('usa o rótulo visível do glossário, sem "oficial"', () => {
    expect(APPROVAL_REQUEST_LABEL).toBe('Pedir preço');
    expect(APPROVAL_REQUEST_LABEL).not.toContain('oficial');
  });
});
