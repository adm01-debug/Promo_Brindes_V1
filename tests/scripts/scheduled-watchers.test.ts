// @vitest-environment node

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// R9 / D22: os quatro vigias agendados só relatam por issue. Este contrato trava
// horários, permissões mínimas e o environment de cada um, além das regras que as
// objeções da revisão pediram (status 'failing', script sem fetch manual, nada apagado).
const read = (name: string) => readFileSync(`.github/workflows/${name}.yml`, 'utf8');

const cronOf = (workflow: string) => [...workflow.matchAll(/^\s+- cron: '([^']+)'/gm)].map((match) => match[1]);

function topLevelPermissions(workflow: string): Record<string, string> {
  const block = workflow.match(/^permissions:\n((?: {2}[\w-]+: \w+\n)+)/m);
  if (!block) return {};
  return Object.fromEntries(
    block[1]
      .trim()
      .split('\n')
      .map((line) => line.trim().split(': ') as [string, string]),
  );
}

const environmentsOf = (workflow: string) =>
  [...workflow.matchAll(/^ {4}environment: ([\w-]+)$/gm)].map((match) => match[1]);

const pinnedActions = (workflow: string) =>
  [...workflow.matchAll(/uses: ([^\s@]+)@(\S+)/g)].map((match) => ({ action: match[1], ref: match[2] }));

const GITHUB_SCRIPT_SHA = (() => {
  const reminder = read('secrets-rotation-reminder');
  const found = pinnedActions(reminder).find((use) => use.action === 'actions/github-script');
  if (!found) throw new Error('secrets-rotation-reminder.yml sem actions/github-script pinado');
  return found.ref;
})();

