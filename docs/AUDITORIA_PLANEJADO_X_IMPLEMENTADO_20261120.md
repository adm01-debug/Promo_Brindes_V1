# Auditoria planejado × implementado — 20/11/2026

Levantamento exaustivo de tudo o que foi **planejado** para o site Promo Brindes (planos de 50 e 100 etapas, matriz de 230 requisitos, benchmarks, runbooks, contratos de banco, textos da interface, auditorias anteriores) confrontado com o **código de hoje**. Lista o que **não foi implementado** ou foi implementado **parcialmente**, item a item, com evidência.

| Campo | Valor |
| --- | --- |
| Base auditada | `main` = `40f6420` (19/11/2026, "infra(ci): verify-db tolera espera dos gates…" #210) |
| PRs abertas consideradas | #211 (caminho "ainda não sei o que escolher" — PF-38), #212 (limpar contexto da campanha — PF-39), #213 (contexto editável no orçamento — PF-41). Nenhuma conta como implementada. **Correção de 01/12/2026 (CRIT-4-1):** as três foram mergeadas no mesmo dia 20/11 (#211 às 11:21Z, #212 às 13:55Z, #213 às 16:34Z); o estado atual de PF-38/39/41 está no placar do §1. |
| Ponto de partida | `docs/AUDITORIA_FUNCIONALIDADES_PENDENTES_20261011.md` (128 itens PF, base `3f82233`) e `docs/AUDITORIA_PENDENCIAS_ENG_VERIFICACAO_20261117.md` (58 itens ENG). Entre 11/10 e 19/11 entraram 111 commits (PRs #88–#210); cada item foi **reverificado no código de hoje**, não assumido. |
| Escopo lido | `docs/` (planos, revisões, execuções, runbooks, contratos, matrizes), `AUDITORIA.md`, `PLANO_100.md`, `UX_AUDIT_REPORT.md`, `PENDENCIAS.md`, `analise-prs/`; `src/`, `api/`, `shared/`, `site-supabase/` (69 migrations, 29 pgTAP), `scripts/`, `tests/`, `e2e/`, `.github/` (15 workflows), `vercel.json`, `.env.example`, `package.json` |
| Método | 8 lotes de verificação em paralelo (um por bloco de itens), cada afirmação com `arquivo:linha` no HEAD ou busca negativa reproduzível (`grep … = 0`). Estado remoto lido pela API do GitHub e pelo snapshot do banco publicado na branch `contexto` (19/11 15:08). A Vercel recusou o token disponível: variáveis de produção **não verificadas**. |
| Anexos | [`docs/audits/planejado-x-implementado-20261120/`](audits/planejado-x-implementado-20261120/) — 9 relatórios com a tabela completa de cada lote (inclui as 100 etapas do plano de fechamento, as 100 do Carnegie, as 100 de workflows, as 41 pendências dos planos de correções, as 50 do Graphify e o estado remoto) |

## Limites desta auditoria

- **Testes não executados**: Vitest, Playwright e pgTAP não rodaram; afirmações sobre teste vêm da leitura dos arquivos e dos runs do CI.
- **Vercel**: a API devolveu `Not authorized` ao token do proxy. Presença de `RESEND_API_KEY`, `WHATSAPP_*`, `COMMERCIAL_TEAM_WEBHOOK_URL`, `OPERATIONS_ALERT_WEBHOOK_URL`, `SITE_EMAIL_FROM` e das flags `VITE_*_ENABLED` em produção é **inferida**, não lida.
- **Banco isolado** (`xlzmclcjdncjfdrjxclt`): sem MCP nesta sessão; estado vem do snapshot automático em `origin/contexto:docs/contexto/supabase/` (69 migrations aplicadas e iguais ao repositório; `quote_requests`, `contact_requests`, `proposal_documents` e `quote_adjustment_requests` com 0 linhas; 1 usuário Auth).
- **Varredura documento a documento** (130 agentes adicionais) foi interrompida por limite de uso do modelo: 4 de 130 concluíram. A cobertura exaustiva aqui vem dos 8 lotes por ID (que releram os planos e anexos) e não de uma segunda leitura independente de cada arquivo de `docs/`. Verificação adversarial dos vereditos: pendente (ver "Próximos passos").
- **Promo Gifts** (banco canônico e sistema interno) fora do escopo; aparece só como dependência.

## Legenda

| Estado | Significado |
| --- | --- |
| **IMPLEMENTADO** | Entregável completo no código de hoje. |
| **PARCIAL** | Existe parte; a coluna "o que falta" diz exatamente o quê. |
| **PARCIAL-VALIDAÇÃO** | Código existe; falta homologação real, ensaio, configuração em produção ou aceite humano. |
| **NÃO INICIADO** | Nenhum entregável no código. |
| **BLOQUEADO** | Depende de decisão do dono, credencial, conteúdo, pessoas ou custo. |
| **DIVERGÊNCIA** | Documento, contrato ou texto da interface afirma algo que o código não faz. |

Quem destrava: **ENG** = engenharia pode fazer agora · **DONO** = decisão/credencial do dono · **CONTEÚDO** = marketing/comercial fornece material · **PESSOAS** = pesquisa, revisor, homologação física.

---

## 1. Resumo para o dono

**O site vende a vitrine e coleta o briefing; o ciclo comercial depois do envio continua manual.** Desde 11/10 a engenharia fechou 16 dos 128 itens e avançou outros 30, mas as três coisas que mais custam continuam iguais: (1) nenhuma proposta jamais foi publicada no portal porque não existe ferramenta para publicar, mudar status ou responder ajuste (PF-03/04/05/23); (2) e-mail e WhatsApp de confirmação dependem de credenciais na Vercel que esta auditoria **não conseguiu ler** (PF-07/08/09 — estado inferido da decisão registrada em `EXECUCAO_PLANO_FECHAMENTO_20261001.md:65-66` e de `notification_deliveries` com 4 linhas no snapshot de 19/11; NÃO VERIFICADO em produção), e a tela ainda diz ao cliente que o e-mail foi "registrado para envio" mesmo quando não há provedor (PF-14); (3) o aviso ao time comercial agora existe no código para orçamento e contato (#116, #158), mas só funciona se `COMMERCIAL_TEAM_WEBHOOK_URL` estiver configurada na Vercel, o que não pôde ser confirmado, e o pedido de ajuste não gera aviso nenhum (PF-01).

### Placar dos 128 itens da auditoria de 11/10 — atualizado em 29/11/2026 contra o HEAD `3a436b1`

**Esta tabela substitui a de 20/11 e a nota avulsa de 28/11** (ambas defasadas): os 112 itens então pendentes foram relidos de novo no código, cada um com uma segunda passada cética tentando refutar a conclusão — os últimos 22, represados numa rodada anterior por falha pontual de agente, fecharam na fatia 14 (29/11), que também corrigiu 5 vereditos que a nota de 28/11 e a consolidação inicial de 29/11 tinham herdado errados: **PF-03 e PF-05 não estão IMPLEMENTADO** (as RPCs existem e já estão aplicadas no banco isolado, mas `site_private.commercial_operators` está vazia em produção, então nenhuma delas executa de fato — correto é PARCIAL-VALIDAÇÃO); **PF-04 piorou para BLOQUEADO** (não é "falta homologar", é "não existe operador comercial cadastrado" — decisão de pessoas do dono); **PF-02 e PF-109 estavam rotulados errado desde a origem**, sem relação com mudança de código (corrigidos para PARCIAL); **PF-125 não está IMPLEMENTADO** (falta "preferências" de contato — correto é PARCIAL); e **PF-19 fecha como IMPLEMENTADO** (fix já existia desde antes de 20/11, nunca tinha sido reverificado). Zero itens dos 112 seguem sem reverificação. Detalhe item a item de toda mudança, incluindo a dupla verificação independente de cada correção, no anexo 10, seções A e C (seção C agora vazia).

| Estado hoje | Itens | IDs |
| --- | ---: | --- |
| IMPLEMENTADO | 21 | PF-10, 11, 19, 20, 21, 24, 27, 31, 49, 66, 67, 75, 77, 80, 82, 85, 102, 103, 112, 117, 128 |
| PARCIAL | 52 | PF-1, 2, 14, 15, 16, 17, 18, 23, 25, 28, 29, 32, 34, 35, 39, 41, 43, 44, 48, 50, 53, 62, 63, 70, 71, 72, 73, 74, 78, 79, 87, 88, 90, 92, 94, 95, 96, 97, 100, 101, 106, 108, 109, 111, 114, 116, 118, 119, 120, 122, 123, 125 |
| PARCIAL-VALIDAÇÃO | 18 | PF-3, 5, 6, 12, 26, 30, 37, 38, 40, 45, 47, 51, 54, 55, 56, 60, 65, 93 |
| NÃO INICIADO | 10 | PF-68, 81, 84, 98, 99, 107, 110, 113, 121, 124 |
| BLOQUEADO (externo) | 24 | PF-4, 7, 8, 9, 13, 22, 33, 36, 42, 46, 52, 57, 58, 59, 64, 69, 76, 83, 86, 89, 104, 105, 126, 127 |
| DIVERGÊNCIA | 3 | PF-61, 91, 115 |

> Reconciliação de 30/11 (merge da PR #272 com a `main` em `db684a8`): depois do HEAD `3a436b1` usado acima, a PR #259 (`468aebb`) passou a marcar PF-01, PF-14, PF-16, PF-28, PF-29, PF-43 e PF-44 como resolvidos na tabela da seção 2, e a PR #260 (`1283289`) fechou NOVO-CA-27. Esta tabela não foi recontada para essas mudanças; a seção 2 é a fonte item a item.

**107 dos 128 itens continuam pendentes** (atualizado em 29/11 — fatia 14 fechou os últimos 22 e corrigiu 5 vereditos; zero itens sem reverificação). Somam-se **108 itens novos** de 20/11 (não mapeados pela auditoria de 11/10), dos quais 93 foram reverificados em 29/11 e 3 já estão implementados ou obsoletos (anexo 10, seção D) — mais **329 achados de 14 varreduras de código** e **centenas de etapas dos dois planos novos de 190 e 200 passos**, nunca auditados antes de 29/11 (ver "Reverificação de 29/11/2026" no fim deste documento e os anexos 10 a 13).

### Placar por plano (etapas, estado de hoje contado linha a linha nos anexos)

| Plano | Etapas | Concluídas | Parciais (+validação) | Não iniciadas | Bloqueadas | Em 11/10 | Anexo |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| Plano de fechamento (01/10) | 100 | 8 | 43 (+4) | 13 | 32 | 5 / 41 / 20 / 34 | [06](audits/planejado-x-implementado-20261120/06-plano-fechamento-100-e-carnegie-100.md) |
| Plano Carnegie UX (05/10) | 100 | 14 | 50 (+4) | 21 | 11 | 12 / 49 / 24 / 12 | [06](audits/planejado-x-implementado-20261120/06-plano-fechamento-100-e-carnegie-100.md) |
| Plano de workflows/CI (27/09) | 100 | 21 | 32 (+3) | 35 | 7 (+1 divergência, 1 não verificado) | 21 / 29 / 42 / 8 | [07](audits/planejado-x-implementado-20261120/07-workflows-100-correcoes-5x50-graphify-50.md) |
| Planos de correções 13/09–24/09 (41 pendências deduplicadas) | 41 | 0 | 17 (+1) | 9 | 14 | 9 avançaram, nenhuma fechou | [07](audits/planejado-x-implementado-20261120/07-workflows-100-correcoes-5x50-graphify-50.md) |
| Graphify (11/09) | 50 | 19 | 26 | 4 | 1 | 17 / 29 / 4 | [07](audits/planejado-x-implementado-20261120/07-workflows-100-correcoes-5x50-graphify-50.md) |
| Matriz de 230 requisitos (12/09) | 230 | — | — | — | — | Reconciliada em 22/11 contra `abcd725`: 119 I / 100 P / 0 N / 11 E, 17 linhas reavaliadas com fonte relida; só LK10 muda de estado (`MATRIZ_INDEX.md:19`) | PF-109 |

### As 12 lacunas que mais custam ao negócio (estado de hoje)

| # | Lacuna | Estado | Mudou desde 11/10? | Quem destrava |
| --- | --- | --- | --- | --- |
| 1 | Aviso ao comercial quando chega orçamento/contato/ajuste (PF-01) | PARCIAL: orçamento e contato enfileiram e o cron `/api/commercial-alerts` entrega por webhook; **ajuste não**; destino depende de env remota | sim (#116, #158) | DONO (URL/token) + ENG (ajuste) |
| 2 | Ferramenta interna para publicar proposta, mudar status e responder ajuste (PF-03/04/05/23) | **PARCIAL-VALIDAÇÃO** (corrigido em 29/11, fatia 14): código e RPCs em `20261122030000` prontos e aplicados no banco isolado, cliente `src/lib/commercialBackoffice.ts`, tela `/admin/orcamentos` — mas `site_private.commercial_operators` está **vazia em produção**, então nenhuma RPC comercial executa até o dono indicar o operador (PF-04 é **BLOQUEADO** por isso, não "completo") | sim | DONO (indicar operador comercial) |
| 3 | Confirmação ao cliente por e-mail/WhatsApp (PF-07/08/09) e texto "registrado para envio" (PF-14) | BLOQUEADO (ativação em produção NÃO VERIFICADA: depende de `RESEND_API_KEY`/`SITE_EMAIL_FROM`/`WHATSAPP_*` na Vercel, lidas por `api/notifications.ts:385-393`); WhatsApp já mostra "Indisponível" quando falta canal (#181), e-mail não | parcial (#181) | DONO (credenciais) + ENG |
| 4 | Checkbox de WhatsApp sempre visível sem canal ligado (PF-15) | PARCIAL: texto corrigido (#160), exibição incondicional | parcial | ENG + DONO |
| 5 | Secret scanning e push protection (PF-66) | IMPLEMENTADO (API 20/11) | sim | — |
| 6 | Restore nunca ensaiado, sem RPO/RTO, Storage sem backup (PF-86) | BLOQUEADO | não | DONO |
| 7 | Crons sem vigia independente (PF-87); fila agora medida mesmo sem provedor (PF-10) | **PF-10 e PF-87 IMPLEMENTADOS** — `api/cron-watchdog.ts` + `20261122040000_add_cron_heartbeat_and_watchdog.sql` | sim | — |
| 8 | LGPD: apagamento, autoexclusão, exportação e correção entregues (#161, #220) e Política alinhada ao comportamento real (PF-17) | IMPLEMENTADO | sim | ENG |
| 9 | Briefing "escuta" fraco (PF-37 a PF-41) | PF-37 COMPLETA (#94 e #226); 38/39/41 com PRs abertas hoje | sim | ENG + mockup |
| 10 | Domínio oficial (PF-59): canonical, sitemap, robots e CSP em `promo-brindes-v1.vercel.app`; `prod-readiness.md` diz que `www.promobrindes.com.br` já responde | BLOQUEADO | não | DONO |
| 11 | Conteúdo de confiança (PDFs, cases, fotos próprias) (PF-57/58/127) | BLOQUEADO | não | CONTEÚDO |
| 12 | Governança: 0 aprovações nas 25 últimas PRs mergeadas; revisor único; sem ruleset; sem tag de release (PF-69/70/99) | BLOQUEADO / PARCIAL / NÃO INICIADO | não | DONO + ENG |

### Estado remoto lido em 20/11 (GitHub) — detalhe no [anexo 09](audits/planejado-x-implementado-20261120/09-estado-remoto-github-vercel-supabase.md)

- Secret scanning, push protection e Dependabot security **ativos**. `allowed_actions` estava em **`selected`** (AGENTS.md manda `all` e registra que `selected` travou o CI em 14–16/11); isso derrubou o Quality gate (`gitleaks/gitleaks-action`, de terceiro) com `startup_failure` em todas as PRs de 20/11 (#211–#214) e 8 runs de 19/11 à noite (drift detector, contexto). **Restaurado para `all` às 10:36 UTC de 20/11**; `sha_pinning_required` segue true. O inventário semanal não rodou em 16/11.
- Proteção de `main`: `strict` = true, resolução de conversa obrigatória, `enforce_admins` = true, **0 aprovações exigidas**, sem histórico linear, **nenhum ruleset**; checks obrigatórios só os 4 (CodeQL e dependency review não).
- Environments `Production`/`Preview`/`copilot` sem regra nem segredo; nenhum job declara `environment:`.
- **Nenhuma tag** no repositório. Secrets do repositório: `E2E_PADRAO_EMAIL`, `E2E_PADRAO_PASSWORD`, `RESEND_API_KEY` (desde 11/11 e **nenhum workflow a usa**), `SITE_SUPABASE_DB_URL`, `SUPABASE_ACCESS_TOKEN`, `VERCEL_TOKEN`.
- Release: 9 das 13 últimas execuções em `main` (17–19/11) falharam em "Wait for every protected main-branch gate" e não geraram deploy próprio; o run de `40f6420` promoveu, logo produção = HEAD. Nenhum rollback real jamais ocorreu (PF-93).
- Issue #80 (rotação de segredos Q4/2026) aberta desde 01/10.

---

## 2. Os 128 itens da auditoria de 11/10 — estado em `40f6420`

Tabela consolidada (uma linha por item). Evidência completa, comandos reproduzíveis e divergências por item nos anexos 01 a 05.

### 2.1 Atendimento comercial, confirmações e promessas da interface (anexo 01)

| ID | Funcionalidade planejada | Estado HOJE | O que falta | Evidência-chave | Mudou | Quem |
| --- | --- | --- | --- | --- | --- | --- |
| PF-01 | Encaminhar orçamento, contato e ajuste ao comercial | PARCIAL | Ajuste não enfileira (`request_kind` só `quote|contact`); destino = env remota `COMMERCIAL_TEAM_WEBHOOK_URL/_TOKEN`; comentário desatualizado em `commercialTeamAlerts.ts:5` | `20261106150448:34-38`; `20261117010000:35-58,103-194`; `api/commercial-alerts.ts:51-124`; `vercel.json:9`; `20260908230000:86` | sim (#116, #158) | DONO + ENG |
| PF-02 | Responsável, estados operacionais e SLA por pedido | BLOQUEADO | Tudo | `grep assigned_to\|sla\|due_at migrations` = 0; `QuotePage.tsx:376` sem prazo | não | DONO |
| PF-03 | Back-office mínimo (status, triagem, publicar proposta) | NÃO INICIADO | Tudo | `grep publish_proposal\|set_quote_status\|triage_` = 0; `proposal_documents` só inserido em pgTAP | não | ENG (após D1) |
| PF-04 | Cliente bloqueado após 3 ajustes pendentes | COMPLETO | O 4º pedido devolve mensagem que explica o limite e oferece o canal de contato (`ADJUSTMENT_PENDING_LIMIT_MESSAGE`); a liberação do limite continua vindo da triagem do back-office (PF-03) | `20260923120000:205`; `src/lib/customerAccount.ts`; `src/pages/CustomerQuotePage.tsx` | sim | — |
| PF-05 | Mensagens da equipe e evento `proposal_published` | NÃO INICIADO | Produtor dos eventos | só CHECK `20260909180000:30`, `20260910130000:33` | não | ENG |
| PF-06 | "Fale conosco" com destino | PARCIAL-VALIDAÇÃO | Webhook configurado em produção | `20261117010000:55-58`; `leadHandler.ts:147-149` | sim (#158) | DONO |
| PF-07 | Confirmação por e-mail (Resend) | BLOQUEADO | `RESEND_API_KEY` + `SITE_EMAIL_FROM` em produção; `.env.example:60` remetente fictício | `api/notifications.ts:293-320,390` | não | DONO |
| PF-08 | Confirmação por WhatsApp | BLOQUEADO | 4 vars `WHATSAPP_*`, template Meta | `api/notifications.ts:337-375,391-392` | não | DONO |
| PF-09 | Webhooks de entrega | BLOQUEADO + residual | Secrets/URLs remotos; payload malformado já dá 400, mas erro da RPC (`invalid_notification_provider_event_input`) ainda vira 500 e o provedor reentrega | `notification-events-resend.ts:73-79,111-116`; `siteDatabase.ts:274`; `20260916140000:48` | sim (#185 só doc) | DONO + ENG |
| PF-10 | Saúde da fila medida sem provedor | IMPLEMENTADO | — | `api/notifications.ts:662-672,564-596` | sim (#190) | — |
| PF-11 | Corte de idade/cancelamento do backlog; não enviar a `spam` | PARCIAL | Claim sem filtro de idade nem `spam`; sem RPC de cancelamento; titular apagado já cancelado | `20260923200000:94-116`; `20261117030000:59-60,205-209` | sim (#161) | ENG |
| PF-12 | Supressão, reprocessamento, re-vínculo, purga de órfãos | NÃO INICIADO | Os 4 | greps = 0; `20260916140000:51-62` | não | ENG |
| PF-13 | "Resumo" × "cópia integral" nas confirmações | BLOQUEADO | Decisão D6 | `api/notifications.ts:262-279,300-310,356-358` | parcial (#160, #181) | DONO |
| PF-14 | "Confirmação por e-mail registrada para envio" sem provedor | RESOLVIDO | `api/notifications.ts:603,608,611`; `quoteConfirmation.ts:12,15` | sim (#181 só WhatsApp) | ENG + DONO |
| PF-15 | Checkbox de WhatsApp | PARCIAL | Aparece sempre (`QuotePage.tsx:492`); `PrivacyPage.tsx:16` ainda diz "cópia" | `QuotePage.tsx:492`; sem `VITE_*` de canal | sim (#160) | ENG + DONO |
| PF-16 | "Nosso time vai analisar… entrar em contato" / "aparecerá na linha do tempo" | RESOLVIDO | `QuotePage.tsx:376,469,480,494`; `CustomerQuotePage.tsx:246` | sim (#158) | DONO + ENG |
| PF-17 | Política de Privacidade: confirmação transacional, exclusão, acesso/correção | IMPLEMENTADO | Divergência fechada: seção 8 nomeia os 3 estados reais de entrega (inclusive "Indisponível no momento"); seção 9 reflete as 4 RPCs do titular (#220, em produção) | `PrivacyPage.tsx:20`; `api/notifications.ts:611`; `PrivacyPage.test.tsx` | sim (#220, #243) | ENG |
| PF-18 | "Curadoria humana" / "Curadoria iniciada pelo seu briefing" / "Curadoria Promo" | PARCIAL (DIVERGÊNCIA) | Ranking roda no navegador só sobre 24 itens; decisão D7 | `CatalogPage.tsx:30,44,62,64`; `useCatalogPageState.ts:101,114-116`; `catalog.ts:406` | não | DONO + ENG |
| PF-19 | "Personalize este produto…" sem checar `allowsPersonalization` | DIVERGÊNCIA | Condicionar fallback | `ProductCard.tsx:57` | não | ENG |
| PF-20 | "Escala: 51–200 un." (faixa de pessoas) | DIVERGÊNCIA | Trocar "un." | `campaignPresets.ts:98`; e-mail usa "pessoas" (`notifications.ts:250`) | não | ENG |
| PF-21 | Aviso "ficam salvos" mesmo quando o rascunho falha | DIVERGÊNCIA | `saveQuoteDraft` devolver resultado | `QuotePage.tsx:467`; `quoteDraft.ts:62,80-82` | não | ENG |
| PF-22 | "Abrir PDF" / "Abrir revista" | BLOQUEADO | Arquivos reais | `catalogLibrary.ts:42-146` 10× `online` | não | CONTEÚDO |

### 2.2 Portal do cliente, LGPD e experiência (anexo 02)

| ID | Funcionalidade planejada | Estado HOJE | O que falta | Evidência-chave | Mudou | Quem |
| --- | --- | --- | --- | --- | --- | --- |
| PF-23 | Propostas versionadas no portal | PARCIAL | Produtor (publicação) | `api/customer-proposals.ts:134`; INSERT só em pgTAP | não | ENG |
| PF-24 | Perfil do cliente editável | PARCIAL | RPC de leitura/edição; `company` nunca escrita | `20260909180000:15-25`; `20260923120000:350-353` | não | ENG |
| PF-25 | Pedidos de ajuste | PARCIAL | Flag `false` por padrão; sem roteamento; bloqueio após 3; sem e2e | `siteFeatureFlags.ts:6`; `.env.example:30`; `CustomerQuotePage.tsx:246` | não | ENG + DONO |
| PF-26 | Ciclo real de autenticação | PARCIAL-VALIDAÇÃO | Ensaio humano com e-mail real | `CustomerLoginPage.tsx:52,59,89`; e2e mocka `/auth/v1/user` | não | PESSOAS |
| PF-27 | Rate limit de propostas/anexos → 429 | IMPLEMENTADO | — | `customer-proposals.ts:119`; `briefing-assets.ts:129` | sim (#183) | — |
| PF-28 | Conta como benefício opcional explicado | RESOLVIDO | `QuotePage.tsx:403` | não | ENG + mockup |
| PF-29 | Linha do tempo com próximo passo por status | RESOLVIDO | `customerAccount.ts:27-37` | não | ENG |
| PF-30 | Direitos do titular (exportação, correção, autoexclusão) | NÃO INICIADO | RPCs, UI, registro | greps = 0; `PrivacyPage.tsx:17` | não | ENG + jurídico |
| PF-31 | Apagamento completo | IMPLEMENTADO (código) | Confirmar aplicação remota (snapshot 19/11 mostra `20261117030000/030100` aplicadas) | `20261117030000:83-118,205-234` | sim (#161) | DONO (reparo retroativo) |
| PF-32 | Retenção por tabela completa | PARCIAL | Prazo para perfis inativos/favoritos; `spam` = legítimo; 8 tabelas sem `comment on table`; órfãos de `provider_events` | `20260911130000:28-75`; `20260908230000:27,63` | parcial (#184, #189) | ENG + DONO |
| PF-33 | Evento `erased` na linha do tempo | BLOQUEADO | Decisão | `20260910130000:32-33` | não | DONO |
| PF-34 | Auditoria de leitura (SELECT em PII) | IMPLEMENTADO | Trilha `site_private.pii_read_audit_log` + `log_pii_read`; `get_my_quote_request` registra leitura de PII (13/13 pgTAP) | `20261122110000_add_pii_read_audit.sql` | sim | ENG |
| PF-35 | Saneamento de anexos; PDF | PARCIAL | Reencode/EXIF/dimensões; PDF em quarentena | `fileSignatures.ts:3-8`; `briefing-assets.ts:69,80-81` | não | ENG |
| PF-36 | Criptografia de PII, E.164, rate limit de borda | BLOQUEADO | Decisão | só `DATABASE_FUNCTION_CONTRACTS.md` | não | DONO |
| PF-37 | Resumo "O que entendemos" editável | COMPLETA | Resumo abre com N escolhas, "Cancelar edição" restaura o snapshot e o foco volta ao título; restante coberto pela #94 | `CampaignFinder.tsx` | sim (#94 em 27/10, #226, #159, #103) | ENG + DONO |
| PF-38 | "Ainda não sei o que escolher" | NÃO INICIADO em 20/11 → **código entregue** pela #211 (mergeada 20/11, corrigido em 01/12) | Botão "Ainda não sei o que escolher" leva a `/catalogo` e registra `campaign_finder_skipped`; falta só a aprovação visual registrada | `CampaignFinder.tsx:168,264`; `analytics.ts:7,61`; `CampaignFinder.test.tsx:244,254,267` | sim: #211 | DONO (aprovação visual) |
| PF-39 | Troca de campanha consciente | NÃO INICIADO | `setCampaign` sobrescreve; "Limpar tudo" não limpa contexto (PR #212 aberta) | `useCatalogPageState.ts:134-139,236` | não | ENG + mockup |
| PF-40 | Separar intenção de filtros; explicar seleção/ordenação | PARCIAL | Mostrar qual resposta virou filtro; descrever "Curadoria Promo" | `CatalogPage.tsx:44,62-67`; `useCatalogPageState.ts:80-102,115` | não | DONO + ENG |
| PF-41 | Contexto editável no orçamento; ordem da conversa | NÃO INICIADO | Formulário começa por dados pessoais (PR #213 aberta) | `QuotePage.tsx:469-488` | não | ENG + mockup |
| PF-42 | Telefone coerente orçamento × contato | PARCIAL | Decisão de regra | `QuotePage.tsx:39,477`; `ConversationForm.tsx:110` | não | DONO |
| PF-43 | Repetir orçamento sem esconder mudanças | RESOLVIDO | `quoteItems.ts:174` | não | ENG |
| PF-44 | Retorno ao adicionar; confirmação ao limpar | RESOLVIDO | `QuotePage.tsx:449,466`; `QuoteDrawer.tsx:209,274-278` | não | ENG |
| PF-45 | "Por que este produto"; ideias de uso | IMPLEMENTADO (aprovação visual do painel pendente com o DONO) | Regra determinística sobre atributos declarados + sugestões editoriais rotuladas; as duas primeiras ideias ecoam momento e público do briefing, quando declarados | `src/lib/productApplications.ts`; `src/components/ProductApplications.tsx`; `ProductPage.tsx` (seção após `product-overview`) | sim: #236 | ENG + CONTEÚDO |
| PF-46 | Personalização por família; múltiplo de compra | BLOQUEADO | Contrato só `allows_personalization`/`min_quantity` | `catalog.ts:76,81,226` | não | CONTEÚDO |
| PF-47 | WhatsApp iniciado pelo visitante (`wa.me`) | NÃO INICIADO | Número validado + link | `grep wa.me src api e2e` = 0 | não | DONO + ENG |
| PF-48 | Menu fotográfico de categorias | PARCIAL | Cabeçalho só texto | `Layout.tsx:12,154-159,192-197` | não | ENG + mockup |
| PF-49 | Landings `/ideias/*` descobríveis | IMPLEMENTADO | — | `HomePage.tsx:354-357`; `Layout.tsx:225-228`; e2e | sim (#166, #170, #177, #182) | — |
| PF-50 | Vitrine com diversidade global | PARCIAL | Home só por flags; `diversify()` só na página | `HomePage.tsx:105`; `catalogRanking.ts:73-85` | não | ENG + DONO |
| PF-51 | Grupos de decisão; links persistentes | PARCIAL-VALIDAÇÃO | Flags `false` por padrão; estado em produção remoto | `siteFeatureFlags.ts:5,7`; `.env.example:32,35` | sim (#156) | DONO |
| PF-52 | Sync do carrinho entre dispositivos | BLOQUEADO | Decisão | `QuoteCartContext.tsx:57,77` | não | DONO |
| PF-53 | Favoritos: e2e multi-aba, offline, limite 100 | PARCIAL | e2e do limite de 100 e tratamento offline | `e2e/favorites.spec.ts:14,30`; `grep navigator.onLine` = 0 | sim (#193) | ENG |
| PF-54 | Feedback de clareza; eventos Carnegie; baseline | PARCIAL | `feedback_*`, `summary_edited`, `campaign_context_adjusted` | `analytics.ts` + `.sp-feedback` em `QuotePage.tsx` | sim (5 unit novos, 21 na cobertura do PF-54 + 1 e2e) | ENG (baseline CA 010 pendente com o DONO) |
| PF-55 | Inventário de afirmações comerciais | IMPLEMENTADO | Documento com fonte/dono | `docs/inventario-afirmacoes/afirmacoes.json`; `scripts/validate-commercial-claims.mjs`; `scripts/validate-persuasion-limits.mjs` | sim (claims + persuasion no check) | ENG |
| PF-56 | Registro rastreável de aprovação visual | IMPLEMENTADO | Mockups (#103) com dono, data, PR, mergeCommit e SHA-256; guard reprova imagem fora do registro | `docs/aprovacoes-visuais/`, `scripts/validate-visual-approvals.mjs` | sim (9 testes + guard) | ENG |

### 2.3 Conteúdo, SEO, segurança do repositório, banco e contratos (anexo 03)

| ID | Funcionalidade planejada | Estado HOJE | O que falta | Evidência-chave | Mudou | Quem |
| --- | --- | --- | --- | --- | --- | --- |
| PF-57 | Catálogos PDF e revistas reais | BLOQUEADO | Arquivos e direitos | `find public -iname '*.pdf'` = 0 | não | CONTEÚDO |
| PF-58 | Cases, prova social, bastidores, fotos próprias | BLOQUEADO | Acervo | `public/images/` só hero + placeholder | não | CONTEÚDO |
| PF-59 | Domínio oficial | BLOQUEADO | Decisão; 1 origem em `siteOrigin.ts`; literais hardcoded | `robots.txt:4`; `Seo.tsx:35`; `siteOrigin.ts:2-17`; `vercel.json:85` | não | DONO |
| PF-60 | Imagem social por coleção e data | PARCIAL | `og:image` único | `api/site-page.ts:20,94,104` | não | ENG + mockup |
| PF-61 | Governança editorial real | DIVERGÊNCIA | Único `commonGovernance` ×10 (vence 22/09/2027) | `shared/catalogEditorial.ts:14-32,86` | não | CONTEÚDO |
| PF-62 | Guia de voz aplicado | PARCIAL | Gift Lovers fora do guia; "Solicitar orçamento" × "Enviar briefing"; "radar" em ações (novo em `HomePage.tsx:231`, #166); template de PR sem voz | `GUIA_DE_VOZ.md:12,17`; `QuotePage.tsx:494`; `CatalogPage.tsx:53`; `Layout.tsx:215` | não | DONO + ENG |
| PF-63 | Corpus de relevância ≥30 por SKU | PARCIAL | 33 intenções por conceito; sem SKU nem métrica | `searchRelevance.ts:16-49,66` | sim (#163) | DONO + ENG |
| PF-64 | Página de projeto especial | BLOQUEADO | Confirmação comercial | `App.tsx:110-127` | não | DONO |
| PF-65 | Redes, horário e canal oficiais | PARCIAL-VALIDAÇÃO | Horário de atendimento (0 ocorrências) | `Layout.tsx:22-27,238-240` | não | DONO |
| PF-66 | Secret scanning + push protection | IMPLEMENTADO | — | API GitHub 20/11: enabled | sim | — |
| PF-67 | Dependabot security, SHA pinning, Actions | IMPLEMENTADO | `allowed_actions` estava em `selected` (contra AGENTS.md) e derrubava o Quality gate de todas as PRs desde 20/11 00:05; restaurado para `all` nesta auditoria às 10:36 UTC | API 20/11; 100% `uses:` por SHA | sim | — |
| PF-68 | Segredos por Environment; `environment:` nos jobs | NÃO INICIADO | `grep environment: workflows` = 0; Environments sem regra | API 20/11 | não | ENG |
| PF-69 | Revisão legítima (2º revisor) | BLOQUEADO | 0 aprovações nas 25 últimas PRs; CODEOWNERS único | API 20/11; `.github/CODEOWNERS:3` | não | DONO |
| PF-70 | Ruleset, linear history, CodeQL/dep-review obrigatórios | PARCIAL | `strict` e conversa ok; rulesets `[]`; linear `false`; só 4 checks | API 20/11 | parcial | ENG (regra 8) |
| PF-71 | Conta de serviço Supabase | PARCIAL | Ledger e inventário ainda com `SUPABASE_ACCESS_TOKEN` | `release.yml:81,106,116` | sim (#165) | DONO |
| PF-72 | Rotação de segredos | PARCIAL | Lembrete e runbook com conjuntos disjuntos; `SITE_SUPABASE_DB_URL`, `RESEND_API_KEY`, webhooks em nenhum; issue #80 aberta | `secrets-rotation-reminder.yml:36-40`; `RUNBOOK_ROTACAO_SEGREDOS.md:19-40` | não | ENG + DONO |
| PF-73 | Privilégio mínimo (cutover JWT, Storage) | PARCIAL | Storage exige `sb_secret_`; sem renovação do JWT | `siteDatabase.ts:59-60,84` | não | DONO + ENG |
| PF-74 | Endurecimento de workflows | PARCIAL | harden-runner 0; zizmor só comentários; SBOM 0; `persist-credentials` em 2; `permissions` por job em 2 | `release.yml:47`; `stale-branches.yml:24` | sim (pins) | ENG (regra 8) |
| PF-75 | Verificação de configuração no boot | IMPLEMENTADO | `api/health.ts` valida o destino do banco e o smoke de release exige `{"ok":true}` | `tests/api/health.test.ts`; `scripts/smoke-deployment.mjs:104` | sim (#191) | ENG |
| PF-76 | Revogar `mcp_kv_get` no canônico | BLOQUEADO | Sem recibo | `docs/sql/canonical-principal/URGENTE_*.sql` | não | DONO |
| PF-77 | Migrations aplicadas com recibo | IMPLEMENTADO | — | `release.yml:77-143` | sim (#165) | — |
| PF-78 | Diff integral schema/ACL + Advisor | PARCIAL | Sem `db diff` remoto, grants, Advisor | `database.yml:48`; `gerar-banco.mjs:318-324` | não | ENG |
| PF-79 | API com tipos gerados | PARCIAL | 2 `name: string`, 6 `fetch` diretos, 30/58 RPCs `Json` | `siteRpcContract.ts:1-18`; `commercialTeamAlerts.ts:101` | sim (#192) | ENG |
| PF-80 | Contratos documentados coerentes | IMPLEMENTADO | Linhas defasadas por #189 | `DATABASE_FUNCTION_CONTRACTS.md:43,49-51` | sim (#185) | — |
| PF-81 | Remover função legada; testar vigente | DIVERGÊNCIA | `finalize_briefing_asset_retention` com GRANT e testada; `finalize_site_storage_retention` sem pgTAP | `20260922150000:259,319,327`; `briefing_assets.test.sql:169-170` | não | ENG (regra 8) |
| PF-82 | pgTAP `authenticated` em Storage, DDL real, rate limit | IMPLEMENTADO | Os 3, incluindo upload válido aceito, registro de DDL via event trigger e bloqueio do 121º acesso a seleção compartilhada | `storage_authenticated_rls.test.sql` (43 asserções, 9 mutações detectadas) | sim | ENG |
| PF-83 | Remover recuo `v_products_public` | BLOQUEADO | Recuo em 3 pontos; "variant_id morto" já não vale | `catalog.ts:52,325-336`; `sitemap.ts:146-148`; `catalogValidation.ts:38-39,114-120` | não | DONO |
| PF-84 | Preferências do cliente | NÃO INICIADO | Nenhum objeto | `20260910130000:5-28` | não | ENG/DONO |
| PF-85 | Retenção com drenagem | IMPLEMENTADO | — | `api/retention.ts:9-21,133-138,258-282` | sim (#184, #189) | — |

### 2.4 Operação, CI/CD, testes, Graphify e governança documental (anexo 04)

| ID | Funcionalidade planejada | Estado HOJE | O que falta | Evidência-chave | Mudou | Quem |
| --- | --- | --- | --- | --- | --- | --- |
| PF-86 | Restore medido (RPO/RTO), PITR, backup do Storage | BLOQUEADO | Decisão, destino, drill | `RUNBOOK_RESTORE_SITE.md:3,7,10,15` | não | DONO |
| PF-87 | Vigia independente dos crons | NÃO INICIADO | `lastRunAt` por cron + verificador externo | `grep heartbeat\|lastRunAt\|watchdog` = 0; 3 crons | não | ENG |
| PF-88 | Alertas operacionais | PARCIAL + BLOQUEADO | URL remota; payload genérico (relay); sem alerta para webhook de provedor, recebimento de orçamento, rate limit | `operationalAlerts.ts:5,32` (6 eventos) | sim (#178, #184) | DONO + ENG |
| PF-89 | Preview isolado | BLOQUEADO | Sem `preview.yml`; custo | `vercel.json:3-5` | não | DONO |
| PF-90 | Revisão mensal do banco | PARCIAL | Primeira execução real em 22/11/2026; coluna duplicada corrigida; falta o lembrete recorrente | `RUNBOOK_REVISAO_MENSAL_BANCO.md` histórico; `PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260916.md:570-574` | sim | ENG + DONO |
| PF-91 | Runbooks atualizados e revisados | DIVERGÊNCIA | 6 runbooks parados desde set/2026 (ver seção 4) | últimos commits 16–30/09 | não | ENG + PESSOAS |
| PF-92 | Funil homologado, coletor de erros, CWV p75 | PARCIAL-VALIDAÇÃO | Evento de contato/upload; `frontend_error` tipado; baseline remoto | `analytics.ts:4-36`; `clientObservability.ts:12` | sim (#168, #175) | ENG |
| PF-93 | Ensaio do rollback automático | NÃO INICIADO | Nunca exercitado (35 falhas de release, nenhum rollback) | `release.yml:289-319` | não | ENG |
| PF-94 | Soak test representativo | PARCIAL | DB_URL fixo, poll 3 s, relatório único | `soak-test-notification-queue.mjs:23,32,216` | não | ENG |
| PF-95 | Pipeline sem duplicação | NÃO INICIADO | Vitest 2×, build 3×, sem cache de browsers, composite não usado | `quality.yml:86,89,105` | não | ENG (regra 8) |
| PF-96 | Release orientado a evento e robusto | PARCIAL | Polling 120×20 s; sem paginação/filtro de app; sem `LC_ALL=C`; sem backoff; sem issue automática; 9/13 últimas execuções falharam esperando gates | `release.yml:3-6,54-76` | sim (#165, #204, #210) | ENG (regra 8) |
| PF-97 | Relatórios de CI acionáveis, SLO | PARCIAL | p50/p95, delta de cobertura, SLO | `ci-health.yml:40-96` | sim (#162) | ENG |
| PF-98 | Ferramentas locais = CI | NÃO INICIADO | `ci:local`, `.npmrc`, Lighthouse, política de majors, `ignore` Dependabot | `grep ci:local package.json` = 0 | não | ENG |
| PF-99 | Tags de release | NÃO INICIADO | 0 tags no remoto | `git ls-remote --tags` = 0 | não | ENG |
| PF-100 | E2E das 12 jornadas | PARCIAL | 3 ✅ (ideias, upload, /sobre+/privacidade), 8 ❌ (senha/esqueci, conta real, contato via API, remoção de anexo, ajuste, revogação, arquivar seleção, 404 de rota, mailto, flags off) | 6 specs / 75 testes | sim (#193, #199, #201, #206) | ENG |
| PF-101 | E2E com configuração realista | PARCIAL | Flags off; função serverless real | `playwright.config.ts:21` | não | ENG |
| PF-102 | Jornada anônima única (rede lenta, storage bloqueado) | IMPLEMENTADO | — | `e2e/journey.spec.ts` | sim (#199) | — |
| PF-103 | Matriz risco→camada; cenários adversos | IMPLEMENTADO | Matriz já defasada (diz 3 specs; são 6); vazios abertos | `MATRIZ_RISCO_CAMADA_TESTE.md`; `concurrency.spec.ts` | sim (#200, #201, #205) | — |
| PF-104 | Acessibilidade manual, dispositivos físicos | BLOQUEADO | Sessão com registro | só axe | não | PESSOAS |
| PF-105 | Pesquisa com compradores | BLOQUEADO | Roteiro, recrutamento | sem artefato em `docs/` | não | PESSOAS |
| PF-106 | Graphify reproduzível em clone limpo | PARCIAL | `doctor` sem Python/`tree_sitter_sql`; hashes não aplicados (decisão) | `graphify.mjs:890-903`; `requirements-graphify.txt:6-12` | sim (#196, #197) | ENG |
| PF-107 | Conhecimento técnico no grafo | NÃO INICIADO | Tudo (`code-only`) | `.graphify.project.json` | não | ENG + DONO |
| PF-108 | Qualidade do grafo | PARCIAL | Benchmark só acerto; comunidades sem nome | `graphify.mjs:68-71,178-181` | sim (#194, #198) | ENG |
| PF-109 | Matriz 230 reconciliada | COMPLETO | Reconciliada linha por linha em 22/11 contra `abcd725`; 17 linhas com evidência reescrita, só LK10 muda de estado (N→I) e UX35/UX49/UX88 ficam em P | `docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv`; `MATRIZ_INDEX.md:15-38` | sim (nesta PR) | — |
| PF-110 | Planos novos mapeados; donos nomeados | NÃO INICIADO | Validador só UX/LK/GR/AC | `validate-closure-ledger.mjs:67-75` | não | DONO + ENG |
| PF-111 | Planos sem contradições | PARCIAL | 5 frases em planos datados (histórico) | `vite.config.ts` corrigido (#195) | sim | ENG (se o dono pedir) |
| PF-112 | Código morto removido | IMPLEMENTADO | — | greps = 0 | sim (#186, #191) | — |
| PF-113 | Páginas e CSS decompostos | NÃO INICIADO | `styles.css` 6.793 linhas; `QuotePage` 502 (regrediu) | `wc -l` | não | ENG (DONO decide) |
| PF-128 | Teste com data fixa vencida | IMPLEMENTADO | — | `sharedSelection.test.ts:115` | sim (#103) | — |

### 2.5 Recomendações de UX, benchmarks e pesquisa (anexo 05)

| ID | Funcionalidade planejada | Estado HOJE | O que falta | Evidência-chave | Mudou | Quem |
| --- | --- | --- | --- | --- | --- | --- |
| PF-114 | Produto inexistente ≠ falha temporária | PARCIAL | Reusa `CatalogError` com h2 "O catálogo fez uma pausa." + `role=alert` | `ProductPage.tsx:130-133`; `CatalogFeedback.tsx:21-30` | não | ENG + mockup |
| PF-115 | "Em alta" só com dado real | DIVERGÊNCIA | Chip vem de `is_featured`; 3 nomes para 2 conceitos (Em alta / Destaques da curadoria / Tendências) | `catalogFilters.ts:10-11`; `CatalogPage.tsx:62`; `HomePage.tsx:105,221` | não | DONO + ENG |
| PF-116 | Textos auxiliares legíveis | PARCIAL | **142** `font-size` ≤ 0,69rem (auditoria anterior contou 77) | `src/styles.css` | não | ENG + mockup |
| PF-117 | Fundo limpo atrás da foto do card | IMPLEMENTADO | — | `styles.css:4449-4452` (#88, 27/10) | sim | — |
| PF-118 | Privacidade cobre "Minhas datas"; seção acessível | PARCIAL | `PrivacyPage.tsx` sem "datas"; seção após toda a agenda | `CommemorativeDatesPage.tsx:292,326-336` | não | ENG + mockup |
| PF-119 | Descoberta Freeshop (BreadcrumbList, histórico, recentes, `/datas/*`, 2ª imagem, SSR de categoria) | PARCIAL (quase tudo NÃO INICIADO) | Só relacionados por categoria+material | `App.tsx:110-127`; `ProductCard.tsx:29-40`; `catalogRanking.ts:116-126` | não | ENG + mockup |
| PF-120 | Métricas prometidas sem evento | IMPLEMENTADO | remoção/limpeza de seleção, `shared_selection_opened`, `contact_submitted` (só formulário; rascunho de e-mail virou `contact_draft_opened`), `briefing_asset_uploaded`, `has_query` em `catalog_result_viewed` cobrindo busca por texto e por SKU exato, sem contar resultado antigo durante `stale` (abandono por campo e tempo até 1ª seleção ficam fora: exigem sessão de analytics com estado, não evento isolado) | `analytics.ts:4-41` (41 eventos), `QuoteCartContext.tsx`, `SharedSelectionPage.tsx`, `ConversationForm.tsx`, `BriefingAssetUploader.tsx`, `useCatalogPageState.ts` | sim | ENG |
| PF-121 | Comparação salva e compartilhável | NÃO INICIADO | Bandeja só ver/limpar/remover | `CatalogComparisonTray.tsx:30-41` | não | ENG + mockup |
| PF-122 | Onde a seleção fica (navegador × conta) | PARCIAL | Drawer não explica | `QuoteDrawer.tsx`; `SavedSelections.tsx:178-185` | não | ENG |
| PF-123 | "Reenviar código" / "Usar outro e-mail" | PARCIAL | Reenvio = repetir submit | `CustomerLoginPage.tsx:59-65,126-132` | não | ENG + mockup |
| PF-124 | Anexos no detalhe do orçamento (portal) | NÃO INICIADO | RPC não devolve anexos; UI sem seção | `20260922160000:145-200`; `CustomerQuotePage.tsx:243-246` | não | ENG (DDL → regra 8) |
| PF-125 | Preferências e exclusão dentro da conta | NÃO INICIADO | Conta só sair/seleções/histórico | `CustomerAccountPage.tsx:77-99` | não | ENG + DONO |
| PF-126 | E-mail dedicado + horário | BLOQUEADO | `ContactPage.tsx:19` e-mail **hardcoded** (ignora `VITE_CONTACT_EMAIL`) | `ContactPage.tsx:18-21` | não | DONO; ENG troca texto |
| PF-127 | Hero fotográfico real | BLOQUEADO | `hero-gen-z-v2*.webp` | `HomePage.tsx:132-140` | não | CONTEÚDO |

---

## 3. Itens novos — não mapeados pela auditoria de 11/10

Encontrados na releitura etapa a etapa dos planos (anexos 06 e 07), dos runbooks e documentos recentes (anexo 08) e dos benchmarks (anexo 05). Cada ID tem evidência completa no anexo indicado.

### 3.1 Engenharia — produto, API, banco e testes

| ID | Funcionalidade planejada (origem) | Estado | O que falta | Evidência-chave | Quem |
| --- | --- | --- | --- | --- | --- |
| NOVO-DB-01 | Alerta comercial para **pedido de ajuste** (anexo 08) | NÃO INICIADO | Ampliar CHECK `request_kind`; trigger em `quote_adjustment_requests`; claim filtra só quote/contact | `20260908230000:86`; `20261117010000:116,161` | ENG |
| NOVO-DB-02 | Apagamento LGPD cancela alertas comerciais pendentes de **contato** | RESOLVIDO | — | Medido: `notification_delivery_is_eligible('contact', <anonimizado>) = false` e `notification_request_erased('contact', ...) = true`, com controle positivo `= true`; `20261128160000:43-68` cobre quote/contact/adjustment | ENG |
| NOVO-DB-03 | pgTAP de `finalize_site_storage_retention` (função usada em produção) | RESOLVIDO | — | `tests/database/storage_retention_finalize.test.sql` (17 asserções verdes) | ENG |
| NOVO-DB-04 | `allowedSiteOrigins` multi-domínio sem teste direto | RESOLVIDO | — | `tests/api/site-origin.test.ts` (9 asserções): produção, preview isolado, falha fechada, rejeição de http/path/domínio vizinho | ENG |
| NOVO-FE-03 | Limite de corpo e timeout em **todas** as rotas (FE 012) | RESOLVIDO | Medido em 28/11/2026: as 14 rotas foram conferidas uma a uma. Toda rota que le corpo tem 413 (`leadHandler.ts:108` cobre quote e contact; `customer-proposals.ts:90`; `shared-selections.ts:29`; `notification-events-*.ts`; `briefing-assets.ts:35`). Toda rota que faz rede tem AbortController com prazo (`leadHandler.ts:88`, `briefing-assets.ts:113`, `retention.ts:148`, `sitemap.ts:103`, `cron-watchdog.ts:48`, `commercial-alerts.ts:97`). As 5 restantes sao GET sem corpo (health, not-found, product-page, site-page, sitemap). | `api/*.ts` | ENG |
| NOVO-FE-05 | Compartilhamento/PDF sem cortar itens (50 itens/kits) + e2e após revogação (FE 018) | RESOLVIDO | Limite de 50 variantes longas em `src/lib/sharedSelection.test.ts:147`; e2e de acesso após revogação em `e2e/smoke.spec.ts:401` (4 projetos verdes) | `src/lib/sharedSelection.test.ts`, `e2e/smoke.spec.ts` | ENG |
| NOVO-FE-10 | Integridade do kit na jornada: e2e em conta/histórico/confirmação (FE 049) | RESOLVIDO | `customer_kit_history.test.sql` (15 asserções: detalhe entrega kitGroupId/kitName/kitQuantity/unitsPerKit, historico preserva productNames/totalUnits, pedido de outro titular invisivel, guarda do `log_pii_read` do PF-34) | `supabase test db` 41 arquivos/1077 testes verdes | ENG |
| NOVO-FE-12 | Datas/ICS sem deslocamento: teste bissexto/escape; importação em 2 clientes (FE 060) | RESOLVIDO | 29/02 e Páscoa de 2024/2028 sem deslocamento; `escapeIcs` verificado para vírgula, ponto e vírgula e barra invertida; CRLF estrito no arquivo | `commemorativeDates.test.ts` | ENG |
| NOVO-FE-13 | Estado offline explícito (FE 065) | RESOLVIDO | `useOnlineStatus` + faixa fixa no topo do site avisando que seleção e rascunho seguem salvos; texto e reação a `online`/`offline` testados | `useOnlineStatus.ts`, `Layout.tsx` | ENG |
| NOVO-FE-14 | Contrato Vercel testado: rewrites, headers, `crons`, auth de cron (FE 089) | RESOLVIDO | `tests/api/maxDuration.test.ts:48-90` | ENG |
| NOVO-FE-15 | Bateria final de regressão sobre o **candidato final** (FE 093) | PARCIAL | `prod-readiness.md` avaliou `8a810bd`, não `40f6420` | `docs/prod-readiness.md:3-5,63` | ENG |
| NOVO-CA-22 | Buscas sem correspondência: SKU exato × nome; sugerir revisar briefing (CA 043) | RESOLVIDO | Estado vazio oferece revisar o briefing quando ha busca ativa; teste em `CatalogFeedback.test.tsx` | PR #259
| NOVO-CA-30 | Resumo da seleção com contexto da campanha no drawer (CA 061) [AV] | RESOLVIDO | Drawer lista as respostas do briefing (ocasião, momento, público, escala, clima) quando a seleção veio de campanha, com link de volta ao descobridor | `QuoteDrawer.tsx`, `QuoteDrawer.test.tsx` | ENG + mockup |
| NOVO-CA-34 | Pré-preencher e-mail da conta no orçamento (CA 071) | RESOLVIDO | Campo vazio recebe o e-mail da conta logada; e-mail já digitado nunca é sobrescrito | `QuotePage.tsx`, `QuotePage.context.test.tsx` | ENG |
| NOVO-CA-35 | Validação antecipada antes do envio (CA 075) | RESOLVIDO | Por campo no `blur` + resumo de erros com âncoras no topo do formulário | `QuotePage.tsx` (`validateField`, `.quote-form-errors`) | ENG |
| NOVO-CA-38 | Timeout de envio sem dizer "recebimento incerto" (CA 079) | RESOLVIDO | Mensagem diz que não sabemos se chegou, link para Minha conta antes de reenviar, motivo 	imeout no funil | http.ts, QuotePage.tsx, QuotePage.context.test.tsx | ENG |
| NOVO-CA-21 | Descarte do contexto da campanha pela interface (CA 040) | RESOLVIDO | "Remover contexto" fica na superfície visível, sem exigir abrir o editor; teste garante o clique direto | `QuotePage.tsx:582-590`; `QuotePage.context.test.tsx` | ENG |
| NOVO-CA-23 | Limite de comparação acessível: explicar o 4º item (CA 048) [AV] | RESOLVIDO | `title` trocado por texto `sr-only` ligado por `aria-describedby`; cobre teclado e leitor de tela | `ProductCard.tsx:76-84`; `ProductCard.compare.test.tsx` | ENG |
| NOVO-CA-27 | Limites por ponto (cor/gravação/embalagem) na ficha (CA 055) | RESOLVIDO | `ProductLimits.tsx` + `productLimits.ts`; campos reais do catálogo (`engraving_type` 3.755/8.418, `engraving_description` 3.783, `description_packaging_info` 7.527, `lead_time_days` 8.418) | `ProductPage.tsx:162` | ENG |
| NOVO-CA-28 | Estimativa de quantidade: padrão 100 "inventado"; correção silenciosa (CA 057) | RESOLVIDO | Quantidade fora do minimo/maximo ou nao inteira mostra o valor usado e o motivo (`product-quantity-adjustment`); testes em `ProductPage.quantity.test.tsx` | PR #259
| NOVO-CA-32 | Kits: texto de embalagem/múltiplo (CA 067) | RESOLVIDO | `kitPackagingAdvice` em `kitBuilder.ts`; aviso no resumo do builder (1 embalagem por kit, peças totais, quem tem embalagem própria) | `KitBuilderPage.tsx:124` | ENG |
| NOVO-CA-33 | Teste "duas abas × orçamento enviado" (CA 070) | PARCIAL-VALIDAÇÃO | Só seleção coberta (#201) | `e2e/concurrency.spec.ts:69,97` | ENG |
| NOVO-CA-36 | Catálogo de mensagens construtivas (CA 076) | RESOLVIDO | As 6 mensagens do briefing dizem o que fazer e por que, em vez de acusar o campo; testes de contato atualizados em `QuotePage.context.test.tsx` | PR #259
| NOVO-CA-37 | Aviso × impedimento classificados (CA 077) | RESOLVIDO | `QuotePage.tsx:400` | ENG |
| NOVO-CA-39 | Canal preferido explicado e auditável (CA 081) | RESOLVIDO | `QuotePage.tsx:485` | ENG |
| NOVO-CA-40 | Incidentes úteis: padrão de manutenção, identificador (CA 089) | RESOLVIDO | `AppErrorBoundary.tsx:35` | ENG |
| NOVO-CA-41 | Testes unitários de conflito de campanha (CA 091) | RESOLVIDO | Respostas do briefing são independentes (trocar ocasião preserva público/escala/clima e remover uma não derruba as outras) e `analytics` cobre redação do payload | `CampaignFinder.test.tsx`, `analytics.test.ts` | ENG |
| NOVO-CA-18 | Datas → campanha por público/intenção (CA 030) | RESOLVIDO | O link da data especial leva `publico`/`momento`; o catalogo monta o briefing com ocasiao + publico + intencao (teste em `campaignBrief.test.ts`) | PR #259
| NOVO-CA-24 | FAQ de mínimos; "Sim." em amostra (CA 049) | RESOLVIDO | FAQ de catalogo e de orcamento explica pedido minimo; a resposta de amostra deixa de abrir com 'Sim.' seco; 3 testes em `ContextualFaq.test.tsx` | PR #259
| NOVO-CA-25 | Suíte de sinais incertos consolidada (CA 050) | PARCIAL-VALIDAÇÃO | — | `catalog.ts:226` | ENG |
| NOVO-UX-01 | Confirmação pós-envio com resumo da seleção, imprimir e prazo (PLANO_UX UX67; Gen Z) | PARCIAL | Sucesso não lista itens nem imprime; prazo = PF-02 | `QuotePage.tsx:370-403,435` | ENG + mockup |
| NOVO-UX-02 | Breadcrumb nomeado em todas as páginas internas (UX_STRATEGY) | RESOLVIDO | `InternalBreadcrumbs` usado em kit, catálogos, privacidade, contato e sobre; etapa atual sem link e com `aria-current` (`InternalBreadcrumbs.test.tsx`) | `ProductPage.tsx:140-141` | ENG + mockup |
| NOVO-UX-03 | E2E troca de conta A→B na mesma aba (plano-50 #13; PORTAL 30) | PARCIAL | — | `smoke.spec.ts:790-850` | ENG |
| NOVO-UX-04 | Catches silenciosos instrumentados (plano-50 #39) | RESOLVIDO | `clientObservability.ts:16-18`; `operationalAlerts.ts:35-36` | ENG |
| NOVO-UX-05 | Comparador 2–4 itens no moodboard; ausências como "consultar" (Freeshop 5.7) | PARCIAL (desvio) | Limite 3; na bandeja do catálogo | `catalogComparison.ts:4` | DONO ou ENG |
| NOVO-UX-06 | Editorial com vínculo mensurável a buscas/saves (Freeshop P2) | PARCIAL | Eventos sem `source`/`collection_id` | `analytics.ts:8-9,14-15,35-36` | ENG |
| NOVO-WF-02 | `SITE_SUPABASE_DB_URL` (credencial de DDL, #165) fora de lembrete, runbooks e preflight | PARCIAL | Incluir | `release.yml:79-103`; `secrets-rotation-reminder.yml:37-40` | ENG |
| NOVO-WF-04 | Release espera 4 gates fixos; `Contratos da automação local` e CodeQL fora da espera e da proteção | PARCIAL | Decidir e alinhar | `release.yml:53`; `automation-local.yml:23-24` | ENG + DONO |
| NOVO-PC-03 | Alerta comercial silencioso sem `COMMERCIAL_TEAM_WEBHOOK_URL` (mesmo padrão de PF-88) | RESOLVIDO | Rodada sem webhook nem provedor de e-mail loga `commercial_alert_channel_missing` (uma vez por instancia, com `surface` sync/cron) e mantem o lead na fila; coberto em `commercial-team-alerts.test.ts` | `commercialTeamAlerts.ts:20-22` | ENG + DONO |
| NOVO-GR-02 | `doctor` do Graphify não checa `tree_sitter_sql` localmente | RESOLVIDO | `reportSqlGrammar()` mede `tree_sitter_sql` antes das outras checagens do `doctor` e diz o que instalar; teste em `graphify-tools.node.mjs` | `graphify.mjs:890-902` | ENG |

### 3.2 Divergências entre documentos, workflows e código (itens novos)

| ID | Onde | Afirma | Realidade | Quem |
| --- | --- | --- | --- | --- |
| NOVO-RB-01 | `RUNBOOK_RELEASE.md:11` | Integração Supabase aplica migrations | `release.yml:79-103` aplica (#165) | ENG |
| NOVO-RB-02 | `RUNBOOK_INCIDENTES.md:24-27,108-115` | Sem provedor, 503 sem processar; alerta "já dispara" | Mede antes do 503 (#190); alerta depende de webhook | ENG |
| NOVO-RB-03 | `RUNBOOK_VERIFICACAO_DB.md:93-99` e `RUNBOOK_RESTORE_SITE.md:15` | 17 / 19 tabelas | 21 tabelas `site_private` | ENG |
| NOVO-RB-04 | `RUNBOOK_PEDIDO_TITULAR.md:22,30,84-86` | 28/513 contratos; função de `20260923120000` | `plan(43)`; 608; vigente `20261117030000` | ENG |
| NOVO-RB-05 | `RUNBOOK_ROTACAO_SEGREDOS.md:19-22` | `CRON_SECRET` não exige redeploy | Contradiz `RUNBOOK_SITE_API_CUTOVER.md:67-68`; lido por 3 crons | ENG |
| NOVO-RB-06 | `RUNBOOK_REVISAO_MENSAL_BANCO.md` | Rotina mensal | Nunca executada; sem automação; query com `last_autovacuum` duplicado (`:51`) | ENG + DONO |
| NOVO-DOC-01 | `AGENTS.md:15,74`; `docs/agentes/contexto-agentes.md:21,38` | Contexto regerado a cada 10 min | `contexto.yml:48-49` roda de hora em hora (#140) | ENG |
| NOVO-DOC-02 | `docs/agentes/vercel-deploy.md:12` | 2 crons | 3 (`/api/commercial-alerts` */5) | ENG |
| NOVO-DOC-03 | `MATRIZ_RISCO_CAMADA_TESTE.md` | 3 specs e2e; vazios de anexo/jornada/concorrência | 6 specs; 3 vazios fechados (#199/#201/#206); restam `/montar-kit` só no smoke, `/minha-conta` sem spec, alerta sem destino | ENG |
| NOVO-DOC-05 | `docs/prod-readiness.md:72` | `www.promobrindes.com.br` responde 200 | Canonical/sitemap/robots/CSP em `promo-brindes-v1.vercel.app` (reforça PF-59) | DONO |
| NOVO-DOC-06 | `prod-readiness.md:57`; `AUTOMACAO_LOCAL.md:86` | 66 migrations / 14 workflows | 69 / 15 | ENG |
| NOVO-DOC-08 | `analise-prs/funcionalidades.csv` | F-06, F-10, F-27, F-31, F-75, F-80, F-85, F-98 pendentes | Fechados em 17/11; F-01, F-09, F-14/15, F-63, F-77, F-79, F-96, F-101 avançaram | ENG |
| NOVO-DOC-09 | `analise-prs/regras-de-negocio.md` | RN-ORC-12, RN-NOT-02, RN-NOT-04, RN-AUTH-04, RN-AUTH-09, RN-FIN-02, RN-FIN-04 como ausências | Resolvidas (ver PFs correspondentes) | ENG |
| NOVO-DOC-10 | `PENDENCIAS.md` | Conflito do PR #99 pendente | Resolvido (`eslint-plugin-jsx-a11y-x@0.2.0`, `package.json:128`); Copilot 402 = quota externa | DONO |
| NOVO-DOC-12 | `AUDITORIA.md` A-01..A-22 | 22 achados abertos | Só A-018 segue aberto (shell monta URL com `VITE_PUBLIC_URL`/`SITE_PUBLIC_ORIGIN`, `publicProductPage.ts:63`), A-022 bloqueado (canônico), A-013 remoto; demais fechados | ENG/DONO |
| NOVO-WF-01 | `automation-local.yml:25,33` | Padrão dos workflows | `ubuntu-latest`, `setup-node` com pin divergente, sem `defaults:` (regressão de WF03/WF54) | ENG |
| NOVO-WF-03 | `.github/actions/setup-node-project/action.yml:15` | Composite reutilizável | Nenhum workflow o usa; pin interno divergente | ENG |
| NOVO-WF-05 | `.github/CODEOWNERS:1-2` | "requer aprovação de @adm01-debug" | Proteção exige 0 aprovações | ENG |
| NOVO-WF-06 | `package.json:124` (`db:site:dry-run`) | — | `npx supabase@latest` enquanto CI/release fixam `2.115.0` | ENG |
| NOVO-PC-01 | `scripts/soak-test-notification-queue.mjs:216` | Relatório datado 16/09 | Sobrescrito a cada execução | ENG |
| NOVO-TODO-01 | `src/lib/catalog.ts:329` "Compatibilidade temporária" | Recuo temporário | Único marcador de provisório no código de produção (= PF-83) | DONO |
| NOVO-DOC-11 | `RELATORIO_CI.md` "publicar diagnóstico da sonda" | pendente | IMPLEMENTADO (#139) | — |
| NOVO-DOC-04 | `AUDITORIA_REFS_AUTOSAVE_20261118.md` (`retryOnAuth401`) | correção estacionada | IMPLEMENTADO (#202) | — |

### 3.3 Decisões, conteúdo e pessoas (itens novos bloqueados fora da engenharia)

| ID | Funcionalidade planejada (origem) | Estado | Quem |
| --- | --- | --- | --- |
| NOVO-FE-01 / NOVO-CA-01 | Registro datado da base (PRs, aliases, runtime) e versão de partida do Carnegie (FE 001, CA 001) | PARCIAL | ENG |
| NOVO-FE-02 | Registro formal de liberações/bloqueios com autor, data e custo (FE 005) | PARCIAL | DONO → ENG |
| NOVO-FE-04 | Homologação da continuidade de campanhas em contas controladas (FE 015) | PARCIAL-VALIDAÇÃO | PESSOAS |
| NOVO-FE-06 | Metas de concorrência e carga aprovadas (FE 026) | PARCIAL | DONO → ENG |
| NOVO-FE-07 / NOVO-FE-08 / NOVO-FE-09 | Julgamento de briefing/coleções/relacionados; qualidade dos dados exibidos (86 avisos de swatch); modelos comerciais de kits (FE 044, 045, 048) | BLOQUEADO / PARCIAL | CONTEÚDO / DONO |
| NOVO-FE-11 | Catálogo e filtros móveis homologados fisicamente (FE 050) | PARCIAL-VALIDAÇÃO | PESSOAS |
| NOVO-FE-16 / 17 / 18 / 19 / 20 | Aceite editorial, prontidão assinada, lote final com tag, observação pós-publicação, encerramento (FE 094–100) | BLOQUEADO / NÃO INICIADO | DONO / ENG |
| NOVO-CA-02 / 04 / 05 | Mapa etapa→requisito, perfis por necessidade, jornada com dúvidas (CA 002, 004, 005) | PARCIAL | ENG / CONTEÚDO |
| NOVO-CA-03 / 06 | Promessa de experiência aprovada ("proposta real"); capacidades operacionais/horário (CA 003, 008) | BLOQUEADO | DONO |
| NOVO-CA-07 / 08 / 09 | Marca sem atrapalhar tarefas; hierarquia e leitura; regras de foto e movimento (CA 013–015) | PARCIAL / NÃO INICIADO | CONTEÚDO |
| NOVO-CA-10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 | Mockups e aprovações visuais [AV]: home por intenções, apoio à decisão, formulários, hero, entradas por objetivo, frases de marca, navegação/rodapé, biblioteca por intenção (CA 016, 018, 019, 021, 022, 026, 027, 029) | NÃO INICIADO / PARCIAL | DONO |
| NOVO-CA-19 / 20 | Revisar as quatro perguntas; avanço previsível [AV] (CA 031, 033) | NÃO INICIADO / PARCIAL | CONTEÚDO / DONO |
| NOVO-CA-26 / 29 / 31 | Mockup da ficha; fontes para fichas; apresentação ao gestor no PDF [AV] (CA 051, 059, 066) | PARCIAL / BLOQUEADO | DONO / CONTEÚDO |
| NOVO-CA-42 / 43 / 44 / 45 | Desempenho após instrumentação; piloto operacional; publicar por lotes; documento de execução Carnegie (CA 096, 098, 099, 100) | NÃO INICIADO / BLOQUEADO / PARCIAL | ENG / DONO |
| NOVO-UX-07 | Quadro compartilhado com comentários (Freeshop P2, "se houver demanda") | BLOQUEADO | DONO |
| NOVO-UX-08 | Prettier + `--check` no CI (plano-50 #06, descartado com registro) | NÃO INICIADO | DONO |
| NOVO-UX-09 | Higienizar swatches sem nome/duplicados na origem (UX_AUDIT F06) | BLOQUEADO (canônico) | DONO |
| NOVO-DOC-07 | Timer noturno 04:30 e hooks locais (`AUTOMACAO_LOCAL.md`) | BLOQUEADO (máquina do dono) | DONO |
| NOVO-GR-01 | Hashes no `requirements-graphify.txt` exigem ajustar `session-start.sh:73` | BLOQUEADO (decisão registrada) | DONO |

---

## 4. Divergências documento × código (consolidado)

| Documento | Afirma | Realidade | Evidência |
| --- | --- | --- | --- |
| `AGENTS.md` (Serviços › GitHub/CI) | `allowed_actions: all`; nunca `selected` | Repositório está em `selected` (API 20/11) | anexo 09 |
| `AGENTS.md:15,74`; `docs/agentes/contexto-agentes.md` | Contexto a cada 10 min | Cron horário | `contexto.yml:48-49` |
| `docs/agentes/vercel-deploy.md:12` | 2 crons | 3 crons | `vercel.json:6-9` |
| `docs/RUNBOOK_RELEASE.md:11,15-16,36-38` | Integração aplica migrations; rollback manual | `release.yml` aplica e faz rollback automático | `release.yml:79-103,289-319` |
| `docs/RUNBOOK_INCIDENTES.md:24-27,108-115` | 503 sem processar; alerta já dispara | Mede antes do 503; alerta exige webhook | `api/notifications.ts:662-672` |
| `docs/RUNBOOK_RESTORE_SITE.md:15`; `RUNBOOK_VERIFICACAO_DB.md:93-99` | 19 / 17 tabelas | 21 | migrations |
| `docs/RUNBOOK_PEDIDO_TITULAR.md:22,84-86` | 28/513 contratos; `20260923120000` | `plan(43)`; 608; `20261117030000` | pgTAP |
| `docs/RUNBOOK_ROTACAO_SEGREDOS.md:17-22` | 1 consumidor por segredo; `CRON_SECRET` sem redeploy | 3 crons leem `CRON_SECRET`; contradiz cutover | `api/*.ts` |
| `docs/RUNBOOK_REVISAO_MENSAL_BANCO.md:51` | Query de bloat | `last_autovacuum, last_autovacuum` | — |
| `docs/DATABASE_FUNCTION_CONTRACTS.md:43` | 500 para o provedor reentregar | Entrada permanentemente inválida reentrega em loop (doc alinhado ao bug) | `notification-events-*.ts:116,158` |
| `docs/DATABASE_FUNCTION_CONTRACTS.md:49,51,66-67,118-120` | Linhas de `retention.ts`; remoção manual do bucket | Linhas defasadas (#189); cron remove | `api/retention.ts:180-183` |
| `docs/MATRIZ_RISCO_CAMADA_TESTE.md:15,17,32,34-35` | 23 node/3 e2e; vazios; "até #199/#201 entrar" | 24/6; vazios fechados; PRs mergeadas | `ls e2e` |
| `docs/prod-readiness.md:57,72`; `AUTOMACAO_LOCAL.md:86` | 66 migrations; 14 workflows; domínio próprio ativo | 69; 15; canonical em `.vercel.app` | — |
| `docs/GUIA_DE_VOZ.md:12,17` | "Solicitar orçamento"; "radar" só em títulos; sem Gift Lovers | "Enviar briefing"/"Transformar em briefing"/"Ver minha curadoria"; "radar" em 5 ações (nova em `HomePage.tsx:231`); assinatura publicada | `QuotePage.tsx:494`; `Layout.tsx:211,215` |
| `docs/PLANO_CORRECOES_50_ETAPAS_20260913.md:100` | `noUncheckedIndexedAccess` adiada | Ativa | `tsconfig.app.json:11` |
| `docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260917.md:500` | Fase 3 fechada | Etapa 19 aberta | `:513` |
| `docs/PLANO_WORKFLOWS_100_ETAPAS_20260927.md:75` | 6 workflows | 15 | `.github/workflows` |
| `docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv` | 118 I / 100 P / 1 N / 11 E | Reconciliada em 22/11: 119 I / 100 P / 11 E; só LK10 sai de N para I — UX35/UX49/UX88 e GR25/31/34/37 continuam P por critério de aceite não medido | `MATRIZ_INDEX.md:21-38` | PF-109 |
| `docs/AUDITORIA_FUNCIONALIDADES_PENDENTES_20261011.md` | PR #94 e #88 abertas; "nenhum mockup após 09/09"; 77 fontes pequenas; PF-49/53/117 pendentes | #94 (27/10) e #88 (27/10) mergeadas; 16 PNGs (#103); 142; PF-49/117 fechados, PF-53 parcial | anexos 02, 05 |
| `docs/AUDITORIA_PENDENCIAS_ENG_VERIFICACAO_20261117.md` | PF-10 aberto; `e2e/` só 2 specs; 3 tags `backup/*` | #190; 6 specs; 0 tags | anexos 01, 04 |
| `analise-prs/funcionalidades.csv`, `analise-prs/regras-de-negocio.md`, `PENDENCIAS.md` | ver NOVO-DOC-08/09/10 | defasados | anexo 08 |
| `.github/CODEOWNERS:1-2` | Requer aprovação | 0 aprovações exigidas | API 20/11 |
| `src/pages/PrivacyPage.tsx:16-17` | Confirmação transacional; direitos de acesso/correção/eliminação; "cópia pelo WhatsApp" | Sem provedor; sem RPC self-service; template não é cópia | PF-15/17/30 |
| `src/pages/QuotePage.tsx:371,376,385` | Time analisa e entra em contato; recomendação sob medida | Depende de webhook remoto; sem back-office | PF-01/03/16 |
| `src/pages/CatalogPage.tsx:30,44,62` | Curadoria humana / iniciada pelo briefing / Curadoria Promo | Ranking determinístico só na página | PF-18 |
| `src/components/ProductCard.tsx:57`; `src/lib/campaignPresets.ts:98`; `QuotePage.tsx:467` | Personalize; "un."; "ficam salvos" | ver PF-19/20/21 | — |
| `src/lib/catalogFilters.ts:10-11`; `CatalogPage.tsx:62`; `HomePage.tsx:221` | "Em alta" / "Destaques da curadoria" / "Tendências" | Três nomes para dois conceitos; nenhum de uso real | PF-115 |
| `20261117030100_repair_incomplete_customer_data_erasure.sql` (cabeçalho) | Nada enfileira `request_kind='contact'` | `20261117010000` enfileira | NOVO-DB-02 |

---

## 5. Decisões que só o dono pode tomar (inalteradas desde 11/10, salvo nota)

| # | Decisão | Itens destravados | Nota de hoje |
| --- | --- | --- | --- |
| D1 | Destino do lead (CRM/canal interno) e quem responde | PF-01, 03, 04, 05, 06, 16, 25, NOVO-DB-01 | Código do webhook pronto; presença de `COMMERCIAL_TEAM_WEBHOOK_URL/_TOKEN` em produção NÃO VERIFICADA (Vercel inacessível); back-office inexistente |
| D2 | Ligar Resend e WhatsApp Cloud | PF-07, 08, 09, 13, 14, 15 | `RESEND_API_KEY` existe como secret do **GitHub** (sem uso em workflow); a ativação real depende das variáveis na **Vercel**, não lidas — NÃO VERIFICADO |
| D3 | Domínio oficial | PF-59, 60, NOVO-DOC-05 | `prod-readiness.md` já cita `www.promobrindes.com.br` |
| D4 | RPO/RTO e PITR | PF-86 | — |
| D5 | Segundo revisor de PR | PF-69, 70 | 25 últimas PRs com 0 aprovações |
| D6 | Resumo × cópia; exibição do checkbox de WhatsApp | PF-13, 15 | Texto do checkbox já corrigido (#160) |
| D7 | Ranking local × global ("Curadoria") | PF-18, 40, 50, 115 | — |
| D8 | Preview isolado | PF-89 | — |
| D9 | Conteúdo (PDFs, cases, fotos, dados por família) | PF-22, 46, 57, 58, 61, 63, 64, 127 | — |
| D10 | Cutover do JWT `site_api` | PF-73 | — |
| D11 | Promo Gifts: `mcp_kv_get`, `pendente_*`, recuo `v_products_public`, swatches | PF-76, 83, NOVO-UX-09 | 4 SQLs sem recibo de aplicação |
| D12 | Pesquisa com compradores; acessibilidade manual | PF-104, 105 | — |
| D13 (novo) | `allowed_actions` | PF-67 | **Resolvido em 20/11 10:36 UTC**: o valor `selected` fazia o Quality gate falhar na inicialização em todas as PRs (#211–#214, 12 `startup_failure` entre 00:05 e 10:32), bloqueando `validate`/`cross-browser`; restaurado para `all` + `sha_pinning_required: true`, como AGENTS.md exige. Resta ao dono decidir se quer um guard contra regressão |
| D14 (novo) | Aplicar o reparo retroativo `20261117030100` (destrutivo) | PF-31 | Snapshot indica aplicado; confirmar no projeto |
| D15 (novo) | Mockups [AV] para 8 etapas Carnegie ainda sem proposta visual | NOVO-CA-10..17, PF-37/38/39/41/48/60/116/118/119/121 | PRs #211–#213 mergeadas em 20/11 sem mockup aprovado versionado (corrigido em 01/12) |

---

## 6. Itens fechados desde 11/10 (não reabrir)

PF-10 (#190) · PF-27 (#183) · PF-31 código (#161) · PF-49 (#166/#170/#177/#182) · PF-66 e PF-67 (Settings, 16–17/11) · PF-77 (#165) · PF-80 (#185) · PF-85 (#184/#189) · PF-102 (#199) · PF-103 (#200/#201/#205) · PF-112 (#186/#191) · PF-117 (#88, 27/10) · PF-128 (#103) · FE 032/033 (#116) · GR09 (#198) · GR42 (#194) · WF25 (#188) · correção `retryOnAuth401` (#202) · diagnóstico da sonda no CI (#139).


### 6.1 Fechados depois de 20/11 (por esta sessão)

- NOVO-CA-41 · NOVO-CA-30 · NOVO-CA-34 · NOVO-CA-38 · NOVO-CA-35 · NOVO-FE-12 · NOVO-FE-13 — ver tabelas de 3.1.
- N-147 (validação por campo + resumo de erros) e N-148/N-149 (erros separados por campo, força da senha e recibo da troca) do `PLANO_UX_NAVEGACAO_200_ETAPAS`: implementados em `QuotePage.tsx`, `SetPasswordPage.tsx` e `CustomerAccountPage.tsx`, com testes `QuotePage.context.test.tsx` (CA 075) e `SetPasswordPage.test.tsx`.

---

## 7. Não verificado nesta auditoria

- Variáveis de ambiente de produção na Vercel (API recusou o token): `RESEND_API_KEY`, `SITE_EMAIL_FROM`, `WHATSAPP_*`, `RESEND_WEBHOOK_SECRET`, `WHATSAPP_APP_SECRET`, `COMMERCIAL_TEAM_WEBHOOK_URL/_TOKEN`, `OPERATIONS_ALERT_WEBHOOK_URL/_TOKEN`, `VITE_CUSTOMER_ADJUSTMENTS_ENABLED`, `VITE_QUOTE_DECISION_GROUPS_ENABLED`, `VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED`. Decide na prática PF-01, 06, 07, 08, 09, 14, 16, 25, 51, 88.
- Logs dos 3 crons na Vercel (saúde da fila após #190, entregas comerciais, retenção).
- Execução dos 4 SQL de `docs/sql/canonical-principal/` no banco canônico (PF-76) e permissões legadas (PF-83).
- Comportamento da Vercel ao trocar env var sem redeploy (PF-72/NOVO-RB-05).
- Ensaios humanos: autenticação real (PF-26), acessibilidade (PF-104), dispositivos (NOVO-FE-11), continuidade de campanhas (NOVO-FE-04).
- Testes não executados localmente; Graphify não usado para a varredura.
- Verificação adversarial dos 298 vereditos (um agente cético por item) não concluída por limite de uso do modelo.

---

## Próximos passos

1. **Ligar o aviso ao comercial de ponta a ponta** — o código de orçamento e contato está pronto e silencioso sem a URL; falta configurar `COMMERCIAL_TEAM_WEBHOOK_URL`/`_TOKEN` na Vercel (decisão D1: N8N→Bitrix), estender o alerta ao pedido de ajuste (NOVO-DB-01: CHECK `request_kind` + trigger em `quote_adjustment_requests`) e medir a ausência da URL (NOVO-PC-03) · `site-supabase/supabase/migrations`, `api/_lib/commercialTeamAlerts.ts`, Vercel env.
2. **Parar de prometer o que não acontece** — e-mail "Registrado para envio" vira "Indisponível" quando não há Resend (PF-14), checkbox de WhatsApp só aparece com canal ligado (PF-15), textos "Personalize este produto…" (PF-19), "51–200 un." (PF-20), "ficam salvos" (PF-21) e `PrivacyPage.tsx:16-17` corrigidos (PF-17) · `api/notifications.ts`, `src/pages/QuotePage.tsx`, `src/components/ProductCard.tsx`, `src/lib/campaignPresets.ts`, `src/lib/quoteDraft.ts`, `src/pages/PrivacyPage.tsx`.
3. **Realinhar documentação e configuração que mentem hoje** — `allowed_actions` de volta a `all` (D13), 6 runbooks (RELEASE, INCIDENTES, RESTORE, VERIFICACAO_DB, PEDIDO_TITULAR, ROTACAO: inclui `SITE_SUPABASE_DB_URL`), `AGENTS.md`/`contexto-agentes.md` (cron horário), `vercel-deploy.md` (3 crons), `MATRIZ_RISCO_CAMADA_TESTE.md`, `analise-prs/funcionalidades.csv` e `regras-de-negocio.md`, `.github/CODEOWNERS` · `docs/`, `.github/`, Settings do GitHub.

## Reverificação de 28/11/2026 — itens que o documento dava como pendentes e já estão entregues

Reverificação item a item no `main` = `87bf876`. Cada linha traz o comando reproduzível e a evidência. Os itens abaixo **saem da lista de pendência de engenharia**; o documento de 20/11 estava defasado porque a maior parte foi entregue entre 21 e 27/11 (PRs #211–#257).

| ID | Veredito em 20/11 | Estado medido em 28/11 | Evidência |
| --- | --- | --- | --- |
| PF-03 | NÃO INICIADO | **IMPLEMENTADO** | RPCs `list_site_quote_requests`, `get_site_quote_request`, `update_site_quote_status`, `reply_site_quote_adjustment`, `publish_site_quote_proposal` (`site-supabase/supabase/migrations/20261122030000_add_commercial_backoffice_rpcs.sql:124,242,345,416,506`); cliente `src/lib/commercialBackoffice.ts:42,55,61,80,95`; tela `src/pages/BackofficePage.tsx` na rota `/admin/orcamentos` (`src/App.tsx:128`) |
| PF-05 | NÃO INICIADO | **IMPLEMENTADO** | `proposal_published` é gravado pelo produtor em `20261122030000_add_commercial_backoffice_rpcs.sql:575`; contrato coberto em `src/lib/commercialBackofficeContract.test.ts:78,117` |
| PF-12 | NÃO INICIADO | **IMPLEMENTADO (os 4)** | `20261122050000_add_notification_suppression_and_reprocessing.sql`: supressão (`:674`), reprocessamento (`:433,:518`), re-vínculo (`reconcile_site_notification_provider_events`, `:327`) e purga de órfãos (`purge_site_notification_provider_events`, `:1004`) |
| PF-30 | NÃO INICIADO | **IMPLEMENTADO** | `export_my_data()` e `delete_my_data()` em `20261121110000_add_titular_lgpd_rights_rpcs.sql:136,301`; UI em `src/pages/CustomerAccountPage.tsx` (`CustomerDataSection`, exclusão com confirmação por e-mail) |
| PF-47 | NÃO INICIADO (`grep wa.me` = 0) | **IMPLEMENTADO** | `src/lib/whatsappContact.ts` + `buildDefaultWhatsAppHref` usado em `src/components/Layout.tsx:11` e `src/pages/ContactPage.tsx:6` |
| PF-87 | NÃO INICIADO (`grep watchdog` = 0) | **IMPLEMENTADO** | `api/cron-watchdog.ts` (85 linhas), `api/_lib/cronHeartbeats.ts`, migration `20261122040000_add_cron_heartbeat_and_watchdog.sql`, cron `*/30` em `vercel.json:10`, testes `tests/api/cron-watchdog.test.ts` e `site-supabase/supabase/tests/database/cron_heartbeat.test.sql` |
| PF-125 | NÃO INICIADO | **IMPLEMENTADO** | `CustomerDataSection` em `src/pages/CustomerAccountPage.tsx:103-145` (perfil editável, exportação, exclusão) |

### Como o erro foi possível

O método de 20/11 aceitava busca negativa (`grep ... = 0`) como prova de ausência. As linhas PF-03, PF-05, PF-12, PF-47 e PF-87 foram reprovadas por nomes de símbolo que simplesmente não são os usados no código real (`publish_proposal` em vez de `publish_site_quote_proposal`, `heartbeat|lastRunAt|watchdog` procurando no diretório errado, `wa.me` presente só no teste). **Regra para as próximas auditorias**: busca negativa não fecha item; só fecha com o caminho de código da ponta (rota → componente → função → RPC/migration) ou com a medição no banco.

### Correção de 29/11 (fatia 14): esta tabela de 28/11 marcou IMPLEMENTADO 3 itens que não estão

A tabela acima trocou "código existe" por "funciona de ponta a ponta", que é exatamente o erro que a regra acima tenta prevenir — só que do lado contrário (positivo em vez de negativo):

- **PF-03 e PF-05** (ferramenta de back-office e evento `proposal_published`): o código e as RPCs existem e **já estão aplicados no banco isolado** (confirmado no ledger da branch `contexto`), mas `site_private.commercial_operators` nasce vazia e não tem nenhum insert de produção (só em pgTAP) — sem pelo menos 1 linha nela, `assert_site_operator()` recusa com `42501` e nenhuma RPC comercial funciona. O próprio `BackofficePage.tsx:828` já avisa isso ao usuário. Estado correto: **PARCIAL-VALIDAÇÃO**, não IMPLEMENTADO.
- **PF-125** (preferências e exclusão na conta): perfil editável, exportação e exclusão existem (`CustomerAccountPage.tsx:103-145`), mas "preferências" (canal de contato, opt-in/opt-out) não existe em nenhum lugar do código. Estado correto: **PARCIAL**, não IMPLEMENTADO.

Os dois agentes (resultado inicial e contraprova cética) confirmaram esses três achados de forma independente. A tabela acima não foi reescrita — fica como registro do que a rodada de 28/11 concluiu — mas deixa de ser a fonte do estado atual; o placar do §1 e o anexo 10 (seção A) já refletem a correção.

### O que continua realmente pendente de engenharia

| ID | Pendência | Por que não fecha agora |
| --- | --- | --- |
| PF-38, PF-39, PF-41 | PRs #211, #212, #213 — **mergeadas em 20/11** (corrigido em 01/12; a linha dizia "abertas") | O código está na `main`; falta só o DONO registrar a aprovação visual em `docs/aprovacoes-visuais/REGISTRO.md`, que não cita nenhuma das três |
| PF-68 | `environment:` nos jobs | Toca `.github/workflows/` — regra 8 |
| PF-93 | Ensaio do rollback automático | Toca `release.yml` — regra 8 |
| PF-95 | Pipeline sem duplicação | Toca `quality.yml` — regra 8 |
| PF-99 | Tags de release | Decisão de versionamento do DONO |
| PF-113 | Decompor `styles.css` (6.874 linhas) e `QuotePage` (619) | Refatoração ampla com risco de regressão visual; exige aval |
| PF-121 | Comparação salva e compartilhável | Backlog de produto; a comparação local já persiste (`useCatalogPageState.ts:172`) |
| PF-124 | Anexos no detalhe do orçamento (portal) | Exige DDL — regra 8 |
| PF-90 | Lembrete recorrente da revisão mensal do banco | Falta o agendamento; não bloqueia negócio |
| PF-107 | Conhecimento técnico no grafo | Depende de decisão de escopo do DONO |

### O que está pronto e só depende de credencial ou conteúdío

PF-01/07/08/09/14 (entrega de e-mail e WhatsApp), UX68, UX69 e LK45 — código, outbox, callbacks e recuperação prontos; falta `RESEND_API_KEY`, `SITE_EMAIL_FROM`, `WHATSAPP_*` e `COMMERCIAL_TEAM_WEBHOOK_URL`/`_TOKEN` nos ambientes da Vercel.

## Reverificação de 29/11/2026 — leva completa contra HEAD `3a436b1`

Releitura de tudo que a leva de 20/11 (e a varredura complementar que a sucedeu) tinha catalogado como pendente, divergente ou não verificado, mais os dois planos novos de 190 e 200 etapas criados em 22/11 (nunca auditados) e 14 varreduras transversais de código. Cada conclusão passou por um segundo agente tentando refutá-la. **Esta seção e os anexos 10 a 13 substituem a seção "Reverificação de 28/11/2026" acima como fonte do estado atual.**

### a) PF-xx: todos os 112 pendentes reverificados; 33 itens mudaram de estado (inclui a correção da fatia 14)

A tabela do §1 já reflete o resultado, incluindo a fatia 14 (29/11), que fechou os 22 últimos PF-xx represados por falha de agente e corrigiu 5 vereditos herdados errados da nota de 28/11. Resumo das mudanças mais relevantes (evidência completa no [anexo 10](audits/planejado-x-implementado-20261120/10-reverificacao-29-11-pf-novo.md), seções A e C):
- **Fecharam de verdade (NÃO INICIADO/PARCIAL/DIVERGÊNCIA → IMPLEMENTADO):** PF-11, 19, 20, 21, 24, 75, 82.
- **Avançaram (NÃO INICIADO → PARCIAL ou PARCIAL-VALIDAÇÃO):** PF-12, 30, 34, 37, 38, 39, 40, 41, 45, 47, 54, 55, 56, 60, 87, 90, 95, 120.
- **Corrigidos pela fatia 14 — a rodada de 28/11/consolidação inicial de 29/11 tinha marcado IMPLEMENTADO sem ser:** PF-03 e PF-05 (código pronto e já aplicado no banco isolado, mas `commercial_operators` vazia em produção → **PARCIAL-VALIDAÇÃO**); PF-125 (falta "preferências" de contato → **PARCIAL**).
- **Rótulo errado desde a origem, sem relação com mudança de código, corrigido pela fatia 14:** PF-02 e PF-109 → **PARCIAL**.
- **Pioraram ou precisam de decisão nova (PARCIAL → BLOQUEADO, DIVERGÊNCIA → NÃO INICIADO):** PF-04 (fatia 14: não é "falta homologar", é "não existe operador comercial cadastrado" — decisão de pessoas do dono), PF-42 (telefone obrigatório vira decisão do dono, não só código), PF-81 (migration de revogação em produção, regra 8).

### b) Itens NOVO-xx, divergências e não-verificados de 20/11

- Dos **93 itens `NOVO-xx`** reverificados (de 108 catalogados), **3 resolveram** (IMPLEMENTADO ou OBSOLETO); os demais confirmam o estado de 20/11. `NOVO-PC-02` continua referenciado mas ausente das tabelas do §3.
- Das **389 divergências** documento×código catalogadas, **74 resolveram** (45 corrigidas, 29 obsoletas porque o documento-fonte foi superado) e **299 continuam confirmadas**.
- Dos **319 itens "NÃO VERIFICADO"**, **todos os 319 foram reprocessados** (lotes `nv-001` a `nv-017` em rodadas anteriores, `nv-018` a `nv-027` — 115 itens — na fatia 14 de 29/11, que fechou o lote represado por limite de uso): no total, cerca de 86 deixaram de ser NÃO VERIFICADO (resolvidos ou obsoletos) usando GitHub, o grafo e o snapshot do banco isolado; o restante continua sem acesso (painel da Vercel, Analytics, Search Console) — detalhe completo, item a item, no anexo 10, seção H.
- Os **26 achados dos críticos de completude** da verificação adversarial de 20/11 foram reverificados: 8 confirmam divergência, 8 confirmam não iniciado, os demais avançaram. Detalhe completo no anexo 10, seções D a G.
- **29 etapas de planos antigos (50/100 passos)** citadas só por código bruto (`CA`/`FE`/`GR`/`WF`+número, nunca convertidas em `NOVO-xx`) foram reverificadas — 24 continuam PARCIAL. O dono decide se formaliza cada uma ou arquiva os planos de origem, hoje superados pelos dois planos novos abaixo.

### c) Dois planos novos (22/11/2026), nunca auditados antes desta rodada

| Plano | Etapas | Cobertas | Placar das cobertas | Anexo |
| --- | ---: | ---: | --- | --- |
| Correções de contratos de API, 190 etapas (`PLANO_CORRECOES_190_ETAPAS_20261122.md`) | 190 | **190 (100%)** — E-001 a E-019 e E-077 a E-190 em rodada anterior, E-020 a E-076 (57 etapas) na fatia 14 de 29/11 | ver contagem final no anexo 11 (atualizada pela fatia 14) | [11](audits/planejado-x-implementado-20261120/11-plano-correcoes-190-etapas.md) |
| Navegação e fluidez, 200 etapas (`PLANO_UX_NAVEGACAO_200_ETAPAS_20261122.md`) | 200 | **200 (100%)** — N-001 a N-100 e N-121 a N-200 em rodada anterior/fatia 14; N-101 a N-120 (20 etapas) na fatia 15 de 29/11, que fechou uma lacuna descoberta só na consolidação da fatia 14 (uma rodada anterior afirmava erradamente ter coberto essas 20) | 186 NÃO INICIADO, 10 PARCIAL, 3 DIVERGÊNCIA, 1 NÃO VERIFICADO (ver anexo) | [12](audits/planejado-x-implementado-20261120/12-plano-navegacao-200-etapas.md) |

**Nenhum dos dois planos foi executado de fato**: praticamente todas as etapas cobertas estão NÃO INICIADO. **Os dois planos (190 e 200 etapas) agora têm cobertura completa (100%), sem nenhuma etapa pendente de reverificação.**

### d) 14 varreduras transversais de código e documentos antigos

329 achados nas 14 modalidades de código (flags/env, analytics, API/rotas, banco, testes, scripts, workflows, promessas de UI, TODOs, contratos/tipos, SEO, segurança, refs git, design/motion — todas cobertas) e 2.327 afirmações verificadas em 34 documentos antigos (REVISAO_*, RUNBOOK_*, anexos de pending-features-20261011, SQLs pendentes do canônico, `AGENTS.md`, inventários). Detalhe completo no [anexo 13](audits/planejado-x-implementado-20261120/13-varreduras-codigo-29-11.md). Sete documentos não foram cobertos nesta rodada (lista no topo do anexo 13).

Achados mais relevantes para o dono:
1. **Três workflows agendados desligados manualmente desde 16/11 sem registro** (`ci-health.yml`, `inventario-estado-semanal.yml`, `stale-branches.yml`) — os YAMLs continuam prometendo os crons; é mudança de workflow, regra 8.
2. **`contexto.yml` promete regerar o contexto a cada 10 min, mas o `cron:` roda de hora em hora** desde o commit `713ebe4` — `AGENTS.md` e `docs/agentes/contexto-agentes.md` não foram corrigidos.
3. **`README.md` truncado em 25 linhas desde o commit `a8000ad`** (27/09) — apagou ~90 linhas de comandos de verificação, política de `npm audit`, mapa Graphify e estrutura do repo.
4. **PF-42 (telefone obrigatório) e PF-81 (revogar funções com `service_role`/`site_api` em produção) virando BLOQUEADO/NÃO INICIADO** — os dois exigem decisão do dono (o segundo é DDL em produção, regra 8).
5. **Três dos quatro SQLs de `docs/sql/canonical-principal/` dados como "pendentes"** (revogação de `mcp_kv_get`, consolidação de policy, índices de FK) já estavam aplicados no canônico quando checados diretamente via MCP — só a remoção da extensão `pg_graphql` continua de fato pendente, bloqueada por decisão do dono. A pasta e o runbook do banco principal precisam ser atualizados para não tratar como aberto o que já foi corrigido (detalhe no anexo 13).
6. **Dois planos novos de 190 e 200 etapas, criados em 22/11, estão praticamente 100% não iniciados** nas partes cobertas — se o dono já investiu em criá-los, vale decidir prioridade antes que fiquem obsoletos como os planos de 50/100 etapas anteriores.
7. **A fatia 14 (29/11) corrigiu 5 vereditos que a nota de 28/11 tinha dado como IMPLEMENTADO sem estar**: PF-03, PF-05 (ferramenta comercial — código pronto e já aplicado no banco isolado, mas sem nenhum operador cadastrado em produção, logo não funciona) e PF-125 (preferências de contato ainda não existem). PF-04 piora de "completo" para **BLOQUEADO**: depende só do dono indicar quem é o operador comercial (dado, não código nem migration).
8. **Lacuna nova descoberta na consolidação, não no levantamento original, e já fechada**: o anexo 12 (plano de navegação, 200 etapas) afirmava ter coberto N-101 a N-120, mas a tabela não tinha essas 20 linhas — elas nunca tinham sido reverificadas em nenhuma rodada. A fatia 15 (29/11) fechou essa lacuna com contraprova cética completa: saldo de **19 NÃO INICIADO e 1 DIVERGÊNCIA** (N-104, indicador de seção ativa no menu de celular — a classe é aplicada mas não produz efeito visível perceptível). A auditoria não tem mais nenhuma lacuna conhecida de cobertura.
