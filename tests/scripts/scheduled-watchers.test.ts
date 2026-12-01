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

  it('cron-external-check: falha repetida conta como atrasado e a issue só fala quando o conjunto muda', () => {
    const workflow = read('cron-external-check');
    expect(workflow).toContain("row.is_late === true || ['late', 'failing'].includes(row.status)");
    expect(workflow).toContain("const title = 'Crons do site atrasados';");
    expect(workflow).toContain("labels: ['maintenance']");
    expect(workflow).toContain('includes(marker(signature))');
    expect(workflow).toContain("state: 'closed'");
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
    expect(workflow).toContain("const title = 'Branches e refs órfãs';");
    expect(workflow).toContain('60 * 24 * 60 * 60');
    expect(workflow).toContain('!withOpenPr.has(branch.name)');
    expect(workflow).not.toMatch(/git push|deleteRef|git branch -D|--delete/);
  });

  it('release-observation: após release verde na main, /api/health a cada 5 min por 60 min, sem rollback', () => {
    const workflow = read('release-observation');
    expect(workflow).toContain("workflows: ['Release isolated database then Vercel']");
    expect(workflow).toContain("github.event.workflow_run.conclusion == 'success'");
    expect(workflow).toContain("github.event.workflow_run.head_branch == 'main'");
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
