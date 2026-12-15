// @vitest-environment node

// Lote L25 (PF-103/NOVO-DOC-03, NOVO-DOC-06/08/09/10, CRIT-4-1/4-4, PF-80, D13, WF73,
// GR38): inventários e auditorias que afirmavam um estado do repositório e envelheceram
// sem que nada reprovasse. Cada caso confere o documento contra o arquivo que prova
// (ou desmente) a afirmação, em vez de fixar o texto.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(file, 'utf8');
const migrations = readdirSync('site-supabase/supabase/migrations');
const hasMigration = (prefix: string) => migrations.some((name) => name.startsWith(prefix));

function tableRows(markdown: string, firstCell: RegExp): string[][] {
  return markdown
    .split('\n')
    .filter((line) => line.startsWith('|'))
    .map((line) => line.split(/(?<!\\)\|/).slice(1, -1).map((cell) => cell.trim()))
    .filter((cells) => firstCell.test(cells[0] ?? ''));
}

describe('matriz risco → camada de teste (PF-103, NOVO-DOC-03)', () => {
  const matrix = read('docs/MATRIZ_RISCO_CAMADA_TESTE.md');

  it('não grava contagem fixa de arquivos na tabela de camadas', () => {
    const layers = tableRows(matrix, /^(Unitário|Função serverless|Ferramenta|Banco|Navegador|Produção)/);
    expect(layers).toHaveLength(6);
    for (const cells of layers) expect(cells.at(-1)).not.toMatch(/^\d+\s+(arquivos|scripts)/);
  });

  it('linha que cita um spec e2e existente não declara o risco sem e2e nem pendente de PR', () => {
    const risks = tableRows(matrix, /^(?!Risco de negócio|---|Camada)/).filter((cells) => cells.length === 4);
    const withSpec = risks.filter((cells) => /e2e\/[a-z-]+\.spec\.ts/.test(cells[2]));
    expect(withSpec.length).toBeGreaterThan(0);
    for (const [, , evidence, gap] of withSpec) {
      for (const spec of evidence.match(/e2e\/[a-z-]+\.spec\.ts/g) ?? []) expect(existsSync(spec), spec).toBe(true);
      expect(gap).not.toMatch(/nenhum e2e|até #\d+/i);
    }
  });

  it('cita o e2e do anexo do briefing, que existe desde o PR #206', () => {
    expect(existsSync('e2e/briefing-upload.spec.ts')).toBe(true);
    expect(matrix).toContain('`e2e/briefing-upload.spec.ts`');
  });
});

describe('contagens datadas de migrations (NOVO-DOC-06)', () => {
  it('prod-readiness amarra a contagem ao SHA da execução', () => {
    const lines = read('docs/prod-readiness.md').split('\n').filter((line) => /\d+ migrations/.test(line));
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) expect(line).toContain('8a810bd');
  });

  it('SITE_SUPABASE_SETUP não afirma quantas migrations o repositório tem "hoje"', () => {
    expect(read('docs/SITE_SUPABASE_SETUP.md')).not.toMatch(/hoje \*\*\d+ migrations\*\*/);
  });
});

describe('funcionalidades.csv (NOVO-DOC-08)', () => {
  it('F-06 não diz "sem consumidor" quando o trigger de alerta de contato existe', () => {
    expect(hasMigration('20261117010000_add_commercial_team_contact_alert')).toBe(true);
    const f06 = read('analise-prs/funcionalidades.csv').split('\n').find((line) => line.startsWith('F-06,'));
    expect(f06).toBeDefined();
    expect(f06).not.toMatch(/sem consumidor/);
    expect(f06).toContain('contact_requests_enqueue_commercial_alert');
  });
});

