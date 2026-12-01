# Reverificação planejado × implementado — `docs/RUNBOOK_BANCO_PRINCIPAL.md` (29/11/2026)

Base: `main` = `origin/main` = HEAD `3a436b1` (28/11/2026 — confirmado por
`git log --oneline -1 origin/main`). O diretório de trabalho local desta sessão tinha
commits adicionais não presentes em `origin/main` (artefatos de outras tarefas paralelas
do mesmo workflow); `git diff --stat 3a436b1..HEAD` nos arquivos usados como evidência
abaixo (`RUNBOOK_BANCO_PRINCIPAL.md`, `PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260917.md`,
`DATABASE_PUBLIC_CONTRACT.md`, `DATABASE_INVENTORY_PRINCIPAL.md`,
`AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md`, `package.json`, `.env.example`,
`src/lib/catalog.ts`, `api/_lib/catalogValidation.ts`, `api/_lib/publicProductPage.ts`,
`api/sitemap.ts`, `.github/workflows/catalog-contract.yml`,
`docs/sql/canonical-principal/`) não mostrou nenhuma diferença — a evidência abaixo vale
para `3a436b1` sem ressalva. Base da auditoria anterior citada como referência:
`docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md` (a9dab6d, 20/11) — usada só para
localizar `ref_anterior`, nunca como prova.

**Alerta de processo.** A PR **#259** (aberta, `claude/feat-pf01-alerta-ajuste-261128-1320`
→ `main`, mergeable) toca `docs/RUNBOOK_BANCO_PRINCIPAL.md`,
`docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260917.md` e adiciona em
`docs/sql/canonical-principal/`: `aplicado_etapa39_mcp_kv_vault.sql`,
`aplicado_etapa41_indices_fk_kit.sql`, `aplicado_etapa42_policy_system_settings.sql`. Por
regra do brief desta reverificação, código de PR aberta não conta como implementado — os
estados abaixo refletem o `HEAD` atual (`3a436b1`, `origin/main`), não o conteúdo dessa PR. Avise o dono:
#259 parece resolver (ou propor a resolução de) os achados de Etapa 39/41/42 descritos
neste runbook.

Escopo do banco canônico `doufsxqlfjyuvxuezpln`: Supabase management não foi chamado nesta
sessão (fora do escopo definido no brief) — os itens que exigem estado remoto estão
marcados **NÃO VERIFICADO**, nunca como falha do documento.

## Itens verificados

