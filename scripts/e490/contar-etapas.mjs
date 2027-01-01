#!/usr/bin/env node
// E490: contador da lista nominal das etapas do plano Z sem evidencia no indice.
// Le a tabela de `DECISAO_E490_ETAPAS_SEM_EVIDENCIA.md` e falha com ID repetido,
// evidencia vazia, veredito diferente de feita/dispensada
// ou total divergente. So le: nunca escreve nada.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

export const DOC_PADRAO = 'docs/execucao/DECISAO_E490_ETAPAS_SEM_EVIDENCIA.md';
export const TOTAL_ESPERADO = 300;
const VEREDITOS = new Set(["feita", "dispensada", "-", "\u2014"]);

/** Le a tabela `| ID | titulo | veredito | evidencia | origem |` de um texto Markdown. */
export function lerTabela(texto) {
  const linhas = [];
  let dentro = false;
  for (const bruta of texto.split(/\r?\n/)) {
    const s = bruta.replace(String.fromCharCode(0xfeff), '').trim();
    if (!s.startsWith('|')) { dentro = false; continue; }
    const celulas = s.split('|').slice(1, -1).map((c) => c.trim());
    if (celulas.length < 5) continue;
    if (celulas[0].replace(/[\`*]/g, '').toUpperCase() === 'ETAPA') { dentro = true; continue; }
    if (!dentro) continue;
    if (/^[-:\s]+$/.test(celulas[0])) continue;
    linhas.push({
      id: celulas[0].replace(/[`*]/g, '').trim(),
      titulo: celulas[1],
      veredito: celulas[2].replace(/[`*]/g, '').trim().toLowerCase(),
      evidencia: celulas[3],
      origem: celulas[4],
    });
  }
  return linhas;
}

/** Avalia as linhas e devolve as contagens e os problemas encontrados. */
export function avaliar(linhas, totalEsperado = TOTAL_ESPERADO) {
  const vistos = new Set();
  const repetidos = [];
  const invalidos = [];
  const vazios = [];
  const feitas = [];
  const dispensadas = [];
  const pendentes = [];
  for (const l of linhas) {
    if (!/^Z-\d{3}$/.test(l.id)) { invalidos.push(`${l.id || '(sem id)'}: veredito "${l.veredito}"`); continue; }
    if (vistos.has(l.id)) { if (!repetidos.includes(l.id)) repetidos.push(l.id); continue; }
    vistos.add(l.id);
    if (!VEREDITOS.has(l.veredito)) { invalidos.push(`${l.id}: veredito "${l.veredito}"`); continue; }
    if (!l.evidencia || l.evidencia === '-') { vazios.push(l.id); continue; }
    if (l.veredito === 'feita') feitas.push(l.id);
    else if (l.veredito === 'dispensada') dispensadas.push(l.id);
    else pendentes.push(l.id);
  }
  const problemas = [];
  if (linhas.length === 0) problemas.push('tabela sem linhas');
  for (const id of repetidos) problemas.push(`ID repetido: ${id}`);
  for (const msg of invalidos) problemas.push(`${msg} (so vale feita, dispensada ou -)`);
  for (const id of vazios) problemas.push(`evidencia vazia: ${id}`);
  const total = feitas.length + dispensadas.length + pendentes.length;
  if (linhas.length > 0 && total !== totalEsperado) problemas.push(`total divergente: ${total} (esperado ${totalEsperado})`);
  return { total, feitas: feitas.length, dispensadas: dispensadas.length, pendentes: pendentes.length, repetidos, invalidos, vazios, problemas };
}

export function contarArquivo(caminho, totalEsperado = TOTAL_ESPERADO) {
  let texto;
  try {
    texto = readFileSync(caminho, 'utf8');
  } catch (erro) {
    return { erro: `nao foi possivel ler ${caminho}: ${erro.code || erro.message}`, total: 0, feitas: 0, dispensadas: 0, pendentes: 0, problemas: [] };
  }
  return avaliar(lerTabela(texto), totalEsperado);
}

const isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const alvo = process.argv[2] || DOC_PADRAO;
  const total = process.argv[3] ? Number(process.argv[3]) : TOTAL_ESPERADO;
  const r = contarArquivo(alvo, total);
  if (r.erro) {
    console.error(`ERRO: ${r.erro}`);
    process.exit(2);
  }
  console.log(`total=${r.total} feitas=${r.feitas} dispensadas=${r.dispensadas} pendentes=${r.pendentes}`);
  if (r.problemas.length) {
    for (const p of r.problemas) console.error(`- ${p}`);
    process.exit(1);
  }
  process.exit(0);
}
