# Reverificação — anexo 06 (planos de correções/melhorias, 50 etapas) × código em 29/11/2026

- **Repositório:** `/home/user/Promo_Brindes_V1` · **HEAD reverificado:** `cfc59a3` (branch de trabalho `claude/chore-reverif-div-005-261129-1338`, criada a partir de `3a436b1`/origin/main de 28/11/2026; os commits intermediários nesta branch são `docs:`/`chore:` de reverificações-irmãs desta mesma sessão de auditoria e não tocam nenhum item deste documento).
- **Documento auditado:** `docs/audits/pending-features-20261011/06-planos-correcoes-50.md` (lido integralmente, 422 linhas, seções 1/1b/2/3), escrito em 11/10/2026 contra o HEAD `3f82233`.
- **Base de comparação para "o que mudou":** `a9dab6d` (20/11/2026, auditoria anterior) → `HEAD`: 58 commits.
- **Método:** cada uma das 41 pendências deduplicadas da seção 1, as 8 decisões da seção 1b e os 3 achados narrativos extras da seção 3 ("Não corrigidos" #9/#10/#11, que não têm número na tabela 1) foram reconferidos de novo no código de hoje (`grep`/`git log -S`/leitura de arquivo), sem tratar o próprio anexo 06, `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md` ou a seção "Reverificação de 28/11" como prova — só como índice para `ref_anterior` (PF-xx). A seção 2 (lista compacta por plano) é majoritariamente remissiva à seção 1 (`#n`); não foi reconferida linha a linha por ser duplicata, exceto onde um "C" (concluída) específico de P13–P24 citava evidência própria não coberta pela seção 1.
- **Rótulos:** IMPLEMENTADO · PARCIAL · PARCIAL-VALIDAÇÃO · NÃO INICIADO · BLOQUEADO (BLOQUEADA-EXTERNA no anexo original) · DIVERGÊNCIA · NÃO VERIFICADO · OBSOLETO.
- **Escopo fora de alcance:** estado remoto Vercel/Supabase management (credenciais, env vars, branch protection via API) não verificado nesta sessão — só leitura de código local e do snapshot `origin/contexto` quando citado.

---

## 0. Resumo — o que mudou de verdade desde 11/10

Dos 41 itens deduplicados da seção 1, **8 avançaram de estado** desde a auditoria original (a maior parte entre 17/11 e 22/11, antes mesmo da auditoria de 20/11, que já os registrava como IMPLEMENTADO em `AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md`):

| # | Pendência original | Estado hoje | Evidência |
|---|---|---|---|
| 1 | Matriz semântica dos 230 requisitos desatualizada | **PARCIAL — maioria resolvida** | CSV reconciliado em 22/11: LK10 `N`→`I`, UX88/UX35 em `P` com texto atual (`docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv:36,89,111`). Só falta o item do checklist no PR template (`.github/pull_request_template.md` sem "matriz") |
| 2 | Cron silencioso sem vigia independente | **IMPLEMENTADO** | `api/cron-watchdog.ts`, `api/_lib/cronHeartbeats.ts`, migration `site-supabase/supabase/migrations/20261122040000_add_cron_heartbeat_and_watchdog.sql`, cron `*/30 * * * *` em `vercel.json:10` |
| 10 | Favoritos: E2E multi-aba ausente | **PARCIAL — melhorou** | `e2e/favorites.spec.ts` cobre sem-conta/reload e sincronização entre duas abas (linhas 14,30); ainda falta o cenário A→B direto e promoção excedendo 100/falha parcial |
| 16 | LGPD: trilha/homologação do apagamento | **PARCIAL — melhorou** | Direitos do titular (exportar/apagar) entregues em `20261121110000_add_titular_lgpd_rights_rpcs.sql` e `src/pages/CustomerAccountPage.tsx` (`CustomerDataSection`); o evento `'erased'` específico em `quote_request_events` continua sem decisão |
| 19 | Higiene de branches (34 heads) | **PARCIAL — melhorou** | `git ls-remote --heads origin` hoje = 12 (era 34); `stale-branches.yml` continua só listando no log, sem rotular nem apagar |
| 27 | Encaminhamento ao comercial sem destino/adaptador | **PARCIAL — maioria resolvida** | Adaptador em `site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql` (`claim_site_commercial_team_alert`, `commercial_team_alert_payload`) e cron `/api/commercial-alerts`; falta cobrir pedido de ajuste e confirmar `COMMERCIAL_TEAM_WEBHOOK_URL` em produção |
| 30 | Rotinas operacionais nunca executadas com tráfego real | **PARCIAL — melhorou** | `docs/RUNBOOK_REVISAO_MENSAL_BANCO.md` registra a primeira execução real em 22/11 (pg_stat_statements, bloat, fila); rotação de segredos continua só lembrete (`secrets-rotation-reminder.yml` cria issue, não executa) |
| 36 | Imagem social institucional (não por coleção/data) | **PARCIAL — parte técnica resolvida** | `shared/socialImages.ts` + `api/site-page.ts:79,90` já usam `catalogSocialImage`/`occasionSocialImage` por coleção e por data; falta homologação de marca/SEO e ICS em clientes reais |
| 40 | Graphify: ensaios adversariais ausentes | **PARCIAL — melhorou** | `tests/graphify-tools.node.mjs` ganhou testes de symlink (:388), timeout de subprocesso (:574), trava de build órfã (:588) e arquivo rastreado apagado do disco (:544); não achei teste de "disco cheio" (ENOSPC) nem de HTML hostil — ver NÃO VERIFICADO |

**Nenhum item virou DIVERGÊNCIA** no sentido estrito (o documento afirmar como pronto algo que o código desmente): o anexo 06 é, por natureza, uma lista de pendências, e a maior parte das 33 pendências restantes permanece como estava, por ser bloqueada por decisão/credencial/pessoas/conteúdo — exatamente como o documento já previa. Ver seção "Divergências" ao final para as duas ressalvas factuais encontradas.

---

## 1. Reverificação item a item (seção 1 do anexo, #1–#41)

| # | Pendência (resumo) | Fonte | Estado hoje | O que falta | Evidência | ref_anterior | Quem |
|---|---|---|---|---|---|---|---|
| 1 | Reconciliação semântica da matriz/ledger dos 230 requisitos | `06-planos-correcoes-50.md:25` | PARCIAL | Citar "atualizar a matriz" no template de PR | `docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv:36,89,111` (LK10=I, UX35/UX88=P com texto atual); `.github/pull_request_template.md` sem "matriz" | PF-109 | ENG |
| 2 | Observador independente de cron silencioso | `:26` | IMPLEMENTADO | — | `api/cron-watchdog.ts`; `api/_lib/cronHeartbeats.ts`; `site-supabase/supabase/migrations/20261122040000_add_cron_heartbeat_and_watchdog.sql`; `vercel.json:10` (`*/30 * * * *`) | PF-87 | — |
| 3 | Diff integral de schema/ACL remoto (grants/default privileges) | `:27` | NÃO INICIADO | Retrato completo de grants/policies do projeto isolado via `db diff --linked` em workflow | `grep -rl "db diff" .github/workflows site-supabase` = vazio; `database.yml:48` roda só `db lint --local` | PF-78 | ENG |
| 4 | Security Advisor/lint remoto recorrente | `:28` | NÃO INICIADO | Rodar advisor/lint `--linked` periodicamente | `grep -ri advisor .github/workflows` = vazio | PF-78 | ENG |
| 5 | Adoção dos tipos gerados nos contratos da API | `:29` | PARCIAL | `api/` consumir `site-database.types.ts`; inventariar `contracts.ts` manual | só `api/_lib/siteRpcContract.ts` importa os tipos; `api/_lib/contracts.ts` continua manual (416 linhas) | — | ENG |
| 6 | Comentário de retenção/finalidade por tabela | `:30` | PARCIAL | `comment on table` nas 8 tabelas | `docs/DATABASE_DICTIONARY.md` ainda tem 8 ocorrências de "_Sem comment on table_" (linhas 62,78,145,246,263,305,321,371) — mesma contagem do anexo original | PF-32 | ENG |
| 7 | Decisão formal do alcance do ranking/paginação | `:31` | NÃO INICIADO | Documento de decisão de Produto | nenhum documento com "ranking" + "curadoria" fora de planos/revisões; `src/lib/useCatalogPageState.ts` continua aplicando o ranking só sobre a página recebida | — | DONO |
| 8 | Política de filtros (imediata × rascunho+Aplicar) | `:32` | NÃO INICIADO | Documento de decisão + homologação | nenhuma ocorrência de "aplicação imediata"/"rascunho+Aplicar" fora de planos/revisões | — | DONO |
| 9 | Avaliação de majors (ESLint/TS) e proteção do Dependabot | `:33` | NÃO INICIADO (risco já materializado) | Matriz de compatibilidade; `ignore` de majors no Dependabot | `package.json` hoje tem `eslint ^10.15.0` e `typescript ^6.0.3` (adotados por bump do Dependabot, sem matriz/decisão); `.github/dependabot.yml` ainda sem `ignore`; o `main` **quebrou de fato** por isso (`git log -S'"eslint": "^10'` mostra bump→revert→rebump: `393fee3`→`5c5083a`→`05fd969`→`e7ebf1b`/`dd910a8`), confirmando o risco que o item já apontava | PF-98 | ENG-REGRA8 |
| 10 | Favoritos: E2E multi-aba, promoção no limite de 100, troca A→B | `:34` | PARCIAL | E2E de A→B direto e de promoção excedendo 100/falha parcial | `e2e/favorites.spec.ts:14,30` cobre sem-conta e duas abas; nenhuma ocorrência de cenário A→B nem de limite 100 em `e2e/` | — | ENG |
| 11 | Decomposição de páginas >300 linhas e CSS monolítico | `:35` | PARCIAL (regrediu mais) | Dividir `QuotePage`/`HomePage`/`CommemorativeDatesPage`; modularizar `styles.css` | `wc -l`: `QuotePage.tsx` 619 (era 467), `HomePage.tsx` 379, `CommemorativeDatesPage.tsx` 352 (todas acima de 300); `CatalogPage.tsx` caiu para 87 (abaixo de 300, melhorou); `styles.css` 6.874 linhas (era 6.783) | — | ENG |
| 12 | Core Web Vitals de campo (baseline p75) | `:36` | PARCIAL | Registrar baseline p75 e comparação | `src/App.tsx:104` (`SpeedInsights`) continua instalado; nenhum documento de baseline p75 encontrado | — | ENG |
| 13 | Funil/erro/métricas operacionais: dedup e painel | `:37` | PARCIAL | Provar deduplicação e decidir métricas acionáveis | `src/lib/clientObservability.ts:12` (`track('frontend_error', ...)`) continua igual; nenhuma evidência nova de painel/dedup nesta sessão | — | DONO + ENG |
| 14 | Contrato cross-projeto: grants/permissões da origem | `:38` | PARCIAL | Certificar grants do `anon` na view legada (exige `pg_catalog` do Promo Gifts) | `scripts/check-catalog-public-contract.mjs` continua sem `grant`/`privilege`; sonda diária de colunas continua ativa (`catalog-contract.yml`) | — | ENG-REGRA8 |
| 15 | Política formal de anexos (PDF/CDR/cotas) | `:39` | PARCIAL | Aceite formal de Segurança/Produto; cotas de CPU/tempo | `api/briefing-assets.ts:78` ("PDFs ficam em quarentena até existir parser estrutural/CDR") — texto idêntico ao citado no anexo | — | DONO |
| 16 | Ciclo LGPD: evento `erased` e homologação do apagamento | `:40` | PARCIAL (melhorou) | Decidir se `erased` entra na timeline de `quote_request_events`; aceite do responsável por privacidade | Direitos do titular entregues (`20261121110000_add_titular_lgpd_rights_rpcs.sql:136,301`; `CustomerAccountPage.tsx` `CustomerDataSection`); `'erased'` aparece em `commercialBackofficeContract.ts:223` e na fila de notificação, mas não em `quote_request_events` | PF-33 (BLOQUEADO) / PF-30 (IMPLEMENTADO, direitos do titular) | DONO |
| 17 | Encerramento formal: tag de release, checklist mestre | `:41` | PARCIAL | Tag de release; fechar `[ ]` dos planos | `git ls-remote --tags origin` continua só `backup/recovered-*`; checklists dos planos não revisados nesta sessão (NÃO VERIFICADO linha a linha) | — | ENG |
| 18 | Regressão integrada e janela de observação de produção | `:42` | PARCIAL | Janela operacional/limiares documentados | release por candidato continua ativo (`release.yml`); nenhum documento de janela/limiares encontrado | — | DONO |
| 19 | Higiene de branches e disciplina de sincronização | `:43` | PARCIAL (melhorou bastante) | Automatizar rotulagem/remoção de stale branches | `git ls-remote --heads origin` = **12** heads (era 34); `.github/workflows/stale-branches.yml:30-36` continua só listando no log do job (nem rotula, nem apaga — mais fraco até do que "só rotula") | — | ENG |
| 20 | Convenção de RPC no template de PR | `:44` | PARCIAL (baixa) | Citar a convenção no checklist | `.github/pull_request_template.md` sem menção a "RPC"/convenção | — | ENG |
| 21 | Recertificação de `catch`, correlação do cron, ensaio Windows, pin do lucide | `:45` | PARCIAL (baixa) | Recertificar os `catch`; ensaio Windows do `.editorconfig`; pin exato do lucide | 83 `catch {` em `api/`+`src/` (era 73, cresceu); `lucide-react` continua com caret (`^1.76.0`) | — | ENG |
| 22 | Cache de borda para consultas client-side; TTFB antes/depois | `:46` | PARCIAL (baixa) | Cache de borda nas consultas Supabase do cliente; medir TTFB | `api/site-page.ts:129`, `api/product-page.ts:114`, `api/sitemap.ts:130,191` continuam com `s-maxage` só no HTML/sitemap; nenhuma medição de TTFB encontrada | — | ENG |
| 23 | Preview autenticado isolado (banco/credenciais/CSP por PR) | `:47` | BLOQUEADO (decisão de custo/infra) | Provisionar projeto de preview próprio | `.env.example:31` ainda traz `VITE_SITE_PREVIEW_PROJECT_REF` comentado/placeholder; guardas fail-closed continuam (não reconferidas linha a linha nesta sessão) | — | DONO |
| 24 | Backup/PITR e drill de restore com RPO/RTO | `:48` | BLOQUEADO (decisão RPO/RTO/custo) | Decidir RPO/RTO; executar "Restore to a New Project" | `docs/RUNBOOK_RESTORE_SITE.md:7` ainda diz "Não ativar PITR nem restaurar sobre produção sem decisão explícita"; nenhum registro de drill | PF-86 | DONO |
| 25 | Ativação/homologação de Resend, WhatsApp, webhooks, alertas | `:49` | BLOQUEADO (adiado por decisão) / NÃO VERIFICADO (estado remoto) | Domínio/remetente real; segredos de webhook em produção; ensaio aceito→entregue→bounce | `.env.example:62,87` continua com placeholders (`re_COLE_SOMENTE_NA_VERCEL`, `https://cole_o_endpoint...`); estado real das env vars na Vercel não verificável daqui | — | DONO |
| 26 | Cutover `site_api`/JWT e privilégio mínimo de Storage | `:50` | PARCIAL (igual) | Ativar `SITE_SUPABASE_SERVICE_JWT` com privilégio mínimo para Storage; retirar `SITE_SUPABASE_SECRET_KEY` | `api/_lib/siteDatabase.ts:59-60` ainda usa `SITE_SUPABASE_SECRET_KEY` como `storageDeleteCredential` — texto/linha praticamente idêntico ao citado no anexo | — | DONO + ENG |
| 27 | Encaminhamento ao comercial (destino/CRM, outbox idempotente) | `:51` | PARCIAL (maioria resolvida) | Estender ao pedido de ajuste; confirmar `COMMERCIAL_TEAM_WEBHOOK_URL` em produção | `site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql:572-582,983-1041` (`claim_site_commercial_team_alert`, `commercial_team_alert_payload`); `api/commercial-alerts.ts` com cron `*/5 * * * *` | PF-01, NOVO-DB-01 | DONO (URL) + ENG (ajuste) |
| 28 | Responsável, estados operacionais e SLA de atendimento | `:52` | BLOQUEADO (decisão Produto/Operação) | Atribuição; metas; fuso/feriados | `grep -ri "assigned_to\|sla\|due_at" site-supabase/supabase/migrations` = vazio | PF-02 | DONO |
| 29 | Aceite editorial da cópia de solicitação (resumo × integral; WhatsApp) | `:53` | NÃO VERIFICADO (aceite editorial) | Aprovação de conteúdo | `20260923200000_enrich_quote_confirmation_contract.sql` não reconferido linha a linha nesta sessão; não há como verificar aceite editorial por código | — | CONTEÚDO |
| 30 | Rotinas operacionais recorrentes (pg_stat_statements, rotação, soak) | `:54` | PARCIAL (melhorou) | Executar rotação de segredos de fato; repetir soak com provedor real | `docs/RUNBOOK_REVISAO_MENSAL_BANCO.md` registra execução real em 22/11 (índices, bloat, fila); `secrets-rotation-reminder.yml` continua só abrindo issue (`issues: write` + `github.rest.issues.create`), sem rotação executada | — | DONO |
| 31 | Revisão por pares e ensaio dos runbooks | `:55` | BLOQUEADO (segunda pessoa) | Revisor nominal + data; ensaio de incidente | `grep -rl "revisado por\|revisor:" docs/RUNBOOK_*.md` = vazio | — | DONO |
| 32 | Responsáveis/revisor elegível (CODEOWNERS único) | `:56` | BLOQUEADO | Segundo revisor elegível | `.github/CODEOWNERS` continua `* @adm01-debug` (revisor único) | PF-69 | DONO |
| 33 | Corpus julgado de relevância (≥30 intenções, P@5/nDCG) | `:57` | BLOQUEADO (julgamento humano) | Produto/SKU reais + métrica | `src/lib/searchRelevance.ts:16-20` continua só com `expectedConcepts` por conceito, sem SKU; nenhuma ocorrência de "ndcg" | PF-63 | DONO + ENG |
| 34 | Dados comerciais/kits e telefone E.164 | `:58` | BLOQUEADO (dados/decisão) | Fontes aprovadas; decisão E.164/país | `docs/DATABASE_FUNCTION_CONTRACTS.md:191-194` ainda registra a decisão sobre telefone como adiada | — | CONTEÚDO + DONO |
| 35 | Acervo aprovado (direitos, PDFs, cases, fotos de produção) | `:59` | BLOQUEADO (material) | Localizar/catalogar direitos e arquivos | `src/lib/catalogLibrary.ts` continua com as 10 coleções em `format: 'online'`; `find public -iname "*.pdf"` = vazio | — | CONTEÚDO |
| 36 | Homologação de home/fotos, social por coleção/data, ICS | `:60` | PARCIAL (parte técnica resolvida) | Homologação de marca/SEO; ICS em clientes reais | `shared/socialImages.ts` + `api/site-page.ts:79,90,101` já usam `catalogSocialImage`/`occasionSocialImage` por coleção/data (só cai no `heroImage()` institucional para páginas sem coleção/data específica) | — | DONO (homologação) / ENG (ICS, se pendente) |
| 37 | Acessibilidade manual (leitor de tela, zoom/reflow) | `:61` | BLOQUEADO | Roteiro humano documentado | só automação: `AxeBuilder` em `e2e/smoke.spec.ts` (10 ocorrências) e `e2e/product-detail.spec.ts` (3) — mesma natureza do anexo, contagem não é o critério | — | PESSOAS |
| 38 | Pesquisa com compradores e dispositivos físicos | `:62` | BLOQUEADO | Rodada formativa com 5–8 participantes | nenhum registro de sessões encontrado | — | PESSOAS |
| 39 | Homologação real de Auth/sessão/propostas privadas | `:63` | BLOQUEADO (ambiente/contas controladas) | Ensaio real criar→abrir→revogar | código/testes existem; nenhum documento de ensaio real encontrado | PF-26 | DONO |
| 40 | Graphify: corpus documental, ensaios adversariais, precisão semântica | `:64` | PARCIAL (melhorou) | Corpus documental com procedência; teste de disco cheio e de HTML hostil | `tests/graphify-tools.node.mjs` ganhou symlink (:388), timeout de subprocesso (:574), trava órfã (:588), arquivo apagado do disco (:544); não achei teste de ENOSPC nem de HTML hostil (ver NÃO VERIFICADO) | — | ENG |
| 41 | Itens do Promo Gifts (fora do escopo deste repositório) | `:65` | BLOQUEADO (fora de escopo; AGENTS.md proíbe) | Autorização/execução pelo dono do banco interno | `docs/sql/canonical-principal/URGENTE_revogar_mcp_kv_get.sql` e os 3 `pendente_*.sql` continuam sem recibo de aplicação | PF-76 | DONO |

---

## 1b. Decisões de alternativa/adiamento (seção 1b do anexo)

Reconferidas por amostragem (não há evidência de reversão em nenhuma):

| Etapa | Estado hoje | Evidência |
|---|---|---|
| P13:05/06 (`noUnused*`/Prettier) | OBSOLETO — mantido | `noUncheckedIndexedAccess: true` continua em `tsconfig.app.json:11` e `tsconfig.node.json:6` |
| P16:27/P17:27 (criptografia de PII em repouso) | BLOQUEADO — mantido | `docs/DATABASE_FUNCTION_CONTRACTS.md:141-154` ("Decisão registrada — PII em repouso, adiada") |
| P16:30 (rate limit de borda/Vercel Firewall) | BLOQUEADO — mantido | `docs/DATABASE_FUNCTION_CONTRACTS.md:211-213` ("Decisão registrada — rate limit de borda, adiada") |
| P16:34/P17:30 (pg_cron como retaguarda) | BLOQUEADO — mantido | Detecção de cron silencioso resolvida por outro caminho (item #2, `cron-watchdog.ts`), não por `pg_cron`; a decisão de não usar `pg_cron` em si não foi revista |
| P13:19 (idempotência WhatsApp), P16:13/P17:16 (índice de claim), P16:28/P17:28 (token compartilhado) | NÃO VERIFICADO nesta sessão | Sem evidência nova encontrada que as reverta; não reconferidas linha a linha por baixo risco de mudança |

---

## 2. Achados narrativos da seção 3 ("Não corrigidos") sem número próprio na seção 1

| Achado | Estado hoje | Evidência |
|---|---|---|
| 9. Documentação de planos contraditória (P13:100, P16 checklists `[ ]`, P17:500) | NÃO VERIFICADO | Não reconferido linha a linha nesta sessão (baixo risco/baixo impacto; exigiria reabrir os 5 documentos de plano) |
| 10. Gates contornáveis: CODEOWNERS único + CodeQL fora dos checks obrigatórios | PARCIAL — mantido | `.github/CODEOWNERS` ainda `* @adm01-debug`; `release.yml:53` continua com `required=('validate' 'cross-browser' 'Migrations and pgTAP' 'Build structural Graphify map')`, sem CodeQL — mesmo conjunto descrito em `AGENTS.md` como intencional, então não é necessariamente uma lacuna a fechar, mas o fato do anexo continua verdadeiro |
| 11. Sensibilidade adversarial dos testes de plano SQL (índices de retenção/lease/webhook) | NÃO VERIFICADO | Não reconferido nesta sessão; exigiria rodar o experimento de remoção de índice, fora do escopo de leitura |

---

## Divergências encontradas (documento × código)

1. **Item #19 (higiene de branches):** o anexo descreve `stale-branches.yml` como um workflow que "só rotula" branches velhas. Lendo o workflow hoje (`.github/workflows/stale-branches.yml:30-36`), ele **nem rotula** — apenas lista as branches no log do job (`git for-each-ref` + `awk`, sem chamada à API do GitHub para aplicar label). A descrição do anexo já estava imprecisa em 11/10 (não é uma regressão introduzida depois) — registro para quem for atualizar o anexo, não um item de correção de código.
2. **Item #11 (decomposição):** o anexo marca a tendência como "regrediu" citando `QuotePage` de 348→412→467 linhas. Hoje o arquivo está em **619 linhas**, confirmando que a regressão é real e maior do que o anexo registrava — não é uma divergência, é o mesmo problema piorando.

Fora desses dois, nenhuma afirmação de "concluído"/"corrigido" da seção 2 ou da seção 3 ("Achados corrigidos") foi desmentida pelo código de hoje nos pontos reconferidos.

---

## Não verificado (e por quê)

- Estado remoto de variáveis de ambiente na Vercel (Resend/WhatsApp/`OPERATIONS_ALERT_WEBHOOK_URL`/`COMMERCIAL_TEAM_WEBHOOK_URL`, item #25/#27) — API da Vercel não acessível nesta sessão de leitura.
- Proteção de branch e aprovações reais do GitHub (itens #10/#32) — API retorna 403 para leitura de configuração administrativa sem o MCP de escrita habilitado nesta sessão.
- Aceite editorial da cópia de solicitação (item #29) — não é verificável por código; depende de decisão humana de conteúdo.
- Checklists `[ ]` dentro dos 5 documentos de plano (achado narrativo #9) e sensibilidade adversarial dos testes de plano SQL (achado narrativo #11) — não reconferidos linha a linha nesta sessão por baixo risco de mudança desde 11/10 e para manter o escopo desta reverificação no anexo 06.
- Teste de "disco cheio" (ENOSPC) e de HTML hostil no Graphify (item #40) — procurei 3 formulações (`disco cheio`, `ENOSPC`, `hostil`) em `tests/graphify-tools.node.mjs` sem ocorrência; não é garantia de ausência total no resto do repositório, mas não achei em `scripts/graphify.mjs` nem na pasta `tests/` fora desse arquivo.
