import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import {
  montarDescricao,
  montarTitulo,
  verificarSeo,
} from '../scripts/generate-product-seo.mjs';

const SCRIPT = resolve('scripts/generate-product-seo.mjs');

function workspace(fichas, retrato) {
  const dir = mkdtempSync(join(tmpdir(), 'seo-'));
  const produtos = join(dir, 'produtos');
  mkdirSync(produtos);
  for (const [sku, conteudo] of Object.entries(fichas)) {
    writeFileSync(join(produtos, `${sku}.json`), JSON.stringify({ sku, atualizadoEm: '2026-12-25', ...conteudo }));
  }
  const snapshot = join(dir, 'retrato.json');
  writeFileSync(snapshot, JSON.stringify(retrato));
  return {
    dir,
    produtos,
    rodar: (extra = []) => execFileSync(process.execPath, [SCRIPT, ...extra], {
      encoding: 'utf8',
      env: {
        ...process.env,
        CONTENT_PRODUCTS_DIR: produtos,
        SEO_CATALOG_SNAPSHOT: snapshot,
        CATALOG_SUPABASE_PUBLISHABLE_KEY: '',
      },
    }),
    ler: (sku) => JSON.parse(readFileSync(join(produtos, `${sku}.json`), 'utf8')),
    limpar: () => rmSync(dir, { recursive: true, force: true }),
  };
}

test('titulo junta nome e diferencial curto, sem preco e sem prazo', () => {
  const titulo = montarTitulo({ name: 'Caneca termica', shortDescription: 'Segura a temperatura por horas. Tampa de rosca.' });
  assert.equal(titulo, 'Caneca termica segura a temperatura por horas');
  assert.ok(titulo.length <= 60);
});

test('titulo cai para o nome quando o resumo e longo', () => {
  assert.equal(montarTitulo({ name: 'Mochila executiva', shortDescription: 'x'.repeat(80) }), 'Mochila executiva');
});

test('descricao respeita o teto de 160 caracteres da meta description', () => {
  const descricao = montarDescricao({ name: 'Sacola', shortDescription: 'Palavra '.repeat(60) });
  assert.ok(descricao.length <= 160, `descricao com ${descricao.length} caracteres`);
  assert.ok(!descricao.endsWith(' '));
});

test('verificador reprova preco, prazo e promessa de resultado', () => {
  const produto = { name: 'Caneca' };
  assert.ok(verificarSeo({ titulo: 'Caneca', descricao: 'Sai por R$ 19,90' }, produto).some((p) => p.includes('dinheiro')));
  assert.ok(verificarSeo({ titulo: 'Caneca', descricao: 'Entrega a partir de' }, produto).some((p) => p.includes('promessa')));
  assert.deepEqual(verificarSeo({ titulo: 'Caneca personalizada', descricao: 'Segura a temperatura por horas.' }, produto), []);
});

test('verificador reprova produto sem nome no catalogo em vez de inventar', () => {
  const problemas = verificarSeo({ titulo: 'Caneca', descricao: 'Segura a temperatura.' }, {});
  assert.ok(problemas.includes('produto sem nome no catalogo'));
});

test('simulacao nao escreve; --gravar grava o seo mantendo o resto da ficha', () => {
  const area = workspace(
    { '02505': { vidaDoBrinde: { resumo: 'Some na mesa' } } },
    { '02505': { name: 'Sacola personalizada', shortDescription: 'Acompanha a compra para casa.' } },
  );
  try {
    area.rodar();
    assert.equal(area.ler('02505').seo, undefined, 'simulacao nao pode escrever');

    area.rodar(['--gravar', '--sku', '02505']);
    const ficha = area.ler('02505');
    assert.equal(ficha.seo.titulo, 'Sacola personalizada acompanha a compra para casa');
    assert.equal(ficha.seo.descricao, 'Acompanha a compra para casa.');
    assert.equal(ficha.vidaDoBrinde.resumo, 'Some na mesa', 'o resto da ficha nao pode ser perdido');
  } finally {
    area.limpar();
  }
});

test('SKU fora do retrato e reprovado e o script falha, sem inventar texto', () => {
  const area = workspace({ '02505': {} }, {});
  try {
    assert.throws(() => area.rodar(['--gravar']), (erro) => erro.status === 1);
    assert.equal(area.ler('02505').seo, undefined);
  } finally {
    area.limpar();
  }
});