describe('regras-de-negocio.md (NOVO-DOC-09)', () => {
  const rules = read('analise-prs/regras-de-negocio.md');
  const status = (id: string) => tableRows(rules, new RegExp(`^${id}$`))[0]?.at(-1) ?? '';

  // Cada RN só pode ficar RESOLVIDA/PARCIAL enquanto a prova existir; e não pode voltar
  // a VIGENTE/SUSPEITA enquanto ela existir.
  const resolved: Array<[string, () => boolean]> = [
    ['RN-CAT-10', () => read('src/lib/catalog.ts').includes('CATALOG_REQUEST_TIMEOUT_MS')],
    ['RN-AUTH-04', () => read('api/customer-proposals.ts').includes('response.status(429)')],
    ['RN-AUTH-07', () => read('e2e/smoke.spec.ts').includes('logout em outra aba invalida contato e consentimento')],
    ['RN-AUTH-08', () => hasMigration('20261121110000_add_titular_lgpd_rights_rpcs')],
    ['RN-AUTH-09', () => hasMigration('20261117030000_complete_customer_data_erasure')],
    ['RN-AUTH-10', () => hasMigration('20261121110000_add_titular_lgpd_rights_rpcs')],
    ['RN-AUTH-11', () => hasMigration('20261122110000_add_pii_read_audit')],
    ['RN-NOT-02', () => {
      const handler = read('api/notifications.ts');
      const health = handler.indexOf('await reportQueueHealth();');
      return health > -1 && health < handler.indexOf("error: 'notification_provider_not_configured'");
    }],
    ['RN-NOT-04', () => hasMigration('20261122060000_add_notification_backlog_age_cutoff')],
    ['RN-NOT-05', () => hasMigration('20261122050000_add_notification_suppression_and_reprocessing')],
    ['RN-FIN-01', () => hasMigration('20261122030000_add_commercial_backoffice_rpcs')],
    ['RN-FIN-04', () => read('.github/workflows/release.yml').includes('supabase db push')],
  ];

  it.each(resolved)('%s fica RESOLVIDA enquanto a prova existir', (id, proof) => {
    expect(proof()).toBe(true);
    expect(status(id)).toBe('RESOLVIDA');
  });

  it.each([['RN-ORC-12'], ['RN-NOT-07']])('%s fica PARCIAL: código pronto, destino em produção pendente', (id) => {
    expect(status(id)).toMatch(/^PARCIAL/);
  });

  it('RN-NOT-04 não cita mais a migration antiga como fonte', () => {
    const row = tableRows(rules, /^RN-NOT-04$/)[0].join('|');
    expect(row).not.toContain('20260923200000');
  });

  it('toda migration citada pelo nome completo existe', () => {
    for (const name of rules.match(/\d{14}_[a-z0-9_]+\.sql/g) ?? []) expect(migrations, name).toContain(name);
  });
});

