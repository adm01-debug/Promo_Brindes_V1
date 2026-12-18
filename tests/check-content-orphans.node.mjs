import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  coletarSkus,
  coletarFontes,
  conferirSkusNaView,
  conferirLinks,
  formatarRelatorio,
  run,
} from '../scripts/check-content-orphans.mjs';

function pastaTemporaria() {
  return mkdtempSync(path.join(tmpdir(), 'orfaos-'));
}

test('coleta SKU da ficha editorial e da curadoria, dizendo onde cada um aparece', () => {
  const base = pastaTemporaria();
  const produtos = path.join(base, 'produtos');
  mkdirSync(produtos);
  writeFileSync(path.join(produtos, 'AA-1.json'), JSON.stringify({ sku: 'AA-1', atualizadoEm: '2026-12-01' }));
  writeFileSync(path.join(produtos, 'quebrado.json'), '{ nao e json');
  const curados = path.join(base, 'curados.json');
  writeFileSync(curados, JSON.stringify({ skus: ['AA-1', 'BB-2', '', 42] }));

  const origem = coletarSkus({ produtosDir: produtos, curadosPath: curados });
  assert.deepEqual([...origem.keys()].sort(), ['AA-1', 'BB-2']);
  assert.deepEqual(origem.get('AA-1'), ['content/produtos/AA-1.json', 'content/curados.json']);
  assert.deepEqual(origem.get('BB-2'), ['content/curados.json']);
});

test('sem chave do catalogo a conferencia e pulada com aviso, nunca dada por aprovada', async () => {
  const origem = new Map([['AA-1', ['content/curados.json']]]);
  const chamadas = [];
  const { orfaos, avisos } = await conferirSkusNaView(origem, {
    env: {},
    fetchImpl: async (...args) => { chamadas.push(args); throw new Error('nao devia chamar'); },
  });
  assert.equal(chamadas.length, 0, 'sem chave nao pode tocar a rede');
  assert.deepEqual(orfaos, []);
  assert.equal(avisos.length, 1);
  assert.match(avisos[0], /pulada/);
});

test('SKU ausente da view vira orfao; SKU presente nao', async () => {
  const origem = new Map([
    ['AA-1', ['content/produtos/AA-1.json']],
    ['BB-2', ['content/curados.json']],
  ]);
  const { orfaos, avisos } = await conferirSkusNaView(origem, {
    env: { VITE_SUPABASE_URL: 'https://exemplo.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'chave' },
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => [{ sku: 'AA-1' }] }),
  });
  assert.deepEqual(avisos, []);
  assert.equal(orfaos.length, 1);
  assert.equal(orfaos[0].sku, 'BB-2');
  assert.equal(orfaos[0].tipo, 'sku-fora-da-view');
});

test('alias mais novo e consultado no lugar do SKU antigo', async () => {
  const origem = new Map([['VELHO', ['content/curados.json']]]);
  let consultado = '';
  const { orfaos } = await conferirSkusNaView(origem, {
    env: { VITE_SUPABASE_URL: 'https://exemplo.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'chave' },
    aliases: { VELHO: 'NOVO' },
    fetchImpl: async (url) => { consultado = url; return { ok: true, status: 200, json: async () => [{ sku: 'NOVO' }] }; },
  });
  assert.match(consultado, /NOVO/);
  assert.deepEqual(orfaos, []);
});

test('HTTP de erro na view vira aviso, nao lista de orfaos falsa', async () => {
  const origem = new Map([['AA-1', ['content/curados.json']]]);
  const { orfaos, avisos } = await conferirSkusNaView(origem, {
    env: { VITE_SUPABASE_URL: 'https://exemplo.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'chave' },
    fetchImpl: async () => ({ ok: false, status: 503, json: async () => [] }),
  });
  assert.deepEqual(orfaos, [], 'view fora do ar nao pode marcar todo SKU como orfao');
  assert.match(avisos[0], /503/);
});

test('coleta fonte de produto e de tendencia, so https', () => {
  const base = pastaTemporaria();
  const produtos = path.join(base, 'produtos');
  const tendencias = path.join(base, 'tendencias');
  mkdirSync(produtos);
  mkdirSync(tendencias);
  writeFileSync(path.join(produtos, 'AA-1.json'), JSON.stringify({
    sku: 'AA-1',
    fontes: [{ afirmacao: 'uso', url: 'https://exemplo.org/a', data: '2026-01-01' }, { url: 'http://inseguro/b' }],
  }));
  writeFileSync(path.join(tendencias, '2026-01-01-x.json'), JSON.stringify({
    fontes: [{ url: 'https://exemplo.org/b' }],
  }));

  writeFileSync(path.join(tendencias, '2026-01-02-y.json'), JSON.stringify({
    fonte: { url: 'https://exemplo.org/c', nome: 'Fonte unica', data: '2026-01-02' },
  }));

  const urls = coletarFontes({ produtosDir: produtos, tendenciasDir: tendencias });
  assert.deepEqual([...urls.keys()].sort(), ['https://exemplo.org/a', 'https://exemplo.org/b', 'https://exemplo.org/c']);
});

test('link com 404 e orfao; 405 cai para GET antes de condenar', async () => {
  const urls = new Map([
    ['https://exemplo.org/morto', ['content/produtos/AA-1.json']],
    ['https://exemplo.org/recusa-head', ['content/tendencias/x.json']],
  ]);
  const metodos = [];
  const { orfaos, avisos } = await conferirLinks(urls, {
    fetchImpl: async (url, init) => {
      metodos.push(`${init.method} ${url}`);
      if (url.endsWith('/morto')) return { status: 404 };
      return { status: init.method === 'HEAD' ? 405 : 200 };
    },
  });
  assert.deepEqual(avisos, []);
  assert.equal(orfaos.length, 1);
  assert.equal(orfaos[0].url, 'https://exemplo.org/morto');
  assert.ok(metodos.includes('GET https://exemplo.org/recusa-head'), 'o 405 tem de virar GET');
});

test('rede recusada ao conferir link vira aviso, nunca orfao', async () => {
  const urls = new Map([['https://exemplo.org/a', ['content/produtos/AA-1.json']]]);
  const { orfaos, avisos } = await conferirLinks(urls, {
    fetchImpl: async () => { throw new Error('proxy recusou'); },
  });
  assert.deepEqual(orfaos, []);
  assert.match(avisos[0], /proxy recusou/);
});

test('o relatorio diz o que nao foi conferido, em vez de sugerir que esta tudo certo', () => {
  const texto = formatarRelatorio({ orfaos: [], avisos: [], conferirLinksPedido: false });
  assert.match(texto, /Nenhum conteudo orfao nas conferencias que rodaram/);
  assert.match(texto, /--links/);
  assert.match(texto, /foto trocada/);
});

test('o repositorio real passa: sem chave o relatorio sai com aviso e sem orfao', async () => {
  const { orfaos, avisos, texto } = await run([], {
    env: {},
    fetchImpl: async () => { throw new Error('nao devia chamar'); },
  });
  assert.deepEqual(orfaos, []);
  assert.ok(avisos.some((aviso) => /pulada/.test(aviso)));
  assert.match(texto, /Conteudo orfao/);
});