describe('vigias agendados (R9, D22)', () => {
  it('cron-external-check: de hora em hora, só main, environment automacao-main, segredo só no passo', () => {
    const workflow = read('cron-external-check');
    expect(cronOf(workflow)).toEqual(['41 * * * *']);
    expect(topLevelPermissions(workflow)).toEqual({ contents: 'read', issues: 'write' });
    expect(environmentsOf(workflow)).toEqual(['automacao-main']);
    expect(workflow).toContain("if: github.ref == 'refs/heads/main'");
    expect(workflow).toContain('select * from public.check_cron_heartbeats()');
    expect(workflow).toMatch(/^ {10}SITE_SUPABASE_DB_URL: \$\{\{ secrets\.SITE_SUPABASE_DB_URL \}\}$/m);
    expect(workflow.match(/secrets\.SITE_SUPABASE_DB_URL/g)).toHaveLength(1);
    expect(workflow).not.toMatch(/^env:/m);
    expect(workflow).toContain('*doufsxqlfjyuvxuezpln*');
  });

  it('monthly-database-review: dia 1 às 12:23 UTC, só issues: write, github-script com o SHA do lembrete de segredos', () => {
    const workflow = read('monthly-database-review');
    expect(cronOf(workflow)).toEqual(['23 12 1 * *']);
    expect(topLevelPermissions(workflow)).toEqual({ issues: 'write' });
    expect(environmentsOf(workflow)).toEqual([]);
    expect(workflow).not.toContain('secrets.');
    expect(workflow).toContain('Revisão mensal do banco — ${parts.month}/${parts.year}');
    expect(workflow).toContain('docs/RUNBOOK_REVISAO_MENSAL_BANCO.md');
    const scripts = pinnedActions(workflow).filter((use) => use.action === 'actions/github-script');
    expect(scripts.map((use) => use.ref)).toEqual([GITHUB_SCRIPT_SHA]);
  });

  it('stale-branches: vigia semanal só leitura, sem fetch manual e sem apagar nada', () => {
    const workflow = read('stale-branches');
    expect(workflow).toMatch(/^name: Branches e refs órfãs \(semanal\)$/m);
    expect(cronOf(workflow)).toEqual(['17 11 * * 1']);
    expect(topLevelPermissions(workflow)).toEqual({ contents: 'read', issues: 'write', 'pull-requests': 'read' });
    expect(environmentsOf(workflow)).toEqual([]);
    expect(workflow).toMatch(/^concurrency:/m);
    expect(workflow).toContain('persist-credentials: false');
    expect(workflow).toContain('fetch-depth: 0');
    expect(workflow).not.toContain('refs/autosave/*:refs/autosave/*');
    expect(workflow).not.toMatch(/git fetch/);
    expect(workflow).toContain('node scripts/check-orphan-refs.mjs > orfaos.txt 2>&1');
    expect(workflow).toMatch(/set \+e\n\s+node scripts\/check-orphan-refs\.mjs[^\n]*\n\s+rc=\$\?/);
    expect(workflow).not.toMatch(/git push|deleteRef|git branch -D|--delete/);
  });

  it('release-observation: após release verde na main, /api/health a cada 5 min por 60 min, sem rollback', () => {
    const workflow = read('release-observation');
    expect(workflow).toContain("workflows: ['Release isolated database then Vercel']");
    expect(workflow).toContain("github.event.workflow_run.conclusion == 'success'");
    expect(workflow).toContain("github.event.workflow_run.head_branch == 'main'");
    // Concurrency no job (depois do `if`): release com falha/cancelado não derruba a observação em curso.
    expect(workflow).not.toMatch(/^concurrency:/m);
    expect(workflow).toMatch(/^ {4}concurrency:\n {6}group: release-observation\n {6}cancel-in-progress: true$/m);
    expect(workflow).toContain('timeout-minutes: 70');
    expect(workflow).toContain('HEALTH_URL: https://promo-brindes-v1.vercel.app/api/health');
    expect(workflow).toContain('checks=13');
    expect(workflow).toContain('(i - 1) * 300');
    expect(topLevelPermissions(workflow)).toEqual({ contents: 'read', issues: 'write' });
    expect(environmentsOf(workflow)).toEqual([]);
    expect(workflow).not.toContain('secrets.');
    expect(workflow).toContain('Observação pós-release falhou — ${sha.slice(0, 7)}');
    expect(workflow).toContain("labels: ['release']");
    expect(workflow).not.toMatch(/vercel (rollback|promote)|request_rollback/);
  });

  it('os quatro pinam actions por SHA completo', () => {
    for (const name of ['cron-external-check', 'monthly-database-review', 'stale-branches', 'release-observation']) {
      for (const use of pinnedActions(read(name))) {
        expect(use.ref, `${name}: ${use.action}`).toMatch(/^[0-9a-f]{40}$/);
      }
    }
  });

  it('runbook registra o lembrete recorrente sem reescrever a linha de 22/11', () => {
    const runbook = readFileSync('docs/RUNBOOK_REVISAO_MENSAL_BANCO.md', 'utf8');
    expect(runbook).toContain('**Lembrete recorrente: não criado**');
    expect(runbook).toMatch(/^\| 01\/12\/2026 \| Lembrete recorrente criado: `\.github\/workflows\/monthly-database-review\.yml`/m);
  });
});

// Os scripts do actions/github-script rodam de verdade, com github/context/core mockados:
// o contrato é o efeito na issue (criar, comentar, atualizar, fechar ou ficar quieto).
type Issue = { number: number; title: string; state: 'open' | 'closed'; body?: string; labels?: string[] };
type Call = { method: string; params: Record<string, unknown> };
type Harness = {
  issues?: Issue[];
  pulls?: { head: { ref: string; repo: { full_name: string } } }[];
  files?: Record<string, string>;
  env?: Record<string, string>;
  labelExists?: boolean;
};

