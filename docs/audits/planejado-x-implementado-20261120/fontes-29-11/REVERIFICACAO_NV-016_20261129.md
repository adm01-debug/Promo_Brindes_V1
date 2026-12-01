# Reverificação — lote nv-016 (29/11/2026)

> Lote de itens marcados NÃO VERIFICADO em 20/11/2026 (`docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md`
> e revisões posteriores, consolidadas em `docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv`,
> `docs/MATRIZ_INDEX.md` e `docs/MATRIZ_POS_MIGRATIONS_20260912.csv`), quase todos por dependerem de
> estado remoto. Lidos contra o código e o estado remoto de hoje (`main`, HEAD `3a436b1`, origin/main
> 28/11/2026). Fontes usadas: leitura direta de `graphify-out/graph.json` já publicado (sem rebuild,
> sem IA/rede); GitHub via MCP `GITHUB - MCP - FOREVER` (somente leitura: `get_repo`,
> `list_secret_scanning_alerts`, `get_vulnerability_alerts_status`, `list_actions_secrets`,
> `list_environments`/`list_environment_secrets`/`list_environment_variables`,
> `list_runs_for_workflow`, `list_workflow_run_jobs`, `get_job_logs`); e o snapshot do banco isolado em
> `origin/contexto:docs/contexto/supabase/migrations.md`. Vercel (env vars, Analytics) e Supabase
> management continuam fora de alcance desta sessão.

## NV-181 — `MATRIZ_FECHAMENTO_PLANOS_20260912.csv` (UX03/UX10) — mapeamento um a um de B01–B07 e R01–R08 aos testes

**Estado:** PARCIAL (mapeamento agora efetivamente conferido; um furo real confirmado)

**Evidência:** fiz o mapeamento linha a linha que o item pedia.

B01–B06 (`docs/EXECUCAO_CORRECOES_20260912.md:20-26`) batem 1:1 com testes nomeados existentes:
- B01 → `e2e/smoke.spec.ts:670` "envio confirmado remove contato e consentimento do rascunho da aba"
- B02 → `tests/api/lead-requests.test.ts` (contrato de mínimo nulo/zero/inválido — linha canônica nula)
- B03 → `tests/api/lead-requests.test.ts:321` "recusa variante que não pertence ao produto publicado"
- B04 → `e2e/smoke.spec.ts:1417` "falha ao trocar de orçamento nunca mantém dados e ações da rota anterior"
- B05 → `e2e/smoke.spec.ts:999` "evento passado recebe erro no campo e não chama a API"
- B06 → `src/lib/quoteDraft.test.ts:24` "remove o rascunho vencido em vez de reapresentar dados pessoais antigos"

R01–R08 (`docs/PLANO_CORRECOES_50_ETAPAS_20260913.md`) também batem com testes nomeados, hoje mais
maduros do que a foto de 12/09 que a MATRIZ cita ("diagnósticos, ainda não correções"):
- R01 → `tests/api/notifications.test.ts:167,187` ("R01: boolean false da finalização não vira sucesso…")
- R02/R19/R21 → `tests/api/notifications.test.ts:205,418` ("R02/R21: reconcilia em vez de reenviar…")
- R03/R04 → `site-supabase/supabase/tests/database/notification_outbox.test.sql` (lease divergente, job
  exaurido→`exhausted`, job recuperável→nova tentativa) e migration `20260913…` que adiciona `lease_token`
- R05–R07 → `tests/api/webhookSignature.test.ts` (11 testes), `tests/api/notification-events-resend.test.ts`
  (10), `tests/api/notification-events-whatsapp.test.ts` (10),
  `site-supabase/supabase/tests/database/notification_provider_events.test.sql` (27 asserções pgTAP)
- R08 → `e2e/smoke.spec.ts` (3 testes de logout multi-aba citados em `PLANO_CORRECOES_50_ETAPAS:152`)

