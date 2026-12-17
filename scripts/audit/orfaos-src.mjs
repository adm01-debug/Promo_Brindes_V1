#!/usr/bin/env node
/**
 * Varredura de órfãos em `src/`: arquivo com export que nenhuma entrada alcança.
 *
 * Nasceu da auditoria de 17/12/2026 (docs/audits/orfaos-src-20261217/00-inventario.md)
 * para que o número possa ser refeito depois de cada correção, em vez de
 * depender de um script de sessão que não ficou no repositório.
 *
 * Entrada única: `src/main.tsx` — é o que `index.html` carrega. O resolvedor
 * cobre `import`/`export ... from`, import sem binding, `import()` dinâmico,
 * `vi.mock` e `import.meta.glob`, e resolve extensão e `index.*`. Não há barrel
 * `index.*` em `src/`, então re-export não entra como uso por acidente.
 *
 * Arquivo de teste não é entrada: um módulo lido só pelo próprio teste é órfão,
 * como manda o critério da auditoria.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ENTRIES = ['src/main.tsx'];
const EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.css', '.json'];

const SPEC_PATTERNS = [
  /\bimport\s+(?:type\s+)?[\w${}*,\s[\]]*\s*from\s*['"]([^'"]+)['"]/g,
  /\bimport\s*['"]([^'"]+)['"]/g,
  /\bexport\s+(?:type\s+)?(?:\*|\{[^}]*\})\s*(?:as\s+\w+\s*)?from\s*['"]([^'"]+)['"]/g,
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  /\bvi\.mock\(\s*['"]([^'"]+)['"]/g,
  /import\.meta\.glob\(\s*\[?\s*['"]([^'"]+)['"]/g,
];

export function isTestFile(relative) {
  return /\.test\.tsx?$/.test(relative) || relative === 'src/test/setup.ts';
}

/** Comentário citando um caminho não é import; tirá-los evita aresta inventada. */
export function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => line.replace(/(^|[^:"'`\\])\/\/.*$/, '$1'))
    .join('\n');
}

function listFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const child = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(child) : [child];
  });
}

export function resolveSpec(fromRelative, spec, root = ROOT) {
  if (!spec.startsWith('.')) return null;
  const base = path.resolve(root, path.dirname(fromRelative), spec.split('?')[0]);
  const candidates = [
    base,
    ...EXTENSIONS.map((extension) => base + extension),
    ...EXTENSIONS.map((extension) => path.join(base, `index${extension}`)),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return path.relative(root, candidate).split(path.sep).join('/');
    }
  }
  return null;
}

export function scan(root = ROOT) {
  const all = listFiles(path.join(root, 'src')).map((file) =>
    path.relative(root, file).split(path.sep).join('/'),
  );
  const code = all.filter((file) => /\.(ts|tsx)$/.test(file));
  const dependencies = new Map();
  for (const file of all) {
    if (!/\.(ts|tsx|js|jsx)$/.test(file)) {
      dependencies.set(file, []);
      continue;
    }
    const source = stripComments(fs.readFileSync(path.join(root, file), 'utf8'));
    const specs = new Set();
    for (const pattern of SPEC_PATTERNS) {
      pattern.lastIndex = 0;
      let match;
      while ((match = pattern.exec(source))) specs.add(match[1]);
    }
    dependencies.set(
      file,
      [...new Set([...specs].map((spec) => resolveSpec(file, spec, root)).filter(Boolean))],
    );
  }
  const reachable = new Set();
  const pending = [...ENTRIES];
  while (pending.length) {
    const file = pending.pop();
    if (reachable.has(file)) continue;
    reachable.add(file);
    for (const dependency of dependencies.get(file) || []) pending.push(dependency);
  }
  const orphans = code.filter((file) => !reachable.has(file) && !isTestFile(file));
  return {
    filesInSrc: all.length,
    codeFiles: code.length,
    testFiles: all.filter(isTestFile).length,
    nonTestCode: code.filter((file) => !isTestFile(file)).length,
    reachableSrcCode: [...reachable].filter((file) => file.startsWith('src/') && /\.(ts|tsx)$/.test(file)).length,
    orphans,
    importersOf: (target) => code.filter((file) => (dependencies.get(file) || []).includes(target)),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = scan();
  console.log(`arquivos em src/: ${report.filesInSrc}`);
  console.log(`arquivos .ts/.tsx: ${report.codeFiles} (teste: ${report.testFiles}, nao-teste: ${report.nonTestCode})`);
  console.log(`alcancaveis de ${ENTRIES.join(', ')}: ${report.reachableSrcCode}`);
  console.log(`orfaos: ${report.orphans.length}`);
  for (const orphan of report.orphans) {
    console.log(`  ${orphan}  importado por: [${report.importersOf(orphan).join(', ') || 'ninguem'}]`);
  }
}
