/**
 * Z-177 · Cópia de leitura das estruturas e caixas para o servidor
 *
 * `src/lib/kitBuilder.ts` é o dono da verdade, mas o servidor não importa o
 * cliente (regra de fronteira de arquitetura). Estes objetos são os mesmos,
 * campo a campo; `scripts/check-kit-ai-catalog.mjs` falha a CI se divergirem.
 */

export interface KitAiSlot { id: string; label: string; optional?: boolean }

export interface KitAiTemplate {
  id: string;
  name: string;
  occasion: string;
  slots: KitAiSlot[];
  suggests: Record<string, string[]>;
}

export interface KitAiBox { id: string; name: string }

export const kitAiTemplates: readonly KitAiTemplate[] = [
  {
    id: 'essencial',
    name: 'Dupla essencial',
    occasion: 'Boas-vindas e home office',
    slots: [{ id: 'principal', label: 'Item principal' }, { id: 'apoio', label: 'Item complementar' }],
    suggests: { principal: ['canecas', 'garrafas'], apoio: ['cadernos', 'canetas'] },
  },
  {
    id: 'experiencia',
    name: 'Trio de experiência',
    occasion: 'Onboarding, evento e comemoração',
    slots: [{ id: 'principal', label: 'Item principal' }, { id: 'rotina', label: 'Item de rotina' }, { id: 'surpresa', label: 'Item surpresa' }],
    suggests: { principal: ['mochilas', 'garrafas'], rotina: ['cadernos', 'canetas'], surpresa: ['doces', 'acessorios'] },
  },
  {
    id: 'completo',
    name: 'Composição flexível',
    occasion: 'Fim de ano, press kit e kit de cliente',
    slots: [{ id: 'principal', label: 'Item principal' }, { id: 'rotina', label: 'Item de rotina' }, { id: 'apoio', label: 'Item complementar', optional: true }, { id: 'surpresa', label: 'Item surpresa', optional: true }],
    suggests: { principal: ['mochilas', 'garrafas'], rotina: ['cadernos'], apoio: ['acessorios'], surpresa: ['doces', 'eletronicos'] },
  },
];

export const kitAiBoxes: readonly KitAiBox[] = [
  { id: 'envelope', name: 'Envelope rígido' },
  { id: 'compacta', name: 'Caixa compacta' },
  { id: 'padrao', name: 'Caixa padrão' },
  { id: 'ampla', name: 'Caixa ampla' },
  { id: 'kit-corporativo', name: 'Caixa de kit corporativo' },
];