| # | Item | Fonte | Estado hoje | Quem destrava |
|---|------|-------|-------------|----------------|
| 1 | Escopo: banco canônico sem migrations/schema versionados neste repo | `RUNBOOK_BANCO_PRINCIPAL.md:3-10` | IMPLEMENTADO | — |
| 2 | Pré-condição: acesso só via MCP, sem CLI/connection string local | `RUNBOOK_BANCO_PRINCIPAL.md:14-16` | IMPLEMENTADO | — |
| 3 | Lacuna de fallback de acesso (ref. Etapa 4/20260917) | `RUNBOOK_BANCO_PRINCIPAL.md:17-19` | BLOQUEADO | DONO |
| 4 | Checagem de saúde: contagem de tabelas + baseline de advisors | `RUNBOOK_BANCO_PRINCIPAL.md:21-37` | NÃO VERIFICADO | ENG |
| 5 | Contrato público: views `v_site_products_public`/`v_products_public` | `RUNBOOK_BANCO_PRINCIPAL.md:39-50` | PARCIAL-VALIDAÇÃO | DONO |
| 6 | Fluxo de mudança de schema + inventário mínimo (ref. Etapa 43) | `RUNBOOK_BANCO_PRINCIPAL.md:52-65` | PARCIAL | ENG-REGRA8 |
| 7 | Achado ativo `mcp_kv_get` — revogação de grant e rotação de segredo | `RUNBOOK_BANCO_PRINCIPAL.md:76-78` | BLOQUEADO (PR aberta #259) | DONO |
| 8 | Escalonamento sem acesso de escrita a partir deste repo | `RUNBOOK_BANCO_PRINCIPAL.md:67-74` | IMPLEMENTADO | — |

### 1. Escopo sem migrations/schema versionados — IMPLEMENTADO

Repo só tem migrations para o projeto **isolado** (`xlzmclcjdncjfdrjxclt`) em
`site-supabase/supabase/migrations/`; nenhuma pasta versiona migrations do projeto
**canônico** `doufsxqlfjyuvxuezpln`. `.env.example:2` define
`VITE_SUPABASE_URL=https://doufsxqlfjyuvxuezpln.supabase.co`; o consumo é só por view
(`src/lib/catalog.ts:52-53`).

### 2. Pré-condição de acesso só via MCP — IMPLEMENTADO

`git ls-files` não lista `.env.local`; `.env.example` não tem connection string nem senha
para o projeto canônico, só a URL pública e `VITE_PRODUCT_CATALOG_RESOURCE`
(`.env.example:2,12`).

### 3. Lacuna de fallback de acesso (Etapa 4) — BLOQUEADO

A referência do runbook está correta: `docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260917.md:297-325`
descreve a Etapa 4 relatando ~40 gateways MCP mapeados sem nome óbvio para
`xlzmclcjdncjfdrjxclt`/`doufsxqlfjyuvxuezpln`; os 3 itens do checklist (linhas 313-320)
continuam `[ ]`. O que falta: criar o PAT de escopo mínimo e a tabela
projeto→gateway→dono — ação humana, nenhum commit recente a toca.

### 4. Checagem de saúde (contagem de tabelas + advisors) — NÃO VERIFICADO

Comando depende do MCP `SUPABASE - GESTÃO DE PRODUTOS` contra produção, fora do escopo
desta sessão (regra do brief: "Supabase management não está acessível → NÃO VERIFICADO").
O baseline citado (8 `ERROR`, 623 `WARN`) é de 17–20/09/2026 (Etapas 39/40 do plano) e não
foi reconfirmado desde então.

**Nota de divergência interna ao próprio runbook:** o passo 1 resume o advisor de
performance como "1 WARN" (`multiple_permissive_policies`, Etapa 42), mas o mesmo plano de
20260917 registra outro achado de performance não citado aqui —
`unindexed_foreign_keys`, 4 FKs (Etapa 41, `docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260917.md:935-963`).
O baseline do passo 1 está incompleto; uma comparação futura contra esse baseline
subestimaria o advisor de performance.

### 5. Contrato público (views) — PARCIAL-VALIDAÇÃO

Código consome as duas views: `src/lib/catalog.ts:52-53`,
`api/_lib/catalogValidation.ts:80`, `api/_lib/publicProductPage.ts:52-96`,
`api/sitemap.ts:64-148`. Validação automática diária existe:
`.github/workflows/catalog-contract.yml` (`cron: '30 7 * * *'`) sonda
`v_site_products_public`; `docs/DATABASE_PUBLIC_CONTRACT.md:27-40` documenta as 36 colunas e
grants esperados. Falta confirmar ao vivo `table_type='VIEW'` para as duas no
`information_schema` (fora do escopo remoto desta sessão) e decidir a remoção do recuo
para `v_products_public` — ainda presente no código (`PF-83`, classificado como BLOQUEADO
em 20/11, sem mudança desde então).

### 6. Fluxo de mudança de schema + inventário mínimo (Etapa 43) — PARCIAL

`docs/sql/canonical-principal/` existe, mas hoje só guarda SQLs de correção pendente
(`URGENTE_revogar_mcp_kv_get.sql`, `pendente_dropar_pg_graphql.sql`,
`pendente_indices_fk_kit.sql`, `pendente_consolidar_policy_system_settings.sql`) — não o
dump de schema somente-leitura que o passo 3 do runbook trata como "o registro local" a
manter atualizado. `package.json:56` só tem `db:site:schema-doc`; não existe
`db:principal:schema-doc` equivalente. `docs/DATABASE_INVENTORY_PRINCIPAL.md` existe (397
tabelas, RLS, linhas estimadas) mas é inventário de tabelas, não schema completo
(colunas/tipos/FKs), como o próprio cabeçalho do arquivo admite.

### 7. Achado ativo `mcp_kv_get` — BLOQUEADO (PR aberta #259)

No `HEAD` auditado, o SQL de revogação (`docs/sql/canonical-principal/URGENTE_revogar_mcp_kv_get.sql`)
segue com esse nome, sem evidência de aplicação em produção;
`docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:186` classifica `PF-76` como
"BLOQUEADO — Sem recibo" em 20/11, e nenhum dos 45 commits `a9dab6d..3a436b1` (#211–#258,
a mesma janela descrita no `BRIEF2.md` desta sessão) toca o tema (`git log --oneline
a9dab6d..3a436b1 -S'mcp_kv'` sem resultado). A
PR aberta **#259** adiciona `aplicado_etapa39_mcp_kv_vault.sql` — por regra desta
reverificação, isso não conta como implementado até o merge; o dono deve revisar e
decidir sobre essa PR com urgência, dado o risco de segredo exposto.

### 8. Escalonamento sem acesso de escrita — IMPLEMENTADO

Nenhum MCP/CLI de escrita para `doufsxqlfjyuvxuezpln` é usado por este repo (mesma
evidência do item 1). `docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260917.md:1066-1086`
(Etapa 45) fecha formalmente a criação deste runbook com o mesmo escopo aqui descrito.

## Divergências

- **Baseline de performance incompleto no passo 1.** O runbook cita só 1 `WARN` de
  performance (Etapa 42) e omite o achado de Etapa 41 (4 FKs sem índice) do mesmo plano
  que ele próprio referencia — não é uma afirmação falsa, mas é uma lacuna de atualização
  dentro do documento.

## Não verificado (acesso remoto fora do escopo desta sessão)

- Contagem atual de tabelas (397) e baseline de advisors (8 `ERROR`/623 `WARN`) do projeto
  `doufsxqlfjyuvxuezpln` — exige MCP Supabase management.
- `table_type='VIEW'` atual de `v_site_products_public` e `v_products_public` no
  `information_schema` — mesma limitação.
- Se as correções pendentes (Etapas 39/41/42) foram de fato aplicadas em produção — sem
  acesso remoto nesta sessão; a PR #259 sugere que sim, mas está aberta, não mergeada.

## Referências à auditoria anterior (`docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md`)

- Item 5 (contrato público) ↔ `PF-83` (linha 193): "Remover recuo `v_products_public`" —
  BLOQUEADO em 20/11, ainda presente hoje.
- Item 7 (`mcp_kv_get`) ↔ `PF-76` (linha 186): "Revogar `mcp_kv_get` no canônico" —
  BLOQUEADO em 20/11, ainda BLOQUEADO hoje (com PR aberta tentando resolver).

---
Gerado por reverificação automatizada de agente de IA, seguindo
`docs/agentes/texto-mestre-adm01-debug.md` (regras de evidência do `BRIEF2.md` da sessão).
Não é prova por si — releia o código antes de aceitar qualquer afirmação aqui.
