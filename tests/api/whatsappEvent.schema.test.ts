import { describe, expect, it } from 'vitest';
import { whatsappBounceTitle, whatsappEventSchema, whatsappStatuses } from '../../api/_lib/schemas/whatsappEvent';

/**
 * E-012: `errors[0].title` já derrubou a rota com `TypeError` → 500 → reentrega
 * infinita da Meta. O comentário de `api/_lib/schemas/whatsappEvent.ts` diz que
 * os dois helpers vivem ali "para os testes conferirem a regra num lugar só" —
 * mas nenhum teste os importava, e a rota mantinha a própria cópia da regra.
 * Agora a rota chama os helpers; estes casos cobrem a regra na fonte, com as
 * formas estranhas que só o provedor manda.
 */
describe('E-012: motivo da devolução só quando a Meta manda texto', () => {
  const CASOS: Array<[string, unknown, string | undefined]> = [
    ['lista com título em texto', [{ title: 'Número inválido' }], 'Número inválido'],
    ['usa o primeiro da lista', [{ title: 'Primeiro' }, { title: 'Segundo' }], 'Primeiro'],
    ['título vazio não vira motivo', [{ title: '' }], undefined],
    ['título numérico não vira motivo', [{ title: 131_026 }], undefined],
    ['título nulo não vira motivo', [{ title: null }], undefined],
    ['título objeto não vira motivo', [{ title: { pt: 'Inválido' } }], undefined],
    ['lista de texto puro não vira motivo', ['Número inválido'], undefined],
    ['lista vazia não vira motivo', [], undefined],
    ['objeto em vez de lista não vira motivo', { title: 'Inválido' }, undefined],
    ['texto em vez de lista não vira motivo', 'Inválido', undefined],
    ['ausente não vira motivo', undefined, undefined],
    ['nulo não vira motivo', null, undefined],
    ['só com código, sem título', [{ code: 131_026 }], undefined],
  ];

  it.each(CASOS)('%s', (_rotulo, errors, esperado) => {
    expect(whatsappBounceTitle(errors)).toBe(esperado);
  });

  it('corta o motivo em 200 caracteres, para não gravar texto sem fim do provedor', () => {
    expect(whatsappBounceTitle([{ title: 'x'.repeat(400) }])).toHaveLength(200);
  });
});

describe('E-012: achatar os status do lote da Meta', () => {
  const statusEntregue = { id: 'wamid.1', status: 'delivered', timestamp: '1764500000' };
  const statusDevolvido = { id: 'wamid.2', status: 'failed', errors: [{ title: 'Número inválido' }] };

  const envelope = (value: unknown) => whatsappEventSchema.parse(value);

  it('junta os status de todas as entradas e de todas as mudanças', () => {
    const evento = envelope({
      entry: [
        { changes: [{ value: { statuses: [statusEntregue] } }, { value: { statuses: [statusDevolvido] } }] },
        { changes: [{ value: { statuses: [{ id: 'wamid.3', status: 'delivered' }] } }] },
      ],
    });
    expect(whatsappStatuses(evento).map((status) => status.id)).toEqual(['wamid.1', 'wamid.2', 'wamid.3']);
  });

  it.each([
    ['envelope vazio', {}],
    ['entrada sem mudanças', { entry: [{}] }],
    ['mudança sem valor', { entry: [{ changes: [{}] }] }],
    ['valor sem status', { entry: [{ changes: [{ value: {} }] }] }],
    ['listas vazias', { entry: [{ changes: [{ value: { statuses: [] } }] }] }],
  ])('%s não devolve status nenhum, em vez de quebrar', (_rotulo, bruto) => {
    expect(whatsappStatuses(envelope(bruto))).toEqual([]);
  });
});
