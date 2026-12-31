// @vitest-environment node

// Amarra as instruções de agente e os runbooks à fonte de verdade que eles descrevem
// (workflows, vercel.json, migrations, dicionário). Doc que diverge do código vira
// instrução errada para o próximo agente ou para quem atende o incidente.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(file, 'utf8');
const agents = read('AGENTS.md');
const contexto = read('docs/agentes/contexto-agentes.md');

function pinnedSupabaseCli(workflow: string): string {
  const match = read(workflow).match(/npm install --global supabase@(\d+\.\d+\.\d+)/);
  if (!match) throw new Error(`${workflow} sem versão fixa da CLI do Supabase`);
  return match[1];
}

describe('instruções de agente batem com os workflows e o vercel.json', () => {
  it('descreve a cadência real do contexto.yml (push em main + cron horário), não "10 min"', () => {
    expect(read('.github/workflows/contexto.yml')).toMatch(/- cron: '7 \* \* \* \*'/);
    for (const [file, text] of [['AGENTS.md', agents], ['docs/agentes/contexto-agentes.md', contexto]]) {
      expect(text, file).not.toMatch(/10 min/);
      expect(text, file).toMatch(/de hora em hora/);
    }
    expect(contexto).toContain('cron `7 * * * *`');
  });

  it('não diz que falta SITE_SUPABASE_DB_URL, do qual o release depende', () => {
    expect(read('.github/workflows/release.yml')).toContain('secrets.SITE_SUPABASE_DB_URL');
    const row = contexto.split('\n').find((line) => line.startsWith('| `SITE_SUPABASE_DB_URL`'));
    expect(row).toBeDefined();
    expect(row).not.toContain('**falta**');
    expect(row).toContain('**já existe**');
    expect(row).toContain('release.yml');
  });

  it('lista em vercel-deploy.md todos os crons do vercel.json', () => {
    const crons = (JSON.parse(read('vercel.json')) as { crons: Array<{ path: string; schedule: string }> }).crons;
    const row = read('docs/agentes/vercel-deploy.md').split('\n').find((line) => line.startsWith('| Crons da Vercel'));
    expect(row).toBeDefined();
    expect(crons.length).toBeGreaterThanOrEqual(2);
    for (const cron of crons) expect(row).toContain(`\`${cron.path}\` \`${cron.schedule}\``);
  });

  it('mantém no GitHub Actions as cadências que o plano Hobby da Vercel recusa', () => {
    // O Hobby rejeita cron com mais de uma execução por dia; se uma cadência curta
    // sair do workflow sem voltar para o vercel.json, o job deixa de existir em silêncio.
    const crons = (JSON.parse(read('vercel.json')) as { crons: Array<{ schedule: string }> }).crons;
    for (const cron of crons) expect(cron.schedule).toMatch(/^\d+ \d+ \* \* \*$/);
    const esperado: Array<[string, string]> = [
      ['cron-notifications.yml', '4-59/20 * * * *'],
      ['cron-commercial-alerts.yml', '2-59/10 * * * *'],
      ['cron-cron-watchdog.yml', '3,33 * * * *'],
    ];
    for (const [file, schedule] of esperado) {
      expect(read(`.github/workflows/${file}`), file).toContain(`- cron: '${schedule}'`);
    }
  });
});

describe('CLI do Supabase local igual à do CI', () => {
  const version = pinnedSupabaseCli('.github/workflows/release.yml');

  it('database.yml e release.yml fixam a mesma versão', () => {
    expect(pinnedSupabaseCli('.github/workflows/database.yml')).toBe(version);
  });

  it.each([
    'package.json',
    'scripts/validate-site-supabase-target.mjs',
    'AGENTS.md',
    'docs/agentes/banco.md',
    'docs/RUNBOOK_RECONCILIACAO_LEDGER.md',
  ])('%s usa supabase@<versão do CI>, nunca @latest', (file) => {
    const text = read(file);
    expect(text).not.toContain('supabase@latest');
    expect(text).toContain(`supabase@${version}`);
  });
});

