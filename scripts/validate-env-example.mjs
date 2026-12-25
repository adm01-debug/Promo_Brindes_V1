import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// PF-112 da auditoria de 11/10/2026: `CATALOG_SUPABASE_PUBLISHABLE_KEY` é lida por
// api/_lib/catalogValidation.ts e nunca foi citada em .env.example. Como ela tem
// fallback para VITE_SUPABASE_PUBLISHABLE_KEY, nada quebrou — e foi exatamente por
// isso que a omissão durou: ninguém descobre a variável existente, e quem monta um
// ambiente novo não sabe que pode separar a chave do servidor da chave do navegador.
// Uma variável sem fallback que falte no exemplo custa mais caro: a rota falha
// fechada e o operador recebe só "não está configurado", sem o nome que falta.
// Este guard falha o build quando uma função em api/ passa a ler uma variável que o
// .env.example não cita em nenhum lugar — nem como atribuição, nem em comentário.
// E-179: o mesmo vale para os segredos que só existem no cofre do GitHub Actions
// (`secrets.X` em .github/workflows/*.yml): sem inventário, quem recria o cofre
// não sabe que eles existem.

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const API_DIR = path.join(ROOT, 'api');
// ENG-ENV-01: o guard varria so api/. Uma variavel VITE_* lida pelo front e
// ausente do exemplo passava batido — foi o caso de VITE_SITE_DEPLOYMENT_ENV,
// que decide se o front aponta para o banco de preview ou o de producao
// (src/lib/siteSupabaseConfig.ts:7). Sem ela definida no escopo Preview da
// Vercel, o preview silenciosamente escreve no banco de producao.
const SRC_DIR = path.join(ROOT, 'src');
const SHARED_DIR = path.join(ROOT, 'shared');
const SCANNED_DIRS = [API_DIR, SRC_DIR, SHARED_DIR];
const ENV_EXAMPLE_FILE = path.join(ROOT, '.env.example');
const VITE_CONFIG_FILE = path.join(ROOT, 'vite.config.ts');
const WORKFLOWS_DIR = path.join(ROOT, '.github', 'workflows');

// Injetadas pela plataforma em tempo de execução: documentá-las no exemplo sugeriria,
// erradamente, que alguém precisa defini-las na Vercel.
const PLATFORM_PROVIDED = new Set(['NODE_ENV', 'VERCEL_ENV', 'VERCEL_URL', 'VERCEL_BRANCH_URL', 'CI']);
// Chaves que só existem para teste. Não entram no exemplo porque defini-las em
// produção mudaria o comportamento da rota.
const TEST_ONLY = new Set(['SITE_TEST_APP_SHELL']);
// Criado pelo próprio GitHub em cada execução; não há o que guardar no cofre.
const ACTIONS_PROVIDED = new Set(['GITHUB_TOKEN']);

