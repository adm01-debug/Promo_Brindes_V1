# Decisões delegadas pelo dono — 01/12/2026

## Fonte da delegação

Mensagem escrita do dono, enviada como objetivo (`/goal`) da sessão https://claude.ai/code/session_01N1ArYRVAwmiEVu7SPucW4Y em **01/12/2026, 01:30 UTC** (30/11/2026, 22:30 em Brasília). Trechos literais, com a grafia original:

> "Você está autorizado por mim o dono do negócio a criar e implementar todos os códigos, uis, designs, ux, funções, backend, banco de dados, regras de negócios, credencias e tudo mais que for necessário para chegarmos em nossa meta!"
>
> "vc precisa ter certeza absoluta (byte x byte) de cada branch ou pr antes de exclui-la , só podemos excluiar aquilo que temos certeza ja foi incorporado a main ou ficou realmente absoleto"
>
> "Eu autorizo vc a trabalhar em todos os locais (Supabase, Banco de dados, Github, Vercel, etc). Eu autorizo vc a executar tudo que o dev senior precisa para realizar suas tarefas de trabalho! Eu autorizo vc a tomar todas as decisões necessárias, depois de fazer uma análise exaustiva e minuciosa sobre. Agora vc é responsável por aquilo que decidir, todo o sucesso é seu e todo fracasso tb!"

**Este arquivo não cria exceção ao `AGENTS.md`.** O `AGENTS.md` vence o que estiver em `docs/`. A autoridade vem da mensagem acima, que é instrução direta do dono. Este registro só documenta como ela foi usada, item por item. Travas mantidas em todas as decisões: nenhum dado do mundo real inventado, nenhum custo novo, nada destrutivo (dado de produção não se apaga sem o OK explícito do dono; revogar, nunca dropar) e migrations só aditivas.

### Exceções às regras do `AGENTS.md` usadas com base nessa mensagem

| Regra | Exceção | Critério | Quem fica fora |
| --- | --- | --- | --- |
| Regra 8 do Fluxo Git (CI/workflows, segredos, `.env.example` com o dono) | **Só a PR #309** é mergeada pelo agente | A PR já existe, foi escrita por outro agente e revisada; não muda segredo, permissão, settings nem nome de check obrigatório; não troca pin existente e só **acrescenta** um: a soma SHA-256 do `actionlint` em `workflows-lint.yml` (endurece o download); um revert devolve o estado anterior. **Condição a cumprir antes do merge, não fato já atendido:** em 01/12 a #309 (head `56516df`, base `37109fa`) **conflita** com a `main` `7b724e1` no `package.json` (linha `check`, reescrita pela #313); só mergeia depois de atualizada sobre a `main` vigente, com `git merge-tree --write-tree` saindo 0 e **todos os checks rodados de novo e verdes sobre esse novo head** (SHA citado na PR). A mensagem do dono manda não perder nem deixar parado o trabalho de outro agente | R1–R13, o passo do D23, o input do D20, a janela do D22 e toda PR de migration ainda não existem, não foram revisadas e mexem em segredo, permissão, settings, check obrigatório, Environment, release ou banco de produção. Ficam com o dono (seção 6) |
| Mockup aprovado pelo dono antes de mudança visual | **Só o D30** dispensa mockup prévio | Troca apenas o nome de classes por classes que já existem, sem CSS novo, numa tela interna (back-office). **Muda de propósito a aparência dos botões:** altura (do padrão do navegador, cerca de 20 px, para ≥ 40 px), espaçamento, cantos e sombra; ordem, texto, comportamento e estrutura da página ficam iguais. Capturas antes e depois (1280 e 390 px) vão no corpo da PR para revisão posterior; se em 390 px surgir rolagem horizontal ou botão cortado, a PR para e o D30 volta para o lote de mockups. Base: "uis, designs, ux" na mensagem | Todo o resto que muda a tela (seção 5) segue com mockup aprovado antes do código |
| "Destrutivo de verdade: uma linha … confirma?" | **Nenhuma exceção** | Apagar dado de produção continua pedindo o OK explícito do dono, em uma linha. Por isso D9, MG2, MG5 (parte do log) e MG11 (purga curta) ficam como parciais | — |

