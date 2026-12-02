# Supabase exclusivo do Site Promo Brindes

## Decisão arquitetural

O catálogo continua sendo lido do projeto canônico `doufsxqlfjyuvxuezpln`. Leads, briefings, itens selecionados, recibos de consentimento, rate limit e auditoria de notificações pertencem a um **segundo projeto Supabase**. Não há FK entre projetos: cada item de orçamento guarda o ID canônico e um snapshot dos campos apresentados ao visitante.

A migration deste diretório nunca deve ser aplicada ao banco canônico. Há duas barreiras adicionais:

1. `scripts/validate-site-supabase-target.mjs` bloqueia o project ref canônico antes do dry-run;
2. a API rejeita em runtime `SITE_SUPABASE_URL` quando ela aponta para o projeto canônico.

## O que já está pronto

- Projeto isolado de produção `xlzmclcjdncjfdrjxclt`, sem compartilhamento de tabelas com o catálogo;
- Migration isolada em `site-supabase/supabase/migrations`;
- tabelas privadas, RLS ativo e nenhum grant para `anon` ou `authenticated`;
- RPCs transacionais `create_site_quote_request` e `create_site_contact_request`;
- idempotência por `clientRequestId` + hash do conteúdo;
- rate limit atômico por hash HMAC do IP — o IP bruto não é persistido;
- endpoints Vercel `/api/quote-requests` e `/api/contact-requests`;
- validação de origem, método, tipo, tamanho e conteúdo;
- tabela de auditoria preparada para e-mail/WhatsApp. Nenhum WhatsApp deve ser disparado sem opt-in específico.
- Área do Cliente preparada no código com Auth, titularidade por `auth.uid()`, histórico, linha do tempo e propostas em bucket privado;
- migration `20260909180000_create_customer_quote_portal.sql`, que deve ser aplicada somente ao projeto isolado antes de ativar o acesso em produção.

## Estado de produção

As migrations `20260908230000_create_site_lead_storage.sql`, `20260909103000_lock_down_rls_event_trigger.sql` e `20260909180000_create_customer_quote_portal.sql` foram aplicadas no projeto exclusivo após aprovação do proprietário. As duas primeiras tiveram somente os identificadores históricos normalizados de 8 para 14 dígitos em 15/09/2026, sem reaplicação do SQL. Reconciliação confirmada em 16/09/2026 por `SUPABASE_WORKDIR=site-supabase npx supabase@latest migration list`: **naquela data** as 18 versões então existentes batiam entre local e remoto (nenhuma com o formato antigo), e `db push --dry-run` reportava o remoto atualizado. Quantas migrations o repositório tem hoje se conta com `ls site-supabase/supabase/migrations | wc -l` (o número gravado aqui envelhecia a cada migration nova); esta frase é o registro de 16/09/2026, não uma afirmação sobre o estado atual do remoto — para conferir hoje, rode `npm run db:site:dry-run`, que é o que o `release.yml` exige antes de promover. As variáveis server-side, endpoints relativos e configurações públicas da Área do Cliente estão configurados na Vercel; os formulários estão ativos em <https://promo-brindes-v1.vercel.app>.

A validação remota confirmou saúde dos serviços, ledger de migrations reconciliado, lint de schema sem erros, negação de acesso anônimo, bloqueio entre contas e persistência idempotente de contato e orçamento. O Auth usa a URL oficial, exige senha mínima de oito caracteres e preserva redirects preexistentes ao acrescentar os callbacks da Promo Brindes. O fluxo real de login, associação, listagem e detalhe passou na interface publicada; a conferência após a limpeza encontrou zero usuários, orçamentos ou rate limits sintéticos.

Em 22/09/2026, a migration `20260922210000_close_selection_and_asset_integrity_gaps.sql` foi aplicada exclusivamente ao projeto isolado após a guarda de destino e um dry-run que listou somente esse arquivo. O ledger local/remoto ficou alinhado até `20260922210000`, o lint remoto passou sem erros e o ensaio transacional de criar/ler/revogar uma seleção com fallback de cor passou com `ROLLBACK`, sem persistir dados sintéticos.

Ainda em 22/09/2026, `20260922220000_verify_briefing_asset_content.sql` foi aplicada no mesmo projeto isolado após dry-run exclusivo. O dry-run posterior retornou `upToDate: true`, o ledger ficou alinhado até `20260922220000`, o lint remoto passou e uma inspeção somente leitura do schema confirmou `verified_at`, RPCs, triggers e grants da verificação binária. O projeto canônico do Promo Gifts não foi acessado por essa aplicação.

## Reprovisionamento — somente em recuperação controlada

As etapas abaixo são um runbook de contingência. Não as execute no projeto canônico nem reaplique migrations já presentes no ledger remoto.

1. Crie um projeto novo em <https://supabase.com/dashboard/new>. Use um nome inequívoco, por exemplo `site-promo-brindes-prod`, e prefira a mesma região operacional do site.
2. Guarde o novo `project ref` e a senha do banco. Confirme visualmente que o ref **não** é `doufsxqlfjyuvxuezpln`.
3. Gere/obtenha uma **secret key** `sb_secret_...` no painel do projeto novo. Ela vai somente para as variáveis server-side da Vercel; nunca deve ser enviada por chat, commitada ou prefixada com `VITE_`.
4. Faça login e vincule este workdir isolado:

```bash
npx supabase@latest login
SUPABASE_WORKDIR=site-supabase npx supabase@latest link --project-ref NOVO_PROJECT_REF
npm run db:site:guard
```

5. Revise primeiro o dry-run:

```bash
npm run db:site:dry-run
```

6. Somente após conferir o destino exibido e aprovar a saída, aplique:

```bash
SUPABASE_WORKDIR=site-supabase npx supabase@latest db push
```

Nunca use `db reset --linked`: esse comando é destrutivo em banco remoto.

## Variáveis da Vercel

Configure como secrets no ambiente de produção:

```dotenv
SITE_SUPABASE_URL=https://NOVO_PROJECT_REF.supabase.co
SITE_SUPABASE_SECRET_KEY=sb_secret_...
SITE_REQUEST_HASH_SALT=valor_aleatorio_de_32_ou_mais_caracteres
SITE_PUBLIC_ORIGIN=https://promo-brindes-v1.vercel.app
```

Depois configure as duas variáveis públicas de rota e faça um novo build:

```dotenv
VITE_QUOTE_REQUEST_ENDPOINT=/api/quote-requests
VITE_CONTACT_REQUEST_ENDPOINT=/api/contact-requests
```

Para a Área do Cliente, use a URL e a **publishable key** do mesmo Supabase isolado. Essas variáveis vão ao navegador por definição; nunca coloque uma `sb_secret_...` em variável `VITE_`:

```dotenv
VITE_SITE_SUPABASE_URL=https://xlzmclcjdncjfdrjxclt.supabase.co
VITE_SITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

No Supabase Auth, configure a Site URL de produção e permita os redirects exatos:

```text
https://promo-brindes-v1.vercel.app/auth/confirm
https://promo-brindes-v1.vercel.app/definir-senha
```

O cadastro deve exigir confirmação de e-mail. Não desative essa verificação: ela é a condição usada por `claim_my_quote_requests()` para associar solicitações anteriores à conta correta.

Enquanto essas duas variáveis estiverem vazias, os formulários mantêm o fallback por e-mail; isso é útil apenas em desenvolvimento ou recuperação. Em produção elas devem apontar para as rotas relativas acima.

## Validação pós-deploy

1. Envie um contato e um orçamento de teste.
2. Confirme protocolo na interface e linhas em `site_private.contact_requests` / `site_private.quote_requests`.
3. Repita exatamente o mesmo request com a mesma chave e confirme `duplicate: true`, sem itens duplicados.
4. Troque o corpo mantendo a chave e confirme HTTP 409.
5. Confirme que `anon` e `authenticated` não conseguem consultar nem inserir nas tabelas.
6. Confirme que o catálogo público continua consultando exclusivamente `doufsxqlfjyuvxuezpln`.
7. Crie duas contas de teste com e-mails diferentes e confirme que nenhuma delas acessa o orçamento da outra, mesmo conhecendo o UUID.
8. Confirme que uma conta sem e-mail verificado não reivindica histórico.
9. Publique um PDF sintético no bucket privado `customer-proposals`, associe-o a uma solicitação e confirme URL assinada com expiração de 60 segundos.
10. Confirme que `/minha-conta`, detalhes e callback de autenticação enviam `noindex` e não registram e-mail/protocolo nos eventos analíticos.

Depois de um teste sintético, remova somente os registros criados pelo identificador do teste e confirme contagem zero. Nunca faça limpeza ampla por data, domínio de e-mail ou `TRUNCATE`.

As secret keys modernas bypassam RLS e, por isso, ficam exclusivamente nas Functions server-side. A política de menor privilégio é reforçada mantendo as tabelas no schema `site_private`, fora dos schemas expostos pela Data API.

O acesso às RPCs públicas tem **dois regimes**, e não um só:

- **RPCs de servidor** (lead, notificação, retenção, seleção compartilhada): revogadas de `public`/`anon`/`authenticated` e concedidas a `site_api` e `service_role` — alcançáveis apenas pelas Functions. Exemplo: `purge_site_admin_audit_logs` (`20260923120000_audit_security_reliability_hardening.sql:603-604`).
- **RPCs da Área do Cliente**: `security definer` e concedidas a `authenticated`, porque o titular precisa chamá-las com o próprio token. O isolamento não vem do grant, vem de `auth.uid()` dentro da função. Exemplos: `claim_my_quote_requests`, `get_my_quote_requests`, `get_my_quote_request`, `get_my_proposal_document` (`20260909180000_create_customer_quote_portal.sql:389-392`) e `request_my_quote_adjustment` (`20260910130000_customer_adjustments_and_preferences.sql:110`).

Logo: **não é verdade** que todas usem `security invoker`, nem que todas sejam concedidas somente a `service_role`. Antes de concluir que uma RPC é inalcançável pelo visitante autenticado, confira o `grant` e o `security` da definição vigente dela.