// ENG-ENV-02: os tres padroes abaixo tinham furo e cada furo deixou passar uma
// variavel real. (1) `env?.VITE_X` (encadeamento opcional) nao casava com um
// ponto literal depois de `env` — foi assim que VITE_EXPERIMENTS_ENABLED, lida
// em src/lib/experiments.ts:12, ficou fora do exemplo. (2) acesso por colchete
// com literal (`env['X']`) nao casava. (3) o nome passado como string a um
// helper (`readEnv('VITE_SITE_CONTROLLER_NAME')`, src/lib/controllerIdentity.ts:17)
// e invisivel a qualquer padrao de acesso, porque dentro do helper a leitura e
// `env[name]` com variavel: por isso todo literal 'VITE_*' conta como leitura.
const ENV_REFERENCE_PATTERN = /process\.env\??\.([A-Z][A-Z0-9_]*)/g;
const ENV_BRACKET_PATTERN = /process\.env\??\[\s*['"]([A-Z][A-Z0-9_]*)['"]\s*\]/g;
// O front le a mesma coisa por outro caminho: o Vite troca import.meta.env em
// tempo de build. Sem este padrao, varrer src/ nao acharia nada.
const VITE_REFERENCE_PATTERN = /import\.meta\.env\??\.([A-Z][A-Z0-9_]*)/g;
const VITE_BRACKET_PATTERN = /import\.meta\.env\??\[\s*['"]([A-Z][A-Z0-9_]*)['"]\s*\]/g;
const VITE_LITERAL_PATTERN = /['"](VITE_[A-Z0-9_]+)['"]/g;
const WORKFLOW_SECRET_PATTERN = /\bsecrets\.([A-Z][A-Z0-9_]*)/g;

export function extractEnvNames(source) {
  const names = new Set();
  for (const pattern of [
    ENV_REFERENCE_PATTERN,
    ENV_BRACKET_PATTERN,
    VITE_REFERENCE_PATTERN,
    VITE_BRACKET_PATTERN,
    VITE_LITERAL_PATTERN,
  ]) {
    for (const match of source.matchAll(pattern)) names.add(match[1]);
  }
  return names;
}

function listTypeScriptFiles(directory, readDir = readdirSync) {
  // Pasta ausente devolve lista vazia em vez de ENOENT: quem chama decide se
  // isso e erro (ver findUndocumentedEnvVars). shared/ pode nao existir.
  if (!existsSync(directory)) return [];
  const files = [];
  for (const entry of readDir(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...listTypeScriptFiles(full, readDir));
    // ENG-ENV-02: so `.ts` deixava de fora todo componente `.tsx`, onde mora a
    // maior parte do front — uma flag lida so la nao seria vista pelo guard.
    else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) files.push(full);
  }
  return files;
}

function isDocumented(name, envExample) {
  return new RegExp(`(?<![A-Z0-9_])${name}(?![A-Z0-9_])`).test(envExample);
}

// CRIT-2-2: o build do Vite le process.env direto (vite.config.ts). Sao flags de
// desenvolvimento, nao de servico — por isso ficam comentadas no .env.example e
// nao aparecem listadas em lugar nenhum como se fossem segredo.
export function extractViteConfigEnv(source) {
  return [...source.matchAll(ENV_REFERENCE_PATTERN)].map((match) => match[1]);
}

/**
 * Variaveis citadas por um arquivo que nao e .ts (vite.config.ts). Devolve os
 * nomes que o .env.example nao cita; arquivo ausente e nada verificado, para o
 * guard nao ficar mudo se o Vite mudar de configuracao.
 */
export function findUndocumentedConfigEnvVars(
  configFile = VITE_CONFIG_FILE,
  envExampleFile = ENV_EXAMPLE_FILE,
  readFile = readFileSync,
  pathExists = existsSync,
) {
  const envExample = readFile(envExampleFile, 'utf8');
  if (!pathExists(configFile)) throw new Error(`${path.basename(configFile)} ausente — nada foi verificado nele.`);
  return extractViteConfigEnv(readFile(configFile, 'utf8'))
    .filter((name) => !PLATFORM_PROVIDED.has(name) && !isDocumented(name, envExample))
    .filter((name, index, all) => all.indexOf(name) === index)
    .sort();
}

function listWorkflowFiles(directory, readDir = readdirSync) {
  return readDir(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.ya?ml$/.test(entry.name))
    .map((entry) => path.join(directory, entry.name));
}

export function findUndocumentedWorkflowSecrets(
  workflowsDir = WORKFLOWS_DIR,
  envExampleFile = ENV_EXAMPLE_FILE,
  readFile = readFileSync,
  listFiles = listWorkflowFiles,
) {
  const envExample = readFile(envExampleFile, 'utf8');
  const files = listFiles(workflowsDir);
  if (files.length === 0) {
    throw new Error(`Nenhum workflow .yml encontrado em ${workflowsDir} — nada foi verificado.`);
  }
  const referenced = new Set();
  for (const file of files) {
    for (const match of readFile(file, 'utf8').matchAll(WORKFLOW_SECRET_PATTERN)) referenced.add(match[1]);
  }
  return [...referenced]
    .filter((name) => !ACTIONS_PROVIDED.has(name) && !isDocumented(name, envExample))
    .sort();
}

export function findUndocumentedEnvVars(
  // Aceita uma pasta ou uma lista: a assinatura antiga (uma string) continua
  // valendo para quem chama com um diretorio so.
  dirs = SCANNED_DIRS,
  envExampleFile = ENV_EXAMPLE_FILE,
  readFile = readFileSync,
  listFiles = listTypeScriptFiles,
) {
  const envExample = readFile(envExampleFile, 'utf8');
  const scanned = Array.isArray(dirs) ? dirs : [dirs];
  const files = [];
  for (const directory of scanned) {
    const found = listFiles(directory);
    // Pasta que EXISTE e nao tem .ts e erro: significa que o alvo mudou de lugar
    // e o guard pararia de olhar sem avisar. Pasta ausente nao e erro, porque a
    // lista inclui shared/, que nem todo checkout precisa ter.
    if (found.length === 0 && existsSync(directory)) {
      throw new Error(`Nenhum arquivo .ts/.tsx encontrado em ${directory} — nada foi verificado.`);
    }
    files.push(...found);
  }
  if (files.length === 0) {
    throw new Error(`Nenhum arquivo .ts/.tsx encontrado em ${scanned.join(', ')} — nada foi verificado.`);
  }

  const referenced = new Set();
  for (const file of files) {
    for (const name of extractEnvNames(readFile(file, 'utf8'))) referenced.add(name);
  }

  // Citada em qualquer lugar do arquivo vale: SITE_PREVIEW_SUPABASE_PROJECT_REF é
  // documentada só em comentário, de propósito, porque só o escopo Preview a define.
  // Os dois limites são necessários e cada um pega um caso real: o da direita
  // impede que CATALOG_SUPABASE_PUBLISHABLE_KEY documente ..._KEY_V2; o da
  // esquerda impede que VITE_SITE_SUPABASE_URL, a chave do navegador, passe por
  // documentação de SITE_SUPABASE_URL, a credencial de backend lida em
  // api/_lib/siteDatabase.ts — exatamente a omissão que este guard existe para
  // bloquear.
  return [...referenced]
    .filter((name) => !PLATFORM_PROVIDED.has(name) && !TEST_ONLY.has(name))
    .filter((name) => !isDocumented(name, envExample))
    .sort();
}

function runCli() {
  let undocumented;
  let undocumentedSecrets;
  let undocumentedBuild;
  try {
    undocumented = findUndocumentedEnvVars();
    undocumentedSecrets = findUndocumentedWorkflowSecrets();
    undocumentedBuild = findUndocumentedConfigEnvVars();
  } catch (error) {
    console.error(`.env.example não verificado: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
  if (undocumented.length > 0) {
    console.error('Variáveis lidas por api/, src/ ou shared/ e ausentes de .env.example:');
    for (const name of undocumented) console.error(`  - ${name}`);
    console.error('\nDocumente cada uma no .env.example (atribuição ou comentário) antes de commitar.');
    console.error('Se for injetada pela plataforma ou exclusiva de teste, acrescente-a à lista certa em scripts/validate-env-example.mjs, com o motivo.');
    process.exit(1);
  }
  if (undocumentedSecrets.length > 0) {
    console.error('Segredos usados em .github/workflows/ e ausentes de .env.example:');
    for (const name of undocumentedSecrets) console.error(`  - ${name}`);
    console.error('\nCite cada um na seção de segredos do GitHub Actions do .env.example, sem valor real.');
    process.exit(1);
  }
  if (undocumentedBuild.length > 0) {
    console.error('Variáveis lidas por vite.config.ts no build e ausentes de .env.example:');
    for (const name of undocumentedBuild) console.error(`  - ${name}`);
    console.error('\nDocumente cada uma no bloco de flags de build do .env.example (comentada, sem valor ativo).');
    process.exit(1);
  }
  console.log('.env.example cita todas as variáveis de ambiente lidas por api/, src/, shared/, vite.config.ts e todos os segredos dos workflows.');
}

function isMainModule() {
  // Mesmo motivo do guard do catálogo de erros: por um caminho com symlink, argv[1]
  // difere de import.meta.url e o guard sairia com código 0 sem validar nada.
  try {
    return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMainModule()) {
  runCli();
}