function extractScript(workflow: string, stepName: string): string {
  const lines = workflow.split('\n');
  const step = lines.findIndex((line) => line.trim() === `- name: ${stepName}`);
  if (step < 0) throw new Error(`passo não encontrado: ${stepName}`);
  const scriptAt = lines.findIndex((line, index) => index > step && /^\s+script: \|$/.test(line));
  if (scriptAt < 0 || lines.slice(step + 1, scriptAt).some((line) => /^\s+- name: /.test(line))) {
    throw new Error(`passo sem script: ${stepName}`);
  }
  const keyIndent = lines[scriptAt].search(/\S/);
  const body: string[] = [];
  for (const line of lines.slice(scriptAt + 1)) {
    if (line.trim() && line.search(/\S/) <= keyIndent) break;
    body.push(line);
  }
  const indent = Math.min(...body.filter((line) => line.trim()).map((line) => line.search(/\S/)));
  return body.map((line) => line.slice(indent)).join('\n');
}

async function runScript(script: string, harness: Harness = {}) {
  const { issues = [], pulls = [], files = {}, env = {}, labelExists = true } = harness;
  const calls: Call[] = [];
  const record = (method: string) => async (params: Record<string, unknown>) => {
    calls.push({ method, params });
    return { data: { number: 999 } };
  };
  const rest = {
    issues: {
      listForRepo: async () => ({ data: [] }),
      create: record('create'),
      update: record('update'),
      createComment: record('createComment'),
      createLabel: record('createLabel'),
      getLabel: async () => {
        if (!labelExists) throw Object.assign(new Error('Not Found'), { status: 404 });
        return { data: {} };
      },
    },
    pulls: { list: async () => ({ data: [] }) },
  };
  const github = {
    rest,
    paginate: async (fn: unknown, params: Record<string, unknown>) => {
      if (fn === rest.pulls.list) return pulls;
      if (fn !== rest.issues.listForRepo) throw new Error('paginate inesperado');
      calls.push({ method: 'listForRepo', params });
      // Mesmo filtro da API: estado e label (quando pedido).
      return issues.filter(
        (issue) =>
          (params.state === 'all' || issue.state === params.state) &&
          (!params.labels || (issue.labels ?? []).includes(String(params.labels))),
      );
    },
  };
  const context = { serverUrl: 'https://github.com', repo: { owner: 'dono', repo: 'repo' }, runId: 42 };
  const summary = { addRaw: () => summary, write: async () => undefined };
  const core = { info: () => undefined, summary };
  const fakeRequire = (id: string) => {
    if (id !== 'node:fs') throw new Error(`require inesperado: ${id}`);
    return {
      existsSync: (path: string) => path in files,
      readFileSync: (path: string) => {
        if (!(path in files)) throw new Error(`ENOENT: ${path}`);
        return files[path];
      },
    };
  };
  const AsyncFunction = Object.getPrototypeOf(async () => undefined).constructor as new (
    ...args: string[]
  ) => (...values: unknown[]) => Promise<unknown>;
  await new AsyncFunction('github', 'context', 'core', 'require', 'process', script)(github, context, core, fakeRequire, {
    env,
  });
  const writes = calls.filter((call) => call.method !== 'listForRepo');
  return { calls, writes, of: (method: string) => writes.filter((call) => call.method === method) };
}

