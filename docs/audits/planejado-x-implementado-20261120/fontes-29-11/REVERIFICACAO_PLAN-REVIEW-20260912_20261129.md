# Reverificação cética — plan-review-20260912 (29/11/2026)

> Papel: CÉTICO. Tenta refutar as conclusões de outro agente para os seis itens abaixo,
> lidas contra o código de hoje (`main`, HEAD local `e613fed`/`4222fc4`, equivalente a
> `origin/main` `3a436b1`, 28/11/2026, mais commits locais de reverificação). Base da
> auditoria anterior: `a9dab6d` (20/11). Fonte dos itens:
> `docs/audits/plan-review-20260912/README.md` (auditoria de 12/09/2026, código auditado
> `b789e45`). Nenhuma das seis conclusões foi refutada — todas se sustentam; o item do B07
> ganhou evidência nova (10 execuções de CI lidas, nenhuma com retry) que não estava no
> relatório original.

## doc:docs/audits/plan-review-20260912/README.md#2 — `database-readonly.json`: "ledger comparado aos 14 arquivos locais"

**Conclusão do outro agente:** DIVERGÊNCIA — número desatualizado (77 migrations hoje, não 14).

**Tentativa de refutação:** conferi se o "14" já estava errado em 12/09 (o que mudaria a
causa de "doc envelheceu" para "doc nasceu errado") e recontei os dois lados hoje.

- `ls site-supabase/supabase/migrations | wc -l` hoje = **77**.
- `git show origin/contexto:docs/contexto/supabase/migrations.md` (ledger remoto,
  regerado a cada 10 min) lista **77** linhas de versão, a primeira
  `20260908230000_create_site_lead_storage`, a última
  `20261122110000_add_pii_read_audit` — bate exatamente com o repo.
- `git ls-tree -r --name-only b789e45f3171ce56a9e5eff4f8bbb3d6acc145c7 -- site-supabase/supabase/migrations | wc -l`
  (o commit que o próprio README cita como código auditado) = **14** — confirma que o "14"
  era correto no instante da auditoria; o documento é uma fotografia de 12/09, não um erro
  de contagem.

**Veredito:** MANTIDO. Estado correto: DIVERGÊNCIA — o número do documento não foi
atualizado após 63 migrations novas (14→77) nem rotulado como fotografia; ledger remoto e
repo seguem idênticos hoje.

## doc:docs/audits/plan-review-20260912/README.md#4 — `reproduce.mjs` roda os cenários sintéticos contra o código atual

**Conclusão do outro agente:** DIVERGÊNCIA — o script quebra no HEAD de hoje por dois
motivos independentes (título antigo da tela de sucesso; import relativo que não resolve a
partir de `data:` URL).

**Tentativa de refutação:** tentei achar uma leitura em que o script ainda funcionasse —
substring parcial do título, ou um caminho em que `contracts.ts` não precisasse de
`siteOrigin.js` no momento da transpilação.

- `grep -rn "Sua solicitação chegou" src/ api/ shared/` = **0 ocorrências** em todo o código
  atual. O título real vem de `quoteConfirmationTitle()`
  (`src/lib/quoteConfirmation.ts:3-8`), usado em `src/pages/QuotePage.tsx:445`, e produz
  texto variável como "Pessoa, recebemos sua seleção com 1 produto." — sem a substring
  "Sua solicitação chegou" em nenhuma combinação de nome/contagem. `reproduce.mjs:42,58`
  espera exatamente esse heading (`getByRole('heading', { name: 'Sua solicitação chegou.' })`),
  que não casa nem por substring.
- A mudança de título é rastreável: `git log --oneline a9dab6d..HEAD` não a contém porque é
  anterior a 20/11 — `7100e1c` ("feat(ux): resumo editável e confirmação do briefing",
  27/10) introduziu `quoteConfirmationTitle`.
