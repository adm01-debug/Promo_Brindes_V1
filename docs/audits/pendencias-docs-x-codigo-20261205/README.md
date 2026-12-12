# Auditoria de pendências: docs × código × banco — 05/12/2026

> Retrato de 05/12/2026 contra `main` em `42aa3da`. Somente leitura: nenhum código ou banco foi alterado.
> Método: 13 catálogos de planos, decisões e auditorias de `docs/` confrontados item a item com o código, o banco do site em produção (snapshot da branch `contexto`) e as regras de negócio; cada "implementado errado" passou por verificação adversarial; depois, dedup entre catálogos.
> Lista bruta por catálogo (1.279 itens não-ok, antes da verificação e do dedup): [`itens-nao-ok-bruto.csv`](itens-nao-ok-bruto.csv).
> Este arquivo não muda estado no ledger `docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv`; números envelhecem — confira o código antes de agir.

## Fechamento parcial — 13/12/2026

Reconferência do retrato de 05/12 contra a `main` em `e3e104e8`. O CSV e o placar da seção 2 **não** foram reescritos: continuam sendo o retrato original. O que segue é o destino de cada item já atacado, com a evidência que sustenta o novo estado.

### Os 32 `implementado_errado`

| # | Id(s) | Estado em 13/12 | Evidência |
|---|---|---|---|
| 1 | UX54 | PR #549 | `QuoteDrawer` com rótulo único e largura total no celular |
| 2 | UX57 | PR #546 | link revogado oferece catálogo; "copiar" desabilitado |
| 3 | UX77, PF-25 | **corrigido no código** | `assert_site_operator()` recusa 42501; script `npm run db:site:operator` (D3) cria o operador. Falta a operação: criar a linha em produção |
| 4 | UX56 | **corrigido na `main`** | `src/pages/PrivacyPage.tsx:81` (seção 4) traz as três frases do D7-2a: seleção guardada ~30 dias, link revogado apagado ~30 dias depois da revogação e código derivado da conexão apagado ~30 dias depois do último uso |
| 5 | UX55 | PR #547 | atalhos de teclado não saem no PDF |
| 6 | D2 (+PF-18/40/115) | **corrigido na `main`** | `grep 'curadoria humana\|Em alta'` em CatalogPage/catalogFilters/HomePage = 0 |
| 7 | D6, PF-42 | **corrigido na `main`** + PR #554 | telefone exigido por canal; teste do literal na fixture |
| 8 | D8, E-187, PF-118 | **corrigido na `main`** | `PRIVACY_NOTICE_VERSION=2026-12-12`; art. 33 em `PrivacyPage.tsx:85-86` |
| 9 | D12, PF-126 | PR #550 | e-mail comercial num helper único, com `VITE_CONTACT_EMAIL` |
| 10 | D13, UX63 | PR #545 | prazo vem do produto |
| 11 | D16b, LK48, E-134 | PR #548 | sitemap sem `lastmod` inventado |
| 12 | D26, E-044 | **corrigido na `main`** | `contractVersion.ts:26` usa `Deprecation: V1_DEPRECATION` e `Sunset` fixo |
| 13 | MG9 | pendente (aprovação visual) | tela `/admin/contatos` no ar sem mockup aprovado — decisão do dono |
| 14 | R13 | PR #556 | snapshot e nome do workflow dizem a agenda real |
| 15 | PR #309 | não acionável | título de PR mergeada é imutável; o runbook já cobre o pipeline |
| 16 | E-038, E-043 | PR #558 | fixture `lead-error-fields.json` congela `fields`; mutação proposital faz o teste falhar |
| 17 | E-008 | mantido (validação manual) | `api/_lib/sharedSelections.ts` valida à mão, sem Zod — aceito como decisão |
| 18 | E-045 | PR #553 | suíte node da API no gate, com cobertura de `api/` |
| 19 | E-145, N-180 | **mergeado** (#543) | campos voltam a 16 px |
| 20-21 | E-148, E-154, PF-116 | pendente (aprovação visual) | mudanças visuais sem mockup — decisão do dono |
| 22 | N-053 | pendente (contrato do catálogo) | `shared/structuredData.ts:118-122` monta `Início › Catálogo › produto`; a view `v_products_public` só expõe `main_category_id`/`category_id` (UUID), nunca o nome, então incluir a categoria exige consulta extra no SSR ou coluna nova na view |
| 23 | N-084 | **corrigido na `main`** | `AppErrorBoundary` sem `<main>` aninhado |
| 24 | WF29 | **corrigido na `main`** | `paths-ignore` é input de `codeql-action/init`, com o porquê comentado |
| 25 | WF77, WF85 | PR #559 | docs passam a dizer `strict=false` e exigem rebase antes do merge |
| 26 | NOVO-WF-05 | PR #559 | CODEOWNERS diz que o review é pedido, não bloqueante |
| 27 | PF-114 | PR #544 | 404 de produto com mensagem própria |
| 28 | PF-09, DV-109 | PR #551 | recusa permanente da RPC não vira 5xx |
| 29 | CRIT-1-3 | pendente (credenciais) | e-mail e WhatsApp prometidos dependem de `RESEND_API_KEY` e do canal da Meta |
| 30-32 | CONTRACTS-Etapa32, CONTRACTS-contact_helpers, CONTRACTS-rate_limit_adjustment | PRs #555 e #557 | contrato documentado e mensagem própria do limite de 5 ajustes/h |

### `parcial_ou_abandonado` fechados nesta rodada

| Id | Estado | Evidência |
|---|---|---|
| N-027 | PR #552 | volta pelo histórico medida com a superfície `back` |
| N-049, N-191, N-192 | **corrigido na `main`** | `navigation_return_used` está no catálogo e é emitido (`analytics.ts:132,253,446`) |
| D18, N-200, UX92, LK49 | **corrigido na `main`** | `src/lib/analyticsConsent.ts` bloqueia pageview, funil e Speed Insights com GPC/DNT |
| D29 (+PF-101, Z-106) | **corrigido na `main`** | `src/lib/visitorErrors.ts` com `SiteRpcError`, `isUncertain` e tradução por código |
| D3 | **corrigido na `main`** | `scripts/site-operator.mjs` + `npm run db:site:operator` + `tests/site-operator.node.mjs` |
| UX77 (backend) | **corrigido na `main`** | `assert_site_operator()` em 9 RPCs iniciais + 17 posteriores |

### Continua bloqueado

- **Sem autorização ou sem credencial do dono:** `VERCEL_TOKEN`, `SUPABASE_ACCESS_TOKEN`, projeto `promo-brindes-v1` no time `tipromos-projects`, `RESEND_API_KEY`/`SITE_EMAIL_FROM`/`COMMERCIAL_TEAM_WEBHOOK_URL` em produção.
- **DDL em produção (regra 8):** PR #373 (reserva de anexo/UX65) e D11 legado (`revoke confirm_site_briefing_asset_verification`).
- **Conteúdo:** `content/produtos/` vazio e `content/curados.json = {"skus": []}` travam Z-136..Z-141 e Z-245..Z-246.
- **Aprovação visual do dono:** MG9, E-148, E-154, PF-116.
- **Contrato do catálogo:** N-053 (categoria na trilha do JSON-LD) depende de nome de categoria que a view pública não publica.

## 0. Conferências feitas agora (somente leitura)

- **As três flags do D7 estão ligadas em produção.** O JS publicado tem, sem condição, os textos "Válido por 30 dias e revogável" (index.js), "Como considerar" (QuotePage-52f88e2a.js) e `customer-adjustment` (CustomerQuotePage-a24b2922.js). Os catálogos que tomaram as flags como desligadas, pelo `.env.example`, estão errados. UX54, UX56, UX57 e UX77 entram no placar como `implementado_errado`.
- **As PRs #465 (E-011) e #466 (E-012) já foram mergeadas** (`origin/main` dcc5b70). Por isso E-011 e E-012 saíram do pendente.
- **UX63/D13 confirmado.** `src/lib/quoteBriefing.ts:76-77` fixa 10 dias úteis genéricos e `:118-130` exibe o aviso, contra a ZD-11 ("sem prazo genérico, só por produto").
- **E-145/N-180 confirmado.** `src/styles.css:1989-1991` usa `font-size: 0.625rem` (10 px) nos campos, embora o comentário logo acima fale em 16 px.
- **PF-09 confirmado.** `api/notification-events-resend.ts:150-155` (main) responde 500 a qualquer falha da RPC.
- **Doc diz `strict=true`, a API diz `strict=false`.** A doc está em `docs/agentes/github-ci.md:31`.

## 1. Regra de dedup

1. **Unidade de trabalho = um PR possível.** O mesmo defeito ou entrega citado em vários planos conta uma vez só, no id canônico.
2. **Precedência do id canônico:**
   - decisão que é "aplicar X" (D/MG/C) vence o PF, que vence a linha da matriz UX/LK/GR/AC;
   - as etapas E- e N- de 22/11 vencem os planos de 50 etapas;
   - os passos WF vencem a decisão-guarda-chuva R1–R11/D20/D24, porque são o detalhamento dela;
   - o plano Z só se funde quando repete literalmente outro item (Z-024/Z-297 → D14, Z-106 → D29, Z-222 → PF-02).
3. **`absorvido_por_outro_id` não conta.** Conta o destino. Exceção: destino que não existe como lista (ver risco abaixo).
4. **Status de uma unidade fundida:** fica o mais grave verificado, na ordem `errado` > `parcial` > `planejado` > `paralisado`. Se algum catálogo mostra que o agente pode agir, o item não conta como travado. "Só falta o merge do dono" (regra 8) não é bloqueio: conta como acionável.
5. **Linhas DONO-\*, C1/C2/C5 e D15/D19/D21/D22 como "decisão"** são insumos, não trabalho. Viraram a seção 6.
6. **DV/NV/VC (anexo 10 §G/§H e anexo 13 A, 1.037 linhas)** ficam fora do placar principal. São veredito de 29/11, agrupado e não reconferido item a item, com sobreposição desconhecida com os ids de trabalho. Aparecem à parte como teto.
7. **Conflitos resolvidos pelo código mais recente:**
   - WF01, WF15, WF82 e WF96: o catálogo 12 (29/11) dizia parcial; o catálogo 10 (05/12) diz ok. Ficaram ok.
   - GR35 e GR36: foram para fora do roadmap junto com PF-107 (D24).
   - Itens travados só pela C4 (0916-25, 0917-25): foram para fora do roadmap, porque a C4 foi recusada.

**Risco encontrado: 41 lacunas sem dono.** NOVO-CA (17), NOVO-FE (13) e E-CA/FE (11) foram "absorvidas pelo backlog consolidado (D22)". Esse backlog não existe como lista no repo, então essas lacunas não são rastreadas em lugar nenhum. O mesmo vale para 0923-50, 0924-50 e WF100.

## 2. Placar final: itens únicos pendentes

| Status | Itens únicos |
|---|---|
| implementado_errado | **32** |
| parcial_ou_abandonado | **103** |
| paralisado_bloqueado, depende do dono | **116** |
| paralisado_bloqueado, externo (Promo Gifts/canônico, tráfego de terceiros) | **13** |
| planejado_nao_iniciado | **380** (243 são do plano Z) |
| **Total pendente único** | **644** (349 sem o plano Z) |
| fora do roadmap (único, por decisão registrada) | **44**, mais 235 DV/NV/VC em doc histórico |

Camada à parte, a reconferir: DV/NV/VC soma 406 divergências doc×código não-ok e não-fora (68 DV errados, 195 NV, 80 VC, 63 outras). É teto: parte já foi corrigida depois de 29/11.

Contribuição única de cada catálogo depois do dedup:

| Catálogo | Únicos |
|---|---|
| UX/AC | 6 |
| LK/GR | 0 (tudo cai em PF, D, WF) |
| E-190 | 30 |
| N-001..100 | 70 |
| N-101..200 | 60 |
| Z A–F | 168 |
| Z G–L | 127 |
| Decisões | 27 |
| Planos de 50 etapas | 10 |
| Workflows | 49 |
| PF/backlog | 65 |
| Auditoria 20/11 (sem DV/NV/VC) | 18 |
| Banco | 14 |

## 3. Placar bruto por catálogo (antes do dedup)

| Catálogo | Total | ok | errado | parcial | paralisado | planejado | fora | absorvido |
|---|---|---|---|---|---|---|---|---|
| Ledger UX/AC | 130 | 71 | 5¹ | 4 | 50 | 0 | 0 | 0 |
| Ledger LK/GR | 100 | 47 | 1 | 19 | 24 | 0 | 9 | 0 |
| Plano 190 (E-) | 190 | 152 | 10 | 11 | 1 | 15 | 1 | 0 |
| Plano 200 N-001..100 | 100 | 24 | 2 | 14 | 16 | 43 | 0 | 1 |
| Plano 200 N-101..200 | 100 | 20 | 1 | 10 | 9 | 46 | 2 | 12 |
| Plano Z A–F | 170 | 0 | 0 | 4 | 29 | 137 | 0 | 0 |
| Plano Z G–L | 130 | 0 | 0 | 1 | 19 | 109 | 1 | 0 |
| Decisões 01/12 + DONO-\* | 97 | 13 | 6 | 7 | 48 | 18 | 4 | 0 |
| Planos de 50 etapas (×5) | 250 | 136 | 0 | 17 | 67 | 3 | 16 | 11 |
| Workflows/CI | 110 | 33 | 4 | 22 | 5 | 24 | 18 | 4 |
| PF + matriz + auditorias antigas | 297 | 95 | 2 | 43 | 56 | 4 | 16 | 81 |
| Auditoria 20/11 (anexos 01–13)² | 1.313 | 301 | 115 | 124 | 215 | 63 | 256 | 239 |
| Banco | 88 | 46 | 3 | 3 | 15 | 9 | 10 | 2 |
| **Soma bruta** | **3.075** | | | | | | | |

¹ O texto do catálogo cita 7 errados (inclui UX63 e UX65); a lista traz 5. Depois da conferência, UX63 virou errado (D13) e UX65 é a PR #373 (banco, parcial).
² Números expandidos do texto do catálogo. A linha de contagem dele soma só 453, porque agrupa DV/NV/VC.

Status bruto que a conferência mudou:
- E-011 e E-012 passaram a ok.
- UX54, UX56, UX57 e UX77 passaram de paralisado para errado (flags ligadas).
- PF-09 passou a errado.
- D13 passou a errado.

## 4a. Todos os implementado_errado (32)

| # | Id(s) | Arquivo:linha | Defeito |
|---|---|---|---|
| 1 | UX54 (D7 flag 1) | src/pages/QuotePage.tsx:724; prod QuotePage-52f88e2a.js | Grupos de decisão ligados em produção sem aprovação visual; no celular de 390 px o seletor corta "Referência princip…" |
| 2 | UX57, LK37, CRIT-3-4, PF-51 (D7 flag 2) | src/pages/SharedSelectionPage.tsx; prod index.js | Link persistente ligado sem aprovação; em link revogado, "Tentar novamente" só recarrega e "Copiar link" continua ativo |
| 3 | UX77, PF-25 (D7 flag 3) | src/pages/CustomerQuotePage.tsx:267 | Formulário de ajuste exposto ao cliente com `commercial_operators` = 0: o pedido não chega a ninguém |
| 4 | UX56 (D7-2a/L19) | src/pages/PrivacyPage.tsx (frase ausente) | Link de 30 dias no ar sem a frase obrigatória de retenção e código no aviso de privacidade (LGPD) |
| 5 | UX55 | src/styles.css:3915-3921; Layout.tsx:159 | "Pular para o conteúdo" sai impresso no PDF do orçamento |
| 6 | D2, PF-18, PF-40, PF-115, CRIT-1-2, 0923-13/15/30, 0924-27/29/40 | CatalogPage.tsx:38,52,70,72; ProductPage.tsx:203; CampaignFinder.tsx:220,269; QuotePage.tsx:711; catalogFilters.ts:9-10; HomePage.tsx:214 | Promete "curadoria humana" e "Em alta" sobre um ranking automático, sem dado de demanda |
| 7 | D6, PF-42 | api/_lib/contracts.ts:441 | Servidor aceita canal WhatsApp ou telefone sem número: lead sem como responder |
| 8 | D8, E-187, PF-118 | PrivacyPage.tsx:13, :22-23; shared/privacyNotice.ts:6 | Aviso alterado (#452) sem subir versão e data; afirma art. 33 antes do jurídico; frases (a)–(e) ausentes |
| 9 | D12, PF-126 | Layout.tsx:168, :261; contactChannels.ts:20; ContactPage.tsx:26; PrivacyPage.tsx:26 | "Briefing urgente?" mantido e reforçado contra a decisão; e-mail fixo ignora VITE_CONTACT_EMAIL |
| 10 | D13, UX63 | src/lib/quoteBriefing.ts:76-77, :118-130 | Aviso de prazo curto com 10 dias úteis genéricos, contra a ZD-11 |
| 11 | D16b, LK48, E-134 | api/sitemap.ts:41-43, :200 | Sitemap publica `created_at` como `<lastmod>` |
| 12 | D26, E-044 | api/_lib/contractVersion.ts:19-24, :32-42; leadHandler.ts:98-110 | Envia `Deprecation: true` em vez de `@1796083200`; Sunset depende de env vazia; log grava antes da checagem de origem |
| 13 | MG9 | src/App.tsx:149; src/pages/ContactBackofficePage.tsx (#376) | Tela /admin/contatos entrou sem mockup aprovado |
| 14 | R13 | scripts/supabase_snapshot/snapshot.py:1866; .github/workflows/contexto.yml:11 | Textos publicados ainda dizem "a cada 10 min" e "1x/hora" com o nome errado |
| 15 | PR #309 | título da PR; docs/RUNBOOK_RELEASE.md | Mergeada sem a citação da delegação, com "[aguarda dono]" no título e sem o procedimento no runbook |
| 16 | E-038 + E-043 | api/_lib/apiError.ts:53-58; tests/api/contracts/backward-compatibility.contract.test.ts | v1 passou a responder 422 com `fields`; o teste aceita a quebra em vez de congelar a resposta antiga |
| 17 | E-008 | api/_lib/sharedSelections.ts:50-55 | Validação manual sem Zod (defeito de forma; vira ok se o dono aceitar a validação manual) |
| 18 | E-045 | package.json:114; vite.config.ts:47-70 | Projeto Vitest node não roda em nenhum gate; 4 arquivos centrais de api/ saíram da cobertura |
| 19 | E-145, N-180 | src/styles.css:1989-1991 | Regressão do c07aabe (#443): campos de busca, ordenação e quantidade a 10 px; o iPhone dá zoom ao tocar |
| 20 | E-148 | src/styles.css:1995-2000 (#432) | Mudança visual mergeada sem mockup |
| 21 | E-154, PF-116 | c07aabe (#443) | Cerca de 55 regras mudadas sem mockup; a troca em massa causou o defeito #19 |
| 22 | N-053 | shared/structuredData.ts:97-101 vs ProductPage.tsx:154 | Trilha estruturada (Início > Catálogo > Produto) diferente da trilha visível (… > Categoria) |
| 23 | N-084 | src/components/AppErrorBoundary.tsx:46; Layout.tsx:226 | `<main>` dentro de `<main>`, altura de 100svh e nenhuma ação de voltar |
| 24 | WF29 | .github/workflows/codeql.yml:50-53 | `paths-ignore` passado como input e não em `config:`; docs/ segue analisado (alerta #1 aberto) |
| 25 | WF77, WF85 | docs/agentes/github-ci.md:31; AGENTS.md:75; RUNBOOK_RELEASE.md:10 | Docs afirmam `strict=true`; a proteção real está `false`: PR desatualizada pode ser mergeada |
| 26 | NOVO-WF-05 | .github/CODEOWNERS:1 | Comentário afirma aprovação obrigatória que não existe |
| 27 | PF-114 | src/components/CatalogFeedback.tsx:47-49; ProductPage.tsx:145 | Produto inexistente aparece como "O catálogo fez uma pausa", com role=alert |
| 28 | PF-09, DV-109 | api/notification-events-resend.ts:150-155 | Qualquer erro da RPC vira 500, inclusive entrada inválida (22023): o Svix reentrega sem fim |
| 29 | CRIT-1-3 (+ texto de LK35) | src/components/ContextualFaq.tsx:20; src/lib/quoteConfirmation.ts:24 | Promete retorno por e-mail ou WhatsApp e "time de especialistas"; e-mail e WhatsApp não têm credenciais (C2) |
| 30 | CONTRACTS-Etapa32 | docs/DATABASE_FUNCTION_CONTRACTS.md:116-131 | Diz que não há autoatendimento; delete_my_data e storage_deletion_queue já existem |
| 31 | CONTRACTS-rate_limit_adjustment | src/lib/customerAccount.ts:118-140; doc :34 | Estouro do limite de 5 ajustes/h aparece como erro genérico de carregamento |
| 32 | CONTRACTS-contact_helpers | docs/DATABASE_FUNCTION_CONTRACTS.md:105-106 | Diz "nenhuma tela chama"; ContactBackofficePage.tsx:17-26 usa os dois helpers |

## 4b. Todos os parcial_ou_abandonado (103)

- **UX/AC (1):** UX49 (relacionados ignoram o contexto da campanha; src/lib/catalogRanking.ts:116).
- **E-190 (9):** E-002, E-009, E-010, E-016, E-022, E-049, E-121, E-162, E-168.
- **N-001..100 (12):** N-001, N-006, N-011 (+N-069), N-012, N-023, N-027 (evento morto), N-033, N-049 (evento morto), N-050, N-051, N-061 (+N-022), N-073.
- **N-101..200 (8):**
  - eventos mortos: N-178, N-191, N-192;
  - demais: N-137, N-139, N-184, N-193, N-195.
- **Plano Z (4):** Z-003, Z-105, Z-107, Z-226.
- **Decisões (4):**
  - D29 (+Z-106): falta src/lib/visitorErrors.ts;
  - D14 (+PF-59, Z-024, Z-297, NOVO-DOC-05, UX97, allowedSiteOrigins): domínio, aliases e robots;
  - D18 (+N-200, UX92, LK49, 0923-34, 0924-39): guarda GPC/DNT ausente, a linha de base não começa;
  - D23 (+PF-101): workflows religados sem labels; sem e2e com flags desligadas.
- **Planos de 50 etapas (5):** 0913-36 (lucide), 0913-39 (90 catch silenciosos), 0913-40 (correlação ponta a ponta), 0916-44 (cache de borda), 0917-08 (TS 7, PR #347).
- **Workflows (20):** WF02, WF07 (drill_rollback, +D20, PF-93, LK50), WF13, WF14, WF19, WF30, WF36, WF38, WF48, WF53, WF62, WF64, WF67, WF68, WF70, WF71, WF83 (labels inexistentes), WF95, WF99, NOVO-WF-01 (+WF03, WF54, R10).
- **PF/backlog (27):**
  - produto e operação: PF-02 (+D4, Z-222), PF-12 (supressão sem consumidor), PF-15, PF-23, PF-39, PF-41, PF-50, PF-79, PF-91, PF-92 (+PF-54), PF-94, PF-100, PF-108, PF-119, PF-122, NOVO-PC-03;
  - Graphify: GR15, GR16, GR20, GR27, GR39, GR45, GR46, GR47, GR48, GR49, GR50.
- **Auditoria 20/11 (11):** NOVO-DOC-08, NOVO-DOC-09, NOVO-UX-01, NOVO-UX-06, NOVO-WF-03, GR07, GR09, GR19, GR22, GR23, GR28.
- **Banco (2):**
  - revogar confirm_site_briefing_asset_verification (D11 legado);
  - PR #373, reserva de anexo (=UX65): DDL, merge do dono; a premissa da PR NÃO foi VERIFICADA.

## 5. Top 10 por impacto no negócio

1. **O lead não chega a ninguém.** PF-01, PF-07, D3, NOVO-PC-03, AC20.
   - Sem canal de alerta e com 0 operadores; em produção, 4 pedidos têm 0 eventos.
   - Arquivos: api/_lib/commercialTeamAlerts.ts:30-32, api/notifications.ts, package.json (falta db:site:operator).
2. **Funções do D7 no ar sem aprovação nem operador.** UX77, UX57, UX54, UX56.
   - Ajuste e link com promessa LGPD descoberta.
   - Arquivos: CustomerQuotePage.tsx:267, SharedSelectionPage.tsx, QuotePage.tsx:724, PrivacyPage.tsx.
3. **Promessas falsas ao comprador.** D2, CRIT-1-3, LK35, PF-115, D12, D13.
   - "curadoria humana", "Em alta", "retorno por e-mail/WhatsApp", "Briefing urgente", 10 dias genéricos.
   - Arquivos: CatalogPage.tsx:38, ContextualFaq.tsx:20, quoteConfirmation.ts:24, Layout.tsx:168, quoteBriefing.ts:76.
4. **Aviso de privacidade não conforme (LGPD).** D8, E-187, E-186, UX56, PF-118, D18.
   - Arquivos: PrivacyPage.tsx:13, :22-23; shared/privacyNotice.ts:6; src/lib/analytics.ts (sem GPC/DNT).
5. **Zoom do iOS na busca e na quantidade (conversão no celular).** E-145, N-180.
   - Arquivo: src/styles.css:1991.
6. **Lead sem telefone com canal WhatsApp.** D6, PF-42.
   - Arquivo: api/_lib/contracts.ts:441.
7. **SEO: domínio, robots e lastmod falso.** D14, D16b, LK48, E-134, Z-024.
   - Arquivos: shared/siteOrigin.ts:13, public/robots.txt, api/sitemap.ts:200.
8. **Funil sem medição confiável.** D18, N-191, N-192, N-178, N-198.
   - Arquivos: src/lib/analytics.ts, src/context/QuoteCartContext.tsx:145, src/pages/QuotePage.tsx:548.
9. **Produto inexistente aparece como falha (soft-404 e confiança).** PF-114, N-084.
   - Arquivos: CatalogFeedback.tsx:47-49, AppErrorBoundary.tsx:46.
10. **Direitos do titular prontos no banco, sem tela.** MG6, MG7, MG8.
    - Arquivos: src/lib/customerAccount.ts, CustomerQuotePage.tsx; migrations 20261201114944 e 20261201120021.

## 6. Bloqueios do dono agrupados (itens únicos que cada um destrava)

| Bloqueio | Tipo | Destrava |
|---|---|---|
| Rodada única de mockups (ZD-12) | aprovação visual | 32 paralisados (N: 24; MG6/7/8; PF-38/45/48/60; PF-56) e regulariza mais 9 (D7×4, E-106, E-148, E-153, E-154, MG9) = **41** |
| Lista dos 40 SKUs + gravação de vídeos (ZD-11) | material | **20** (Z-066/069/085/142/144–147/150/160/162–164/166/168–170, Z-025, Z-165, UX86) |
| D15 acervo (PDFs, cases, fotos, responsável editorial) | material | **11** (PF-22/57/58/61/127, LK35, LK27, CRIT-3-7, Z-161, Z-220, LK14 em parte) |
| ZD-02 Fator X (agente, chave, teto) | credencial e custo | **10** (Z-025, 151, 152, 165, 177, 178, 267, 275, 279, 291) |
| D22 aceite editorial e prontidão assinada | pessoa | **9** (UX27, UX31, UX40, UX100, LK14, LK39, Z-086, Z-171, Z-282) |
| D21 pessoas (compradores, acessibilidade, aparelhos, 2º revisor) | pessoa | **8** (PF-104, PF-105, PF-55, UX79, UX89, WF74, Z-295, PF-91) |
| D3 e-mails dos operadores | decisão | **7** (PF-03, PF-04, PF-05, PF-12, PF-23, UX77, Z-218) |
| C1/C2 Resend e WhatsApp (chave, domínio SPF/DKIM, custo Meta) | credencial | **6** (PF-01, PF-07, PF-08, AC30, Z-221, Z-260) |
| Recrutar 5 analistas (Gate D) | pessoa | **5** (Z-031, 032, 082, 100, 132) |
| C5 leitura da Vercel e do Supabase isolado | acesso | **4** (PF-92, CRIT-3-3, Security Advisor, config de Auth); também permite conferir as flags |
| §2a OK de apagamento (D9-1/2/4, MG2, purga do MG11) | decisão | **3** (D9, MG1, MG2) e libera a purga do MG11 |
| D8-1..5 controlador, encarregado, jurídico | decisão | **2** (E-186, Z-254), mais a parte art. 33 do D8 |
| D20 executor do login real | pessoa | 1 (PF-26) |
| D18-3 julgador das 34 buscas | pessoa | 1 (PF-63) |
| D19 plano Supabase e ensaio de restore | custo | 1 (PF-86) |
| ZD-06 apps OAuth / ZD-10 RPC V4 / WF20 política de drift / risco semântico do fornecedor / D12(b) e-mail dedicado / D14 DNS | decisão ou credencial | 1 cada |
| **Externo:** Promo Gifts (D16c/d, fase B, grants, SSOT, inventário/advisor do canônico) | outro sistema | **11** (PF-46, F06, UX41, UX43, fase B, 4 do plano 0916/0917, Z-117, Z-280) |
| **Externo:** ZD-08, 30 aprovações de terceiros | tráfego | 3 (Z-216, 217, 218) |

Executável sem o dono agora: os 32 errados (menos os que só se fecham com aprovação visual), os 103 parciais e 137 dos 380 planejados que não são do plano Z.
