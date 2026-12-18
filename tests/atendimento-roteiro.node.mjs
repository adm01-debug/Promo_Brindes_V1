import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

// Z-223: o roteiro do vendedor (`docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md`)
// e as cinco frases-modelo do guia de voz têm de continuar batendo com o que
// `buildLeadNotes` realmente escreve em `contact.notes` e com as origens reais.
const ROTEIRO = 'docs/atendimento/ROTEIRO_BRIEFING_COM_CONTEXTO.md';
const GUIA = 'docs/GUIA_DE_VOZ.md';
const LEAD_NOTES = 'src/lib/leadNotes.ts';

const ler = (arquivo) => readFileSync(arquivo, 'utf8');

function secao(texto, titulo) {
  const inicio = texto.indexOf(titulo);
  assert.ok(inicio >= 0, `seção "${titulo}" não encontrada`);
  const resto = texto.slice(inicio + titulo.length);
  const fim = resto.search(/\n## /);
  return fim === -1 ? resto : resto.slice(0, fim);
}

const celulas = (linha) => linha.split('|').slice(1, -1).map((c) => c.trim());

test('o roteiro explica todas as linhas que buildLeadNotes escreve em contact.notes', () => {
  const codigo = ler(LEAD_NOTES);
  const roteiro = ler(ROTEIRO);
  const prefixos = [...codigo.matchAll(/lines\.push\(`([^:`]+): /g)].map((m) => m[1]);
  assert.ok(prefixos.includes('veio de') && prefixos.includes('responder por'),
    'não consegui ler os prefixos de leadNotes.ts');
  assert.match(codigo, /`seleção: /);
  assert.match(codigo, /observações: /);
  for (const prefixo of [...prefixos, 'seleção', 'observações']) {
    assert.ok(roteiro.includes('`' + prefixo + ':`'), `o roteiro não explica a linha "${prefixo}:"`);
  }
});

test('o roteiro cobre todas as origens reais de "veio de:"', () => {
  const codigo = ler(LEAD_NOTES);
  const bloco = codigo.match(/export const LEAD_ORIGIN_LABELS[^=]*= \{([^}]*)\}/);
  assert.ok(bloco, 'LEAD_ORIGIN_LABELS não encontrado em leadNotes.ts');
  const labels = [...bloco[1].matchAll(/:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.ok(labels.includes('quiz') && labels.includes('ideia IA'), 'labels de origem não lidos');
  const glossario = secao(ler(ROTEIRO), '## Glossário de "veio de:" (W10)');
  for (const label of labels) {
    assert.ok(glossario.includes('`' + label + '`'), `origem "${label}" sem verbete no glossário de "veio de:"`);
  }
});

test('o roteiro traz o glossário de uma linha das cinco mecânicas', () => {
  const glossario = secao(ler(ROTEIRO), '## Glossário das mecânicas de experiência (S14)');
  for (const mecanica of ['unboxing', 'QR', 'votação', 'missão', 'foto']) {
    const linha = glossario.split('\n').find((l) => l.startsWith(`| ${mecanica} |`));
    assert.ok(linha, `mecânica "${mecanica}" sem linha no glossário`);
    const [, explicacao] = celulas(linha);
    assert.ok(explicacao && explicacao.length > 15, `mecânica "${mecanica}" sem explicação de uma linha`);
  }
  assert.ok(ler(ROTEIRO).includes('pode ligar') && ler(ROTEIRO).includes('não ligar'),
    'o roteiro precisa deixar explícito o canal de "responder por:" (G20: ligar só com "pode ligar")');
});

test('o guia de voz tem as cinco frases-modelo do H17, no tom do guia e repetidas no roteiro', () => {
  const roteiro = ler(ROTEIRO);
  const bloco = secao(ler(GUIA), '## Resposta a um pedido com contexto (Z-223)');
  const linhas = bloco.split('\n').filter((l) => l.startsWith('| ') && !l.startsWith('| ---'));
  assert.equal(linhas.length, 6, 'a seção do guia de voz deve ter cabeçalho + exatamente 5 frases-modelo');
  const frases = linhas.slice(1).map((l) => celulas(l)[1]);
  for (const frase of frases) {
    assert.ok(frase && frase.startsWith('"') && frase.endsWith('"'), `frase-modelo fora do formato: ${frase}`);
    assert.ok(roteiro.includes(frase), `frase-modelo do guia ausente no roteiro: ${frase}`);
    assert.doesNotMatch(frase, /orçamento oficial|senhor|senhora|!!|\p{Extended_Pictographic}/u,
      `frase-modelo viola o guia de voz: ${frase}`);
  }
});