- `api/_lib/contracts.ts:1` importa `allowedSiteOrigins` de `'./siteOrigin.js'` — import
  relativo de módulo. `reproduce.mjs:89` transpila `contracts.ts` para uma `data:` URL e
  injeta essa URL no lugar do import `'./contracts.js'` dentro de `catalogValidation.ts`,
  mas não trata o import relativo que `contracts.ts` passou a ter: ao carregar o módulo a
  partir de uma `data:` URL, Node não tem uma base hierárquica para resolver
  `./siteOrigin.js`, então a importação do próprio `contracts.ts` falha antes de qualquer
  teste de reconciliação rodar. Esse import só existe desde `203a4a7` ("feat(site): seleções
  privadas e isolamento de Preview", 22/09) — também anterior a `a9dab6d`.
- Script não executado nesta sessão (ambiente somente leitura, sem servidor local); a
  conclusão vem de leitura de código, como a auditoria original também fez.

**Veredito:** MANTIDO. Estado correto: DIVERGÊNCIA — os dois motivos citados pelo outro
agente continuam valendo linha a linha; os cenários sintéticos já migraram para testes
permanentes (B01-B06), então o script é histórico, não um gate ativo.

## doc:docs/audits/plan-review-20260912/README.md#15 — B07: falha intermitente no desktop-webkit (quantidade 250/50)

**Conclusão do outro agente:** PARCIAL-VALIDAÇÃO — teste segue em `e2e/smoke.spec.ts`, as
10 últimas execuções de `quality.yml` em `main` terminaram em `success`, mas não foi
verificado se algum retry (CI usa `retries: 2`) escondeu uma falha.

**Tentativa de refutação:** fiz exatamente a verificação que o outro agente apontou como
faltante — ler os job logs do job `cross-browser` das mesmas 10 execuções — para ver se
alguma delas precisou de um retry para fechar verde.

- Teste confirmado em `e2e/smoke.spec.ts:616` ("mostra produto sem estoque confiável...");
  `playwright.config.ts:12` tem `retries: process.env.CI ? 2 : 0`.
- Via MCP GitHub (`GITHUB - MCP - FOREVER`, leitura), busquei `retry`/`Retrying`/`flaky` nos
  logs do job `cross-browser` (a última tentativa de cada run) das 10 execuções de
  `quality.yml` em `main` entre `c93830f` e `3a436b1` (jobs 138101424608, 138125303525,
  138378123508, 138479619447, 138486484474, 138527079906, 138594642411, 138637191291,
  138666800288, 141051558149): **0 ocorrências em todas as 10**.
- O resumo do Playwright em cada log (ex.: `145 passed (3.4m)`, `144 passed (3.5m)`,
  `143 passed (4.0m)`) não traz qualificador `flaky` — formato que o Playwright usa quando
  algum teste precisou de retry para passar. As 10 execuções fecharam limpas, sem nenhuma
  tentativa adicional.
- Uma das 10 (`run 45415097729`, job `validate` da tentativa 1) falhou e foi reexecutada
  (`run_attempt 2`), mas por `npm audit signatures`, sem relação com `cross-browser` — o
  job de navegadores nem chegou a rodar na tentativa 1 (`skipped`).

**Veredito:** CORRIGIDO. A conclusão do outro agente (PARCIAL-VALIDAÇÃO) continua correta
como rótulo — nenhuma mudança de código fecha permanentemente o risco de flakiness do
WebKit — mas a lacuna que ele apontou ("não verifiquei se houve retry") está preenchida
agora: nas 10 execuções mais recentes não há nenhum retry nem teste marcado como instável
escondido por verde. Estado correto: PARCIAL-VALIDAÇÃO, com a ressalva de que, por ora, a
intermitência não se repetiu nas últimas 10 execuções de CI (nenhum retry mascarando falha).

## doc:docs/audits/plan-review-20260912/README.md#19 — Node 24.19 local divergia do engine `>=22.13 <23` e do Node 22.13.1 do CI

**Conclusão do outro agente:** OBSOLETO — projeto migrou para Node 24.

**Tentativa de refutação:** procurei qualquer resquício do engine antigo (`<23`, `22.13`)
em configuração de CI, Dockerfile ou documentação viva, para ver se a migração foi parcial.

- `package.json:7-9`: `"engines": { "node": ">=24.15.0 <25" }`.
- `.nvmrc` = `24.15.0`.
- `AGENTS.md` (seção Stack): "Node 24.15.0 / npm 11.17.0".
- `grep -rn "22\.13\|<23" package.json .nvmrc .github/workflows/` = 0 ocorrências do engine
  antigo.

**Veredito:** MANTIDO. Estado correto: OBSOLETO — a limitação citada na revisão de 12/09
não existe mais; o projeto roda Node 24 em todo lugar hoje.

## doc:docs/audits/plan-review-20260912/README.md#20 — Status 200 público não valida operação autenticada; falta gate pós-deploy com envio real

**Conclusão do outro agente:** NÃO INICIADO — `smoke-deployment.mjs` só faz `fetch` GET;
não há ciclo sintético real pós-deploy que grave no banco isolado e confirme entrega pela
fila de notificação; mexe em dado e comunicação de produção, decisão do DONO.

**Tentativa de refutação:** conferi o diff de `scripts/` e `release.yml` desde `a9dab6d`
para ver se algum dos 46 commits recentes (muitos sobre notificação/fila) adicionou esse
gate sem o outro agente ter notado, e tentei termos adicionais de busca.

- `git diff --stat a9dab6d HEAD -- scripts/ .github/workflows/release.yml`: `smoke-deployment.mjs`
  ganhou só 28 linhas (reordenar a checagem de `/api/health`, PR #257); nenhum arquivo novo
  de canário/gate de escrita.
- `scripts/smoke-deployment.mjs:1-10` continua descrevendo só `fetch` GET contra páginas,
  sitemap, Web Analytics e crons sem credencial — nenhuma chamada a `/api/quote-requests`
  nem a `/api/contact-requests`.
- `.github/workflows/release.yml` chama `npm run smoke:deployment` três vezes (candidato,
  produção, alias) — mesmo script, mesmo escopo.
- Termos adicionais tentados sem achado em `scripts/` `.github/workflows/`: `quote-requests`,
  `quoteRequest`, `orçamento sintético`, `canary`. O único script correlato é
  `scripts/soak-test-notification-queue.mjs` (`package.json:58`, `db:site:soak-test`), carga
  manual de fila já existente, não acionado por `release.yml` nem por nenhum workflow.

**Veredito:** MANTIDO. Estado correto: NÃO INICIADO — nenhum dos 46 commits desde 20/11
adicionou um gate pós-deploy que envie orçamento sintético real e confira gravação/entrega;
decisão e esforço cabem ao DONO (dado e comunicação reais de produção).

## doc:docs/audits/plan-review-20260912/README.md#21 — Nenhuma escrita remota nem envio a clientes durante a revisão de 12/09 (declaração)

**Conclusão do outro agente:** NÃO VERIFICADO — é uma declaração sobre a execução de
12/09, não comprovável pelo repositório hoje.

**Tentativa de refutação:** reli o próprio `reproduce.mjs` em busca de alguma chamada que
escapasse da interceptação, o que provaria o contrário da declaração.

- `reproduce.mjs:18-19`: toda página criada por `makePage()` intercepta
  `**/*.supabase.co/**` (devolve `[]`) e `**/api/**` (devolve 501 `audit_unhandled_mock`)
  antes de qualquer navegação — nenhuma chamada de rede real sai das páginas do navegador.
- O bloco final (`reproduce.mjs:82+`) chama `reconcileQuoteItems` diretamente, com
  `globalThis.fetch` substituído por uma função sintética; comentário explícito "não chama
  a API pública".
- Não há como inspecionar logs remotos de 12/09 a partir deste repositório ou das
  ferramentas disponíveis nesta sessão (somente leitura, sem acesso a logs antigos da
  Vercel/Supabase).

**Veredito:** MANTIDO. Estado correto: NÃO VERIFICADO — o código do diagnóstico é
consistente com a declaração (nenhuma chamada real vista no script), mas confirmar que
nenhuma escrita ocorreu depende de logs de execução de 12/09 fora de alcance.

## Resumo

| ID | Veredito do cético | Estado correto |
|---|---|---|
| README.md#2 (ledger 14→77) | MANTIDO | DIVERGÊNCIA |
| README.md#4 (reproduce.mjs quebrado) | MANTIDO | DIVERGÊNCIA |
| README.md#15 (B07 webkit flaky) | CORRIGIDO | PARCIAL-VALIDAÇÃO |
| README.md#19 (Node 22.13 obsoleto) | MANTIDO | OBSOLETO |
| README.md#20 (gate pós-deploy ausente) | MANTIDO | NÃO INICIADO |
| README.md#21 (declaração de 12/09) | MANTIDO | NÃO VERIFICADO |

Nenhuma conclusão foi refutada no mérito. O único ajuste é no item #15: a verificação que
faltava (ler os job logs para achar retry escondido) foi feita e não achou nenhum retry nas
10 execuções mais recentes do `cross-browser` em `main` — a cautela do outro agente era
justa, e agora tem evidência de arquivo/job a favor em vez de uma lacuna aberta.
