import { execFileSync } from 'node:child_process';
import { realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Etapa 38 do plano de correções
// (docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260916.md): confirma ou recalibra o
// limiar de alerta operacional (QUEUE_AGE_ALERT_SECONDS em api/notifications.ts) com
// dados reais de tempo de processamento sob carga — o valor existente já tinha uma
// justificativa própria (tolerância à cadência do cron), mas nunca fora comparado ao
// tempo real de fila. Enfileira JOB_COUNT quote_requests sintéticas
// (o caminho real de criação de job — trigger enqueue_quote_confirmations, não um
// insert direto em notification_deliveries) e drena com o contrato real de
// claim_site_notification_deliveries/finalize_site_notification_delivery, injetando
// latência e uma taxa de falha no "provedor" (aqui, um atraso simulado — não uma
// chamada HTTP real, mesma fronteira que os testes vitest de api/notifications.ts já
// mockam). Não faz parte de npm run check: é uma calibração pontual, não um gate de
// CI, e sua duração real depende do backoff exponencial de verdade (site_private.
// next_retry_at) — rodar manualmente com `npm run db:site:reset` antes.
//
// Requer o stack local do Supabase rodando.
//
// Metas de carga aprovadas (decisão D19, FE026 — docs/decisoes/2026-12-01-decisoes-delegadas.md):
// 1.000 jobs com 10% de falha simulada drenados em até 20 min, nenhum envio duplicado e
// nenhum job além de 5 tentativas. Fora de qualquer meta o script sai com código 1.
// Escopo: a fila de confirmação ao cliente (claim_site_notification_deliveries). O alerta
// do time comercial tem worker e claim próprios e não entra em nenhuma meta da D19.
//
// Os 20 min valem para quem conclui antes da última tentativa. Quem chega à 5ª tentativa
// passa, por política, pela escada inteira de backoff (site_private.next_retry_at:
// 60·2^(n-1) s com até 20% de jitter = 900 a 1080 s só de espera). Com a 1ª passada de
// 1.000 jobs levando uns 340 s, esse job terminaria depois dos 20 min por desenho, não por
// regressão (≈9,5% das rodadas têm ao menos um). Para ele o limite é 20 min + o backoff
// máximo que a política impõe, e o laço só para depois disso.
const SOAK_MAX_DRAIN_MS = 20 * 60 * 1000;
const SOAK_MAX_ATTEMPTS = 5;

// NOVO-PC-01: o endereco do banco era fixo no codigo. O padrao segue sendo o
// Supabase local na porta do projeto; SITE_SOAK_DB_URL permite apontar para
// outra instancia descartavel sem editar o script. Nao aceita credencial de
// producao por acidente: quem define a variavel escolhe o alvo, e o guard
// npm run db:site:guard continua sendo o que barra o ref canonico.
const DB_URL = process.env.SITE_SOAK_DB_URL?.trim() || 'postgresql://postgres:postgres@127.0.0.1:56322/postgres';
const DEFAULT_JOB_COUNT = 1000;
const DEFAULT_FAILURE_RATE = 0.1;
const MAX_JOB_COUNT = 100_000;
const PSQL_TIMEOUT_MS = 5 * 60 * 1000;
const BATCH_SIZE = 25; // notification_policy().batch_max
const MAX_ATTEMPTS = 5; // notification_policy().max_attempts
const RETRY_BASE_SECONDS = 60; // notification_policy().retry_base_seconds
const RETRY_CAP_SECONDS = 3600; // notification_policy().retry_cap_seconds
const RETRY_JITTER_MAX = 0.2; // site_private.next_retry_at: delay * (1 + jitter * 0.2)
const MIN_LATENCY_MS = 50;
const MAX_LATENCY_MS = 300;
const POLL_INTERVAL_MS = 3_000;

// Maior espera de backoff que a política impõe a um job antes da tentativa `attempt`
// (soma dos atrasos após as falhas 1..attempt-1, com o jitter máximo).
export function maxBackoffBeforeAttemptMs(attempt) {
  let totalSeconds = 0;
  for (let failure = 1; failure < attempt; failure += 1) {
    totalSeconds += Math.min(RETRY_BASE_SECONDS * 2 ** Math.min(failure - 1, 10), RETRY_CAP_SECONDS) * (1 + RETRY_JITTER_MAX);
  }
  return Math.round(totalSeconds * 1000);
}

const LAST_ATTEMPT_MAX_DRAIN_MS = SOAK_MAX_DRAIN_MS + maxBackoffBeforeAttemptMs(SOAK_MAX_ATTEMPTS);
// O laço espera o job da última tentativa terminar (mais uma folga de 2 min para poll e
// processamento); parar antes transformaria o corte do teste em reprovação.
const SOAK_LOOP_CAP_MS = LAST_ATTEMPT_MAX_DRAIN_MS + 2 * 60 * 1000;

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const RUN_ID = Date.now().toString(36);

// Valida antes de tocar no banco: `abc` virava NaN dentro do SQL, e `10` (querendo dizer
// 10%) fazia toda tentativa falhar.
export function parseSoakConfig(env = process.env) {
  const rawJobCount = env.SOAK_JOB_COUNT?.trim();
  const jobCount = rawJobCount ? Number(rawJobCount) : DEFAULT_JOB_COUNT;
  if (!Number.isInteger(jobCount) || jobCount < 1 || jobCount > MAX_JOB_COUNT) {
    throw new Error(`SOAK_JOB_COUNT deve ser um inteiro entre 1 e ${MAX_JOB_COUNT}.`);
  }
  const rawFailureRate = env.SOAK_FAILURE_RATE?.trim();
  const failureRate = rawFailureRate ? Number(rawFailureRate) : DEFAULT_FAILURE_RATE;
  if (!Number.isFinite(failureRate) || failureRate < 0 || failureRate > 1) {
    throw new Error('SOAK_FAILURE_RATE deve ser um número entre 0 e 1 (ex.: 0.1 para 10%).');
  }
  return { jobCount, failureRate };
}

function psql(sql) {
  try {
    return execFileSync('psql', [DB_URL, '-At', '-c', sql], {
      encoding: 'utf8',
      maxBuffer: 256 * 1024 * 1024,
      timeout: PSQL_TIMEOUT_MS,
    }).trim();
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error('psql não encontrado no PATH: instale o cliente do PostgreSQL para rodar o soak test.', { cause: error });
    }
    if (error.code === 'ETIMEDOUT') {
      throw new Error(`psql não respondeu em ${PSQL_TIMEOUT_MS / 1000}s e foi interrompido.`, { cause: error });
    }
    if (error.status === 2) {
      throw new Error('Não foi possível conectar ao Postgres local do Supabase em 127.0.0.1:56322. Suba o stack e recrie o banco antes do soak test: npm run db:site:reset', { cause: error });
    }
    throw new Error(`psql falhou (código ${error.status ?? error.signal ?? error.code}; a mensagem do banco está acima).`, { cause: error });
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function percentile(sortedValues, p) {
  if (sortedValues.length === 0) return null;
  const index = Math.min(sortedValues.length - 1, Math.ceil((p / 100) * sortedValues.length) - 1);
  return sortedValues[Math.max(0, index)];
}

// `exhausted` é o estado terminal que o próprio claim grava (desde a migration
// 20260922120000) em quem esgotou as tentativas; `failed` com tentativas esgotadas cobre
// o intervalo até o claim seguinte.
export function isTerminalDelivery(row) {
  return row.status === 'sent' || row.status === 'exhausted' || (row.status === 'failed' && row.attempts >= MAX_ATTEMPTS);
}

// Ainda elegível para o claim: o laço só para com zero destes (ou no teto).
function isQueuedDelivery(row) {
  return (row.status === 'pending' || row.status === 'processing' || row.status === 'failed') && row.attempts < MAX_ATTEMPTS;
}

// Separa as linhas finais por desfecho. O tempo de drenagem sai do relógio do banco: todos
// os jobs são criados no mesmo insert, então o maior tempo de fila de um grupo é o tempo
// que a fila levou para drenar esse grupo.
export function summarizeFinalRows(rows) {
  const terminalDurationsMs = [];
  let drainElapsedMs = 0;
  let lastAttemptDrainElapsedMs = 0;
  let queuedTotal = 0;
  let cancelledTotal = 0;
  const stuckStatuses = {};
  let maxAttemptsObserved = 0;
  for (const row of rows) {
    maxAttemptsObserved = Math.max(maxAttemptsObserved, row.attempts);
    if (isTerminalDelivery(row)) {
      const durationMs = (row.terminalEpoch - row.enqueuedEpoch) * 1000;
      terminalDurationsMs.push(durationMs);
      if (row.attempts >= MAX_ATTEMPTS) lastAttemptDrainElapsedMs = Math.max(lastAttemptDrainElapsedMs, durationMs);
      else drainElapsedMs = Math.max(drainElapsedMs, durationMs);
    } else if (isQueuedDelivery(row)) {
      queuedTotal += 1;
    } else if (row.status === 'cancelled') {
      cancelledTotal += 1;
    } else {
      const key = `${row.status} com ${row.attempts} tentativas`;
      stuckStatuses[key] = (stuckStatuses[key] ?? 0) + 1;
    }
  }
  terminalDurationsMs.sort((a, b) => a - b);
  return { terminalDurationsMs, drainElapsedMs, lastAttemptDrainElapsedMs, queuedTotal, cancelledTotal, stuckStatuses, maxAttemptsObserved };
}

// Compara a rodada com as metas da D19 e devolve uma mensagem por meta violada (vazio = dentro).
// Cada causa tem a sua mensagem: job cancelado ou parado fora da fila não é lentidão.
export function evaluateSoakGoals({
  drainElapsedMs,
  lastAttemptDrainElapsedMs = 0,
  queuedTotal = 0,
  cancelledTotal = 0,
  stuckStatuses = {},
  finalizeRejected = 0,
  duplicateSends,
  maxAttemptsObserved,
}) {
  const violations = [];
  const limitS = SOAK_MAX_DRAIN_MS / 1000;
  const lastAttemptLimitS = LAST_ATTEMPT_MAX_DRAIN_MS / 1000;
  if (queuedTotal > 0) {
    violations.push(`drenagem não terminou no teto de ${SOAK_LOOP_CAP_MS / 1000}s do teste: ${queuedTotal} job(s) ainda na fila.`);
  }
  if (drainElapsedMs > SOAK_MAX_DRAIN_MS) {
    violations.push(`drenagem levou ${Math.round(drainElapsedMs / 1000)}s, acima do limite de ${limitS}s.`);
  }
  if (lastAttemptDrainElapsedMs > LAST_ATTEMPT_MAX_DRAIN_MS) {
    violations.push(`job que chegou à ${SOAK_MAX_ATTEMPTS}ª tentativa levou ${Math.round(lastAttemptDrainElapsedMs / 1000)}s, acima de ${lastAttemptLimitS}s (${limitS}s + backoff máximo da política).`);
  }
  if (cancelledTotal > 0) {
    violations.push(`${cancelledTotal} job(s) cancelado(s) pela própria fila (pedido em spam, destinatário suprimido ou apagado, ou fora de max_age): a entrega deles não foi medida.`);
  }
  const stuck = Object.entries(stuckStatuses);
  if (stuck.length > 0) {
    const total = stuck.reduce((sum, [, count]) => sum + count, 0);
    violations.push(`${total} job(s) sem estado final e fora do alcance do claim (${stuck.map(([key, count]) => `${count} ${key}`).join(', ')}).`);
  }
  if (finalizeRejected > 0) {
    violations.push(`${finalizeRejected} finalização(ões) recusada(s) por finalize_site_notification_delivery (lease perdido ou status já alterado).`);
  }
  if (duplicateSends > 0) {
    violations.push(`${duplicateSends} envio(s) duplicado(s): delivery já enviado voltou a ser reivindicado e enviado.`);
  }
  if (maxAttemptsObserved > SOAK_MAX_ATTEMPTS) {
    violations.push(`job com ${maxAttemptsObserved} tentativas, acima do limite de ${SOAK_MAX_ATTEMPTS}.`);
  }
  return violations;
}

// Escopo: audience = 'customer'. Desde a migration 20261106150448 cada quote_request também
// gera um delivery de e-mail para o time comercial, mas ele é drenado por outro claim
// (claim_site_commercial_team_alerts); claim_site_notification_deliveries só devolve
// audience = 'customer'. Sem o filtro, a pré-condição via 2N jobs e o drain nunca terminava.
async function main() {
  const { jobCount: JOB_COUNT, failureRate: FAILURE_RATE } = parseSoakConfig();
  console.log(`Semeando ${JOB_COUNT} quote_requests sintéticas (run ${RUN_ID})...`);
  psql(`
    insert into site_private.quote_requests (client_request_id, request_hash, source, contact_name, company, email, phone, client_submitted_at)
    select 'soak-${RUN_ID}-' || g, repeat('f', 64), 'site-promo-brindes', 'Fixture Soak', 'Fixture Co', 'soak' || g || '@example.test', '11999999999', now()
    from generate_series(1, ${JOB_COUNT}) g;
  `);

  const seeded = Number(psql(`
    select count(*) from site_private.notification_deliveries delivery
    join site_private.quote_requests request on request.id = delivery.request_id
    where request.client_request_id like 'soak-${RUN_ID}-%' and delivery.channel = 'email' and delivery.audience = 'customer';
  `));
  if (seeded !== JOB_COUNT) {
    throw new Error(`pré-condição falhou: esperava ${JOB_COUNT} jobs semeados, encontrou ${seeded}`);
  }

  const startedAt = Date.now();
  let claimedTotal = 0;
  let deliveredTotal = 0;
  let exhaustedTotal = 0;
  let consecutiveEmptyPolls = 0;
  const sentIds = new Set();
  let duplicateSends = 0;
  let maxClaimedAttempt = 0;
  let finalizeRejected = 0;

  while (Date.now() - startedAt < SOAK_LOOP_CAP_MS) {
    const claimedRaw = psql(`
      select coalesce(jsonb_agg(jsonb_build_object('id', payload ->> 'id', 'requestId', payload ->> 'requestId', 'attempt', (payload ->> 'attempt')::int)), '[]'::jsonb)::text
      from jsonb_array_elements(public.claim_site_notification_deliveries(array['email'], ${BATCH_SIZE})) as payload;
    `);
    const claimed = JSON.parse(claimedRaw || '[]');

    if (claimed.length === 0) {
      const remaining = Number(psql(`
        select count(*) from site_private.notification_deliveries delivery
        join site_private.quote_requests request on request.id = delivery.request_id
        where request.client_request_id like 'soak-${RUN_ID}-%' and delivery.channel = 'email' and delivery.audience = 'customer'
          and delivery.status in ('pending', 'processing', 'failed') and delivery.attempts < ${MAX_ATTEMPTS};
      `));
      if (remaining === 0) break;
      consecutiveEmptyPolls += 1;
      if (consecutiveEmptyPolls % 10 === 0) {
        console.log(`  aguardando backoff: ${remaining} jobs ainda elegíveis para nova tentativa mais tarde (${Math.round((Date.now() - startedAt) / 1000)}s decorridos)...`);
      }
      await sleep(POLL_INTERVAL_MS);
      continue;
    }
    consecutiveEmptyPolls = 0;
    claimedTotal += claimed.length;

    for (const job of claimed) {
      if (sentIds.has(job.id)) duplicateSends += 1;
      maxClaimedAttempt = Math.max(maxClaimedAttempt, job.attempt);
      const latencyMs = MIN_LATENCY_MS + Math.random() * (MAX_LATENCY_MS - MIN_LATENCY_MS);
      await sleep(latencyMs);
      const providerFails = Math.random() < FAILURE_RATE;
      const status = providerFails ? 'failed' : 'sent';

      const finalized = psql(`
        select public.finalize_site_notification_delivery(
          '${job.id}'::uuid,
          (select lease_token from site_private.notification_deliveries where id = '${job.id}'::uuid),
          '${status}',
          'soak-simulated-provider',
          null,
          ${providerFails ? "'soak_simulated_failure'" : 'null'},
          null
        );
      `);
      if (finalized !== 't') {
        finalizeRejected += 1;
        continue;
      }

      if (status === 'sent') {
        deliveredTotal += 1;
        sentIds.add(job.id);
      } else if (job.attempt >= MAX_ATTEMPTS) {
        exhaustedTotal += 1;
      }
    }
  }
  const drainElapsedMs = Date.now() - startedAt;

  const finalRows = psql(`
    select
      request.client_request_id,
      extract(epoch from delivery.created_at) as enqueued_epoch,
      extract(epoch from delivery.updated_at) as terminal_epoch,
      delivery.status,
      delivery.attempts
    from site_private.notification_deliveries delivery
    join site_private.quote_requests request on request.id = delivery.request_id
    where request.client_request_id like 'soak-${RUN_ID}-%' and delivery.channel = 'email' and delivery.audience = 'customer';
  `)
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [clientRequestId, enqueuedEpoch, terminalEpoch, status, attempts] = line.split('|');
      return { clientRequestId, enqueuedEpoch: Number(enqueuedEpoch), terminalEpoch: Number(terminalEpoch), status, attempts: Number(attempts) };
    });

  const summary = summarizeFinalRows(finalRows);
  const { terminalDurationsMs, queuedTotal, cancelledTotal, stuckStatuses } = summary;
  const maxAttemptsObserved = Math.max(maxClaimedAttempt, summary.maxAttemptsObserved);
  const stuckTotal = Object.values(stuckStatuses).reduce((sum, count) => sum + count, 0);
  const inconclusiveTotal = queuedTotal + cancelledTotal + stuckTotal;

  // Fora do escopo das metas, mas declarado: o mesmo insert criou os alertas do time
  // comercial, que só o worker de commercial-alerts drena.
  const commercialAlertsOutOfScope = Number(psql(`
    select count(*) from site_private.notification_deliveries delivery
    join site_private.quote_requests request on request.id = delivery.request_id
    where request.client_request_id like 'soak-${RUN_ID}-%' and delivery.audience = 'commercial_team';
  `));

  const totalElapsedS = Math.round(drainElapsedMs / 1000);
  const p50Ms = percentile(terminalDurationsMs, 50);
  const p95Ms = percentile(terminalDurationsMs, 95);
  const maxMs = terminalDurationsMs.length > 0 ? terminalDurationsMs[terminalDurationsMs.length - 1] : null;
  const goalViolations = evaluateSoakGoals({
    drainElapsedMs: summary.drainElapsedMs,
    lastAttemptDrainElapsedMs: summary.lastAttemptDrainElapsedMs,
    queuedTotal,
    cancelledTotal,
    stuckStatuses,
    finalizeRejected,
    duplicateSends,
    maxAttemptsObserved,
  });

  const report = {
    runId: RUN_ID,
    jobCount: JOB_COUNT,
    failureRateInjected: FAILURE_RATE,
    totalElapsedSeconds: totalElapsedS,
    claimedTotal,
    deliveredTotal,
    exhaustedTotal,
    inconclusiveTotal,
    queuedTotal,
    cancelledTotal,
    stuckTotal,
    finalizeRejected,
    drainSeconds: Math.round(summary.drainElapsedMs / 1000),
    lastAttemptDrainSeconds: Math.round(summary.lastAttemptDrainElapsedMs / 1000),
    commercialAlertsOutOfScope,
    duplicateSends,
    maxAttemptsObserved,
    p50Ms,
    p95Ms,
    maxMs,
    goalViolations,
  };
  console.log(JSON.stringify(report, null, 2));

  // NOVO-PC-01 / DV-345: o nome era fixo em 20260916 e cada execucao sobrescrevia
  // o relatorio anterior. Os numeros daquele arquivo sao citados como evidencia em
  // docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260916.md:1050,1407,
  // api/notifications.ts:33 e em tres auditorias, entao sobrescreve-lo apagava a
  // prova que aqueles textos apontam. O nome passa a levar a data da execucao.
  const stamp = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  const reportPath = path.join(ROOT, 'docs', `RELATORIO_SOAK_TEST_FILA_${stamp}.md`);
  writeFileSync(
    reportPath,
    [
      '# Relatório do soak test da fila de notificações (Etapa 38)',
      '',
      `Gerado por \`npm run db:site:soak-test\` contra o banco local em ${new Date().toISOString()}.`,
      '',
      `- Jobs sintéticos enfileirados: **${JOB_COUNT}** (via \`quote_requests\` reais → trigger \`enqueue_quote_confirmations\`, canal \`email\`, audiência \`customer\`).`,
      `- Taxa de falha injetada no "provedor" simulado: **${(FAILURE_RATE * 100).toFixed(0)}%** por tentativa (latência simulada de ${MIN_LATENCY_MS}–${MAX_LATENCY_MS} ms).`,
      `- Drenado com o contrato real: \`claim_site_notification_deliveries\`/\`finalize_site_notification_delivery\`, backoff exponencial real (\`site_private.next_retry_at\`, sem aceleração).`,
      `- Duração total do drain: **${totalElapsedS}s**.`,
      '',
      '## Resultado',
      '',
      '| Métrica | Valor |',
      '|---|---|',
      `| Entregues (\`sent\`) | ${deliveredTotal} |`,
      `| Esgotados (\`failed\`, ${MAX_ATTEMPTS} tentativas) | ${exhaustedTotal} |`,
      `| Ainda na fila no teto do teste | ${queuedTotal} |`,
      `| Cancelados pela própria fila | ${cancelledTotal} |`,
      `| Sem estado final fora da fila | ${stuckTotal} |`,
      `| Finalizações recusadas | ${finalizeRejected} |`,
      `| Drenagem (concluídos em menos de ${MAX_ATTEMPTS} tentativas) | ${Math.round(summary.drainElapsedMs / 1000)}s |`,
      `| Drenagem (quem chegou à ${MAX_ATTEMPTS}ª tentativa) | ${summary.lastAttemptDrainElapsedMs > 0 ? `${Math.round(summary.lastAttemptDrainElapsedMs / 1000)}s` : '—'} |`,
      `| Tempo de fila p50 | ${p50Ms !== null ? `${(p50Ms / 1000).toFixed(1)}s` : '—'} |`,
      `| Tempo de fila p95 | ${p95Ms !== null ? `${(p95Ms / 1000).toFixed(1)}s` : '—'} |`,
      `| Tempo de fila máximo observado | ${maxMs !== null ? `${(maxMs / 1000).toFixed(1)}s` : '—'} |`,
      `| Envios duplicados | ${duplicateSends} |`,
      `| Maior número de tentativas de um job | ${maxAttemptsObserved} |`,
      '',
      '## Metas (D19, FE026)',
      '',
      `Escopo: fila de confirmação ao cliente (\`claim_site_notification_deliveries\`). Os ${commercialAlertsOutOfScope} alertas do time comercial criados pelo mesmo insert têm worker próprio (\`claim_site_commercial_team_alerts\`), ficam pendentes e não entram em nenhuma meta da D19.`,
      '',
      `Drenagem em até ${SOAK_MAX_DRAIN_MS / 1000}s para quem conclui antes da ${SOAK_MAX_ATTEMPTS}ª tentativa; quem chega à ${SOAK_MAX_ATTEMPTS}ª tem ${LAST_ATTEMPT_MAX_DRAIN_MS / 1000}s (${SOAK_MAX_DRAIN_MS / 1000}s + o backoff máximo de \`site_private.next_retry_at\`). 0 job cancelado ou parado fora da fila, 0 envio duplicado, nenhum job além de ${SOAK_MAX_ATTEMPTS} tentativas.`,
      goalViolations.length === 0 ? '**Resultado: dentro das metas.**' : `**Resultado: fora das metas.** ${goalViolations.join(' ')}`,
      '',
      '## Calibração de `QUEUE_AGE_ALERT_SECONDS` (`api/notifications.ts`)',
      '',
      'O valor de 45 min (2700s) já tinha uma justificativa (3x a cadência do cron de 15 min, tolerando duas invocações perdidas), mas nunca fora comparado ao tempo real de processamento sob carga — este teste supre esse segundo eixo, independente do primeiro.',
      p95Ms !== null
        ? `p95 medido (${(p95Ms / 1000).toFixed(1)}s) sob ${(FAILURE_RATE * 100).toFixed(0)}% de falha injetada é a base para confirmar ou ajustar o limiar — ver valor atual e justificativa no comentário ao lado da constante em \`api/notifications.ts\`.`
        : 'Nenhum job atingiu estado terminal dentro do teto de segurança do teste; limiar mantido sem alteração até uma nova rodada.',
      '',
      '## Reprodução',
      '',
      '```bash',
      'npm run db:site:reset',
      'npm run db:site:soak-test',
      '```',
      '',
      `Parâmetros ajustáveis via env: \`SOAK_JOB_COUNT\` (padrão ${DEFAULT_JOB_COUNT}), \`SOAK_FAILURE_RATE\` (padrão ${DEFAULT_FAILURE_RATE}).`,
      '',
    ].join('\n'),
  );
  console.log(`Escrito ${reportPath}`);

  if (goalViolations.length > 0) {
    for (const violation of goalViolations) console.error(`Meta de carga violada: ${violation}`);
    process.exitCode = 1;
  } else {
    console.log(`Dentro das metas de carga (D19) da fila de confirmação ao cliente: drenagem, duplicidade e tentativas. Fora do escopo: ${commercialAlertsOutOfScope} alertas do time comercial (worker próprio).`);
  }
}

function isMainModule() {
  try {
    return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMainModule()) {
  main().catch((error) => {
    console.error(`Soak test interrompido: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  });
}
