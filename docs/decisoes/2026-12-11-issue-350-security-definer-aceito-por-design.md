# 2026-12-11 — Issue #350: Security Advisor WARN em 37 funções SECURITY DEFINER (aceito por design)

## Contexto

O Supabase Security Advisor reporta 37 achados `WARN` do lint
`authenticated_security_definer_function_executable`: funções `SECURITY DEFINER` no
schema `public`, com `EXECUTE` concedido à role `authenticated`. Esse lint dispara para
**qualquer** função `SECURITY DEFINER` chamável por `authenticated`, independente de a
função já validar autorização internamente — é um alerta "isso pode ser intencional,
confirme", não uma prova de vulnerabilidade.

## Metodologia

Para não fechar a issue sem evidência, extraí a última definição (`CREATE OR REPLACE
FUNCTION`, em ordem cronológica das migrations aplicadas) de cada uma das 37 funções
citadas no corpo da issue, direto de `site-supabase/supabase/migrations/*.sql`, e
inspecionei o corpo de cada uma em busca do mecanismo de autorização interno.

## Resultado — duas famílias, ambas com checagem de autorização obrigatória antes de
## qualquer leitura/escrita de dado de terceiro

**29 funções `my_*` (autosserviço do titular/cliente)** — ex.: `get_my_quote_request`,
`delete_my_data`, `export_my_data`, `save_my_selection`, `attach_my_briefing_assets_to_quote`.
Todas usam `auth.uid()` diretamente (ou um helper que o faz, como
`site_private.current_titular_verified_email()`, que levanta `verified_email_required`
42501 se o e-mail do titular não estiver verificado) para escopar a consulta/mutação ao
próprio usuário autenticado. Sem `auth.uid()` válido e dono do recurso, a função não
encontra linha (`not_found`) ou levanta `authentication_required`/`verified_email_required`
(42501) antes de tocar dado de terceiro.

**8 funções `site_*` (back-office/operador)** — `cancel_site_notification_backlog`,
`get_site_notification_delivery_report`, `get_site_quote_request`,
`list_site_contact_requests`, `list_site_quote_requests`,
`lookup_site_notification_suppression`, `publish_site_quote_proposal`,
`reprocess_site_notification_deliveries`. Todas chamam
`site_private.assert_site_operator()` como a **primeira instrução do corpo** (dentro do
bloco `declare`, antes de qualquer outra linha executar). Essa função:
1. Levanta `authentication_required` (42501) se `auth.uid()` for nulo;
2. Consulta `site_private.commercial_operators` por `user_id = auth.uid() and is_active`;
3. Levanta `not_a_site_operator` (42501) se o usuário autenticado não for um operador
   comercial ativo.

Ou seja: um cliente comum autenticado (não operador) que tentasse chamar
`list_site_quote_requests()` diretamente via RPC recebe 42501 antes de qualquer SELECT
rodar — não há vazamento de dado de outro cliente nem oráculo de existência.

Todas as 37 funções também usam `set search_path = ''` (ou schema explícito),
eliminando o outro vetor clássico de `SECURITY DEFINER` (search_path hijacking).

## Por que não converter para `SECURITY INVOKER`

O projeto já tem o padrão oposto documentado e aplicado deliberadamente onde faz sentido:
a migration `20260916160000_add_site_api_role.sql` criou a role `site_api` com 13 RPCs
`SECURITY INVOKER` + grants diretos de tabela, justamente para o caso de uso de uma role
de serviço com privilégio mínimo chamada pelo backend (Vercel Functions com chave de
serviço). Para as 37 funções desta issue, o cenário é diferente: são chamadas
**diretamente do navegador** via `supabase-js` com o JWT do usuário logado (role
`authenticated`), que não tem grants diretos de tabela nem políticas RLS equivalentes —
o contrato de autorização inteiro vive dentro da função (`auth.uid()` + tabelas
`commercial_operators`/verificação de titular). Mudar essas 37 para `SECURITY INVOKER`
sem antes recriar, política por política, a mesma lógica de autorização em RLS
quebraria toda a Área do Cliente e o back-office comercial (regressão garantida, exatamente
o que a regra de "zero regressão" proíbe) — e seria uma mudança de arquitetura de grande
porte, fora do escopo de uma correção aditiva.

## Decisão

Aceitar os 37 achados do Security Advisor como **falso-positivo esperado** para este
padrão de arquitetura (RPC-facade com autorização interna via `auth.uid()` /
`assert_site_operator()`), com a evidência acima documentada. Nenhuma migration de
código é necessária — não há bug a corrigir. Issue #350 fechada referenciando este
documento.

## Verificação

- 37/37 definições extraídas das migrations aplicadas em produção (confirmadas pelo
  release `c182b713`, que já passou pelo ledger do projeto isolado).
- 29/37 (`my_*`) confirmadas com `auth.uid()` direto no corpo.
- 8/37 (`site_*`) confirmadas com `site_private.assert_site_operator()` como primeira
  instrução — por sua vez lida com `auth.uid()` contra `commercial_operators.is_active`.
- 37/37 com `set search_path = ''`.
- Nenhuma das 37 encontrada sem mecanismo de autorização interno.
