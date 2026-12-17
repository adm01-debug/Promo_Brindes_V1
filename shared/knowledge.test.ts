import { describe, expect, it } from 'vitest';
import {
  buildKnowledgeIndex, minimumForTechnique, parseKnowledgeIndex, sameTerm, techniqueForProduct, techniquesForMaterial,
  type KnowledgeEntry,
} from './knowledge';

function ficha(over: Partial<KnowledgeEntry> & Pick<KnowledgeEntry, 'id' | 'tipo'>): KnowledgeEntry {
  return {
    nome: over.id, resumo: 'resumo', aplicacoes: [], fonte: { tipo: 'conteudo', referencia: 'teste' }, ...over,
  } as KnowledgeEntry;
}

const FICHAS: KnowledgeEntry[] = [
  ficha({ id: 'bordado', tipo: 'tecnica', aplicacoes: ['Camiseta', 'Boné'], materiaisCompativeis: ['Algodao', 'Poliester'], minimoUnidades: 25 }),
  ficha({ id: 'silk-screen', tipo: 'tecnica', aplicacoes: ['Caneca'], materiaisCompativeis: ['Metal'], minimoUnidades: 50 }),
  ficha({ id: 'laser', tipo: 'tecnica', aplicacoes: ['Caneca'], materiaisCompativeis: ['Metal', 'Vidro'] }),
  ficha({ id: 'material-metal', tipo: 'material', aplicacoes: ['Caneca'] }),
];

describe('Z-266: base de conhecimento própria da Promo', () => {
  it('reconhece o material do catálogo sem acento e sem caixa', () => {
    expect(sameTerm('Papelão', 'papelao')).toBe(true);
    expect(sameTerm('Metal', 'Vidro')).toBe(false);
  });

  it('técnica vem do material e da aplicação, nunca do modelo de IA', () => {
    expect(techniquesForMaterial(FICHAS, 'poliester').map((f) => f.id)).toEqual(['bordado']);
    expect(techniqueForProduct(FICHAS, { material: 'Papelao', aplicacao: 'Camiseta' })?.id).toBe('bordado');
    expect(techniqueForProduct(FICHAS, { material: 'Vidro', aplicacao: 'Caneca' })?.id).toBe('laser');
    expect(techniqueForProduct(FICHAS, {})?.id).toBe('bordado');
  });

  it('mínimo de personalização sai da ficha da técnica e falta quando ela não declara', () => {
    expect(minimumForTechnique(FICHAS, 'silk-screen')).toBe(50);
    expect(minimumForTechnique(FICHAS, 'laser')).toBeUndefined();
    expect(minimumForTechnique(FICHAS, 'inexistente')).toBeUndefined();
  });

  it('o índice sai sempre no mesmo byte: regerar com as mesmas fichas não muda o arquivo', () => {
    const primeira = buildKnowledgeIndex(FICHAS);
    expect(buildKnowledgeIndex([...FICHAS].reverse())).toBe(primeira);
    const lidas = parseKnowledgeIndex(JSON.parse(primeira));
    expect(lidas.map((f) => f.id)).toEqual(['bordado', 'laser', 'material-metal', 'silk-screen']);
    expect(parseKnowledgeIndex(null)).toEqual([]);
  });

  it('ficha inválida fica de fora em vez de entrar sem fonte', () => {
    const index = parseKnowledgeIndex({ fichas: [{ id: 'x' }, FICHAS[0]] });
    expect(index.map((f) => f.id)).toEqual(['bordado']);
  });
});