describe('vigias agendados: efeito real dos scripts nas issues', () => {
  const cronScript = extractScript(read('cron-external-check'), "Abrir, atualizar ou fechar a issue 'Crons do site atrasados'");
  const heartbeat = (name: string, status: string, isLate: boolean) => ({
    name,
    status,
    is_late: isLate,
    seconds_since_activity: 60,
    last_ok_at: null,
    last_failed_at: null,
    consecutive_failures: 0,
    last_failure_detail: null,
  });
  const heartbeats = (...rows: ReturnType<typeof heartbeat>[]) => ({ 'heartbeats.json': JSON.stringify(rows) });
  const cronIssue = (body: string, state: Issue['state'] = 'open'): Issue => ({
    number: 7,
    title: 'Crons do site atrasados',
    state,
    body,
    labels: ['maintenance'],
  });

  it('cron-external-check: tudo em dia e sem issue aberta → não escreve nada', async () => {
    const result = await runScript(cronScript, {
      files: heartbeats(heartbeat('a', 'ok', false)),
      issues: [cronIssue('<!-- conjunto-atrasado: a=late -->', 'closed')],
    });
    expect(result.writes).toEqual([]);
  });

  it("cron-external-check: falha repetida (status 'failing', is_late=false) abre a issue com o marcador", async () => {
    const result = await runScript(cronScript, {
      files: heartbeats(heartbeat('b', 'ok', false), heartbeat('a', 'failing', false)),
    });
    expect(result.writes.map((call) => call.method)).toEqual(['create']);
    const [created] = result.of('create');
    expect(created.params.title).toBe('Crons do site atrasados');
    expect(created.params.labels).toEqual(['maintenance']);
    expect(created.params.body).toContain('<!-- conjunto-atrasado: a=failing -->');
  });

  it('cron-external-check: mesmo conjunto atrasado → sem comentário nem edição', async () => {
    const result = await runScript(cronScript, {
      files: heartbeats(heartbeat('a', 'failing', false)),
      issues: [cronIssue('<!-- conjunto-atrasado: a=failing -->\nantigo')],
    });
    expect(result.writes).toEqual([]);
  });

  it('cron-external-check: conjunto mudou → atualiza o corpo e comenta uma vez', async () => {
    const result = await runScript(cronScript, {
      files: heartbeats(heartbeat('a', 'failing', false), heartbeat('b', 'late', true)),
      issues: [cronIssue('<!-- conjunto-atrasado: a=failing -->\nantigo')],
    });
    expect(result.writes.map((call) => call.method)).toEqual(['update', 'createComment']);
    expect(result.of('update')[0].params).toMatchObject({ issue_number: 7 });
    expect(result.of('update')[0].params.body).toContain('<!-- conjunto-atrasado: a=failing,b=late+atrasado -->');
    expect(result.of('update')[0].params.state).toBeUndefined();
  });

  it('cron-external-check: tudo normalizou com issue aberta → comenta e fecha', async () => {
    const result = await runScript(cronScript, {
      files: heartbeats(heartbeat('a', 'ok', false)),
      issues: [cronIssue('<!-- conjunto-atrasado: a=failing -->')],
    });
    expect(result.writes.map((call) => call.method)).toEqual(['createComment', 'update']);
    expect(result.of('update')[0].params).toMatchObject({ issue_number: 7, state: 'closed', state_reason: 'completed' });
  });

  const staleScript = extractScript(read('stale-branches'), "Atualizar a issue 'Branches e refs órfãs'");
  const daysAgo = (days: number) => Math.floor(Date.now() / 1000) - days * 24 * 60 * 60;
  const branchesTsv = (...rows: [string, number][]) => ({
    'branches.tsv': rows.map(([name, unix]) => `${name}\t2026-01-01T00:00:00Z\t${unix}\tautor`).join('\n') + '\n',
    'orfaos.txt': 'nenhum órfão',
  });
  const ownPr = (ref: string) => ({ head: { ref, repo: { full_name: 'dono/repo' } } });
  const staleIssue: Issue = { number: 9, title: 'Branches e refs órfãs', state: 'open', body: 'antigo' };

  it('stale-branches: só a branch parada há mais de 60 dias e sem PR aberta entra; sem issue → cria', async () => {
    const result = await runScript(staleScript, {
      files: branchesTsv(['parada', daysAgo(61)], ['parada-com-pr', daysAgo(90)], ['recente', daysAgo(59)]),
      pulls: [ownPr('parada-com-pr')],
      env: { ORPHANS_RC: '0' },
    });
    expect(result.writes.map((call) => call.method)).toEqual(['create']);
    const body = String(result.of('create')[0].params.body);
    expect(body).toContain('`parada`');
    expect(body).not.toContain('`parada-com-pr`');
    expect(body).not.toContain('`recente`');
    expect(result.of('create')[0].params.labels).toEqual(['maintenance']);
  });

  it('stale-branches: lista zerada e script de órfãos com código 0 → comenta e fecha a issue', async () => {
    const result = await runScript(staleScript, {
      files: branchesTsv(['recente', daysAgo(1)]),
      issues: [staleIssue],
      env: { ORPHANS_RC: '0' },
    });
    expect(result.writes.map((call) => call.method)).toEqual(['createComment', 'update']);
    expect(result.of('update')[0].params).toMatchObject({ issue_number: 9, state: 'closed' });
  });

  it('stale-branches: órfão pendente (código ≠ 0) mantém a issue aberta e só atualiza o corpo', async () => {
    const result = await runScript(staleScript, {
      files: branchesTsv(['recente', daysAgo(1)]),
      issues: [staleIssue],
      env: { ORPHANS_RC: '1' },
    });
    expect(result.writes.map((call) => call.method)).toEqual(['update']);
    expect(result.of('update')[0].params.state).toBeUndefined();
    expect(result.of('update')[0].params.body).toContain('código de saída 1');
  });

  const monthlyScript = extractScript(read('monthly-database-review'), 'Abrir a issue do mês (sem duplicar)');
  const monthParts = Object.fromEntries(
    new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', month: '2-digit', year: 'numeric' })
      .formatToParts(new Date())
      .map((part) => [part.type, part.value]),
  );
  const monthlyTitle = `Revisão mensal do banco — ${monthParts.month}/${monthParts.year}`;

  it('monthly-database-review: issue do mês fechada e sem label → não cria outra', async () => {
    const result = await runScript(monthlyScript, {
      issues: [{ number: 3, title: monthlyTitle, state: 'closed', labels: [] }],
    });
    expect(result.writes).toEqual([]);
    expect(result.calls[0].params.state).toBe('all');
    expect(result.calls[0].params.labels).toBeUndefined();
  });

  it('monthly-database-review: sem issue do mês → cria com o checklist e o label maintenance', async () => {
    const result = await runScript(monthlyScript, {
      issues: [{ number: 2, title: 'Revisão mensal do banco — 01/2000', state: 'closed', labels: ['maintenance'] }],
    });
    expect(result.writes.map((call) => call.method)).toEqual(['create']);
    expect(result.of('create')[0].params).toMatchObject({ title: monthlyTitle, labels: ['maintenance'] });
    expect(result.of('create')[0].params.body).toContain('docs/RUNBOOK_REVISAO_MENSAL_BANCO.md');
  });

  const observationScript = extractScript(read('release-observation'), 'Abrir ou comentar a issue da observação');
  const observationEnv = {
    RELEASE_SHA: 'abcdef1234567890abcdef1234567890abcdef12',
    HEALTH_URL: 'https://exemplo.invalid/api/health',
    CHECK: '4/13',
    FAILED_AT: '2026-12-01T12:00:00Z',
    HTTP_STATUS: '503',
    DETAIL: '{"ok":false}',
  };

  it('release-observation: sem issue e sem label → cria o label release e a issue do sha', async () => {
    const result = await runScript(observationScript, { env: observationEnv, labelExists: false });
    expect(result.writes.map((call) => call.method)).toEqual(['createLabel', 'create']);
    expect(result.of('create')[0].params).toMatchObject({
      title: 'Observação pós-release falhou — abcdef1',
      labels: ['release'],
    });
    expect(result.of('create')[0].params.body).toContain('HTTP: 503');
  });

  it('release-observation: issue do mesmo sha aberta → só comenta', async () => {
    const result = await runScript(observationScript, {
      env: observationEnv,
      issues: [{ number: 5, title: 'Observação pós-release falhou — abcdef1', state: 'open', labels: ['release'] }],
    });
    expect(result.writes.map((call) => call.method)).toEqual(['createComment']);
    expect(result.of('createComment')[0].params).toMatchObject({ issue_number: 5 });
  });
});