Este arquivo é o registro oficial das 60 decisões (D1–D30, MG1–MG11, C1–C5, R1–R13 e a PR #309). Para cada uma: decisão final, motivo, evidência, se dá para voltar atrás, o que destrava e, quando existe, o que ainda depende do dono.

Antes de ser registrada, cada decisão passou por um revisor adversarial: **83 objeções**, conferidas no código da `main`: **80 aceitas por inteiro** e **3 aceitas em parte**. Nenhuma foi rejeitada por inteiro. Na 1ª versão deste registro, partes de 7 objeções aceitas por inteiro tinham ficado de fora (D1-1, D3-1, D14-3, D16-2, MG9, MG11 e C5); a revisão da PR #330 apontou e elas foram restauradas nas decisões. O que foi recusado e o motivo estão no fim do arquivo. As decisões abaixo **já incluem** as correções aceitas, os 15 achados da 1ª revisão da PR #330 e os 9 da 2ª (D7-2a, D8, D11, D14, D23/R1/R10, D30, MG5, R2 e PR #309).

**Como ler a evidência.** `arquivo:linha` conferido em `origin/main` `61811dc` (depois da #304) nos pontos que a 1ª revisão da PR #330 apontou (D1, D2, D12, D14, R13) e em `origin/main` `7b724e1` (depois da #313, #312, #317 e #319) nos da 2ª revisão (D7-2a, D8, D11, D14 na origem da API, D23/R1/R10, D30, MG5, R2 e PR #309). As demais citações vêm da análise original (`main` `abc604b`/`4cd36fb`/`5b06e56`) e podem ter andado poucas linhas: confira antes de usar como instrução de troca. "NÃO VERIFICADO" quer dizer que o fato não pôde ser conferido nesta sessão; o motivo vem junto.

**Onde isto se encaixa.** Este registro **não muda** o ledger `docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv`. Pela `docs/GOVERNANCA_FECHAMENTO.md`, cada linha só muda na PR que implementa, com teste e evidência. As regras humanas que alguma decisão manda espelhar em `docs/contexto/regras/manual/` entram na PR de implementação daquela decisão, não aqui.

## Resumo por veredito

| Veredito | Qtde | Itens |
| --- | --- | --- |
| Decidido | 33 | D1, D2, D5, D6, D10, D11, D17, D24, D25, D26, D27, D29, D30, MG1, MG3, MG4, MG6, MG7, MG8, MG9, MG10, R1, R3, R4, R5, R6, R7, R8, R9, R10, R12, R13, PR #309 |
| Parcial (decidido o que dá; o resto depende do dono) | 22 | D3, D4, D7, D8, D9, D12, D13, D14, D16, D18, D19, D20, D22, D23, MG2, MG5, MG11, C1, C2, C3, R2, R11 |
| Bloqueado por dado externo | 3 | D15, D21, C5 |
| Recusado por risco ou custo | 2 | D28, C4 |
| **Total** | **60** | |

## O que depende do dono (lista única)

Nada aqui deve ser colado no chat. Credencial vai direto no painel indicado.

### 1. Credenciais C1–C5

**Onde colar na Vercel:** Vercel → equipe `juca1` → projeto `promo-brindes-v1` → **Settings → Environment Variables** → ambiente **Production**, tipo **Sensitive**. Depois de salvar, é preciso um deploy novo (release pelo `workflow_dispatch` do `release.yml` ou o próximo merge), porque a Vercel só lê o env no deploy.

| Item | Variável (nome exato) | O que é | Obrigatória? |
| --- | --- | --- | --- |
| C2 | `RESEND_API_KEY` | Chave da conta Resend | Sim (destrava C1, C2 e C3) |
| C2 | `SITE_EMAIL_FROM` | Remetente no formato `Promo Brindes <endereco@dominio-verificado>`. O endereço é do dono e não é inventado aqui | Sim |
| C2 | `RESEND_WEBHOOK_SECRET` | `whsec_...`, gerado quando o webhook é criado no painel do Resend apontando para `https://promo-brindes-v1.vercel.app/api/notification-events-resend` | Sim |
| C2 | — | Domínio do remetente verificado no Resend (registros SPF e DKIM no DNS de `promobrindes.com.br`; quem tem acesso ao DNS cria) | Pré-requisito |
| C1 | `COMMERCIAL_TEAM_WEBHOOK_URL`, `COMMERCIAL_TEAM_WEBHOOK_TOKEN` | **Conferir que NÃO existem em Production**, ou apagar. Se existirem (por exemplo, com o valor de exemplo do `.env.example:93`), o alerta comercial vai para um endereço inexistente e o e-mail nunca é usado | Conferência obrigatória |
| C1 | `COMMERCIAL_TEAM_ALERT_EMAIL` | Só se a caixa que recebe os alertas não for `adm01@promobrindes.com.br` | Opcional |
| C3 | `OPERATIONS_ALERT_WEBHOOK_URL` | **Conferir que não existe com o valor de exemplo** (`.env.example:87`). Só preencher se houver Slack ou outro serviço; junto vai `OPERATIONS_ALERT_WEBHOOK_TOKEN` se o destino pedir | Conferência obrigatória |
| C3 | `OPERATIONS_ALERT_EMAIL` | Caixa diferente para alertas técnicos. Sem ela, usa a mesma do alerta comercial | Opcional |
| C2 (WhatsApp) | `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_QUOTE_TEMPLATE`, `WHATSAPP_GRAPH_API_VERSION`, `WHATSAPP_APP_SECRET`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | **Só se o dono aprovar o custo por mensagem da Meta.** O canal só liga com as quatro primeiras juntas (`api/notifications.ts:397-398`). Template aprovado em pt_BR com 3 variáveis (nome, protocolo, empresa). O nome do template e a versão da Graph API vêm do painel da Meta e não são inventados aqui | Opcional, com custo |
| C4 | `SITE_SUPABASE_SERVICE_JWT` | **Nada agora.** Só quando a troca for retomada (ver C4) | Não |
| C5 | — | Vercel → `juca1` → `promo-brindes-v1` → **Settings → Members** (ou Access Groups): dar acesso ao projeto à conta usada pelo conector Vercel do Claude. Começar por Viewer. Se Viewer não listar nomes de env e logs (NÃO VERIFICADO), passar para Developer | Sim |
| C5 | — | claude.ai → **Configurações → Conectores**: adicionar o conector Supabase da organização dona do projeto `xlzmclcjdncjfdrjxclt`, de preferência somente leitura. Pelo plugin só funciona se a rede do ambiente liberar `mcp.supabase.com` (hoje bloqueado); essa liberação é uma mudança de ambiente que o agente propõe e o dono aprova na tela de aprovação | Sim |

### 2. Segredos e settings do GitHub

| Item | O que fazer | Onde |
| --- | --- | --- |
| R2 | Colar de novo `SITE_SUPABASE_DB_URL` e `VERCEL_TOKEN` no Environment `Production` (só o release usa; se o R1 ainda não estiver mergeado, `SUPABASE_ACCESS_TOKEN` também, porque o `verify-db` ainda o lê em `release.yml:110`). Criar um segundo Environment só de automação (nome sugerido `automacao-main`) com `SITE_SUPABASE_DB_URL`, `VERCEL_TOKEN` e `SUPABASE_ACCESS_TOKEN` | GitHub → `adm01-debug/Promo_Brindes_V1` → Settings → Environments → (ambiente) → Environment secrets |
| D23 | Confirmar em uma linha a exclusão dos segredos órfãos `E2E_PADRAO_EMAIL`, `E2E_PADRAO_PASSWORD` e `RESEND_API_KEY` **do GitHub**. Não mexe na Vercel nem revoga a chave no Resend | Resposta ao agente |
| R11 | Dizer se a rotação de segredos do Q4/2026 (issue #80) foi feita, em que data e quais. A #80 só é fechada com essa resposta. Se não foi feita, a rotação é manual nos painéis (Vercel, Supabase, Resend, Meta), seguindo `docs/RUNBOOK_ROTACAO_SEGREDOS.md` | Resposta ao agente |

### 2a. Confirmações de apagamento (uma linha cada)

Cada item apaga dado de produção sem volta. A regra técnica está pronta na decisão, mas a PR só é aberta para merge depois do OK do dono, item por item. Sem o OK, nada é apagado.

| Item | Pergunta ao dono |
| --- | --- |
| D9-1 | "Pedidos e contatos marcados como spam passam a ser apagados 30 dias depois da marcação. `spam` não tem reabertura, então uma marcação errada vira perda definitiva depois de 30 dias. Isso apaga esses pedidos, sem volta. Confirma?" |
| D9-2 | "Contas sem atividade há 24 meses e sem pedido em retenção passam a ser excluídas, com seleções e datas salvas. Isso apaga essas contas, sem volta. Confirma?" |
| D9-4 | "A trilha de direitos do titular passa a ser apagada aos 24 meses. Isso apaga esse histórico, sem volta. Confirma?" |
| MG2 | "A trilha de leituras de dado pessoal passa a ser apagada depois de 400 dias, pelo cron diário. Isso apaga esse histórico, sem volta. Confirma?" |
| MG5 | "No apagamento a pedido do titular, a cópia da resposta do operador guardada no log comercial passa a ser trocada por '[apagado a pedido do titular]'. Isso apaga esse texto, sem volta. Confirma?" |
| MG11 | "Os contadores de envio por e-mail (HMAC do e-mail) passam a ser apagados 2 horas depois do último uso, e não 30 dias. Confirma?" Sem o OK, eles seguem a purga de 30 dias que já existe |
| D23 e R2 | Já listados na seção 2 (segredos do GitHub) |

### 3. Dados da empresa e jurídicos

| Item | Pergunta | Onde responder |
| --- | --- | --- |
| D8-1 | Razão social e CNPJ do controlador (e endereço, se quiser publicar) | Resposta ao agente |
| D8-2 | Nome e e-mail do encarregado (art. 41). Serve também para o canal de privacidade do MG7 | Resposta ao agente |
| D8-3 | Validar a base legal por finalidade. Proposta técnica a confirmar com o jurídico: orçamento e contato = procedimento preliminar a contrato (art. 7º V); cópia pelo WhatsApp = consentimento (art. 7º I); métricas e trilhas = legítimo interesse (art. 7º IX) | Jurídico do dono |
| D8-4 | Região do projeto Supabase isolado e das funções Vercel, e qual mecanismo do art. 33 cobre a transferência internacional | Jurídico do dono |
| D8-5 | Quem assina o aceite jurídico do texto final do aviso | Resposta ao agente |
| D8-6 | Qual serviço recebe o webhook comercial (`COMMERCIAL_TEAM_WEBHOOK_URL`), se houver, para ser nomeado no aviso | Resposta ao agente |
| D12 | (a) Horário oficial de atendimento; (b) e-mail dedicado que substitui `adm01@promobrindes.com.br` no site e nos alertas, e se a caixa já existe; (c) se o (11) 4637-5517 está ativo no WhatsApp Business e quem responde | Resposta ao agente; depois o e-mail vira `VITE_CONTACT_EMAIL` e `COMMERCIAL_TEAM_ALERT_EMAIL` na Vercel |
| D4 | Prazo máximo, em horas, para a primeira resposta a um pedido; e se esse prazo pode aparecer para o cliente | Resposta ao agente |
| D13 | Com quantos dias úteis entre o **pedido** e o **recebimento** vocês produzem e entregam um brinde personalizado típico? Muda por produto ou personalização? Se muda, quais as faixas? | Resposta ao agente |
| D14 | Qual domínio será o oficial (ex.: `www.promobrindes.com.br`)? O que está no ar hoje nesse domínio pode ser substituído, e quando? Quem tem acesso ao DNS/registrador? | Resposta ao agente |
| D15 | (a) Catálogos em PDF ou revistas publicáveis, com direito de uso; (b) cases e clientes com autorização por escrito para nome, logo e fotos; (c) fotos próprias para o hero e a página Sobre; (d) responsável editorial de cada uma das 10 coleções e a frequência de revisão | Envio do material ao agente |
| D16 | Para o dono do Promo Gifts: (1) publicar `updated_at` e `personalization_techniques` em `v_site_products_public`; (2) se o múltiplo de compra existe em algum sistema; (3) antes de revogar o SELECT de `anon` em `v_products_public`, redefinir `v_site_products_public` para não ler a legada | Projeto Promo Gifts (fora deste repo) |
| D19 | (1) Plano do Supabase isolado `xlzmclcjdncjfdrjxclt` (Free ou Pro); (2) autoriza um ensaio de restauração em projeto novo, com custo de algumas horas e apagado no mesmo dia, incluindo cópia separada do Storage?; (3) quem administra a conta Cloudflare Images (`imagedelivery.net`) e se ela tem "flexible variants" | Resposta ao agente |
| D27 | Rotacionar (ou confirmar que não são sensíveis) os valores em `public.mcp_kv` | Projeto Promo Gifts (fora deste repo) |
| D11 | Opcional: só se quiser PDF de volta nos anexos, aprovar o custo mensal de um serviço de antimalware/CDR | Resposta ao agente |

### 4. Pessoas

| Item | Pergunta |
| --- | --- |
| D3 | Quais e-mails (e nome de exibição) entram como operadores do back-office? Cada pessoa precisa entrar uma vez em https://promo-brindes-v1.vercel.app/entrar com esse e-mail antes do cadastro. O e-mail é passado ao agente, não vai para o repositório |
| D18 | Quem do comercial julga, para as 34 buscas do corpus, quais produtos deveriam aparecer entre os 5 primeiros (o agente entrega a planilha de candidatos)? |
| D20 | Quem faz o teste de login com um e-mail real, e em que data? A janela do ensaio de rollback (domingo, 04:00–05:00 de Brasília) é hipótese; o agente confirma com dado de tráfego antes do ensaio (ver D20) |
| D21 | Existe uma segunda pessoa com conta no GitHub para revisar PRs (login)? Quem faz a sessão com leitor de tela e celulares físicos? Quais 3 a 5 compradores B2B podem ser entrevistados, e quem conduz? Quem revisa os runbooks? |
| D22 | Quem faz o aceite editorial dos textos de campanha (`src/lib/campaignPresets.ts:25-52`, perfis e as 4 perguntas) e assina a prontidão, e quando? |

### 5. Aprovações visuais (mockup desktop e celular antes do código)

D4 (idade do pedido no back-office), D7 (os três blocos que aparecem com as flags ligadas), D13 (aviso de prazo curto, depois do número), MG6 e MG7 (retirar consentimento e corrigir telefone), MG8 ("Arquivos enviados"), MG9 (aba "Contatos"), D15 (cases e hero, quando houver material). D30 dispensa mockup, mesmo mudando altura e espaçamento dos botões (critério na tabela "Exceções"): as capturas antes e depois vão no corpo da PR para revisão posterior; se em 390 px surgir rolagem horizontal ou botão cortado, o D30 volta para este lote.

### 6. Merges que ficam com o dono (regra 8 do `AGENTS.md`)

- **Banco (DDL em produção):** D9 + MG1 + MG2 (uma PR; só depois do OK da seção 2a); D10 + MG5 (+ MG3); MG4; MG6 + MG7; MG8; MG9; MG10; MG11; D11 (agora com migration, ver D11); **D8 e cada mudança de texto do aviso (migration das versões aceitas do aviso, ver D8)**; a coluna de responsável e a ordenação por idade do D4, quando vierem.
- **Workflows, segredos e settings:** R1, R2, R3, R4, R5, R6 (+ R10), R7, R8 (duas PRs), R9, R11, R13; o passo de flags desligadas do D23; o input de ensaio do D20; a janela de observação do D22.
- **Exceção decidida:** só a PR #309 é mergeada pelo agente, com base na mensagem do dono citada no topo e pelo critério da tabela "Exceções". O corpo da PR repete a citação literal, a data e o link da sessão.

---

## Bloco 1 — Texto e marca

### D1 — Glossário único de navegação e rótulos

- **Veredito:** decidido.
- **Decisão final:** `docs/GUIA_DE_VOZ.md` passa a ser o glossário oficial. A tabela "Nomes por tarefa" é **adotada por delegação em 01/12/2026**: a aprovação original de 22/09/2026 cobre só as quatro frases e "nosso time de especialistas". A PR de implementação anota isso no próprio `docs/GUIA_DE_VOZ.md`: "tabela adotada por delegação em 01/12/2026; aprovação original cobre só as frases e 'nosso time de especialistas'". Um ajuste no guia: "Produtos" no lugar de "Catálogo", para não ficar ao lado de "Catálogos" no mesmo menu. O código lê menus e rótulos de um arquivo único, `src/lib/navigation.ts`: `PRIMARY_NAV` (mantém o campo `catalogQuery` da lógica de item ativo), `FOOTER_NAV` (o rodapé inteiro: Explore, Ideias, Promo Brindes), `UTILITY_NAV` e `LABELS`.
  - **Termos:** "Minha seleção" (lista no navegador); "Seleção salva" (na conta); "briefing" (o texto do formulário); botão final "Solicitar orçamento"; botões que só levam ao formulário: "Ir para o orçamento"; o que foi enviado: "solicitação de orçamento"; a lista: "Meus orçamentos"; o documento do time: "proposta"; etapas: "Seleção · Briefing · Proposta". Confirmação: "Solicitação registrada. Acompanhe em Meus orçamentos." A segunda frase só aparece com a área do cliente ativa.
  - **Menu:** Produtos, Catálogos, Datas comemorativas, Montar kit, Novidades, Como funciona, Contato. Barra utilitária: "Meus orçamentos".
  - **Rodapé:** "Todos os produtos" (troca "Radar completo"), "Catálogos", "Montar kit" (troca "Monte seu kit"), "Novidades" (troca "Tendências"), "Contato".
  - **Título dos resultados sem filtro:** "Todos os produtos" (troca "Radar completo").
  - **Títulos de página:** o `<title>` e o kicker acima do h1 começam pelo nome do menu; o h1 editorial fica.
  - **"Radar", "Tendências", "Moodboard":** só em título editorial. "Afine o radar" vira "Filtros"; "Afinar o radar" vira "Filtrar".
  - **Coleção `novas-tendencias` de /catalogos:** passa a se chamar "Novidades". O título está em `shared/catalogEditorial.ts:27` (e não em `catalogLibrary.ts`); esse arquivo também é lido no servidor por `api/site-page.ts` e `api/_lib/curatedPagePreviews.ts`, então a página servida e a prévia mudam junto. O slug e o link ficam, e "tendências" entra em `searchAliases` (`src/lib/catalogLibrary.ts:93`) para a busca antiga continuar funcionando.
  - **Imagem social da coleção:** continua "Tendências" nesta etapa e vai declarada como pendência na PR. Regerar é asset binário, então a PR deixa de ser só texto se ela entrar.
  - **"Gift Lovers by Promo":** assinatura de marca, nunca botão nem menu.
- **Por quê:** o mesmo destino tem nomes diferentes em cada lugar (menu "Radar de produtos" × rodapé "Radar completo"; "Fale com a gente" × "Contato"; botão "Enviar briefing" × título "Solicitar orçamento"). "Novidades" descreve o que o filtro faz (produto novo ou incluído nos últimos 30 dias); "Tendências" sugere um dado de mercado que o sistema não mede. É troca de texto, sem mudança de layout, então dispensa mockup.
- **Evidência (em `61811dc`):** `src/components/Layout.tsx:18-19`, `:54`, `:178`, `:216`, `:218`, `:236`, `:239-240`; `src/pages/CatalogPage.tsx:38`, `:70`; `src/pages/QuotePage.tsx:605`, `:626`; `src/pages/AboutPage.tsx:9`; `src/components/QuoteDrawer.tsx:296`; `src/lib/catalog.ts:159-164`; `shared/catalogEditorial.ts:27`; `src/lib/catalogLibrary.ts:85-93`; `api/site-page.ts` e `api/_lib/curatedPagePreviews.ts` (importam `catalogEditorial`); `scripts/generate-social-cards.mjs:22`; `docs/GUIA_DE_VOZ.md:3`. **Testes que mudam junto:** `src/lib/catalogLibrary.test.ts:20` (título da coleção) e `src/lib/catalogFilters.test.ts:17-18` (rótulo do perfil), que hoje exigem "Tendências"; `e2e/smoke.spec.ts:144` ("Tendências da vez.", que muda pelo item 6 do D2); `:299-303` (card e botão "Compartilhar Tendências"); `:308` e `:312` (título "Tendências" em `.catalog-featured`); `:1745-1783` ("perfil de novidades apresenta Tendências em toda a interface" vira "apresenta Novidades…"); `:1691`; `e2e/journey.spec.ts:93`.
- **Reversível?** Sim, é só texto.
- **O que destrava:** N-058, N-105, N-062, E-151, PF-62, FE058/CA011/CA012; o texto do N-140; os rótulos do M7 e o vocabulário do M13 (o layout do M13 continua dependendo de mockup); N-118 depois do M6.

### D2 — "Curadoria" só para trabalho humano

- **Veredito:** decidido.
- **Decisão final:** "Curadoria" e "nosso time de especialistas" só descrevem o trabalho humano depois do envio, que corresponde ao estado "Em curadoria" do back-office. Ordenação e filtro automáticos deixam de se chamar curadoria. Nenhum texto promete prazo de retorno. Trocas (linhas conferidas em `61811dc`, depois da #304):
  1. `CatalogPage.tsx:38`: "Busca visual · curadoria humana" → "Produtos".
  2. `CatalogPage.tsx:52` → "Filtros sugeridos pelas suas respostas. Aplicamos só os sinais que o catálogo informa. Você pode remover ou combinar qualquer filtro abaixo."
  3. `CatalogPage.tsx:70`: "Curadoria para o seu briefing" → "Sugestões para a sua campanha"; perfil novos → "Novidades"; perfil destaques → "Destaques".
  4. `CatalogPage.tsx:72`: a opção "Curadoria Promo" vira "Relevância" (o valor de URL `curadoria` fica). Dica: **"Relevância considera sua busca, as respostas da campanha, as marcações do catálogo (destaque, mais vendido, novidade, kit) e a variedade dentro da página carregada, sem usar preço ou estoque."**
  5. `catalogFilters.ts:10-11`: "Em alta" → "Destaques"; "Tendências" → "Novidades".
  6. `HomePage.tsx:220-231`: "Destaques do catálogo", "Destaques da vez.", "Os destaques estão sendo atualizados.", "Enquanto isso, todos os produtos continuam disponíveis para filtrar por momento, público e contexto." e o botão "Ver todos os produtos". O e2e `e2e/smoke.spec.ts:144` ("Tendências da vez.") muda junto.
  7. `ProductPage.tsx:200`: "Curadoria humana" → "Atendimento com especialistas".
  8. `CampaignFinder.tsx:220` e `:269`: "Ver minha curadoria" → "Ver sugestões".
  9. `ProductApplications.tsx:38` → "Sugestões editoriais."
  10. `productApplications.ts`: o motivo do destaque vira "Destaque do catálogo" / "Está marcado como destaque no catálogo."; **o motivo do mais vendido vira "Mais vendido no catálogo" / "O catálogo marca este produto como um dos mais vendidos."**
  11. `ContextualFaq.tsx:28` → "Detalhes que o nosso time de especialistas confirma com você."
  12. `QuoteDrawer.tsx:293` → "Nosso time de especialistas analisa sua seleção e prepara uma proposta."
  13. `QuotePage.tsx:632`: "Curadoria personalizada" → "Minha seleção".

  Ficam como estão: os textos que descrevem o passo humano depois do envio (HomePage:174 e :210, QuotePage:748), os status "Curadoria em andamento"/"Em curadoria", "nosso time de especialistas" no atendimento e os textos editoriais de datas, ideias e coleções. Em `docs/inventario-afirmacoes/afirmacoes.json` fica registrado que "destaque" e "mais vendido" refletem marcações do catálogo canônico, e não medição do site.
- **Por quê:** os textos 1 a 10 dizem que há curadoria humana onde o código só ordena e filtra. A ordem "Relevância" soma pontos da busca, das respostas da campanha e das marcações do catálogo. "Em alta" e "mais pedidos" sugerem medidas de popularidade que o site não tem: as marcações vêm do catálogo canônico, e não dá para verificar quem as define.
- **Evidência:** `src/lib/catalogRanking.ts:18`, `:37-60` (`campaignScore` e `scoreProduct`); `src/lib/productApplications.ts:123-133`; `src/lib/useCatalogPageState.ts:138-146`; `src/lib/catalog.ts:432`, `:443`; `src/lib/catalogFilters.ts:8-13`; `src/lib/commercialBackofficeContract.ts:22`; `docs/GUIA_DE_VOZ.md:15`. Promessa de prazo: `git grep 'em até|24 ?h|retorno em' src/` só acha a retenção de rascunho.
- **Reversível?** Sim, é só texto.
- **O que destrava:** PF-18/PF-40, PF-18/PF-115, PF-115, CRIT-1-1/CRIT-1-2/AC-05; PC-07 (a regra de ranking escrita é a dica do item 4); a parte "fim do falso 'Curadoria iniciada pelo seu briefing'" do N-056.
- **Observação:** `ProductPage.tsx:196` tem um `console.log('DBCLICK', …)` esquecido. Sai em outro fix, em outra branch.

### D29 — O visitante nunca vê mensagem técnica

- **Veredito:** decidido.
- **Decisão final:** o servidor não muda (o contrato v1 está congelado em `tests/fixtures/api/v1/lead-errors.json`). O front traduz por status e código de erro, com uma tabela única em `src/lib/visitorErrors.ts`. Código desconhecido cai no texto genérico do fluxo. Textos principais:
  - **Incerteza** (timeout do navegador, `database_unavailable` vindo do envio do lead, 502, 503 de prazo, resposta inválida, 500 e qualquer 5xx desconhecido). Orçamento com área do cliente: "O envio demorou mais que o esperado e não sabemos se chegou. Confira em Meus orçamentos. Se não aparecer, envie de novo nesta mesma aba, sem mudar os dados: não vamos duplicar o pedido." Orçamento sem área do cliente: "…Envie de novo nesta mesma aba, sem mudar os dados: se o primeiro envio chegou, não vamos duplicar o pedido." **Contato, sempre:** "O envio demorou mais que o esperado e não sabemos se chegou. Envie de novo nesta mesma aba, sem mudar os dados: se a primeira mensagem chegou, não vamos duplicá-la." (mensagem de contato não aparece na conta).
  - Rede: "Não conseguimos conectar. Verifique sua internet e tente de novo; {salvo}."
  - 429: "Muitas tentativas seguidas. Aguarde **até** 15 minutos e tente de novo."
  - `idempotency_conflict` (409): o cliente apaga a tentativa guardada (`clearSubmissionAttempt` e zera `requestAttemptRef`) e mostra: "Já existe um envio anterior desta seleção com dados diferentes. Confira se ele chegou em Meus orçamentos; para mandar esta versão também, clique em Solicitar orçamento de novo." Sem área do cliente: "Para mandar esta versão, clique em Solicitar orçamento de novo."
  - `idempotency_key_mismatch`, 405, 415, `unsupported_contract_version` e `invalid_request` sem campos: "Não conseguimos enviar por uma falha nossa. Tente de novo em alguns minutos; {salvo}."
  - Envio desligado (`backend_not_configured` e afins): "O envio pelo site está indisponível no momento. Fale com a gente pelo WhatsApp ou telefone; {salvo}." O link de WhatsApp vai **dentro do bloco de erro** (no celular a barra do topo fica escondida).
  - 403 de origem, 413, consentimento, item duplicado e os textos por campo seguem a tabela original (nome, empresa, e-mail, telefone, cidade, 800 caracteres, canal de retorno, 1 a 50 produtos, quantidade mínima, kits). Campo técnico: "Não conseguimos validar os dados desta página. Recarregue e envie de novo; {salvo}." O nome do campo nunca aparece. Ficam os 4 textos do servidor que já são humanos.
  - Área do cliente, link compartilhado e catálogo: textos da tabela original.
  - **Anexos e proposta:** traduzidos **no cliente**, sem mexer no servidor. `invalid_briefing_asset` → "Não conseguimos identificar este arquivo. Recarregue a página e tente de novo." `briefing_asset_not_found` → "Este arquivo não está mais disponível. Envie de novo." `invalid_proposal` → "Não conseguimos abrir esta proposta. Recarregue a página e tente de novo." `proposal_not_found` → "Esta proposta não está mais disponível. Fale com a gente para receber a versão atual."
  - **Parágrafo de recuperação (`QuotePage.tsx:747`):** sai o parágrafo de incerteza (ele diz "Já enviamos um protocolo", o que é falso quando não sabemos, e aponta para "Minha conta" mesmo com a área desligada). O parágrafo normal vira só o link de WhatsApp, sem repetir "sua seleção continua salva". O estado de incerteza passa a vir de `isUncertain(code, status)` em `visitorErrors.ts`, e não do texto do erro. No contato (`ConversationForm.tsx:186`), a frase extra de WhatsApp só aparece quando o texto principal não cita canal.
  - **Erros com código:** `class SiteRpcError extends Error { code }`. Quem hoje compara a mensagem crua passa a comparar `.code`, na mesma PR: `CustomerAccountPage.tsx:144-145` e `:166`, `SavedSelections.tsx:14-16` e `:109`, `useOccasionFavorites.ts:399` e `sharedSelection.ts:265` (`code === 'shared_selection_not_found'`).
- **Por quê:** hoje o visitante vê caminho de campo ("O campo items[0].quantity é inválido."), mensagem crua do banco ("quote_not_found") e mensagem crua do servidor. Os casos 5xx e timeout podem acontecer depois de a gravação ter dado certo, e `database_unavailable` também (o catch converte qualquer falha depois da chamada, inclusive com commit feito). Por isso usam o texto de incerteza. O reenvio é seguro porque a mesma tentativa reaproveita o identificador guardado e o servidor responde "duplicate". Já o 409 de conflito voltaria sempre, porque a chave sobrevive ao recarregar a página; daí o cliente apagá-la.
- **Evidência:** `src/lib/http.ts:7`, `:41-60`, `:107-130`; `src/pages/QuotePage.tsx:350-356`, `:478-482`, `:747`; `src/components/ConversationForm.tsx:186`; `api/_lib/siteDatabase.ts:250-262`; `api/_lib/leadHandler.ts:122`, `:160`; `api/briefing-assets.ts:36-47` (o 422 sai quando falta um `assetId` válido, não por formato de arquivo); `src/lib/customerAccount.ts:102`, `:125`, `:141`; `src/styles.css:1927` (barra do topo escondida no celular); limites 8 e 12 no preflight (`20261001130320_preflight_lead_rate_limit.sql:68-73`) e 5 e 8 nas RPCs (`20260922160000…sql:59`, `20260910120000…sql:110`); `docs/CONTRATOS_API.md:18`.
- **Reversível?** Sim.
- **O que destrava:** E-184, E-067 (= D13-contratos-ajuste-erro-cru), NOVO-CA-38, o lote L04 inteiro e a parte "Tratamento no TypeScript" de D13-contratos-catalogo-erros (L25).
- **Implementação:** depois do merge da #312. Testes: todo código da tabela tem texto; nenhum texto casa com padrão técnico; timeout, rede, 429, 409 e 5xx; um caso para cada comparação migrada para `.code`; confirmar que a repetição com a mesma chave devolve 200 duplicate.

### D30 — Botões do back-office sem estilo

- **Veredito:** decidido.
- **Decisão final:** mudança visual autorizada por delegação, sem mockup prévio, porque só aplica o design que já existe numa tela interna quebrada. Travas: trocar só o nome das classes, zero CSS novo, nenhuma mudança de ordem, texto ou comportamento. **A aparência dos botões muda, e isso é o objetivo:** hoje eles usam o padrão do navegador (cerca de 20 px de altura, cantos retos); com as classes de destino passam a ter `min-height: 40px` e `padding-inline: 14px` (`src/styles.css:334`), cantos arredondados e sombra (`:322`, `:2124`, `:2136`). Na barra de filtros por estágio (`BackofficePage.tsx:162`, `:172`) e nas linhas com 2 ou 3 botões (`:424-434`), isso pode quebrar linha em 390 px. Capturas reais antes e depois (desktop 1280 e celular 390) no corpo da PR, sem commitar PNG; se a captura de 390 px mostrar rolagem horizontal ou botão cortado, a PR para e o D30 vai para o lote de mockups (seção 5). Mapeamento em `src/pages/BackofficePage.tsx`, **16 linhas**:
  - 12 × `btn btn-outline` → `button button--outline button--compact`;
  - 2 × `btn btn-primary` → `button button--dark button--compact` ("Reprocessar" e "Publicar proposta");
  - **2 dinâmicas, no filtro por estágio (`:162` e `:172`):** ativo (`aria-pressed=true`) → `button button--dark button--compact`; inativo → `button button--outline button--compact`.
- **Por quê:** nenhum arquivo CSS define `.btn`, `.btn-outline` ou `.btn-primary`. Os botões aparecem com o estilo padrão do navegador, e não foi escolha de design. A tela só é vista por operadores.
- **Evidência:** `git grep -E '\.btn\b|\.btn-'` em `*.css` = 0; `src/pages/BackofficePage.tsx` com 16 linhas usando `btn` (`:162` e `:172` com template); `src/styles.css:322`, `:334`, `:343`, `:349`; `src/App.tsx:129`.
- **Reversível?** Sim: um revert por linha.
- **O que destrava:** N-101 e a parte de classes do L18. O uso real depende do D3.
- **Implementação:** a checagem "nenhuma classe `btn`" fica no teste unitário que já existe (`src/pages/BackofficePage.test.tsx`), com o seletor `[class~="btn"], [class*="btn-"]`. Um e2e novo confere só a altura computada ≥ 40 px.

---

## Bloco 2 — Operação e negócio

### D3 — Cadastro de operadores do back-office

- **Veredito:** parcial (mecanismo decidido; falta quem).
- **Decisão final:**
  1. Cadastro por script versionado, sem e-mail no repositório: `npm run db:site:operator -- add <email> "<Nome>"` e `… deactivate <email>`. O script roda o guarda do ref canônico e grava em `site_private.commercial_operators`. Na mesma PR, o helper `scripts/_lib/supabaseDbQuery.mjs` ganha a opção `target: 'local' | 'linked'` (padrão `local`, para não mudar o inventário). E-mail validado por regex estrita, nome de 2 a 120 caracteres sem caracteres de controle, literais montados com dollar-quoting de tag aleatória, `on conflict … returning user_id`. Se nenhuma linha voltar, o script falha com "usuário ainda não existe: peça que entre uma vez em /entrar". Teste novo `tests/site-operator.node.mjs`, com o `exec` injetado: nome com aspas, e-mail inválido e ref canônico recusado.
  2. Para tirar alguém: `is_active = false`, nunca DELETE, para a trilha de auditoria continuar apontando para a pessoa.
  3. Começa com 1 operador, sem atribuição por pedido até haver 2 ou mais (ver D4).
  4. **Sem plano B pela CI:** se esta sessão não tiver o login do Supabase CLI no projeto isolado, o item fica bloqueado por credencial e o dono é avisado. Mexer em workflow para isso seria regra 8 e poria o e-mail nos logs do Actions, num repositório público.
  5. **Verificação em produção só passiva:** o operador abre `/admin/orcamentos` e a lista carrega, em vez da tela "não está na lista de operadores". O ciclo de status já é exercitado no pgTAP local (`commercial_backoffice_flow.test.sql`). Ensaio com pedido real em produção só se o dono pedir: aí com o e-mail do próprio operador como cliente, o pedido marcado como `spam` e aviso antes.
- **Por quê:** a lista de operadores existe, mas está vazia, e toda função comercial recusa quem não está nela. Não existe script nem função de cadastro. E-mail por argumento evita gravar dado pessoal no git; desativar em vez de apagar mantém o caminho reversível.
- **Evidência:** `20261122030000_add_commercial_backoffice_rpcs.sql:35-58`, `:89-112`; `origin/contexto:docs/contexto/supabase/stats.md:41` (0 linhas); `src/pages/BackofficePage.tsx:843-847`; `scripts/_lib/supabaseDbQuery.mjs:124` (fixa `--local`); `vercel.json:9` (alerta comercial a cada 5 min, motivo para não criar pedido de ensaio em produção).
- **Reversível?** Sim (desativação).
- **O que destrava:** PF-03/PF-04/PF-05/PF-12 (= PF-3/4/5/D13-operador, DV-100, AC20, UX70): back-office, triagem de ajuste, mensagem, proposta, reprocessamento e corte manual da fila. Pré-requisito de D7 (flag de ajustes) e D4. Também o ensaio do PF-23.
- **O que falta do dono:** os e-mails e nomes de exibição dos operadores, passados ao agente, com cada pessoa tendo entrado uma vez em `/entrar`.

### D4 — Estados do pedido, responsável e prazo

- **Veredito:** parcial.
- **Decisão final:** (1) Os estados ficam os que já existem: new → triaged → in_progress → quoted → closed, mais spam. (2) Nenhuma coluna de responsável agora; ela entra (migration aditiva) quando houver 2 ou mais operadores ativos. (3) Nenhuma promessa de prazo ao cliente enquanto não houver número aprovado. (4) No back-office, sem DDL: mostrar só a **idade** de cada pedido em new e triaged ("aguardando há 26 h", em horas corridas). **A lista não é reordenada no navegador:** a função entrega páginas do mais novo para o mais antigo, e inverter a primeira página esconderia os pedidos mais atrasados. A ordem do mais antigo para o mais novo exige um parâmetro novo na função do banco (DDL, regra 8), que fica pendente junto com a coluna de responsável. O destaque de "atrasado" só liga com a meta do dono.
- **Por quê:** a máquina de estados já é a fonte única, e estado novo quebraria o portal. Prazo de resposta é compromisso comercial; inventar o número viola a trava. A idade usa só a data de criação, que é dado real.
- **Evidência:** `20260916100000_add_quote_event_sequence_and_status_state_machine.sql:104-125`; `20261122030000_add_commercial_backoffice_rpcs.sql:223-224` (`order by request.created_at desc limit … offset …`); `src/lib/customerAccount.ts:78-84`; `src/pages/BackofficePage.tsx:213`; `src/lib/quoteConfirmation.ts:19-27`.
- **Reversível?** Sim.
- **O que destrava:** parte de PF-02, PC-28, FE035, FE040 e da Etapa 19 / Ordem 5. Depende do D3 para ter efeito.
- **O que falta do dono:** o prazo máximo, em horas, da primeira resposta, e se ele pode aparecer ao cliente; e aprovar o mockup da idade no back-office.

### D5 — Conteúdo da confirmação ao cliente

- **Veredito:** decidido (registra o que o código já faz).
- **Decisão final:** a confirmação é um resumo com protocolo, não a cópia integral. **Corpo do e-mail, completo como o código monta hoje:** saudação com o nome do contato ("Olá, {nome}."); protocolo e empresa; cada item com quantidade, nome, código (SKU), cor, se é alternativa e, quando faz parte de kit, a composição ("kit {nome}: N kits × M un."); e o contexto estruturado: "Recebimento desejado" (`desiredDeadline`), "Data especial" (nome e data da ocasião), as respostas da campanha (momento, público, escala e estilo), **o nome da ação (texto curto, de até 100 caracteres, digitado pelo cliente)**, faixa e escopo de verba, data do evento, flexibilidade, canal de retorno, status da marca e o link "Acompanhar meus orçamentos". **Nunca no corpo:** observações (`contact.notes`), telefone, e-mail de contato e anexos. WhatsApp: template só com nome, protocolo e empresa, e só com a autorização específica marcada.
- **Por quê:** minimização de dados. E-mail e WhatsApp saem do controle do site e podem ser encaminhados, e texto livre pode ter dado de terceiros.
- **Evidência:** `api/notifications.ts:59`, `:78` (o telefone se chama `recipientPhone`), `:142`, `:263-281` (`confirmationContext`: recebimento desejado, data especial, campanha, ação, verba, evento, flexibilidade, canal, marca), `:273` (`Ação: ${briefing.actionName}`), `:282-293` (`itemDescription`: quantidade, nome, `cód.`, cor, alternativa, kit), `:302` e `:311` (saudação com `contactName`), `:355-359`; `src/pages/QuotePage.tsx:558-566`, `:746`; `src/pages/PrivacyPage.tsx:22`.
- **Reversível?** Sim.
- **O que destrava:** fecha PF-13, PC-29 e FE036 (parte D6 do bloco PF-13/33/42/52/63/64/84). Não há código de produto a mudar.
- **Implementação:** regra humana em `docs/contexto/regras/manual/`, com a lista completa acima, e teste em `tests/api/notifications.test.ts`: job com `recipientPhone` `(11) 98888-7777` e conferência de que nem o número nem os dígitos aparecem no `text` nem no `html` enviados ao Resend, mais um caso garantindo que o nome da ação passa pelo escape de HTML.

### D6 — Telefone obrigatório conforme o canal

- **Veredito:** decidido.
- **Decisão final:** no orçamento, telefone sempre obrigatório (já é assim). No contato, obrigatório só quando o canal escolhido for WhatsApp ou telefone, e o servidor passa a exigir o mesmo que a tela. Erro: campo `telefone`, código `required`, mensagem "Informe um telefone com DDD para o canal escolhido, ou escolha outro canal." A checagem roda **dentro** do agregador de erros (`issues.run`), para a pessoa receber todos os erros do envio de uma vez, e não só o do telefone.
- **Por quê:** hoje a tela exige, mas o servidor aceita vazio. Um front desatualizado consegue registrar "responda por WhatsApp" sem número, e esse lead o time não consegue atender. Exigir telefone em todo contato coletaria dado sem necessidade.
- **Evidência:** `src/components/ConversationForm.tsx:33-35`; `api/_lib/contracts.ts:80-86` (`telefone` → `contact.phone`), `:144-147`, `:420-430`.
- **Reversível?** Sim.
- **O que destrava:** PF-42 e CA073.
- **Implementação:** testes em `tests/api/lead-requests.test.ts`: WhatsApp sem telefone = 400; e-mail sem telefone = 201; WhatsApp com telefone = 201; nome inválido + WhatsApp sem telefone = os dois campos em `fields[]`. Esperar o merge da #313 se ela ainda mexer em `contracts.ts`.

### D7 — Ligar as três funções que estão escondidas

- **Veredito:** parcial.
- **Decisão final:** ligar em produção, nesta ordem e com estes portões:
  1. `VITE_QUOTE_DECISION_GROUPS_ENABLED=true` e
  2. `VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED=true`, depois que o dono aprovar as capturas desktop e celular do que aparece com elas ligadas.
  - **2a. Antes da flag 2:** uma frase factual em `src/pages/PrivacyPage.tsx`: "Ao gerar um link de seleção compartilhada, guardamos os produtos escolhidos por cerca de 30 dias. Se você revogar o link, ele deixa de funcionar na hora e é apagado cerca de 30 dias depois da revogação. Para limitar abuso, registramos um código irreversível derivado da conexão, apagado cerca de 30 dias depois do último uso." ("Cerca de" nas três frases porque o apagamento só roda no cron diário às 03:00 UTC e pega o que já venceu: a seleção expirada sai na execução seguinte à expiração, até cerca de 1 dia depois; a revogada e o código da conexão, 30 dias ou mais depois, nunca antes. Se o cron falhar, o dado fica até a próxima execução bem-sucedida. O DELETE de `shared_selections` em `finalize_expired_site_data` não tem limite de lote.) A frase muda o texto do aviso, então segue a regra única do D8: sobe a versão do aviso, com a migration das versões aceitas (regra 8). A revisão jurídica final continua no D8.
  3. `VITE_CUSTOMER_ADJUSTMENTS_ENABLED=true` só depois de: operador ativo (D3), e2e do pedido de ajuste (PF-25a) verde e captura do bloco "Precisa ajustar algo?" aprovada.
- **Por quê:** as migrations de base já estão em produção e têm teste. O link persistente é melhor para a privacidade que o link legado (expira, é revogável e é apagado), mas grava dado no servidor, e a política hoje não fala disso. Ligar ajustes sem operador deixaria o cliente pedir algo que ninguém responde. As flags são embutidas no build, então ligar exige release.
- **Evidência:** `src/lib/siteFeatureFlags.ts:5-7`; `.env.example:32-38`; `src/components/QuoteDrawer.tsx:123-129`; `src/pages/PrivacyPage.tsx` (`grep -c compartilh` = 0); `20260911180000…sql:130-134` (prazos de apagamento); `20260911190000_harden_retention_metadata.sql:66` (`expires_at <= now()` ou `revoked_at <= now() - interval '30 days'`, sem `limit`), `:68` (código da conexão, `updated_at <= now() - interval '30 days'`); `vercel.json:7` (retenção diária às 03:00 UTC); `origin/contexto:docs/contexto/supabase/migrations.md:14`, `:15`, `:18`. O valor atual na Vercel está NÃO VERIFICADO (C5).
- **Reversível?** Sim (desligar a flag e novo release).
- **O que destrava:** PF-25b/PF-51, CA064/CA086, PF-25/PF-51/CRIT-3-4.
- **O que falta do dono:** aprovar as capturas dos três blocos (no lote de mockups), liberar o acesso da Vercel (C5) e cadastrar o operador (D3) para a flag de ajustes.

### D12 — Barra do topo, e-mail e WhatsApp

- **Veredito:** parcial.
- **Decisão final:** (1) "Briefing urgente? (11) 4637-5517" vira "Fale conosco: (11) 4637-5517". (2) O e-mail exibido no rodapé (`Layout.tsx:260`) e na página de contato (`ContactPage.tsx:25`) passa a ler `VITE_CONTACT_EMAIL` por um helper único (`src/lib/contactEmail.ts`), o mesmo usado nos envios. Padrão: `adm01@promobrindes.com.br` até o dono informar outro. **A página de privacidade (`PrivacyPage.tsx:25`) fica com o endereço atual escrito** até o D8 definir o e-mail do encarregado; aí usa uma variável própria (ex.: `VITE_PRIVACY_CONTACT_EMAIL`), nunca a comercial. (3) Telefone e WhatsApp continuam os atuais, sem horário publicado e sem `openingHours` no dado estruturado. (4) `COMMERCIAL_TEAM_ALERT_EMAIL` segue no padrão até o novo e-mail.
- **Por quê:** "Briefing urgente?" promete prioridade que nenhum processo cumpre. Centralizar o e-mail evita esquecer um ponto na troca. O canal do titular não pode mudar junto com o comercial sem ninguém decidir. Horário, e-mail dedicado e WhatsApp Business são dados da empresa.
- **Evidência (em `61811dc`):** `src/components/Layout.tsx:167`, `:260`; `src/pages/ContactPage.tsx:25`; `src/pages/PrivacyPage.tsx:25`; `src/lib/whatsappContact.ts:8`, `:11`; `api/_lib/commercialTeamAlerts.ts:21`; `src/pages/HomePage.tsx:126`.
- **Reversível?** Sim.
- **O que destrava:** PF-126-env (código), parte de CRIT-1-4 e de FE059/CA003/CA008. PF-65, PF-126 e PF-47 seguem aguardando dados.
- **O que falta do dono:** horário oficial, e-mail dedicado (e se a caixa existe) e situação do WhatsApp Business, respondidos ao agente.

### D13 — Prazo mínimo e "Traga a referência"

- **Veredito:** parcial.
- **Decisão final:** (1) Nenhum bloqueio por antecedência; só a data passada é bloqueada, como hoje. Não se usa o `lead_time_days` do catálogo (fora da view do site e com cara de valor padrão: 2 a 5 dias em 100% dos 7.990 produtos). (2) Com o número do dono, entra um aviso **não bloqueante**: "Para esta data, o prazo de produção pode ficar curto. Nosso time confirma a viabilidade na proposta." Ele é calculado sobre **"Quando você precisa receber?"** (`contact.deadline`) quando preenchido e, só na falta dele, sobre "Quando é o evento?", e aparece abaixo do campo usado. (3) **CRIT-1-5 fica decidido sem mudar código:** o contato não ganha anexo, e o texto atual ("Traga a referência." com o botão "Começar uma conversa") é metafórico e não promete anexo. (4) A "janela sugerida" das datas segue rotulada "Antecedência editorial".
- **Por quê:** prazo de produção é dado comercial real. O prazo de entrega se mede contra a data em que o cliente precisa receber, não contra a data do evento. Anexo no contato abriria nova superfície de upload para algo que o orçamento já cobre, e trocar o texto do CTA seria mexer em marketing sem falsidade a corrigir.
- **Evidência:** `src/pages/QuotePage.tsx:53` (validação de `deadline`, só data passada), `:733` ("Quando você precisa receber?"), `:735` ("Quando é o evento?", com mínimo = hoje); `src/pages/BackofficePage.tsx:214` ("Precisa até"); `src/lib/catalog.ts:83-86`; consulta somente leitura no canônico (`lead_time_days` 2–5 em 7.990/7.990); `src/pages/CatalogsPage.tsx:302-303`; `src/lib/commemorativeDates.ts:25`, `:309`, `:328`.
- **Reversível?** Sim.
- **O que destrava:** CRIT-1-5 (fechado sem código), CRIT-1-6 (a janela é editorial e não vira validação), CRIT-1-7 (aguarda o número).
- **O que falta do dono:** quantos dias úteis, entre o pedido e o recebimento, para produzir e entregar um brinde típico, e se varia por produto ou personalização. A mensagem abaixo do campo entra no lote de mockups.

### D14 — Domínio próprio

- **Veredito:** parcial.
- **Decisão final:** (1) Quando houver domínio, o canônico é o `www`, com redirect 308 **só do apex para o www**. O endereço `promo-brindes-v1.vercel.app` **não** é redirecionado: continua servindo, e o SEO fica com o canonical e o `og:url`. Redirecioná-lo quebraria o release, que promove e testa por esse endereço; se o dono quiser, isso fica para uma PR de workflow (regra 8) que troca antes o smoke e a promoção. **Como ele continua servindo, a API passa a aceitar as duas origens durante a transição.** Hoje, em produção, `api/_lib/siteOrigin.ts:11-16` aceita uma origem só (`new Set([configured])`), e `api/_lib/leadHandler.ts:81-85`, `api/shared-selections.ts:45-46`, `api/briefing-assets.ts:103` e `api/customer-proposals.ts:18` recusam com 403 qualquer outra: trocar `SITE_PUBLIC_ORIGIN` para o `www` deixaria o endereço antigo no ar sem conseguir gerar orçamento, contato, anexo nem seleção compartilhada. Na PR de parametrização (antes do dia da migração), `allowedSiteOrigins()` soma à `SITE_PUBLIC_ORIGIN` uma lista opcional `SITE_PUBLIC_ORIGIN_ALIASES` (origens https exatas separadas por vírgula, cada uma com a mesma validação de hoje; entrada inválida é ignorada; o ramo de preview não muda), com o nome em `.env.example`. Testes: origem principal aceita, alias aceito, alias inválido ignorado, origem fora da lista recusada, preview inalterado. A validação de URL de página em `api/_lib/contracts.ts:173` passa a aceitar o alias também, o que é o esperado. Encerrar a transição (tirar o alias e redirecionar o `vercel.app`) fica para a PR de workflow acima. (2) Antes da migração, o domínio vira configuração única. **No cliente, o helper já existe:** `src/lib/siteOrigin.ts` (`publicSiteOrigin()`, criado pela #304, lê `VITE_PUBLIC_URL` com o literal de recuo na `:3`). Não se cria `publicUrl.ts`. Passam a usar `publicSiteOrigin()`: `Seo.tsx:35`, `HomePage.tsx:40`, **`customerAuthRedirect.ts:1` (link mágico de login), `sharedSelection.ts:145` e `CommemorativeDatesPage.tsx:285`**. No servidor, `api/_lib/publicProductPage.ts:8` (`FALLBACK_SITE_URL`) passa a derivar de `SITE_PUBLIC_ORIGIN`. Fora do bundle: `scripts/generate-social-cards.mjs:14-15`. (`ProductPage.tsx` já não tem o literal desde a #304.) No `index.html`, a substituição nativa do Vite (`%VITE_PUBLIC_URL%`), sem plugin, mais um guarda de build que falha se o `dist/index.html` tiver `%VITE_` ou se a URL não for https sem barra final. `public/robots.txt` fica estático e troca a linha 4 na PR da migração, com teste em `tests/api/site-page.test.ts` exigindo que a linha `Sitemap:` do `robots.txt` use a mesma origem do canonical. Um teste falha se `promo-brindes-v1.vercel.app` aparecer em `src/` fora de `src/lib/siteOrigin.ts`. (3) A migração só acontece depois de confirmar o que está no ar hoje em `promobrindes.com.br`, para não derrubar site nem e-mail (MX do mesmo domínio).
  - **Checklist do dia:** domínio na Vercel; DNS; `VITE_PUBLIC_URL` e `SITE_PUBLIC_ORIGIN` trocadas **no mesmo release** (a origem principal da API tem de bater com o site, ou recusaria leads, anexos e propostas), junto com `SITE_PUBLIC_ORIGIN_ALIASES=https://promo-brindes-v1.vercel.app`, para o endereço antigo continuar gerando lead; Site URL e Redirect URLs do Auth no projeto isolado; release e smoke.
- **Por quê:** domínio e data são decisão de negócio externa. A parametrização é reversível, não custa nada e evita caçar literais no dia.
- **Evidência (em `61811dc`):** `index.html:14`, `:15`, `:17`; `public/robots.txt:4`; `src/lib/siteOrigin.ts:1-4`; `src/components/Seo.tsx:35`; `src/pages/HomePage.tsx:40`; `api/_lib/publicProductPage.ts:8`; `src/lib/customerAuthRedirect.ts:1`; `src/lib/sharedSelection.ts:145`; `src/pages/CommemorativeDatesPage.tsx:285`; `scripts/generate-social-cards.mjs:14-15`; `tests/api/site-page.test.ts`; `api/_lib/siteOrigin.ts:11-16` (origem única; conferido em `7b724e1`); `api/_lib/leadHandler.ts:81-85`; `api/shared-selections.ts:45-46`; `api/briefing-assets.ts:103`; `api/customer-proposals.ts:18`; `api/_lib/contracts.ts:173`; `.github/workflows/release.yml:172`, `:243`, `:281`, `:310`. DNS do domínio NÃO VERIFICADO (o proxy recusa o acesso).
- **Reversível?** Sim.
- **O que destrava:** PF-59 (×2) e PF-59/NOVO-DOC-05, prontos para a migração; CSP e origens em `vercel.json` quando o domínio vier.
- **O que falta do dono:** o domínio oficial, se o que está no ar pode ser substituído e quando, e quem tem acesso ao DNS.

### D15 — Acervo real (PDFs, cases, fotos)

- **Veredito:** bloqueado por dado externo.
- **Decisão final:** sem acervo real não se cria nada: nenhum PDF, case, depoimento, foto "própria" ou responsável editorial fictício. Regras provisórias: a biblioteca segue só com catálogos online; o hero segue decorativo, sem legenda que o apresente como foto real; nenhuma seção de cases ou depoimentos sem autorização por escrito; o responsável "Marketing Promo Brindes" e as datas de revisão ficam como metadado interno, sem aparecer em tela.
- **Por quê:** tudo depende de conteúdo e direito de uso que só a empresa tem. O estado atual não mente ao usuário.
- **Evidência:** `src/lib/catalogLibrary.ts` (10× `format: 'online'`, nenhum `'pdf'`); `src/pages/HomePage.tsx:131-140` (`alt=""`); `git grep -il 'depoimento|testimonial' src` = 0; `shared/catalogEditorial.ts:14-20`.
- **Reversível?** Sim.
- **O que destrava (com o acervo):** PF-22, PF-57, PF-58 (mockup), PF-61, PF-127 (mockup), PC-35/FE016/FE051-057/CA006/CA028/CA054/CA097.
- **O que falta do dono:** PDFs e revistas com direito de uso, cases autorizados por escrito, fotos próprias e o responsável de cada coleção, enviados ao agente.

---

## Bloco 3 — LGPD e dados

### D8 — Aviso de privacidade: o que já dá para publicar

- **Veredito:** parcial.
- **Decisão final:** publicar já o que é fato do código, em `src/pages/PrivacyPage.tsx`:
  - (a) fim da §3: "As datas que você marca em “Minhas datas” ficam salvas no armazenamento local do navegador, com o identificador de cada data. Quando você entra na Área do Cliente, elas passam a ser guardadas também na sua conta. Ao encerrar a conta, a cópia da conta é apagada; a cópia deste navegador sai quando você limpa os dados do site." (A frase original, "sem dados pessoais… são apagadas", volta a valer quando o fix que limpa as chaves `account:<uid>` e `account-promoted:<uid>` no logout e no encerramento estiver mergeado.)
  - (b) fim da §5: "Também usamos o Vercel Speed Insights para medir o tempo de carregamento. Ele recebe as medidas de desempenho, o tipo de dispositivo e de navegador e o endereço da página sem parâmetros, fragmentos nem identificadores de pedido ou de produto."
  - (c) nova §7: "Os dados não são comercializados. Para operar o site usamos a Vercel (hospedagem, funções do servidor e métricas de uso e desempenho) e o Supabase (banco de dados, login da Área do Cliente e armazenamento de arquivos). Quando ativado, o Resend envia os e-mails transacionais e a API do WhatsApp da Meta envia a cópia pelo WhatsApp. Os avisos internos de novo pedido, contato ou ajuste levam nome, empresa, e-mail e telefone à equipe comercial: por e-mail enviado pelo Resend ou pela integração de atendimento configurada pela empresa."
  - (d) fim da §9: "Você também pode apresentar reclamação à Autoridade Nacional de Proteção de Dados (ANPD)."
  - (e) "Última atualização: <mês do merge> de <ano do merge>". A versão do aviso passa à data do merge. A versão anterior (`2026-09-08`) continua aceita por **no máximo 30 dias** depois do merge; depois é recusada e o navegador recarrega. **Isso exige migration**, porque hoje as RPCs recusam qualquer versão diferente de `2026-09-08`: sem ela, todo lead seria recusado depois da troca. Peças:
    - **Migration aditiva** (regra 8): tabela `site_private.privacy_notice_versions` (versão, aceita até) com `2026-09-08` e a versão nova; `create_site_quote_request` (corpo vigente de `20260922160000_preserve_kit_composition.sql`) e `create_site_contact_request` (corpo vigente de `20260910120000_preserve_variant_and_contact_preference.sql`) redefinidas para aceitar qualquer versão vigente na tabela, gravando no recibo a versão recebida. pgTAP: versão nova aceita; anterior aceita até a data-limite e recusada depois; versão desconhecida recusada. O release aplica a migration antes de promover o deploy, então o banco aceita as duas antes de o front mudar.
    - **Código:** `shared/privacyNotice.ts` **já existe** (criado pela #313, `9e8f643`), com `PRIVACY_NOTICE_VERSION = '2026-09-08'` e o tipo literal `PrivacyNoticeVersion`, e já é importado por `src/lib/quoteRequest.ts:6`, `src/lib/contactRequest.ts:4`, `src/types.ts:1` e `api/_lib/contracts.ts:3`. A PR do D8 **edita** esse arquivo, sem criar outro: `PRIVACY_NOTICE_VERSION` passa à versão nova (é a única que o front envia, então `src/types.ts:171` continua com o tipo literal da vigente); entram `PREVIOUS_PRIVACY_NOTICE_VERSION = '2026-09-08'`, a data-limite dela e um tipo `AcceptedPrivacyNoticeVersion` (união das duas). O contrato da API passa a usar esse tipo em `api/_lib/contracts.ts:28`; `:321` (hoje `!== '2026-09-08'`) aceita a vigente e a anterior só até a data-limite; `:331` devolve a versão recebida em vez do literal. O teste `src/lib/privacyNotice.test.ts` continua valendo; o teste do contrato cobre as três situações acima.
  - **Regra única do aviso:** toda mudança no texto de `PrivacyPage.tsx` sobe a versão do aviso e a data de "Última atualização" para o mês do merge, na mesma PR, com a migration das versões aceitas. Para não subir a versão a cada frase, as frases que não dependem de código novo saem **numa PR só do aviso**: (a)–(e) deste item e a frase do D7-2a. As frases que descrevem código novo (§5 do D18 e §6 do D9) entram na PR desse código e sobem a versão de novo. Nenhuma decisão fixa um mês: o mês é sempre o do merge.
  - Não escrevo: controlador, CNPJ, encarregado, base legal por finalidade e transferência internacional.
- **Por quê:** o aviso omite "Minhas datas" e o Speed Insights, não nomeia os fornecedores e está com a data velha. Os textos só descrevem o que o código faz e o que a LGPD garante. O que é dado da empresa ou escolha jurídica não se inventa.
- **Evidência:** `src/pages/PrivacyPage.tsx:12`, `:21`; `src/App.tsx:3`, `:106`; `src/lib/analytics.ts:124-139`; `src/lib/useOccasionFavorites.ts:8-12` (chaves por conta; nenhum `removeItem` delas no arquivo); `api/_lib/commercialTeamAlerts.ts:26-32` (webhook ou e-mail), `:334`, `:345`, `:353` (nome, e-mail, telefone, empresa); em `7b724e1`: `shared/privacyNotice.ts:6-7`; `api/_lib/contracts.ts:3`, `:28`, `:321`, `:331`; `src/types.ts:1`, `:171`; `src/lib/quoteRequest.ts:6`, `:41`; `src/lib/contactRequest.ts:4`, `:17`; `src/lib/privacyNotice.test.ts`; `20260922160000_preserve_kit_composition.sql:43` e `20260910120000_preserve_variant_and_contact_preference.sql:97` (recusam versão diferente de `2026-09-08`); `shared/privacyNotice.ts` criado pela #313 (`9e8f643`), já na `main`.
- **Reversível?** Sim.
- **O que destrava:** PF-118 e D13-privacidade-texto (Minhas datas e Speed Insights), PF-30d (data), E-187 na parte dos operadores nomeados. E-186 e o resto de E-187 seguem bloqueados.
- **O que falta do dono:** os seis itens da seção "Dados da empresa e jurídicos" (D8-1 a D8-6), respondidos ao agente ou pelo jurídico; e o merge da PR do aviso, que tem migration (regra 8, seção 6).

### D9 — Prazos de retenção que faltavam

- **Veredito:** parcial (decisão técnica pronta; a execução apaga dado de produção e depende do OK explícito do dono, item por item, na seção 2a).
- **Decisão final:**
  1. Pedidos e contatos marcados como spam: apagados 30 dias depois da marcação (gatilho que encurta `retention_until`; vale só para marcações novas).
  2. Contas inativas: excluídas depois de 24 meses sem atividade e sem pedido em retenção. **Atividade = o maior entre** último login, última renovação de sessão, última alteração de seleção salva, última alteração de "Minhas datas" e criação da conta. Operadores ficam de fora. A exclusão remove a conta sem "túmulo", para a pessoa poder voltar com o mesmo e-mail. **Cada lote grava uma linha sem dado pessoal na trilha administrativa** ("purge_inactive_customer_accounts: N contas"), no mesmo padrão do corte de fila.
  3. "Minhas datas": sem prazo próprio; saem com a conta.
  4. Trilha de direitos do titular: apagada aos 24 meses, além do que já sai com a conta.
  5. Log de auditoria comercial: não é permanente; acompanha a retenção do pedido. Só a descrição é corrigida.
  - Prazos que já existem e ficam: pedidos e contatos 24 meses; seleção compartilhada 30 dias; seleção arquivada 90 dias; anexo sem vínculo 30 dias; auditoria administrativa 400 dias; eventos órfãos de webhook 180 dias.
- **Por quê:** minimização com prazo justificado. Spam não é pedido real. 24 meses cobrem dois ciclos anuais de datas comemorativas e casam com a retenção dos pedidos. O último login sozinho apagaria quem continua usando a conta logado (a renovação de sessão não atualiza o login). Sem registro do lote, a exclusão automática não teria prestação de contas (art. 37). **Quando começa a apagar:** para contas, a primeira exclusão por inatividade só pode acontecer em set/2028. Para spam, não é nulo: o primeiro pedido marcado como spam depois do merge é apagado 30 dias depois da marcação. Como `spam` é estado terminal, sem reabertura, uma marcação errada vira perda definitiva nesse prazo.
- **Evidência:** `20260908230000_create_site_lead_storage.sql:27`, `:63`; `20260911190000_harden_retention_metadata.sql:42-68`; `20260916100000…sql:128` (e o comentário logo depois da `:125`: `closed` e `spam` são terminais, sem reabertura); `api/retention.ts:153-221`; `20260923120000…sql:347-348`; `20260922150000…sql:20`, `:73-74`; `20261122030000…sql:68`; `20261122060000…sql:186-191` (padrão de trilha). NÃO VERIFICADO: os nomes exatos das colunas de renovação em `auth.sessions` na versão hospedada; o pgTAP confere.
- **Reversível?** A regra, sim. O dado apagado não volta: conta excluída por inatividade, pedido de spam e trilha de direitos apagados são perda definitiva. Por isso a execução depende do OK do dono.
- **O que destrava:** PF-32b, D13-banco-retencao-decisoes, os textos de retenção do MG1, a frase de prazos do aviso (D8 §6) e a mensagem de retenção do mockup M8.
- **O que falta do dono:** o OK de uma linha de D9-1, D9-2 e D9-4 (seção 2a). Os itens 3 e 5 não apagam nada novo e podem ir sem ele (o 5 é só a descrição). Sem OK de um item, ele sai da PR.
- **Implementação:** uma PR de retenção com MG1 e MG2, depois da #311 e do OK do dono; regra 8. pgTAP: spam encurta para 30 dias; conta inativa sem pedido sai; operador e conta com pedido ativo ficam; **conta com sessão renovada recentemente e login antigo fica**; trilha antiga sai. Na mesma PR, a §6 do aviso ganha (só com as partes que o dono aprovar), subindo a versão do aviso pela regra única do D8: "Pedidos de orçamento e mensagens de contato ficam guardados por 24 meses a partir do envio e depois são apagados automaticamente; pedidos marcados como spam, 30 dias após a marcação. Contas sem uso há 24 meses e sem pedido dentro desse prazo são excluídas com as seleções e datas salvas."

### D10 — Registrar o apagamento a pedido do titular

- **Veredito:** decidido.
- **Decisão final:** quando o apagamento anonimiza um pedido, entra na linha do tempo um evento interno `data_erased` com o título fixo "Dados pessoais apagados a pedido do titular", sem descrição e sem autor. Só para os pedidos anonimizados naquela chamada; repetir não duplica.
  - **Ordem fixa das migrations que mexem na mesma regra de tipos de evento:** a do D10/MG5 acrescenta `data_erased`. A do MG6/MG7 recria a regra com o conjunto completo (`received`, `status_changed`, `message`, `proposal_published`, `adjustment_requested`, `data_erased`, `titular_action`). Cada pgTAP insere todos os tipos válidos, para pegar regressão.
- **Por quê:** o operador passa a saber quando e por que o pedido mostra "[apagado a pedido do titular]", e isso ajuda a prestar contas. O evento não guarda dado pessoal e não dispara notificação. Sem a ordem fixa, a última migration aplicada apagaria o tipo da outra e derrubaria o apagamento.
- **Evidência:** `20260910130000…sql:28-33` (a regra é recriada com drop + add); `20261122070000…sql:167-174`; `20260909180000…sql:34`; `src/lib/commercialBackofficeContract.ts:71`, `:293`.
- **Reversível?** Sim.
- **O que destrava:** PF-33 e PC-16.

### D11 — Anexos: PDF fora e metadados removidos

- **Veredito:** decidido.
- **Decisão final:** (1) PDF continua fora dos anexos. Só volta com antimalware e reconstrução segura do arquivo, que custam todo mês e ficam para o dono aprovar. (2) GPS, autor e dados da câmera passam a ser removidos no servidor, direto nos bytes e sem dependência nova: JPEG sem APP1/APP13/COM; PNG sem eXIf/tEXt/zTXt/iTXt; WebP sem EXIF/XMP. O perfil de cor fica. **Orientação no JPEG:** a tag Orientation (0x0112) mora no EXIF, que é o próprio APP1; tirar o APP1 inteiro descartaria a orientação, e a foto de celular tirada na vertical apareceria deitada. Por isso, quando o EXIF original tem Orientation de 2 a 8, o servidor grava um **APP1 mínimo novo só com essa tag** (cabeçalho `Exif\0\0`, TIFF na mesma ordem de bytes do original, IFD0 com uma entrada SHORT e sem IFD seguinte), logo depois do SOI/APP0; Orientation ausente ou 1 = nenhum APP1. O APP1 mínimo é determinístico, então a segunda passada responde "nada mudou". Testes: JPEG com Orientation=6 + GPS + autor sai com Orientation=6 e sem GPS, autor nem câmera; JPEG sem Orientation sai sem APP1; JPEG com APP1 XMP (não EXIF) sai sem ele. No PNG e no WebP a limitação (orientação descartada junto com o eXIf/EXIF) fica declarada no teste. O arquivo só é marcado como verificado depois disso.
  - **Como fica a confirmação:** como o arquivo limpo fica menor que o tamanho reservado, a função atual de confirmação recusaria todo anexo com metadado. Entra uma **migration aditiva** com uma função nova de confirmação do arquivo saneado (atualiza o tamanho e marca verificado na mesma transação, conferindo o Storage; acesso só para o servidor). Com isso, **a PR passa a ser regra 8**. Na regravação, o `Content-Type` exato. Na releitura depois do bloqueio, a remoção roda de novo e tem de responder "nada mudou", além da assinatura.
- **Por quê:** uma lista de palavras proibidas não prova que um PDF é inofensivo. A remoção nos bytes resolve o risco de privacidade sem a biblioteca nativa `sharp`. Tem de ser no servidor, porque o navegador não é confiável e o metadado pode estar no fim do arquivo.
- **Evidência:** `20260927161243_harden_briefing_assets_and_audits.sql:5-8`, `:13-21`; `api/briefing-assets.ts:72-78`, `:84-88`; `20260922220000_verify_briefing_asset_content.sql:60`, `:75`, `:83-85` (tamanho e tipo precisam bater com o Storage); `vercel.json:22`.
- **Reversível?** Sim.
- **O que destrava:** O10 (PF-35a = PF-35). PF-35b fecha como "não, por custo e risco" (PC-15/FE019 no mesmo sentido).
- **O que falta do dono:** nada, a não ser que queira PDF de volta (aprovar o custo mensal do antimalware).

### MG1 — Comentário de finalidade e retenção nas tabelas

- **Veredito:** decidido.
- **Decisão final:** migration aditiva só com `comment on table` nas 8 tabelas (`quote_requests`, `contact_requests`, `consent_receipts`, `customer_profiles`, `proposal_documents`, `quote_adjustment_requests`, `quote_request_events`, `shared_selections`), com os textos de finalidade e retenção da análise. Os prazos citados são só os que estão em vigor quando a migration entra. Os do D9 entram no comentário apenas se o dono der o OK do D9 (seção 2a): aí o de `customer_profiles` usa "24 meses sem uso", no critério de atividade do D9.
- **Por quê:** comentário não muda dado nem comportamento. Entra junto com o D9 para nenhum comentário prometer o que ainda não existe.
- **Evidência:** só `customer_selections` tem comentário (`20260922130000…sql:26`); prazos em `20260908230000…sql:27`, `:63`, `20260911190000…sql:33-68`, `20260911170000…sql:11`, `:16`.
- **Reversível?** Sim.
- **O que destrava:** PF-32a (= PC-06/FE025 = PF-32/D13-comentarios) e a parte de comentários da Etapa 31.

### MG2 — Limpar a trilha de leitura de dado pessoal

- **Veredito:** parcial (decisão técnica pronta; apagar a trilha é apagar dado de produção e depende do OK do dono, seção 2a).
- **Decisão final:** a função de limpeza da trilha de leituras (`purge_site_pii_read_audit_log`) passa a poder ser executada pela credencial do site, e o cron de retenção a chama com 400 dias e lotes de 1.000.
- **Por quê:** a trilha cresce sem limite e guarda o identificador do titular. 400 dias é o padrão da função e o mesmo prazo da trilha de escrita.
- **Evidência:** `20261122110000_add_pii_read_audit.sql:81-112`; `api/retention.ts:198-221`; `20260923120000…sql:604`; `20261122050000…sql:1042`.
- **Reversível?** Sim.
- **O que destrava:** PF-34a, D13-retencao-pii-audit e a frase "registros de acesso por 400 dias" no aviso.
- **O que falta do dono:** o OK de uma linha do MG2 (seção 2a). A trilha foi criada pela migration `20261122110000` (22/11/2026), então nada passa de 400 dias antes de 27/12/2027.

### MG3 — Registrar a leitura do perfil pelo titular

- **Veredito:** decidido.
- **Decisão final:** `get_my_data_access` passa a registrar a leitura do perfil (1 se o perfil existe, 0 se não), como as outras leituras do titular já fazem.
- **Por quê:** a função devolve nome e empresa; era a única lacuna da trilha (art. 37).
- **Evidência:** `20261121110000_add_titular_lgpd_rights_rpcs.sql:84-130`; `20261129110000…sql:127-129`; `src/lib/customerAccount.ts:171`.
- **Reversível?** Sim.
- **O que destrava:** PF-34b.

### MG4 — Função legada de retenção de anexos

- **Veredito:** decidido.
- **Decisão final:** revogar a execução de `finalize_briefing_asset_retention` para todos os papéis, sem apagar a função. O teste que usa a legada passa a usar a vigente (`finalize_site_storage_retention`).
- **Por quê:** a legada não tem quem a chame, mas ainda pode ser executada e apaga a pendência sem garantir que o arquivo saiu do Storage. Revogar fecha o risco e se desfaz com um GRANT; apagar seria mudança destrutiva de schema.
- **Evidência:** `20260922150000_add_private_briefing_assets.sql:259-290`, `:327`; `api/retention.ts:191-197`; `site-supabase/supabase/tests/database/briefing_assets.test.sql:170-172`; `docs/DATABASE_FUNCTION_CONTRACTS.md:69`.
- **Reversível?** Sim (GRANT).
- **O que destrava:** PF-81 (= D13-banco-legado).

### MG5 — Apagamento: resposta do operador no log e fila

- **Veredito:** parcial (o corte da fila está decidido; trocar a cópia da resposta no log apaga dado de produção e depende do OK do dono, seção 2a).
- **Decisão final:** na mesma redefinição do apagamento (junto com o D10):
  - a cópia da resposta do operador guardada no log comercial é trocada por "[apagado a pedido do titular]";
  - para a fila ficar limpa na hora, o apagamento chama o **corte de fila que já existe** (`cancel_ineligible_notification_backlog`, com `max_age` de `notification_policy()`) para **cada pedido de orçamento, contato e ajuste** afetado, com o motivo "apagamento a pedido do titular", **depois** de anonimizar os pedidos (o núcleo só cancela o que `notification_delivery_is_eligible` já recusa, e é o e-mail `@erased.invalid` que torna a entrega inelegível). Assim herda as proteções contra esconder um envio incerto e grava a trilha;
  - **sai o UPDATE direto das entregas de orçamento** do `erase_customer_data` vigente (`20261122070000_add_customer_message_events.sql:159-163`), que hoje cancela `pending`, `failed` e `processing` sem olhar se o lease venceu nem `whatsapp_dispatch_started`. Entrega `processing` com lease vivo, ou com `whatsapp_dispatch_started` sem `provider_message_id`, fica como está (envio incerto, para reconciliação); o worker não a reenvia, porque a reivindicação checa a elegibilidade. A contagem de entregas canceladas no retorno do apagamento passa a vir de `cancelled` do núcleo. pgTAP: entrega de orçamento `pending` cancelada pelo apagamento; entrega `processing` com `whatsapp_dispatch_started` e lease vivo **não** cancelada; trilha em `admin_audit_log` com o motivo. **A PR de implementação #334 ainda mantém o UPDATE direto** (`20261201113800_erasure_audit_cleanup_and_event.sql:107-110`) e precisa seguir este item antes do merge.
- **Por quê:** a resposta do operador já sai da linha do tempo, mas sobrevivia no log. As entregas de contato e ajuste de pedido apagado **já não seriam enviadas** (a elegibilidade exclui pedido apagado); o ganho é a limpeza imediata, não evitar envio.
- **Evidência:** `20261122070000_add_customer_message_events.sql:87-89`, `:160-165`, `:183-193`; `20261128160000…sql:43-70` (`notification_request_erased` cobre quote, contact e adjustment); `20261122060000…sql:124`, `:145-151`, `:171-173` (o núcleo pula `processing` com lease vivo e `whatsapp_dispatch_started`); `20261128160000…sql:155-191` (a elegibilidade recusa e-mail `@erased.invalid` nos três tipos).
- **Reversível?** Sim.
- **O que destrava:** NOVO-DB-02 e, com o D10, a lacuna do log comercial no apagamento.
- **O que falta do dono:** o OK de uma linha do MG5 (seção 2a). Sem ele, a PR do D10 leva só o corte da fila.

### MG6 — Retirar consentimento na Área do Cliente

- **Veredito:** decidido.
- **Decisão final:** o titular pode retirar dois consentimentos.
  1. **Cópia pelo WhatsApp**, num pedido ou em todos: grava a preferência desligada e cancela as entregas de WhatsApp pendentes.
  2. **Contato comercial sobre um pedido em aberto:** o pedido vai para "encerrado" pela tabela de transições. O evento para o cliente é o que **o gatilho já cria** ("Solicitação encerrada"); só entra um evento interno "Titular retirou o consentimento de contato" e o cancelamento das entregas pendentes do pedido.
  - Cancelamentos só de entregas pendentes ou com falha, ou em processamento com prazo vencido, e nunca de envio de WhatsApp incerto (mesma regra do núcleo de corte), com linha na trilha administrativa.
  - Os dois casos registram `revoke_consent` na trilha de direitos. O pedido encerrado mantém o prazo de 24 meses; a exclusão imediata continua a um clique ("Encerrar conta e apagar dados"). Contatos do formulário ficam fora (não se ligam à conta).
- **Por quê:** a §9 do aviso promete "retirar consentimentos" e não existe nada para isso. Gravar um segundo evento de cliente duplicaria a linha do tempo, e cancelar "em processamento" sem condição esconderia um envio incerto.
- **Evidência:** `src/pages/PrivacyPage.tsx:22-23`; `20261121110000…sql:27`; `20260909180000…sql:87-124`, `:105`, `:138` ("Solicitação encerrada"); `20260916100000…sql:104-116`; `20261122060000…sql:171-173`.
- **Reversível?** Sim.
- **O que destrava:** PF-30b; a §9 fica fiel ao sistema.
- **O que falta do dono:** aprovar o mockup das telas (junto com M8/M10). O banco pode ir antes, em PR aberta (regra 8). pgTAP: exatamente um evento de cliente depois de encerrar.

### MG7 — Corrigir telefone; e-mail só pelo canal humano

- **Veredito:** decidido.
- **Decisão final:** (1) O titular corrige o telefone dos próprios pedidos em aberto por uma função nova, com a **mesma regra do servidor**: tira espaços das pontas, aceita `+` opcional, dígitos, espaços, parênteses, ponto e hífen (`^\+?[0-9[:space:]().-]+$`), de 10 a 24 caracteres e de 10 a 15 dígitos. Registra `correct` na trilha e um evento interno "Telefone corrigido pelo titular", sem o número. (2) E-mail do pedido **não** se troca por autoatendimento: segue pelo canal de privacidade, feito por operador.
- **Por quê:** telefone é dado de contato comum (art. 18 III). O e-mail é a chave de identidade: vínculo com a conta, apagamento e confirmações dependem dele.
- **Evidência:** `src/lib/customerAccount.ts:217-221`; `20261121110000…sql:261-295`; `20260923120000…sql:340-355`; `api/_lib/contracts.ts:144-147`; `20260908230000…sql:20`.
- **Reversível?** Sim.
- **O que destrava:** PF-30c.
- **O que falta do dono:** o e-mail do canal de privacidade (o mesmo do D8-2) e o mockup do campo de edição. pgTAP com os mesmos exemplos válidos e inválidos dos testes da API.

---

## Bloco 4 — Produto e métricas

### D16 — Catálogo só pela view do site

- **Veredito:** parcial.
- **Decisão final:** (a) Sai o recuo para a view legada `v_products_public` no catálogo, na ficha e no sitemap. **O motivo é simplificar e parar de tentar uma view com preço**, não desacoplar: a view do site ainda lê a legada por baixo. (b) O sitemap continua sem `lastmod` nos produtos até o canônico publicar `updated_at`. (c) Técnica de personalização: pedir ao dono do Promo Gifts a coluna aditiva `personalization_techniques`. (d) Múltiplo de compra: bloqueado, o dado não existe. (e) Cores repetidas: a deduplicação por nome+cor é feita **só no desenho dos chips**. `product.colors` fica inteiro, para itens salvos com qualquer variante continuarem resolvendo e para o comercial receber a variante certa; o chip usa a primeira variante do grupo. Teste: item salvo com o `variantId` da 2ª variante de um grupo continua resolvendo, sem `variantUnavailable`.
  - **Antes da PR:** conferir o valor de `VITE_PRODUCT_CATALOG_RESOURCE` em Production (só o nome, depois do C5, ou pela view consultada no bundle). Se estiver como `v_products_public`, a PR troca a variável para `v_site_products_public` e registra isso no corpo.
  - **Revogação de anon na legada:** só depois de redefinir `v_site_products_public` para não ler `v_products_public` e de trocar a linha de base de `scripts/check-catalog-public-contract.mjs:378-381`. Revogar antes derrubaria o catálogo para todo visitante.
- **Por quê:** a view legada expõe preço de venda e custo a qualquer visitante, e o site não usa preço. `created_at` não é data de modificação. Deduplicar no dado quebraria itens salvos e esconderia variantes reais.
- **Evidência:** `src/lib/catalog.ts:43-56`, `:84-88`, `:194-210`, `:345-358`; `api/sitemap.ts:64-65`, `:82`, `:146-150`; `api/_lib/publicProductPage.ts:52-53`, `:96`; `src/lib/quoteItems.ts:170-178` (item salvo procura a variante pelo id); `src/context/QuoteCartContext.tsx:83-84`; consultas somente leitura no canônico em 01/12/2026 (7.990 = 7.990 linhas; a view do site sem `updated_at`). Segundo o revisor, que leu o canônico, a view do site é `security_invoker` e depende só da legada; não foi reconferido neste registro.
- **Reversível?** Sim.
- **O que destrava:** PF-83 = NOVO-TODO-01/A-022, E-134 (decidido "sem lastmod" até haver `updated_at`), NOVO-UX-09 (front), parte de L01.
- **O que falta do dono:** as três perguntas ao dono do Promo Gifts (seção "Dados da empresa").

### D17 — Cinco ideias fora do roadmap

- **Veredito:** decidido.
- **Decisão final:** não entram agora: sincronização automática da seleção entre aparelhos (PF-52), página de projeto especial (PF-64), preferências de contato na conta (PF-84 = PF-125), comparar 4 itens (NOVO-UX-05) e comentários na seleção compartilhada (NOVO-UX-07). Critério para reabrir: dado de uso medido depois do D18, ou pedido explícito do dono. **Para NOVO-UX-05, só pedido explícito do dono** (a tentativa de passar de 3 não gera evento); opcionalmente, o L02 acrescenta a ação `limit_reached` em `comparison_changed` e troca o `3` fixo por `MAX_COMPARISON_ITEMS`.
- **Por quê:** cada item cria superfície nova (tabela, função, retenção, mockup) sem demanda medida. A seleção salva na conta já resolve o uso em vários aparelhos.
- **Evidência:** `src/lib/catalogComparison.ts:4`; `src/lib/useCatalogPageState.ts:304` (`if (current.length >= 3) return current;`, em silêncio); `api/retention.ts:171-174`; `api/_lib/contracts.ts:129-133`.
- **Reversível?** Sim.
- **O que destrava:** fecha como "fora do roadmap" PF-52, PF-64, PF-84, PF-125, NOVO-UX-05 e NOVO-UX-07.

### D18 — "Não rastrear" e indicadores do funil

- **Veredito:** parcial.
- **Decisão final:**
  1. **Sinal de privacidade respeitado:** com Global Privacy Control ou "Do Not Track", o site não envia eventos do funil, page views nem medidas do Speed Insights. O evento local `promo:analytics` continua, porque fica no navegador. A §5 do aviso ganha: "Se o seu navegador enviar o sinal Global Privacy Control ou “Do Not Track”, não enviamos eventos de uso nem métricas de desempenho desta visita." Na mesma PR, pela regra única do D8, sobem a versão do aviso e a data de "Última atualização" (o mês do merge), com a migration das versões aceitas (regra 8). O teste e2e confere que nenhum **envio de dado** (POST para `/_vercel/insights/*` e `/_vercel/speed-insights/*`) sai com o sinal; o download do script continua permitido.
  2. **Cinco indicadores**, só com eventos que já existem: (a) conclusão do briefing e (e) seleção → briefing, **por visitantes únicos de cada evento** (ex.: visitantes com `briefing_started` ÷ visitantes com `product_saved`); (b) falha de envio, por motivo; (c) busca sem resultado; (d) clareza (`feedback_answered`). Sem meta numérica agora. A linha de base são os primeiros 28 dias completos depois do deploy. Em vez de "alerta", **revisão manual mensal**, anotando em `docs/METRICAS_FUNIL.md` qualquer queda acima de 20% sobre a linha de base.
  3. O julgamento de quais produtos deveriam aparecer em cada busca é de uma pessoa do comercial.
  - O plano da Vercel já está registrado como time (Team/Pro), e os crons de 5 e 15 minutos confirmam: **a pergunta "Hobby ou Pro?" sai**. Fica NÃO VERIFICADO só se o Web Analytics (e os eventos customizados) está ligado no projeto.
- **Por quê:** a guarda é conservadora, de custo zero e fiel ao texto. Contar eventos com unidades diferentes (um por produto salvo × um por visita) não daria uma taxa. Meta sem linha de base seria número inventado.
- **Evidência:** `src/lib/analytics.ts:45-50`, `:139-141`, `:150-160`; `src/App.tsx:105-106`; `src/pages/PrivacyPage.tsx:12`, `:19`; `src/pages/QuotePage.tsx:201`; `src/lib/searchRelevance.ts:3-9`; `docs/PLANO_CORRECOES_50_ETAPAS_20260913.md:370`, `:384`; `vercel.json:8-10`.
- **Reversível?** Sim.
- **O que destrava:** N-200, D13-analytics-guardas (no L02), PF-54 (linha de base definida), parte de L02 e O14. PF-63 = PC-33/FE041/FE042 segue parcial.
- **O que falta do dono:** quem do comercial julga as 34 buscas (o agente entrega a planilha de candidatos).

### D19 — Recusas de infraestrutura e metas de recuperação

- **Veredito:** parcial.
- **Decisão final:** recusados com motivo: transformação de imagem do Supabase (E-120), criptografia de coluna (PF-36), rate limit na borda da Vercel (PF-36), PITR (PF-86, pago) e projeto Supabase de preview (PF-89, custo recorrente). Telefone em E.164 já é atendido no envio do WhatsApp. **Metas de recuperação, registradas assim:** para o banco (tabelas e Auth), RPO ≤ 24 h **se o plano tiver backup diário** e RTO ≤ 8 h, **NÃO VERIFICADO até o ensaio**. Para o Storage (anexos e PDFs de proposta): sem cópia hoje, fora da meta, e a lacuna fica registrada. Metas de carga (FE026), tiradas das constantes do código: fila com 50 pedidos e 2 workers sem duplicidade; 1.000 jobs com 10% de falha drenados em ≤ 20 min, sem envio duplicado e sem job além de 5 tentativas; cada cron dentro do seu `maxDuration`.
- **Por quê:** 90% das imagens nem estão no Supabase. O banco já é criptografado em repouso, com RLS, minimização e retenção. O limite por IP já existe no banco. O restore físico não traz os objetos do Storage.
- **Evidência:** consulta no canônico (7.202 de 7.990 imagens em `imagedelivery.net`); `api/notifications.ts:324-328`; `api/_lib/siteDatabase.ts:199-200`, `:251-252`; `docs/RUNBOOK_RESTORE_SITE.md:3`, `:7`, `:10` (Storage fora da cópia), `:19`; `tests/queue-concurrency.node.mjs:17`, `:83`; `scripts/soak-test-notification-queue.mjs:24-33`. NÃO VERIFICADO: o plano do Supabase isolado e as variantes do Cloudflare Images.
- **Reversível?** Sim.
- **O que destrava:** FE026 fechado; E-120, PF-89 = WF86/WF87/WF89/FE028/PC-23 e as partes de criptografia e borda do PF-36 (= PC-34/PC-A5-A7) fechados como "recusado com motivo"; E.164 do PF-36 atendido; PF-86 = PC-24/FE029 com metas e ensaio pendente.
- **O que falta do dono:** o plano do Supabase isolado, a autorização do ensaio de restauração (com cópia separada do Storage) e quem administra o Cloudflare Images.

### D20 — Ensaio de rollback, piloto e login real

- **Veredito:** parcial.
- **Decisão final:** (1) Ensaio do rollback automático autorizado, pelo próprio `release.yml`, com um input novo `drill_rollback`. O passo de falha forçada fica **logo depois do smoke do alias da main e antes de qualquer passo posterior**, e o resumo da run escreve "DRILL DE ROLLBACK — falha intencional", para não ser tratado como incidente. Condições: janela de baixo uso, **hipótese a confirmar antes do ensaio** (domingo, 04:00–05:00 de Brasília, sem medição: o Web Analytics está NÃO VERIFICADO no D18, e o tráfego real só é lido depois do C5), sem migration pendente entre o deploy atual e o anterior, e resultado registrado em `docs/RUNBOOK_RELEASE.md`. Mexer no workflow é regra 8. (Não há tag de release para proteger: ver R1, item 7.) (2) Piloto com pedidos sintéticos em produção: recusado. (3) Login com e-mail real: roteiro pronto, executor humano.
- **Por quê:** o rollback só existe no caminho de falha e nunca foi exercitado. O piloto sujaria a base de leads, dispararia alertas e e-mails, e um bounce afeta a reputação do domínio.
- **Evidência:** `.github/workflows/release.yml:6`, `:168`, `:221-238`, `:279-292`, `:294-321`; `e2e/smoke.spec.ts` (intercepta `/auth/v1/user`).
- **Reversível?** Sim.
- **O que destrava:** PF-93 = WF07/FE097 (PR do input no grupo R1); CA098 fechado como "recusado: piloto só fora de produção"; PF-26 com roteiro pronto.
- **O que falta do dono:** quem faz o teste de login com e-mail real e quando; aprovar a PR do input de ensaio (regra 8). No roteiro, o executor é registrado só pelo login do GitHub, nunca pelo e-mail usado.

### D21 — Revisão humana e homologação

- **Veredito:** bloqueado por dado externo.
- **Decisão final:** CODEOWNERS segue com dono único e sem aprovação obrigatória (com uma pessoa só, isso travaria todo merge). Revisão feita por outro agente não conta como segundo revisor; pode ser registrada como "revisão automatizada". Os roteiros de sessões humanas ficam prontos em `docs/homologacao/`. **Como o repositório é público, os templates dizem:** não registrar nome, empresa, e-mail nem telefone; usar código (P1, P2…) e cargo genérico; notas brutas ficam fora do repositório.
- **Por quê:** as perguntas pedem pessoas reais. Simulação não substitui aceite humano (`docs/GOVERNANCA_FECHAMENTO.md`).
- **Evidência:** `.github/CODEOWNERS:3`; proteção da `main` com 0 aprovação; `docs/GOVERNANCA_FECHAMENTO.md:18`; repositório público (`github_get_repo`).
- **Reversível?** Sim.
- **O que destrava (com nomes):** PF-69 = WF37/WF74/FE004/FE006/PC-32, PF-104, PF-105, FE015/FE050/CA050/CA070/CA093, PC-31 e PF-26 (via D20).
- **O que falta do dono:** segundo revisor no GitHub, quem faz a sessão de acessibilidade e aparelhos, quais compradores entrevistar e quem conduz, e quem revisa os runbooks.

### D22 — Planos antigos e prontidão

- **Veredito:** parcial.
- **Decisão final:** (1) Nenhum plano novo entra no ledger de 230 linhas; a fonte única do que falta é o backlog consolidado de 01/12/2026. (2) Os planos Fechamento e Carnegie ficam encerrados por consolidação, sem reescrever os arquivos. (3) Decisão e aceite: adm01-debug; execução: agentes. (4) Prontidão: o registro de cada release fica no **deployment do Environment `Production`** (R2), sem tag. A **janela de observação de 60 min** é um **job separado que só reporta**: consulta `/api/health` a cada 5 min, fora do grupo de concorrência do release; se falhar, marca a run e avisa, sem rollback automático. (5) Aceite editorial e prontidão assinada dependem de pessoa.
- **Por quê:** estender o ledger duplicaria o backlog. Um passo de 60 min dentro do job de deploy (limite de 20 min) seria morto, e dentro do grupo de concorrência seguraria qualquer hotfix por uma hora.
- **Evidência:** `scripts/validate-closure-ledger.mjs:67-75`; `docs/GOVERNANCA_FECHAMENTO.md:5`; `.github/workflows/release.yml:8-10` (`cancel-in-progress: false`), `:154` (`timeout-minutes: 20`).
- **Reversível?** Sim.
- **O que destrava:** PF-110 = WF97, FE002/FE005/FE100/CA100, FE098/FE096. PC-17/FE094/FE095 e CA004/CA015/CA031 seguem dependendo de pessoa.
- **O que falta do dono:** quem faz o aceite editorial e assina a prontidão, e quando.

### D26 — Contrato v1 de leads depreciado

- **Veredito:** decidido.
- **Decisão final:** a v1 fica depreciada a partir de 01/12/2026. Respostas v1 de `/api/quote-requests` e `/api/contact-requests` levam `Deprecation: @1796083200` e `Sunset: Mon, 01 Mar 2027 00:00:00 GMT` **só quando a versão for reconhecida como v1 com sucesso** (não no 400 de versão inválida). O log de uso da v1 passa para **depois** da checagem de origem, para só contar v1 de origem permitida. Desligamento só em PR própria depois de 01/03/2027, se não houver v1 de origem permitida em **4 amostragens semanais dos logs entre 01/02 e 01/03/2027**, registradas em `docs/CONTRATOS_API.md`. Se houver, o Sunset vai +90 dias.
- **Por quê:** o único cliente v1 possível é uma aba antiga; 90 dias cobrem com folga. Os cabeçalhos não mudam o corpo congelado. Hoje o log sai antes da checagem de origem, então qualquer robô contaria como v1, e os logs da Vercel não guardam 30 dias.
- **Evidência:** `src/lib/http.ts:101`; `api/_lib/contractVersion.ts:11-16`; `api/_lib/leadHandler.ts:106-114` (log em `:109`, origem em `:114`); `docs/CONTRATOS_API.md:48-52`. Datas conferidas: `@1796083200` = 2026-12-01T00:00:00Z; 01/03/2027 é segunda-feira.
- **Reversível?** Sim.
- **O que destrava:** E-044.

### D27 — Recibo da revogação no canônico

- **Veredito:** decidido.
- **Decisão final:** nada a aplicar; a revogação já está em produção no canônico. O PF-76 fecha com o recibo. O bloco "RECIBO 2026-12-01" em `docs/sql/canonical-principal/aplicado_etapa39_mcp_kv_vault.sql` traz as duas consultas: funções (anon e authenticated sem EXECUTE nas 4, nenhum segredo de 64 hex na definição) **e tabela** (`public.mcp_kv` com RLS ligado e anon/authenticated sem SELECT).
- **Por quê:** faltava só o recibo. Uma escrita nova no canônico seria regra 8 sem ganho de segurança. Sem a consulta da tabela, o recibo não provaria que o dado não é lido direto.
- **Evidência:** consultas somente leitura em 01/12/2026 (funções na análise; tabela conferida pelo revisor); `docs/sql/canonical-principal/aplicado_etapa39_mcp_kv_vault.sql:1-27`, `:106-111`; `docs/RUNBOOK_BANCO_PRINCIPAL.md:76-93`.
- **Reversível?** Sim (só docs).
- **O que destrava:** PF-76 fechado; limpa a parte `mcp_kv_get` da linha D11 de `docs/AUDITORIA_FUNCIONALIDADES_PENDENTES_20261011.md:300`.
- **O que falta do dono:** o dono do Promo Gifts rotaciona (ou confirma que não são sensíveis) os valores de `public.mcp_kv`.

### D28 — Rotina noturna na máquina do dono

- **Veredito:** recusado por risco.
- **Decisão final:** não instalar hooks Git locais nem o timer das 04:30 na máquina do dono. A linha de `docs/AUTOMACAO_LOCAL.md` passa a: "Noturno local: não exigido pelo repositório (decisão 01/12/2026, coerente com GR30); a CI cobre grafo e suítes. Estado na máquina do dono: NÃO VERIFICADO; conferir com `systemctl --user status repo-maintenance.timer`. Remover: `automation:uninstall-hooks`."
- **Por quê:** contraria a decisão GR30 de 15/09/2026 ("não instalar hooks Git locais"). Duas rotinas mexeriam no mesmo clone. A CI já cobre. Esta sessão é de nuvem e não vê a máquina do dono, então não pode afirmar que o timer não existe.
- **Evidência:** `docs/GOVERNANCA_FECHAMENTO.md` (linha GR30); `docs/AUTOMACAO_LOCAL.md:20-31`; `AGENTS.md` (seção "Onde fica o código nesta máquina").
- **Reversível?** Sim.
- **O que destrava:** NOVO-DOC-07/D13-timer-local fechado como "não adotado pelo repositório" (texto no L25).

---

## Bloco 5 — Banco e operador

### MG8 — Cliente vê os arquivos que enviou

- **Veredito:** decidido.
- **Decisão final:** o detalhe do orçamento no portal mostra os anexos que o próprio cliente enviou naquele pedido. Migration aditiva redefine `get_my_quote_request` com o corpo atual inteiro (inclusive o registro de leitura) e acrescenta a lista `assets`, **só de anexos verificados** (`verified_at is not null`), não vencidos e do próprio cliente. Download por link assinado de 60 s no bucket privado. Textos: "Arquivos enviados"; vazio: "Nenhum arquivo foi anexado a este pedido."; erro: "Não foi possível abrir o arquivo agora. Tente de novo em instantes."
- **Por quê:** o cliente envia logo e referência, mas não consegue rever o que mandou. Sem o filtro de verificado, uma reserva que nunca terminou o upload apareceria com um botão de download que falha.
- **Evidência:** `20261122110000_add_pii_read_audit.sql:117-170`; `20260922150000…sql:18-32`, `:132-152`, `:333-338`; `20261006134751…sql:30-36` (o vínculo não exige `verified_at`); `src/components/BriefingAssetUploader.tsx:70`, `:159`.
- **Reversível?** Sim.
- **O que destrava:** PF-124 (as duas entradas) e a seção visual do portal.
- **O que falta do dono:** aprovar o mockup da seção e o merge da migration (regra 8). pgTAP inclui anexo vinculado e não verificado, que não pode aparecer.

### MG9 — Back-office para pedidos de contato

- **Veredito:** decidido.
- **Decisão final:** funções do operador para contatos, no padrão dos orçamentos: listar (com filtro, busca, paginação e registro de leitura) e mudar status (transição validada, update condicionado ao status lido). O log comercial ganha a coluna `contact_request_id` (cascade), `quote_request_id` passa a aceitar nulo com regra "exatamente um dos dois", e a ação `contact_status_changed`. Na migration: **índice novo** `commercial_audit_log_contact_created_idx` em `(contact_request_id, created_at desc) where contact_request_id is not null`; `drop constraint if exists commercial_audit_log_action_check` (o nome que o Postgres gerou) antes de recriar a regra com os 4 valores; o pgTAP confere que o constraint antigo saiu (contagem em `pg_constraint`). Modelo a seguir: a versão vigente de `update_site_quote_status` (`20261122060000…sql:590`).
- **Por quê:** o contato entra e dispara alerta, mas não pode ser tratado. Sem índice, cada contato apagado varreria o log inteiro.
- **Evidência:** `20260916100000…sql:117-125`; `20261122030000…sql:63-71` (regra de ação sem nome), `:85-86` (único índice); `20261122060000…sql:590`; `20261122110000…sql:281`, `:323`.
- **Reversível?** Sim.
- **O que destrava:** CRIT-2-4, a aba "Contatos" e o ciclo do alerta comercial de contato (C1).
- **O que falta do dono:** mockup da aba e merge da PR (regra 8). O uso real depende do D3.

### MG10 — Não publicar proposta sem o PDF

- **Veredito:** decidido.
- **Decisão final:** `publish_site_quote_proposal` recusa a publicação quando o PDF não existe no Storage (`proposal_file_not_found`). A checagem entra **depois** da checagem de status ("pedido em curadoria") e antes de marcar versões anteriores como substituídas, para os erros de "não encontrado" e "status errado" continuarem saindo primeiro. Mensagem, em `src/lib/commercialBackofficeContract.ts` ao lado da de caminho inválido: "O arquivo da proposta não foi encontrado no armazenamento. Confira o caminho e envie o PDF antes de publicar."
- **Por quê:** o operador digita o caminho à mão. Um erro de digitação publica, mostra "Proposta disponível" ao cliente, e o download falha.
- **Evidência:** `20261122030000…sql:506-600`; `src/pages/BackofficePage.tsx:516`; `src/lib/commercialBackofficeContract.ts:488`, `:506`; `site-supabase/supabase/tests/database/commercial_backoffice_flow.test.sql:209-214`, `:285`, `:325`, `:358`.
- **Reversível?** Sim.
- **O que destrava:** D13-contratos-publish-pdf.
- **Implementação:** o pgTAP insere no Storage os três objetos `ccc/proposta-v1.pdf`, `-v2` e `-v3` antes das publicações que esperam sucesso, e acrescenta o caso de caminho válido sem objeto. Merge é regra 8.

### MG11 — Limite de envios por e-mail

- **Veredito:** parcial (o limite está decidido; a purga curta de 2 h apaga dado de produção e depende do OK do dono, seção 2a).
- **Decisão final:** além dos limites por IP (que ficam), um limite por e-mail: 10 orçamentos e 10 contatos por hora para o mesmo e-mail, de qualquer IP. A chave é um HMAC do e-mail; o e-mail em claro não é guardado. Mensagem: "Recebemos muitas solicitações deste e-mail na última hora. Aguarde um pouco antes de enviar outra." **Com o OK do dono, esses contadores são apagados 2 horas depois do último uso** (purga própria na mesma migration, sem mudar a regra geral de 30 dias), com pgTAP da purga de 2 h. Sem o OK, eles seguem a purga de 30 dias que já existe. Log sem dado pessoal `lead_rate_limited {kind, layer}` para medir o caso de rede compartilhada antes de afrouxar qualquer limite.
- **Por quê:** no orçamento, protege a caixa de terceiros, porque cada pedido manda e-mail de confirmação ao endereço informado. No contato, que não manda nada ao endereço informado, protege o alerta comercial contra spam. A janela útil é de 1 hora; guardar o HMAC por 30 dias contrariaria a minimização.
- **Evidência:** `20261001130320_preflight_lead_rate_limit.sql:60-73`; `20260911190000…sql:64` (purga genérica de 30 dias); `api/_lib/siteDatabase.ts:94-95`, `:166-200`; `api/_lib/leadHandler.ts:135`, `:140` (confirmação só no orçamento).
- **Reversível?** Sim.
- **O que destrava:** FE011.
- **O que falta do dono:** o merge (regra 8) e o OK de uma linha da purga de 2 h (seção 2a).

### C1 — Canal do alerta comercial

- **Veredito:** parcial.
- **Decisão final:** o alerta de orçamento, contato e ajuste sai por **e-mail interno pelo Resend**, caminho que o código já suporta: com `RESEND_API_KEY` e `SITE_EMAIL_FROM` presentes e **sem** `COMMERCIAL_TEAM_WEBHOOK_URL`, o destino é `COMMERCIAL_TEAM_ALERT_EMAIL` (padrão `adm01@promobrindes.com.br`). O webhook N8N/Bitrix fica opcional. Nada de criar fluxo N8N ou integração Bitrix.
- **Por quê:** reduz duas dependências a uma (Resend, que o C2 já exige) e não pede código. Hoje, sem destino, o lead fica na fila e ninguém é avisado.
- **Evidência:** `api/_lib/commercialTeamAlerts.ts:21`, `:26-32` (webhook tem prioridade), `:35-37`, `:48-56`, `:266-290`; `.env.example:90-99`.
- **Reversível?** Sim.
- **O que destrava:** PF-01b/PF-06/PF-16, PC-27/FE031/CA025 e a validação ponta a ponta.
- **O que falta do dono:** as credenciais do C2 e conferir, na tela de variáveis da Vercel, que `COMMERCIAL_TEAM_WEBHOOK_URL` e `COMMERCIAL_TEAM_WEBHOOK_TOKEN` não existem em Production (seção 1).

### C2 — E-mail transacional e WhatsApp

- **Veredito:** parcial.
- **Decisão final:** Resend: ativar (o código está pronto e destrava C1 e C3). WhatsApp Cloud API: continua desligado até o dono aprovar o custo por mensagem. O site já mostra "Indisponível no momento" quando o canal está desligado. O webhook de entrega do Resend é cadastrado junto; o do WhatsApp só quando o canal for aprovado.
- **Por quê:** o e-mail é o canal mínimo para o comprovante e para o alerta. O WhatsApp cobra por mensagem, e não há dado de custo nem de volume. NÃO VERIFICADO se o volume cabe no plano gratuito do Resend; se não couber, volta ao dono.
- **Evidência:** `api/notifications.ts:295-296`, `:338-347`, `:352-360`, `:391-398` (o WhatsApp só liga com token, número, template e versão da API juntos), `:637-639`; `.env.example:60-82`; `src/pages/PrivacyPage.tsx:22`.
- **Reversível?** Sim.
- **O que destrava:** PF-07/PF-08/PF-09 (e-mail), PC-25/FE037/FE038/CA082 (e-mail), C1 e C3. A parte WhatsApp (FE039, PF-09) segue bloqueada por custo.
- **O que falta do dono:** conta no Resend com o domínio verificado (SPF/DKIM), o endereço remetente e as variáveis da seção 1. Para WhatsApp, só se aprovar o custo: as seis variáveis `WHATSAPP_*` da seção 1.

### C3 — Alerta operacional por e-mail

- **Veredito:** parcial.
- **Decisão final:** sem `OPERATIONS_ALERT_WEBHOOK_URL`, o alerta operacional sai por e-mail pelo Resend, para `OPERATIONS_ALERT_EMAIL` ou, sem ela, para a caixa do alerta comercial. Só eventos de cron e de fila; o de catálogo fora do ar continua só por webhook (está no caminho da página de produto). Corpo só com evento, horário e contagens. Assunto: "[Promo Brindes] Alerta operacional: <evento>". O webhook, quando existir, tem prioridade.
  - **Ajustes da revisão:** (1) no máximo 1 e-mail por evento (e canal) por hora **entre instâncias**, pelo cabeçalho `Idempotency-Key: ops-<evento>[-<canal>]-<AAAAMMDDHH UTC>` no envio ao Resend; o limite em memória fica como camada extra. (2) O prazo do alerta sobe para 3 s **na constante que já existe** (`OPERATIONAL_ALERT_TIMEOUT_MS`), para o orçamento total de tempo ser recalculado; o teste de `maxDuration` continua passando (notifications 30 s; watchdog e alerta comercial 15 s). (3) Uma função `operationalAlertConfigured()` (webhook **ou** Resend + remetente) substitui as checagens que hoje só olham o webhook nos crons (`api/retention.ts:314`, `:322`; `api/commercial-alerts.ts:146`; `api/cron-watchdog.ts:71`, `:78`; `api/notifications.ts:614`, `:756`), para uma falha no envio do e-mail não passar em silêncio. `api/product-page.ts:39` fica como está (catálogo é só webhook).
- **Por quê:** hoje, sem a URL, falhas de cron e de fila passam em silêncio. Contratar Slack ou PagerDuty seria custo novo.
- **Evidência:** `api/_lib/operationalAlerts.ts:3`, `:5`, `:7-20`, `:22`, `:33`; `api/notifications.ts:26` (`TOTAL_TIME_BUDGET_MS`); `tests/api/maxDuration.test.ts:87`; `.env.example:84-88`.
- **Reversível?** Sim.
- **O que destrava:** PF-88-env e parte do PF-88.
- **O que falta do dono:** só o C2. Conferir que `OPERATIONS_ALERT_WEBHOOK_URL` não existe com o valor de exemplo. Opcional: `OPERATIONS_ALERT_EMAIL`.

### C4 — Troca para o JWT de serviço

- **Veredito:** recusado por risco (adiado).
- **Decisão final:** produção continua com `SITE_SUPABASE_SECRET_KEY`. A troca para `SITE_SUPABASE_SERVICE_JWT` só volta com duas condições: credencial substituta para o Storage (para a chave secreta sair da Vercel) e um guarda de validade no código (ler a expiração, alertar 14 dias antes pelo canal do C3 e recuar para a chave secreta se vencido).
- **Por quê:** o ganho é pequeno enquanto a chave secreta continua na mesma Vercel. O JWT vale no máximo 90 dias e a renovação é manual. Esquecida, todos os pedidos dariam erro.
- **Evidência:** `api/_lib/siteDatabase.ts:41-60`; `scripts/generate-site-api-jwt.mjs:15-16`, `:79-80`; `docs/RUNBOOK_SITE_API_CUTOVER.md` §3.2 e §5.
- **Reversível?** Sim.
- **O que destrava:** nada agora. PF-73 e PC-26/FE024 ficam adiados por risco, com a condição de retomada.

### C5 — Acesso de leitura à Vercel e ao Supabase isolado

- **Veredito:** bloqueado por dado externo.
- **Decisão final:** o token do conector Vercel funciona e vê a equipe `juca1`, mas a conta não tem acesso ao projeto (0 projetos listados; o projeto volta 404). Não é preciso token novo, só acesso da conta ao projeto. Supabase isolado: não há conector ligado a `xlzmclcjdncjfdrjxclt` (o conector "GESTÃO DE CLIENTES" aponta para outro projeto). O caminho preferido é o conector **pelo claude.ai** (Configurações → Conectores), porque a rede desta sessão bloqueia `mcp.supabase.com`, usado pelo plugin. Alternativa: usar o plugin e liberar `mcp.supabase.com` na rede do ambiente; o agente propõe essa mudança e ela só vale com a aprovação do dono na tela de aprovação. Pela Vercel, começar com Viewer; NÃO VERIFICADO se Viewer lista nomes de env e logs. Só pedir Developer se não bastar, depois de testar com o acesso concedido. Até lá, os 64 itens seguem NÃO VERIFICADO.
- **Por quê:** sem ler env e logs de produção não dá para confirmar C1, C2 e C3 nem "deploy confirmado". A correção do diagnóstico evita gerar e espalhar token novo sem necessidade.
- **Evidência:** chamadas desta sessão e da revisão: `list_teams` → `juca1` (`team_QyN41X0q8hrqhW80AwokbFLv`); `get_project`/`filter_project_envs` em `prj_LVKX7uhs1VhTjDDznD7KinvjgHXU` → 404; IDs em `.github/workflows/release.yml:156-157`; o conector "GESTÃO DE CLIENTES" responde por `pgxfvjmuubtbowutlide`; o plugin falhou com `ERR_PROXY_TUNNEL` para `mcp.supabase.com`.
- **Reversível?** Sim.
- **O que destrava:** NV-xxx (64 itens), a verificação pós-ativação de C1, C2 e C3, "deploy confirmado" pelo MCP, PF-7/8/9/88/73/CRIT-3-3.
- **O que falta do dono:** os dois acessos da seção 1 (Vercel → Members; claude.ai → Conectores).

---

## Bloco 6 — CI, segurança da cadeia e release (parte A)

### D23 — Checks, workflows desligados, segredos e e2e sem flags

- **Veredito:** parcial.
- **Decisão final:**
  1. **Checks obrigatórios novos:** "Analyze JavaScript and TypeScript", "CodeQL", "Review dependency changes" e "Contratos da automação local". O release passa a esperar 6 gates (os 4 atuais + "Analyze JavaScript and TypeScript" + "Contratos da automação local"). **Pré-requisito do "Contratos da automação local":** `automation-local.yml:18-20` usa `cancel-in-progress: true` incondicional, inclusive em push na `main`; os 4 gates atuais só cancelam em PR (`cancel-in-progress: ${{ github.event_name == 'pull_request' }}`, `quality.yml:8-10`, `database.yml:8-10`, `graphify.yml:8-10`, `codeql.yml:10-12`). Sem igualar isso (R10), dois merges seguidos cancelariam o run do SHA anterior, o release dele leria `cancelled`, falharia pela regra do R1 e abriria uma issue "Release quebrado" falsa. O check obrigatório e o gate do release só entram depois do R10 mergeado. O dependency-review fica **no escopo padrão (só dependências de produção)**, igual ao `npm audit --omit=dev` que já bloqueia. Dependência de desenvolvimento continua informativa, porque uma falha sem correção publicada (picomatch) já travou toda PR.
  2. **Workflows desligados:** antes de religar, registrar em `docs/agentes/github-ci.md` que ci-health, inventário semanal e stale-branches foram desligados em 16/11, durante o incidente de Actions, e religados por esta decisão. Religar ci-health e inventário (depois das labels do R5 e de um `workflow_dispatch` verde). Stale-branches só religa depois do R9.
  3. **Segredos órfãos:** apagar do GitHub `E2E_PADRAO_EMAIL`, `E2E_PADRAO_PASSWORD` e `RESEND_API_KEY` (sem consumidor). Quando o e2e de login real existir, recriar como segredo de Environment.
  4. **Auto-merge da Dependabot:** não ativar.
  5. **Canal de alerta:** issue no repositório com label (chega ao dono por e-mail e app do GitHub).
  6. **PAT fora do release:** o release lê o ledger direto pelo banco (ver R1).
  7. **e2e com flags desligadas:** uma rodada extra só em Chromium desktop de `smoke` e `journey`, sem as 3 flags; testes que dependem de flag ligada recebem a tag `@flags-on` e saem dessa rodada. O passo fica **depois** de "Record the performance budget evidence" e de "Reject production sourcemaps", como último passo antes do resumo, para não trocar o build que a medição de desempenho confere. Linha própria no resumo do job.
- **Por quê:** o repositório é público: Actions, CodeQL e dependency-review são gratuitos e já rodam verdes e rápidos. Segredo sem uso é risco puro. Merge feito com o token padrão não dispara o release, então o auto-merge exigiria uma credencial a mais. O caminho padrão, com as flags desligadas, hoje não tem e2e.
- **Evidência:** proteção da `main` com 4 contextos; `release.yml:53`; `dependency-review.yml:4`; os três workflows `disabled_manually` em 16/11; `stale-branches.yml:13-14`, `:24`; segredos sem consumidor (`git grep` em `.github`, `e2e` e `tests` = 0); `.env.example:62`; `quality.yml:36-46`; `playwright.config.ts:21`.
- **Reversível?** Sim, exceto a exclusão dos 3 segredos: o valor não volta, e recriar exige o valor original (que continua na Resend e com o dono). Por isso a confirmação de uma linha.
- **O que destrava:** R5, R1 (gates e PAT), R9, R11, WF20, WF47/WF71/WF40/PF-71/PF-101/NOVO-WF-04/D13-WF-segredos-orfaos/D13-scripts-workflows-desligados.
- **O que falta do dono:** aprovar as PRs de regra 8 (R5 e o passo de flags desligadas) e confirmar a exclusão dos 3 segredos.

### D24 — Hashes no graphify

- **Veredito:** decidido.
- **Decisão final:** (1) Regerar `requirements-graphify.txt` com hashes: `uv pip compile requirements-graphify.in --universal --python-version 3.11 --generate-hashes -o requirements-graphify.txt` (o mesmo comando vai no comentário de `requirements-graphify.in:2`). O leitor do hook usa duas expressões portáveis (funcionam no sed do macOS): `sed -n -e 's/^graphifyy==\([0-9][0-9.]*\).*$/\1/p' -e 's/^graphifyy\[sql\]==\([0-9][0-9.]*\).*$/\1/p' requirements-graphify.txt | head -n 1`, que deve devolver `0.9.105`. **O `-o` sobrescreve o cabeçalho manual de `requirements-graphify.txt:1-16`**, que hoje explica por que os hashes não foram aplicados e lembra de atualizar `graphifyVersion` em `.graphify.project.json`. Depois de gerar, recolocar o cabeçalho atualizado: o comando usado, a data, que os hashes foram aplicados por esta decisão e o lembrete do `graphifyVersion`. (2) Docs fora do grafo (só código). (3) Sem varredura de `graphify-out` antes do upload. (4) PF-106 atendido pelo check obrigatório que instala do zero.
- **Por quê:** com hashes, a instalação fica imune a troca de pacote no PyPI. **A proteção vale para o runner do check e para a máquina de quem roda o hook**; o segredo do banco não estava exposto ao graphify, que roda em outro job. Sem fixar o Python 3.11, o arquivo gerado numa máquina com 3.12 ou 3.13 poderia exigir versões que o CI (3.11) não instala.
- **Evidência:** `requirements-graphify.txt:1-16` (cabeçalho manual; `:4` lembra do `graphifyVersion`); `.claude/hooks/session-start.sh:73-80`; `.github/workflows/graphify.yml:38`; `.github/workflows/contexto.yml:120-163` (graphify no job `codigo`), `:148`, `:175`, `:236` (segredo do banco no job `banco`); `scripts/graphify.mjs:102`.
- **Reversível?** Sim.
- **O que destrava:** PF-106 = WF22/GR06/NOVO-GR-01; PF-107 e GR05/GR17/GR42 fecham como "não fazer".

### D25 — Reorganizar o CSS sem mudar a tela

- **Veredito:** decidido.
- **Decisão final:** uma PR de reorganização sem mudança visual, na Onda 3, só depois de mergeadas todas as PRs que mexem em `src/styles.css` (#308, #314 e o L14) e numa janela sem outra PR de CSS aberta. Regras: (1) os dois blocos `:root` viram um só **na posição do primeiro** (`:200`), com os valores do segundo nas variáveis repetidas e mantendo `--danger` e `--header-height`. Assim o `@media (max-width: 760px)` que troca a altura do cabeçalho no celular continua vencendo. (2) Os arquivos novos em `src/styles/` são **fatias contínuas** do arquivo atual, na mesma ordem, sem mover regra entre fatias; os nomes refletem o conteúdo predominante. (3) Nas regras duplicadas, remover só declarações que hoje já perdem. (4) Fora do escopo: CSS por rota, breakpoints em em/rem e a divisão de páginas grandes. (5) Prova: capturas antes e depois de 10 rotas em desktop e celular com diferença zero, **mais a comparação do estilo calculado de todos os elementos** dessas rotas (determinística), e o orçamento de bytes sem aumento.
- **Por quê:** com 3.925 linhas e dois blocos de tokens com valores diferentes, um agente pode editar o bloco que perde e achar que o fix não funciona. Unir o `:root` na posição do segundo bloco mudaria a altura do cabeçalho no celular.
- **Evidência:** `src/styles.css` com 3.925 linhas; `:root` em `:200` (com `--danger` e `--header-height: 76px`) e `:2077`; `@media (max-width: 760px) { :root { --header-height: 66px; } }` em `:1923-1924`; `.button` em `:322` e `:2124`; `.final-cta` em `:772` e `:2544`; `src/main.tsx:4`.
- **Reversível?** Sim.
- **O que destrava:** N-103 e PF-113 (= PF-113/D13-css). Depois dela, N-134 em PR própria.

### R1 — Release mais robusto

- **Veredito:** decidido.
- **Decisão final:** PR em `release.yml`, depois da #309:
  1. **Checagem antecipada**, antes da espera dos gates: `SITE_SUPABASE_DB_URL` não vazio, com o ref `xlzmclcjdncjfdrjxclt` e sem o canônico; existência do token da Vercel **sem expor o valor** ao job (`HAS_VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN != '' }}`); e `command -v psql && psql --version`. Se faltar o psql, falha ali com a correção (`sudo apt-get install -y postgresql-client`).
  2. **Leitura dos gates** com paginação e filtro pelo app da proteção (`15368`). **Mesma regra da proteção de branch:** sucesso, neutro e pulado aprovam (neutro e pulado com aviso); falham failure, cancelled, timed_out, action_required e stale. Gates: os 4 atuais + "Analyze JavaScript and TypeScript" + "Contratos da automação local". O último só entra na lista depois do R10 mergeado (concorrência que não cancela em push na `main`; ver D23-1).
  3. **Ledger pelo banco:** `psql "$SITE_SUPABASE_DB_URL"` em `supabase_migrations.schema_migrations`, com 5 tentativas em backoff e o erro real no log. O `SUPABASE_ACCESS_TOKEN` sai do release. Na mesma PR: o comentário de segredos do `.env.example` (bloco da #309) passa a citar só o inventário semanal, e `docs/RUNBOOK_RELEASE.md` e `docs/RUNBOOK_ROTACAO_SEGREDOS.md` são ajustados (`npm run test:env-example`).
  4. `LC_ALL: C` no job de verificação.
  5. Prazos por passo (gates 45, migrations 10, ledger 5, build 15, cada smoke 5 min).
  6. Job de falha que abre (ou comenta) a issue "Release quebrado — <sha7>" com label `release`.
  7. **Tag de release (PF-99): recusada.** O registro por SHA fica no deployment do Environment `Production` do R2 (Settings → Environments mostra SHA, data e run). Se o dono quiser tag mesmo assim, ela é criada só pela API, num job isolado sem checkout.
  - **Recusados:** trocar o polling por `workflow_run`, inputs de ref e de pular gates, e trocar os IDs literais da Vercel por variáveis.
- **Por quê:** hoje uma credencial ausente só aparece depois de até 40 min de espera. Tratar neutro e pulado como falha travaria todo release quando o CodeQL for pulado. A tag daria permissão de escrita ao workflow mais sensível do repositório e duplicaria o registro do R2.
- **Evidência:** `.github/workflows/release.yml:3-6`, `:16-19`, `:43`, `:44-46`, `:53-76`, `:81`, `:110-127`, `:156-158`; `.github/workflows/codeql.yml:32` (o job pode ser pulado); proteção com app `15368`. NÃO VERIFICADO: psql na imagem `ubuntu-24.04` (o passo 1 confere).
- **Reversível?** Sim.
- **O que destrava:** WF02, WF13/WF14/FE082, WF15/PF-71 (release), WF16, WF65/WF66, WF72, D13-WF-release-robustez; PF-99/NOVO-FE-18 fecha pelo deployment do R2. Fecham como "não fazer": WF12/PF-96 (parte `workflow_run`), WF08 e D13-WF-vars-vercel.
- **O que falta do dono:** aprovar o merge (regra 8).

### R2 — Segredos em Environment restrito à `main`

- **Veredito:** parcial.
- **Decisão final:** duas etapas.
  - **Etapa 1 (agente):** `environment: Production` **só no release** (`verify-db` e `deploy-vercel`, com `deployments: write` só no deploy). É ele que passa a registrar cada deploy por SHA. Um segundo Environment, **só de automação** (nome sugerido `automacao-main`), com a mesma política de branch `main`, para o job `banco` do contexto, o production-drift, o inventário e os vigias novos (R8-b, R9-a). Cada um vê só o segredo que usa. Política de branch: só `main`; **sem revisor obrigatório e sem espera**, para o release e os agendados continuarem automáticos. Se a sintaxe `environment: { name, deployment: false }` estiver disponível (NÃO VERIFICADO na doc do GitHub), ela também evita registrar deployment para os agendados.
  - **Etapa 2 (dono e agente):** o dono cola os valores nos Environments (seção 2). **Pré-requisito: R1 mergeado.** O `verify-db` do release ainda lê `SUPABASE_ACCESS_TOKEN` (`release.yml:110`) e só deixa de ler com o R1-3; se o R2 entrar antes, esse segredo também vai no `Production`, senão o primeiro release depois da limpeza falha na conferência do ledger. Depois de um release verde **já sem `SUPABASE_ACCESS_TOKEN`**, lendo do Environment, o agente confere com `git grep -n 'secrets\.' .github/workflows` que todo segredo lido por job com `environment:` está naquele Environment e que nenhum job sem `environment:` depende da cópia a apagar; só então apaga as cópias do nível do repositório, com confirmação de uma linha.
- **Por quê:** hoje qualquer PR aberta de uma branch deste repositório roda workflow com todos os segredos, e vários agentes abrem branches. Pôr o contexto (de hora em hora) no Environment `Production` criaria mais de 24 "deploys" por dia, soterrando o registro do release, e daria a cada automação segredos que ela não usa.
- **Evidência:** Environments `Production`, `Preview` e `copilot` sem regras; `git grep '^\s*environment:' .github/workflows` = 0; consumidores: `release.yml:81`, `:110`, `:171`+, `contexto.yml:49` (cron horário), `:236`, `inventario-estado-semanal.yml:67`, `production-drift.yml:31`.
- **Reversível?** Sim.
- **O que destrava:** PF-68 = WF38/WF39/WF84/FE009 = PF-68/D13-WF-environments; reduz o R11; pré-requisito de R3, R8-b e R9-a.
- **O que falta do dono:** aprovar a PR e a mudança de settings (regra 8) e colar os segredos nos Environments.

### R3 — Endurecer os workflows

- **Veredito:** decidido.
- **Decisão final:** PR depois da #309 e do R2: (1) `persist-credentials: false` em todo checkout que ainda não tem. (2) `permissions: {}` no topo e permissões por job nos workflows com escrita ou segredo. (3) `npm audit signatures` depois do `npm ci` no release e no graphify. (4) SBOM CycloneDX com `npm sbom` no deploy, anexado ao artefato do release. (5) dependency-review: **`fail-on-scopes` fica no padrão (só produção)**; só move `pull-requests: write` do topo para o job. (6) **Análise de workflows pelo CodeQL**, que já roda: `languages: javascript-typescript, actions` no init de `codeql.yml` (o `build-mode: none` serve às duas), mantendo o nome do job para não mudar o check obrigatório. O zizmor não entra (binário novo); só volta se o CodeQL deixar passar uma classe concreta de achado. **Recusados:** harden-runner, gitleaks agendado, tirar o `fetch-depth: 0` e corepack.
- **Por quê:** reduz o que um pacote ou action comprometido consegue fazer, sem dependência nova nem custo. Exigir dependência de desenvolvimento no check obrigatório reabriria o travamento do picomatch.
- **Evidência:** `stale-branches.yml:13-14`, `:24`; `quality.yml:26`, `:29`, `:36-46`, `:51-53`; `release.yml:196`; `graphify.yml:45-48`; `dependency-review.yml:10-12`, `:26-29`; `codeql.yml:43-44`; `ci-health.yml:87-91`; secret scanning e push protection ligados.
- **Reversível?** Sim.
- **O que destrava:** PF-74, WF43, WF44, WF48, WF49/FE086b, WF30, WF35/WF36 (pelo CodeQL), D13-WF-hardening. Fecham como "não fazer": harden-runner (PF-74), WF50/WF59 e WF52.
- **O que falta do dono:** aprovar o merge (regra 8), depois de decidida a #309.

### R4 — Dependabot com espera e majors agrupados

- **Veredito:** decidido.
- **Decisão final:** PR em `.github/dependabot.yml`: (1) `cooldown` nas 3 entradas (`default-days: 7`, `semver-major-days: 30`, `semver-minor-days: 7`, `semver-patch-days: 3`). (2) **Majors não são ignorados:** cada ecossistema agrupa os majors numa PR só (`groups` com `update-types: [major]`), e o agente que tria aplica a regra "bump major só se indispensável — avise na PR". (3) `ignore` só para `graphifyy` (pin homologado). (4) A entrada de github-actions passa a `directories: ['/', '/.github/actions/*']`.
- **Por quê:** o cooldown evita pegar versão recém-publicada e comprometida. Não foi verificado se um `ignore` amplo de major também bloqueia as atualizações de segurança; se bloquear, uma falha corrigida só em major deixaria de virar PR. Agrupar resolve a fila sem esse risco.
- **Evidência:** `.github/dependabot.yml:1-40`; `docs/GRAPHIFY.md:13`; `requirements-graphify.txt:4`; `.github/actions/setup-node-project/action.yml`.
- **Reversível?** Sim.
- **O que destrava:** WF45/PC-09/FE086/NOVO-WF-03.
- **O que falta do dono:** aprovar o merge (regra 8).

### R5 — Labels, merge só por squash e checks com nome fixo

- **Veredito:** decidido.
- **Decisão final:** (1) Criar as labels `ci-health`, `priority:high`, `inventario`, `ci` e `release`. (2) Merge só por squash e histórico linear. (3) Checks obrigatórios do D23. (4) `name: validate` e `name: cross-browser` explícitos em `quality.yml`. (5) O `paths-ignore` do CodeQL vai para dentro de `config:`, e **o comentário de `codeql.yml:46-49` é reescrito** para dizer que o init não tem input `paths-ignore` e que a exclusão só vale dentro de `config:`. Só se declara o WF29 fechado depois de ver o alerta #1 como "fixed" na análise do novo SHA da `main`. (6) Ruleset: não migrar.
- **Por quê:** o AGENTS.md já manda squash. O nome explícito protege os contextos obrigatórios. O comentário atual diz o contrário da correção e levaria o próximo agente a desfazê-la.
- **Evidência:** settings do repositório (merge commit e rebase ligados; histórico linear desligado); `quality.yml:20`, `:147`; `codeql.yml:44-53`; labels inexistentes usadas em `ci-health.yml:105`, `:113` e `inventario-estado-semanal.yml:105`; alerta #1 em `docs/audits/closure-review-20260912/notifications.mjs:54`.
- **Reversível?** Sim.
- **O que destrava:** WF75/WF78/WF79/FE007, PF-70, WF80, WF83 = D13-WF-labels, WF29; habilita o D23.
- **O que falta do dono:** aprovar o merge e a mudança de settings (regra 8).

---

## Bloco 7 — CI (parte B)

### PR #309 — Endurecimento e velocidade da CI

- **Veredito:** decidido (merge pelo agente, pela exceção registrada no topo).
- **Decisão final:** mergear em squash. Sequência: (1) a #313 já entrou (`9e8f643`); (2) atualizar a #309 sobre a `main` e resolver a linha `check` do `package.json` com a versão curta da #313 e `npm run test` trocado por `npm run test:coverage`; (3) refazer o `merge-tree` (tem de sair 0) e esperar **todos os checks rodarem de novo e ficarem verdes sobre o novo head**, citando esse SHA e o da `main` (`7b724e1` ou mais nova); os checks verdes de hoje são sobre a base antiga `37109fa` e não contam; (4) pôr no corpo da PR **a citação literal da delegação do dono** (a da seção "Fonte da delegação", com a data 01/12/2026 01:30 UTC e o link da sessão), como justificativa da exceção à regra 8 (a PR toca `.env.example`, `release.yml`, `quality.yml` e `workflows-lint.yml`), e o critério da tabela "Exceções"; (5) tirar do draft e tirar "[aguarda dono]" do título; (6) squash-merge e apagar a branch; (7) acompanhar o release desse merge e comentar na PR o resultado do smoke (linha "Smoke aprovado … ficha /produto/…"). Se o release falhar por causa da PR, revert em branch `fix:` na mesma sessão.
  - **Procedimento novo, registrado em `docs/RUNBOOK_RELEASE.md`:** se o release falhar só em "nenhuma ficha de produto listada", o primeiro diagnóstico é o catálogo canônico (`docs/RUNBOOK_BANCO_PRINCIPAL.md`), não o revert da #309. O release aplica as migrations antes do smoke, então um catálogo vazio deixa o banco à frente do código até o catálogo voltar.
- **Por quê:** a mudança endurece e acelera a CI sem tocar segredo, permissão nem nome de check obrigatório, e sem trocar pin existente; o único pin novo é a soma SHA-256 do `actionlint` (`workflows-lint.yml`), que só endurece o download.
- **Evidência:** `gh api pulls/309` (head `56516df`, base `37109fa`); `git merge-tree --write-tree origin/main origin/claude/infra-ci-bloco9-261201-0437` em `7b724e1`: exit 1, `CONFLICT (content): Merge conflict in package.json` (a #313, já mergeada, reescreveu a linha `check`); o diff da #309 acrescenta `ACTIONLINT_SHA256` em `workflows-lint.yml`; `release.yml:79-107` (migrations) antes de `:221` (smoke do candidato).
- **Reversível?** Sim (revert).
- **O que destrava:** L23, E-178..E-183; libera `quality.yml` para R3, R6 e R7.

### R6 — CI mais rápida

- **Veredito:** decidido.
- **Decisão final:** PR de regra 8, depois da #309. (a) O cross-browser deixa de esperar o validate (os dois rodam em paralelo), **como experimento medido**: o R7 mede também o tempo de espera na fila de jobs; se o p50 de espera dos gates subir mais que o ganho de caminho crítico em 1 semana, o `needs: validate` volta. (b) Ficam 2 builds de propósito. (c) Sem atalho para PR só de docs (daria falso verde). (d) Sharding: só se o p95 do validate passar de 10 min; aí com um job agregador chamado exatamente `validate`. (e) `supabase start -x` excluindo studio, imgproxy, logflare, vector, edge-runtime, realtime e supavisor; **o serviço de e-mail local só entra no `-x` se o nome aceito pelo CLI 2.115.0 for confirmado**. `config.toml` não muda. A PR só mergeia depois de ver "Migrations and pgTAP" verde no próprio run, com o log mostrando os containers excluídos. (f) Sem troca para `supabase/setup-cli`. (g) `concurrency` em ci-health, dependency-review, secrets-rotation-reminder e stale-branches. (h) Retenção de artefatos 7 dias em PR e 30 na `main` (release segue com 90). (i) O graphify lê `ciArtifactRetentionDays` do `.graphify.project.json`. (j) Sem cache do grafo. (k) E-045 vai para o R7.
- **Por quê:** com ~20 PRs na fila e `strict`, o tempo de parede por PR é o gargalo. Mas a conta já bateu no limite de jobs simultâneos (motivo da #140), e sem o `needs` o cross-browser roda mesmo quando o validate já reprovou; por isso o ganho é medido, não presumido. Um nome inválido no `-x` derrubaria um check obrigatório em todas as PRs.
- **Evidência:** `quality.yml:145`, `:147-148`, `:191`; `database.yml:36`, `:38`, `:80`; `graphify.yml:80`; `site-supabase/supabase/config.toml:23`, `:27`; PR #140 ("chore: contexto agendado de 10 min para 1x/hora", 14/11/2026: "aliviar a fila de jobs simultâneos").
- **Reversível?** Sim.
- **O que destrava:** fila de PRs mais rápida; terreno para o R7 e para o gatilho de sharding.

### R7 — Resumos e saúde da CI

- **Veredito:** decidido.
- **Decisão final:** PR de regra 8, **depois do R6 e da #324** (as duas mexem em `playwright.config.ts`). (a) Resumo por passo no `$GITHUB_STEP_SUMMARY` dos workflows que decidem algo, e relatório do Playwright (totais, falhas e flaky) em validate e cross-browser. (b) Tabela de cobertura de `api/*.ts`. (c) Cada drift do banco vira `.patch` dentro do artefato. (d) Graphify sem wrapper na base: relatório diz "comparação pulada" e segue verde. (e) **Delta de cobertura informativo num job separado e pequeno, `coverage-delta`**, com `needs: validate`, `if: always()`, permissões só `contents: read` e `actions: read` e **sem checkout do código da PR**. O validate continua só com `contents: read`. (f) O ci-health passa a medir por gate (30 últimos runs de push de quality, database, graphify e release), com taxa de falha, p50 e p95 de duração **e o tempo de espera na fila** (exigido pelo R6). A issue abre só acima de 30% de falha por gate. Antes de religar, a linha de registro em `docs/agentes/github-ci.md` (ver D23); religa depois da PR mergeada e de um `workflow_dispatch` verde. (g) Gerador de docs dos workflows: recusado.
- **Por quê:** o dono não lê log de CI. Dar permissão de ler artefatos ao job que roda código não revisado ampliaria o token sem necessidade.
- **Evidência:** `database.yml:49-72`, `:78`; `graphify.yml:64-66`; `ci-health.yml:36-37`; `vite.config.ts:54`; workflows desligados em 16/11 (`13-varreduras-codigo-29-11.md:89`).
- **Reversível?** Sim.
- **O que destrava:** o gatilho medido do sharding (R6-d), a métrica real de saúde da CI, o item 087, PF-97/CRIT-4-7 e E-045.

### R8 — Banco na CI sem segredo em PR

- **Veredito:** decidido.
- **Decisão final:** duas PRs de regra 8.
  - **(a) Ordem das migrations na PR**, em `database.yml`, só em `pull_request`. Camada 1, sem segredo: busca só o SHA da base (`git fetch --depth=1 origin <base.sha>`) e lista as migrations da base com `git ls-tree`; migration nova com versão menor ou igual à maior da base reprova e aponta `docs/RUNBOOK_RECONCILIACAO_LEDGER.md`. Camada 2, **falhando aberto**: lê o ledger de produção publicado na branch `contexto`; erro de fetch, arquivo ausente ou nenhuma versão lida viram aviso e o passo segue verde. Só reprova "versão nova ≤ máximo aplicado em produção". Os três casos têm teste.
  - **(b) Vigia diário `database-drift.yml`** (05:37 UTC, só na `main`, com `workflow_dispatch`, sem gatilho de PR). Job 1: Security e Performance Advisor da Supabase; achado ERROR ou WARN abre ou atualiza uma issue. Job 2: compara grants e policies de um banco local com as migrations da `main` contra os de produção. **No primeiro mês ele só escreve o diff no resumo e no artefato.** Issue só depois de existir uma lista de diferenças aceitas (`scripts/database-drift-allowlist.json`, revisada a partir dos 3 primeiros dispatches); daí em diante só diferença fora da lista vira issue. Os jobs declaram o Environment de automação do R2 (pré-requisito).
- **Por quê:** pôr segredo de produção em job de PR amplia a exposição. O checkout atual é raso e o workflow também roda em push, então a comparação ingênua com a base falharia. As diferenças de privilégios entre o Supabase local e o hospedado abririam uma issue no primeiro dia e a manteriam aberta para sempre.
- **Evidência:** `database.yml:4-6` (pull_request e push), `:25-27` (checkout sem `fetch-depth`), `:31-32`; `release.yml:108-137`; `scripts/supabase_snapshot/snapshot.py:917`. NÃO VERIFICADO: estabilidade dos endpoints de advisors e se `db diff` cobre grants (o primeiro `workflow_dispatch` é o aceite).
- **Reversível?** Sim.
- **O que destrava:** PF-78, PC-03/PC-04/FE021/FE092 e WF90/FE085.

### R9 — Vigias agendados

- **Veredito:** decidido.
- **Decisão final:** PR de regra 8, tudo por issue do GitHub.
  - **(a) Vigia externo dos crons** (`cron-external-check.yml`, de hora em hora no minuto 41, só na `main`, Environment de automação do R2): lê `check_cron_heartbeats()` pelo banco e considera problema **`is_late` ou status `late`/`failing`**, citando o status na issue. Abre "Crons do site atrasados", comenta só quando o conjunto muda e fecha sozinho quando normaliza.
  - **(b) Revisão mensal do banco** (dia 1, 09:23 de Brasília): issue com checklist do runbook, com dedupe. No runbook, **acrescenta-se uma linha nova no Histórico** com a data atual ("Lembrete recorrente criado: monthly-database-review.yml"), sem editar a linha de 22/11.
  - **(c) Stale-branches vira "Branches e refs órfãs (semanal)":** permissões só de leitura e issues, `persist-credentials: false`, `fetch-depth: 0`. Sem fetch manual de refs (o script já busca). O script roda com a saída e o código de retorno capturados (`node scripts/check-orphan-refs.mjs > orfaos.txt; rc=$?`), para a issue ser montada com qualquer resultado. Lista branches sem commit há mais de 60 dias e sem PR aberta. Uma issue só, atualizada toda semana. **Nunca apaga branch nem ref.** Religar depois do merge.
- **Por quê:** os sinais existem, mas ninguém olha. Um cron que falha toda vez não fica "atrasado", então só olhar o atraso deixaria passar justamente esse caso. O script sai com código de erro quando acha órfão, o que derrubaria o passo antes da issue.
- **Evidência:** `vercel.json:7-10`; `20261122040000…sql:124-126` (`late` e `failing`); `api/_lib/cronHeartbeats.ts:5`; `scripts/check-orphan-refs.mjs:19`, `:73` (fetch próprio), `:96` (`exitCode = 1`); `stale-branches.yml:13-14`, `:24`, `:26-36`; `docs/RUNBOOK_REVISAO_MENSAL_BANCO.md:155-160`.
- **Reversível?** Sim.
- **O que destrava:** PF-87, PF-90/NOVO-RB-06, CRIT-4-3, WF93/WF94/PC-19 e o item 090.

### R10 — automation-local no padrão

- **Veredito:** decidido.
- **Decisão final:** `runs-on: ubuntu-24.04`, `node-version: 24.15.0` e `defaults: run: shell: bash` em `automation-local.yml`, e `cancel-in-progress: ${{ github.event_name == 'pull_request' }}` no lugar do `true` de `:20`, igual aos 4 gates atuais. Sem trocar pelo composite (ele roda `npm ci`, que este job não precisa). **Tem de estar mergeado antes** de o check virar obrigatório (D23-1) e gate do release (R1-2).
- **Por quê:** runner e Node flutuantes mudam o comportamento do check sem commit.
- **Evidência:** `automation-local.yml:18-20` (cancela também em push na `main`), `:25`, `:35`; os outros 14 workflows têm `defaults`; `quality.yml:8-10` (cancela só em PR).
- **Reversível?** Sim.
- **O que destrava:** WF03/WF54/NOVO-WF-01/D13-WF-padrao; é pré-requisito do gate "Contratos da automação local" (D23-1, R1-2). Pode ir na PR do R6 se ela entrar antes do R1; senão, PR própria.

### R11 — Lembrete de rotação completo

- **Veredito:** parcial.
- **Decisão final:** PR de regra 8, depois da #323. O checklist do `secrets-rotation-reminder.yml` passa a citar todos os segredos, só pelo nome e com o lugar onde se rotaciona: GitHub (`VERCEL_TOKEN`, `SUPABASE_ACCESS_TOKEN`, `SITE_SUPABASE_DB_URL`) e Vercel (`CRON_SECRET`, `SITE_REQUEST_HASH_SALT` com o aviso de que zera os contadores, `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, `SITE_SUPABASE_SECRET_KEY`/`SITE_SUPABASE_SERVICE_JWT`, `COMMERCIAL_TEAM_WEBHOOK_TOKEN`, `OPERATIONS_ALERT_WEBHOOK_TOKEN` e as URLs de webhook só se carregarem credencial). Ficam fora os que não são segredo. **Dedupe:** com issue aberta, comenta "Novo trimestre começou; a rotação anterior segue pendente" **e atualiza o título** para "🔑 Rotação trimestral de segredos — Q<n>/<ano> (pendente desde Q4/2026)". **Guarda:** teste que reprova quando um segredo dos workflows ou do runbook falta no lembrete, **ignorando `GITHUB_TOKEN`** (não é rotacionável; exclusão comentada no teste).
- **Por quê:** hoje o lembrete cobre 2 de ~15 segredos e empilha uma issue por trimestre. A rotação em si invalida credenciais de produção e exige acesso às contas do dono.
- **Evidência:** `secrets-rotation-reminder.yml:28`, `:37-38`; issue #80 aberta desde 01/10/2026; `docs/RUNBOOK_ROTACAO_SEGREDOS.md:19-41`; `secrets.GITHUB_TOKEN` usado 3 vezes nos workflows.
- **Reversível?** Sim.
- **O que destrava:** PF-72, WF41/NOVO-WF-02 e o fechamento honesto da #80.
- **O que falta do dono:** dizer se a rotação do Q4/2026 foi feita (data e quais) ou fazê-la nos painéis. A #80 não é fechada sem essa resposta.

### R12 — Teto de CLS e LCP no e2e

- **Veredito:** decidido.
- **Decisão final:** sem Lighthouse CI (dependência nova). Spec novo `e2e/web-vitals.spec.ts`, só em Chromium (desktop e celular), em `/`, `/catalogo` e uma ficha. Os mocks de catálogo que hoje estão repetidos dentro dos specs vão para `e2e/support/catalog-mocks.ts` e são reaproveitados nos 3 specs (não se cria fixture nova em `tests/`). Medição por `PerformanceObserver`. Tetos: CLS ≤ 0,1 e LCP ≤ 2.500 ms por página (limites "bom" do Google). INP não entra. O spec roda com `retries: 0` (medição não passa por nova tentativa). Antes de ligar o teto, medir com a suíte inteira no CI por ~10 runs e anotar os valores na PR, mantendo os tetos.
- **Por quê:** impede regressão de CLS e LCP sem custo novo. Com nova tentativa, um teto estourado de vez em quando passaria como "flaky" e esconderia regressão real.
- **Evidência:** `tests/fixtures` só tem `api/` e `app-shell.html`; mocks em `e2e/product-detail.spec.ts:20-21` e `e2e/journey.spec.ts:56-60`; `playwright.config.ts:8-11`, `:28-33`; `package.json:27`.
- **Reversível?** Sim.
- **O que destrava:** N-100, E-127, WF88/FE068 e PF-98 (parte Lighthouse fecha como "não fazer").
- **Observação:** PR só de teste, mergeável pela regra 7.

### R13 — Contexto: textos dizem "de hora em hora"

- **Veredito:** decidido.
- **Decisão final:** manter o cron horário (`'7 * * * *'`) e corrigir nome e textos. Novo nome: "Contexto para agentes de IA (a cada hora)". Texto publicado (`contexto.yml:386`, `scripts/supabase_snapshot/snapshot.py:1866` e os READMEs): **"a cada push em main que altere código, banco, configuração, workflows, os scripts do contexto ou as regras manuais (`docs/contexto/regras/manual/`), e de hora em hora (minuto 7)"**. O comentário `gatilho:` do topo do `contexto.yml` (hoje "a cada 10 min") é corrigido junto. Conferir se a #323 usa a mesma frase em `AGENTS.md` e `docs/agentes/contexto-agentes.md`, para os textos não divergirem.
- **Por quê:** a #140 reduziu de 10 min para 1 vez por hora para aliviar a fila de jobs simultâneos da conta. O push na `main` continua regenerando na hora quando toca `src/`, `api/`, `shared/`, `site-supabase/`, as três pastas de scripts do contexto (`scripts/ai-context/`, `scripts/regras_negocio/`, `scripts/supabase_snapshot/`), `docs/contexto/regras/manual/`, `.github/workflows/`, `.env.example`, `package.json`, `tsconfig*.json` ou `ai-context.config.json`. Push só em outras pastas de `docs/` ou em outros scripts não regenera; o texto lista as categorias para não prometer mais nem menos.
- **Evidência (em `61811dc`):** `.github/workflows/contexto.yml:2` (comentário `gatilho:`), `:11` (nome), `:31-47` (push com filtro de caminhos), `:49` (`'7 * * * *'`); PR #140 (14/11/2026), que trocou 10 min por 1x/hora.
- **Reversível?** Sim.
- **O que destrava:** CRIT-4-6 (workflow), fechando junto com NOVO-DOC-01/CRIT-4-6 (docs) da #323.

---

## Objeções da revisão aceitas só em parte (com o motivo)

Das 83 objeções, 80 foram aceitas como vieram. Nas 3 abaixo, uma parte foi recusada. Na 1ª versão deste registro, partes de 7 objeções aceitas por inteiro tinham ficado de fora; a revisão da PR #330 apontou e elas voltaram às decisões: D1-1 (anotar "adotada por delegação" no `docs/GUIA_DE_VOZ.md`), D3-1 (testes do `tests/site-operator.node.mjs`), D14-3 (teste da origem do `robots.txt` em `tests/api/site-page.test.ts`), D16-2 (teste do item salvo com a 2ª variante), MG9 (pgTAP do constraint antigo), MG11 (pgTAP da purga de 2 h, agora dependente do OK do dono) e C5 (alternativa pelo plugin com `mcp.supabase.com` liberado pelo dono).

| Id | O que foi aceito | O que foi recusado e por quê |
| --- | --- | --- |
| D3 (2ª objeção) | Tirar o plano B pela CI; em produção, só verificação passiva; ensaio em produção só a pedido do dono, com pedido marcado como `spam` | **Ensaio no "projeto Supabase de Preview"**: esse projeto não existe. `docs/RUNBOOK_PREVIEW_ISOLADO.md:7` exige uma branch Supabase própria, e o D19 recusou o projeto de preview (PF-89) por custo recorrente. Criá-lo violaria a trava de custo. O ciclo de status já é exercitado no pgTAP local (`commercial_backoffice_flow.test.sql`) |
| D29 (1ª objeção) | Tirar o parágrafo de incerteza de `QuotePage.tsx:747`; o parágrafo normal vira só o link de WhatsApp; incerteza por `isUncertain(code, status)`; frase extra do contato só sem canal no texto | **"O {salvo} sai dos textos de A e fica só no parágrafo fixo"**: contradiz o item anterior da mesma objeção (o parágrafo fixo deixa de dizer que a seleção continua salva). Ficou um lugar só: o {salvo} continua nos textos de erro, e o parágrafo fixo é só o link |
| R8 (3ª objeção) | R2 como pré-requisito de R8-b e R9-a; Environment só com política de branch `main`, sem revisor obrigatório | **`environment: production` nos vigias**: contradiz a objeção ao R2, também aceita, que tira as automações do Environment `Production` para não poluir o registro de deploy nem dar a elas segredos que não usam. Os vigias usam o Environment de automação |

Outras escolhas entre alternativas oferecidas pelo revisor: em D1, a imagem social fica como pendência declarada, sem ser regerada nesta etapa; em D13, CRIT-1-5 fecha sem mudar código, em vez de trocar o parágrafo.

Duas objeções se apoiam em leitura ao vivo do canônico feita pelo revisor e não foram reconferidas neste registro: D16-1 (a view do site depende da legada) e D27 (RLS e grants da tabela `mcp_kv`). Foram aceitas porque deixam a decisão mais conservadora, e as duas estão anotadas na evidência.
