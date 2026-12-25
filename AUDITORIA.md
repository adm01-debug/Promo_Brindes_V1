# Auditoria técnica: Promo Brindes V1

Data: 25/12/2026 · Commit auditado: `e07b82e3` (`main`) · Somente leitura: nada foi corrigido, só este arquivo mudou.
Substitui a auditoria de 24/09/2026 ([versão anterior](https://github.com/adm01-debug/Promo_Brindes_V1/blob/e07b82e3393e7cf854a924cbcb789eb3a0db5cb4/AUDITORIA.md)); a situação dos 22 achados dela está na seção 7.

**Nota geral: 6,4 de 10** (ponderada). A auditoria de setembro não dava nota, então não há comparação.

**Em uma frase:** a construção é melhor que a operação. O banco, as permissões e os testes estão acima da média; o caminho "cliente pede, vendedor atende" tem furos em produção, e quando algo para ninguém é avisado.

**As três lacunas mais graves**

1. **O pedido pode se perder ou se duplicar.** Repetir o envio depois de uma queda de internet cria um segundo pedido (DAD-01); com o catálogo fora do ar o pedido não é salvo (BIZ-03); e o e-mail que chega ao time vem sem prazo, observação nem mensagem, sem ninguém cadastrado para abrir o resto (BIZ-01).
2. **O site pode parar sem ninguém saber.** Em 24/12 ele ficou cerca de seis horas fora do ar e cinco publicações foram bloqueadas; os vigias ficaram verdes (OPE-01, CICD-01, OBS-01).
3. **Não há prova de que dá para recuperar os dados.** A restauração nunca foi ensaiada e os arquivos dos clientes não têm cópia (BAN-01, INF-01).

**Como ler:** notas de 0 a 10; prioridade P1 (fazer já), P2 (próximo mês), P3 (quando der); esforço P (até 1 dia), M (até 1 semana), G (mais de 1 semana). O pedido original cita 22 dimensões e descreve 20; as 20 descritas foram auditadas.

**Uma omissão proposital:** o achado SEG-01 aparece sem a rota e a forma de provocá-lo, porque este repositório é público e a falha ainda está no ar. O detalhe foi entregue ao dono e entra aqui quando a correção subir. O resto está completo. Nenhum segredo e nenhum dado pessoal constam neste documento.

---

## 1. Inventário do sistema (Fase 0)

| Item | Situação em 25/12/2026 |
|---|---|
| O que é | Vitrine B2B de brindes: catálogo público, seleção, kits e pedido de orçamento. Sem preço de venda e sem checkout |
| Endereço | `promo-brindes-v1.vercel.app` (único; sem domínio próprio) |
| Stack | React 19, Vite, TypeScript, React Router 7, Zod 4; funções Vercel em Node 24; PostgreSQL 17.6 no Supabase |
| Tamanho | 1.855 arquivos versionados. `src` 72,5 mil linhas, `api` 9,4 mil, `shared` 5,1 mil, banco 29,5 mil, scripts 27,4 mil, `tests` 24 mil, `e2e` 8,1 mil |
| API | 27 rotas em `api/`, 40 reescritas de endereço, 2 rotinas agendadas na Vercel e 3 no GitHub Actions |
| Banco do site | Projeto isolado `xlzmclcjdncjfdrjxclt`: 33 tabelas, 285 colunas, 149 funções, 55 gatilhos, 98 índices, 15,3 MB, 2 áreas de arquivos, 1 usuário |
| Banco do catálogo | Projeto do Promo Gifts, só leitura: 8.147 produtos ativos (contados na tela) |
| Testes | 3.074 casos de tela e lógica, 920 de API, 431 de navegador (execução do CI de 25/12); 1.634 asserções de banco |
| Automação | 22 workflows, 4 checks obrigatórios (`validate`, `cross-browser`, `Migrations and pgTAP`, `Build structural Graphify map`) |
| Ritmo | 568 PRs mescladas desde 08/09; 2 abertas (785 e 787); 5 issues abertas |
| Integrações ativas | Resend (e-mail), BrasilAPI (CNPJ), Vercel Analytics |
| Integrações desligadas | WhatsApp, IA (Fator X), webhooks de entrega, alerta operacional |
| Sem ligação com | n8n e Bitrix24 (nenhuma chamada no código) |
| Movimento | Cerca de 85 visitantes em 30 dias (soma por dia); nenhum orçamento enviado no período, segundo o Analytics e as chamadas da API |
| Dependências | 13 de produção; 0 alertas do Dependabot |

**Caminho dos dados**

```mermaid
flowchart LR
  V[Visitante] --> S[Site React]
  S --> C[(Catálogo: Promo Gifts, só leitura)]
  S --> A[27 rotas em api/]
  A --> C
  A --> B[(Banco do site: 33 tabelas privadas)]
  B --> F[Fila de avisos]
  F --> R[Resend: cliente e time]
  G[GitHub Actions: 3 rotinas] --> A
  W[Vercel: 2 rotinas] --> A
  O[Back-office: 0 operadores] -.-> B
```

**O que foi medido ao vivo e o que foi deduzido do código**

| Medido ao vivo em 25/12 | Resultado |
|---|---|
| Produção igual à `main` | Sim, `e07b82e3`, publicada às 05:56 UTC. Plano da conta: Pro |
| `/escolher` e `/ideia`, que estão no rodapé | Abrem a tela "404" |
| `/api/sector-demand` | 403 `origin_not_allowed` (SEG-07) |
| `/api/cnpj.test` | 500, prova de que o arquivo de teste foi publicado (CICD-05) |
| `/api/health` | 200 |
| Cabeçalhos de segurança | Presentes: CSP, HSTS, X-Frame-Options, nosniff, Permissions-Policy |
| Catálogo | Abre com 8.147 produtos |
| Parada de 24/12 | 503 às 21:23 UTC; rotinas de volta às 03:38 UTC; 5 publicações bloqueadas |
| Erros de 7 dias | 138 fichas de produto com 503, 19 respostas 503 do vigia, 9 falhas do sitemap |
| Tempos de resposta, funil, variáveis (só nomes), alertas do GitHub | Ver dimensões 10, 14 e 16 |

O banco vivo foi lido pelo retrato automático de 25/12 08:17 UTC (branch `contexto`), não por consulta direta. O que diz "simulado" foi executado em memória com as funções reais do repositório, sem tocar na produção. O resto é leitura de código, com arquivo e linha.

Abreviações nas dimensões 4 e 6: `MIG/` é `site-supabase/supabase/migrations/`; `FN/` é o corpo da função no banco vivo e `TB/` a ficha da tabela, os dois na branch `contexto`, em `docs/contexto/supabase/`.

---

## 2. Análise por dimensão

### 1. Arquitetura: 7,0/10 (peso 2)

**Por que essa nota.** A separação é real e verificável: páginas e componentes não falam com o Supabase (0 chamadas de `.rpc(`/`createClient` fora de `src/lib`), o banco do site e o catálogo têm clientes próprios e travados por projeto, e a API só chama RPC com nome conferido pelo contrato gerado. Não é maior porque a chave que liga uma tela não governa quem anuncia a tela: menu, rodapé, mapa do site e sitemap divulgam três páginas desligadas em produção. Também não é maior porque a "chamada única de RPC" tem 7 desvios em 4 arquivos que o teste de arquitetura não vigia. Não é menor porque só existe 1 ciclo real de import em 1.046 arquivos, há testes de fronteira e decisões registradas.

**Evidências**
- ✅ Acesso a dados só em `src/lib`: `git grep -nE "createClient\(|\.rpc\(|storage\.from" -- src` não acha nada em `src/pages`, `src/components` ou `src/context`.
- ✅ Dois bancos isolados por código: `src/lib/siteSupabaseConfig.ts:1-27` recusa o banco do catálogo e, em Preview, o de produção; a API repete a trava (`api/_lib/siteDatabase.ts:7-8`).
- ✅ Contrato do banco vira tipo: `api/_lib/siteRpcContract.ts:14` só aceita nome de RPC existente; o drift do arquivo gerado reprova o CI (`.github/workflows/database.yml:57`).
- ✅ Fronteiras testadas: `tests/api/architecture-boundaries.test.ts` barra console direto, padrão de UUID repetido e import do tratador de lead.
- ✅ 37 páginas carregadas sob demanda a partir de `src/App.tsx`, com barreira de erro por rota (`src/App.tsx:210-256`).
- ✅ 7 registros de decisão em `docs/decisoes/`.
- ❌ Página desligada continua anunciada: rotas condicionais em `src/App.tsx:223,224,242`; anúncio incondicional em `src/lib/navigation.ts:37,40`, `shared/siteMap.ts:19-21`, `api/sitemap.ts:62,63,65`.
- ❌ IA do kit sem chave: `src/pages/KitBuilderPage.tsx:496-497` mostra os botões sempre; `api/kit-ai.ts:135-139` devolve "sem sugestão" quando não há provedor, que é o caso de produção.
- ❌ RPC montada à mão fora do ponto único: `api/_lib/cronHeartbeats.ts:26,67`, `api/briefing-assets.ts:70,177,228`, `api/commercial-alerts.ts:44`, `api/customer-proposals.ts:122`. O teste só vigia 4 arquivos (`architecture-boundaries.test.ts:52`).
- ❌ Biblioteca importa rota: `api/_lib/leadHandler.ts` → `api/notifications.ts` (542 linhas) e `api/_lib/contracts.ts` → `api/cnpj.ts`. Ciclo em execução: `api/_lib/apiError.ts:2` ↔ `api/_lib/contractVersion.ts:1`.
- ❌ O site importa código de servidor: `src/pages/SiteMapPage.tsx:6` → `api/_lib/curatedPagePreviews`.

**Linha de base (24/09)**

| Achado | Situação | Evidência |
|---|---|---|
| A-018 shell das rotas profundas vinha da produção | RESOLVIDO | `api/_lib/publicProductPage.ts:153-155` lê `app-shell.generated.html` do próprio build, incluído por `vercel.json` (`includeFiles`) |
| A-022 view mínima não restringe a chave pública do catálogo | ABERTO no código; banco do catálogo NÃO VERIFICADO | O contrato ainda registra o risco (`docs/DATABASE_PUBLIC_CONTRACT.md`, "A chave anônima também continua alcançando…") e o site mantém o recuo para `v_products_public` (`src/lib/catalogTransport.ts:95-99`, `api/_lib/publicProductPage.ts:81`) |

**Achados**
- **ARQ-01 · P1 · Links para páginas que não existem em produção.** `VITE_SWIPE`, `VITE_IDEAS_AI` e `VITE_QUIZ_V2` não estão entre as variáveis de produção, então `/escolher`, `/ideia` e `/quiz` caem em `NotFoundPage`. Confirmado ao vivo em 25/12: `/escolher` e `/ideia` abrem a tela 404. O rodapé de todas as páginas leva a duas delas (`src/components/Layout.tsx:397` usa `navSectionsForTask`, sem filtro: `src/lib/navigation.ts:89-91`), o mapa do site a três e o sitemap entrega as três ao Google. O botão "Montar a minha campanha" da campanha compartilhada e o da aprovação também (`src/pages/CampaignResultPage.tsx:56,57,123`, `src/pages/ApprovalPage.tsx:208,356`). Impacto: o cliente que recebe um link de campanha clica no principal botão e vê "página não encontrada". O CI não vê porque o E2E compila com essas chaves ligadas (`playwright.config.ts:27`). Já planejado e não feito: E024/E025 em `docs/auditoria-design/PLANO-150.md`.
- **ARQ-02 · P1 · "Sugerir kit" e "Sugerir identidade" falham em 100% dos usos.** Os dois botões aparecem em `/montar-kit` sem consultar chave nenhuma; sem `FATORX_*` em produção a API responde sempre `source: 'fallback'` e a tela diz "Não deu para sugerir com segurança desta vez" (`src/components/kit/KitPrompt.tsx:59-60`). Impacto: função em destaque que nunca funciona, numa etapa de conversão.
- **ARQ-03 · P2 · Dois tetos de uso prometem banco e usam memória.** As 6 chamadas de `createRateLimiter` passam `null` no lugar do banco (`api/cnpj.ts:166`, `api/ideas.ts:192`, `api/kit-ai.ts:107,109`, `api/search-intent.ts:84,87`). O comentário diz "em produção, usa a RPC" (`api/_lib/rateLimit.ts:4`), mas esse ramo é código morto. Impacto: o teto diário global da IA vale por instância e zera a cada partida fria; ligar a IA assim não limita o gasto.
- **ARQ-04 · P3 · Sete RPCs fora do ponto único**, 2 delas com o token do cliente (`briefing-assets.ts:177`, `customer-proposals.ts:122`), com cabeçalho, prazo e erro próprios em cada arquivo. Impacto: a troca futura de credencial exige lembrar de 4 arquivos a mais.

**Checklist** — separação UI/lógica/dados ✔ · padrão explícito parcial (camadas claras, sem documento que as defina) · pastas previsíveis ✔ · desacoplamento parcial (ARQ-01, ARQ-02) · sem ciclos parcial (1 em execução; 4 grupos contando tipos) · inversão de dependências ✔ (handlers `create*Handler(deps)`) · fronteiras parcial (ARQ-04) · comunicação entre serviços ✔ · ADRs ✔ (7) · extensibilidade parcial.

**Gaps para 10/10** — uma fonte única de rotas (caminho, chave, menu, sitemap); IA visível só com provedor; fronteiras verificadas por regra geral, não por lista de 4 arquivos; zero ciclo; fase B do contrato do catálogo.

**Ações corretivas**
1. **[P1] [Arquitetura] — Anunciar só página ligada** · Impacto alto · Esforço M · Correção · `shared/siteMap.ts`, `src/lib/navigation.ts`, `src/pages/SiteMapPage.tsx`, `api/sitemap.ts`, `api/site-page.ts`, `src/pages/CampaignResultPage.tsx`, `src/pages/ApprovalPage.tsx`. Marcar a rota com a chave e filtrar em todos os consumidores:
   ```ts
   { path: '/escolher', label: 'Modo escolha', flag: 'swipe' }
   export const publishedLinks = (on: (f: FeatureFlag) => boolean) =>
     siteMapFixedLinks.filter((l) => !l.flag || on(l.flag));
   ```
   No servidor, ler `process.env.VITE_*` com a mesma regra. Aceite: com as três variáveis vazias, 0 link para `/quiz`, `/escolher` e `/ideia` no rodapé, no mapa, no sitemap, na campanha e na aprovação; um E2E roda com as variáveis de produção e segue todos os links do rodapé sem cair na 404.
2. **[P1] [Arquitetura] — Esconder a IA do kit sem provedor** · Impacto alto · Esforço P · Correção · `src/pages/KitBuilderPage.tsx`. `{featureFlagEnabled('ideasAi') ? <KitPrompt …/> : null}`; em `KitIdentity`, esconder só o botão "Sugerir identidade" e manter nome, cor e ícone. Aceite: com a chave vazia, `/montar-kit` não mostra botão de sugestão nem chama `/api/kit-ai`.
3. **[P2] [Arquitetura] — Ligar o teto da IA ao banco antes de ligar a IA** · Impacto médio · Esforço M · Correção · `api/_lib/rateLimit.ts` e as 4 rotas. Trocar o parâmetro `null` por `requestSiteRpc('check_site_rate_limit', …)`. Aceite: duas instâncias somam no mesmo contador; teste cobre banco fora do ar.
4. **[P2] [Arquitetura] — Vigiar todas as RPCs** · Impacto médio · Esforço P · Refatoração · os 4 arquivos de ARQ-04 e `tests/api/architecture-boundaries.test.ts`. Inverter o teste: nenhum arquivo de `api/` fora de `siteDatabase.ts` contém `/rest/v1/rpc/`. Aceite: teste verde sem lista de exceções.
5. **[P3] [Arquitetura] — Quebrar o ciclo e as subidas de camada** · Impacto baixo · Esforço P · Refatoração. Mover `isValidCnpj` para `shared/`, a entrega de confirmação para `api/_lib/`, `curatedPagePreviews` para `shared/` e o tipo `ApiError` para fora do ciclo. Aceite: 0 import de `api/*.ts` dentro de `api/_lib` e 0 import de `api/` em `src/`.

### 2. Autenticação: 6,0/10 (peso 3)

**Por que essa nota.** O fluxo do cliente é bem pensado: código por e-mail, link, senha, recuperação com resposta neutra, saída que limpa os dados pessoais antes da rede e e-mail confirmado exigido no servidor. Não passa de 6 porque quem vê todos os leads (operador comercial) entra com o mesmo login de cliente, só com um fator e senha de 8 caracteres. Não há CAPTCHA, a sessão não tem prazo declarado e a configuração real do Auth em produção não aparece em lugar nenhum do repositório. O roteiro de login com e-mail real existe desde 01/12 e nunca foi executado. Não é menor porque não achei como entrar na conta de outra pessoa pelo código.

**Evidências**
- ✅ Quatro caminhos de acesso (código, link, senha, recuperação) no Supabase Auth: `src/pages/CustomerLoginPage.tsx:91-138`.
- ✅ Recuperação não revela se a conta existe ("Se houver uma conta com este e-mail…"): `CustomerLoginPage.tsx:134-138`. O pedido de código cria a conta se não existir, então também não denuncia nada: `src/lib/auth/providers.ts:32-33`.
- ✅ Retorno do login limitado a uma lista de rotas internas; endereço de outro site é recusado: `src/lib/customerAccount.ts:326-338`. O link do e-mail volta sempre ao host oficial: `src/lib/customerAuthRedirect.ts:6-12`.
- ✅ Sair encerra a sessão no servidor e, sem rede, ao menos a local; limpa rascunho e contato antes: `src/context/CustomerAuthContext.tsx:94-108`. Troca de conta também limpa: linhas 37-40.
- ✅ O servidor exige e-mail confirmado: `site_private.current_titular_verified_email` e `claim_my_quote_requests` leem `email_confirmed_at` (retrato do banco).
- ✅ Troca de senha com trava contra envio duplo e erro por causa: `src/pages/SetPasswordPage.tsx:58-81` (antigo A-009).
- ❌ Segundo fator inexistente: busca por `aal2|mfa|totp` em `src/`, `api/` e `site-supabase/` não acha nada, e `assert_site_operator` só confere a lista de operadores.
- ❌ CAPTCHA inexistente: busca por `captcha|turnstile` em `src/`, `api/` e `site-supabase/` não acha nada.
- ❌ `site-supabase/supabase/config.toml:32-48` só declara tamanho mínimo 8 e código de 8 dígitos/1 h. Faltam exigência de senha atual na troca, prazo de sessão, limites de envio e regra de composição. Nenhum workflow aplica esse arquivo, e o retrato mostra "Management API desabilitada" em `auth.md`.
- ❌ `docs/RUNBOOK_AUTH_EMAIL_REAL.md:3` diz "Ainda não executado"; a tabela de execução está vazia. Os testes simulam `/auth/v1`.

**Linha de base (24/09)**

| Achado | Situação | Evidência |
|---|---|---|
| A-007 favoritos de outra conta herdados como anônimos | RESOLVIDO | `src/lib/useOccasionFavorites.ts:51-55` confere o dono do cache antes de ler; troca de conta coberta em `e2e/account-switch.spec.ts` |
| A-009 troca de senha sem trava | RESOLVIDO | `src/pages/SetPasswordPage.tsx:60,68,78` |

**Achados**
- **AUTH-01 · P1 (antes de cadastrar o primeiro operador) — Operador comercial sem segundo fator.** Uma senha fraca ou uma caixa de e-mail invadida abre nome, empresa, e-mail, telefone e propostas de todos os clientes. Evidência: `site_private.assert_site_operator` só verifica `auth.uid()` + `is_active`; as filas em `list_site_quote_requests` devolvem até 100 pedidos por chamada. Hoje há 0 operadores, então o risco começa no dia em que o back-office for ligado.
- **AUTH-02 · P2 — Configuração do Auth em produção não é conhecida nem vigiada.** Ninguém sabe, pelo repositório, se produção usa a senha mínima, o código de 1 h, o envio próprio de e-mail ou proteção contra senha vazada. O arquivo local não é aplicado por nenhum fluxo.
- **AUTH-03 · P2 — Sem CAPTCHA em código, cadastro e recuperação.** O Auth é chamado direto do navegador; um robô pode disparar e-mails em nome da marca e esgotar a cota de envio. Se produção ainda usar o envio padrão do Supabase, poucos pedidos por hora bastam para travar o login de todos (NÃO VERIFICADO qual envio está ativo).
- **AUTH-04 · P2 — Sessão em `localStorage` sem prazo e com fluxo implícito.** `src/lib/siteSupabase.ts:8-14` não define `flowType`, então vale o padrão da biblioteca (implícito): o token volta no endereço, e um link preparado por terceiro pode abrir o site já dentro da conta de outra pessoa; o que a vítima salvar (logo, kits) vai para essa conta. A CSP com `script-src 'self'` reduz bem o risco de roubo por script.
- **AUTH-05 · P2 — Trocar a senha ou apagar a conta não pede prova recente.** Com a sessão aberta em um computador compartilhado, `/definir-senha` troca a senha sem pedir a atual, e `delete_my_data` apaga tudo sem volta; a digitação do e-mail é conferida só no navegador (`src/lib/customerAccount.ts:313-318`).
- **AUTH-06 · P3 — Mensagem certa nunca aparece quando o envio é limitado.** O teste `includes('rate limit')` (linha 30) vence o `includes('email rate')` (linha 33) de `CustomerLoginPage.tsx`, e a pessoa não lê que o link anterior ainda vale.

Hipótese a testar em projeto separado, NÃO VERIFICADA: alguém cria conta com o e-mail da vítima e uma senha própria, sem confirmar; depois a vítima entra por código. Se o Supabase confirmar a conta sem descartar aquela senha, o terceiro entra e vê o histórico associado por `claim_my_quote_requests`.

**Checklist.** Mecanismo ✔ · login/logout testado parcial (simulado) · renovação automática ✔ · expiração máxima ✘ · token em cookie seguro ✘ (localStorage) · MFA ✘ · limite de tentativas parcial (padrão do Supabase, não verificado) · bloqueio de conta NÃO VERIFICADO · política de senha parcial · recuperação ✔ · logout efetivo ✔ · corrida na renovação ✔ (biblioteca).

**Gaps para 10/10.** MFA obrigatório do operador; configuração do Auth versionada, aplicada e comparada; CAPTCHA; prazo de sessão; reautenticação em ação sensível; roteiro real executado e registrado.

**Ações corretivas**
1. **[P1] [Autenticação] — Exigir segundo fator do operador** · Impacto alto · Esforço M · Segurança · `site-supabase/supabase/migrations/`, `src/pages/BackofficePage.tsx`, `src/pages/ContactBackofficePage.tsx`. No banco, um ponto só protege as 11 funções do back-office:
   ```sql
   -- dentro de site_private.assert_site_operator(), depois de achar o operador
   if coalesce(auth.jwt() ->> 'aal', 'aal1') <> 'aal2' then
     raise exception using errcode = '42501', message = 'operator_mfa_required';
   end if;
   ```
   Na tela, cadastro do aplicativo autenticador (`auth.mfa.enroll/challenge/verify`). Aceite: pgTAP com `aal1` recebe 42501 e com `aal2` passa; nenhum operador ativo sem fator.
2. **[P2] [Autenticação] — Versionar e vigiar a configuração do Auth** · Impacto alto · Esforço P · Infra · `config.toml`, workflow semanal. Declarar `secure_password_change = true`, `minimum_password_length = 10`, `[auth.sessions] timebox/inactivity_timeout`, `[auth.rate_limit]`; ler a configuração remota e comparar campos não secretos. Aceite: divergência deixa o workflow vermelho.
3. **[P2] [Autenticação] — CAPTCHA no Auth (Turnstile)** · Impacto médio · Esforço P · Segurança · `CustomerLoginPage.tsx`, `vercel.json`. Passar `options.captchaToken` em código, cadastro, senha e recuperação; liberar o host do desafio em `script-src` e `frame-src`. Aceite: chamada direta sem o token é recusada.
4. **[P2] [Autenticação] — Fluxo PKCE e reautenticação** · Impacto médio · Esforço M · Segurança · `src/lib/siteSupabase.ts`, `SetPasswordPage.tsx`, `delete_my_data`. `flowType: 'pkce'`, mantendo o código digitado como caminho para abrir em outro aparelho; recusar exclusão se `auth.jwt()->>'iat'` tiver mais de 10 min. Aceite: endereço com token no fragmento não abre sessão; exclusão com sessão antiga pede novo código.
5. **[P2] [Autenticação] — Executar `RUNBOOK_AUTH_EMAIL_REAL` e testar a hipótese da conta pré-criada** · Impacto alto · Esforço P · Validação. Aceite: 10 passos registrados e resultado da hipótese escrito.
6. **[P3] [Autenticação] — Inverter os dois testes de mensagem** · Impacto baixo · Esforço P · UX · `CustomerLoginPage.tsx:30-35`. Aceite: "email rate limit exceeded" mostra o aviso do link anterior.

### 3. Autorização: 8,0/10 (peso 3)

**Por que essa nota.** É o ponto forte do sistema. As 33 tabelas ficam em um schema que a API pública não expõe, todas com RLS ligada e forçada. Conferi por script as 93 funções públicas do banco vivo: nenhuma pode ser executada por visitante anônimo, e todas as liberadas para usuário logado filtram pelo próprio usuário ou exigem operador. Os testes cobrem casos positivos e negativos. Não é 9 porque a credencial de menor privilégio nunca entrou em produção, o logotipo de um cliente pode ser reutilizado por terceiros e mudanças na lista de operadores não deixam rastro.

**Evidências**
- ✅ RLS habilitada e forçada em 33/33 tabelas de `site_private`; 0 tabelas em `public` (`tables/site_private/*.md`, contagem por `grep`).
- ✅ Funções públicas por papel: `anon` executa 0 de 93. As executáveis por `authenticated` usam `auth.uid()` ou `assert_site_operator` (script sobre `functions.md` + corpos). É o que explica os 57 avisos do Security Advisor: são decisões registradas, fixadas em `site-supabase/supabase/tests/database/security_definer_grants.test.sql`.
- ✅ Toda função `SECURITY DEFINER` pública tem `search_path` fixo.
- ✅ Arquivos: 3 regras em `storage.objects`, todas por dono e por caminho reservado; bucket de propostas sem regra para o cliente, só link assinado de 60 s (`api/customer-proposals.ts:143-155`).
- ✅ Teste com papel real e dois titulares: `storage_authenticated_rls.test.sql` (43 asserções); 30 arquivos pgTAP simulam sessão (`grep -l "request.jwt.claim|set local role"`).
- ✅ Associação do histórico só por e-mail confirmado, só pedidos sem dono e só os posteriores a um apagamento: `claim_my_quote_requests`.
- ✅ Leitura de dado pessoal pelo operador fica registrada em `pii_read_audit_log`; ações comerciais em `commercial_audit_log`, que nem a chave de serviço altera ou apaga (só INSERT e SELECT).
- ✅ `/admin/marcar-area` abre para qualquer conta logada, mas não grava nada: só monta um JSON na tela (`src/pages/admin/AreaMarkerPage.tsx:1-3`). As telas de back-office dependem do banco, não da rota.
- ❌ `SITE_SUPABASE_SERVICE_JWT` não existe em produção; `api/_lib/siteDatabase.ts:70` cai na chave de serviço, que ignora RLS em tudo.
- ❌ `commercial_operators` só tem o gatilho de `updated_at` (`triggers.md`): incluir, reativar ou desligar operador não deixa trilha.

**Linha de base (24/09)**

| Achado | Situação | Evidência |
|---|---|---|
| A-016 duas funções com permissão a mais | RESOLVIDO | Banco vivo: `list_my_occasion_favorites` e `set_my_occasion_favorite` só para `authenticated`; migration `20260927103000`. Persiste o padrão que dá EXECUTE à chave de serviço em toda função nova (`grants.md`, default privileges), e `default_privileges.test.sql` não o confere |
| A-022 chave pública do catálogo alcança mais que a view mínima | ABERTO (não reconsultado ao vivo) | `docs/DATABASE_PUBLIC_CONTRACT.md:25,47` confirma que a "fase B" não foi feita; depende do dono, pois o banco é de outro sistema |

**Achados**
- **AUTZ-01 · P2 — Terceiro pode reaproveitar o logotipo de um cliente.** Quem abre uma revista ou seleção recebe o identificador do logo em `branding.logo`; com ele, qualquer visitante cria outro link, com os produtos e o nome que quiser, e marca o "consentimento" por conta própria. Evidência: `api/shared-selections.ts:69` aceita `logoConsent` do navegador; `create_site_shared_selection` não confere quem é o dono; `get_site_shared_selection_logo` só confere se o logo está em um kit com consentimento. Revogar o link original não derruba as cópias. Hoje há 0 kits.
- **AUTZ-02 · P2 — Menor privilégio pronto e nunca ligado; ligar hoje quebraria duas rotinas.** `site_api` não tem permissão em `purge_site_pii_read_audit_log` (`20261122110000:112`, usada em `api/retention.ts:199`) nem na view `v_site_demand_by_sector` (`20261217120000:41`, usada em `api/sector-demand.ts`). O teste `site_api_privileges.test.sql` não pega isso.
- **AUTZ-03 · P2 — Entrada e saída de operador sem trilha nem tela.** Só por SQL manual, com um nível único de permissão: qualquer operador publica proposta, cancela a fila de avisos e vê todos os contatos.
- **AUTZ-04 · P3 — Permissão de leitura da view de demanda para `anon` é inócua e enganosa.** A view roda com os direitos de quem chama e `anon` não tem acesso ao schema de origem, então a consulta direta falha. Não há vazamento, mas a permissão não deveria existir.
- **AUTZ-05 · P3 — Prova social pode ser fabricada.** A view conta pedidos, não empresas: cinco envios da mesma pessoa, com um setor inventado, já criam a linha "empresas do seu setor pedem…". O limite de 5 envios por 15 minutos por IP não impede.

**Checklist.** Modelo explícito ✔ · RLS 100% ✔ · policies testadas ± ✔ · autorização no servidor ✔ · rotas ✔ · menor privilégio parcial · papéis parcial (um nível) · trilha parcial · anti-escalação ✔ · nível de campo ✔ (JSON montado campo a campo).

**Gaps para 10/10.** Cutover para `site_api`; posse do logo conferida na criação; trilha e papéis de operador; fase B do catálogo.

**Ações corretivas**
1. **[P2] [Autorização] — Só o dono anexa o logo ao link** · Impacto médio · Esforço M · Segurança · migration nova, `api/shared-selections.ts`, `api/_lib/sharedSelections.ts`. Aceitar `logo` só com o JWT do cliente e conferir no banco; não devolver o identificador na leitura, só a URL assinada:
   ```sql
   if v_branding ? 'logo' and not exists (
     select 1 from site_private.customer_brand_kits k
     where k.logo_asset_id = (v_branding ->> 'logo')::uuid
       and k.owner_id = p_owner_id and k.consent_at is not null)
   then v_branding := v_branding - 'logo'; end if;
   ```
   Aceite: criação anônima com identificador alheio gera link sem logo; revogar o kit apaga o logo de todos os links.
2. **[P2] [Autorização] — Fechar as duas permissões e ligar `site_api`** · Impacto alto · Esforço M · Segurança · migration, `site_api_privileges.test.sql`, Vercel. `grant execute … purge_site_pii_read_audit_log … to site_api; grant select on public.v_site_demand_by_sector to site_api;` e teste que compara todo nome de função usado em `api/` com as permissões. Depois, `RUNBOOK_SITE_API_CUTOVER`. Aceite: retenção e demanda por setor respondem 200 com o JWT novo.
3. **[P2] [Autorização] — Trilha da lista de operadores** · Impacto médio · Esforço P · Auditoria · migration. Gatilho em `commercial_operators` gravando sempre em `admin_audit_log` (a função atual `log_admin_write` ignora a chave de serviço). Aceite: pgTAP inclui e desativa operador e encontra duas linhas.
4. **[P3] [Autorização] — Revogar `anon` e `authenticated` da view e contar empresas distintas** · Impacto baixo · Esforço P · Dados · `count(distinct lower(q.email)) >= 5`. Aceite: 5 pedidos do mesmo e-mail não geram linha.
5. **[P2] [Autorização] — Fase B do catálogo (A-022)** · Impacto médio · Esforço G · Segurança · banco do Promo Gifts, só com aprovação do dono. Aceite: consulta anônima a preço e fornecedor responde 401/403.

### 4. Banco de Dados: 7,5/10 (peso 2)

**Por que essa nota.** O esquema é bem acima da média para o tamanho da empresa: 113 migrations no repositório e 113 no banco, versão a versão, e as 149 funções vivas têm corpo idêntico ao da última migration. RLS e FORCE RLS cobrem 33 de 33 tabelas, há 133 regras CHECK, 28 chaves estrangeiras com `ON DELETE` declarado e 59 arquivos pgTAP que rodam em toda PR. Não chega a 9 porque a recuperação nunca foi provada: o próprio runbook diz que não executa restauração, o último registro de backup é de 22/09 (PITR desligado) e os arquivos do Storage (logos, PDFs de proposta) não têm cópia. Também pesam um teto de 10 arquivos que trava cliente recorrente e a expiração de 30 dias que apaga logo e prévia "guardados na conta". Não é menor porque nenhum desses pontos expõe dado nem impede o banco de ser reconstruído do repositório.

**Evidências**
- ✅ Migrations: 113 arquivos no repo e 113 versões no ledger, sem sobra de nenhum lado (comparação uma a uma de `MIG/*.sql` com `migrations.md`).
- ✅ Código do banco = código do repo: 149 de 149 funções vivas iguais à última definição por timestamp (script que normaliza comentários e espaços); 0 diferenças. As 2 que só existem no repo (`purge_expired_site_data`, `run_site_data_retention`) foram removidas por migration posterior.
- ✅ RLS habilitado e forçado em 33/33 tabelas; nenhuma policy em `site_private`, logo `anon`/`authenticated` não leem direto; todo acesso passa por RPC (`policies.md`, `TB/*.md`).
- ✅ Integridade declarada: 133 CHECK e 28 FK com `ON DELETE` explícito; ex.: `TB/quote_items.md` exige `quantity = kit_quantity × units_per_kit` e `quantity >= mínimo`; e-mail normalizado por CHECK em `quote_requests` e `contact_requests`.
- ✅ Banco reconstruído do zero em toda PR: `supabase db reset`, pgTAP, `db lint --fail-on warning`, concorrência da fila, tipos, dicionário e ER com falha se houver diferença (`.github/workflows/database.yml`). Soma dos `plan(n)`: 1.634 asserções.
- ✅ Limites de tempo: `authenticator` 8 s, `authenticated` 8 s, `anon` 3 s, `site_api` 8 s com `lock_timeout` 2 s (`roles.md`). A API fala por PostgREST, sem conexão direta, então não esgota o pool de 60 conexões.
- ✅ Índices: 98, com índice para 25 das 28 FK; as 3 sem índice são de baixo impacto (`lints.md`). Tabelas de contador são `UNLOGGED` de propósito (`MIG/20260916180000_tune_high_churn_tables.sql`).
- ❌ Restore sem ensaio: `docs/RUNBOOK_RESTORE_SITE.md:3` ("não executa restauração nem define sozinho o RPO/RTO") e `:10` (a cópia "não inclui objetos do Storage"). Nenhum workflow ou script copia o Storage. Último retrato: 8 backups completos, `pitr_enabled=false` (`docs/REVISAO_POS_PUBLICACAO_PLANOS_20260922.md:68`).
- ❌ Teto vitalício de 10 arquivos por conta, contando os já enviados em pedidos (`FN/public/create_my_briefing_asset`), incompatível com os "até 50 mockups" prometidos (`src/pages/PrivacyPage.tsx:83`).
- ❌ Logo do kit de marca e imagem do mockup vencem em 30 dias (`FN/public/save_my_brand_kit`, `FN/public/get_briefing_asset_retention_candidates`).
- ❌ `site_rate_limits` não entra em nenhuma rotina de limpeza (`FN/site_private/finalize_expired_site_data`; `api/retention.ts:137-260`). A PR 785, aberta, corrige.
- ❌ Ledger com 3 migrations sem SQL registrado e uma sem nome: `20261106150448`, `20261122050000`, `20261122060000` (`migrations.md`). Os objetos existem no banco; só o histórico ficou oco, sinal de reparo manual do ledger.

**Linha de base (24/09)**

| achado | situação | evidência |
|---|---|---|
| A-016 privilégios de 2 RPCs de favoritos | RESOLVIDO nas funções; PARCIAL na causa | No banco vivo as duas só têm EXECUTE para `authenticated` (`functions.md`), após `MIG/20260927103000_harden_occasion_favorites_rpc_acl.sql`. O padrão de `public` ainda concede EXECUTE a `service_role` em função nova (`grants.md`, Default privileges); `default_privileges.test.sql` e `security_definer_grants.test.sql` vigiam no CI |
| A-017 índice parcial na FK do titular | RESOLVIDO | `quote_requests_customer_owner_idx` cobre `customer_user_id IS NOT NULL`, inclusive spam (`MIG/20260927200000_add_quote_requests_owner_fk_index.sql:5`; presente em `indexes.md`) |

**Achados**
- **BAN-01 (P1) Recuperação nunca provada e arquivos sem cópia.** Se o projeto for apagado, corrompido ou suspenso, a empresa não sabe quanto perde nem em quanto tempo volta, e as propostas em PDF e os logos dos clientes não voltam. Evidência: `docs/RUNBOOK_RESTORE_SITE.md:3,7,10`; `docs/AUDITORIA_FUNCIONALIDADES_PENDENTES_20261011.md:65`; nenhum `pg_dump` ou cópia de Storage em `.github/workflows/` e `scripts/`. O risco deixou de ser teórico: em 24/12 a hospedagem ficou pausada por decisão do fornecedor.
- **BAN-02 (P2) Cliente recorrente deixa de conseguir anexar arquivo.** `create_my_briefing_asset` recusa quando a conta tem 10 linhas, sem descontar as vinculadas a pedidos; ao vincular, o arquivo herda a retenção do pedido (24 meses, `FN/public/attach_my_briefing_assets_to_quote`) e não pode ser apagado (`FN/public/delete_my_briefing_asset`: `quote_request_id is null`). Depois de 10 arquivos em 24 meses, a tela só diz que o limite foi atingido (`src/lib/briefingAssets.ts:31`) e não há saída. O mesmo teto serve a logos e a cada mockup salvo (`src/components/product/SeeWithMyBrand.tsx:145`), então o limite de 50 mockups é inalcançável.
- **BAN-03 (P2) Logo e prévia "guardados na conta" somem.** `save_my_brand_kit` grava `logo_asset_id` sem mexer em `expires_at`; `save_my_mockup` estende só 30 dias a partir do último salvamento, apesar do comentário "não pode expirar enquanto o mockup existir". O cron apaga todo arquivo vencido sem olhar referência, e a FK vira `NULL` em silêncio. O kit, que se diz guardado "em qualquer aparelho" (`src/components/brand/BrandKitAccount.tsx:130`), fica sem logo e o link público perde a marca. A política até avisa dos 30 dias, mas na mesma seção promete guardar "até você pedir a exclusão" (`src/pages/PrivacyPage.tsx:83`).
- **BAN-04 (P3) Resíduos sem dono na retenção.** Entregas de notificação do tipo `adjustment` nunca são apagadas: a rotina só trata `quote` e `contact` (`FN/site_private/finalize_expired_site_data`), embora o CHECK aceite os três (`TB/notification_deliveries.md`). Somam-se `site_rate_limits` (PR 785) e perfis de conta inativa, sem prazo. Sem dado pessoal nos dois primeiros; é crescimento e linha órfã.
- **BAN-05 (P3) Funções vivas sem uso no aplicativo.** `finalize_briefing_asset_retention` e `confirm_site_briefing_asset_verification` não têm chamador em `api/`, `src/` ou `scripts/`; a segunda já teve o acesso revogado em 10/12. São superfície a manter à toa.

**Contagem estranha: 4 pedidos e 0 itens (explicada).** O número é estimativa velha, não prova de pedido sem item. O coletor lê `GREATEST(reltuples, 0)` (`scripts/supabase_snapshot/snapshot.py`), que só muda com ANALYZE, VACUUM ou criação de índice, e tabela nunca analisada aparece como 0. Três provas de que o 0 não vale: `status_transitions` e `privacy_notice_versions` também aparecem com 0, mas as migrations gravam nelas 32 e 2 linhas, e sem elas nenhum pedido entraria. `quote_requests` teve o último índice criado em 22/11 (`MIG/20261122050000…:56`), por isso mostra 4; `quote_items` teve o último em 22/09 (`MIG/20260922160000…:19`), por isso mostra 0 daquela data. `notification_deliveries`, analisada em 24/11, mostra 8, o que bate com 4 pedidos × 2 avisos. Pela API é impossível gravar pedido sem item: `create_site_quote_request` exige de 1 a 50 itens na mesma transação. Se os 4 são reais ou de teste, só uma consulta ao vivo responde. A "prova" de que "4 pedidos têm 0 eventos" em `docs/audits/pendencias-docs-x-codigo-20261205/README.md:217` pode ter a mesma origem.

**O que a retenção apaga e o que não apaga**

| apaga (cron 03:00 UTC, `api/retention.ts`) | não apaga |
|---|---|
| Pedidos e contatos vencidos (24 meses), com itens, eventos, recibos e propostas em cascata | Entregas do tipo `adjustment` |
| Seleções arquivadas há 90 dias; links compartilhados vencidos (30 dias) ou revogados há 30 dias | `site_rate_limits` (PR 785) |
| Arquivos vencidos e a fila do Storage | Perfis e contas sem uso |
| Trilhas administrativas, DDL e leitura de dado pessoal com 400 dias; eventos de webhook órfãos com 180 dias | `erased_customer_identities` (por desenho: só o hash) |

**Checklist.** Normalização ✔ · migrations versionadas ✔ (só avanço, sem reversão escrita: parcial) · índices ✔ (3 FK sem índice) · FK ON DELETE ✔ · constraints ✔ · tipos ✔ (`timestamptz`, `uuid`, `date`) · particionamento N/A (15 MB) · backup+restore ✘ · pooling/timeouts ✔ · seed ✘ (sem `seed.sql`; os dados de teste vivem no pgTAP) · nomes parcial (inglês e português misturados desde dezembro: `nome`, `cores`, `mensagem`, `archived`) · comentários parcial (33/33 tabelas, cerca de 30 de 285 colunas) · triggers ✔ (55) · objetos mortos parcial (BAN-05).

**Gaps para 10/10**
- Restore ensaiado com tempo e perda medidos, e cópia do Storage fora do projeto.
- Teto de arquivos que não trave cliente antigo; expiração que respeite referência.
- Retenção cobrindo todas as tabelas, com teste que falhe quando surgir tabela sem regra.
- Seed local para desenvolver sem produção; comentários nas colunas com dado pessoal.

**Ações corretivas**

1. **[P1] [Banco de Dados] — Ensaiar o restore e copiar o Storage** · Impacto: alto · Esforço: M · Tipo: operação · Arquivos: `docs/RUNBOOK_RESTORE_SITE.md`, novo workflow. Restaurar em projeto novo isolado, medir tempo e perda, registrar no runbook. Para os arquivos, rotina semanal que lista os dois buckets e envia cópia cifrada para um destino privado. **Nunca** publicar cópia como artefato do GitHub Actions: o repositório é público.
   Aceite: runbook com data, tempo de volta e perda medidos; um PDF de proposta aberto a partir da cópia.
2. **[P2] [Banco de Dados] — Contar só arquivos ainda livres no teto** · Impacto: médio · Esforço: P · Tipo: migration · Arquivos: `create_my_briefing_asset`, `briefing_assets.test.sql`.
   ```sql
   select count(*) from site_private.customer_briefing_assets a
   where a.customer_user_id = v_user_id and a.quote_request_id is null
     and a.expires_at > now()
     and not exists (select 1 from site_private.customer_mockups m
                     where a.id in (m.image_asset_id, m.logo_asset_id));
   ```
   Manter o teto de bytes, com cota própria para o estúdio, e alinhar o texto dos "50 mockups".
   Aceite: conta com 10 arquivos já enviados consegue anexar o 11º; pgTAP cobre.
3. **[P2] [Banco de Dados] — Não vencer arquivo em uso pelo estúdio** · Impacto: médio · Esforço: P · Tipo: migration · Arquivos: `get_briefing_asset_retention_candidates`, `finalize_site_storage_retention`, leituras com `expires_at > now()`, `PrivacyPage.tsx`. Excluir da lista e do DELETE o arquivo referenciado por `customer_brand_kits` ou `customer_mockups`; ao apagar a peça, devolver o prazo de 30 dias. Se a regra desejada for a expiração, avisar a data na tela.
   ```sql
   and not exists (select 1 from site_private.customer_brand_kits k where k.logo_asset_id = asset.id)
   and not exists (select 1 from site_private.customer_mockups m
                   where asset.id in (m.logo_asset_id, m.image_asset_id))
   ```
   Aceite: pgTAP com arquivo de 31 dias em kit ativo não o lista; após excluir o kit, lista.
4. **[P2] [Banco de Dados] — Fechar os furos da retenção** · Impacto: baixo hoje · Esforço: P · Tipo: migration · Arquivos: `finalize_expired_site_data`; mesclar a PR 785.
   ```sql
   delete from site_private.notification_deliveries d
   where d.request_kind = 'adjustment'
     and not exists (select 1 from site_private.quote_adjustment_requests a where a.id = d.request_id);
   ```
   Aceite: teste que compara a lista de tabelas de `site_private` com uma lista de regras de retenção e falha se faltar alguma.
5. **[P3] [Banco de Dados] — Coletor do retrato: distinguir "nunca analisada" de zero** · Impacto: evita diagnóstico errado · Esforço: P · Tipo: script · Arquivos: `scripts/supabase_snapshot/snapshot.py`. Mostrar "desconhecido" quando `reltuples < 0`, usar `n_live_tup` e informar a data do último ANALYZE.
   Aceite: `status_transitions` deixa de aparecer com 0.
6. **[P3] [Banco de Dados] — Limpeza** · Esforço: P · Tipo: migration. Índice nas 3 FK apontadas em `lints.md`, remoção das 2 funções sem chamador, `(select auth.uid())` nas 2 policies do Storage e SQL registrado nas 3 migrations ocas do ledger.
   Aceite: `lints.md` com 0 itens e `migrations.md` sem linha com 0 statements.

### 5. CI/CD: 7,0/10 (peso 1)

**Por que essa nota.** O caminho até produção é bem desenhado: quatro checks obrigatórios, migration antes do código, um candidato que só recebe o domínio depois do smoke e rollback automático dos dois aliases. A cadeia de suprimentos também é boa: 100% das actions externas fixadas por SHA e permissões mínimas em todos os workflows. Não é maior porque o release falha em silêncio: em 24/12 cinco publicações ficaram bloqueadas e nenhum workflow tinha como avisar. Também faltam ambiente de preview, ensaio do rollback e trava contra republicar um SHA antigo. Não é menor porque nenhuma dessas falhas deixa código reprovado chegar ao domínio público.

**Evidências**
- ✅ Candidato criado com `--skip-domain`, smoke, promoção, conferência do SHA e novo smoke (`.github/workflows/release.yml:234-240`, `:253-271`, `:272-321`).
- ✅ Rollback automático de produção e `git-main`, com confirmação do deployment restaurado (`release.yml:322-352`).
- ✅ Migration aplicada antes do deploy, com dry-run e recusa do banco canônico (`release.yml:90-118`); ledger igual: 113 no repositório e 113 no banco vivo, `diff` vazio.
- ✅ Todas as `uses:` externas com SHA de 40 caracteres (`grep -oE 'uses: [^ ]+' .github/workflows/*.yml`); os 22 workflows declaram `permissions`.
- ✅ Gitleaks no histórico, `npm audit` de produção, `npm audit signatures`, CodeQL, dependency-review (`quality.yml:39-63`, `codeql.yml`, `dependency-review.yml`).
- ✅ Banco reconstruído do zero, pgTAP, concorrência, lint e geração de tipos/dicionário/ERD com falha em divergência (`database.yml:40-76`).
- ❌ `release.yml` não abre issue ao falhar: permissões só de leitura (`release.yml:23-26`), embora o cabeçalho prometa "a issue de release fica aberta com o motivo" (`release.yml:4-5`).
- ❌ Observação pós-release só roda se o release deu certo (`release-observation.yml:34-36`).
- ❌ Sem preview por PR: `vercel.json` desliga o deploy Git e nenhum workflow cria preview.
- ❌ O job `authorize-main` confere só a branch, não se o SHA ainda é o topo da `main` (`release.yml:34-42`).
- ❌ Ensaio de rollback decidido em 01/12 (`docs/decisoes/2026-12-01-decisoes-delegadas.md:498`) e nunca implementado: `git grep drill_rollback -- .github` = 0.

**O que cada workflow garante (22)**

| Workflow | Garante | Quem fica sabendo se falhar |
|---|---|---|
| `quality` ★ | lint, tipos, testes, e2e, orçamento de performance | autor da PR |
| `database` ★ | migrations do zero, pgTAP, documentos gerados | autor da PR |
| `graphify` ★ | mapa estrutural do código | autor da PR |
| `codeql`, `dependency-review`, `workflows-lint`, `automation-local` | segurança, licenças, sintaxe, automação local | autor da PR, sem bloquear |
| `release` | ledger → candidato → smoke → promoção → rollback | **ninguém, por workflow** |
| `release-observation` | `/api/health` por 60 min após release verde | issue |
| `production-drift` | produção = `main`, uma vez por dia (07:00 UTC) | issue |
| `database-drift` | Advisor e permissões, diário | issue para o Advisor; diff só em relatório |
| `catalog-contract` | contrato do catálogo, diário | **só a aba Actions** |
| `cron-notifications`, `cron-commercial-alerts`, `cron-cron-watchdog` | chamam as rotas da Vercel | **só a aba Actions, e 503 passa** |
| `cron-external-check` | batimentos lidos direto no banco, de hora em hora | issue única |
| `ci-health` | taxa de falha dos 50 últimos runs | issue acima de 30% |
| `contexto`, `inventario-estado-semanal` | retrato do banco e do código | branch ou PR gerada |
| `monthly-database-review`, `secrets-rotation-reminder`, `stale-branches` | lembretes e relatórios | issue |

★ = traz os 4 checks obrigatórios (`quality` tem dois).

**Linha de base (24/09)**

| Achado | Situação | Evidência |
|---|---|---|
| A-001 Release para ao ler configurações da Vercel | RESOLVIDO | `vercel project inspect` + `pull` com projeto e escopo explícitos (`release.yml:230-231`); produção = `main`, READY, medido ao vivo |
| A-002 Node do release viola o lockfile | RESOLVIDO | Node 24.15.0 em `release.yml:176`, `.nvmrc`, `package.json:8` e no composite; satisfaz `jsdom@31.3.0` (`^24.15.0`) e `undici@8.14.1` (`>=22.19.0`) |
| A-018 HTML de rotas profundas buscado na origem pública | RESOLVIDO | O shell vai empacotado em cada função (`api/_lib/publicProductPage.ts:147-164`, `includeFiles` em `vercel.json:25-26`) e o artefato é conferido byte a byte (`scripts/verify-vercel-artifact.mjs:35-38`, `:92-102`) |

**Achados**
- **CICD-01 · P1 · Release quebrado não avisa ninguém.** O site pode ficar horas com versão velha sem alerta. Prova em 24-25/12: 5 publicações BLOCKED entre 21:52 e 03:34 UTC. Por que cada vigia calou: (a) `release.yml` não tem passo de alerta; (b) `release-observation.yml:34-36` pula release com falha; (c) `production-drift.yml` compara SHAs uma vez por dia, às 07:00 UTC, e a produção voltou às 05:56; (d) `ci-health.yml:41` olha só os 50 últimos runs da `main`, hoje dominados por crons verdes: cinco releases falhos em 50 dão 10%, e o alerta exige mais de 30% (simulado com `scripts/ci-health-metrics.mjs`). O job de alerta foi decidido em 01/12 (R1, item 6, `2026-12-01-decisoes-delegadas.md:695`) e não foi feito.
- **CICD-02 · P2 · Reexecutar um release antigo republica código velho.** Um "Re-run failed jobs" num dos cinco releases bloqueados passaria por todos os gates e trocaria a produção atual pela anterior: o ledger não barra, porque não houve migration nova desde 18/12. Só o drift do dia seguinte acusaria.
- **CICD-03 · P2 · Rollback automático nunca foi ensaiado.** O teste existente só confere a ordem do texto no YAML (`tests/scripts/release-workflow.test.ts:15-24`). A primeira execução real pode ser no incidente.
- **CICD-04 · P2 · Check verde sem testar.** Com a label `validacao-rapida`, o check obrigatório `cross-browser` termina aprovado sem abrir Firefox nem WebKit (`quality.yml:117-121`, `:211-218`). Com `strict=false`, a quebra só aparece na `main`, onde trava todo release. Precedente de `main` quebrada após merge: #710 (17/12).
- **CICD-05 · P3 · Teste publicado como função.** `api/cnpj.test.ts` está dentro de `api/`, e `.vercelignore` exclui `tests/`, não `*.test.ts`. A convenção da Vercel transforma cada `.ts` de `api/` em função; o verificador do artefato não recusa nomes de teste. Confirmado ao vivo em 25/12: `GET /api/cnpj.test` responde 500.

**Checklist** build ✔ · lint ✔ · formatador ✘ · testes ✔ · tipos ✔ · security scan ✔ · preview ✘ · deploy ✔ · rollback parcial (nunca ensaiado) · semver/changelog ✘ · cache ✔ · notificação de falha ✘ · branch protection ✔ (0 aprovações, `strict` desligado)

**Gaps para 10/10** alerta de release em minutos; ensaio de rollback registrado; preview com banco próprio; trava de SHA; histórico de versões.

**Ações corretivas**
1. **[P1] [CI/CD] — Abrir issue quando o release falhar** · Impacto: alto · Esforço: 1 h · Tipo: CI · Arquivos: `release.yml`, `docs/ci/README.md` (gerado) · Job novo, com permissão só dele:
```yaml
  alert-failure:
    needs: [authorize-main, verify-db, deploy-vercel]
    if: ${{ always() && (contains(needs.*.result, 'failure') || contains(needs.*.result, 'cancelled')) }}
    runs-on: ubuntu-24.04
    permissions: { issues: write }
    steps:
      - uses: actions/github-script@3a2844b7e9c422d3c10d287c895573f7108da1b3 # v9.0.0
        # uma issue "Release de produção parado"; comenta se já existir; o release verde seguinte fecha
```
   Aceite: um release com falha provocada gera uma issue em até 5 min; o release verde seguinte a fecha.
2. **[P2] [CI/CD] — Recusar SHA que não é o topo da `main`** · Impacto: médio · Esforço: 30 min · Tipo: CI · Arquivo: `release.yml` · Antes da promoção: `test "$(gh api repos/$GITHUB_REPOSITORY/git/ref/heads/main --jq .object.sha)" = "$GITHUB_SHA" || exit 1`. Aceite: reexecução de um run antigo termina vermelha antes de `vercel promote`.
3. **[P2] [CI/CD] — Implementar e rodar o `drill_rollback`** · Impacto: alto · Esforço: 2 h + janela · Tipo: CI/operação · Arquivos: `release.yml`, `docs/RUNBOOK_RELEASE.md` · Input booleano em `workflow_dispatch` com `exit 1` logo após o smoke do alias. Aceite: os dois aliases voltam ao deployment anterior e o runbook registra data e tempo medido.
4. **[P2] [CI/CD] — Medir CI por workflow** · Impacto: médio · Esforço: 1 h · Tipo: observabilidade · Arquivos: `ci-health.yml`, `scripts/ci-health-metrics.mjs` · Excluir `event=schedule` da amostra e alertar quando o último `quality`, `database` ou `release` da `main` estiver vermelho. Aceite: teste com 45 crons verdes e 5 releases vermelhos alerta.
5. **[P3] [CI/CD] — Tirar o teste de `api/`** · Impacto: baixo · Esforço: 15 min · Tipo: limpeza · Arquivos: `api/cnpj.test.ts` → `tests/api/cnpj.test.ts`, `scripts/verify-vercel-artifact.mjs` · Reprovar `/\.test$/` em `funcNames`. Aceite: `/api/cnpj.test` responde 404.

### 6. Data Integrity: 6,0/10 (peso 3)

**Por que essa nota.** O desenho é bom: pedido, itens, recibo de consentimento, evento e avisos nascem na mesma transação; a fila tem posse com prazo, retentativa e tratamento de envio incerto; seleções usam versão; os achados de favoritos de setembro foram corrigidos e testados. A nota cai porque a proteção contra pedido duplicado está quebrada em produção desde 03/12, justamente no caso para o qual existe, e porque o site aceita campos do cliente (CNPJ, caixa, recado e embalagem do kit) e os descarta sem avisar. Exclusão e exportação de dados do titular funcionam no núcleo, mas não alcançam tudo o que dezembro trouxe. Não é menor porque não há corrupção silenciosa em pedidos gravados e a validação no servidor é forte.

**Evidências**
- ✅ Transação única: `FN/public/create_site_quote_request` grava pedido, 1 a 50 itens e recibo; triggers criam protocolo, evento "recebido" e avisos na mesma transação (`triggers.md`).
- ✅ Validação refeita no servidor: `api/_lib/contracts.ts:478-605` e CHECKs no banco; nome, SKU, mínimo, imagem e cor vêm do catálogo, não do navegador (`api/_lib/catalogValidation.ts:70-147`).
- ✅ Fila de avisos: `for update skip locked`, posse de 10 min com token, 5 tentativas com espera crescente, chave de idempotência no Resend (`api/_lib/notificationProviders.ts:127`) e bloqueio de reenvio cego no WhatsApp (`FN/public/record_site_notification_dispatch_started`). Concorrência testada no CI (`tests/queue-concurrency.node.mjs`).
- ✅ Versão otimista em seleções: `save_my_selection`, `set_my_selection_archived` e `delete_my_selection` recusam versão antiga (`selection_version_conflict`).
- ✅ Máquina de estados no banco: 32 transições em `status_transitions` e trigger que recusa o resto; proposta trava o pedido e exige o arquivo no Storage (`FN/public/publish_site_quote_proposal`).
- ✅ Ajuste do cliente é idempotente: trava o pedido, devolve o mesmo registro na repetição e limita a 3 pendentes (`FN/public/request_my_quote_adjustment`).
- ✅ Apagamento LGPD apaga as 5 tabelas do estúdio, conta, seleções, favoritos e arquivos, e anonimiza pedidos e contatos (`FN/public/erase_customer_data`).
- ❌ Repetição do mesmo envio devolve 409, não o pedido já gravado (DAD-01).
- ❌ CNPJ, caixa, recado e embalagem do kit são validados e perdidos (DAD-02).
- ❌ Retirar o consentimento da marca apaga arquivo que já faz parte de pedido enviado (DAD-03).
- ❌ Exportação e consulta de dados não citam os arquivos enviados pelo titular (DAD-05).

**Linha de base (24/09)**

| achado | situação | evidência |
|---|---|---|
| A-003 revisão reutilizada desfaz ação nova | RESOLVIDO | O contador por data não é mais apagado ao concluir; falha antiga é ignorada (`src/lib/useOccasionFavorites.ts:383-404`); teste em `useOccasionFavorites.test.tsx:62,80` |
| A-004 escritas paralelas fora de ordem | RESOLVIDO | Fila por titular e data (`enqueueRemoteWrite`, `useOccasionFavorites.ts:219-231`); teste `:239`. Entre dois aparelhos vale a última escrita, aceitável para favorito |
| A-007 favoritos de outra conta | RESOLVIDO | `loadFavorites('anonymous')` confere o dono do cache (`useOccasionFavorites.ts:51-54`); teste `:110` |
| A-010 promoção ressuscita remoção | RESOLVIDO | A promoção ignora data com intenção nova e entra na mesma fila (`useOccasionFavorites.ts:290-294`); teste `:118` |
| A-021 cor sem conferência | RESOLVIDO | Cor fora do catálogo ou ambígua gera 422 (`api/_lib/catalogValidation.ts:104-119`) |

**Achados**
- **DAD-01 (P1) A proteção contra pedido duplicado está quebrada.** Quando a internet do cliente cai ou o servidor demora, o pedido pode já estar gravado; ao clicar de novo ele recebe erro, e o clique seguinte cria um **segundo pedido**, com novo protocolo e novos avisos. Causa: desde o commit 611e26c8 (03/12, PR 384) o servidor carimba `submittedAt` e `consent.acceptedAt` com a hora de cada chamada (`api/_lib/contracts.ts:366,486`), e esses campos entram no hash que prova que a repetição é igual (`api/_lib/siteDatabase.ts:120-122`). O banco compara, vê hash diferente e responde `client_request_id_conflict`. A tela então apaga a chave (`src/pages/QuotePage.tsx:782-787`) e escreve "Para mandar esta versão, clique em Solicitar orçamento de novo", sem dizer a quem não está logado que já existe um pedido (`src/lib/visitorErrors.ts:89-96`; `QuotePage.tsx:804`).
  Prova: o código real de `normalizeLeadPayload` e `persistLead`, em memória, com banco falso que aplica a regra da RPC. Mesmo corpo e mesma chave: 1º envio `duplicate:false`; 2º envio `409 idempotency_conflict`, no orçamento e no contato. O resto do conteúdo era idêntico. Os testes não pegam porque simulam a resposta `duplicate: true` pronta (`tests/api/lead-requests.test.ts:252-254`).
- **DAD-02 (P1) O site pede dados e joga fora.** O cliente informa CNPJ e, no kit, a caixa, o recado e "embalagem personalizada"; o comercial nunca recebe. O servidor valida e envia ao banco (`api/_lib/contracts.ts:398-407,574,592`), mas `create_site_quote_request` não lê nenhum desses campos: não há `cnpj` nem coluna de caixa ou recado em `quote_items` (`TB/quote_items.md`), nem em `request_metadata` (`siteDatabase.ts:253-269`), nem nas notas (`src/lib/leadNotes.ts`). O setor é gravado em `request_metadata.sector`, mas não aparece em `get_site_quote_request`. Os e-mails têm código para mostrar caixa e recado (`api/_lib/notificationProviders.ts:74-102`), que nunca chegam. A PR 785 trata caixa e recado; **CNPJ continua fora**.
- **DAD-03 (P2) Retirar o consentimento da marca quebra o anexo de um pedido já enviado.** `revoke_my_brand_kit_consent` põe na fila de exclusão todo arquivo usado por kit ou mockup, sem excluir os que têm `quote_request_id`, e não apaga a linha do arquivo. O comercial vê o anexo listado e o arquivo não existe. O logo do estúdio aparece como selecionável no pedido (`src/components/BriefingAssetUploader.tsx:161`), então basta usar a tela como ela é. Se o arquivo não estava em pedido, a linha continua "verificada" e pode ser anexada depois, já sem conteúdo.
- **DAD-04 (P2) Link público com a marca sobrevive ao apagamento.** Excluir a revista ou a conta não revoga a seleção compartilhada: `erase_customer_data` e `delete_my_magazine` não tocam em `shared_selections`, embora `customer_magazines.selection_token` guarde o vínculo. Nome da marca e itens seguem públicos por até 30 dias; o logo deixa de sair, porque a função exige o kit vivo. Também permanecem no pedido anonimizado `userAgent`, `origin` e `sector` (`FN/site_private/erase_titular_request_metadata`; o teste trata `userAgent` como preservado de propósito).
- **DAD-05 (P2) Exportação LGPD incompleta.** `export_my_data` cobre perfil, pedidos, itens, eventos, propostas, seleções, favoritos, contatos, ajustes e o estúdio. Faltam: arquivos enviados (`customer_briefing_assets`), recibos de consentimento (PR 785), preferência de WhatsApp, setor, data e situação dos contatos e link das revistas. `get_my_data_access` conta só 4 grupos e omite estúdio e arquivos. Impacto: resposta parcial a um direito do titular (LGPD, art. 18).
- **DAD-06 (P2) Quem vira operador não deixa trilha.** `commercial_operators` libera ver e mudar todos os pedidos, e só tem o trigger de data (`TB/commercial_operators.md`). O auditor de escritas também não está nas 5 tabelas do estúdio, em `privacy_notice_versions` nem em `status_transitions`, e por desenho ignora `service_role` (`FN/site_private/log_admin_write`), que é a credencial de produção hoje. `admin_audit_log` e `pii_read_audit_log` aceitam UPDATE e DELETE de `service_role`; só `commercial_audit_log` é de inclusão apenas (`grants.md`).
- **DAD-07 (P3) Estúdio e atendimento sem proteção de concorrência.** `save_my_kit` e `save_my_magazine` sempre inserem, sem chave de repetição; o limite por contagem não tem trava, ao contrário de `save_my_selection`; não há unicidade para (dono, nome) do kit de marca. `reply_site_quote_adjustment` trava a linha mas não confere o estado: dois operadores respondem o mesmo ajuste, o cliente recebe duas mensagens, e um ajuste fechado pode reabrir. Hoje há 0 operadores, por isso P3.
- **DAD-08 (P3) CNPJ alfanumérico recusado.** `isValidCnpj` descarta letras (`api/cnpj.ts:45-47`, repetido em `src/lib/cnpjLookup.ts`). Testado: `12ABC34501DE35`, número válido no formato novo, é recusado, e o formulário bloqueia o envio até o campo opcional ser apagado. A Receita previu esse formato para novas inscrições a partir de julho de 2026.

**Cobertura do direito do titular (tabelas de dezembro)**

| dado | exclusão da conta | exportação |
|---|---|---|
| Kits de marca, kits, revistas, mockups, datas | ✔ explícita e em cascata | ✔ (revista sem link e sem dias de abertura) |
| Arquivos no Storage | ✔ via cascata, trigger e fila; saem no cron diário | ✘ nem a lista |
| Seleção compartilhada criada pela conta | ✘ até 30 dias | ✘ |
| Contadores `site_rate_limits` do titular | ✔ | N/A |
| Recibos de consentimento | mantidos com o pedido anonimizado | ✘ (PR 785) |

**Checklist.** Transações ✔ · idempotência ✘ (pedido e contato), ✔ (ajuste, anexos, avisos) · validação no servidor ✔ · FK ✔ · exclusão lógica/física parcial (regra clara por tabela, link público fora) · concorrência parcial · deduplicação ✘ (consequência de DAD-01) · sanitização ✔ · UTF-8 ✔ (NFC em cor e nomes) · NULL ✔ · trilha de auditoria parcial.

**Gaps para 10/10**
- Repetição idempotente com teste de ponta a ponta contra o banco real do CI, sem resposta simulada.
- Teste de contrato que falhe quando um campo aceito pela API não tiver destino no banco.
- Direitos do titular derivados de uma lista única de tabelas, para nenhuma nova ficar de fora.
- Trilha de concessão de operador e trilhas que ninguém possa editar.

**Ações corretivas**

1. **[P1] [Data Integrity] — Tirar os carimbos do servidor do hash** · Impacto: alto · Esforço: P · Tipo: correção · Arquivos: `api/_lib/siteDatabase.ts`, `api/_lib/leadHandler.ts`, `tests/api/lead-requests.test.ts`. Calcular o hash sobre o que o cliente enviou, antes do enriquecimento pelo catálogo; senão uma troca de foto ou de nome do produto entre as tentativas também gera conflito.
   ```ts
   function requestHash(p: NormalizedLeadPayload): string { // p = antes de reconcileQuoteItems
     const { submittedAt: _s, consent, ...rest } = p;
     const { acceptedAt: _a, ...stableConsent } = consent;
     return createHash('sha256').update(JSON.stringify({ ...rest, consent: stableConsent })).digest('hex');
   }
   ```
   Aceite: dois envios com mesmo corpo e chave, com 1 s de intervalo, devolvem 201 e 200 `duplicate:true` com o mesmo protocolo; corpo diferente com a mesma chave segue 409; vale para orçamento e contato, contra o Postgres do CI.
2. **[P1] [Data Integrity] — Gravar e mostrar o que o cliente informou** · Impacto: alto · Esforço: M · Tipo: migration, API e tela · Arquivos: `create_site_quote_request`, `get_site_quote_request`, `get_my_quote_request`, `export_my_data`, `erase_customer_data`. Mesclar a PR 785 (caixa e recado) e acrescentar CNPJ e setor.
   ```sql
   alter table site_private.quote_requests
     add column company_tax_id text check (company_tax_id ~ '^[0-9A-Z]{12}[0-9]{2}$');
   ```
   Aceite: pedido de kit com CNPJ, caixa, recado e embalagem aparece completo no back-office, na conta e no aviso; teste percorre as chaves do contrato e exige destino para cada uma; o apagamento limpa os campos novos.
3. **[P2] [Data Integrity] — Retirada de consentimento sem quebrar pedido** · Impacto: médio · Esforço: P · Tipo: migration · Arquivos: `revoke_my_brand_kit_consent`. Apagar a linha dos arquivos livres, já que o trigger `customer_briefing_assets_queue_deletion` enfileira o blob, e preservar os que têm `quote_request_id`.
   ```sql
   delete from site_private.customer_briefing_assets a
   where a.customer_user_id = v_user_id and a.quote_request_id is null
     and a.id = any(v_ids_do_estudio); -- coletados antes de apagar kits e mockups
   ```
   Aceite: pgTAP com logo em kit e em pedido: após a retirada, o pedido mantém o arquivo e a biblioteca não lista arquivo sem conteúdo.
4. **[P2] [Data Integrity] — Completar exclusão e exportação** · Impacto: médio (LGPD) · Esforço: M · Tipo: migration · Arquivos: `erase_customer_data`, `delete_my_magazine`, `export_my_data`, `get_my_data_access`. Revogar o link antes de apagar a revista e incluir os itens listados em DAD-05.
   ```sql
   update site_private.shared_selections s set revoked_at = now(), branding = null, logo_consent_at = null
   where s.revoked_at is null and s.token::text in (
     select lower(m.selection_token) from site_private.customer_magazines m where m.owner_id = any(v_user_ids));
   ```
   Aceite: após excluir a conta, o link responde como inexistente; o arquivo exportado lista os anexos com nome, tipo, tamanho e data; teste compara as FKs para `auth.users` com as chaves da exportação.
5. **[P2] [Data Integrity] — Trilha de operador e trilhas imutáveis** · Impacto: médio · Esforço: P · Tipo: migration · Arquivos: `commercial_operators`, `admin_audit_log`, `pii_read_audit_log`. Trigger próprio que registre também `service_role`, e `revoke update, delete` nas trilhas; as rotinas de expurgo são `security definer` e seguem funcionando.
   Aceite: conceder ou desativar operador por qualquer via gera linha; UPDATE na trilha com `service_role` falha.
6. **[P3] [Data Integrity] — Concorrência e CNPJ novo** · Esforço: P/M · Tipo: migration e validação. Índice único `(owner_id, lower(nome))` no kit de marca, `pg_advisory_xact_lock` nos `save_my_*`, recusa de resposta a ajuste já `resolved` ou `closed`, e uma só função `isValidCnpj` em `shared/` que aceite letras nas 12 primeiras posições (valor = código ASCII − 48).
   Aceite: dois salvamentos simultâneos não passam do limite; a segunda resposta ao mesmo ajuste recebe conflito; `12ABC34501DE35` é aceito.

### 7. Documentação: 6,0/10 (peso 1)

**Por que essa nota.** O que é gerado por máquina está muito bem: dicionário, ERD e catálogo de workflows são refeitos e comparados no CI. Há 13 runbooks e instruções de agente enxutas. O que é escrito à mão envelheceu: runbooks mandam olhar no lugar errado, e só 4 das 27 rotas têm contrato. O volume esconde o estado real: 216 arquivos Markdown, 51,7 mil linhas, 71 documentos de plano, auditoria ou revisão. Não é menor porque `docs/agentes/` e a branch `contexto` dão um caminho confiável a quem começa pelo `AGENTS.md`.

**Evidências**
- ✅ Dicionário e ERD gerados do banco, com falha no CI se divergirem (`database.yml:60-76`).
- ✅ `docs/ci/README.md` gerado dos 22 workflows; `render-workflow-docs.mjs --check` passou nesta auditoria.
- ✅ Testes amarram documento a código (`tests/scripts/operational-docs.test.ts`, `docs-inventarios.test.ts`).
- ✅ Caminhos citados em runbooks e `docs/agentes/` existem, salvo 3 (script próprio sobre `git ls-files`).
- ❌ `docs/CONTRATOS_API.md` cobre 4 rotas de 27 (`quote-requests`, `contact-requests` e os dois webhooks). Sem contrato em lugar algum: `cnpj`, `campaign-token`, `approval-token`, `kit-ai`, `og-card`, `sector-demand`, `present-page`.
- ❌ O README cita só o banco canônico. O segundo Supabase, as funções de `api/`, a Área do Cliente e o back-office não aparecem; `npm run dev` sobe só o front e isso não é dito.
- ❌ `docs/agentes/mapa-repo.md` descreve 65 migrations, 28 testes pgTAP e 12 workflows; hoje são 113, 59 e 22.
- ❌ `docs/agentes/github-ci.md` anuncia "todos os arquivos" e omite 4: `cron-notifications`, `cron-commercial-alerts`, `cron-cron-watchdog`, `database-drift`.
- ❌ `docs/plano-z/00-index.md:6` diz "Nenhuma etapa executada"; o índice gerado registra 204 de 300 entregues.
- ❌ 267 de 374 colunas do dicionário sem comentário (71%).
- ❌ Sem CHANGELOG, CONTRIBUTING, SECURITY.md nem LICENSE, num repositório público.

**Runbooks, um a um**

| Runbook | Situação hoje |
|---|---|
| RELEASE | ❌ ledger e segredo errados (DOC-03); rollback manual sem comando |
| INCIDENTES | ❌ crons no lugar errado (DOC-02); falta "site fora do ar" |
| ROTACAO_SEGREDOS | ❌ `CRON_SECRET` incompleto (DOC-01); faltam `PRESENT_TOKEN_SECRET` e `RESEND_API_KEY` |
| RESTORE_SITE | ⚠️ prudente e atual (33 tabelas), nunca executado |
| VERIFICACAO_DB | ⚠️ manda abrir o Advisor à mão; `database-drift.yml` já faz isso todo dia |
| SITE_API_CUTOVER | ⚠️ usa `supabase@latest` (`:15`), contra a versão fixada no CI; nunca executado em produção (falta `SITE_SUPABASE_SERVICE_JWT`) |
| PEDIDO_TITULAR | ⚠️ diz que não há painel administrativo; `/admin/orcamentos` existe |
| AUTH_EMAIL_REAL | ⚠️ roteiro pronto, tabela de execução vazia |
| PREVIEW_ISOLADO | ⚠️ correto, mas o projeto de preview foi recusado por custo |
| REVISAO_MENSAL_BANCO | ⚠️ última revisão com dados em 22/11; a linha de 01/12 só registra o lembrete |
| BANCO_PRINCIPAL | ⚠️ referência de setembro (397 tabelas, 8 erros) |
| RECONCILIACAO_LEDGER, FEED_E_ESTUDIO | ✅ coerentes com o código |

**Achados**
- **DOC-01 · P2 · Runbook de rotação derruba os crons.** `docs/RUNBOOK_ROTACAO_SEGREDOS.md:25-30` manda trocar `CRON_SECRET` só na Vercel. Desde 09/12 três crons usam a cópia do GitHub (`cron-notifications.yml:31`); quem seguir o texto recebe 401 em notificações, alerta comercial e vigia.
- **DOC-02 · P2 · Runbook de incidente aponta para o lugar errado.** Com fila travada, manda ver o painel de crons da Vercel e abrir chamado lá (`docs/RUNBOOK_INCIDENTES.md:21-24`), mas a cadência de 15 min está no GitHub Actions. Quem atende perde tempo enquanto a confirmação do cliente não sai.
- **DOC-03 · P2 · Runbook de release descreve etapa que não existe.** Diz que o ledger é lido pela Management API com `SUPABASE_ACCESS_TOKEN` (`docs/RUNBOOK_RELEASE.md:18`, `:36`). O workflow lê por `psql` (`release.yml:119-147`), e o runbook de rotação afirma o contrário no item 10.
- **DOC-04 · P2 · Workflows prometem avisos inexistentes.** `release.yml` e `catalog-contract.yml:5` declaram issue automática sem ter `issues: write`; `secrets-rotation-reminder.yml:3` promete "a data da última troca de cada secret" e só cita dois nomes. A geração automática copia a promessa para `docs/ci/README.md`, e o dono acredita estar coberto.
- **DOC-05 · P3 · Alias errado.** `docs/agentes/vercel-deploy.md:9` cita `...git-main-juca1.vercel.app`; o real é `...git-main-promo-brindes-2027` (`release.yml:169`).
- **DOC-06 · P3 · Pilha histórica sem separação.** Há 90 arquivos soltos em `docs/`, 197 em `docs/audits/`, `shell.png` de 3 MB sem nenhuma referência e `plano-50-etapas.html` na raiz.

**Checklist** README parcial · API ✘ (4/27) · ADRs parcial (7 registros em `docs/decisoes/`, sem formato nem índice) · comentários ✔ · ER ✔ · runbook parcial · onboarding parcial (bom para agente, fraco para pessoa) · changelog ✘ · integrações parcial · dicionário ✔ (71% sem descrição)

**Gaps para 10/10** contrato das 27 rotas; runbooks conferidos por teste; um ponto de entrada; histórico fora do caminho; changelog.

**Ações corretivas**
1. **[P2] [Documentação] — Corrigir os três runbooks e o alias** · Impacto: alto em incidente · Esforço: 1 h · Tipo: docs · Arquivos: `RUNBOOK_ROTACAO_SEGREDOS.md`, `RUNBOOK_INCIDENTES.md`, `RUNBOOK_RELEASE.md`, `docs/agentes/vercel-deploy.md` · No `CRON_SECRET`: "troque na Vercel **e** em GitHub → Actions secrets; depois rode `release.yml` e dispare `cron-commercial-alerts.yml`". Aceite: `operational-docs.test.ts` exige que cada `secrets.X` usado em `cron-*.yml` tenha no runbook o passo do GitHub.
2. **[P2] [Documentação] — Proibir promessa falsa no bloco `# docs:`** · Impacto: médio · Esforço: 1 h · Tipo: teste · Arquivo: `scripts/ci/render-workflow-docs.mjs` · Se `avisa` ou `falha` cita issue, o workflow precisa de `issues: write`. Aceite: o check reprova `release.yml` e `catalog-contract.yml` como estão hoje.
3. **[P2] [Documentação] — Contrato das rotas** · Impacto: médio · Esforço: 1 dia · Tipo: docs · Arquivos: `docs/CONTRATOS_API.md`, teste novo · Tabela por rota: método, autenticação, corpo, respostas, limite, cache. Aceite: teste lista `api/*.ts` e falha quando uma rota não está no documento.
4. **[P2] [Documentação] — README como porta de entrada** · Impacto: médio · Esforço: 2 h · Tipo: docs · Arquivo: `README.md` · Dois bancos, `api/`, Área do Cliente, back-office, como rodar as funções localmente e "onde está o estado real". Aceite: dev novo sobe front, funções e banco local só com o README.
5. **[P3] [Documentação] — Arquivar histórico** · Impacto: médio · Esforço: 2 h · Tipo: limpeza · Arquivos: `docs/PLANO_*`, `docs/REVISAO_*`, `docs/AUDITORIA*`, `docs/EXECUCAO_*`, raiz · Mover para `docs/arquivo/<ano-mês>/` com aviso no topo, ajustando os testes e o ledger que citam caminhos. Aceite: `docs/` com menos de 30 arquivos no primeiro nível.
6. **[P3] [Documentação] — Números gerados, não digitados** · Impacto: baixo · Esforço: 30 min · Tipo: docs · Arquivos: `mapa-repo.md`, `github-ci.md` · Trocar contagens por comando ou por link ao inventário gerado. Aceite: nenhum número de migrations ou workflows escrito à mão.

### 8. Infraestrutura e DevOps: 5,0/10 (peso 1)

**Por que essa nota.** A base combina com uma empresa pequena: serverless, CDN, HTTPS, banco isolado do catálogo e quase tudo versionado. O que falta é o que protege o negócio num dia ruim. Ninguém comprovou que existe backup, o restore nunca foi ensaiado e os anexos de clientes não têm cópia. A hospedagem foi pausada por horas sem aviso próprio, e não há segundo ambiente. Não é menor porque o isolamento do banco e as recusas de destino errado são reais e testadas.

**Evidências**
- ✅ Schema 100% por migrations, com ledger conferido a cada release (`release.yml:119-147`; 113 = 113).
- ✅ Banco do site separado do catálogo, com recusa do projeto canônico no release, nos crons e na API (`release.yml:102-112`, `cron-external-check.yml:55-65`).
- ✅ Assets com hash imutáveis e HSTS (`vercel.json`, `headers`); `api/product-page` e afins com `maxDuration` declarado.
- ✅ Preview falha fechado se receber o banco de produção (`src/lib/siteSupabaseConfig.ts:11-13`, `api/_lib/siteDatabase.ts:86`).
- ❌ Backup: nenhum workflow ou script faz cópia. O plano do Supabase segue "NÃO VERIFICADO" (`docs/contexto/regras/manual/recusas-infra-20261201.md:72`).
- ❌ Restore nunca ensaiado: "runbook não é prova de recuperação executada" (`docs/RUNBOOK_INCIDENTES.md:12-14`).
- ❌ Storage "sem cópia hoje, fora da meta" (`docs/decisoes/2026-12-01-decisoes-delegadas.md:488`): PDFs de proposta e imagens de briefing.
- ❌ `/api/health` só confere configuração (`api/health.ts:25-26`): banco ou catálogo fora do ar ainda responde `{"ok":true}`.
- ❌ `release.yml` e `contexto.yml` leem a string de conexão administrativa do banco sem `environment:` (`release.yml:92`, `:124`; `contexto.yml:236`), logo ela é segredo do repositório, visível a workflow alterado em qualquer branch.
- ❌ Só existe `promo-brindes-v1.vercel.app` (medido ao vivo).

**Achados**
- **INF-01 · P1 · Backup e restauração sem prova.** Uma perda do banco pode apagar pedidos, contas e recibos de consentimento sem volta conhecida. O próprio projeto condiciona a meta de 24 h a "se o plano tiver backup diário" e nunca confirmou o plano. No plano gratuito do Supabase não há backup automático para restaurar.
- **INF-02 · P1 · Hospedagem pausada derruba o site inteiro, e a causa não está registrada.** Entre 24/12 ~21:23 UTC e 25/12 03:21-04:19 UTC o site respondeu 503 e nenhum cron rodou. O repositório se contradiz sobre o plano: "Hobby" em `vercel-deploy.md:12` e em três workflows; "já é Pro" em `docs/decisoes/2026-12-02-zd-respostas.md:19` e no título do #518. Conferido ao vivo em 25/12: a conta é **Pro**, então os textos que dizem Hobby estão errados. O motivo da pausa não aparece na API nem no repositório.
- **INF-03 · P2 · Credenciais administrativas ociosas na Vercel.** `POSTGRES_*`, `SUPABASE_JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` e `SUPABASE_SECRET_KEY` estão em produção desde 13/12 (medido ao vivo) e nenhuma é lida em `api/`, `src/` ou `shared/` (`git grep -w` = 0). Uma falha em qualquer função exporia o banco inteiro, não só o que a API usa.
- **INF-04 · P2 · Segredo do banco fora do ambiente protegido.** O projeto decidiu restringir por Environment (R2) e aplicou só em `cron-external-check` e `database-drift`; o release e o contexto ficaram de fora.
- **INF-05 · P2 · Sem ambiente intermediário.** Migration e tela nova são vistas com dado real pela primeira vez em produção. Projeto pago foi recusado por custo (D19); falta ao menos um caminho local documentado.
- **INF-06 · P3 · Sem domínio próprio.** O endereço depende do nome do projeto na Vercel; trocar de fornecedor num incidente quebraria todos os links, inclusive os de aprovação e presente já enviados.

**Checklist** IaC parcial · ambientes isolados ✘ (só produção) · segredos parcial · DNS/SSL parcial (sem domínio próprio) · CDN ✔ · sizing N/A (serverless) · DR ✘ · health checks parcial · imagens N/A (só container de teste, fixado por digest) · segmentação de rede N/A · backup off-site ✘

**Gaps para 10/10** backup cifrado fora do Supabase, restore cronometrado, plano e limites conhecidos, domínio próprio, ambiente de homologação.

**Ações corretivas**
1. **[P1] [Infraestrutura] — Backup próprio, cifrado e privado** · Impacto: crítico · Esforço: 4 h · Tipo: infra · Arquivos: workflow novo, `RUNBOOK_RESTORE_SITE.md` · **O repositório é público: artefato do Actions é baixável por terceiros, então o dump nunca pode ir como artefato.** Gerar, cifrar no runner e enviar a um bucket privado:
```bash
set -euo pipefail
pg_dump "$SITE_SUPABASE_DB_URL" --format=custom --schema=site_private --schema=auth \
  | age -r "$BACKUP_AGE_RECIPIENT" > site.dump.age
aws s3 cp site.dump.age "s3://$BACKUP_BUCKET/$(date -u +%F).dump.age" --endpoint-url "$R2_ENDPOINT"
```
   O runner precisa instalar `age` e um `pg_dump` da versão do servidor. Incluir os buckets `customer-proposals` e `customer-briefing-assets`; retenção igual à do aviso de privacidade. Aceite: cópia diária por 7 dias, chave privada fora do GitHub, alerta se faltar um dia.
2. **[P1] [Infraestrutura] — Ensaiar a restauração** · Impacto: crítico · Esforço: 3 h · Tipo: operação · Arquivo: `RUNBOOK_RESTORE_SITE.md` · Restaurar o dump no Supabase local (sem custo), conferir 33 tabelas, ledger e contagens. Aceite: RPO e RTO medidos e datados no runbook.
3. **[P1] [Infraestrutura] — Registrar causa da pausa e ligar alerta da conta** · Impacto: crítico · Esforço: 30 min · Tipo: conta · Arquivos: `vercel-deploy.md`, `RUNBOOK_INCIDENTES.md` · Aceite: plano e causa escritos num só lugar; notificação de uso ligada; textos contraditórios corrigidos.
4. **[P2] [Infraestrutura] — Remover as variáveis ociosas** · Impacto: alto em segurança · Esforço: 30 min · Tipo: segurança · Vercel, integração Supabase · Desvincular a sincronização, apagar as que o código não lê e rodar o release. Aceite: smoke verde e nenhuma `POSTGRES_*` no projeto.
5. **[P2] [Infraestrutura] — `environment: Production` no release** · Impacto: médio · Esforço: 1 h + segredos · Tipo: segurança · Arquivos: `release.yml`, `contexto.yml` · Usar `Production` no release e `automacao-main` no contexto; depois apagar a cópia do repositório. Aceite: workflow de outra branch não recebe `SITE_SUPABASE_DB_URL`.
6. **[P2] [Infraestrutura] — Saúde profunda** · Impacto: médio · Esforço: 2 h · Tipo: código · Arquivos: `api/health.ts`, `smoke-deployment.mjs` · `/api/health?deep=1` com uma leitura curta no banco e outra no catálogo (2 s cada), devolvendo só códigos. Aceite: catálogo indisponível → 503 `catalog_unavailable`.

### 9. Logging: 5,0/10 (peso 1)

**Por que essa nota.** Existe um ponto único de log, sem dado pessoal por desenho, e o caminho mais importante (pedido e contato) carrega um código que liga a tela ao registro. Não passa de 5 porque o log sai como texto e objeto soltos, sem formato, versão ou tempo de execução, porque as rotas que montam páginas e o sitemap falham sem registrar nada, e porque nada é copiado para fora da Vercel. Não é menor porque cada um dos 84 eventos tem nome próprio e nenhum expõe contato de cliente.

**Evidências**
- ✅ Módulo único com regra escrita de não registrar contato, corpo do pedido nem mensagem de exceção: `api/_lib/observability.ts:3-28`. Um teste reprova `console.*` direto em `api/` (`tests/api/architecture-boundaries.test.ts`).
- ✅ 84 eventos nomeados em 25 arquivos de `api/` (contagem por `grep -rhoE "logServer(Error|Warning|Info)\('[a-z_]+'"`).
- ✅ Pedido e contato devolvem `X-Request-Id` e usam o mesmo código em todos os registros do fluxo (`api/_lib/leadHandler.ts:82-89,137,182`; `api/notifications.ts:417-455`; `api/_lib/commercialTeamAlerts.ts:391-428`).
- ✅ Medido ao vivo: em 3 dias a produção gerou 838 registros informativos e 158 de erro, legíveis e filtráveis por evento.
- ❌ Só 3 arquivos usam o código de correlação; as outras 24 rotas não têm como ligar a reclamação de um cliente ao registro.
- ❌ Falha silenciosa: `api/sitemap.ts`, `api/site-page.ts`, `api/present-page.ts` e `api/og-card.ts` não chamam o log em nenhum ponto. Medido ao vivo entre 18 e 25/12: o sitemap respondeu 503 sete vezes e 504 duas vezes, sem um único registro com nome.
- ❌ Formato: `console.error(evento, detalhes)` imprime o objeto do jeito do Node, não uma linha JSON. Não há campo de duração, rota, versão do deploy nem ambiente.
- ❌ Sem cópia externa: a Vercel não tem nenhum destino de log configurado para o projeto (consulta ao vivo: lista de *drains* vazia).

**Linha de base (24/09)** — nenhum dos 22 achados tratava de log.

**Achados**
- **LOG-01 · P2 · Sitemap e páginas montadas no servidor falham em silêncio.** O Google recebe "temporariamente indisponível" e ninguém sabe. Evidência: `api/sitemap.ts`, ramo `!catalogAvailable`, responde 503 sem registrar; 9 falhas em 130 chamadas na semana (6,9%).
- **LOG-02 · P2 · Reclamação de cliente não encontra o registro.** Sem código de correlação fora do envio de pedido, um erro em CNPJ, anexo, seleção compartilhada ou proposta só pode ser procurado por horário.
- **LOG-03 · P3 · Registro sem estrutura.** Medir "quantas vezes" ou "quanto demorou" depende de busca textual. A duração do servidor só existe porque a Vercel a mede por fora.
- **LOG-04 · P3 · Histórico preso ao painel.** Investigação depois da janela de retenção da Vercel é impossível. A semana sem crons (OPE-02) precisou ser reconstruída pelo retrato do banco.

**Checklist** formato estruturado parcial · níveis ✔ (3) · correlação parcial (3 de 27 rotas) · sem dado pessoal ✔ · centralização parcial (só Vercel) · retenção definida ✘ · contexto de erro parcial (classe do erro, sem duração) · log de negócio ✔ (trilhas no banco) · log no cliente parcial (`frontend_error`, sem pilha) · amostragem N/A (volume baixo).

**Gaps para 10/10** — linha JSON única com `event`, `route`, `correlationId`, `durationMs` e `release`; correlação em todas as rotas; toda resposta 5xx com registro; cópia fora da Vercel.

**Ações corretivas**
1. **[P2] [Logging] — Registrar toda resposta 5xx, começando pelo sitemap** · Impacto médio · Esforço P · Correção · `api/sitemap.ts`, `api/site-page.ts`, `api/present-page.ts`, `api/og-card.ts`.
   ```ts
   } catch (error) {
     catalogAvailable = false;
     logServerError('sitemap_catalog_unavailable', { errorClass: errorClass(error), resource: preferredResource });
   }
   ```
   Aceite: catálogo simulado em 503 gera um registro nomeado em cada rota; teste de arquitetura reprova rota que responde 5xx sem `logServerError`.
2. **[P2] [Logging] — Correlação em todas as rotas** · Impacto médio · Esforço M · Melhoria · novo `api/_lib/withRequestContext.ts` e as 27 rotas. Gerar o código na entrada, devolver em `X-Request-Id` e guardar em `AsyncLocalStorage` para o módulo de log somar sozinho. Na tela de erro, mostrar os 8 primeiros caracteres. Aceite: qualquer resposta de `/api/*` traz o cabeçalho e o registro do erro contém o mesmo valor.
3. **[P3] [Logging] — Uma linha JSON por evento** · Impacto médio · Esforço P · Refatoração · `api/_lib/observability.ts`.
   ```ts
   const line = (level: string, event: string, details: Record<string, unknown>) =>
     JSON.stringify({ level, event, release: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7), ...details });
   ```
   Aceite: os testes que conferem o log passam lendo JSON; nenhum outro arquivo muda.
4. **[P3] [Logging] — Guardar os registros fora da Vercel** · Impacto médio · Esforço P · Infra · conta da Vercel (custo a decidir pelo dono). Aceite: um erro de 30 dias atrás é encontrado em até 5 minutos.

### 10. Observabilidade: 4,0/10 (peso 1)

**Por que essa nota.** Há bons sensores: batimento por cron, saúde da fila, vigia externo que lê o banco e funil de visitas sem dado pessoal. Falta a outra metade, que é alguém ficar sabendo. O canal de alerta está escrito em 8 pontos do código e não tem destino em produção, a rota de saúde diz "ok" com o banco fora, e não há rastreador de erros. Em dezembro o site ficou horas fora do ar e os crons pararam por uma semana sem um aviso. Não é menor porque os dados existem e puderam ser consultados nesta auditoria.

**Evidências**
- ✅ Batimento de cada rotina e regra de atraso no banco (`site-supabase/supabase/migrations/20261122040000_add_cron_heartbeat_and_watchdog.sql`), com vigia a cada 30 min e verificação externa de hora em hora (`cron-external-check.yml`).
- ✅ Oito pontos disparam alerta operacional (`grep -rn "sendOperationalAlert(" api`): fila, crons, retenção e catálogo indisponível.
- ✅ Funil de visitas ligado e recebendo eventos (medido ao vivo, 30 dias): 126 `load_failed`, 88 `catalog_result_viewed`, 35 `navigation_used`, 11 `product_viewed`, 11 `frontend_error`, 1 `briefing_started`, nenhum `quote_submitted`.
- ✅ Erro de tela vira evento sem dado pessoal (`src/lib/clientObservability.ts`; barreiras em `src/App.tsx` e `src/components/AppErrorBoundary.tsx`).
- ❌ `OPERATIONS_ALERT_WEBHOOK_URL` não existe em produção (lista de variáveis conferida ao vivo). `sendOperationalAlert` devolve `false` e segue (`api/_lib/operationalAlerts.ts:19-20`).
- ❌ `/api/health` só confere configuração (`api/health.ts:25-26`). Ao vivo respondeu `{"ok":true}`, o mesmo que responderia com o banco ou o catálogo fora.
- ❌ Nenhum rastreador de erros: 0 ocorrência de Sentry ou equivalente em `src/`, `api/` e `package.json`. O evento `frontend_error` leva só a classe do erro, sem pilha nem versão.
- ❌ Sem meta de serviço medida. O `RUNBOOK_INCIDENTES` cita prazos da fila, mas nenhum painel ou alerta calcula disponibilidade.
- ❌ Speed Insights está instalado (`src/App.tsx:201`), mas a leitura dos dados é negada pelo plano: a consulta ao vivo devolveu 402. O site coleta e ninguém vê.

**O que os números de produção já mostram** (Vercel, 18/12 00:00 a 25/12 08:00 UTC)

| Rota | Chamadas | Falhas do servidor | Taxa |
|---|---|---|---|
| `/api/product-page` | 8.238 | 138 (503) | 1,7% |
| `/api/sitemap` | 130 | 9 (7×503, 2×504) | 6,9% |
| `/api/site-page` | 1.728 | 0 | 0% |
| `/api/commercial-alerts` (cron) | 1.133 | 0 | 54% das ~2.110 execuções previstas |
| `/api/notifications` (cron) | 568 autorizadas | 0 | 81% das ~700 previstas |
| `/api/retention` (cron) | 6 com sucesso | 0 | 6 de 8 noites |
| `/api/quote-requests`, `/api/contact-requests` | 0 | — | nenhum pedido ou contato na semana |

As chamadas 401 em `/api/notifications` (120) e `/api/retention` (117) são sondas sem credencial, em volume compatível com o teste que cada release faz; não investiguei a origem de cada uma.

**Linha de base (24/09)**

| Achado | Situação | Evidência |
|---|---|---|
| A-013 Analytics não carregava em produção | RESOLVIDO | O painel recebeu os eventos listados acima nos últimos 30 dias (medido ao vivo) |

**Achados**
- **OBS-01 · P1 · Os alertas falam sozinhos.** O código detecta catálogo fora, fila parada e cron atrasado, e a mensagem não sai do servidor. Na semana houve 138 fichas de produto com erro e 19 respostas 503 do vigia, todas sem aviso ao dono.
- **OBS-02 · P1 · Ninguém de fora olha o site.** Não há monitor externo. O GitHub, que chama as rotinas, trata o 503 da pausa como sucesso (OPE-01). O dono descobre pelo cliente.
- **OBS-03 · P2 · Saúde rasa.** O teste do release e a observação de 60 minutos usam `/api/health`, então aprovam uma versão que não consegue ler produto nem gravar pedido.
- **OBS-04 · P2 · Erro de tela sem pista.** Os 11 `frontend_error` do mês não dizem arquivo, linha nem versão. Sem isso, reproduzir é sorte.
- **OBS-05 · P2 · Funil sem leitura.** Zero orçamentos em 30 dias pode ser falta de visita (cerca de 85 visitantes, somando os dias) ou formulário travado. Nada distingue os dois casos nem avisa quando a conversão zera.

**Checklist** métricas parcial · rastreamento distribuído ✘ · alertas ✘ (sem destino) · painel parcial (Vercel) · uptime externo ✘ · erros agregados ✘ · saúde profunda ✘ · SLO ✘ · métricas de negócio parcial · batimento de rotinas ✔.

**Gaps para 10/10** — alerta que chega ao celular; monitor externo; rastreador com versão e mapa de código; meta mensal de disponibilidade; resumo semanal do funil.

**Ações corretivas**
1. **[P1] [Observabilidade] — Dar destino aos alertas** · Impacto alto · Esforço P · Operação · variáveis `OPERATIONS_ALERT_WEBHOOK_URL` e `OPERATIONS_ALERT_WEBHOOK_TOKEN` na Vercel, apontando para um fluxo que manda WhatsApp ou e-mail. O corpo já sai pronto: `{ version, event, occurredAt, details }`. Aceite: falha simulada do catálogo em preview chega ao dono em até 2 minutos; o registro mostra `alerted: true`.
2. **[P1] [Observabilidade] — Monitor externo** · Impacto alto · Esforço P · Operação · a mesma entrega da ação 2 da dimensão 13: a cada 5 min, `/api/health` e uma ficha de produto. Aceite: queda simulada avisa em até 10 minutos.
3. **[P2] [Observabilidade] — Saúde profunda** · Impacto médio · Esforço P · Código · `api/health.ts`, `scripts/smoke-deployment.mjs`. É a ação 6 da dimensão 8.
   ```ts
   const [site, catalogo] = await Promise.allSettled([pingSiteDatabase(2_000), pingCatalog(2_000)]);
   ```
   Aceite: catálogo fora devolve 503 `catalog_unavailable`; o release não promove.
4. **[P2] [Observabilidade] — Rastreador de erros no site e na API** · Impacto médio · Esforço M · Ferramenta · `src/lib/clientObservability.ts`, `api/_lib/observability.ts`, `vercel.json` (`connect-src`). A empresa já tem conta de Sentry acessível; ligar com limpeza de dado pessoal igual à de `redactAnalyticsUrl`. Dependência nova, a aprovar. Aceite: erro provocado aparece com arquivo, linha e versão, sem e-mail nem telefone.
5. **[P2] [Observabilidade] — Resumo semanal do funil** · Impacto médio · Esforço M · Produto · rotina que lê o Analytics e envia visitas, fichas vistas, briefings iniciados, pedidos e falhas. Aceite: um e-mail toda segunda; alerta se houver briefing iniciado e nenhum pedido em 7 dias.

### 11. Lógica de Negócio: 5,0/10 (peso 1)

Tela × serviço em produção hoje (variáveis de produção conferidas por nome, código lido no HEAD):

| Tela/rota | Situação | Por quê |
|---|---|---|
| `/orcamento` | Funciona, com os defeitos BIZ-01 a BIZ-04 | endpoint e e-mail configurados |
| `/montar-kit` "Ou descreva em uma frase" | **Degrada mal**: o campo aparece para todos, mas sem Fator X sempre devolve "Não deu para sugerir com segurança desta vez" | `api/kit-ai.ts` cai em `fallbackKit()` quando não há IA; `src/components/kit/KitPrompt.tsx` não esconde o bloco |
| Busca inteligente (`api/search-intent.ts`) | Degrada bem: segue o dicionário local | sem IA, `applySearchIntent(plan, null)` |
| CNPJ no orçamento | Funciona (BrasilAPI), com "preencha à mão" na falha; o número digitado não é guardado (BIZ-06) | `api/cnpj.ts`, `src/lib/cnpjLookup.ts:53` |
| "Empresas do seu setor pedem" | Oculto por falta de volume (a view exige 5 pedidos em 90 dias) | `v_site_demand_by_sector`, `HAVING count(DISTINCT id) >= 5` |
| `/ideia`, `/escolher`, `/quiz` | **Quebradas**: caem em "página não encontrada", mas estão no rodapé, no sitemap e em botões (BIZ-05) | flags `VITE_IDEAS_AI`, `VITE_SWIPE`, `VITE_QUIZ_V2` ausentes; `src/App.tsx:223,224,242` |
| `/estudio` | Desligada e sem link visível (o cartão que aponta para ela usa a mesma flag) | `src/App.tsx:253`, `src/pages/CustomerAccountPage.tsx:117` |
| `/feed` | Funciona; dentro dele "Continuar o quiz" leva a `/quiz`, que não existe | `src/components/feed/useFeedSource.ts:47` |
| `/duelo`, `/tendencias` | Funcionam (conteúdo versionado; cartões vencidos saem sozinhos) | `src/lib/trends.ts:104-118` |
| `/aprovar`, `/revista`, `/presente` | Funcionam pelo código (segredo do presente existe); em `/aprovar` o botão "Montar a minha campanha" leva a 404 | `src/pages/ApprovalPage.tsx:208,210,356` |
| Webhooks Resend e WhatsApp | Desligados: respondem 503; devolução de e-mail nunca chega ao banco | `api/notification-events-resend.ts:55-56` |

**Por que essa nota.** O desenho é bom: máquina de estados no banco, protocolo com dígito verificador, fila com reserva e repetição, aritmética de kit conferida em três camadas e preço que nunca é inventado. Mas o caminho que importa, "cliente pede, vendedor atende", está furado em produção. Nenhum operador está cadastrado, o e-mail interno não leva prazo, observação nem mensagem, e uma falha desse e-mail não avisa ninguém. A proteção contra pedido duplicado quebrou em 03/12 e nenhum teste viu. Não é menor porque o pedido é gravado com integridade e o e-mail interno tem destino padrão no código; não é maior porque a venda depende de peças que hoje não fecham.

**Evidências**
- ✅ Máquina de estados no banco, com tabela de transições e trigger que recusa o resto (`site-supabase/supabase/migrations/20260916100000_add_quote_event_sequence_and_status_state_machine.sql:105-126`; função viva `site_private.enforce_status_transition`).
- ✅ "Proposta disponível" só existe se o PDF estiver no Storage e o pedido em andamento (função viva `publish_site_quote_proposal`: `proposal_file_not_found`, `proposal_requires_in_progress`).
- ✅ Protocolo `PB` + ano + sequência + dígito mod 11, único no banco (`assign_quote_protocol`, constraint `quote_requests_protocol_format_check`).
- ✅ Kit: `quantidade = kits × unidades`, no mínimo 2 componentes, conferido em `api/_lib/contracts.ts`, na RPC `create_site_quote_request` e no CHECK `quote_items_kit_composition_check`.
- ✅ Quantidade mínima, nome, SKU e cor são relidos do catálogo no servidor antes de gravar (`api/_lib/catalogValidation.ts:99-140`).
- ✅ Horas úteis em São Paulo com feriado nacional e móvel (`shared/businessHours.ts`, `shared/holidays.ts`). Simulado: 24/12 17h até 28/12 10h = 2 h úteis.
- ✅ Agenda de 2027 publicada (`content/datas/2027.json`) e ano calculado no fuso de São Paulo (`shared/campaignYears.ts`).
- ❌ Zero operadores: `commercial_operators` ocupa 0 B de dados, assim como propostas, ajustes e auditoria comercial. O back-office nunca foi usado.
- ❌ E-mail interno sem prazo, observação, verba, cidade, kit ou mensagem (`api/_lib/commercialTeamAlerts.ts:207-253`).
- ❌ Repetir o envio dá conflito em vez de reconhecer o pedido já gravado (`api/_lib/contracts.ts:366,486` + `api/_lib/siteDatabase.ts:120-122`).
- ❌ Rodapé de todas as páginas com dois links que caem em 404 (`src/lib/navigation.ts:37,40`).

Nota de leitura do retrato: as contagens "0" de `stats.md` são estimativas. `status_transitions` também aparece com 0 linhas e está em uso. As tabelas com 0 B de dados estão vazias de fato (operadores, propostas, ajustes, kits, auditoria comercial); `quote_items`, `contact_requests` e `consent_receipts` têm 8 KB e **não** se pode afirmar que estão vazias sem `count(*)`.

**Linha de base (24/09)**

| Achado | Situação | Evidência |
|---|---|---|
| A-008 página fracionária no histórico | RESOLVIDO | `normalizeCustomerHistoryPage` (`src/lib/customerAccount.ts:341`) e volta à última página real (`src/pages/CustomerAccountPage.tsx:97-105`) |
| A-011 catálogo sem prazo máximo | RESOLVIDO | 12 s cobrindo tentativas e corpo (`src/lib/catalogTransport.ts:20,63-90`) |
| A-019 envio excede a espera do cliente | RESOLVIDO | servidor 24 s (`api/_lib/leadHandler.ts:13`), navegador 28 s (`src/lib/http.ts:4`), função 30 s (`vercel.json`); confirmação e alerta só começam se couberem |
| A-020 landing de ideias sem estado vazio | RESOLVIDO | "Esta curadoria está sendo atualizada" em `src/pages/IdeaLandingPage.tsx` |
| A-021 cor não conferida | RESOLVIDO | cor sem correspondência inequívoca é recusada com 422 (`api/_lib/catalogValidation.ts:107-119`); mas a tela não diz isso ao cliente (VAL-01) |

**Achados**
- **BIZ-01 · P1 · O pedido chega ao time sem o que é preciso para orçar, e ninguém consegue abrir o resto.** O e-mail interno leva protocolo, empresa, contato e itens. O banco até entrega `desiredDeadline` na carga, mas `parseCommercialAlertJob` descarta. Observações (onde o site junta verba, prazo, origem e ideia), cidade, setor, composição de kit e "alternativa" ficam só no back-office, que exige operador cadastrado: `assert_site_operator` recusa todos hoje. No formulário de contato é pior: a **mensagem** do cliente é omitida de propósito e só aparece em `/admin/contatos`. Simulado: job com prazo 20/01/2027 gerou e-mail sem a data.
- **BIZ-02 · P1 · "Envie de novo, não vamos duplicar" é falso.** Desde 03/12 (commit 611e26c8, #384) o servidor carimba `submittedAt` e `consent.acceptedAt` com a hora atual **antes** de calcular o hash do pedido. O mesmo envio repetido gera outro hash, e a RPC responde `client_request_id_conflict`. Simulado: mesmo corpo, 60 ms depois, hashes `e0f13170467d` e `6c4e4c2aef05`. Na tela (`src/pages/QuotePage.tsx:782`) o conflito apaga a chave e pede novo clique, que grava um **segundo pedido** e dispara um segundo e-mail ao time. No contato, o cliente lê "não conseguimos enviar por uma falha nossa" quando a mensagem já tinha chegado. Vale para orçamento e contato.
- **BIZ-03 · P1 · Catálogo fora do ar = pedido perdido.** O envio só grava depois de reler os itens no outro banco (`api/_lib/leadHandler.ts:133-136`). Se a leitura falha, responde 503 e nada é salvo. A tela trata esse 503 como incerteza e diz "não sabemos se chegou… não vamos duplicar", quando com certeza não chegou, e nesse estado esconde o atalho do WhatsApp (`!uncertainSubmission` em `src/pages/QuotePage.tsx`). Contexto: 137 erros `public_catalog_unavailable` em 7 dias mostram que esse banco falha.
- **BIZ-04 · P1 · Se o e-mail interno falhar, ninguém fica sabendo.** Recusa do Resend vira `pending` (`commercialTeamAlerts.ts:287-288`), o cron soma como pendente, não como falha, e grava batimento de sucesso (`api/commercial-alerts.ts:129,140`). Após 5 tentativas a entrega vira `exhausted`, e a função viva `site_notification_queue_health` só olha `audience = 'customer'` e `request_kind = 'quote'`. Sem `RESEND_WEBHOOK_SECRET` a devolução não volta, e sem `OPERATIONS_ALERT_*` o alerta não sai do log. Simulado: Resend 403 resultou em `pending` + `commercial_email_403`, sem outro sinal.
- **BIZ-05 · P1 · Links do próprio site levam a "não encontrado".** Rodapé: "Me dá uma ideia" e "Modo escolha" (`src/lib/navigation.ts:37,40`, desenhados sem olhar flag em `src/components/Layout.tsx:397`). Sitemap e mapa do site: `/quiz`, `/escolher`, `/ideia` (`api/sitemap.ts:62-65`, `shared/siteMap.ts:19-21`). O servidor entrega título e resumo com HTTP 200 e a tela troca para 404, o que o buscador lê como erro disfarçado. O botão principal de `/aprovar` cai no mesmo lugar. Ao contrário, `VITE_MAGAZINE` existe em produção mas nenhum trecho de `src/` a consulta para esconder a revista: desligá-la não desliga nada.
- **BIZ-06 · P2 · Dado pedido e jogado fora.** O CNPJ é validado e sai no payload (`api/_lib/contracts.ts:592`), mas não existe coluna nem gravação: nenhuma função ou tabela viva o cita, e `persistLead` só guarda o setor (`siteDatabase.ts:264`). Caixa, recado e embalagem do kit também somem na RPC viva; a PR 785 corrige caixa e recado, não o CNPJ.
- **BIZ-07 · P2 · Do orçamento à proposta ainda é trabalho manual e silencioso.** O PDF precisa ser posto no Storage por fora e o caminho digitado (`src/pages/BackofficePage.tsx:557-562`). O cliente não recebe aviso quando a proposta sai ou o ajuste é respondido: só três triggers inserem na fila (pedido, contato e ajuste, este para o time). O logo anexado pelo cliente não aparece no back-office: `get_site_quote_request` não devolve anexos nem kit, e a policy do bucket só libera o dono.
- **BIZ-08 · P2 · Prazo prometido ignora feriado.** `addBusinessDays` pula só fim de semana (`src/lib/quoteBriefing.ts`), enquanto `shared/holidays.ts` já existe. Simulado: 7 dias úteis a partir de 23/12/2026 dão **01/01/2027** no site; o certo é 05/01. Com Carnaval, 10 dias de 28/01/2027 dão 11/02 em vez de 15/02. Atinge ficha do produto, aviso de prazo curto e aprovação.
- **BIZ-09 · P2 · Dois protocolos para o mesmo pedido.** A tela final mostra o UUID interno como "Protocolo" (`src/pages/QuoteSentPage.tsx:102`); o e-mail, a conta e a busca do back-office usam `PB…`. Quem ligar com o número da tela não é encontrado.
- **BIZ-10 · P3 · Verba sem sentido no modo "total".** As faixas são por pessoa (até R$ 25 … acima de R$ 200), mas o formulário deixa marcar "Total da ação", e o time recebe "De R$ 26 a R$ 50 no total da ação". No quiz (desligado), `peopleFor` afirma que verba maior por pessoa "cabe" em mais pessoas; simulado: R$ 26-50 por pessoa para 500+ respondeu que cabe para 51-200.
- **BIZ-11 · P3 · Preço: o site se contradiz.** A #775 pôs "Quanto custa, a partir de" na ficha (`src/pages/ProductPage.tsx:351`), lido direto do navegador na view `v_site_price_bands` do catálogo (100/300/500 un.). Se a view não existir, o bloco some. Se existir, a FAQ "Por que os produtos não mostram preço?" (`src/components/ContextualFaq.tsx:8`) fica falsa, e faixa com `valid_until` vencida continua na tela porque o código não compara a data.

**Checklist** camada própria: parcial (regras em `shared/`, `src/lib` e SQL, mas mínimo, kit e CNPJ em cópias) · testes de regra: ✔ · casos de borda: parcial (repetição, feriado, catálogo fora) · configurável: parcial (SLA e limites em constante) · linguagem ubíqua: ✔ · máquinas de estado: ✔ · datas/fuso: parcial (fuso ✔, feriado ✘ no prazo) · decimal/dinheiro: N/A (não calcula preço; exibe faixa pronta) · fonte única no backend: ✔ para itens · aprovações: parcial (link de aprovação ✔, proposta manual).

**Gaps para 10/10**: operador ativo e fluxo real exercitado do pedido à proposta; alerta comercial completo e com falha visível; repetição segura provada ponta a ponta; pedido aceito mesmo com catálogo fora; navegação ligada às flags; aviso ao cliente quando a proposta sai.

**Ações corretivas**
1. **[P1] [Negócio] — Cadastrar operador e completar o e-mail interno** · Impacto alto · Esforço P · Tipo negócio · `scripts/site-operator.mjs`, `api/_lib/commercialTeamAlerts.ts`, migration das funções `commercial_team_*_payload`. Rodar `npm run db:site:operator -- add` para quem atende (a pessoa precisa entrar uma vez em `/entrar`). Aproveitar já `desiredDeadline`; incluir observações, cidade e kit na carga, e a mensagem no contato (o destino é o próprio time; decisão de minimização de 17/11 precisa do aval do dono).
   ```ts
   `Precisa receber até: ${job.desiredDeadline || 'não informado'}`,
   `Observações: ${job.notes || '-'}`,
   ```
   Aceite: pedido de teste gera e-mail com prazo e observação, e o operador abre o mesmo pedido em `/admin/orcamentos`.
2. **[P1] [Negócio] — Calcular o hash só com o que o cliente enviou** · Impacto alto · Esforço P · Tipo bug · `api/_lib/siteDatabase.ts:120`.
   ```ts
   function requestHash(payload: NormalizedLeadPayload): string {
     const { submittedAt: _s, consent, ...rest } = payload;
     return createHash('sha256').update(JSON.stringify({ ...rest, noticeVersion: consent.noticeVersion })).digest('hex');
   }
   ```
   Calcular antes de `reconcileQuoteItems`, para mudança de catálogo entre tentativas não gerar conflito. Aceite: dois POST iguais com relógio avançado devolvem 201 e 200 `duplicate:true`, com 1 linha e 1 alerta.
3. **[P1] [Negócio] — Aceitar o pedido com o catálogo fora** · Impacto alto · Esforço M · Tipo resiliência · `api/_lib/leadHandler.ts`, `catalogValidation.ts`. Só na indisponibilidade (não na recusa), gravar o retrato enviado com `request_metadata.catalogValidation = 'pending'` e avisar no e-mail "itens não conferidos". Aceite: catálogo simulado em 503 resulta em 201 e e-mail com a marca.
4. **[P1] [Negócio] — Tornar visível a falha do alerta comercial** · Impacto alto · Esforço M · Tipo operação · migration em `site_notification_queue_health` (incluir `audience='commercial_team'` e os três tipos), `api/commercial-alerts.ts` (contar falha; batimento `false` com esgotado), `cron-external-check.yml` (abrir issue). Aceite: Resend 403 por 5 tentativas abre a issue em até 1 h.
5. **[P1] [Negócio] — Navegação obedecer às flags** · Impacto médio · Esforço P · Tipo bug · `src/lib/navigation.ts`, `shared/siteMap.ts`, `api/sitemap.ts`, `ApprovalPage.tsx`, `CampaignResultPage.tsx`, `useFeedSource.ts`. Campo `flag?: FeatureFlag` por destino, filtro único, e destino alternativo `/catalogo`. Aceite: teste que, com todas as flags desligadas, percorre os links internos e não acha rota inexistente.
6. **[P2] [Negócio] — Protocolo único e prazo com feriado** · Impacto médio · Esforço P · Tipo bug · RPC `create_site_quote_request` devolver `protocol`; `QuoteSentPage.tsx`; `addBusinessDays` usar `isBusinessDay` de `shared/businessHours.ts`. Aceite: tela e e-mail mostram o mesmo `PB…`; 23/12/2026 + 7 dias úteis = 05/01/2027.

### 12. Manutenibilidade: 5,5/10 (peso 1)

**Por que essa nota.** O código é bem comentado, quase não tem peça órfã e o débito é escrito com identificador. O problema é concentração e volume: o formulário que gera o pedido é uma única função de 902 linhas com complexidade 98, alterada 63 vezes desde 08/09, e já produziu uma regressão silenciosa (QUA-01). Há 48.836 linhas de planos e auditorias para 53,9 mil linhas de produto, com quatro planos de caixas abertas ao mesmo tempo. Seis experiências estão escritas, testadas e desligadas, e uma delas não está pronta para ligar. Não é menor porque a duplicação é baixa (3,7%) e as dependências estão em dia.

**Evidências**
- ❌ Arquivos de produto (sem testes): `src` 328 arquivos e 41.995 linhas (65 acima de 200, 9 acima de 500); `api` 72 e 9.313 (13 acima de 200, 2 acima de 500); `shared` 34 e 4.653, das quais 2.022 geradas. Maiores: `src/pages/QuotePage.tsx` 1.022, `src/pages/BackofficePage.tsx` 954, `src/pages/KitBuilderPage.tsx` 653, `src/pages/SwipePage.tsx` 633, `src/components/QuoteDrawer.tsx` 616.
- ❌ Funções (AST, `src`+`api`+`shared`): 72 com mais de 100 linhas, 14 com mais de 300, 33 com complexidade acima de 25. `QuotePage` 902 linhas/98; `KitBuilderPage` 614/63; `QuoteDrawer` 580/44; `SharedSelectionPage` 214/73; `submit` do orçamento 194/45 (`src/pages/QuotePage.tsx:618`).
- ❌ Mudança concentrada no que é grande: desde 08/09, `src/styles.css` entrou em 89 commits, `QuotePage.tsx` em 63, `Layout.tsx` em 46, `QuoteDrawer.tsx` em 44.
- ❌ CSS: 37 arquivos, 376.807 bytes. `src/styles.css` tem 3.160 linhas, 258 seletores declarados mais de uma vez (58 três vezes ou mais; `.hero` 6 vezes), e o conjunto usa 350 cores hexadecimais distintas, 26 pontos de quebra e 48 `!important`.
- ✅ Duplicação baixa: 14.990 de 408.196 tokens, 3,67%.
- ❌ O que se repete é justamente regra de borda: `function header(` em 15 arquivos de `api/`, checagem de origem em 7 rotas, comparação do segredo do cron em 3, `dateLabel` em 9, `rpcError` em 7, validação de CNPJ e cálculo da Páscoa em 2 lugares cada (`api/cnpj.ts:50` e `src/lib/cnpjLookup.ts:37`; `shared/holidays.ts:23` e `src/lib/commemorativeDates.ts:235`).
- ✅ Código morto pequeno: 1 módulo órfão de verdade entre 471 (`api/_lib/validatedHandler.ts`, 80 linhas, "padrão" que nenhuma rota usa) e 12 exportações sem uso algum entre 1.812.
- ❌ Chave morta: `VITE_MAGAZINE` está configurada em produção e nada a lê. O teste que procura chave sem porta abre exceção para ela (`src/lib/featureFlags.test.ts:58`).
- ❌ Documentos: 253 arquivos e 60.320 linhas, 157 deles planos, auditorias ou revisões; 41 sem nenhuma citação. 561 caixas abertas contra 422 fechadas. `docs/` ocupa 66 MB por causa de capturas, e `shell.png` (3 MB, sem uso) está na raiz.
- ✅ Dependências: 13 de produção, lockfile, Dependabot semanal com espera; só `@fontsource/dm-serif-display` não é importada (serviu de origem para a fonte já copiada em `public/fonts`).

**Linha de base (24/09)**

| Achado | Situação | Evidência |
|---|---|---|
| A-002 Node do release fora do exigido pelo lockfile | RESOLVIDO | `.nvmrc`, `package.json` (`engines`) e `.github/workflows/release.yml:176` em 24.15.0; `jsdom` 31.3.0 |
| Plano `PLANO_100.md` como roteiro único | PIOROU | Depois dele nasceram ao menos 7 planos grandes; `docs/auditoria-design/PLANO-150.md` tem 150 etapas, todas abertas |

**Achados**
- **MAN-01 · P2 · Catálogo contínuo do celular não pode ser ligado como está.** Executei `src/lib/catalogInfinite.ts` real em memória com React simulado e rede atrasada. Três defeitos: (a) trocar de filtro sem busca digitada **soma** os produtos do filtro anterior — `SIM_FILTRO`: 12 azuis + 12 verdes com total 12 (`:89-91`, o ramo `!query.search?.trim()` anexa mesmo quando `append` é falso); (b) uma página atrasada do filtro antigo entra no novo — `SIM_RACE`: 24 azuis, total 100, `stale` preso em verdadeiro (`fetchNext` não passa sinal de cancelamento); (c) a busca por intenção com IA se cancela sozinha — `SIM_INTENT`: `abortado: true`, 0 produtos (`:135` muda `intentTried`, que está nas dependências em `:148`, e a limpeza aborta a chamada). Os testes passam porque a simulação da IA responde na hora e o caso de troca usa busca digitada. Impacto: hoje nenhum, a chave `VITE_CATALOGO_CONTINUO` está desligada; ligar entrega catálogo errado no celular.
- **MAN-02 · P2 · O gancho do catálogo é o ponto cego da casa.** `src/lib/useCatalogPageState.ts` tem 570 linhas, 9 das 25 supressões da regra de dependências de hooks, e está fora da medição de cobertura (`vite.config.ts`, `coverage.exclude`). Além disso, `campaignSignals`, `campaignSignalChips` e `activeFilters` nunca memorizam: dependem de listas recriadas a cada render (`parseCategoryIds`, `parseFilterIds`). Funciona por acidente: se alguém estabilizar essas listas, os botões de remover filtro passam a usar `params` velho (`updateParams`, `:468`). Impacto: a tela mais usada é a mais arriscada de mexer.
- **MAN-03 · P2 · Segredo com valor público fora do inventário.** `CAMPAIGN_SHARE_SECRET` não está em `.env.example` nem em produção, e o código cai num valor derivado de texto fixo mais a URL do site (`api/_lib/campaignShareSecret.ts:10-19`), ambos públicos: qualquer pessoa assina um link `/campanha/…` ou capa de aprovação "oficial". A guarda responde "cita todas as variáveis", mas não enxerga `env.X` lido por parâmetro (`scripts/validate-env-example.mjs`, `ENV_REFERENCE_PATTERN`); simulei e ela é cega a 6 nomes, 2 deles fora do exemplo (`CAMPAIGN_SHARE_SECRET`, `SUPABASE_URL`). Impacto: página com a marca da empresa e texto de terceiro; a severidade final é da frente de Segurança.
- **MAN-04 · P2 · Planos demais, nenhum placar único.** Impacto: cada agente gasta contexto relendo história e refaz diagnóstico; ARQ-01 estava descrita em `PLANO-150.md` desde 23/12 e segue no ar. O próprio mapa que os agentes leem está velho: `docs/agentes/mapa-repo.md` fala em 65 migrations, 28 testes de banco e 12 workflows; são 113, 59 e 22.
- **MAN-05 · P3 · Regra de origem divergente entre rotas.** Sem lista de origens, 4 rotas liberam (`api/ideas.ts:78`, `api/cnpj.ts:120`, `api/campaign-token.ts:26`, `api/approval-token.ts:26`) e 3 recusam (`api/kit-ai.ts:123`, `api/search-intent.ts:101`, `api/shared-selections.ts:48`). Em produção a lista existe, então não há falha ativa.

**Checklist** — complexidade ✘ · tamanho ✘ · duplicação ✔ (3,7%) · nomes ✔ · código morto parcial · configuração externa parcial (MAN-03) · refatoração contínua parcial · débito rastreado parcial (disperso) · guia de contribuição ✔ (`AGENTS.md`, skill) · dependências ✔.

**Gaps para 10/10** — nenhuma função acima de 300 linhas; catálogo com cobertura e sem supressão; um placar só; CSS dividido por tela com cores em variáveis; chaves com data de decisão (a regra de 30 dias existe em `src/lib/featureFlags.ts:6-7`, sem quem a cobre).

**Ações corretivas**
1. **[P2] [Manutenibilidade] — Consertar o catálogo contínuo antes de ligar a chave** · Impacto alto · Esforço M · Correção · `src/lib/catalogInfinite.ts` e seu teste:
   ```ts
   products: target.append ? appendCatalogPage(current.products, data.products)
           : query.search?.trim() ? rankCatalogProducts(data.products, { query: query.search })
           : data.products,
   ```
   Ignorar resposta cuja `queryKey` não é a atual e guardar `intentTried` em `useRef`. Aceite: três testes novos com resposta atrasada (30 ms) falham no código atual e passam no novo.
2. **[P2] [Manutenibilidade] — Extrair o envio do orçamento** · Impacto alto · Esforço G · Refatoração · `src/pages/QuotePage.tsx`. Criar `src/lib/useQuoteSubmission.ts` com uma máquina de estados explícita (`editando → enviando → aceito → vinculando → concluído`), depois separar contato, briefing e itens em componentes. Aceite: `QuotePage` abaixo de 400 linhas, `submit` testado sem DOM, E2E verde.
3. **[P2] [Manutenibilidade] — Um placar só** · Impacto alto · Esforço M · Processo · `docs/`. Mover planos, revisões e auditorias encerrados para `docs/arquivo/`, abrir issue para cada etapa que ainda vale e deixar um único documento vivo. Atualizar `mapa-repo.md` por script. Aceite: 1 plano ativo fora de `docs/arquivo/`; um teste reprova plano novo fora da pasta.
4. **[P2] [Manutenibilidade] — Fechar o buraco da guarda de variáveis** · Impacto médio · Esforço P · Correção · `scripts/validate-env-example.mjs`, `.env.example`, `api/_lib/campaignShareSecret.ts`. Somar o padrão `/\benv\??\.([A-Z][A-Z0-9_]+)/g`, citar a variável e, em produção sem segredo, responder 503 como já faz `presentTokenSecret.ts`. Aceite: a guarda acusa a variável no código atual; produção sem segredo não assina link.
5. **[P3] [Manutenibilidade] — Juntar o que é igual nas rotas** · Impacto médio · Esforço M · Refatoração · `api/_lib/httpRequest.ts` e 15 rotas. Exportar `header`, `requireAllowedOrigin` (recusa quando não há lista), `visitorKey` e `matchesCronSecret`; apagar `validatedHandler.ts` ou adotá-lo. Aceite: 0 cópia local dessas funções, conferido por teste.
6. **[P3] [Manutenibilidade] — Limpeza barata** · Impacto baixo · Esforço P · Remoção · `shell.png`, `plano-50-etapas.html`, `@fontsource/dm-serif-display`, chave `magazine`, as 12 exportações sem uso. Aceite: build e suíte verdes; `featureFlags.test.ts` sem exceção.

### 13. Operacionalidade: 4,5/10 (peso 1)

**Por que essa nota.** A engenharia de operação existe: batimento por cron, vigia, flags, degradação controlada e rollback automático. Os sinais, porém, não chegam a ninguém, e os dois incidentes de dezembro provam isso. Os crons ficaram quase uma semana parados e o site ficou horas fora do ar com vigias verdes. Hoje a cadência real é 64% da planejada. Não é menor porque os mecanismos estão prontos e a correção é pequena.

**Medição usada em várias dimensões — cadência real dos crons.** Cada execução de cron grava uma linha em `site_private.cron_heartbeats` por chave primária, então o contador `idx_scan` dessa tabela sobe 1 por execução. Lido nas 201 versões versionadas de `docs/contexto/supabase/stats.json` (`git log --all -- docs/contexto/supabase/stats.json`). Calibração: de 04 a 07/12, com os crons ainda na Vercel, deu 16,0 batidas/hora, exatamente 12 (a cada 5 min) + 4 (a cada 15 min). É medida indireta, mas a calibração bate.

| Janela (UTC) | Batidas | Esperado | Leitura |
|---|---|---|---|
| 04/12 a 07/12 | 16,0/h | 16/h | 100%, crons na Vercel |
| 07/12 13:08 → 14/12 10:34 (165 h) | 32 | ~2.650 | **1,2%: quase uma semana sem crons** |
| 16/12 03:16 → 24/12 20:22 (209 h) | 2.134 | ~3.346 | **64%**, crons no GitHub Actions |
| 24/12 23:10 → 25/12 03:21 | 0 | ~67 | site pausado pela Vercel; volta entre 03:21 e 04:19 |

**Evidências**
- ✅ Batimento por cron com tolerância e estado de falha (`20261122040000_add_cron_heartbeat_and_watchdog.sql:79-140`).
- ✅ Vigia externo lê o banco sem passar pela Vercel e mantém uma issue (`cron-external-check.yml:41-76`).
- ✅ Oito flags desligadas por padrão, com janela de mudança escrita (`src/lib/featureFlags.ts`, `vercel-deploy.md`).
- ✅ Degradação: home e curadoria seguem 200 se o catálogo cair (`api/_lib/publicProductPage.ts:103-147`); sem provedor de e-mail o pedido é salvo.
- ✅ Migrations aditivas: nenhuma tem `drop table` ou `drop column` (`grep -liE 'drop (table|column)'` = 0 de 113).
- ❌ Os três crons tratam **qualquer 503 como sucesso** (`cron-notifications.yml:57`, igual nos outros dois). Executei o passo real com `curl` simulado devolvendo `DEPLOYMENT_PAUSED`: saiu "ok", código 0.
- ❌ `OPERATIONS_ALERT_*` não existe em produção (medido ao vivo), então `sendOperationalAlert` sempre devolve `false` (`api/_lib/operationalAlerts.ts:20`).
- ❌ Retenção é diária e sem segunda chance: só `vercel.json:8` a agenda.
- ❌ Nenhum runbook cobre "site fora do ar", conta pausada ou publicação BLOCKED (`grep -niE 'blocked|paused|pausad|cobrança|site fora' docs/RUNBOOK_*` = 0).
- ❌ Do merge à produção: 26 min no caminho feliz (merge 05:29, READY 05:56 UTC de 25/12), fora o CI da PR. Não há caminho de correção urgente escrito.

**Se der problema, o que acontece hoje**

| Situação | Efeito | Quem avisa |
|---|---|---|
| GitHub atrasa ou descarta o agendamento | e-mails e alertas saem mais tarde; a fila guarda os pedidos | issue "Crons do site atrasados", no máximo de hora em hora |
| GitHub desliga os agendamentos | tudo cai para as duas execuções diárias da Vercel, e os vigias param juntos | ninguém |
| Vercel pausa o projeto | site, API e crons param | os três crons ficam verdes; só o vigia externo pode acusar, pelos batimentos |
| Banco do site fora | pedido não é salvo; `/api/health` segue 200 | ninguém diretamente |
| Catálogo fora | fichas de produto dão 503 (137 erros em 7 dias, medido ao vivo); home segue no ar | só o log |
| Falha depois da promoção | rollback automático | e-mail do GitHub ao autor |

**Achados**
- **OPE-01 · P1 · Os vigias ficam verdes com o site fora do ar.** O 503 da pausa é igual ao 503 "provedor não configurado", e o workflow aceita os dois. O dono só descobre quando um cliente reclama.
- **OPE-02 · P1 · Crons parados por quase 7 dias, sem registro de incidente.** De 07/12 13:08 a 14/12 10:34 UTC houve 32 batidas de ~2.650. O commit #517 confirma a causa inicial (mudança de equipe na Vercel e segredo recusado por ter menos de 32 caracteres), mas a recuperação só veio cinco dias depois, e nenhum documento registra o ocorrido. Nesse período, confirmação ao cliente, alerta comercial e retenção LGPD ficaram praticamente sem execução.
- **OPE-03 · P2 · Cadência de 64% desde que os crons foram para o GitHub.** O agendador do GitHub atrasa e descarta execuções, e desliga agendamentos de repositório público após 60 dias sem atividade. O alerta "a cada 5 min" sai, na média, a cada 8. Como a tolerância é de 25 min, o vigia oscila: 20 `cron_watchdog_unhealthy` em 7 dias (medido ao vivo), o que ensina a ignorar o alarme.
- **OPE-04 · P2 · Retenção não se recupera sozinha.** A execução das 03:00 UTC de 25/12 caiu na pausa e não foi refeita (issue 788). O prazo de apagar dado pessoal depende de uma tentativa por dia.
- **OPE-05 · P2 · Sem desligamento rápido.** Flags `VITE_*` são de build: desligar uma experiência exige novo release, 26 min ou mais.

**Checklist** deploy documentado ✔ · rollback <5 min parcial (automático só dentro do release; manual sem comando escrito) · flags parcial · migrations reversíveis parcial (aditivas) · zero downtime parcial · incidente ✘ · on-call ✘ (nem contato definido) · desligar integração ✔ · degradação ✔ · runbooks parcial

**Gaps para 10/10** um canal de alerta que alguém lê, cadência acima de 95%, monitor externo, reexecução automática e rollback de um comando.

**Ações corretivas**
1. **[P1] [Operacionalidade] — Diferenciar 503 da aplicação de 503 da plataforma** · Impacto: alto · Esforço: 1 h · Tipo: CI · Arquivos: os três `cron-*.yml` · Aceitar 503 só com o JSON conhecido da rota:
```bash
503) jq -e '.error == "notification_provider_not_configured"' "$corpo" >/dev/null 2>&1 \
       && echo "ok: provedor não configurado" \
       || { echo "::error::503 inesperado: site pausado ou rota quebrada"; exit 1; } ;;
```
   No watchdog, `.ok == false and (.unhealthy | length > 0)` abre issue. Aceite: corpo `DEPLOYMENT_PAUSED` deixa o job vermelho e abre "Site fora do ar".
2. **[P1] [Operacionalidade] — Monitor externo com aviso ao dono** · Impacto: alto · Esforço: 1 h · Tipo: operação · Serviço de uptime a cada 5 min em `/api/health` e em uma ficha de produto, e `OPERATIONS_ALERT_WEBHOOK_URL` preenchida. Aceite: queda simulada chega ao celular em até 10 min.
3. **[P1] [Operacionalidade] — Devolver os crons a um agendador confiável** · Impacto: alto · Esforço: 1 h · Tipo: infra · Arquivos: `vercel.json`, `cron-*.yml`, testes · O plano é Pro (conferido ao vivo), então voltar `*/5`, `*/15` e `*/30` ao `vercel.json`, que entregou 100% até 07/12, deixando o GitHub como reserva. Aceite: 95% ou mais das batidas em 7 dias.
4. **[P2] [Operacionalidade] — Segunda chance para a retenção** · Impacto: médio · Esforço: 1 h · Tipo: infra · Arquivo: `cron-external-check.yml` · Se `retention` passou de 25 h sem sucesso, chamar `/api/retention` (a rota é repetível: lotes por candidato, 404 de arquivo aceito). Aceite: pular uma noite é corrigido em até 2 h.
5. **[P2] [Operacionalidade] — Runbook "site fora do ar"** · Impacto: alto · Esforço: 1 h · Tipo: docs · Arquivo: `RUNBOOK_INCIDENTES.md` · Ordem: status da conta, deployment ativo, `vercel promote <id-anterior>`, banco, catálogo; quem avisar. Aceite: uma pessoa não técnica identifica a causa em 5 min.
6. **[P3] [Operacionalidade] — Flags em tempo de execução** · Impacto: médio · Esforço: 4 h · Tipo: código · Arquivos: `src/lib/featureFlags.ts`, `api/` · Aceite: desligar sem novo build em até 2 min.

### 14. Performance: 6,5/10 (peso 1)

**Por que essa nota.** O básico está certo: fontes próprias em woff2, 37 telas carregadas sob demanda, imagem principal em quatro tamanhos, arquivos com nome único guardados por um ano e páginas em cache na borda. Um orçamento de peso roda em toda PR e o navegador de teste cobra LCP, CLS e INP. Não passa de 6,5 porque esse orçamento cede sempre que é atingido, porque o sitemap leva mais de 5 segundos e às vezes estoura, porque as fotos de produto chegam no tamanho original e porque ninguém consegue ver a velocidade real de quem visita. Não é menor porque os tempos medidos no servidor são bons.

**Evidências**
- ✅ Tempo de resposta no servidor (medido ao vivo, 22/12 a 25/12 08:00 UTC):

| Rota | Chamadas | p75 | p95 |
|---|---|---|---|
| `/api/product-page` | 8.149 | 443 ms | 529 ms |
| `/api/site-page` | 584 | 302 ms | 648 ms |
| `/api/llms-full` | 30 | 52 ms | 67 ms |
| `/api/health` | 147 | 9 ms | 22 ms |
| `/api/notifications` | 227 | 1,24 s | 1,38 s |
| `/api/sitemap` | 39 | **5,36 s** | **8,07 s** |

- ✅ Peso medido no CI da `main` (execução de 25/12, perfil de produção): JS total 1.620 KiB (480 KiB comprimido), CSS 317 KiB (57,5), JS da primeira tela 173 KiB comprimido, maior pedaço sob demanda 24 KiB. Limites por tela em `scripts/check-performance-budget.mjs` (`ROUTE_BUDGETS`).
- ✅ Cache: páginas `s-maxage=300, stale-while-revalidate=3600` (`api/product-page.ts:124`, `api/site-page.ts:403`); `assets/`, `fonts/` e `images/` imutáveis (`vercel.json`); falha sai com `no-store`, então erro não fica guardado.
- ✅ LCP ≤ 2,5 s, CLS ≤ 0,1 e INP ≤ 200 ms cobrados no E2E, inclusive o feed em 4G simulado (`e2e/web-vitals.spec.ts:14-20,130`). É laboratório, com catálogo falso.
- ✅ Banco: 98 índices e 15 MB. As consultas mais caras do retrato são do painel do Supabase e do coletor; as do site ficam entre 1 e 7 ms (`docs/contexto/supabase/stats.md`, `pg_stat_statements`).
- ✅ Catálogo com prazo máximo de 12 s no navegador e 8 s no servidor (`src/lib/catalogTransport.ts:20`, `api/_lib/publicProductPage.ts:16`).
- ❌ O arquivo de entrada passou de 350 KiB (94,5 comprimido) em 14/12 para 609 KiB (151,6) em 25/12: +74% em 11 dias, +60% comprimido. Os números de 14/12 estão nos comentários do próprio script; os de 25/12, no log do CI.
- ❌ O histórico do orçamento tem 76 commits. Cada recalibração sobe o teto para o valor medido mais alguns KiB, então ele registra o crescimento em vez de barrar.
- ❌ Só a imagem principal e o logotipo usam `srcSet` (3 ocorrências). As fotos de produto vão no tamanho em que o fornecedor as publicou, com `loading="lazy"`.
- ❌ Primeira pintura depende de JavaScript: `/catalogo` e `/escolher` abrem com blocos cinza até o código carregar (visto ao vivo no navegador).

**Linha de base (24/09)**

| Achado | Situação | Evidência |
|---|---|---|
| A-011 catálogo sem prazo máximo de leitura | RESOLVIDO | prazo de 12 s cobrindo tentativas e corpo (`src/lib/catalogTransport.ts:20,63-90`) |
| A-017 índice do titular incompleto | RESOLVIDO | ver dimensão 4 |

**Achados**
- **PER-01 · P2 · Sitemap lento e instável.** Lê 8.147 produtos em 9 páginas seguidas, uma esperando a outra, com `offset` crescente (`api/sitemap.ts`, `fetchAllProducts`). p75 de 5,4 s, p95 de 8,1 s e 9 falhas em 130 chamadas. O buscador recebe erro ou desiste, e produto novo demora a aparecer.
- **PER-02 · P2 · O peso cresce mais rápido que o controle.** O limite só impede salto grande numa única PR. No celular em 4G, cada 100 KiB a mais na entrada atrasa o primeiro toque, justamente na home e na ficha.
- **PER-03 · P2 · Ninguém vê a velocidade real.** O Speed Insights coleta, mas o plano atual não libera a leitura (402). Sem isso, os 2,5 s do teste não provam nada sobre o celular do cliente.
- **PER-04 · P2 · Fotos de produto sem tamanho certo.** Uma miniatura de 213 px pode baixar a foto inteira. Não medi o peso de cada foto, porque o ambiente da auditoria não alcança o servidor de imagens.
- **PER-05 · P3 · Cada ficha refaz a consulta.** Cache de 5 min para 8 mil fichas pouco visitadas quase nunca acerta: foram 8.238 execuções na semana para cerca de 8.147 produtos, padrão de robô passando ficha por ficha. Cada uma também é uma chance de pegar o catálogo fora (138 falhas).

**Checklist** metas de Web Vitals parcial (laboratório) · bundle parcial (teto que cede) · carregamento sob demanda ✔ · imagens parcial · fontes ✔ · cache ✔ · N+1 ✔ · consultas ✔ · paginação ✔ no catálogo, ✘ no sitemap · prazo máximo ✔ · CDN ✔ · teste de carga ✘ (ver TST-06).

**Gaps para 10/10** — p75 de campo dentro da meta por 28 dias; entrada abaixo de 100 KiB comprimidos; sitemap abaixo de 1 s; fotos em três tamanhos; primeira pintura com conteúdo.

**Ações corretivas**
1. **[P2] [Performance] — Sitemap em paralelo e com reserva** · Impacto médio · Esforço P · Correção · `api/sitemap.ts`. Pedir o total na primeira página e buscar o resto ao mesmo tempo; em falha, servir o último bom (`stale-if-error`, conferindo antes o suporte na CDN da Vercel).
   ```ts
   const total = Number(first.headers.get('content-range')?.split('/')[1] ?? 0); // Prefer: count=exact
   const pages = await Promise.all(offsets(total).map((offset) => fetchPage(offset)));
   response.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400, stale-if-error=604800');
   ```
   Aceite: p95 abaixo de 2 s na semana seguinte e nenhuma falha com o catálogo no ar.
2. **[P2] [Performance] — Teto que não cede sozinho** · Impacto médio · Esforço M · CI · `scripts/check-performance-budget.mjs`. Fixar a entrada em 160 KiB comprimidos hoje, com meta de 120 em 60 dias; aumento só com a etiqueta `aprovado-dono`. Tirar da entrada o que só serve à gaveta e ao estúdio (`import()` ao abrir). Aceite: PR que sobe a entrada sem etiqueta reprova.
3. **[P2] [Performance] — Fotos no tamanho certo** · Impacto alto no celular · Esforço M · Infra · `vercel.json` (`images`), componente de foto do produto. Usar a otimização da Vercel com larguras 256, 512 e 1.024 e `sizes` por contexto. Tem custo por imagem transformada, a aprovar. Aceite: miniatura do catálogo com menos de 30 KB e `srcSet` em toda foto de produto.
4. **[P2] [Performance] — Medir campo sem depender do plano** · Impacto médio · Esforço P · Medição · `src/lib/analytics.ts`. Enviar LCP, INP e CLS (biblioteca `web-vitals`, 2 KB, dependência nova a aprovar) como evento já permitido, ou contratar o Speed Insights Plus. Aceite: p75 por tela visível em 28 dias.
5. **[P3] [Performance] — Ficha de produto com cache longo** · Impacto médio · Esforço P · Correção · `api/product-page.ts:124`. `s-maxage=86400, stale-while-revalidate=604800, stale-if-error=604800`, com limpeza por etiqueta quando o catálogo mudar. Aceite: execuções caem pelo menos 70% e a ficha abre mesmo com o catálogo fora.

### 15. Qualidade de código: 6,0/10 (peso 1)

**Por que essa nota.** A disciplina básica é rara para um time de agentes: 0 `any`, 0 `@ts-ignore`, 0 TODO no produto, console só no módulo de log e todo `catch` vazio com motivo escrito. A nota não sobe porque dois defeitos reais passaram por todos os portões e estão em produção: o vínculo automático dos anexos do orçamento deixou de acontecer, e mensagens ao cliente saem com "?" no lugar das letras acentuadas. Ambos mostram o mesmo padrão: o teste confirma o que o código faz, não o que deveria fazer. Também não há formatador nem hook de commit. Não é menor porque lint com regras de tipos, revisão por template e 4 checks obrigatórios funcionam.

**Evidências**
- ✅ Supressões contadas: 0 `@ts-ignore`, 0 `@ts-nocheck`, 1 `@ts-expect-error` em produto (`api/_lib/validatedHandler.ts:44`), 31 `eslint-disable` em `src`, quase todas explicadas (`git grep`).
- ❌ 25 das 31 supressões são `react-hooks/exhaustive-deps`; 9 estão num único arquivo (MAN-02).
- ✅ `console.*`: 3 chamadas no módulo de log da API (`api/_lib/observability.ts:18,22,27`) e 1 aviso no site (`src/lib/localStore.ts:36`); um teste impede novas na API.
- ✅ TODO/FIXME/HACK: 0 em `src`, `api` e `shared`.
- ✅ `catch` vazio: 58 em `src` e `api`, 58 com comentário do motivo. Outros 41 `.catch(() => null/undefined)`.
- ✅ Lint com regras de tipos (`no-floating-promises`, `no-misused-promises`) e de acessibilidade (`eslint.config.js:54-86`).
- ❌ Sem Prettier, Biome, husky, lint-staged ou commitlint no repositório. Efeito: 849 linhas acima de 160 colunas, uma com 3.119 (`src/pages/CommemorativeDatesPage.tsx:377`), 23 acima de 1.000.
- ✅ Commits: 537 de 577 desde 01/10 seguem o prefixo combinado (93%).
- ✅ `.github/pull_request_template.md` pede evidência real; `CODEOWNERS` existe.
- ❌ A guarda de texto quebrado aprova texto quebrado: `node scripts/validate-encoding.mjs` responde "Codificação íntegra" com os casos de QUA-02 no código.
- ❌ Teste dentro da pasta de rotas: `api/cnpj.test.ts`. `.vercelignore` exclui `tests/` e `e2e/`, não esse arquivo.

**Linha de base (24/09)**

| Achado | Situação | Evidência |
|---|---|---|
| A-006 prazo não cobria a leitura do corpo HTTP | RESOLVIDO nos três pontos citados | `src/lib/http.ts:108-152`, `api/_lib/catalogValidation.ts:72-90`, `api/_lib/siteDatabase.ts:241-291`: o corpo é lido antes do `finally`. O defeito irmão persiste em chamadas novas (QUA-03) |

**Achados**
- **QUA-01 · P1 · Anexo do orçamento nunca é vinculado sozinho.** Depois do 201, `submit` marca o envio como concluído (`src/pages/QuotePage.tsx:736-737`), a página troca para `/orcamento/enviado/…` (`:815`) e só então termina `await auth.claimHistory()` (`:743`), que é uma chamada de rede. A linha seguinte é `if (operationIsStale()) return;` (`:744`), e a operação é "velha" quando o endereço mudou (`:665`). Resultado: `attachMyBriefingAssetsToQuote` (`:745`) não roda. A guarda entrou na PR #89 (06/10) e a rota própria na #495 (06/12); a segunda quebrou a primeira. O E2E do caso (`e2e/smoke.spec.ts:1107`) segura a chamada, confere "vínculo dos arquivos pendente" e nunca espera o vínculo. O cliente vê "Tentar vincular novamente"; se não clicar, o comercial recebe o pedido sem o logo e o arquivo vence em 30 dias (`20260922150000_add_private_briefing_assets.sql:32`). Tentei refutar: nenhum outro ponto chama a RPC além do botão manual (`src/pages/QuoteSentPage.tsx:64`).
- **QUA-02 · P2 · Texto ao cliente com letras perdidas.** Em `src/lib/magazines.ts:71-80,176,186`, as mensagens de "Minhas revistas" saem como "N?o foi poss?vel guardar a revista agora" e "Sua sess?o expirou". Em `shared/pageMeta.ts:58`, a descrição da página do presente é "Um kit de brindes montado para voc? ? abra para ver as pe?as". Os dois estão ativos. Atrás de chave desligada há mais em `src/lib/budgetFit.ts:77,94,95` e `src/pages/SwipePage.tsx:235,253,255,583`. Entraram em três PRs (#655, #692 e, ontem, #777), logo a causa continua ativa em alguma ferramenta de escrita. A guarda só reconhece acento trocado por outro símbolo, não por "?". Impacto: aparência de site quebrado na área do cliente.
- **QUA-03 · P3 · Link de campanha escrito três vezes, sem prazo.** `src/components/QuoteDrawer.tsx:246`, `src/components/quiz/ShareResult.tsx:50` e `src/pages/SwipePage.tsx:165` repetem a chamada a `/api/campaign-token` sem limite de tempo; `KitPrompt.tsx:43` e `KitIdentity.tsx:48` também não têm. Na gaveta, a lista de motivos é cortada por posição depois de remover item sem código (`:252-253`), então o motivo pode ir para o produto errado. Impacto: "Preparando o link…" sem fim em rede ruim.
- **QUA-04 · P3 · Teste publicado como rota.** A Vercel trata cada arquivo de `api/` sem `_` inicial como função; `api/cnpj.test.ts` se encaixa. Confirmado ao vivo em 25/12: `GET /api/cnpj.test` responde 500. Impacto: rota inútil que só gera erro.

**Checklist** — linter ✔ · formatador ✘ · hooks de commit ✘ (só hook de sessão dos agentes) · guia de estilo ✔ · code smells parcial (MAN) · SOLID parcial (`QuotePage`) · tratamento de erros ✔ · commits ✔ · template de PR ✔ · console.log ✔ · TODO ✔ · segredos ✔ (varredura no CI).

**Gaps para 10/10** — E2E que prove o resultado de negócio, não o aviso; formatador automático; guarda que pegue "?" no meio de palavra; zero supressão de dependência de hook sem teste.

**Ações corretivas**
1. **[P1] [Qualidade de código] — Vincular o anexo de verdade** · Impacto alto · Esforço P · Correção · `src/pages/QuoteSentPage.tsx`, `src/pages/QuotePage.tsx`, `e2e/smoke.spec.ts`. Mover a tentativa para a tela de confirmação, que já tem os identificadores no recibo:
   ```tsx
   const tentou = useRef(false);
   useEffect(() => {
     if (tentou.current || !auth.user || assets?.status !== 'pending' || !assets.ids?.length) return;
     tentou.current = true;
     void retryAssetAttachment();
   }, [auth.user, assets]);
   ```
   (com `retryAssetAttachment` em `useCallback`) e apagar o bloco `:741-756` de `QuotePage`. Aceite: E2E novo libera `claim_my_quote_requests`, espera **uma** chamada a `attach_my_briefing_assets_to_quote` e lê "Arquivos protegidos vinculados"; com a RPC em erro, o botão manual continua.
2. **[P2] [Qualidade de código] — Recuperar os acentos e travar a volta** · Impacto médio · Esforço P · Correção · os 4 arquivos citados e `scripts/validate-encoding.mjs`. Somar a regra `/\p{L}\?+\p{Ll}/u` sobre textos e comentários (a AST do TypeScript separa texto de código), ignorando endereços com `?chave=`. Aceite: a guarda reprova o commit atual com pelo menos 4 arquivos de produto e passa depois da correção.
3. **[P2] [Qualidade de código] — Formatador no CI** · Impacto médio · Esforço M · Ferramenta · `package.json`, `quality.yml`. Prettier com 120 colunas numa PR só de formatação, registrada em `.git-blame-ignore-revs`, e `prettier --check` no `npm run check`. Aceite: 0 linha de código acima de 200 colunas fora de textos; CI reprova arquivo fora do formato.
4. **[P3] [Qualidade de código] — Uma função para o link de campanha** · Impacto baixo · Esforço P · Refatoração · novo `src/lib/campaignLink.ts` com `AbortSignal.timeout(10_000)` e pares `{ sku, motivo }` montados antes do filtro. Aceite: 1 ocorrência de `/api/campaign-token` em `src`; teste com item sem código mantém o motivo certo.
5. **[P3] [Qualidade de código] — Tirar o teste de `api/`** · Impacto baixo · Esforço P · Correção · mover para `tests/api/cnpj.test.ts` e proibir `*.test.ts` em `api/` no teste de arquitetura. Aceite: `vercel build` sem `cnpj.test.func`.

### 16. Segurança: 6,0/10 (peso 3)

**Por que essa nota.** A base é boa: cabeçalhos completos com CSP que bloqueia script de fora, webhooks assinados, comparações em tempo constante, limite por IP no banco para pedidos e contatos, nenhum segredo no histórico e nenhum alerta de dependência. Não passa de 6 por três pontos. Há uma rota pública em que uma requisição pequena custa muito processamento (SEG-01, detalhe omitido até a correção). A capa de `/aprovar` aceita texto de qualquer um sem conferir assinatura, embora o comentário e o teste digam o contrário. O limite de uso das rotas de IA e CNPJ vive na memória de cada instância e, em `ideas`, o limite por visitante nem roda. Também sobram credenciais totais do banco que ninguém usa. Não é menor porque não encontrei vazamento de dado de cliente nem execução de código.

**Evidências**
- ✅ CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` e `Permissions-Policy` em todas as rotas (`vercel.json`, bloco `/(.*)`). A CSP não bloqueia Analytics nem Speed Insights: ambos são servidos pelo próprio domínio (`/_vercel/…`). Não há `wasm`, worker, `iframe` nem HTML injetado em `src/`.
- ✅ Webhooks: assinatura sobre os bytes crus, tolerância de 5 min, teto de 256 KB antes de ler, e recusa quando falta o segredo (`api/_lib/webhookSignature.ts`, `api/notification-events-*.ts`).
- ✅ Quatro rotinas agendadas exigem `CRON_SECRET` de 32+ caracteres em tempo constante (`cron-watchdog.ts:41-42`, `retention.ts:271`, `notifications.ts:468`, `commercial-alerts.ts:75`).
- ✅ Pedido e contato: origem conferida, 64 KB, limite no banco por IP com hash e cabeçalho da própria Vercel (`leadHandler.ts:61-68`; 8/15 min na entrada e 5/15 min na gravação).
- ✅ Presente: envelope AES-256-GCM com versão, validade de 1 ano e chave obrigatória (`shared/presentToken.ts`). Seleção: UUID, 30 dias, revogação por segredo separado guardado em hash.
- ✅ Cartão social escapa todo texto e só aceita cor `#rrggbb` (`shared/campaignCard.ts`); testei com marca contendo `<script>` e saiu escapado. Sem busca de URL externa, logo sem SSRF.
- ✅ IA: resposta validada por esquema e reduzida a listas fechadas; o texto da pessoa não vai para o log (`api/kit-ai.ts`, `api/ideas.ts:206-214`). Em produção a IA está desligada (sem variáveis do Fator X).
- ❌ `api/site-page.ts:241` só decodifica a capa; `tests/api/site-page.test.ts:362-366` usa assinatura inválida e espera 200.
- ❌ As seis chamadas de `createRateLimiter` em `api/` passam `null` no lugar do banco. E a chamada ao banco está errada: envia `p_window_seconds` (`rateLimit.ts:72`), mas a função viva espera `p_window interval`.

**Linha de base (24/09)**

| Achado | Situação | Evidência |
|---|---|---|
| A-005 selo de verificação só pelo cabeçalho | PARCIAL | PDF saiu do bucket e do código (`storage.md`; `api/briefing-assets.ts:112-114`) e metadados são removidos. Imagem ainda passa só pelos primeiros bytes: um PNG de 8 bytes ou com HTML depois do cabeçalho é aceito (simulado com as funções reais) |
| A-012 webhook quebrava com JSON fora do formato | RESOLVIDO | Esquemas Zod em `api/_lib/schemas/resendEvent.ts` e `notification-events-whatsapp.ts:37-40`; devolvem 400 |
| A-014 Speed Insights sem limpeza de URL | RESOLVIDO | `src/App.tsx:201`, `src/lib/analytics.ts:408-428`; tokens de campanha, presente, aprovação e revista também saem mascarados |
| A-021 cor sem conferência com o catálogo | RESOLVIDO | `api/_lib/catalogValidation.ts:107-117` recusa cor inexistente e identificador de variante vindo do navegador |

**Achados**
- **SEG-01 · P1 — Uma requisição pequena, sem login, pode consumir muito processamento do servidor.** Provado em memória com a função real do repositório, não contra a produção: a resposta cresce muito além do que foi pedido. Impacto: custo e lentidão, com risco de o consumo parar o site. Não vaza dado e não executa script. **Rota, arquivo e forma de provocar foram omitidos de propósito**, porque o repositório é público e a falha está no ar; o detalhe foi entregue ao dono.
- **SEG-02 · P2 — Página com a marca Promo Brindes e texto de qualquer pessoa.** `/aprovar` mostra nome, ideia e autor sem conferir assinatura. Em `/campanha` a assinatura existe, mas sem `CAMPAIGN_SHARE_SECRET` (ausente em produção) a chave sai de um valor público e do código aberto (`campaignShareSecret.ts:10-19`): com o valor de `.env.example`, forjei fora do servidor um token que a função de conferência aceita (o valor usado em produção não foi conferido). Serve para golpe com telefone falso no preview do WhatsApp; links são removidos do texto.
- **SEG-03 · P2 (P1 no dia em que a IA for ligada) — Limite de uso só na memória.** Cada instância conta sozinha e zera ao reiniciar. Em `api/ideas.ts:187` o limite de 10 por visitante só roda se vier de teste; em produção, uma pessoa esgota os 200 globais da instância. Cada pedido pode gerar até 6 chamadas ao modelo (2 × 3 tentativas). `/api/cnpj` vira consulta aberta à BrasilAPI, com risco de bloqueio do nosso endereço. `/api/campaign-token`, `/api/approval-token` e a ação `present` não têm limite nenhum. A checagem de `Origin` não protege: qualquer programa envia esse cabeçalho.
- **SEG-04 · P2 — Credenciais totais do banco sem uso em produção.** `POSTGRES_*`, `SUPABASE_JWT_SECRET`, `SUPABASE_SECRET_KEY` e `SUPABASE_SERVICE_ROLE_KEY` entraram com a integração de 13/12. Confirmei por `grep` em `api/`, `src/`, `shared/`, `scripts/`, `.github/` e `vite.config.ts`: ninguém lê. O segredo de JWT permite fabricar sessão de qualquer usuário, inclusive operador, e uma dependência maliciosa enxerga todas.
- **SEG-05 · P2 — Aviso de privacidade incompleto.** Não informa o prazo real de 24 meses (o banco tem `retention_until`), nem que o CNPJ digitado vai à BrasilAPI, nem o destino do texto enviado à IA. Razão social, inscrição e nome do encarregado dependem de variáveis; sem elas a página exibe "Pendente de preenchimento" (`src/pages/PrivacyPage.tsx:74-78`). Direitos do titular (acesso, exportação, correção, exclusão) funcionam no código; a exportação ainda não traz recibos de consentimento (PR 785) nem os anexos enviados.
- **SEG-06 · P2 — CSP impede o envio de logo em SVG.** O estúdio aceita SVG (`src/lib/brandKit.ts:16`) e o carrega por endereço `blob:` (linha 135), que `img-src 'self' https: data:` bloqueia. O cliente lê "Não foi possível ler esta imagem", justo no formato mais comum de logotipo.
- **SEG-07 · P2 — Prova social por setor sempre recusada.** `api/sector-demand.ts:108` exige `Origin`, mas o navegador não envia esse cabeçalho em `GET` do próprio site; a resposta é 403 (confirmado ao vivo em 25/12) e a tela esconde o bloco. O teste passa porque inventa o cabeçalho (`tests/api/sectorDemand.test.ts:21`).
- **SEG-08 · P3 — `PRESENT_TOKEN_SECRET` igual nos três ambientes, legível no painel e sem versão de chave.** Preview gera e lê QR de produção; trocar a chave mata todos os QR já impressos nas caixas (validade de 1 ano). Não consta em `docs/RUNBOOK_ROTACAO_SEGREDOS.md`, que também omite `RESEND_API_KEY`.

**Checklist.** OWASP parcial · cabeçalhos ✔ · CORS ✔ (o `*` de `validatedHandler.ts:41` não é usado por nenhuma rota) · CVEs ✔ (0 alertas) · rotação parcial · criptografia ✔ · LGPD parcial · sanitização ✔ · upload parcial · escopo de chaves ✘ · webhook assinado ✔ · CSRF ✔ (token no cabeçalho, sem cookie) · pentest ✘.

**Gaps para 10/10.** SEG-01 a SEG-07 fechados; regra de borda na Vercel (adiada em `docs/DATABASE_FUNCTION_CONTRACTS.md:300-312`); teste de invasão externo; imagem regravada após decodificação completa.

**Ações corretivas**
1. **[P1] [Segurança] — Corrigir a rota que amplifica a resposta** · Impacto alto · Esforço P · Segurança · Arquivos: omitidos até a correção. Mudança de uma linha, já testada em memória: a mesma entrada volta a gerar uma página de tamanho normal. Aceite: teste novo mostra que o tamanho da resposta varia menos de 1 KB com qualquer entrada; publicar e só então completar este item.
2. **[P2] [Segurança] — Conferir a assinatura da capa e criar a chave dedicada** · Impacto médio · Esforço P · Segurança · `api/site-page.ts:237-264`, `shared/approvalToken.ts`, `campaignShareSecret.ts`, Vercel. Verificador próprio que reaproveita HMAC e validade; em produção, sem `CAMPAIGN_SHARE_SECRET`, desligar em vez de usar valor público. A tela também precisa usar a resposta do servidor, não decodificar sozinha (`src/lib/approval.ts:46-47`). Aceite: assinatura inválida mostra o título padrão; o teste atual passa a exigir isso.
3. **[P2] [Segurança] — Limite real no banco** · Impacto alto · Esforço M · Segurança · `api/_lib/rateLimit.ts`, `ideas.ts`, `kit-ai.ts`, `search-intent.ts`, `cnpj.ts`, tokens. Enviar `p_window: \`${windowSeconds} seconds\``, chave com hash do IP lido de `x-vercel-forwarded-for`, e recusar chamada paga quando o banco falhar. Aplicar o limite por visitante também sem injeção. Regra de borda na Vercel para `/api/*`. Aceite: 11ª ideia do mesmo visitante responde 429 mesmo em outra instância; IA só é ligada depois disso.
4. **[P2] [Segurança] — Remover as credenciais sobrando** · Impacto alto · Esforço P · Infra · Vercel (com aval do dono). Desligar a sincronização da integração, apagar as variáveis sem leitor, trocar senha do banco e chaves expostas a mais. Aceite: a lista de produção só tem nomes citados em `.env.example`; a verificação de deriva acusa variável extra.
5. **[P2] [Segurança] — Completar o aviso de privacidade** · Impacto médio · Esforço P · LGPD · `PrivacyPage.tsx`, variáveis `VITE_SITE_CONTROLLER_*` e `VITE_SITE_DPO_*`. Aceite: prazo de 24 meses, BrasilAPI e provedor de IA citados; nenhuma pendência visível.
6. **[P2] [Segurança] — Destravar SVG e prova social** · Impacto médio · Esforço P · Correção · `vercel.json`, `api/sector-demand.ts`. `img-src 'self' https: data: blob:`; no `GET`, aceitar `Sec-Fetch-Site: same-origin` ou ausência de `Origin` (o dado é público e agregado). Aceite: teste e2e com a CSP real envia SVG; chamada sem `Origin` responde 200.

### 17. Testes: 7,0/10 (peso 2)

**Por que essa nota.** O volume e a variedade são raros para uma empresa pequena: cerca de 3.700 casos em JavaScript e 1.634 asserções de banco, com RLS, privilégios, concorrência real e contrato de API, tudo obrigatório para mesclar. Não é maior porque as camadas são testadas separadas. O navegador fala com respostas falsas, a API fala com banco falso e o banco recebe carga montada à mão, então a quebra da repetição do pedido (BIZ-02) passou por todas verde durante três semanas. Além disso, os testes de tela rodam com recursos que estão desligados em produção. Não é menor porque a base é sólida e quase não há teste pulado à toa.

**Evidências** (contagem estática por script Python sobre `it(`/`test(`; `.each` conta 1, então o número executado é maior)

| Tipo | Arquivos | Casos declarados | Onde roda |
|---|---|---|---|
| Vitest de tela e lógica (`src/`, `shared/`, `api/`, `tests/ui`, `tests/scripts`) | 352 | 2.066 | `validate` |
| Vitest da API em Node (`tests/api`, inclui contrato) | 59 | 597 | `validate` |
| `node --test` (scripts e guardas) | 52 | 725 | `validate` (menos concorrência da fila, no job de banco) |
| Playwright (`e2e/`) | 49 | 338, multiplicados por perfil de aparelho | `validate` (Chromium) e `cross-browser` (Firefox, WebKit) |
| pgTAP | 59 | 1.634 asserções em `plan()` | `Migrations and pgTAP` |

- ✅ RLS e privilégio testados com positivo e negativo (`site_api_privileges.test.sql`, `storage_authenticated_rls.test.sql`, `security_definer_grants.test.sql`, `titular_lgpd_rights.test.sql`).
- ✅ Banco recriado do zero a cada PR, com lint em nível warning e tipos regenerados com falha em divergência (`.github/workflows/database.yml`).
- ✅ Concorrência da fila com duas sessões reais (`tests/queue-concurrency.node.mjs`).
- ✅ Teste de contrato v1/v2, JSON inválido, tipo de mídia e paridade do schema (`tests/api/contracts/`, 8 suítes).
- ✅ Limiares que reprovam: `api/**` 70/70/75/80 e `src/lib/**` 70/70/70/75 (`vite.config.ts:87-90`, `vitest.node.config.ts:22-24`).
- ✅ Nenhum `.only`, `.todo` ou `.fixme`; os 59 `test.skip(` do E2E são condicionais por aparelho ou motor.
- ❌ `src/components/**` (99 arquivos, 11,4 mil linhas) e `src/pages/**` (37 arquivos, 10,3 mil linhas) não têm limiar nenhum.
- ❌ Nenhum teste liga navegador, API e banco. O Playwright usa `vite preview`, que não tem as funções `api/` (o próprio `e2e/geo-no-js.spec.ts:6-11` explica).
- ❌ O build de teste liga quatro recursos que produção não tem: `VITE_QUIZ_V2`, `VITE_SWIPE`, `VITE_IDEAS_AI` e `VITE_CATALOGO_CONTINUO` (`playwright.config.ts:33`).
- ❌ Repetição automática esconde instabilidade: `retry: 2` no Vitest (`vite.config.ts:57`) e 2 no Playwright em CI (`playwright.config.ts:12`).
- ❌ CI: `validate` ~9m30 e `cross-browser` ~9m45 em série (`needs: validate`), cerca de 19 min por PR (medido no GitHub). A meta do checklist é 5 min.

**Linha de base (24/09)**

| Achado | Situação | Evidência |
|---|---|---|
| A-015 galeria com semântica inválida, sem teste | RESOLVIDO | `role="group"` com rótulo (`src/components/ProductGallery.tsx:99`); a rota de produto entrou no laço de acessibilidade (`e2e/smoke.spec.ts:1786`) |
| Não verificado em 24/09: pgTAP e replay das migrations | RESOLVIDO no CI | `database.yml` recria e testa a cada PR; não executei aqui |

**Achados**
- **TST-01 · P1 · Nenhum teste atravessa a repetição do pedido.** O teste da API devolve `duplicate: true` de um banco falso (`tests/api/lead-requests.test.ts:243-262`), com relógio congelado (`:114-115`). O pgTAP repete com o mesmo hash escrito à mão (`lead_storage.test.sql`). `consent-server-clock.test.ts` prova a mudança que causou o defeito. Cada peça passa, o conjunto falha: impacto direto em pedido duplicado.
- **TST-02 · P1 · Os testes de tela não testam a produção.** Com as flags ligadas no build de teste, `/ideia`, `/escolher` e `/quiz` existem; em produção são 404 (BIZ-05). Nenhum perfil roda com as flags reais, e não há guarda "todo link interno abre".
- **TST-03 · P2 · Teste ajustado ao defeito.** O texto corrompido da VAL-04 convive com `src/lib/budgetFit.test.ts:23,34`, que confere só `'total da a'` e usa a expressão `n.o d. para`, onde o ponto aceita a letra perdida. A suíte verde virou prova falsa.
- **TST-04 · P2 · Etiqueta libera o check obrigatório sem rodar.** Com `validacao-rapida` na PR, o job `cross-browser` termina aprovado sem abrir Firefox ou Safari (`.github/workflows/quality.yml:107-122,214-219`). A `main` roda tudo, mas depois do merge, e o merge é o que publica.
- **TST-05 · P2 · Instabilidade invisível.** Um caso que falha duas vezes e passa na terceira fica verde, sem relatório de quantos precisaram repetir. O comentário do código fala em "duas chances"; são três execuções.
- **TST-06 · P3 · Carga só manual.** Existe `db:site:soak-test` (relatório de 16/09, 1.000 entregas), fora do CI. Não há teste de carga do endpoint de orçamento nem do catálogo. Para ~85 visitantes por mês, é aceitável.
- **TST-07 · P3 · Telas sem teste unitário próprio**: Catálogo, Catálogos, Contato, Duelo, Feed, Ideia IA, Swipe, Sobre e Marcar área (retrato `testes.json`, campo `sem_teste`). A maioria tem E2E; "Marcar área" não aparece em nenhum spec pelo nome.

**Checklist** cobertura: parcial (lógica ✔, telas sem limiar) · unitário ✔ · integração: parcial (handler com rede falsa; banco real só no pgTAP) · E2E: parcial (só mock) · contrato ✔ · carga: parcial (manual) · RLS ✔ · mocks: ✔ mas em excesso · fixtures ✔ · menos de 5 min ✘ · determinismo: parcial (relógio congelado em vários, retry mascara o resto).

**Gaps para 10/10**: um teste que ligue API real e Postgres local; um perfil E2E com as flags de produção; limiar para telas e componentes; lista de testes instáveis; PR em menos de 10 min.

**Ações corretivas**
1. **[P1] [Testes] — Teste de integração do pedido com banco real** · Impacto alto · Esforço M · Tipo teste · `tests/integration/quote-flow.node.mjs`, `database.yml` (o Supabase local já sobe ali). Chamar o handler com catálogo e Resend falsos e PostgREST local: primeiro envio, repetição com o relógio avançado, alteração de item, contato repetido.
   ```js
   const a = await post(body); clock.tick(5_000); const b = await post(body);
   assert.equal(a.status, 201); assert.equal(b.status, 200); assert.equal(b.json.duplicate, true);
   ```
   Aceite: o teste falha no código atual e passa após a ação 2 da dimensão 11.
2. **[P1] [Testes] — Perfil E2E "produção"** · Impacto médio · Esforço M · Tipo teste · `playwright.config.ts`, novo `e2e/links-producao.spec.ts`. Segundo build só com as flags de produção; percorrer rodapé, menu, mapa do site e botões, e falhar ao encontrar a tela "não encontrada". Aceite: acusa `/ideia`, `/escolher` e `/quiz` hoje.
3. **[P2] [Testes] — Etiqueta não pode aprovar o que não rodou** · Impacto médio · Esforço P · Tipo CI · `quality.yml`. No modo rápido, rodar um conjunto mínimo (envio do orçamento em WebKit) em vez de nada. Aceite: log do job mostra casos executados em qualquer PR.
4. **[P2] [Testes] — Mostrar os instáveis** · Impacto médio · Esforço P · Tipo CI · `vite.config.ts`, `quality.yml`. Trocar para `retry: process.env.CI ? 1 : 0` e publicar no resumo os casos que passaram na repetição (relatório JSON do Vitest e `flaky` do Playwright). Aceite: resumo do job com a lista.
5. **[P2] [Testes] — Limiar de catraca para telas** · Impacto médio · Esforço P · Tipo teste · `vite.config.ts`. Medir hoje `src/components/**` e fixar 2 pontos abaixo. Aceite: queda de cobertura reprova.
6. **[P3] [Testes] — Encurtar a PR** · Impacto baixo · Esforço M · Tipo CI. Dividir o Playwright em `--shard` e tirar o `needs: validate` do `cross-browser` (hoje só usa a saída `completa`). Aceite: PR completa em até 12 min.

### 18. Tipagem: 8,0/10 (peso 2)

**Por que essa nota.** É, com Autorização, a dimensão mais forte. O modo estrito está ligado com `noUncheckedIndexedAccess`, não existe `any` em 484 arquivos de código, e os tipos do banco são gerados e conferidos no CI. Todo webhook e toda rota com corpo complexo valida em execução. Não é maior porque 65 testes e 57 scripts (os que publicam e guardam produção) não passam pelo compilador, porque o contrato de JSON do banco é contornado com conversões forçadas, e porque o mesmo payload de orçamento é validado por dois códigos mantidos em paralelo.

**Evidências**
- ✅ `strict`, `noUncheckedIndexedAccess` e `noFallthroughCasesInSwitch` nos dois projetos (`tsconfig.app.json:10-12`, `tsconfig.node.json:6-8`).
- ✅ `any`: 0 em produto e scripts (AST); 1 em teste (`src/components/quiz/ShareResult.test.tsx:27`).
- ✅ Tipos do banco gerados (`shared/site-database.types.ts`, 2.022 linhas), usados no cliente (`src/lib/siteSupabase.ts:8`, `createClient<Database>`) e na API; CI reprova divergência (`database.yml:57-59`).
- ✅ Validação em execução com Zod em 13 arquivos de `api/`, inclusive os dois webhooks; nas leituras do cliente há validadores próprios (`src/lib/customerQuoteContract.ts`, `src/lib/commercialBackofficeContract.ts`).
- ✅ Uniões e mapas exaustivos em vez de texto solto: `src/lib/featureFlags.ts:8-28` (`as const satisfies Record<FeatureFlag, string>`).
- ✅ Simulei (sem as bibliotecas instaladas) `noUnusedLocals`, `noUnusedParameters` e `noImplicitOverride`: 0 ocorrência; `noImplicitReturns`: 1 (`src/pages/SharedSelectionPage.tsx:85`). Ligar custa quase nada.
- ❌ 420 conversões com `as` (288 em `src`, 104 em `api`, 28 em `shared`); 66 delas sobre `response.json()` ou `JSON.parse`. A maioria confere os campos logo depois; `src/components/kit/KitPrompt.tsx:56`, `KitIdentity.tsx:57` e `api/sitemap.ts:129` não conferem.
- ❌ `as unknown as never` para passar JSON às RPCs: `src/lib/customerKits.ts:144-145`, `src/lib/magazines.ts:180-181`, `src/lib/customerMockups.ts:101`. Nesses argumentos o compilador deixa de checar.
- ❌ 145 asserções `!`, 22 em `api/_lib/contracts.ts:509-603`, porque o coletor de erros devolve valor opcional e a garantia fica na cabeça de quem lê.
- ❌ 65 arquivos de teste TypeScript (`tests/ui`, `tests/scripts` e raiz de `tests/`) fora de qualquer `tsconfig`; 57 scripts `.mjs` sem `@ts-check` (0 com). `scripts/` soma 23.775 linhas.

**Linha de base (24/09)**

| Achado | Situação | Evidência |
|---|---|---|
| A-012 tipo TypeScript usado como validação nos webhooks | RESOLVIDO | `resendEventSchema.safeParse` (`api/notification-events-resend.ts:42,74`) e `whatsappEventSchema.safeParse` (`api/notification-events-whatsapp.ts:37,158`) |

**Achados**
- **TIP-01 · P2 · Dois validadores do pedido de orçamento.** O normalizador manual (`api/_lib/contracts.ts:478-605`) decide em produção; o esquema Zod (`api/_lib/schemas/lead.ts`, 169 linhas) só decide com `LEAD_SCHEMA_STRICT=1`, variável que não existe em produção. O comentário promete um "corte" que não foi feito (`contracts.ts:461-464`). Impacto: campo novo precisa ser escrito duas vezes; esquecer um lado só aparece quando o corte for ligado, recusando pedido válido.
- **TIP-02 · P2 · Ferramentas de produção sem tipo.** Os scripts que conferem o destino do banco, o artefato da Vercel, a fumaça e a rotação de chave são JavaScript sem checagem. Impacto: erro de nome só aparece na hora do release.
- **TIP-03 · P3 · JSON das RPCs sem forma comum.** Kit, revista e mockup gravam objetos com `never` e releem com normalizador próprio; não há tipo único entre o que grava e o que lê. Impacto: item salvo em formato errado some em silêncio na releitura (`normalizeKit` descarta o que não reconhece).
- **TIP-04 · P3 · 65 testes não compilam em lugar nenhum.** Uma assinatura trocada em componente testado ali não acusa erro de tipo. Impacto: teste que passa com propriedade inexistente.

**Checklist** — strict ✔ · any ✔ (0) · tipos compartilhados front/back ✔ (`shared/`) · uniões ✔ · generics ✔ · retornos ✔ · null safety parcial (145 `!`) · validação em execução parcial (TIP-01) · props ✔ · tipos do banco gerados ✔ · `as` parcial (420).

**Gaps para 10/10** — um validador por contrato com o tipo inferido dele; 0 `as unknown as never`; testes e scripts no compilador; regras `no-unsafe-*` do typescript-eslint na API.

**Ações corretivas**
1. **[P2] [Tipagem] — Fazer o corte para o esquema único** · Impacto alto · Esforço M · Refatoração · `api/_lib/contracts.ts`, `api/_lib/schemas/lead.ts`. Zod decide forma e tipos; o normalizador só transforma. O tipo vira `z.infer<typeof quoteLeadSchema>` e os 22 `!` somem. Aceite: os testes de contrato atuais passam com o esquema decidindo; `LEAD_SCHEMA_STRICT` deixa de existir.
2. **[P2] [Tipagem] — Compilar testes e scripts** · Impacto médio · Esforço M · Configuração · `tsconfig.tests.json` com `"include": ["tests/ui", "tests/scripts", "tests/*.ts"]` e, para scripts, `checkJs` começando por `smoke-deployment`, `verify-vercel-artifact`, `validate-site-supabase-target` e `generate-site-api-jwt`. Aceite: `npm run typecheck` cobre 100% dos `.ts` versionados e esses 4 scripts.
3. **[P3] [Tipagem] — Ligar as travas gratuitas** · Impacto baixo · Esforço P · Configuração · `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns` e `noImplicitOverride` nos dois `tsconfig`. Aceite: typecheck verde com 1 ajuste em `SharedSelectionPage.tsx:85`.
4. **[P3] [Tipagem] — Tipar o JSON das RPCs** · Impacto médio · Esforço P · Refatoração · `src/lib/customerKits.ts`, `magazines.ts`, `customerMockups.ts`. Um conversor único, `const toJson = <T extends JsonCompatible>(v: T): Json => v`, com `JsonCompatible` aceitando só valor serializável. Aceite: 0 `as unknown as never` em `src`.
5. **[P3] [Tipagem] — Conferir a resposta da IA na tela** · Impacto baixo · Esforço P · Correção · `KitPrompt.tsx`, `KitIdentity.tsx`: validar com a mesma função de `shared/kitAi.ts` antes de usar. Aceite: resposta `{}` vira mensagem de indisponível, com teste.

### 19. Validação: 6,5/10 (peso 2)

**Por que essa nota.** A entrada é bem defendida: servidor confere tudo de novo, limites existem no formulário, na API e no banco, e a imagem anexada passa por assinatura de arquivo e limpeza de metadados. O que derruba a nota é o retorno ao cliente: quando a recusa é de negócio (produto saiu, mínimo mudou, cor saiu), a tela diz "tente em instantes", e tentar de novo nunca resolve. Também há regras escritas em duplicidade, o CNPJ alfanumérico é recusado e há textos com letras trocadas por "?" em produção. Não é menor porque nada inválido chegou ao banco nos cenários simulados.

**Evidências**
- ✅ Limites iguais em três camadas para nome, empresa, e-mail, telefone e observações (campo, `api/_lib/contracts.ts`, CHECKs de `quote_requests`).
- ✅ Corpo limitado a 64 KB, tipo `application/json`, origem e chave de repetição conferidos (`api/_lib/leadHandler.ts:107-125`).
- ✅ Erros por campo no contrato v2, todos de uma vez, com foco no primeiro campo recusado (`IssueCollector` em `contracts.ts`; `QuotePage.tsx`, tratamento E-034).
- ✅ Datas reais (31/02 recusado), sem passado no fuso de São Paulo, entrega não pode ser depois do evento (`contracts.ts`, `deadline` e `normalizeLeadPayload`).
- ✅ Upload: só PNG, JPEG e WebP, 10 MB, assinatura do arquivo, limpeza de EXIF e PDF em quarentena (`api/briefing-assets.ts`; limites repetidos no bucket).
- ✅ Regras de contato compartilhadas e com teste de paridade (`shared/contactRules.ts`, `tests/api/contact-parity.test.ts`).
- ✅ HTML escapado no e-mail (`api/_lib/notificationProviders.ts`, função `html`) e quebras de linha removidas dos textos curtos.
- ✅ Transições e limites de ajuste (3 pendentes, 800 caracteres) no banco (`request_my_quote_adjustment`).
- ❌ Recusas de catálogo perdem a mensagem no caminho (`src/lib/http.ts:16-18,132-133`).
- ❌ Dois validadores do mesmo pedido: normalizador escrito à mão (o que vale) e Zod (`api/_lib/schemas/lead.ts`), este só decide com `LEAD_SCHEMA_STRICT=1`, fora da lista de produção.
- ❌ Telefone aceita qualquer sequência de 10 dígitos ou mais (`shared/contactRules.ts:19-22`).

**Linha de base (24/09)**

| Achado | Situação | Evidência |
|---|---|---|
| A-006 prazo acabava antes do corpo da resposta | RESOLVIDO | temporizador só é limpo no `finally`, após ler o corpo (`src/lib/http.ts:149`, `api/_lib/catalogValidation.ts:145`, `persistLead` em `siteDatabase.ts`) |
| A-009 troca de senha sem trava de envio | RESOLVIDO | trava por ref e estado, botão desabilitado, `try/catch` e sessão conferida (`src/pages/SetPasswordPage.tsx`, função `submit`) |
| A-021 cor inexistente aceita | RESOLVIDO | ver dimensão 11 |

Resíduo do A-006: as chamadas novas do navegador a `/api/cnpj` e `/api/kit-ai` não têm prazo próprio (`src/lib/cnpjLookup.ts:53`, `KitPrompt.tsx`); o servidor corta antes, então o risco é baixo.

**Achados**
- **VAL-01 · P1 · A recusa que o cliente poderia resolver vira "tente em instantes".** O servidor responde "A quantidade do produto 1 está abaixo do mínimo atual", mas o navegador só repassa um código (`consent_required`) e troca o resto por texto genérico. Simulado com `postJson` e `visitorErrorMessage` reais: `catalog_minimum_not_met`, `catalog_item_unavailable` e `catalog_variant_unavailable` mostram "Não conseguimos enviar agora. Tente novamente em alguns instantes." Acontece com seleção guardada há dias no navegador, já que o orçamento não reconfere mínimo ao abrir. O cliente tenta, falha sempre e desiste.
- **VAL-02 · P2 · CNPJ com letras é recusado.** O formato alfanumérico da Receita (IN RFB 2.229/2024, previsto a partir de julho de 2026) não passa: o campo apaga letras (`QuotePage.tsx:986`) e o cálculo só aceita 14 dígitos (`api/cnpj.ts`, `src/lib/cnpjLookup.ts`). Simulado com o exemplo oficial `12ABC34501DE35`: "Esse CNPJ não confere". O campo é opcional, mas preenchido errado trava o envio. A data de vigência vem do meu conhecimento, a confirmar.
- **VAL-03 · P2 · Contato impossível é aceito.** Simulado: telefones `00000000000` e `(01) 11111-1111`, e-mail `a..b@c.d` e nome feito só de caracteres invisíveis passam na API. Como telefone e e-mail são o único caminho até o cliente (BIZ-01), contato inválido é pedido perdido. Domínio digitado errado (`gmail.con`) também passa sem sugestão.
- **VAL-04 · P2 · Texto quebrado visível ao cliente.** Letras acentuadas viraram "?" em mensagens reais: "D? um nome de at? … caracteres para a revista", "O link desta revista n?o ? v?lido" (`src/lib/magazines.ts:71-86,186`, recurso ligado em produção), a descrição do presente no WhatsApp (`shared/pageMeta.ts:58`) e a frase de verba do quiz (`src/lib/budgetFit.ts`, desligado). A guarda `encoding:check` procura outro tipo de corrupção (UTF-8 lido como Latin-1) e não enxerga "?".
- **VAL-05 · P2 · Duas fontes de regra para o mesmo pedido.** `contracts.ts` e `schemas/lead.ts` precisam mudar juntos; o cálculo do CNPJ existe em dois arquivos, o mínimo do kit em três. Os testes de paridade seguram parte. O campo `cnpj` mostra o efeito: validado em todo lugar, gravado em nenhum (BIZ-06).
- **VAL-06 · P3 · Limite que engana.** O campo de observações aceita 800 caracteres e o site junta contexto no mesmo espaço. Com 800 digitados, `fitLeadNotes` corta o fim do texto do cliente para caber o prefixo "observações: " (`src/lib/leadNotes.ts`), sem avisar.

**Checklist** frente ✔ · servidor ✔ · schema compartilhado: parcial (Zod em oito rotas; no pedido só decide sob flag) · mensagens: parcial (VAL-01, VAL-04) · upload com assinatura ✔ · CNPJ: parcial (dígito ✔, alfanumérico ✘); CPF e CEP: N/A, o site não pede · telefone e e-mail: parcial · limites ✔ · HTML ✔ · faixas e intervalos: parcial (prazo aceita 2099) · relações e transições ✔ · regras próprias ✔ (kit, mínimo, duplicado).

**Gaps para 10/10**: mensagem de negócio até a tela, com o item destacado; um só schema para o pedido; CNPJ novo; telefone com DDD real; guarda para "?" no lugar de acento.

**Ações corretivas**
1. **[P1] [Validação] — Levar a recusa de catálogo até o item** · Impacto alto · Esforço P · Tipo bug · `api/_lib/catalogValidation.ts:102-119`, `src/lib/visitorErrors.ts`, `QuotePage.tsx`. Enviar `fields: [{ field: 'items[0].quantity', code: 'below_minimum' }]` e traduzir por código:
   ```ts
   if (code === 'catalog_minimum_not_met') return 'O mínimo de um dos produtos mudou. Ajuste a quantidade destacada e envie de novo.';
   if (code === 'catalog_item_unavailable') return 'Um dos produtos saiu do catálogo. Remova o item destacado para enviar.';
   ```
   Tirar `catalog_validation_unavailable` da incerteza (incluir em `KNOWN_DEFINITIVE_CODES`) e mostrar o WhatsApp. Aceite: E2E com 422 mostra a frase certa e foca o item; com 503 não diz "não sabemos se chegou".
2. **[P2] [Validação] — CNPJ alfanumérico** · Impacto médio · Esforço P · Tipo regra · criar `shared/cnpj.ts` e apagar as duas cópias. Valor de cada caractere = código ASCII − 48, pesos iguais, dois últimos numéricos.
   ```ts
   const raw = value.toUpperCase().replace(/[^0-9A-Z]/g, '');
   if (!/^[0-9A-Z]{12}\d{2}$/.test(raw)) return false;
   const soma = (s: string) => [...s].reduce((t, c, i) => t + (c.charCodeAt(0) - 48) * (2 + ((s.length - 1 - i) % 8)), 0);
   ```
   Aceite: `12ABC34501DE35` e `11222333000181` válidos; troca de um caractere, inválido. Conferir antes se a BrasilAPI já consulta o formato novo.
3. **[P2] [Validação] — Corrigir os textos e ampliar a guarda** · Impacto médio · Esforço P · Tipo bug · `magazines.ts`, `pageMeta.ts`, `budgetFit.ts`, `scripts/validate-encoding.mjs`. Dentro de textos, acusar `/[a-zà-ú]\?[a-zà-ú]/i` e ` \? ` com exceção para URL, e endurecer `budgetFit.test.ts` para o texto exato. Aceite: a guarda falha no HEAD atual e passa depois.
4. **[P2] [Validação] — Telefone brasileiro de verdade** · Impacto médio · Esforço P · Tipo regra · `shared/contactRules.ts`. DDD da lista oficial, celular com 9, recusar todos os dígitos iguais; `+` libera internacional de 8 a 15 dígitos. Recusar nome sem nenhuma letra. No e-mail, sugerir sem bloquear ("você quis dizer gmail.com?"). Aceite: casos de `contact-parity.test.ts` atualizados nas duas camadas.
5. **[P3] [Validação] — Um schema só para o pedido** · Impacto médio · Esforço M · Tipo refatoração · `api/_lib/contracts.ts`, `schemas/lead.ts`. Ligar `LEAD_SCHEMA_STRICT=1` em preview por duas semanas, comparar recusas e então derivar o tipo com `z.infer`. Aceite: um arquivo define limites e tipos.

### 20. Operações: 5,5/10 (peso 1)

**Por que essa nota.** O fluxo de mudança é disciplinado para uma equipe de agentes: branch, PR, quatro checks, decisões registradas e dependências semanais. A parte humana e de resposta é fraca. Ninguém revisa obrigatoriamente, os segredos nunca foram trocados, incidentes não viram registro, e o time continuou publicando com o site fora do ar. Não é menor porque a rastreabilidade (PR, SHA, evidência) é acima da média.

**Evidências**
- ✅ 535 de 590 commits da `main` seguem o prefixo combinado (91%, `git log --first-parent --since=2026-09-08`).
- ✅ Template de PR pede evidência real e cuidados de migration; templates de issue para CI quebrada e release bloqueado.
- ✅ Dependabot semanal agrupado, com carência de 7 a 30 dias (`.github/dependabot.yml`); 0 alertas abertos (medido ao vivo).
- ✅ Decisões com motivo, evidência e reversibilidade (`docs/decisoes/`, 60 itens só em 01/12).
- ✅ Vigia semanal de branches e refs órfãs que nunca apaga (`stale-branches.yml`).
- ❌ 0 aprovações exigidas; CODEOWNERS pede revisão sem bloquear (`.github/CODEOWNERS`).
- ❌ **5 merges na `main` depois da queda das 21:23 UTC de 24/12** (#781, #774, #775, #776, #784), com os releases bloqueados.
- ❌ Rotação: lembrete cobre 2 segredos (`secrets-rotation-reminder.yml:42-43`); a issue 80, de 01/10, segue aberta sem troca registrada.
- ❌ Nenhum postmortem: a semana sem crons só aparece no texto do commit #517.
- ❌ Backlog em quatro lugares: ledger de 230 linhas, plano Z, índice de 690 etapas e issues. `PLANO_Z_PROGRESSO.md` marca 158 entregues, e o índice gerado, 204.

**Achados**
- **OPS-01 · P1 · Publicação continua com a produção parada.** Cinco mudanças, três delas de produto, acumularam sem ir ao ar e subiram juntas de madrugada, na carona de um merge de documentação. Se uma quebrasse, o culpado seria difícil de achar. Nada manda parar quando o release está vermelho.
- **OPS-02 · P2 · Segredos sem rotação e sem inventário.** Quem tiver uma credencial antiga continua entrando. `PRESENT_TOKEN_SECRET` e `RESEND_API_KEY` não aparecem nem no runbook nem no lembrete; o lembrete também não procura issue existente e abrirá outra em 01/01.
- **OPS-03 · P2 · Incidentes sem registro.** Dois em dezembro (crons e pausa) e nenhuma causa, linha do tempo ou ação preventiva em documento. O mesmo erro pode voltar na próxima troca de equipe.
- **OPS-04 · P2 · Mudança sensível sem segunda conferência técnica.** A regra 8 manda deixar DDL e CI para o dono, mas é só texto: o GitHub deixa qualquer agente mesclar. Um engano em migration vai direto ao banco de produção.
- **OPS-05 · P3 · Detector de divergência do banco ainda mudo.** `scripts/database-drift-allowlist.json` segue em `so-relatorio`, com zero diferenças triadas e prazo em 01/01/2027. Vencido o prazo sem triagem, continua sem abrir issue.
- **OPS-06 · P3 · Sem notas de versão.** São 458 PRs com número no título desde 08/09 e nenhuma forma de o dono saber "o que mudou esta semana".

- **OPS-07 · P3 · Cópias automáticas poluem o repositório público.** Este clone tem 596 tags `arquivo/*` e mais de 300 refs `autosave/*`; a auditoria de 17/12 contou 2.298 refs remotas (`docs/AUDITORIA_REFS_REMOTAS_20261217.md:29`). O relatório semanal existe, mas a triagem está parada (issue 761, 975 arquivos, medido ao vivo), e trabalho útil pode ficar perdido no meio.

**Checklist** git flow ✔ · review ✘ (não obrigatório) · deploy ✔ · hotfix ✘ (sem procedimento) · incidentes ✘ · backlog parcial · dependências ✔ · revisão de segurança parcial · troubleshooting parcial · release notes ✘

**Gaps para 10/10** freio quando a produção para, registro de incidentes, rotação feita, revisão obrigatória do que é sensível, fila única.

**Ações corretivas**
1. **[P1] [Operações] — Parar merges com release vermelho** · Impacto: alto · Esforço: 2 h · Tipo: processo/CI · Arquivos: `AGENTS.md`, `quality.yml` · Regra nova no Fluxo Git e passo no `validate`: se existir issue aberta "Release de produção parado", reprovar PR sem a label `corrige-release`. Depende da ação 1 da dimensão 5. Aceite: com a issue aberta, PR comum não mescla.
2. **[P2] [Operações] — Fazer a rotação e completar o inventário** · Impacto: alto · Esforço: 3 h · Tipo: segurança · Arquivos: `secrets-rotation-reminder.yml`, `RUNBOOK_ROTACAO_SEGREDOS.md` · Listar todos por nome e local, evitar issue duplicada e registrar data. Aceite: issue 80 fechada com data por segredo; teste compara `process.env.*` e `secrets.*` com o runbook.
3. **[P2] [Operações] — Registro de incidente** · Impacto: médio · Esforço: 2 h · Tipo: docs · Arquivos: `docs/incidentes/MODELO.md` + os dois de dezembro · Linha do tempo, impacto, causa, por que não avisou, ação com dono. Aceite: os dois publicados.
4. **[P2] [Operações] — Exigir revisão do dono em caminhos sensíveis** · Impacto: alto · Esforço: 1 h · Tipo: GitHub · Arquivos: `CODEOWNERS`, ruleset · Checagem obrigatória que só passa com a label `aprovado-dono` quando a PR toca `site-supabase/`, `.github/` ou `vercel.json`, e que confira quem aplicou a label. Aceite: PR de migration sem aprovação não mescla.
5. **[P2] [Operações] — Concluir a triagem do drift do banco** · Impacto: médio · Esforço: 3 h · Tipo: banco · Arquivo: `database-drift-allowlist.json` · Aceite: diferenças justificadas e modo `abre-issue` ativo até 01/01.
6. **[P3] [Operações] — Notas semanais e fila única** · Impacto: médio · Esforço: 2 h · Tipo: processo · Release semanal gerado dos títulos de PR; issues como única fila aberta. Aceite: o dono lê a semana em uma página.

---

## 3. Scorecard consolidado

| # | Dimensão | Nota | Peso | Pontos | Resumo |
|---|---|---|---|---|---|
| 1 | Arquitetura | **7,0** | 2 | 14,0 | Camadas reais; páginas desligadas seguem anunciadas |
| 2 | Autenticação | **6,0** | 3 | 18,0 | Fluxo do cliente bom; operador sem segundo fator |
| 3 | Autorização | **8,0** | 3 | 24,0 | RLS em 33/33 tabelas, visitante executa 0 funções |
| 4 | Banco de Dados | **7,5** | 2 | 15,0 | 113 = 113 migrations; restauração nunca provada |
| 5 | CI/CD | **7,0** | 1 | 7,0 | Release com rollback; falha não avisa |
| 6 | Data Integrity | **6,0** | 3 | 18,0 | Transações certas; repetição duplica pedido |
| 7 | Documentação | **6,0** | 1 | 6,0 | Gerada é ótima; a escrita à mão envelheceu |
| 8 | Infraestrutura e DevOps | **5,0** | 1 | 5,0 | Base certa; sem cópia e sem homologação |
| 9 | Logging | **5,0** | 1 | 5,0 | Ponto único, sem dado pessoal; sem estrutura |
| 10 | Observabilidade | **4,0** | 1 | 4,0 | Sensores prontos; alerta sem destino |
| 11 | Lógica de Negócio | **5,0** | 1 | 5,0 | Regras sólidas; venda não fecha em produção |
| 12 | Manutenibilidade | **5,5** | 1 | 5,5 | Pouca duplicação; função de 902 linhas |
| 13 | Operacionalidade | **4,5** | 1 | 4,5 | Mecanismos prontos; ninguém é avisado |
| 14 | Performance | **6,5** | 1 | 6,5 | Servidor rápido; peso cresce e campo não é visto |
| 15 | Qualidade de código | **6,0** | 1 | 6,0 | Disciplina rara; dois defeitos no ar |
| 16 | Segurança | **6,0** | 3 | 18,0 | Base boa; uma rota custa caro |
| 17 | Testes | **7,0** | 2 | 14,0 | 4 mil testes; camadas isoladas |
| 18 | Tipagem | **8,0** | 2 | 16,0 | 0 `any`; tipos do banco gerados |
| 19 | Validação | **6,5** | 2 | 13,0 | Servidor confere tudo; recusa mal explicada |
| 20 | Operações | **5,5** | 1 | 5,5 | Fluxo rastreável; sem resposta a incidente |
| | **Total** | **6,4** | **33** | **210,0** | |

**Conta:** (peso 3: 26 × 3 = 78) + (peso 2: 36 × 2 = 72) + (peso 1: 60) = 210, dividido por 33 = **6,36, arredondado para 6,4**.

---

## 4. Top 10 ações por retorno

Ordem pelo que protege venda e dado com menos trabalho. A descrição técnica, os arquivos e o aceite estão na dimensão indicada.

| # | Ação | Achados | Impacto | Esforço | Onde |
|---|---|---|---|---|---|
| 1 | Repetir o envio sem criar pedido duplicado | DAD-01, BIZ-02, TST-01 | Alto | P | Dim. 6, ação 1 |
| 2 | Corrigir o endereço público que consome o servidor | SEG-01 | Alto | P | Dim. 16, ação 1 |
| 3 | E-mail do time com prazo, observações, kit e mensagem | BIZ-01 | Alto | P | Dim. 11, ação 1 |
| 4 | Vigia vermelho quando o site estiver fora, e aviso no celular | OPE-01, OBS-01, OBS-02 | Alto | P | Dim. 13, ações 1 e 2; dim. 10, ação 1 |
| 5 | Release quebrado abre aviso na hora | CICD-01 | Alto | P | Dim. 5, ação 1 |
| 6 | Vincular sozinho o logo que o cliente anexou | QUA-01 | Alto | P | Dim. 15, ação 1 |
| 7 | Dizer ao cliente o que ajustar quando o pedido é recusado | VAL-01 | Alto | P | Dim. 19, ação 1 |
| 8 | Tirar do rodapé, do sitemap e dos botões as páginas desligadas, e esconder a IA sem chave | ARQ-01, ARQ-02, BIZ-05 | Alto | M | Dim. 1, ações 1 e 2 |
| 9 | Aceitar o pedido mesmo com o catálogo fora | BIZ-03 | Alto | M | Dim. 11, ação 3 |
| 10 | Backup próprio, cifrado e privado, com restauração ensaiada | BAN-01, INF-01 | Crítico | M | Dim. 8, ações 1 e 2 |

**Atenção à ordem no back-office:** cadastrar o primeiro operador (BIZ-01) libera ver todos os clientes. Faça junto o segundo fator (AUTH-01). Até lá, a ação 3 já resolve o essencial, porque leva os dados do pedido ao e-mail do time.

---

## 5. Roadmap em 3 ondas

"Dono" marca o que precisa da aprovação dele: mudança no banco de produção, em workflow ou segredo, custo, ou conta.

### Onda 1: Quick wins (1 a 3 dias)

| Ação | Achados | Esforço | Dono |
|---|---|---|---|
| Hash do pedido só com o que o cliente enviou | DAD-01, BIZ-02 | P | |
| Neutralizar a rota que consome o servidor | SEG-01 | P | |
| E-mail interno completo | BIZ-01 | P | sim (função do banco) |
| Vínculo automático do anexo | QUA-01 | P | |
| Recusa de catálogo com a frase certa e o item destacado | VAL-01 | P | |
| Esconder páginas e botões desligados | ARQ-01, ARQ-02, BIZ-05 | M | |
| 503 da plataforma deixa o vigia vermelho | OPE-01 | P | sim (workflow) |
| Aviso quando o release falha | CICD-01 | P | sim (workflow) |
| Destino para os alertas e monitor externo | OBS-01, OBS-02 | P | sim (conta) |
| Devolver as rotinas à Vercel (o plano é Pro) | OPE-03 | P | sim (infra) |
| Letras trocadas por "?" e guarda que as pega | QUA-02, VAL-04 | P | |
| Prova social por setor e logo em SVG | SEG-06, SEG-07 | P | |
| Tirar o teste publicado como rota | CICD-05, QUA-04 | P | |
| Corrigir os três runbooks errados | DOC-01, DOC-02, DOC-03 | P | |
| Registrar falha do sitemap | LOG-01 | P | |

### Onda 2: Sprint 1 (1 a 2 semanas)

| Ação | Achados | Esforço | Dono |
|---|---|---|---|
| Backup cifrado e privado, com ensaio de restauração | BAN-01, INF-01 | M | sim (custo) |
| Segundo fator e primeiro operador | AUTH-01, BIZ-01 | M | sim (banco) |
| Pedido aceito com o catálogo fora | BIZ-03 | M | |
| Falha do e-mail interno visível | BIZ-04 | M | sim (banco) |
| Gravar CNPJ e setor; mesclar a PR 785 (caixa e recado) | DAD-02, BIZ-06 | M | sim (banco) |
| Teste do pedido com API e banco reais | TST-01 | M | sim (workflow) |
| Teste de navegador com as chaves de produção | TST-02 | M | |
| Assinatura conferida em `/aprovar` e chave própria de campanha | SEG-02, MAN-03 | P | sim (segredo) |
| Limite de uso no banco | SEG-03, ARQ-03 | M | |
| Remover credenciais sem uso | SEG-04, INF-03 | P | sim (conta) |
| Parar merges com release vermelho e recusar versão antiga | OPS-01, CICD-02 | P | sim (workflow) |
| Registro dos dois incidentes de dezembro e runbook "site fora do ar" | OPS-03, OPE-02, INF-02 | P | |
| Protocolo único e prazo com feriado | BIZ-08, BIZ-09 | P | sim (banco) |
| Sitemap em paralelo | PER-01 | P | |
| Dono do logo conferido no link; permissões do `site_api` | AUTZ-01, AUTZ-02 | M | sim (banco) |

### Onda 3: Sprint 2 (2 a 4 semanas)

| Ação | Achados | Esforço | Dono |
|---|---|---|---|
| Direitos do titular completos: exclusão, exportação, consentimento | DAD-03, DAD-04, DAD-05, SEG-05 | M | sim (banco) |
| Trilha de operador e trilhas imutáveis | DAD-06, AUTZ-03 | P | sim (banco) |
| Teto de arquivos e validade do logo | BAN-02, BAN-03 | P | sim (banco) |
| Login: CAPTCHA, PKCE, sessão com prazo, configuração vigiada | AUTH-02 a AUTH-05 | M | sim (conta) |
| Credencial de menor privilégio em produção | AUTZ-02 | M | sim (segredo) |
| Ensaio de rollback | CICD-03 | P | sim (janela) |
| Saúde profunda, correlação e rastreador de erros | OBS-03, OBS-04, LOG-02 | M | sim (dependência) |
| Proposta sem trabalho manual e aviso ao cliente | BIZ-07 | G | sim (banco) |
| Separar o envio do orçamento em partes menores | MAN-02 | G | |
| Peso da entrada e fotos no tamanho certo | PER-02, PER-04 | M | sim (custo) |
| CNPJ com letras e telefone de verdade | VAL-02, VAL-03, DAD-08 | P | |
| Rotação de segredos com data | OPS-02 | M | sim (segredos) |
| Revisão obrigatória em caminho sensível | OPS-04 | P | sim (GitHub) |

### Backlog

Catálogo contínuo do celular antes de ligar a chave (MAN-01) · validador único do pedido (TIP-01, VAL-05) · testes e scripts no compilador (TIP-02, TIP-04) · contrato das 27 rotas e README (dim. 7) · arquivo morto de planos (MAN-04, DOC-06) · formatador (dim. 15) · chaves em tempo de execução (OPE-05) · domínio próprio (INF-06) · ambiente de homologação (INF-05) · fase B do catálogo (A-022) · triagem de cópias automáticas (OPS-07) · notas de versão (OPS-06) · demais P3.

---

## 6. O que ficou NÃO AUDITÁVEL

| Item | Motivo | O que foi tentado |
|---|---|---|
| Contagem real de pedidos, itens, contatos e avisos; pedidos duplicados desde 03/12 | Acesso insuficiente ao banco vivo | Não há conector deste banco; o conector geral não lista o projeto; o ambiente não alcança `supabase.co`. O retrato traz estimativas, não contagem |
| Plano do Supabase, backups existentes, PITR | Sem acesso ao painel | Mesmo caminho; o retrato não traz esses campos |
| Configuração do login em produção (senha mínima, limites, envio de e-mail) | Sem acesso à Management API | O arquivo `auth.md` do retrato registra a API desabilitada |
| Motivo da pausa de 24/12 | A API da Vercel não informa e o repositório não registra | Projeto, time, publicações e logs consultados; nenhum deles diz a causa |
| Velocidade real no celular do cliente | O plano não libera a leitura do Speed Insights (402) | Consulta feita e negada |
| Entrega dos e-mails ao time | Verificar exigiria enviar mensagem real ou abrir a caixa | Só o código e a fila foram lidos |
| Alcance atual da chave pública do catálogo (A-022) | O banco é do Promo Gifts, fora deste escopo | Contrato relido; consulta não refeita |
| Peso das fotos de produto | O ambiente não alcança o servidor de imagens | Só o código foi lido |
| Rollback, login com e-mail real, repetição do pedido em produção | Mudariam dado ou estado de produção | Repetição provada em memória com o código real |

---

## 7. Situação dos 22 achados de 24/09/2026

| Achado | Tema | Situação |
|---|---|---|
| A-001 | Release parava ao ler a Vercel | Resolvido |
| A-002 | Node do release fora do exigido | Resolvido |
| A-003 | Favorito novo desfeito por ação antiga | Resolvido |
| A-004 | Escritas de favorito fora de ordem | Resolvido |
| A-005 | Selo de arquivo só pelo cabeçalho | **Parcial**: PDF saiu, imagem ainda passa só pelos primeiros bytes |
| A-006 | Prazo acabava antes do corpo da resposta | Resolvido |
| A-007 | Favoritos de outra conta | Resolvido |
| A-008 | Página fracionária no histórico | Resolvido |
| A-009 | Troca de senha sem trava | Resolvido |
| A-010 | Promoção ressuscitava favorito removido | Resolvido |
| A-011 | Catálogo sem prazo máximo | Resolvido |
| A-012 | Webhook quebrava com JSON fora do formato | Resolvido |
| A-013 | Analytics fora do ar | Resolvido (eventos recebidos, medido ao vivo) |
| A-014 | Speed Insights sem limpeza de endereço | Resolvido |
| A-015 | Galeria com semântica inválida | Resolvido |
| A-016 | Permissão a mais em duas funções | Resolvido nelas; o padrão que as criou continua |
| A-017 | Índice do titular incompleto | Resolvido |
| A-018 | HTML das rotas profundas vinha da produção | Resolvido |
| A-019 | Envio mais longo que a espera do cliente | Resolvido |
| A-020 | Página de ideias sem estado vazio | Resolvido |
| A-021 | Cor não conferida | Resolvido |
| A-022 | Chave pública do catálogo alcança mais que o necessário | **Aberto** no contrato; não reconsultado |

O plano de setembro ([`PLANO_100.md`](PLANO_100.md)) fica como histórico; o plano que vale é a seção 5.

---

## 8. Decisões que são só do dono

1. **Quem atende os pedidos.** Escolher o primeiro operador e exigir segundo fator.
2. **Backup e restauração.** Confirmar o plano do Supabase e aprovar o custo de uma cópia privada.
3. **Conta da Vercel.** Registrar a causa da pausa, ligar aviso de uso e autorizar as rotinas de volta à Vercel.
4. **PR 785.** Quatro mudanças no banco, entre elas gravar caixa e recado do kit.
5. **Inteligência artificial.** Contratar a chave ou esconder os botões que hoje falham sempre.
6. **Credenciais sem uso e rotação.** Autorizar a remoção e a troca.
7. **Domínio próprio.**
8. **Privacidade.** Preencher razão social e encarregado, e definir o que chega ao e-mail do time.
9. **Preço na ficha.** Manter "a partir de" ou a resposta que diz que o site não mostra preço.

---

## 9. Nota final: 6,4 de 10

O Promo Brindes V1 tem fundação de sistema maduro e operação de sistema novo. O código é tipado sem atalhos, o banco nasce de migrations conferidas uma a uma, as permissões são fechadas por padrão e quatro mil testes rodam a cada mudança; 19 dos 22 achados de setembro foram resolvidos por completo. O que segura a nota é o encontro com a vida real: o pedido repetido se duplica, o time recebe metade da informação, páginas anunciadas não existem, e o sistema não sabe pedir socorro quando para. São, na maioria, correções pequenas em peças que já estão prontas. Com a onda 1 e a prova de restauração, a estimativa é chegar perto de 7,5; passar de 8 depende de operar o fluxo inteiro com um vendedor real e de medir, não supor, que ele funciona.
