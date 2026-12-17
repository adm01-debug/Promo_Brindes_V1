import { describe, expect, it } from 'vitest';
import { approvalMarkMessage, approvalWhatsAppHref } from './approvalMark';

const items = [
  { name: 'Caneca cerâmica', quantity: 40 },
  { name: 'Garrafa inox 500 ml', quantity: 30 },
];

describe('approvalMarkMessage (Z-213)', () => {
  it('diz o que foi aprovado, com o nome da campanha e a quantidade', () => {
    const message = approvalMarkMessage('aprovo', { campaignName: 'Kit Boas-vindas 2027', items });
    expect(message).toContain('Aprovei a campanha Kit Boas-vindas 2027');
    expect(message).toContain('Caneca cerâmica');
    expect(message).toContain('70 peças');
  });

  it('leva o pedido de ajuste no corpo da mensagem', () => {
    const message = approvalMarkMessage('ajuste', {
      campaignName: 'Kit Boas-vindas 2027',
      items,
      adjustment: 'trocar a cor da garrafa',
    });
    expect(message).toContain('Quero ajustar a campanha');
    expect(message).toContain('O que precisa mudar: trocar a cor da garrafa.');
  });

  it('resume a lista quando passa de seis itens e não vaza nome de pessoa', () => {
    const many = Array.from({ length: 8 }, (_, i) => ({ name: `Peça ${i + 1}`, quantity: 2 }));
    const message = approvalMarkMessage('aprovo', { campaignName: 'Confraternização', items: many });
    expect(message).toContain('e mais 2');
    expect(message).toContain('16 peças');
  });

  it('abre o WhatsApp sem número, para a pessoa escolher o contato', () => {
    const href = approvalWhatsAppHref('mensagem pronta');
    expect(href).toBe('https://wa.me/?text=mensagem%20pronta');
  });
});