describe('PENDENCIAS.md (NOVO-DOC-10)', () => {
  it('registra o conflito do #99 como resolvido enquanto o ESLint 10 e o plugin compatível estiverem no package.json', () => {
    const pkg = JSON.parse(read('package.json')) as { devDependencies: Record<string, string> };
    expect(pkg.devDependencies['eslint-plugin-jsx-a11y-x']).toBeDefined();
    expect(pkg.devDependencies.eslint).toMatch(/^\^?10\./);
    const pending = read('PENDENCIAS.md');
    expect(pending).toMatch(/## Resolvido — conflito de dependências do PR #99/);
    expect(pending).not.toContain('Esta seção deixa de ser uma pendência após o merge do PR');
  });
});

describe('auditorias datadas (CRIT-4-1, CRIT-4-4)', () => {
  it('PF-38/#211 não aparece como PR aberta sem a correção de que foi mergeada', () => {
    for (const file of [
      'docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md',
      'docs/audits/planejado-x-implementado-20261120/02-pf-23-56-portal-lgpd-experiencia.md',
    ]) {
      for (const line of read(file).split('\n').filter((l) => /#211\b/.test(l) && /abertas?\b/.test(l))) {
        expect(line, `${file}: ${line.slice(0, 80)}`).toMatch(/mergead/);
      }
    }
    expect(read('src/components/CampaignFinder.tsx')).toContain('Ainda não sei o que escolher');
  });

  it('auditoria de refs usa a cadência real da branch contexto e cobre todos os refs da linha de base', () => {
    const audit = read('docs/AUDITORIA_REFS_AUTOSAVE_20261118.md');
    expect(read('.github/workflows/contexto.yml')).toMatch(/cron: '7 \* \* \* \*'/);
    expect(audit).not.toMatch(/a cada 10 minutos/);
    expect(audit).toContain('de hora em hora');
    const baseline = JSON.parse(read('scripts/orphan-refs-baseline.json')) as { triaged: Array<{ ref: string }> };
    for (const { ref } of baseline.triaged) {
      expect(audit, ref).toContain(ref.replace(/^autosave\/(branches\/)?/, ''));
    }
  });
});

describe('AUTOMACAO_LOCAL.md e perfil de automação (D13 scripts)', () => {
  const doc = read('docs/AUTOMACAO_LOCAL.md');
  const config = JSON.parse(read('scripts/automation.config.json')) as {
    testSuites: string[];
    registrations: Array<{ files: string[]; reason?: string }>;
  };

  it('documenta toda suíte e todo arquivo registrado no perfil', () => {
    const missing = [...config.testSuites, ...config.registrations.flatMap((r) => r.files)].filter(
      (file) => !doc.includes(`\`${file}\``),
    );
    expect(missing).toEqual([]);
  });

  it('não chama de "sem chamador" um script importado por outro', () => {
    const importers = ['scripts/generate-database-dictionary.mjs', 'scripts/generate-database-schema-doc.mjs'];
    for (const file of importers) expect(read(file)).toContain("from './_lib/supabaseDbQuery.mjs'");
    const row = doc.split('\n').find((line) => line.includes('`scripts/_lib/supabaseDbQuery.mjs`'));
    expect(row).not.toMatch(/sem chamador/i);
    const registration = config.registrations.find((r) => r.files.includes('scripts/_lib/supabaseDbQuery.mjs'));
    expect(registration?.reason).not.toMatch(/sem chamador/i);
  });

  it('não descreve Husky nem script prepare que o repositório não tem', () => {
    const pkg = JSON.parse(read('package.json')) as { scripts: Record<string, string>; devDependencies: Record<string, string> };
    expect(pkg.scripts.prepare).toBeUndefined();
    expect(pkg.devDependencies.husky).toBeUndefined();
    expect(doc).not.toMatch(/pelo prepare|`prepare`, hooks e guards existentes foram preservados|não substitui os arquivos Husky/);
  });
});

describe('contrato das funções do banco (D13 contratos, PF-80)', () => {
  const contracts = read('docs/DATABASE_FUNCTION_CONTRACTS.md');

  it('todo caminho de repositório citado existe', () => {
    // `tsx` precisa vir antes de `ts`: em regex a alternância pega o primeiro que casa,
    // então `ContactBackofficePage.tsx` era truncado em `...Page.ts` e acusado de não existir.
    const paths = contracts.match(/(?:src|api|shared|scripts|tests|site-supabase)\/[A-Za-z0-9_./-]+\.(?:tsx|ts|mjs|sql)/g) ?? [];
    expect(paths.length).toBeGreaterThan(10);
    expect(paths.filter((file) => !existsSync(file))).toEqual([]);
  });

  it('cita código de aplicação pelo símbolo, não pela linha', () => {
    expect(contracts.match(/(?:api|src|shared)\/[A-Za-z0-9_./-]+\.(?:ts|tsx):\d+/g) ?? []).toEqual([]);
  });

  it('a convenção 5 aponta o teste que de fato consulta pg_proc', () => {
    expect(read('site-supabase/supabase/tests/database/function_catalog_hygiene.test.sql')).toContain('having count(*) > 1');
    expect(contracts).toContain('function_catalog_hygiene.test.sql');
    expect(contracts).not.toContain('tests/database/status_state_machine.test.sql');
  });

  it('as filas de notificação respondem 503, não 500, como o handler', () => {
    expect(read('api/notifications.ts')).toContain("status(503).json({ error: 'notification_delivery_unavailable' })");
    for (const token of ['invalid_notification_claim_input', 'invalid_notification_finalize_input', 'invalid_notification_acceptance_input']) {
      const row = contracts.split('\n').find((line) => line.startsWith(`| \`${token}\``));
      expect(row, token).toMatch(/\| 503 \(`notification_delivery_unavailable`/);
    }
  });

  it('rate_limit_exceeded lista as quatro RPCs além do lead', () => {
    for (const rpc of ['preflight_site_lead_request', 'get_my_proposal_document', 'get_my_briefing_asset_verification', 'request_my_quote_adjustment']) {
      expect(contracts).toMatch(new RegExp(`\\| \`rate_limit_exceeded\` \\|[^\\n]*${rpc}`));
    }
  });
});

describe('README e GRAPHIFY (D13 README, WF73, GR38)', () => {
  const readme = read('README.md');

  it('README não termina num título vazio e mostra o gate', () => {
    expect(readme.trimEnd()).not.toMatch(/##[^\n]*$/);
    expect(readme).toMatch(/## Verificações\n[\s\S]*npm run check/);
  });

  it('README tem badge para cada workflow de .github/workflows', () => {
    const workflows = readdirSync('.github/workflows').filter((name) => name.endsWith('.yml'));
    expect(workflows.length).toBeGreaterThan(0);
    for (const workflow of workflows) expect(readme, workflow).toContain(`actions/workflows/${workflow}/badge.svg`);
  });

  it('GRAPHIFY.md ensina a instalar o CLI pela versão fixada', () => {
    const graphify = read('docs/GRAPHIFY.md');
    expect(graphify).toMatch(/## Instalação do CLI/);
    expect(graphify).toContain('pip install --user -r requirements-graphify.txt');
    // D24: uv --generate-hashes grava a linha principal sem o extra [sql].
    expect(read('requirements-graphify.txt')).toMatch(/^graphifyy==/m);
  });
});