describe('runbooks coerentes com o código', () => {
  // Texto do runbook é quebrado em 90 colunas: compara com espaços normalizados.
  const release = read('docs/RUNBOOK_RELEASE.md').replace(/\s+/g, ' ');

  it('RUNBOOK_RELEASE: quem aplica migration é o release.yml, com rollback automático e SITE_SUPABASE_DB_URL', () => {
    expect(release).not.toMatch(/integração Supabase/);
    expect(read('.github/workflows/release.yml')).toContain('name: Apply versioned migrations to the isolated database');
    expect(release).toContain('Apply versioned migrations to the isolated database');
    expect(release).toContain('Roll back when post-promotion validation fails');
    expect(release).toContain('- `SITE_SUPABASE_DB_URL`:');
  });

  it('RUNBOOK_ROTACAO_SEGREDOS: CRON_SECRET exige redeploy e cobre SITE_SUPABASE_DB_URL e COMMERCIAL_TEAM_WEBHOOK_URL', () => {
    const rotacao = read('docs/RUNBOOK_ROTACAO_SEGREDOS.md');
    expect(rotacao).not.toMatch(/não precisa de redeploy/);
    const cron = rotacao.slice(rotacao.indexOf('**`CRON_SECRET`**'), rotacao.indexOf('**`SITE_REQUEST_HASH_SALT`**'));
    expect(cron).toContain('faça redeploy');
    expect(rotacao).toContain('**`SITE_SUPABASE_DB_URL`**');
    expect(rotacao).toContain('**`COMMERCIAL_TEAM_WEBHOOK_URL` / `COMMERCIAL_TEAM_WEBHOOK_TOKEN`**');
  });

  it('RUNBOOK_ROTACAO_SEGREDOS: webhook comercial só é validado por entrega confirmada, não pela ausência de cron_failed', () => {
    const rotacao = read('docs/RUNBOOK_ROTACAO_SEGREDOS.md').replace(/\s+/g, ' ');
    // Recusa do destino (401/403, URL inválida) vira job failed/pending e o cron ainda
    // registra commercial_alerts_cron_completed; cron_failed só sai do catch de claim/RPC.
    // A #311 centralizou o log em api/_lib/observability.ts; logServerInfo é console.info(event, details),
    // então o runbook continua procurando o mesmo evento nos logs da Vercel.
    expect(read('api/_lib/observability.ts')).toMatch(/export function logServerInfo[\s\S]{0,120}console\.info\(event, details\)/);
    expect(read('api/_lib/commercialTeamAlerts.ts')).toContain("logServerInfo('commercial_alert_completed'");
    expect(read('api/commercial-alerts.ts')).toMatch(/logServerInfo\('commercial_alerts_cron_completed', \{[^}]*delivered,/);
    const item = rotacao.slice(
      rotacao.indexOf('**`COMMERCIAL_TEAM_WEBHOOK_URL` / `COMMERCIAL_TEAM_WEBHOOK_TOKEN`**'),
      rotacao.indexOf('**`SITE_SUPABASE_DB_URL`**'),
    );
    expect(item).not.toMatch(/sem `commercial_alerts_cron_failed`/);
    expect(item).toContain('`commercial_alert_completed` com `outcome: \'sent\'`');
    expect(item).toContain('`delivered` maior que zero');
    expect(item).toContain('`commercial_webhook_401`');
  });

  it('RUNBOOK_ROTACAO_SEGREDOS: tem procedimento para todo secret que o release.yml usa', () => {
    const rotacao = read('docs/RUNBOOK_ROTACAO_SEGREDOS.md');
    const secrets = [...new Set([...read('.github/workflows/release.yml').matchAll(/secrets\.([A-Z_]+)/g)].map((m) => m[1]))]
      .filter((name) => name !== 'GITHUB_TOKEN');
    expect(secrets).toEqual(expect.arrayContaining(['SITE_SUPABASE_DB_URL', 'VERCEL_TOKEN']));
    // Regressão do release travado em `curl: (22) ... 403`: o ledger do projeto isolado
    // passou a ser lido pelo DB URL, então nenhum passo pode voltar a exigir o PAT.
    expect(secrets).not.toContain('SUPABASE_ACCESS_TOKEN');
    for (const name of secrets) expect(rotacao, name).toContain(`**\`${name}\`**`);
  });

  it('RUNBOOK_VERIFICACAO_DB e RUNBOOK_RESTORE_SITE: mesmas tabelas do DATABASE_DICTIONARY.md', () => {
    const tables = [...read('docs/DATABASE_DICTIONARY.md').matchAll(/^### `site_private\.([a-z_]+)`/gm)].map((m) => m[1]);
    expect(tables.length).toBeGreaterThan(17);

    const verificacao = read('docs/RUNBOOK_VERIFICACAO_DB.md');
    const start = verificacao.indexOf('A lista esperada é a de');
    expect(start).toBeGreaterThan(-1);
    const block = verificacao.slice(start, verificacao.indexOf('Se o dicionário', start));
    expect(block).toContain(`${tables.length} tabelas em \`site_private\``);
    expect([...block.matchAll(/`([a-z_]+)`/g)].map((m) => m[1]).filter((name) => name !== 'site_private')).toEqual(tables);

    expect(read('docs/RUNBOOK_RESTORE_SITE.md')).toContain(`${tables.length} tabelas em \`site_private\``);
  });

  it('RUNBOOK_INCIDENTES: 503 sem provedor ainda mede a fila e o alerta sai por webhook ou, sem ele, por e-mail', () => {
    const incidentes = read('docs/RUNBOOK_INCIDENTES.md');
    const notifications = read('api/notifications.ts');
    expect(notifications).toContain("response.status(503).json({ error: 'notification_provider_not_configured' })");
    expect(incidentes).not.toMatch(/responde 503 sem processar\s+nada/);
    expect(incidentes).toContain('`notification_provider_not_configured`');
    expect(incidentes).not.toMatch(/já dispara o alerta/);
    expect(incidentes).toMatch(/para `OPERATIONS_ALERT_WEBHOOK_URL`,\s+se for uma URL HTTPS; sem ela, por e-mail para `OPERATIONS_ALERT_EMAIL`/);
    const alertas = read('api/_lib/operationalAlerts.ts');
    expect(alertas).toContain('process.env.OPERATIONS_ALERT_WEBHOOK_URL');
    expect(alertas).toMatch(/internalEmail\(['"]OPERATIONS_ALERT_EMAIL['"]\)/);
  });

  it('RUNBOOK_PEDIDO_TITULAR: cita a migration que define erase_customer_data hoje e o plan() atual do pgTAP', () => {
    const titular = read('docs/RUNBOOK_PEDIDO_TITULAR.md');
    const dir = 'site-supabase/supabase/migrations';
    const latest = readdirSync(dir)
      .filter((file) => file.endsWith('.sql'))
      .sort()
      .filter((file) => /function public\.erase_customer_data\s*\(/i.test(read(`${dir}/${file}`)))
      .at(-1);
    expect(latest).toBeDefined();
    expect(titular).toContain(latest);
    const plan = read('site-supabase/supabase/tests/database/customer_data_erasure.test.sql').match(/plan\((\d+)\)/)?.[1];
    expect(titular).toContain(`plan(${plan})`);
    expect(titular).not.toMatch(/soma 513 contratos/);
  });
});

describe('template de PR', () => {
  const template = read('.github/pull_request_template.md');

  it('pede evidência real, checagem de migration, convenção de RPC e item da matriz', () => {
    expect(template).toMatch(/Evidência de verificação real/);
    expect(template).toMatch(/Toca migration\?/);
    expect(template).toContain('Convenção de versionamento de RPC');
    expect(read('docs/DATABASE_FUNCTION_CONTRACTS.md')).toMatch(/^## Convenção de versionamento de RPC$/m);
    expect(template).toMatch(/matriz de fechamento/);
    expect(template).toContain('npm run ledger:check');
  });
});