**O furo real:** B07 (`EXECUCAO_CORRECOES_20260912.md:26`, "Inicialização do produto ocorre antes da
interação, eliminando a sobrescrita tardia de quantidade no WebKit") **não tem teste nomeado dedicado** —
a própria linha cita como regressão apenas "Suíte integral Firefox/WebKit", ou seja, a suíte E2E completa
rodando nos dois engines, não uma asserção específica que reproduza o defeito original e falhe sem a
correção. Isso é exatamente o gap que o NV-191 (abaixo) também encontra pelo lado da mitigação de CI
(`retries=2` genérico, não específico de WebKit). A afirmação da MATRIZ_FECHAMENTO ("Regressões B01–B07
incorporadas aos testes pertinentes") é precisa para B01–B06 e passa a régua para B07 só por inclusão na
suíte ampla, não por um teste dedicado.

**O que falta:** nomear/criar um teste de regressão específico para B07 (reproduz a sobrescrita tardia de
quantidade e falha sem a correção), em vez de depender da suíte inteira + `retries=2` como mitigação.

**Quem:** ENG.

---

## NV-182 — `MATRIZ_FECHAMENTO_PLANOS_20260912.csv` (GR16) — cada relação do grafo carrega fonte/linha

**Estado:** PARCIAL (confirmado sem precisar rodar o CLI — grafo já publicado em `graphify-out/graph.json`)

**Evidência:** li `graphify-out/graph.json` diretamente (2.483 nós, 7.324 relações, campo real é
`links`/`source_file`/`source_location`, não "nodes"/"relations" genéricos). Contagem exata:
- 7.324 relações no total.
- 735 relações `type_reference` têm `source_file` mas **não** têm `source_location` (sem número de linha).
- 35 relações `dynamic_import` têm `source_file` mas também **não** têm `source_location`.
- As 770 relações acima (10,5% do total) não têm `confidence: INFERRED` como desculpa — são `EXTRACTED`,
  ou seja, o extrator sabe o arquivo mas não registra a linha para esses dois tipos de relação.
- As 99 relações `INFERRED` (classificação por heurística, não AST) legitimamente não citam linha.

Isso confirma, com números, a ressalva que a própria célula da MATRIZ já registrava ("Nó mostra
fonte/linha; auditabilidade e classificação por relação não integralmente validadas"): a maioria das
relações tem fonte+linha, mas não é "cada relação" como a entrega GR16 enuncia no título.

**O que falta:** decidir se `type_reference`/`dynamic_import` devem passar a registrar `source_location`
no extrator (`scripts/graphify-local.mjs`) ou se o critério de aceite de GR16 deve ser reescrito para
excluir esses dois tipos explicitamente.

**Quem:** ENG.

---

## NV-183 — `MATRIZ_FECHAMENTO_PLANOS_20260912.csv` (AC02/UX57/UX59/AC12) — dependência de flags/config remota

**Estado:** PARCIAL (dois dos quatro itens não dependem de estado remoto; corrigido o agrupamento)

**Evidência:** o lote tratava os quatro como igualmente bloqueados por configuração remota. Não são:

- **AC02** (entrada "Meus orçamentos" na navegação) é só UI/rota — `src/components/Layout.tsx`,
  `src/App.tsx` — sem nenhuma dependência de flag ou de Vercel/Supabase. Já estava corretamente fechado
  como `I` na MATRIZ; não há nada remoto a verificar aqui.
- **AC12** (Auth aponta para o projeto isolado) também não depende do estado real da Vercel: li
  `src/lib/siteSupabaseConfig.ts` — em produção (`deploymentEnv !== 'preview'`), `resolveSiteSupabaseUrl`
  usa `expectedRef = SITE_PROJECT_ID` (`'xlzmclcjdncjfdrjxclt'`, hardcoded) e, se nenhum candidato for
  passado, devolve diretamente `SITE_SUPABASE_URL` apontando para esse projeto; qualquer candidato que não
  bata esse `expectedRef` é rejeitado (retorna `''`, nunca aponta para o projeto interno
  `doufsxqlfjyuvxuezpln`). Ou seja, mesmo que uma variável de ambiente errada fosse configurada na Vercel,
  o código não conseguiria apontar silenciosamente para o banco errado — falharia fechado. Arquivo
  inalterado desde 20/11 (`git log a9dab6d..HEAD -- src/lib/siteSupabaseConfig.ts` vazio).

Os outros dois são, de fato, remotos/operacionais e permanecem assim, confirmados sem mudança de código
desde 20/11 (`git log a9dab6d..HEAD` vazio para os arquivos citados):
- **UX57** (link de leitura compartilhado) — falta "novo ciclo real criar-abrir-revogar no deployment"
  (natureza `validacao_operacao` na própria MATRIZ).
- **UX59** (sincronização após login) — falta "homologação de retomada autenticada em dispositivos
  físicos" (mesma natureza).

**O que falta:** nada para AC02/AC12 (já resolvidos por código). Para UX57/UX59: ciclo real em produção e
homologação em dispositivo físico — trabalho operacional, não código.

**Quem:** — (AC02/AC12) · DONO (ciclo real UX57) · PESSOAS (homologação UX59).

---

## NV-184 — `MATRIZ_INDEX.md` (UX68/UX69/LK45) — presença de RESEND_*/WHATSAPP_* em produção

**Estado:** NÃO VERIFICADO (confirmado sem mudança)

**Evidência:** `github_list_actions_secrets` hoje devolve os mesmos 6 secrets já confirmados em sessão
anterior (`E2E_PADRAO_EMAIL`, `E2E_PADRAO_PASSWORD`, `RESEND_API_KEY`, `SITE_SUPABASE_DB_URL`,
`SUPABASE_ACCESS_TOKEN`, `VERCEL_TOKEN`) — nenhuma variável de produção do lado do provedor
(`SITE_EMAIL_FROM`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` etc.). `github_list_environment_secrets`
e `github_list_environment_variables` para o environment "Production" devolvem listas vazias. Por desenho
(`.env.example:62-82`, "cole somente na Vercel"), essas chaves só existem na Vercel — painel fora de
alcance desta sessão.

**O que falta:** ler `vercel env ls` (ou painel) para confirmar os valores reais de produção.

**Quem:** DONO.

---

## NV-185 — `MATRIZ_FECHAMENTO_PLANOS_20260912.csv` (GR42) — visibilidade de artefatos e scanner de segredos no GitHub

**Estado:** PARCIAL (saiu de "fora de alcance" para verificado via GitHub MCP)

**Evidência:** `github_get_repo` confirma `security_and_analysis`: `secret_scanning: enabled`,
`secret_scanning_push_protection: enabled`, `dependabot_security_updates: enabled`,
**`secret_scanning_non_provider_patterns: disabled`**, `secret_scanning_validity_checks: disabled`.
`github_list_secret_scanning_alerts` (state=open) devolve `[]` — zero alertas abertos hoje.
`github_get_vulnerability_alerts_status` devolve `204` (Dependabot vulnerability alerts ligado). Retenção
de artefato é declarada explicitamente por workflow (`retention-days`): 1 dia (`contexto.yml`), 14 dias
(`graphify.yml`, `inventario-estado-semanal.yml`), 30 dias (`database.yml`, `quality.yml`), 90 dias
(`release.yml`) — sem retenção indefinida.

O que confirma a ressalva que a célula já registrava ("revisão de visibilidade e escopo completo de
segredos pendente"): o repositório é **público** (`"private": false`, `"visibility": "public"`
em `github_get_repo`), então os artefatos de CI (relatórios Playwright, cobertura, SBOM etc.) ficam
baixáveis por qualquer usuário autenticado do GitHub durante o período de retenção — não é um vazamento
de segredo, mas é uma superfície de visibilidade mais ampla do que um repositório privado teria.
`secret_scanning_non_provider_patterns: disabled` confirma, com evidência remota direta, a lacuna já
descrita em `docs/AUDITORIA_FUNCIONALIDADES_PENDENTES_20261011.md:251` (PF-108): o scanner nativo do
GitHub cobre só os padrões de parceiros, não padrões customizados como `sb_secret_`/`whsec_`/JWT.

**O que falta:** decisão consciente do dono sobre (a) manter o repositório público com essa exposição de
artefato, e (b) habilitar `secret_scanning_non_provider_patterns` (cobre padrões genéricos, não só de
parceiros) se quiser reduzir a lacuna do PF-108 sem depender só do scanner complementar do Graphify.

**Quem:** DONO (visibilidade do repositório) · ENG-REGRA8 (ligar `secret_scanning_non_provider_patterns`,
é uma configuração de segurança do GitHub).

---

## NV-186 — `MATRIZ_INDEX.md` — recebimento real dos eventos no painel do Vercel Analytics (etapa 067)

**Estado:** NÃO VERIFICADO (confirmado — mesma conclusão do NV-177 do lote nv-015, nesta mesma sessão)

**Evidência:** código pronto e já confirmado (`@vercel/analytics/react` montado em `src/App.tsx`), mas o
painel de Custom Events da Vercel — onde se vê se os eventos definidos em `src/lib/analytics.ts` chegam
de fato — não é legível por nenhum MCP desta sessão.

**O que falta:** abrir o painel de Vercel Analytics e confirmar os eventos customizados.

**Quem:** DONO.

---

## NV-187 — `MATRIZ_INDEX.md` — presença em produção de RESEND_API_KEY, SITE_EMAIL_FROM, WHATSAPP_*, OPERATIONS_ALERT_WEBHOOK_URL, COMMERCIAL_TEAM_WEBHOOK_URL e SITE_SUPABASE_SERVICE_JWT

**Estado:** NÃO VERIFICADO (confirmado sem mudança — mesma varredura do NV-184, mais ampla)

**Evidência:** igual ao NV-184: os 6 secrets do GitHub Actions não incluem nenhuma dessas variáveis; os
três environments do GitHub (`copilot`, `Preview`, `Production`) não têm secrets nem variáveis cadastrados
(`total_count: 0` nos quatro `list_environment_*`/`list_actions_secrets` consultados). Todas essas
variáveis são, por desenho, só da Vercel.

**O que falta:** ler o painel/`vercel env ls` de produção para os seis nomes.

**Quem:** DONO.

---

## NV-188 — `MATRIZ_INDEX.md` — cache/renderização das prévias sociais nos canais e indexação em buscadores

**Estado:** NÃO VERIFICADO

**Evidência:** depende de validação externa (abrir o link em cada rede social para ver a prévia renderizada
a partir do cache do próprio canal; console de busca para indexação) — nenhum MCP desta sessão acessa
Google Search Console, Facebook Sharing Debugger, WhatsApp/X/LinkedIn preview cache ou similar. Código do
lado da aplicação (meta tags OG, `api/sitemap.ts`) já é tratado em outras linhas da matriz, não é o que
este item pede.

**O que falta:** usar os depuradores de prévia de cada canal e o console de busca já indexado.

**Quem:** DONO / PESSOAS (marketing/comercial, acesso às contas dos canais e ao Search Console).

---

## NV-189 — `MATRIZ_INDEX.md` — `PrivacyPage.tsx:16-17` e `QuotePage.tsx:492`, citados da auditoria consolidada, não reabertos

**Estado:** IMPLEMENTADO (mudou desde 20/11 — reabri e os dois gaps citados já foram corrigidos)

**Evidência:** a citação vem de `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:381` (PF-15/17/30):
"`PrivacyPage.tsx:16-17` — Confirmação transacional; direitos de acesso/correção/eliminação; 'cópia pelo
WhatsApp' | Sem provedor; sem RPC self-service; template não é cópia". Reabri e confrontei com o código de
hoje:

- **PF-17** ("cópia pelo WhatsApp" prometendo entrega sem provedor): `src/pages/PrivacyPage.tsx` hoje (seção
  8, linha 20) não promete mais entrega — descreve os três estados reais: "'Enviada' confirma a saída,
  'Registrado para envio' indica que a mensagem está na fila... e 'Indisponível no momento' significa que
  aquele canal não tem provedor ativo". Corrigido pelo commit `18eebb5` ("fix: politica de privacidade
  declara os estados reais de entrega (F-17)", PR #243), depois de `a9dab6d`.
- **PF-30** (sem RPC self-service de acesso/exportação/correção/autoexclusão, antes NÃO INICIADO): hoje
  `src/pages/PrivacyPage.tsx` seção 9 (linha 21) descreve exatamente esse self-service ("consultar o
  resumo...; baixar seus dados em formato aberto (JSON); corrigir nome e empresa...; encerrar a conta").
  Código real por trás: `src/lib/customerAccount.ts:175,205` chama `export_my_data` e `correct_my_data`
  via RPC; migration `site-supabase/supabase/migrations/20261121110000_add_titular_lgpd_rights_rpcs.sql`
  (34 asserções) e o reparo `20261122080000_include_message_text_in_export.sql` (2 asserções), do commit
  `66ed450` ("feat(lgpd): direitos do titular…, F-30", PR #220), também depois de `a9dab6d`. As duas
  migrations aparecem aplicadas no ledger remoto: `origin/contexto:docs/contexto/supabase/migrations.md:76,82`.
- **PF-15** (checkbox de WhatsApp em `QuotePage.tsx:492` aparecendo sempre, sem sinal de canal ligado) —
  esse ponto específico **não** foi alterado: a linha correspondente hoje (`QuotePage.tsx:492`, botão "Não
  ficou claro") é outra (o arquivo cresceu e a numeração mudou de contexto — a citação original de PF-15 em
  `AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:115` já é sobre outra linha literal). O checkbox de
  WhatsApp continua sem um `VITE_*` que sinalize canal ligado (mesma conclusão do NV-184/NV-187: a
  informação de canal ativo depende da Vercel). Esse sub-ponto permanece como estava.

**O que falta:** nada para PF-17/PF-30 (resolvidos). PF-15 (checkbox de WhatsApp sempre visível) continua
sem correção de código — ver PR aberta/áreas relacionadas a notificação; fora do escopo deste item, que
era especificamente sobre o texto de `PrivacyPage.tsx:16-17`.

**Quem:** — (PF-17/PF-30, já entregues).

---

## NV-190 — `MATRIZ_INDEX.md` — `catalog.ts:76,81,226`, citado da auditoria PF-46, não reaberto

**Estado:** PARCIAL (confirmado, sem mudança desde 20/11)

**Evidência:** reabri e confrontei com o código de hoje. `src/lib/catalog.ts:76` (`min_quantity` no select),
`:81` (`allows_personalization` no select) e `:226` (`minQuantity: Math.max(1, safeNumber(row.min_quantity, 1))`
no mapeamento) seguem exatamente como a auditoria de 20/11 descreveu: o contrato só expõe
`allows_personalization` (booleano) e `min_quantity` (número único) — nenhum campo de personalização por
família/área nem de múltiplo de compra (`grep -n "multiplo\|purchase_multiple\|personalization_areas\|personalization_fields\|family_personalization" src/lib/catalog.ts src/types/*.ts` = 0 ocorrências).
`git log a9dab6d..HEAD -- src/lib/catalog.ts` mostra só o commit `a3e9e21` (#221, fallback de SKU exato na
busca), sem relação com personalização ou múltiplo. PF-46 continua `BLOQUEADO` por `CONTEÚDO` na matriz
(dados de personalização por família e de múltiplo comercial que o catálogo do Promo Gifts não fornece
hoje), e isso não é algo que este site resolva sozinho em código.

**O que falta:** nada de código a reabrir aqui; depende do catálogo (projeto Promo Gifts) passar a fornecer
dados de personalização por família e de múltiplo de compra.

**Quem:** CONTEÚDO.

---

## NV-191 — `MATRIZ_POS_MIGRATIONS_20260912.csv` — correção do B07 (instabilidade WebKit): só `retries=2` no CI, estabilidade não medida

**Estado:** PARCIAL-VALIDAÇÃO (confirmado com evidência fresca da CI; não refuta nem prova de forma sistemática)

**Evidência:** `playwright.config.ts:12` — `retries: process.env.CI ? 2 : 0` — é uma configuração **global**
de toda a suíte E2E na CI, não uma mitigação específica de WebKit/quantidade; `:11` explica o motivo
(dois workers), não B07. Isso confirma a parte da citação sobre o retry ser genérico.

Olhei a execução mais recente do job `cross-browser` no próprio HEAD desta reverificação (run
`46167981500`, job `141051558149`, HEAD `3a436b1`, a mesma revisão que esta sessão está auditando): "3
flaky, 14 skipped, 143 passed" — e os 3 testes que precisaram de retry foram todos em
**`desktop-firefox`** (erro `Page crashed` do `@axe-core/playwright` em three testes de acessibilidade),
não em `desktop-webkit`; nenhuma falha de WebKit apareceu nessa execução. Olhei também as execuções de
`45455467350` e `45297830991` (24/11): ambas com o job `cross-browser` concluído `success`, sem
inspecionar o log linha a linha dessas duas (a amostra de uma execução detalhada já demonstra o ponto:
quando há flakiness, ela está documentada e nomeada, mas é de outro defeito, não de B07).

Isso não prova que B07 está estável (uma única amostra de execução não é medição de taxa de flakiness),
mas também não encontra nenhuma recorrência do defeito original de quantidade em WebKit nas execuções
inspecionadas — e mostra que a flakiness real observada hoje na suíte cross-browser é de outro problema
(crash do Firefox no `axe-core`), que também não tem teste dedicado e também se esconde atrás do mesmo
`retries=2` genérico.

**O que falta:** uma medição real de taxa de flakiness por teste (não existe hoje: não há relatório
agregado de quantas vezes cada teste precisou de retry ao longo do tempo) para afirmar B07 estável; ou um
teste de regressão nomeado e dedicado (ver NV-181).

**Quem:** ENG.

---

## NV-192 — `MATRIZ_POS_MIGRATIONS_20260912.csv` — AC12 e flags VITE_* em produção (UX54/57, LK37, UX77)

**Estado:** PARCIAL (AC12 resolvido por código — ver NV-183; os demais não são, de fato, sobre uma flag)

**Evidência:** AC12 — mesma conclusão do NV-183: `src/lib/siteSupabaseConfig.ts` garante por código, com
fallback hardcoded e validação que rejeita qualquer candidato fora do projeto isolado, que a Auth do site
nunca aponta para o projeto interno em produção — não depende do valor real de nenhuma variável na Vercel.

UX54 ("Alternativas de decisão") e UX77 ("Pedidos de ajuste") e LK37 ("Compartilhar seleção inteira") —
reli as três linhas na MATRIZ_FECHAMENTO/MATRIZ_POS_MIGRATIONS: a natureza da pendência de cada uma é
`pesquisa_compradores` (UX54 — falta teste de compreensão com compradores), `operacao_validacao` (UX77 —
falta comprovar que o pedido de ajuste chega ao responsável e percorre a operação) e `validacao_operacao`
(LK37 — falta "novo ciclo real no deployment e contrato de composição", mesmo ponto do UX57 no NV-183).
Nenhuma das três é, no texto de origem, sobre o valor de uma flag `VITE_*` em produção — são pendências de
pesquisa com usuários e de validação operacional, não de configuração remota lida de uma variável de
ambiente. A única flag `VITE_*` de fato relevante perto desses itens (`VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED`,
que afeta o link persistente usado por LK37/UX57) já foi reverificada no lote nv-015 desta mesma sessão
(`docs/REVERIFICACAO_NV-015_20261129.md`, NV-175) e segue NÃO VERIFICADO por depender do painel da Vercel.

**O que falta:** nada de código para AC12. Para UX54: sessões de pesquisa com compradores. Para UX77/LK37:
ciclo real e aceite operacional em produção (mesmo trabalho do UX57 no NV-183).

**Quem:** — (AC12) · PESSOAS (UX54) · DONO (UX77/LK37, ciclo real) · ver também NV-175 (flag, DONO).

---

## Resumo

| ID | Estado hoje | Mudou desde 20/11 | Quem |
|---|---|---|---|
| NV-181 | PARCIAL | sim (mapeamento conferido agora; furo do B07 confirmado) | ENG |
| NV-182 | PARCIAL | sim (confirmado com números exatos, sem rodar o CLI) | ENG |
| NV-183 | PARCIAL | sim (AC02/AC12 saem do agrupamento remoto; resolvidos por código) | — · DONO · PESSOAS |
| NV-184 | NÃO VERIFICADO | não (reconfirmado hoje via GitHub MCP) | DONO |
| NV-185 | PARCIAL | sim (saiu de "fora de alcance" para verificado via GitHub MCP) | DONO · ENG-REGRA8 |
| NV-186 | NÃO VERIFICADO | não | DONO |
| NV-187 | NÃO VERIFICADO | não (reconfirmado hoje via GitHub MCP) | DONO |
| NV-188 | NÃO VERIFICADO | não | DONO / PESSOAS |
| NV-189 | IMPLEMENTADO | sim (PRs #243 e #220, ambos após 20/11) | — |
| NV-190 | PARCIAL | não (reaberto e confirmado sem mudança) | CONTEÚDO |
| NV-191 | PARCIAL-VALIDAÇÃO | não (reconfirmado hoje via log de CI do próprio HEAD) | ENG |
| NV-192 | PARCIAL | sim (AC12 resolvido por código; os demais reclassificados) | — · PESSOAS · DONO |

2 de 12 itens saem de NÃO VERIFICADO para um estado fechado nesta sessão: NV-189 (IMPLEMENTADO, dois gaps
reais corrigidos pelas PRs #243 e #220) e, em parte, NV-182/NV-185 (de "precisa rodar CLI"/"fora de
alcance" para PARCIAL confirmado com números e configuração remota reais, sem rodar nada pesado — só
leitura do grafo já publicado e chamadas de leitura ao GitHub MCP). NV-183 e NV-192 ganham uma correção de
escopo: AC02 e AC12, que o lote tratava como dependentes de configuração remota, são na verdade garantidos
por código (fallback hardcoded + validação que falha fechado em `siteSupabaseConfig.ts`), e não precisam
de nenhuma leitura de painel da Vercel. NV-184/NV-186/NV-187/NV-188 continuam NÃO VERIFICADO, reconfirmados
sem mudança: quatro dependem de painéis fora de alcance desta sessão (Vercel env vars, Analytics,
depuradores de prévia social, Search Console) ou de provedores externos (Resend/WhatsApp). NV-190 segue
PARCIAL, bloqueado por conteúdo do catálogo (sem mudança de código). NV-191 segue PARCIAL-VALIDAÇÃO: o
`retries=2` é genérico e a amostra de execuções de CI inspecionada não reproduz o defeito original de
WebKit, mas também não constitui uma medição real de estabilidade.

---
Gerado por agente de IA em sessão de reverificação read-only sobre o código e o estado remoto lido via
MCP; nenhum arquivo de código-fonte, migration, secret, variável ou configuração remota foi alterado por
esta auditoria.
