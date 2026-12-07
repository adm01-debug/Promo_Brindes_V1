# Plano de navegação e fluidez em 200 etapas — Promo Brindes V1

Data: 22/11/2026. Base: `main` em `18eebb5704943b58c162630bb9a18a6c0e805948`. Autoria: auditoria de produto e design conduzida nesta sessão.
Estado: **em execução.** Parte das etapas entrou na `main` desde 22/11/2026.
**Quais, e com que evidência, está em `docs/INDICE_EXECUCAO_PLANOS_20261122.md`** —
gerado por `npm run planos:indice`, não mantido à mão. O placar do anexo 12 da
auditoria de 20/11 (`docs/audits/planejado-x-implementado-20261120/12-plano-navegacao-200-etapas.md`)
está congelado em 29/11 e não deve ser lido como estado atual.

Documento irmão: `docs/PLANO_CORRECOES_190_ETAPAS_20261122.md` (correções técnicas). Quando as duas tratam do mesmo ponto, a referência cruzada está na etapa.

## Método, e o que esta auditoria não fez

Cada dimensão foi auditada por um agente independente que leu o código-fonte e precisou provar cada achado com arquivo, linha e trecho literal. Depois, **155 achados passaram por um verificador que tentou refutar cada um: três caíram** e estão corrigidos no texto das etapas, em negrito (N-044, N-081 e N-094). Na auditoria técnica paralela, **outros dois achados caíram e também foram corrigidos aqui**: o login já permite reenviar o acesso (a etapa N-144 foi reescrita para tratar o que realmente falta, que é a visibilidade do reenvio) e o cliente HTTP já trata as mensagens de erro de transporte. Nove achados foram verificados por leitura direta nesta sessão, entre eles os botões sem estilo do back-office (N-101), o menu de celular sem rolagem (N-124), a ausência de manifesto na pasta pública (N-183) e o caminho de reenvio do login.

**O que não foi feito na data da auditoria (22/11/2026):** nenhuma etapa havia sido executada; o site não foi operado em produção; não houve teste com usuários, mapa de calor, gravação de sessão nem medição de campo. Onde este plano fala de impacto, é estimativa de design informada pelo código, não resultado medido. O bloco 10 existe justamente porque hoje não há como medir: os indicadores começam sem linha de base, e isso está declarado em N-200.

Mudança visual exige mockup aprovado pelo dono antes do código. As etapas marcadas **[mockup]** não começam pelo código.

## O que foi auditado

Dez dimensões da transição entre telas e funções, cada uma por um agente que leu o código: botão de retorno e histórico; orientação e trilha de navegação; transições, carregamento e feedback; sobreposições (painéis, menus, diálogos) e o botão Voltar do navegador; fluxos de várias etapas, salvar e retomar; busca, filtros e estado na URL; consistência de padrões de interface; acessibilidade da navegação; celular, tablet e gestos; métricas e validação.

O site tem 34 rotas, 19 páginas, 41 componentes e nove sobreposições. A jornada que importa é catálogo → ficha de produto → seleção → briefing → orçamento enviado. Não há preço nem checkout: cada atrito na navegação é um pedido de orçamento que não chega.

## Diagnóstico: o estado da navegação hoje

Cinco fatos medidos no código explicam a maior parte das 200 etapas.

**1. Não existe um padrão de retorno.** Há três posicionamentos e três vocabulários diferentes para a ação de voltar (`src/styles.css:521-535, 1865-1875, 2692, 6276`). Páginas de segundo nível (ideias, catálogos, datas, montar kit, seleção compartilhada) não têm caminho de volta no conteúdo. A trilha de navegação existe só na ficha de produto (`src/pages/ProductPage.tsx:140-142`) e aponta para o catálogo sem filtro, descartando a busca que o visitante acabou de fazer.

**2. Nenhuma sobreposição está ligada ao histórico.** Painel de seleção, menu de celular, painel de filtros e ampliação de foto abrem sem criar entrada no histórico (`src/context/QuoteCartContext.tsx:21`, `src/lib/useCatalogPageState.ts:244`, `src/components/ProductGallery.tsx:7`). No celular, o gesto de voltar fecha a página inteira em vez de fechar o painel, no exato momento em que o visitante está decidindo.

**3. A troca de rota apaga a tela.** O conteúdo é substituído por um bloco de altura de janela inteira (`src/styles.css:1837-1842`, `src/App.tsx:86-88`) e o primeiro desenho da aplicação é uma tela branca, porque o documento entrega apenas o contêiner vazio (`index.html:23`). Não há barra de progresso, o indicador de carregamento é congelado pela preferência de menos movimento (`src/styles.css:3962-3971`), e nenhuma classe de ação tem estado "pressionado" (`src/styles.css:285-287`).

**4. Dados digitados se perdem.** A quantidade digitada no painel de seleção é descartada ao fechar com a tecla de escape ou clique fora (`src/components/QuoteDrawer.tsx:51, 170, 177, 248`). O formulário de contato não tem rascunho nem aviso de saída, ao contrário do briefing. A composição do montar kit é perdida ao ir ao orçamento e voltar (`src/pages/KitBuilderPage.tsx:16, 79-82`).

**5. O retorno depois do login descarta o destino.** Quem entra para anexar um arquivo ao briefing volta para a área do cliente, não para o briefing (`src/components/BriefingAssetUploader.tsx:115`, `src/lib/customerAccount.ts:225-231`).

## Como ler cada etapa

`N-NNN · [impacto · esforço] · título`, seguido de o que é, como fazer (com arquivo e exemplo concreto), o benefício e a referência de boa prática.

Impacto: **alto** muda taxa de conclusão ou evita perda de dado; **médio** reduz atrito percebido; **baixo** polimento. Esforço: S (até meio dia), M (um a três dias), L (mais que isso). A ordem dentro de cada bloco é por impacto sobre esforço.

Etapas marcadas **[mockup]** mudam o visual e exigem mockup aprovado pelo dono antes do código, conforme `docs/agentes/aprovacao-visual-design.md`. Etapas marcadas **[190]** têm uma etapa equivalente no plano técnico; executar uma das duas, não as duas.

## Índice dos blocos

| Bloco | Etapas | Tema |
|---|---|---|
| 1 | N-001 a N-028 | Botão de retorno: onde fica, quando aparece, como se comporta |
| 2 | N-029 a N-050 | Histórico, sobreposições e o botão Voltar do navegador |
| 3 | N-051 a N-074 | Orientação: trilha, menu ativo, títulos, hierarquia |
| 4 | N-075 a N-100 | Transições, carregamento e feedback visual |
| 5 | N-101 a N-118 | Consistência, padrões de interface e micro-interações |
| 6 | N-119 a N-138 | Acessibilidade e inclusão na navegação |
| 7 | N-139 a N-160 | Fluxos de várias etapas: progresso, salvar, retomar, sair |
| 8 | N-161 a N-178 | Busca, filtros, estado na URL e múltiplas abas |
| 9 | N-179 a N-190 | Celular, tablet, gestos e multi-dispositivo |
| 10 | N-191 a N-200 | Métricas, testes e iteração contínua |

---

# Bloco 1 — Botão de retorno (N-001 a N-028)

## A decisão de produto que governa o bloco

Três perguntas do pedido, respondidas com base no código:

**Onde fica?** No cabeçalho da própria página, como primeiro elemento do conteúdo, alinhado à esquerda, em todas as páginas de segundo nível e mais profundas. No celular, o mesmo lugar: o site não tem barra de navegação inferior, e criar uma só para o retorno duplicaria o gesto nativo do sistema. O que falta no celular não é um botão novo, é o gesto de voltar fechar a sobreposição em vez de sair da página (bloco 2).

**Sempre visível ou contextual?** Sempre visível em página de segundo nível. Ausente na home e no catálogo (que são raízes). Em sobreposição, o retorno é o fechar, não um "voltar" extra.

**Como se comporta?** Por rota explícita, nunca por "uma posição atrás no histórico" sozinho. O site recebe tráfego de busca e de links compartilhados: em uma entrada direta na ficha de produto, voltar uma posição leva o visitante para fora do site. A regra adotada é: destino explícito quando a página tem pai claro; origem preservada quando houve navegação interna; e "voltar uma posição" apenas como ação extra nas telas de erro, e só quando existe entrada anterior dentro do site.

### N-001 · [alto · S] · Preservar a origem no link de produto
- **O que é:** o cartão de produto passa a informar de onde o visitante saiu, para que a ficha saiba para onde voltar.
- **Como fazer:** em `src/components/ProductCard.tsx:29, 55`, o link do produto leva no estado de navegação o caminho e a busca atuais. Mesma mudança nos links de produto do painel de seleção (`src/components/QuoteDrawer.tsx:220-224`) e da bandeja de comparação (`src/components/CatalogComparisonTray.tsx:40, 49`).
- **Benefício:** habilita todas as etapas de retorno aos resultados sem tocar em nenhuma página.
- **Referência:** Baymard, "Back to results" em páginas de produto.

### N-002 · [alto · S] · "Voltar aos resultados" na ficha de produto
- **O que é:** a ficha ganha um retorno que reconstrói exatamente a lista de onde o visitante veio, com busca, filtros e página.
- **Como fazer:** em `src/pages/ProductPage.tsx:141`, ler a origem do estado de navegação e renderizar o retorno para ela, com `/catalogo` como destino de reserva quando a entrada foi direta (link compartilhado ou resultado de busca).
- **Benefício:** elimina o reinício da pesquisa no ciclo mais frequente do funil. Hoje a trilha aponta para o catálogo sem filtro.
- **Referência:** NN/g, "Breadcrumbs: 11 design guidelines" (trilha não substitui retorno).

### N-003 · [alto · S] · Componente único de retorno
- **O que é:** um componente que concentra ícone, texto, área de toque e posição do retorno, substituindo os três padrões atuais.
- **Como fazer:** novo `src/components/BackLink.tsx` com destino, destino de reserva e rótulo; usar em `src/pages/QuotePage.tsx:461`, `CustomerQuotePage.tsx:240`, `ProductPage.tsx:140`, `KitBuilderPage.tsx:87`, `SharedSelectionPage.tsx:191`, `IdeaLandingPage.tsx:40`. No estilo, uma classe só, com altura mínima de 44 pixels, substituindo `src/styles.css:521-535, 1865-1875, 2692, 6276`.
- **Benefício:** o visitante aprende uma vez onde fica o retorno e isso vale em todo o site.
- **Referência:** Apple HIG, barras de navegação (retorno sempre no mesmo lugar); WCAG 2.5.8 (tamanho de alvo).
- **[mockup]**

- **Entregue:** o realce nativo do toque voltou tingido de verde (`-webkit-tap-highlight-color: color-mix(...)`) em vez de desligado; novo bloco `:active` (17 seletores de ação) confirma o toque com `scale(0.97)` e o cartão recua em bloco com sombra; todas as 63 passagens do mouse ficaram sob a guarda `@media (hover: hover) and (pointer: fine)`, com a regra base mantida na posição original; `prefers-reduced-motion` anula só o deslocamento. Testes em `tests/scripts/reduced-motion-feedback.test.ts`.

### N-004 · [alto · S] · Allowlist de rotas de retorno depois do login
- **O que é:** o parâmetro de retorno do login passa a aceitar as rotas internas de onde o login é oferecido, não só a área do cliente.
- **Como fazer:** em `src/lib/customerAccount.ts:225-231`, ampliar a validação para uma lista explícita de caminhos internos (orçamento, datas comemorativas, montar kit, além da área do cliente), mantendo a recusa de destino externo.
- **Benefício:** quem entra para anexar um arquivo volta ao briefing que estava preenchendo, em vez de recomeçar.
- **Referência:** OWASP, redirecionamento não validado (lista de permissão de caminhos relativos).
- **[190]** equivalente ao achado de retorno após login.

### N-005 · [alto · S] · Propagar o destino de retorno em todos os convites de login
- **O que é:** todo ponto que manda o visitante para o login passa a informar de onde ele saiu.
- **Como fazer:** em `src/components/BriefingAssetUploader.tsx:115` e `src/pages/CommemorativeDatesPage.tsx:332`, acrescentar o caminho atual ao link de login, como já faz `src/components/CustomerRoute.tsx:13`.
- **Benefício:** completa a etapa anterior; sem isso a lista de permissão não recebe destino nenhum.
- **Referência:** NN/g, paredes de login.
- Depende de: N-004.

### N-006 · [alto · S] · Memória da última lista vista
- **O que é:** o site passa a lembrar a última URL de catálogo com filtros, para que "continuar escolhendo" signifique continuar de onde parou.
- **Como fazer:** novo `src/lib/catalogReturn.ts` com gravação no armazenamento de sessão a cada mudança de parâmetros em `src/lib/useCatalogPageState.ts`, e leitura nos pontos que hoje apontam para `/catalogo` fixo: `src/pages/QuotePage.tsx:461, 492`, `src/components/QuoteDrawer.tsx:269`, `src/pages/CustomerAccountPage.tsx:87`.
- **Benefício:** o rótulo "continuar" passa a ser verdadeiro; o visitante não reconfigura momento, público e clima a cada ida ao orçamento.
- **Referência:** NN/g, reconhecimento e memória em interfaces.

### N-007 · [alto · S] · "Voltar ao kit" quando a seleção nasceu no montar kit
- **O que é:** o orçamento oferece retorno para a composição de origem, não para o catálogo.
- **Como fazer:** `src/pages/KitBuilderPage.tsx:82` navega para o orçamento informando a origem; `src/pages/QuotePage.tsx:461` usa essa origem no retorno quando ela existe.
- **Benefício:** o visitante volta à tela da composição em vez de cair no catálogo.
- **Atenção, apontado em revisão e confirmado por leitura:** esta etapa devolve o **endereço**, não a composição. `src/pages/KitBuilderPage.tsx:17-25` guarda estrutura, espaços escolhidos, nome e quantidade em estado local, que morre ao trocar de rota. Sem N-142, voltar ao kit mostra a tela vazia. Executar as duas na ordem, ou executar N-142 primeiro.
- **Referência:** Material Design 3, navegação e retorno contextual.
- Depende de: N-006, N-142.

### N-008 · [médio · S] · Preservar os filtros da lista ao abrir e voltar do detalhe do orçamento
- **O que é:** a lista de orçamentos do cliente mantém filtro, busca e página quando o visitante abre um orçamento e volta.
- **Como fazer:** o cartão da lista (`src/pages/CustomerAccountPage.tsx:95`) leva a busca atual no estado; o detalhe (`src/pages/CustomerQuotePage.tsx:240`) usa essa busca no retorno.
- **Benefício:** quem gerencia vários pedidos não refaz o filtro a cada consulta.
- **Referência:** Baymard, listas e retorno com estado.

### N-009 · [médio · S] · Ações de retorno nas telas de "não encontrado"
- **O que é:** um componente de saída com retorno real para a tela anterior, quando ela existe dentro do site, mais uma saída fixa.
- **Como fazer:** novo `src/components/ReturnActions.tsx` usado em `src/pages/NotFoundPage.tsx:6`, `ProductPage.tsx:133`, `IdeaLandingPage.tsx:36`, `SharedSelectionPage.tsx:188`, `CustomerQuotePage.tsx:231`. O botão de voltar uma posição aparece apenas quando a entrada atual não é a primeira do site (verificação pela chave da localização).
- **Benefício:** quem caiu em um link interno quebrado volta em um toque, em vez de ser mandado só para o catálogo.
- **Referência:** NN/g, "404 error pages: 10 guidelines".

### N-010 · [médio · S] · Vocabulário único de direção
- **O que é:** ícone de seta para a esquerda significa voltar; seta para a direita significa avançar ou abrir. Hoje os dois aparecem trocados nas telas de erro.
- **Como fazer:** padronizar nos cinco pontos de `N-009` e nos retornos de `N-003`, com o mesmo tamanho de ícone e a mesma ordem (ícone antes do texto no retorno, depois do texto no avanço).
- **Benefício:** o visitante não precisa ler para saber o que o botão faz.
- **Referência:** Material Design 3, ícones de navegação.
- Depende de: N-003, N-009.

### N-011 · [médio · S] · Retorno na área do cliente com sessão visível
- **O que é:** o detalhe do orçamento mostra onde o visitante está e de onde veio, e a área do cliente indica a conta ativa.
- **Como fazer:** usar o componente de trilha do bloco 3 em `src/pages/CustomerQuotePage.tsx:240` (na linha do "voltar"), com o retorno filtrado como atalho antes da lista e "Minha conta" como nível, e exibir o e-mail da sessão junto à ação de sair em `src/pages/CustomerAccountPage.tsx:81` (selo `ACESSO VERIFICADO` com e-mail e botão "Sair").
- **Benefício:** reduz a dúvida "estou na conta certa?" em computador compartilhado.
- **Referência:** NN/g, orientação em áreas autenticadas.
- Depende de: N-051.

- **Entregue:** `src/pages/CustomerQuotePage.tsx` ganhou a trilha com "Minha conta" → resultados da lista (quando há retorno válido) → protocolo; o e-mail da conta ativa já aparece em "ACESSO VERIFICADO" em `CustomerAccountPage.tsx`. Asserção em `src/pages/CustomerQuotePage.return.test.tsx`.
### N-012 · [médio · S] · Mensagem contextual quando o link de acesso expirou
- **O que é:** o visitante com link expirado chega ao login já sabendo o que aconteceu e com o caminho para pedir outro.
- **Como fazer:** `src/pages/SetPasswordPage.tsx:38` redireciona com um motivo na URL; `src/pages/CustomerLoginPage.tsx` lê o motivo e inicializa o modo e a mensagem correspondentes.
- **Benefício:** evita o beco sem saída de "solicite um novo link" sem link.
- **Referência:** NN/g, recuperação de erro.

### N-013 · [médio · S] · Saída explícita para o catálogo na seleção compartilhada
- **O que é:** quem recebe um link de seleção ganha um caminho para explorar o catálogo, não só nos estados de erro.
- **Como fazer:** acrescentar a saída ao cabeçalho da página em `src/pages/SharedSelectionPage.tsx:191`.
- **Benefício:** transforma o visitante que recebeu um link em visitante do catálogo.
- **Referência:** Baymard, páginas de entrada compartilhada.

### N-014 · [médio · M] · Rota própria para a confirmação do orçamento
- **O que é:** a tela de "pedido enviado" passa a ter URL própria, de forma que recarregar a página ou usar voltar e avançar não desfaça a confirmação.
- **Como fazer:** três partes, todas nesta etapa. (1) Gravar o recibo (protocolo, nome do contato, contagem de itens e estado das confirmações) no armazenamento da sessão ao receber a resposta de criação, em `src/pages/QuotePage.tsx:330`. (2) Nova rota e página de confirmação em `src/App.tsx` e `src/pages/QuoteSentPage.tsx`, que leem esse recibo, substituindo o estado interno de `src/pages/QuotePage.tsx:398-440`. (3) Registrar a rota na lista pública de `src/lib/analytics.ts:105` e no mapeamento de rotas servidas. **Completado em revisão:** a mecânica de gravar e ler o recibo estava descrita só em N-141, e como o plano manda executar uma das duas, esta etapa ficaria sem entregar o que promete.
- **Benefício:** a confirmação deixa de ser um estado volátil: recarregar a página não apaga o número de protocolo.
- **Escopo corrigido em revisão:** esta etapa entrega **sobreviver a recarregar**, não compartilhar. A implementação de N-141 lê o recibo do armazenamento da sessão, que não acompanha o link em outro navegador nem em outro aparelho. Uma confirmação que outra pessoa possa abrir exige o servidor devolver o recibo pelo protocolo, com a devida autorização, e é decisão separada, com implicação de privacidade: não está neste plano.
- **Referência:** Material Design 3, navegação por URL como fonte de verdade.

### N-015 · [médio · S] · Retorno do briefing para a seleção sem perder itens
- **O que é:** sair do briefing para ajustar a seleção e voltar mantém tudo preenchido.
- **Como fazer:** o retorno em `src/pages/QuotePage.tsx:461` usa a memória da lista (N-006) e o rascunho do briefing já existente, garantindo que a ida e volta não limpe campo nenhum. Teste de ponta a ponta cobrindo o ciclo.
- **Benefício:** remove o medo de "se eu sair, perco o que escrevi", que faz o visitante abandonar em vez de ajustar.
- **Referência:** NN/g, prevenção de perda de dados.
- Depende de: N-006.

### N-016 · [médio · S] · Política explícita de empilhar ou substituir no histórico
- **O que é:** uma regra única para quando uma mudança de parâmetro cria entrada no histórico. Hoje o catálogo empilha a cada filtro, enquanto a lista de orçamentos e os catálogos substituem.
- **Como fazer:** em `src/lib/useCatalogPageState.ts:262-266, 279`, aceitar a política como opção nomeada; empilhar para mudança de lugar (busca, categoria, página) e substituir para refinamento (ordenação, cor, faixa). Alinhar `src/pages/CustomerAccountPage.tsx:59` e `src/pages/CatalogsPage.tsx:142`.
- **Benefício:** voltar passa a ter significado previsível: desfaz uma decisão, não um ajuste fino.
- **Referência:** Material Design 3, comportamento de retorno previsível.

### N-017 · [médio · S] · Histórico navegável no back-office
- **O que é:** abrir um pedido na fila comercial cria entrada no histórico, para que voltar feche o pedido em vez de sair da fila inteira.
- **Como fazer:** em `src/pages/BackofficePage.tsx:457-463, 583, 604`, manter substituição para filtros e passar a empilhar na abertura e no fechamento de pedido; trocar os botões de abrir por links (`:179` e `:257`).
- **Benefício:** o operador percorre a fila com voltar e avançar, e pode abrir pedidos em abas.
- **Referência:** NN/g, listas e detalhes em ferramentas internas.
- Depende de: N-016.

### N-018 · [baixo · S] · Trilha completa na ficha de produto
- **O que é:** a trilha passa a incluir o nome do produto como item atual, marcado como página corrente.
- **Como fazer:** `src/pages/ProductPage.tsx:140-142` usa o componente de trilha do bloco 3, com lista ordenada e marcação do item atual. A trilha já lista "Início › Catálogo (com a busca atual) › Categoria › Produto", com o nome do produto como `aria-current="page"` sem link (`Breadcrumbs` de N-051); falta um teste de contrato da ficha cobrindo o último nível.
- **Benefício:** o visitante sabe em que nível está, e o item atual deixa de parecer clicável.
- **Referência:** WAI-ARIA Authoring Practices, padrão de trilha.
- Depende de: N-051.

### N-019 · [baixo · S] · Persistir a posição de rolagem entre recarregamentos
- **O que é:** a posição de rolagem sobrevive a recarregar a página e ao retorno de fora do site.
- **Como fazer:** espelhar o mapa de posições de `src/App.tsx:40, 51-53` no armazenamento de sessão por chave de localização, e não forçar o topo na primeira renderização quando a navegação foi recarregamento ou retorno.
- **Benefício:** quem recarrega uma lista longa não perde o lugar.
- **Referência:** especificação de restauração de rolagem do navegador.

### N-020 · [médio · S] · Testes de retorno no fluxo principal
- **O que é:** cobertura automática do que as etapas anteriores prometem.
- **Como fazer:** em `e2e/smoke.spec.ts`, casos para: filtrar o catálogo, abrir um produto, voltar e conferir filtros e rolagem; entrar na ficha por link direto e conferir o destino de reserva; entrar pelo login a partir do briefing e voltar ao briefing.
- **Benefício:** impede que a próxima mudança de rota desfaça o ganho.
- **Referência:** prática de teste de jornada.
- Depende de: N-002, N-005, N-006.

### N-021 · [médio · S] · Retorno visível no cabeçalho das landings de ideias
- **O que é:** as landings de ideias ganham retorno para o índice de ideias e para a home.
- **Como fazer:** usar a trilha do bloco 3 em `src/pages/IdeaLandingPage.tsx:40`, com os níveis início, ideias e o título da landing.
- **Benefício:** quem entra por busca em uma landing encontra o resto do site.
- **Referência:** NN/g, páginas de entrada e navegação de saída.
- Depende de: N-051, N-065.

### N-022 · [médio · S] · Retorno no cabeçalho das coleções e das datas
- **O que é:** mesmo tratamento para catálogos e datas comemorativas, hoje sem caminho de volta no conteúdo.
- **Como fazer:** trilha em `src/pages/CatalogsPage.tsx:200` quando há coleção selecionada, e em `src/pages/CommemorativeDatesPage.tsx` quando há data selecionada.
- **Benefício:** reduz saída do site em páginas de entrada de campanha.
- **Referência:** NN/g, hierarquia visível.
- Depende de: N-051.

### N-023 · [baixo · S] · Retorno no montar kit
- **O que é:** a página de composição ganha retorno para o catálogo preservando a lista de origem.
- **Como fazer:** usar o componente de retorno em `src/pages/KitBuilderPage.tsx:87` com a memória da lista.
- **Benefício:** o visitante alterna entre explorar e compor sem recomeçar.
- **Referência:** Material Design 3, navegação lateral entre tarefas.
- Depende de: N-003, N-006.

### N-024 · [baixo · S] · Rótulo de retorno que nomeia o destino
- **O que é:** o retorno diz para onde leva, não apenas "voltar".
- **Como fazer:** no componente de retorno, o rótulo recebe o destino ("Voltar aos resultados", "Voltar ao kit", "Voltar aos orçamentos"), com "Voltar" como texto de reserva quando o destino é desconhecido.
- **Benefício:** menos cliques exploratórios e menos frustração em telas profundas.
- **Referência:** NN/g, rótulos de link informativos.
- Depende de: N-003.

### N-025 · [baixo · S] · Área de toque e espaçamento do retorno no celular
- **O que é:** o retorno recebe altura mínima de 44 pixels e espaçamento que evita toque acidental no título.
- **Como fazer:** uma regra única na classe do componente de retorno em `src/styles.css`, substituindo as variações por página.
- **Benefício:** menos toques errados na navegação mais usada do celular.
- **Referência:** WCAG 2.5.8; Apple HIG, alvos de toque.
- Depende de: N-003.
- **[mockup]**

### N-026 · [baixo · S] · Ordem de tabulação do retorno
- **O que é:** o retorno é o primeiro elemento tabulável do conteúdo da página, depois do atalho de pular para o conteúdo.
- **Como fazer:** posicionar o componente como primeiro filho do cabeçalho de página nas seis páginas de `N-003`, e cobrir com teste de ordem de foco.
- **Benefício:** quem navega por teclado alcança o retorno sem percorrer a página.
- **Referência:** WCAG 2.4.3 (ordem de foco).
- Depende de: N-003.

### N-027 · [baixo · S] · Evento de uso do retorno
- **O que é:** instrumentação para saber se o retorno é usado e de onde.
- **Como fazer:** disparar um evento no componente de retorno com origem e destino, registrado em `src/lib/analytics.ts`.
- **Benefício:** mede se as etapas deste bloco mudaram o comportamento, em vez de supor.
- **Referência:** prática de instrumentação de navegação.
- Depende de: N-003, N-191.

### N-028 · [baixo · S] · Documentar a política de retorno
- **O que é:** registrar a decisão de produto deste bloco para que telas futuras não reabram a discussão.
- **Como fazer:** uma seção em `docs/agentes/regras-dominio.md` com as três regras (destino explícito, origem preservada, voltar uma posição só nas telas de erro).
- **Benefício:** consistência sem depender de quem implementa a próxima tela.
- **Referência:** prática de sistema de design.
- Depende de: N-003, N-016.

---

# Bloco 2 — Histórico, sobreposições e o Voltar do navegador (N-029 a N-050)

## O problema central

O site tem nove sobreposições (painel de seleção, menu de celular, painel de filtros, ampliação de foto, bandeja de comparação, seleções salvas com dois diálogos, confirmação de limpar, retorno de campanha). Nenhuma cria entrada no histórico. No celular, onde o gesto de voltar é o controle mais usado, isso significa que o visitante que abre a seleção e faz o gesto para fechá-la sai da página e perde o contexto. O painel de datas comemorativas é a única exceção: ele vive na URL, e serve de referência para as demais.

### N-029 · [alto · M] · Ligar as sobreposições ao histórico
- **O que é:** um hook que, ao abrir uma sobreposição, cria uma entrada no histórico, e fecha a sobreposição quando o visitante volta.
- **Como fazer:** novo `src/lib/useOverlayHistory.ts` que empilha uma entrada ao abrir e escuta o evento de retorno para fechar; quando o fechamento vem do botão, da tecla de escape ou do clique fora, consome a entrada. Usar em `src/components/QuoteDrawer.tsx:42`, `src/lib/useCatalogPageState.ts:244` (filtros), `src/components/Layout.tsx:105-111` (menu) e `src/components/ProductGallery.tsx:55` (ampliação).
- **Benefício:** no celular o gesto de voltar fecha o painel em vez de abandonar a página, no momento da decisão de compra.
- **Referência:** Material Design 3, comportamento de retorno e retorno preditivo; NN/g, expectativa sobre o botão voltar.

### N-030 · [alto · S] · Comitar o que foi digitado antes de qualquer fechamento
- **O que é:** a quantidade digitada no painel de seleção deixa de ser descartada quando o painel fecha pela tecla de escape ou clique fora.
- **Como fazer:** em `src/components/QuoteDrawer.tsx`, guardar os rascunhos em uma referência e confirmá-los no encerramento, em todos os caminhos de fechamento (`:51`, `:170`, `:177`, `:192`, `:269`).
- **Benefício:** evita perda de dado silenciosa na tela que define a quantidade do pedido.
- **Referência:** NN/g, prevenção de perda de dados.
- **[190]** relacionado às etapas de rascunho de quantidade.

### N-031 · [alto · S] · Não abrir o painel a cada produto adicionado
- **O que é:** adicionar um produto deixa de interromper a navegação com um painel modal; passa a mostrar uma confirmação discreta.
- **Como fazer:** em `src/context/QuoteCartContext.tsx:113`, abrir o painel apenas no primeiro item da sessão e quando o limite é atingido; nos demais casos, registrar o último adicionado e exibir um aviso não modal no rodapé, no mesmo lugar do aviso de desfazer (`src/components/Layout.tsx:265-278`).
- **Benefício:** o visitante continua navegando o catálogo e adiciona mais itens, em vez de ser parado a cada clique.
- **Referência:** Baymard, confirmação de adição sem interromper a navegação.
- **[mockup]**

### N-032 · [alto · L] · Um componente único de sobreposição
- **O que é:** concentrar em um componente o papel de diálogo, o nome acessível, a armadilha de foco, o travamento de rolagem, a tecla de escape, o clique fora e o retorno de foco.
- **Como fazer:** novo `src/components/Overlay.tsx` substituindo os blocos de efeito de `src/components/QuoteDrawer.tsx:42-99`, `src/components/Layout.tsx:100-132`, `src/lib/useCatalogPageState.ts:243-261`, `src/components/SavedSelections.tsx:50`, `src/components/ProductGallery.tsx:54` e `src/pages/SharedSelectionPage.tsx:138`. A ampliação de foto, que já usa o elemento nativo de diálogo corretamente, serve de modelo.
- **Benefício:** nove comportamentos diferentes passam a ser um só; cada correção futura vale para todas as sobreposições.
- **Referência:** WAI-ARIA Authoring Practices, padrão de diálogo modal.

### N-033 · [médio · S] · Travamento de rolagem com contagem de camadas
- **O que é:** um único mecanismo de travar a rolagem do corpo, com contador, em vez de seis implementações independentes.
- **Como fazer:** novo `src/lib/useBodyScrollLock.ts` com contador no módulo, removendo as cópias de `QuoteDrawer.tsx:46`, `Layout.tsx:103`, `useCatalogPageState.ts:244`, `SavedSelections.tsx:50`, `ProductGallery.tsx:54` e `SharedSelectionPage.tsx:138`. Acrescentar a regra de reserva da barra de rolagem no estilo global para eliminar o salto horizontal ao abrir.
- **Benefício:** fecha o bug de uma camada destravar a rolagem enquanto outra ainda está aberta, e remove o salto de layout.
- **Referência:** prática de gerenciamento de camadas modais.
- Depende de: N-032.

### N-034 · [médio · M] · Impedir duas sobreposições modais ao mesmo tempo
- **O que é:** o menu de celular e o painel de seleção podem ficar abertos juntos, com duas armadilhas de foco competindo.
- **Como fazer:** fechar o menu ao abrir qualquer outra sobreposição em `src/components/Layout.tsx:175, 260`, e centralizar a armadilha no componente único de sobreposição.
- **Benefício:** o foco deixa de ficar preso entre duas camadas, o que hoje prende o visitante de teclado.
- **Referência:** WAI-ARIA Authoring Practices, modais aninhados.
- Depende de: N-032.

### N-035 · [médio · S] · Fundo escurecido e fechar ao toque fora no menu de celular
- **O que é:** o menu de celular ganha o mesmo tratamento das outras sobreposições: fundo escurecido e fechar ao tocar fora.
- **Como fazer:** envolver o painel de `src/components/Layout.tsx:185-202` no mesmo padrão de fundo já usado no painel de seleção, com fechamento no clique no próprio fundo.
- **Benefício:** o gesto mais natural para fechar passa a funcionar; hoje é preciso achar o botão.
- **Referência:** Material Design 3, painéis laterais e fundo de modal.
- **[mockup]**

### N-036 · [médio · S] · Menu de celular com rolagem interna
- **O que é:** o menu deixa de esconder os últimos links em telas baixas.
- **Como fazer:** limitar a altura do painel à janela visível e permitir rolagem interna em `src/styles.css:734-751`.
- **Benefício:** os itens de menu voltam a ser alcançáveis no celular na horizontal e em telas pequenas.
- **Referência:** WCAG 1.4.10 (refluxo).
- **[190]** mesma correção do plano técnico.

### N-037 · [médio · S] · Aviso de desfazer não pode ficar sob o painel
- **O que é:** o aviso de desfazer é pintado sobre o rodapé do painel de seleção e cobre o botão principal.
- **Como fazer:** deslocar o aviso quando o painel está aberto, ou movê-lo para dentro do painel nesse estado (`src/styles.css:3201-3205`, `src/components/Layout.tsx:264-278`).
- **Benefício:** o botão de enviar briefing deixa de ficar coberto exatamente quando o visitante acabou de remover um item.
- **Referência:** Material Design 3, ordem de empilhamento de camadas.

### N-038 · [médio · S] · Escala de camadas em variáveis
- **O que é:** os dez valores de empilhamento espalhados no estilo passam a vir de uma escala nomeada.
- **Como fazer:** definir variáveis para fixo, botão flutuante, cabeçalho, sobreposição, sobreposição aninhada, aviso e atalho, e substituir os valores em `src/styles.css:346, 579, 1196, 2345, 2658, 3203, 5377, 6221, 6327, 6606`.
- **Benefício:** o próximo componente não precisa adivinhar um número maior que o anterior.
- **Referência:** prática de sistema de design.

### N-039 · [médio · S] · Avisos com pausa e duração mínima
- **O que é:** os avisos de desfazer expiram em oito segundos fixos, sem pausa e sem foco, e contêm uma ação.
- **Como fazer:** extrair um hook de aviso dispensável que pausa a contagem quando o ponteiro ou o foco entram, com piso de dez segundos, substituindo os três temporizadores de `src/context/QuoteCartContext.tsx:31, 37, 43`.
- **Benefício:** quem lê devagar ou usa teclado consegue acionar o desfazer antes de ele desaparecer.
- **Referência:** WCAG 2.2.1 (ajuste de tempo).

### N-040 · [médio · S] · Retorno de foco com verificação de existência
- **O que é:** ao fechar uma sobreposição, o foco volta ao gatilho só se ele ainda existir; se não, vai para uma âncora estável.
- **Como fazer:** em `src/components/QuoteDrawer.tsx:72`, `src/pages/CommemorativeDatesPage.tsx:196` e `src/lib/useCatalogPageState.ts:261`, verificar se o elemento continua no documento e usar o conteúdo principal como destino de reserva.
- **Benefício:** evita o foco perdido no início da página quando o gatilho era um item removido.
- **Referência:** WAI-ARIA Authoring Practices, gerenciamento de foco.
- Depende de: N-032.

### N-041 · [médio · S] · Tirar a confirmação de limpar do ciclo do painel
- **O que é:** abrir a confirmação de limpar reexecuta o efeito do painel e causa salto de foco e destravamento momentâneo da rolagem.
- **Como fazer:** em `src/components/QuoteDrawer.tsx:42-99`, ler o estado da confirmação por referência dentro do manipulador em vez de mantê-lo nas dependências, ou renderizar a confirmação como sobreposição própria.
- **Benefício:** a confirmação deixa de bagunçar o painel que a abriu.
- **Referência:** prática de camadas independentes.
- Depende de: N-032.

### N-042 · [baixo · S] · Fechar o fundo no clique completo, não no pressionar
- **O que é:** os fundos fecham no pressionar do botão, o que descarta o painel em toque acidental ou ao selecionar texto arrastando.
- **Como fazer:** nos quatro fundos (`QuoteDrawer.tsx:176`, `CatalogPage.tsx:54`, `CommemorativeDatesPage.tsx:347`, `SharedSelectionPage.tsx:204`), fechar apenas quando o pressionar e o soltar ocorrem no próprio fundo.
- **Benefício:** menos fechamentos acidentais com dados digitados dentro.
- **Referência:** comportamento nativo do elemento de diálogo.
- Depende de: N-032.

### N-043 · [médio · M] · Marcar o fundo como inerte enquanto há sobreposição
- **O que é:** hoje a armadilha cobre apenas a tecla de tabulação; o conteúdo de fundo continua acessível por leitor de tela e por busca do navegador.
- **Como fazer:** no componente único de sobreposição, marcar o contêiner do conteúdo e o cabeçalho como inertes enquanto houver camada aberta.
- **Benefício:** o leitor de tela deixa de ler conteúdo que o visitante não pode usar.
- **Referência:** WAI-ARIA Authoring Practices, modal e conteúdo inerte.
- Depende de: N-032.

### N-044 · [baixo · S] · Dois diálogos de seleções salvas compartilham a mesma referência
- **O que é:** em seleções salvas, dois diálogos usam a mesma referência e a tecla de escape zera os dois estados.
- **Como fazer:** uma referência por diálogo em `src/components/SavedSelections.tsx:53, 209, 217`, fechando apenas a camada do topo.
- **Benefício:** remove um risco latente antes que ele apareça.
- **Corrigido na verificação:** o problema de código é real, mas o cenário de erro **não é alcançável hoje**, porque a confirmação limpa seu estado antes de qualquer espera e os dois diálogos nunca coexistem. É arrumação preventiva, não correção de defeito ativo; faz sentido junto da migração para o componente único de sobreposição.
- **Referência:** WAI-ARIA Authoring Practices, modais aninhados.
- Depende de: N-032.

### N-045 · [baixo · S] · Gatilhos declarando que abrem diálogo
- **O que é:** os botões que abrem sobreposição informam isso ao leitor de tela, como já faz o botão de filtros.
- **Como fazer:** acrescentar a declaração em `src/components/Layout.tsx:175, 181, 260` e `src/components/ProductGallery.tsx:79`.
- **Benefício:** o visitante sabe que algo vai abrir antes de acionar.
- **Referência:** WAI-ARIA, propriedade de menu suspenso.

### N-046 · [médio · M] · Alternativa de histórico via URL para o painel de seleção
- **O que é:** além da entrada no histórico, o painel pode viver na URL, como já faz o painel de datas.
- **Como fazer:** em `src/components/QuoteDrawer.tsx`, abrir e fechar por `?selecao=1` com `history.replaceState` via `navigate(..., { replace: true })`: o parâmetro abre o painel ao entrar na URL e o gesto de voltar desfaz a abertura, sem empilhar uma entrada por clique (a entrada do gesto de voltar continua vindo de `useOverlayHistory`, N-029). Fechar (botão, Esc, clique fora) tira o parâmetro; abrir põe.
- **Benefício:** o estado do painel sobrevive a recarregamento e pode ser compartilhado em link de suporte.
- **Referência:** Material Design 3, estado em URL.
- Depende de: N-029.

### N-047 · [médio · S] · Guarda de saída com dados não salvos
- **O que é:** sair de um formulário com conteúdo digitado passa a pedir confirmação.
- **Como fazer:** um hook de aviso de saída aplicado ao briefing (que já salva rascunho) e ao formulário de contato (que não salva), além do envio de anexo em andamento (`src/components/ConversationForm.tsx:36-41`, `src/components/BriefingAssetUploader.tsx:76-96`).
- **Benefício:** evita perda do texto escrito, principal causa de abandono em formulário longo.
- **Referência:** NN/g, confirmação de ação destrutiva.

### N-048 · [médio · S] · Rascunho do formulário de contato
- **O que é:** o formulário de contato ganha o mesmo rascunho que o briefing já tem.
- **Como fazer:** reaproveitar as funções de rascunho usadas em `src/pages/QuotePage.tsx:184` para o lead de contato em `src/components/ConversationForm.tsx`, com aviso de rascunho recuperado.
- **Benefício:** quem fecha a aba por acidente volta e continua.
- **Referência:** NN/g, salvamento automático.
- Depende de: N-047.

### N-049 · [médio · S] · Instrumentar abertura e fechamento de sobreposição
- **O que é:** eventos que registram qual sobreposição abriu, por qual gatilho, e como foi fechada.
- **Como fazer:** acrescentar os eventos ao mapa de `src/lib/analytics.ts` e disparar no componente único de sobreposição.
- **Benefício:** mostra se o painel automático a cada item estava atrapalhando, com dado em vez de opinião.
- **Referência:** prática de instrumentação de interface.
- Depende de: N-032, N-191.

### N-050 · [médio · S] · Testes de sobreposição: retorno, foco e empilhamento
- **O que é:** cobertura automática do comportamento prometido neste bloco.
- **Como fazer:** em `e2e/smoke.spec.ts`, junto dos casos de diálogo existentes: abrir o painel e usar voltar do navegador esperando que ele feche e a página permaneça; fechar e conferir o foco de volta no gatilho; abrir menu e painel e conferir que só um fica aberto; digitar quantidade, fechar com a tecla de escape e conferir o valor preservado.
- **Benefício:** o comportamento de histórico não se perde na próxima alteração.
- **Referência:** prática de teste de jornada.
- Depende de: N-029, N-030, N-034, N-040.

---

# Bloco 3 — Orientação: trilha, menu ativo, títulos e hierarquia (N-051 a N-074)

## O problema central

O visitante não sabe onde está. O menu só marca a seção quando a rota é exatamente igual ao link (`src/components/Layout.tsx:50-54`), então na ficha de produto, nas ideias, no orçamento e na área do cliente nenhum item aparece ativo. A trilha existe em uma única página e não segue o padrão acessível. O título do documento servido pelo servidor difere do que a aplicação grava em cinco rotas públicas. Cinco páginas de segundo nível não têm nenhum caminho de volta no conteúdo.

### N-051 · [alto · S] · Componente de trilha reutilizável
- **O que é:** uma trilha com lista ordenada, separadores decorativos e o item atual marcado como página corrente.
- **Como fazer:** novo `src/components/Breadcrumbs.tsx` recebendo os níveis; substituir a marcação de `src/pages/ProductPage.tsx:140-142` e reaproveitar o estilo existente em `src/styles.css:1865-1877`, elevando o tamanho do texto, hoje em 10,9 pixels.
- **Benefício:** um padrão único de orientação, pronto para as seis páginas que hoje não têm nenhum.
- **Referência:** WAI-ARIA Authoring Practices, padrão de trilha; NN/g, diretrizes de trilha.
- **[mockup]**

### N-052 · [alto · S] · Menu ativo por seção, não por igualdade de rota
- **O que é:** o item de menu da seção fica marcado também nas rotas filhas.
- **Como fazer:** em `src/components/Layout.tsx:50-54`, derivar a seção por prefixo de rota (ficha de produto conta como catálogo, detalhe do orçamento conta como área do cliente, landings de ideias contam como ideias) e aplicar a marcação de página corrente em `:156-159` e `:194-197`.
- **Benefício:** o visitante vê onde está em toda a profundidade, não só nas raízes.
- **Referência:** WCAG 3.2.3 (navegação consistente); Material Design 3, estado de item de navegação.

### N-053 · [alto · S] · Trilha publicada também como dado estruturado
- **O que é:** a trilha visível e a trilha lida por mecanismos de busca passam a ser a mesma.
- **Como fazer:** emitir a trilha no dado estruturado do servidor em `api/_lib/publicProductPage.ts:140-149`, no mesmo bloco do produto, e espelhar no cliente via `src/components/Seo.tsx`.
- **Benefício:** o resultado de busca mostra o caminho em vez da URL crua, o que aumenta o clique.
- **Referência:** documentação de dados estruturados de trilha.
- **[190]** mesma etapa do plano técnico.

- **Entregue:** `shared/catalogIndexing.ts` decide os dois lados (React e shell de `api/site-page.ts`): busca, SKU, perfil, categoria, paginação e qualquer combinação consolidam em `/catalogo` e saem da indexação (`noindex`, sem canonical); um único momento da lista validada (`onboarding`, `evento`, `relacionamento`, `reconhecimento`, `sazonal`) ganha canonical `/catalogo?momento=<valor>` e segue indexável. `catalogCanonicalPath` foi substituído por `catalogBaseline`/`catalogIndexDecision` em `shared/pageMeta.ts` e `api/site-page.ts`. Testes em `shared/catalogIndexing.test.ts`, `tests/ui/seo-route-parity.test.tsx` e `tests/api/site-page.test.ts`.
- Depende de: N-051.

### N-054 · [alto · S] · Fonte única de título e descrição por rota
- **O que é:** o título que o servidor entrega e o que a aplicação grava passam a vir do mesmo lugar.
- **Como fazer:** extrair o mapa de páginas de `api/site-page.ts:30-44` para `shared/`, no mesmo padrão já usado para as landings de ideias, e consumir nas páginas (`CatalogPage.tsx:28`, `AboutPage.tsx:8`, `ContactPage.tsx:11`, `PrivacyPage.tsx:9`, `KitBuilderPage.tsx:87`).
- **Benefício:** o nome da aba deixa de mudar depois do carregamento, o que hoje confunde quem navega com várias abas abertas.
- **Referência:** WCAG 2.4.2 (página com título).
- **[190]** mesma etapa do plano técnico.

### N-055 · [alto · S] · Anunciar a mudança de página para leitor de tela
- **O que é:** ao trocar de rota, o novo título é anunciado; hoje o foco vai para o conteúdo ainda vazio e o título muda depois.
- **Como fazer:** novo `src/components/RouteAnnouncer.tsx` montado ao lado do gerenciador de rolagem em `src/App.tsx:106`, com uma região de status que recebe o título após a rota resolver; `src/components/Seo.tsx:34-68` sinaliza quando o título foi aplicado.
- **Benefício:** quem usa leitor de tela sabe que a navegação aconteceu e para onde foi.
- **Referência:** WCAG 4.1.3 (mensagens de status); padrão de anunciador de rota em aplicações de página única.

- **Entregue:** `src/components/RouteAnnouncer.tsx` (registro em `src/App.tsx`) mantém região `role="status"` que recebe o título somente após `Seo.tsx` disparar `TITLE_APPLIED_EVENT` (`src/lib/routeAnnouncement.ts`); cobertura em `src/components/RouteAnnouncer.test.tsx`.
### N-056 · [alto · M] · Contexto de origem no catálogo
- **O que é:** chegar ao catálogo por uma ideia, uma coleção ou a home passa a mostrar de onde o visitante veio, com retorno. Hoje o catálogo exibe "Curadoria iniciada pelo seu briefing" mesmo sem briefing nenhum.
- **Como fazer:** acrescentar um parâmetro de origem aos destinos de `src/lib/ideaLandings.ts:25, 32, 39, 46`, `src/lib/catalogLibrary.ts:44-126` e `src/pages/HomePage.tsx:356`; em `src/lib/useCatalogPageState.ts` expor a origem e, em `src/pages/CatalogPage.tsx:44, 62`, exibir o rótulo correto com link de volta.
- **Benefício:** acaba a mensagem falsa e o visitante consegue voltar à ideia que o trouxe.
- **Referência:** NN/g, continuidade de contexto entre páginas de entrada e listas.

### N-057 · [alto · M] · Nome da data comemorativa visível no catálogo
- **O que é:** vindo de uma data, o catálogo mostra qual data está filtrando e permite remover o filtro. Hoje o parâmetro é enviado, mas nunca exibido nem contado como filtro ativo.
- **Como fazer:** em `src/lib/campaignBrief.ts:58-62` e `src/lib/useCatalogPageState.ts:64-67, 144-147`, incluir a data na contagem de filtros e expor o rótulo; em `src/pages/CatalogPage.tsx:62-73`, acrescentar o chip removível.
- **Benefício:** o visitante entende por que a lista está diferente e consegue voltar ao catálogo completo.
- **Referência:** Baymard, filtros aplicados visíveis e removíveis.

### N-058 · [médio · S] · Vocabulário único de navegação
- **O que é:** uma fonte única de seções, com rótulo e descrição, alimentando cabeçalho, menu de celular, rodapé e os rótulos de seção das páginas. Hoje menu, rodapé, título e primeiro título da página não coincidem para o mesmo destino.
- **Como fazer:** novo `src/lib/navigation.ts` consumido por `src/components/Layout.tsx:13-21, 214-223` e pelos rótulos de seção das páginas.
- **Benefício:** o visitante reconhece o destino pelo nome, em vez de descobrir que dois nomes levam ao mesmo lugar.
- **Referência:** NN/g, consistência de rótulos.

### N-059 · [médio · S] · Desambiguar "minha seleção"
- **O que é:** o mesmo nome identifica hoje dois destinos: o painel lateral e a página de orçamento.
- **Como fazer:** manter "Minha seleção" para o painel e nomear a página como "Briefing do orçamento" em `src/components/Layout.tsx:177, 198, 221` e `src/pages/QuotePage.tsx:457-463`.
- **Benefício:** o visitante sabe se o clique abre um painel ou troca de página.
- **Referência:** NN/g, rótulos que revelam o resultado da ação.
- Depende de: N-058.

### N-060 · [médio · S] · Indicador visível do item ativo no menu de celular
- **O que é:** no celular o item ativo é invisível: a classe muda a cor para a mesma cor do texto e o sublinhado só existe na versão de desktop.
- **Como fazer:** no estilo, marcar o item pela própria marcação de página corrente em `src/styles.css` (~268), com cor e marcador próprios. **Entregue:** `.mobile-nav nav a[aria-current='page']` usa `--green-dark` e barra de 3px à esquerda (`box-shadow`), marcador que não depende só de matiz — o realce por `::after` continua valendo porque o mesmo `aria-current` marca o link na versão de desktop.
- **Benefício:** orientação no dispositivo em que o menu é mais usado.
- **Referência:** WCAG 1.4.1 (uso de cor); Material Design 3, item ativo.
- Depende de: N-052.
- **[mockup]**
- **Entregue:** o item atual do menu de celular usa `aria-current='page'` (Layout.tsx:329) e a regra `.mobile-nav nav a[aria-current='page']` marca com `--green-dark` e barra de 3px à esquerda, sem depender do sublinhado de desktop.

### N-061 · [médio · S] · Trilha nas páginas de segundo nível
- **O que é:** ideias, coleções, datas, montar kit e seleção compartilhada ganham trilha no cabeçalho.
- **Como fazer:** usar o componente de trilha nos cabeçalhos de `src/pages/IdeaLandingPage.tsx:40`, `CatalogsPage.tsx:200`, `CommemorativeDatesPage.tsx`, `KitBuilderPage.tsx:87` e `SharedSelectionPage.tsx:191`.
- **Benefício:** cinco páginas de entrada deixam de ser becos sem saída.
- **Referência:** NN/g, hierarquia visível.
- Depende de: N-051.

### N-062 · [médio · S] · Primeiro título único e coerente com o menu
- **O que é:** cada rota tem um único título de primeiro nível, com o mesmo nome do item de menu que leva a ela.
- **Como fazer:** conferir as 19 páginas contra a fonte única de seções e corrigir onde divergir, começando por catálogo, orçamento e área do cliente.
- **Benefício:** o visitante confirma, ao chegar, que clicou no lugar certo.
- **Referência:** WCAG 2.4.6 (cabeçalhos e rótulos).
- Depende de: N-058.

### N-063 · [médio · S] · Home espelhando a hierarquia do menu
- **O que é:** a home não leva a duas seções do menu principal, e a numeração do bloco de pontos de partida salta de 02 para 04.
- **Como fazer:** acrescentar os cartões de datas comemorativas e montar kit ao bloco de `src/pages/HomePage.tsx:310-358` e corrigir a numeração.
- **Benefício:** quem entra pela home encontra todas as portas do site.
- **Referência:** NN/g, arquitetura de informação visível na página inicial.
- **[mockup]**
- **Entregue:** cartões `05 / CALENDAR` → `/datas-comemorativas` e `06 / COMBO` → `/montar-kit` no bloco de ocasiões de `src/pages/HomePage.tsx`; a numeração vai de 01 a 06 sem salto. Cobertura E2E em `e2e/smoke.spec.ts` ("toda entrada editorial da home" e "rótulos em inglês").

### N-064 · [médio · S] · Botão de voltar ao topo e foco nos resultados ao paginar
- **O que é:** listas longas ganham retorno ao topo, e paginar ou filtrar leva o foco ao título dos resultados.
- **Como fazer:** novo `src/components/BackToTop.tsx` montado no layout, aparecendo após uma rolagem mínima; em `src/pages/CatalogPage.tsx:79`, mover o foco para o título dos resultados após a troca de página.
- **Benefício:** no celular, a volta ao topo depois de 24 cartões deixa de ser uma rolagem longa.
- **Referência:** Material Design 3, botão de ação de rolagem; WCAG 2.4.3.
- **Entregue:** `src/components/BackToTop.tsx` montado uma vez em `src/components/Layout.tsx` (aparece após 900px de rolagem, respeita `prefers-reduced-motion` e devolve o foco a `#conteudo`); em `src/pages/CatalogPage.tsx` a troca de página move o foco para `#catalog-results-title`. Estilos `.back-to-top` em `src/styles.css`. Testes E2E em `e2e/smoke.spec.ts` (aparece ao rolar, volta ao topo e foca o conteúdo; paginar foca o título com 30 produtos).

### N-065 · [médio · M] · Índice de ideias e entrada no menu
- **O que é:** as landings de ideias existem, mas não há índice e a seção só aparece no rodapé.
- **Como fazer:** nova página de índice em `src/pages/IdeaIndexPage.tsx`, rota em `src/App.tsx`, item no menu via a fonte única de seções, mapeamento em `vercel.json` e `api/site-page.ts`, e entrada no sitemap.
- **Benefício:** transforma páginas isoladas de busca em uma seção navegável.
- **Referência:** NN/g, páginas de índice de categoria.
- Depende de: N-058.
- **Entregue:** `src/pages/IdeaIndexPage.tsx` (lista as quatro ideias, com atalho para a curadoria de cada uma), rota `/ideias` em `src/App.tsx` e em `vercel.json`, mapa `ideias` em `api/site-page.ts`, URL em `api/sitemap.ts`, item `Ideias` em `src/lib/navigation.ts` (menu e rodapé) e evento `idea_index_opened` em `src/lib/analytics.ts`. A trilha da landing ganhou o nível do meio e as trilhas publicadas (shell e página) continuam idênticas — `tests/ui/seo-route-parity.test.tsx`. Cobertura em `tests/ui/indice-ideias.test.tsx`.

### N-066 · [médio · S] · Atalhos de pular para filtros e resultados
- **O que é:** além do atalho para o conteúdo, o catálogo oferece pular para os filtros e para os resultados.
- **Como fazer:** acrescentar os destinos em `src/pages/CatalogPage.tsx:29, 48, 62` e os atalhos no bloco de `src/styles.css:344-359`.
- **Benefício:** quem usa teclado alcança o que importa sem percorrer o cabeçalho e a busca.
- **Referência:** WCAG 2.4.1 (ignorar blocos).
- **Entregue:** `nav.section-skip-links` em `src/pages/CatalogPage.tsx`, com os destinos `#catalog-filters` e `#catalog-results` ancorados nos dois blocos; estilos `.section-skip-links` em `src/styles.css` (visíveis só no foco). Teste E2E em `e2e/skip-links.spec.ts` (Tab → Enter → URL com a âncora e bloco no topo da tela em todos os projetos).

### N-067 · [médio · S] · 404 com busca e caminhos populares
- **O que é:** a página de não encontrado oferece uma única saída; passa a oferecer busca, home, contato e catálogo.
- **Como fazer:** reaproveitar o componente de busca existente em `src/pages/NotFoundPage.tsx:6`, levando o termo ao catálogo.
- **Benefício:** recupera a visita em vez de encerrá-la.
- **Referência:** NN/g, "404 error pages: 10 guidelines".
- **[190]** mesma etapa do plano técnico.
- **Entregue:** busca (`mobile-search`) levando o termo a `/catalogo?q=`, atalhos para home, catálogo, datas, ideias e contato em `src/pages/NotFoundPage.tsx`. Cobertura em `e2e/account-journeys.spec.ts` ("rota inexistente mostra a 404 sem indexação e a busca leva ao catálogo").

### N-068 · [baixo · M] · Página de mapa do site
- **O que é:** uma página que lista todas as seções, gerada das mesmas fontes do arquivo de sitemap.
- **Como fazer:** nova página em `src/pages/SiteMapPage.tsx`, derivando as rotas das fontes já usadas por `api/sitemap.ts`, com link no rodapé.
- **Benefício:** saída de emergência para quem se perdeu e caminho de descoberta para mecanismos de busca.
- **Referência:** NN/g, mapas de site.
- Depende de: N-058.
- **Entregue:** `/mapa-do-site` em `src/pages/SiteMapPage.tsx` (lazy em `src/App.tsx`), com as rotas fixas de `shared/siteMap.ts` (mesma fonte de `api/sitemap.ts`), as landings de `shared/ideaLandingPages.ts`, as coleções de `catalogPreviews()` e as datas de `occasionPreviews`; metadados em `publicPageMeta.mapasite`, shell em `api/site-page.ts` (`page=mapaSite`, rewrite em `vercel.json`), entrada no `api/sitemap.ts` e link no rodapé (`src/components/Layout.tsx`). Testes: `src/pages/SiteMapPage.test.tsx`, E2E do rodapé ao mapa em `e2e/smoke.spec.ts` e `tests/api/site-page.test.ts` (rewrite antes do catch-all, título, canonical e trilha).

### N-069 · [baixo · S] · Trilha e sessão na área do cliente
- **O que é:** o detalhe do orçamento mostra o caminho (área do cliente, orçamentos, protocolo) e a conta ativa fica visível.
- **Como fazer:** trilha em `src/pages/CustomerQuotePage.tsx:240` e identificação da sessão em `src/pages/CustomerAccountPage.tsx:81`.
- **Benefício:** orientação em área autenticada, onde o erro de conta é mais custoso.
- **Referência:** NN/g, orientação em áreas autenticadas.
- Depende de: N-051.
- **Entregue:** a trilha `Minha conta › Resultados › Orçamento <protocolo>` já existia (N-011) e o detalhe passa a mostrar a sessão ativa (`Conectado como <e-mail>` com *Sair*, `.customer-quote-session`), como a área do cliente faz. Coberto por `CustomerQuotePage.return.test.tsx` › *mostra a conta ativa com saída no detalhe do orçamento (N-069)*.

### N-070 · [médio · S] · Rótulos de seção coerentes nos painéis
- **O que é:** o rótulo de seção do painel de filtros e os nomes das ações de limpar variam dentro do mesmo fluxo.
- **Como fazer:** unificar em `src/pages/CatalogPage.tsx:49, 53, 56, 58, 72` e `src/components/CatalogFeedback.tsx:256`: título e botão "Filtros", rótulo "Catálogo", e toda ação de reinício como "Limpar filtros".
- **Benefício:** o visitante não precisa reinterpretar o mesmo controle em cada tela.
- **Referência:** NN/g, consistência de rótulos.
- **[190]** mesma etapa do plano técnico.
- **Entregue:** o painel, a gaveta do celular, o gatilho e a faixa de filtros aplicados usam o mesmo vocabulário: título/gatilho "Filtros" e toda ação de reinício "Limpar filtros" (a única "Limpar" que sobra é a de subgrupo em Categorias, que limpa só aquele grupo). Coberto por `e2e/filter-labels.spec.ts`.

### N-071 · [baixo · S] · Rótulo do destino nos chips da home
- **O que é:** os chips de busca da home mostram um rótulo e buscam outro termo.
- **Como fazer:** igualar rótulo e termo em `src/pages/HomePage.tsx:198-200`, ou passar um nome de exibição que o catálogo mostre no título, como já faz para categorias.
- **Benefício:** o resultado corresponde ao que foi clicado.
- **Referência:** NN/g, correspondência entre rótulo e resultado.
- **Entregue:** os três chips passam a se chamar pelo termo que buscam — "Camisetas" (`q=camiseta`), "Carregadores" (`q=carregador`) e "Reciclados" (`q=reciclado`) — e o título de resultados do catálogo devolve o mesmo termo. Coberto por `e2e/home-labels.spec.ts`.
- **[190]** mesma etapa do plano técnico.

### N-072 · [baixo · S] · Rótulo ambíguo de abertura da seleção na home
- **O que é:** um chamado para ação na home se confunde com a seleção do cabeçalho.
- **Como fazer:** renomear em `src/pages/HomePage.tsx:223` para o que a ação realmente faz.
- **Benefício:** evita o clique que o visitante acha que abre a seleção.
- **Referência:** NN/g, rótulos que revelam o resultado.
- **Entregue:** o CTA principal da home virou "Explorar o catálogo" (abre `/catalogo`); "Minha seleção" ficou só no cabeçalho. Coberto por `e2e/home-labels.spec.ts`.
- Depende de: N-059.

### N-073 · [médio · S] · Eventos de orientação
- **O que é:** instrumentar uso de trilha, retorno aos resultados e item de menu ativo.
- **Como fazer:** eventos no componente de trilha e no de retorno, registrados em `src/lib/analytics.ts`.
- **Benefício:** mostra se a orientação nova é usada, por tela.
- **Referência:** prática de instrumentação.
- Depende de: N-051, N-191.

### N-074 · [médio · M] · Testes de orientação
- **O que é:** cobertura de item de menu ativo, título por rota, trilha e retorno com filtros.
- **Como fazer:** novo `e2e/navigation.spec.ts` percorrendo cada seção e exigindo o item marcado como página corrente, o título esperado e a trilha presente nas páginas de segundo nível.
- **Benefício:** impede a regressão silenciosa da orientação, que hoje não tem teste nenhum.
- **Referência:** prática de teste de jornada.
- Depende de: N-051, N-052, N-054, N-061.

---

# Bloco 4 — Transições, carregamento e feedback visual (N-075 a N-100)

## O problema central

A navegação parece travar porque não há feedback nenhum entre a intenção e o resultado. O primeiro desenho é tela branca; a troca de rota apaga o conteúdo e empurra o rodapé; o único indicador de carregamento é desligado pela preferência de menos movimento; nenhuma classe de ação tem estado pressionado, e o realce nativo de toque foi removido no estilo.

### N-075 · [alto · S] · Barra de progresso de rota no topo
- **O que é:** uma barra fina e fixa no topo que aparece quando a troca de rota passa de um limiar curto, evitando piscar em navegação rápida.
- **Como fazer:** novo `src/components/RouteProgress.tsx` montado ao lado do gerenciador de rolagem em `src/App.tsx:106`, reagindo à mudança de localização com atraso de cerca de 150 milissegundos.
- **Benefício:** o clique passa a ter resposta imediata, o que elimina o clique repetido por impressão de travamento.
- **Referência:** Material Design 3, indicadores de progresso lineares.
- **Entregue:** novo `src/components/RouteProgress.tsx` (atraso de 150 ms, `role="progressbar"`, some a cada troca de rota) montado em `src/App.tsx` antes do `Suspense`; CSS `.route-progress` fixo no topo com `z-index: var(--z-notice)`. Testado em `src/components/RouteProgress.test.tsx`.
- **[mockup]**

### N-076 · [alto · M] · Conteúdo inicial no documento em vez de tela branca
- **O que é:** o documento passa a entregar um esqueleto mínimo dentro do contêiner da aplicação, removido quando a aplicação monta.
- **Como fazer:** em `index.html:22-25`, incluir uma barra de topo com a marca e algumas linhas de esqueleto com estilo em linha; `src/main.tsx:6-9` remove o nó ao montar.
- **Benefício:** acaba a tela branca da primeira visita, que é a maior parte da impressão de lentidão.
- **Referência:** padrão de esqueleto de aplicação; Core Web Vitals, primeira pintura com conteúdo.
- **[mockup]**
- **[190]** complementa a etapa de conteúdo servido no shell.

- **Entregue:** `index.html` traz `#app-boot` (topo com a marca + esqueleto em estilo em linha) antes do `#root`, fora dele; `src/main.tsx` remove o nó antes do `createRoot`. Contrato `tests/scripts/app-shell-sem-tela-branca.test.ts`; `dist/index.html` conferido com o esqueleto antes do script.
### N-077 · [alto · M] · Esqueleto por rota, com a silhueta da página de destino
- **O que é:** o bloco único de espera dá lugar a um esqueleto que imita o layout da rota que está carregando.
- **Como fazer:** transformar o bloco de espera de `src/App.tsx:86-88, 109` em um esqueleto que recebe a forma por rota (grade para catálogo, duas colunas para ficha, formulário para orçamento), reaproveitando `src/components/CatalogFeedback.tsx`.
- **Benefício:** o visitante percebe para onde está indo durante a espera, o que reduz a espera percebida.
- **Referência:** NN/g, telas de espera e progresso percebido.
- **[mockup]**

- **Entregue:** `src/components/RouteSkeleton.tsx` + `src/lib/routeSkeletonKind.ts` (grade, ficha, formulário, lista) substituem o bloco único no `Suspense` de `src/App.tsx`, reusando `LoadingSurface` (texto real para leitor de tela). CSS em `src/styles.css`; teste `src/components/RouteSkeleton.test.tsx`.
### N-078 · [alto · M] · Manter a tela atual durante a troca de rota
- **O que é:** em vez de apagar o conteúdo, a tela atual permanece visível e levemente esmaecida até a nova estar pronta.
- **Como fazer:** envolver as navegações programáticas de `src/components/Layout.tsx:138, 169, 172` em uma transição não bloqueante e aplicar o estado de "navegando" ao conteúdo.
- **Benefício:** a navegação deixa de ter um salto de layout a cada clique de menu.
- **Referência:** Material Design 3, continuidade entre telas.
- **Entregue:** a espera da rota usa `RouteTransition` (`src/components/RouteTransition.tsx`), que mantém a área estável, marca `aria-busy` e faz a silhueta surgir por cima com esmaecimento de 0,18 s, desligado em `prefers-reduced-motion`. Coberto por `RouteTransition.test.tsx`.

### N-079 · [alto · S] · Indicador de carregamento que sobrevive à preferência de menos movimento
- **O que é:** hoje a preferência de menos movimento congela o único indicador de carregamento, deixando a tela parecer travada.
- **Como fazer:** dentro do bloco de preferência de menos movimento em `src/styles.css:3962-3971`, reativar os indicadores com uma animação longa de opacidade, que não envolve deslocamento.
- **Benefício:** quem usa a preferência (por enxaqueca, vertigem ou escolha) continua sabendo que o site está trabalhando.
- **Referência:** WCAG 2.3.3 (animação a partir de interação); as diretrizes pedem reduzir movimento, não remover feedback.
- **Entregue:** com `prefers-reduced-motion: reduce`, o indicador de rota passa de pulo para `loading-pulse` (opacidade) e a barra de progresso usa `route-progress-pulse`; ambos com `!important` para vencer a regra global de 0,01 ms. Contrato em `tests/scripts/reduced-motion-feedback.test.ts`.

### N-080 · [alto · S] · Estado pressionado em toda a camada de ação
- **O que é:** nenhum botão ou link do site tem estado pressionado, e o realce nativo de toque foi removido.
- **Como fazer:** um bloco de estado ativo para as classes de ação existentes, próximo à definição de botão em `src/styles.css:439`, revertendo a remoção do realce em `:285-287` ou substituindo-a por um estado próprio.
- **Benefício:** no celular, cada toque passa a ter confirmação imediata, o que reduz toques repetidos.
- **Referência:** Material Design 3, estados de interação; Apple HIG, feedback de toque.
- **Entregue:** realce nativo mantido removido (`src/styles.css`), com estado próprio em `.button:active`, `.nav-link:active`, `.text-link:active`, `.mobile-filter-trigger:active`, `.selection-button:active`, atalhos da home e ações do cartão de produto: só escurece (`filter: brightness(0.9)`) e zera o deslocamento, sem violar o menos movimento. Contrato em `tests/scripts/reduced-motion-feedback.test.ts`.
- **[mockup]**

### N-081 · [alto · S] · Indicador de envio no botão do briefing
- **O que é:** o envio do briefing muda apenas o texto do botão, sem indicador de progresso e sem anúncio para leitor de tela.
- **Como fazer:** indicador circular dentro do próprio botão, mantendo largura e texto, em `src/pages/QuotePage.tsx:549`, mais uma região de status anunciando o envio. **Corrigido na verificação:** a premissa anterior, de que o estilo anulava a pista de bloqueio, é falsa. O conjunto de campos em `src/pages/QuotePage.tsx:526` realmente desabilita o botão durante o envio, e `src/styles.css:446-449` aplica cursor de espera e opacidade reduzida. O que falta é só o indicador de progresso e o anúncio.
- **Benefício:** reduz envio duplicado e a dúvida "clicou ou não?" no momento mais importante do funil.
- **Referência:** NN/g, feedback de envio de formulário; WCAG 4.1.3.
- **Entregue:** o botão passa a ter `aria-busy` e um indicador circular (`.submit-spinner`, `@keyframes submit-spin`) ao lado de "Enviando o briefing…", mantendo largura e texto; região `role="status"` anuncia "Enviando o briefing." para leitor de tela. E2E de `e2e/smoke.spec.ts` ajustados para o novo rótulo.
- **[mockup]** acrescentado em revisão: o indicador é elemento visual novo no botão principal.

### N-082 · [alto · S] · Mesmo indicador no formulário de contato
- **O que é:** o formulário de contato recebe o mesmo tratamento de envio do briefing.
- **Como fazer:** aplicar o padrão de `N-081` ao botão de envio de `src/components/ConversationForm.tsx`, com o estilo correspondente.
- **Benefício:** consistência entre os dois formulários de conversão.
- **Referência:** NN/g, consistência de feedback.
- Depende de: N-081.
- **Entregue:** mesmo padrão do briefing em `src/components/ConversationForm.tsx` (indicador, `aria-busy` e anúncio "Enviando sua mensagem."). O aviso de rascunho virou `aria-live="polite"` para a região de envio ter status identificável; contrato em `tests/scripts/reduced-motion-feedback.test.ts`.
- **[mockup]** mesma razão de N-081.

### N-083 · [alto · M] · Pré-carregar a rota pela intenção
- **O que é:** nenhuma rota é pré-carregada: todo primeiro clique paga o download do pedaço de código da página.
- **Como fazer:** novo `src/components/PrefetchLink.tsx` que, ao passar o ponteiro ou receber foco, dispara a mesma importação da rota; usar nos links de menu de `src/components/Layout.tsx:156-159, 194-197`.
- **Benefício:** o clique de menu passa a abrir quase imediatamente, sem mudar nada no servidor.
- **Entregue:** `src/components/PrefetchLink.tsx` dispara uma vez ao passar o ponteiro ou receber foco, via `src/lib/routePrefetch.ts` (mesmas importações do `lazy()`); usado nos dois menus de `src/components/Layout.tsx`. Com economia de dados ou rede 2G o download só começa no clique. Testes em `src/lib/routePrefetch.test.ts` e `src/components/PrefetchLink.test.tsx`.
- **Referência:** padrão de pré-carregamento por intenção.

### N-084 · [alto · S] · Erro de rota dentro do layout
- **O que é:** um erro de renderização derruba o site inteiro: sem cabeçalho, sem menu, sem saída.
- **Como fazer:** inverter a ordem em `src/App.tsx:107-108`, com a barreira de erro dentro do layout, envolvendo apenas o conteúdo; em `src/components/AppErrorBoundary.tsx:29-38`, usar um bloco de alerta em vez de substituir o conteúdo principal, com ações de recarregar e voltar.
- **Benefício:** o visitante sempre tem como sair da tela de erro.
- **Referência:** NN/g, recuperação de erro.
- **[190]** mesma etapa do plano técnico.
- **Entregue:** a barreira já ficava dentro do layout (E-172); agora `src/components/AppErrorBoundary.tsx` devolve um `section` com `aria-labelledby` em vez de tomar o lugar do conteúdo principal, o `h1` tem `id` e há a saída "Voltar ao início" ao lado de recarregar. O `min-height` do bloco deixa de forçar 100svh dentro do layout. Teste em `src/components/AppErrorBoundary.test.tsx`.

### N-085 · [alto · S] · Esqueleto do produto alinhado ao layout real
- **O que é:** o esqueleto da ficha não corresponde ao layout final, o que garante deslocamento de layout em toda abertura de produto.
- **Como fazer:** alinhar as colunas e o espaçamento do esqueleto em `src/styles.css:2327-2339` ao layout real de `:1879-1884`, e reservar o espaço da trilha no bloco de espera de `src/pages/ProductPage.tsx:127`.
- **Benefício:** a ficha para de pular quando o conteúdo chega, o que hoje faz o visitante clicar no lugar errado.
- **Referência:** Core Web Vitals, deslocamento cumulativo de layout.
- **Entregue:** o esqueleto da ficha passou a usar as mesmas três colunas de `.product-detail` (`1.2fr / 0.85fr / 1fr`, 24px), com os mesmos pontos de quebra (duas colunas e uma coluna), e reserva a linha da trilha (`src/styles.css`, `.product-loading*`; `src/pages/ProductPage.tsx`).

### N-086 · [médio · S] · Esqueleto da ficha anunciado para leitor de tela
- **O que é:** o esqueleto da ficha é mudo, ao contrário do do catálogo, que já anuncia.
- **Como fazer:** aplicar o mesmo contrato de região de status e estado ocupado em `src/pages/ProductPage.tsx:126-128`, marcando os quadros internos como decorativos.
- **Benefício:** quem usa leitor de tela sabe que a página está carregando em vez de encontrar silêncio.
- **Referência:** WCAG 4.1.3; WAI-ARIA, estado ocupado.
- **Entregue:** a ficha usa `ProductDetailSkeleton` sobre `LoadingSurface`, com rótulo "Carregando produto", `aria-busy` e quadros `aria-hidden`; a grade de produtos passou pelo mesmo componente. Teste em `src/components/CatalogFeedback.test.tsx`.

### N-087 · [médio · S] · Contrato único de acessibilidade dos esqueletos
- **O que é:** extrair o padrão de superfície de carregamento para um componente, para que cada esqueleto novo nasça anunciado.
- **Como fazer:** um componente de superfície de carregamento em `src/components/CatalogFeedback.tsx`, usado por catálogo, ficha, relacionados, filtros e prévias da home.
- **Benefício:** acaba a divergência entre esqueletos anunciados e mudos.
- **Referência:** prática de sistema de design.
- **Entregue:** `LoadingSurface` em `src/components/CatalogFeedback.tsx` concentra região de status, texto só para leitor de tela e moldura decorativa; usado pela grade de produtos e pela ficha. Novos esqueletos nascem anunciados usando o mesmo componente.
- Depende de: N-086.

### N-088 · [médio · S] · Região de espera com texto real
- **O que é:** a região de espera de rota não tem texto, então o anúncio é improvável.
- **Como fazer:** incluir um texto só para leitor de tela em `src/App.tsx:86-88`, mantendo os quadros visuais como decorativos.
- **Benefício:** o anúncio de carregamento passa a acontecer de fato.
- **Referência:** WCAG 4.1.3.
- Depende de: N-077.

- **Entregue:** `RouteFallback` em `src/App.tsx` anuncia "Carregando página…" em `sr-only` e os três quadros são `aria-hidden`; contrato em `src/components/RouteFallback.test.tsx`.
### N-089 · [médio · M] · Transições de elemento entre lista e ficha
- **O que é:** a imagem do cartão e a imagem da ficha passam a ser percebidas como o mesmo objeto durante a navegação, como camada progressiva onde o navegador suportar.
- **Como fazer:** nomear a transição na imagem de `src/components/ProductCard.tsx:31` e na imagem principal de `src/components/ProductGallery.tsx:70-72`, com as regras correspondentes no estilo, respeitando a preferência de menos movimento.
- **Benefício:** continuidade visual entre lista e detalhe, que é a transição mais repetida do site.
- **Referência:** especificação de transições de visualização; Material Design 3, transição de container.
- **Entregue:** imagem do cartão (`src/components/ProductCard.tsx`) e imagem principal da ficha (`src/components/ProductGallery.tsx`) compartilham `viewTransitionName: product-photo`; `src/styles.css` define a duração da transição e a reduz a 1 ms com menos movimento. Camada progressiva: onde o navegador não suporta, nada muda.
- **[mockup]**

### N-090 · [médio · S] · Paginar e filtrar sem apagar a grade
- **O que é:** hoje qualquer mudança de filtro substitui a grade por esqueleto; passa a esmaecer o resultado anterior enquanto o novo carrega.
- **Como fazer:** em `src/pages/CatalogPage.tsx:74-80`, usar esqueleto apenas quando não há nada em tela, e aplicar um estado de atualização à grade existente nos demais casos.
- **Benefício:** o visitante mantém a referência visual do que estava vendo ao refinar a busca.
- **Referência:** NN/g, atualização de listas sem perda de contexto.
- **[mockup]**

- **Entregue:** `src/pages/CatalogPage.tsx` só monta `ProductGridSkeleton` quando `catalogLoading && !catalog.stale`; ao refinar, a grade anterior fica com a classe `is-updating` (opacidade 0,55) e `aria-busy`, sem sumir. Contrato em `tests/scripts/catalogo-refino-sem-esqueleto.test.ts`; E2E `smoke.spec.ts -g "catálogo"` verde.

### N-091 · [médio · S] · Comportamento de rolagem respeitando a preferência de movimento
- **O que é:** a rolagem suave programática ignora a preferência de menos movimento.
- **Como fazer:** novo `src/lib/scrollBehavior.ts` com a decisão centralizada, usado em `src/lib/useCatalogPageState.ts:262-268` e nos demais pontos de rolagem programática.
- **Benefício:** quem tem sensibilidade a movimento não é levado por uma rolagem longa animada.
- **Referência:** WCAG 2.3.3.
- **[190]** mesma etapa do plano técnico.

- **Entregue:** `src/lib/scrollBehavior.ts` centraliza a decisão (`scrollBehavior`/`scrollToTop` com `prefers-reduced-motion`), usado em `src/lib/useCatalogPageState.ts` e `src/components/BackToTop.tsx`. Teste `src/lib/scrollBehavior.test.ts`.
### N-092 · [médio · S] · Mensagem escalonada para espera longa
- **O que é:** entre o início da espera e o tempo limite não há comunicação; o visitante conclui que travou.
- **Como fazer:** novo `src/lib/useSlowLoadingNotice.ts` que, após alguns segundos, mostra uma linha de explicação em `src/pages/CatalogPage.tsx:63` e no envio de `src/pages/QuotePage.tsx:549`.
- **Benefício:** transforma espera silenciosa em espera explicada, que é tolerada por muito mais tempo.
- **Referência:** NN/g, limites de tempo de resposta.

- **Entregue:** `src/lib/useSlowLoadingNotice.ts` (6 s); aviso em `src/pages/CatalogPage.tsx` (`.catalog-slow-note`) e no envio de `src/pages/QuotePage.tsx` (`.quote-submit-note`), com CSS em `src/styles.css`. Teste `src/lib/useSlowLoadingNotice.test.tsx`.
### N-093 · [médio · S] · Nova tentativa com estado próprio
- **O que é:** o botão de tentar novamente não mostra que está tentando, então o visitante clica várias vezes.
- **Como fazer:** aceitar um estado de tentativa em `src/components/CatalogFeedback.tsx:21-30`, usado por `src/pages/CatalogPage.tsx:75` e `src/pages/ProductPage.tsx:130`.
- **Benefício:** menos chamadas repetidas e menos impressão de falha.
- **Referência:** NN/g, feedback de ação.

- **Entregue:** `CatalogError` em `src/components/CatalogFeedback.tsx` passa a mostrar "Tentando novamente…", `disabled`, `aria-busy` e região `role="status"` enquanto a nova consulta corre. Teste `src/components/CatalogFeedback.test.tsx`.
### N-094 · [baixo · S] · Declarar as dimensões da imagem ampliada
- **O que é:** a ampliação de foto não declara dimensões no elemento, ao contrário da imagem principal e da miniatura.
- **Como fazer:** declarar largura e altura em `src/components/ProductGallery.tsx:89`, espelhando o que já existe em `:71` e `:83`.
- **Benefício:** consistência entre os três pontos da galeria e proporção correta antes do download.
- **Corrigido na verificação:** não há deslocamento de layout aqui. `src/styles.css:1979-1984` já fixa a caixa da imagem ampliada, então a falta dos atributos não move nada. O impacto caiu de médio para baixo.
- **Referência:** especificação de HTML, dimensões intrínsecas de imagem.
- **[190]** mesma etapa do plano técnico.

- **Entregue:** a imagem ampliada e a principal declaram `width="760" height="760"` em `src/components/ProductGallery.tsx`; contrato em `tests/scripts/galeria-dimensoes.test.ts`.
### N-095 · [médio · S] · Foco no título ao chegar à confirmação
- **O que é:** a tela de sucesso rola para o topo mas não recebe foco nem é anunciada.
- **Como fazer:** dar foco programático ao título do painel de sucesso em `src/pages/QuotePage.tsx:402`, no mesmo efeito que rola para o topo, seguindo o padrão já usado no questionário de campanha.
- **Benefício:** quem usa leitor de tela sabe que o envio foi concluído.
- **Referência:** WCAG 2.4.3; WAI-ARIA, mensagens de status.

- **Entregue:** no modo e-mail o envio não sai da página: `src/pages/QuotePage.tsx: o estado `emailSuccess` mostra "Falta só o envio do e-mail.", leva o foco ao título e reabre o link `mailto`; teste em `src/pages/QuotePage.context.test.tsx`.
### N-096 · [médio · S] · Instrumentar falha de carregamento
- **O que é:** falhas de carregamento de catálogo, ficha, relacionados e pedaços de código não são registradas.
- **Como fazer:** acrescentar o evento com superfície e motivo ao mapa de `src/lib/analytics.ts:4-46` e disparar em `src/lib/useCatalogPageState.ts:228-239` e `src/pages/ProductPage.tsx:129`.
- **Benefício:** permite saber se a impressão de lentidão é erro de rede ou de servidor.
- **Referência:** prática de observabilidade de cliente.
- Depende de: N-191.

- **Entregue:** catálogo, ficha, relacionados e home já emitem `load_failed`/`load_retried` via `CatalogError`; faltava o pedaço de código. Novo `src/lib/chunkFailure.ts` (chamado pela barreira de rota em `src/App.tsx`) registra `surface: 'chunk'` com `reason: network` quando o navegador está offline e evita contar a mesma falha repetida pelo `lazy()`. Teste em `src/lib/chunkFailure.test.ts`.
### N-097 · [baixo · S] · Transição de entrada do painel respeitando a preferência
- **O que é:** as sobreposições entram sem transição declarada e sem alternativa para quem reduz movimento.
- **Como fazer:** declarar a transição de entrada e saída no componente único de sobreposição, com variante sem deslocamento sob a preferência de menos movimento.
- **Benefício:** abertura e fechamento ficam legíveis em vez de instantâneos.
- **Referência:** Material Design 3, movimento de painéis.
- Depende de: N-032.
- **[mockup]**

- **Entregue:** `src/styles.css` declara a entrada do fundo (`backdrop-in`) e do painel (`drawer-in`) e, sob `prefers-reduced-motion: reduce`, troca o deslocamento por esmaecimento (`drawer-fade-in`). Contrato `tests/scripts/sobreposicao-transicao.test.ts`; E2E de sobreposição verde.
### N-098 · [baixo · S] · Transição de hover e foco somente onde há ponteiro
- **O que é:** transições e estados de passagem aplicados em dispositivos de toque criam camadas e efeitos que não fazem sentido.
- **Como fazer:** condicionar as regras de passagem do mouse ao suporte real a ponteiro, começando pelos cartões de produto.
- **Benefício:** menos trabalho de composição no celular e menos estados presos depois do toque.
- **Referência:** consultas de mídia de ponteiro.
- **[190]** relacionado à etapa de modo de mesclagem nos cartões.

- **Entregue:** as regras de passagem de `.product-card` mudaram para `@media (hover: hover) and (pointer: fine)` no fim de `src/styles.css`; contrato em `tests/scripts/reduced-motion-feedback.test.ts`.
### N-099 · [médio · S] · Testes de feedback de navegação
- **O que é:** cobertura de barra de progresso, esqueleto por rota, estado de envio e anúncio de rota.
- **Como fazer:** casos em `e2e/smoke.spec.ts` com rede desacelerada: conferir a barra de progresso visível na troca de rota, o esqueleto correspondente à rota, o botão de envio em estado de envio e o anúncio da nova página.
- **Benefício:** garante que o feedback não desapareça na próxima mudança.
- **Referência:** prática de teste de jornada.
- Depende de: N-075, N-077, N-081, N-055.

- **Entregue:** três casos ao fim de `e2e/smoke.spec.ts` (`N-099`): barra de progresso sob rede lenta sem piscar o esqueleto, anúncio da nova página na região viva e botão de envio com `aria-busy`/`disabled` durante a solicitação.
### N-100 · [médio · S] · Orçamento de deslocamento de layout nas rotas principais
- **O que é:** um teto declarado de deslocamento de layout para home, catálogo e ficha, verificado no CI.
- **Como fazer:** acrescentar a medição ao gate de performance em `.github/workflows/quality.yml` e `scripts/check-performance-budget.mjs`, nas três rotas.
- **Benefício:** impede que um esqueleto desalinhado ou uma imagem sem dimensão volte sem ser notado.
- **Referência:** Core Web Vitals.
- **[190]** mesma etapa do plano técnico.
- Depende de: N-085, N-094.

---

# Bloco 5 — Consistência, padrões de interface e micro-interações (N-101 a N-118)

## O problema central

Não existe um sistema: existem duas camadas de design no mesmo arquivo de estilo (`src/styles.css:235` e `:3999` definem o mesmo conjunto de variáveis; `:426` e `:4067` definem o mesmo botão), dez variantes de botão sem papel declarado, e um conjunto de classes que não existe em lugar nenhum. O mesmo destino tem três nomes e o mesmo nome tem dois destinos.

- **Entregue:** o orçamento de deslocamento de layout é verificado por `npm run check:performance-budget`, rodado no gate `npm run check` do CI.
### N-101 · [alto · S] · Botões do back-office sem estilo nenhum
- **O que é:** o back-office usa classes de botão que não existem no projeto, então 11 botões aparecem sem nenhum estilo.
- **Como fazer:** trocar as ocorrências de `src/pages/BackofficePage.tsx:113, 119, 129, 141, 188, 194, 247, 248, 257, 283, 356, 389, 567` para as variantes reais do sistema. **Verificado por leitura direta nesta sessão:** `grep "\.btn" src/styles.css` não retorna nada, e 11 linhas do arquivo usam essas classes.
- **Benefício:** a tela que a equipe comercial usa todo dia deixa de ter botões sem aparência de botão.
- **Referência:** Material Design 3, botões e hierarquia de ação.

- **Entregue:** os 11 botões de `src/pages/BackofficePage.tsx` usam `button` + `button--outline|dark` + `button--compact`, todas definidas em `src/styles.css:219-227,1552,2444`; nenhuma classe `btn*` sem regra. Contrato `tests/ui/botoes-backoffice.test.ts` (2 casos: variantes existem no CSS, todo `<button>` carrega a classe base).

### N-102 · [alto · M] · Reduzir as variantes de botão a quatro papéis declarados
- **O que é:** dez variantes sem regra de uso passam a quatro papéis: principal, secundário, terciário e discreto.
- **Como fazer:** renomear por papel no bloco de variantes de `src/styles.css:451-520`, mantendo os nomes antigos como apelido por um ciclo, e fundir a camada duplicada de `:4067-4096`.
- **Benefício:** cada tela passa a ter uma única ação principal visível, o que é o fator mais forte na escolha do visitante.
- **Referência:** Material Design 3, ênfase de botão.
- **[mockup]**

- **Entregue:** `src/styles.css` (bloco N-102, antes do indicador do menu) declara os quatro papéis `button--primary|secondary|tertiary|quiet`; os nomes antigos (`green`, `dark`, `outline`, `light`, `glass`, `ghost-light`, `selected`, `wide`) seguem como apelido por um ciclo. Contrato `tests/ui/tokens-e-botoes-unicos.test.ts` (6 casos).

### N-103 · [alto · M] · Eliminar a camada de design duplicada
- **O que é:** variáveis, botão e chamada final estão definidos duas vezes no mesmo arquivo, com valores diferentes, e a segunda definição vence por ordem.
- **Como fazer:** consolidar os dois blocos de variáveis (`src/styles.css:235` e `:3999`), as duas definições de botão (`:426` e `:4067`) e as duas da chamada final (`:1427` e `:4895`), mantendo os valores da camada vencedora e movendo para ela o que só existe na primeira.
- **Benefício:** mudar uma cor passa a ter efeito previsível; hoje depende de qual bloco vence.
- **Referência:** prática de sistema de design.
- **[190]** relacionado à etapa de tokens duplicados.

- **Entregue:** `src/styles.css:96-111` deixou de redeclarar as 15 cores/raios/sombras que a camada "Gen Z" (`:root` em `~1505`) já define — só ficam ali `--font-display`, `--danger`, `--header-height`, escala `--z-*` (agora `color/background` usam `var(--ink)`/`var(--paper)`); `.final-cta` base guarda só `color/background` e a camada vencedora o posicionamento, sem `background` duplicado; peso do `h2` declarado uma vez. Contrato `tests/ui/tokens-e-botoes-unicos.test.ts` (2 casos N-103).

### N-104 · [alto · S] · Indicador de seção atual no menu de celular
- **O que é:** o item ativo no menu de celular não recebe a classe que o marca, e o indicador do desktop é um sublinhado que não funciona em lista vertical.
- **Como fazer:** aplicar a mesma expressão de estado ativo de `src/components/Layout.tsx:158` na linha 196, e criar um indicador próprio para a lista vertical em `src/styles.css:744-751` (barra lateral ou marcador), baseado na marcação de página corrente.
- **Benefício:** orientação no dispositivo onde o menu é mais usado.
- **Referência:** Material Design 3, item de navegação ativo.
- Depende de: N-052.
- **[mockup]**

- **Entregue:** `src/components/Layout.tsx:268-273` usa `className={`nav-link ${active ? 'nav-link--active' : ''}`}` com `aria-current`, a mesma expressão de estado do desktop; `src/styles.css` (após a regra de `.mobile-nav nav a[aria-current=page]`) desliga o sublinhado vertical e mantém a barra `inset 3px 0 0 var(--green)`. Contrato `tests/ui/menu-celular-ativo.test.ts` (2 casos).

### N-105 · [alto · S] · Glossário de rótulos em um só arquivo
- **O que é:** cinco palavras nomeiam o mesmo objeto de negócio: orçamento, briefing, proposta, pedido e solicitação. E "minha seleção" nomeia dois destinos.
- **Como fazer:** um arquivo de rótulos consumido por `src/components/Layout.tsx:14, 147, 177, 198, 216, 221`, `src/components/QuoteDrawer.tsx:267`, `src/pages/HomePage.tsx:211`, `src/pages/CatalogsPage.tsx:285`, `src/pages/BackofficePage.tsx:179` e `src/pages/ProductPage.tsx:141`.
- **Benefício:** o visitante deixa de precisar deduzir que dois nomes são a mesma coisa.
- **Referência:** NN/g, consistência de terminologia.
- Equivalente a N-058; executar uma das duas.

- **Entregue:** executada junto com N-058 (equivalente). A fonte única é `src/lib/navigation.ts` (`navSections`, `navLabelFor`) + `QUOTE_PAGE_LABEL`/`CUSTOMER_AREA_LABEL`, consumida por layout, rodapé, páginas e índice; o teste de vocabulário garante rótulo único por rota e que "Minha seleção" não nomeia a página de orçamento. Contrato `tests/ui/vocabulario-navegacao.test.ts` (4 casos N-058/N-059).

### N-106 · [alto · S] · Navegação principal enxugada
- **O que é:** o menu tem sete itens, dois deles institucionais, que competem com os caminhos de conversão.
- **Como fazer:** manter no cabeçalho catálogo, coleções, datas comemorativas, montar kit e tendências; deixar sobre e contato apenas no rodapé, onde já existem (`src/components/Layout.tsx:13-21`).
- **Benefício:** menos escolhas no topo, mais peso para os caminhos que levam ao orçamento.
- **Referência:** NN/g, limites de navegação principal.
- **[mockup]**
- **Entregue:** `src/lib/navigation.ts:37-38` marca `/sobre` e `/contato` com `inMenu: false` (seguem em `inFooter: true` e no rodapé `src/components/Layout.tsx:293-307`). Contrato `tests/ui/vocabulario-navegacao.test.ts` (2 casos N-106: menu sem institucionais, rodapé com eles); E2E `e2e/smoke.spec.ts:1736` clica pelo rodapé.

### N-107 · [médio · S] · Acesso permanente à seleção no celular
- **O que é:** o botão flutuante de seleção aparece apenas quando há itens, então o visitante não aprende que ele existe.
- **Como fazer:** manter o botão em estado educativo e reduzido quando a seleção está vazia, em `src/components/Layout.tsx:259-263` e `src/styles.css:2656-2682`.
- **Benefício:** o visitante descobre o mecanismo de seleção antes de precisar dele.
- **Referência:** Material Design 3, botão de ação flutuante.
- **[mockup]**

- **Entregue:** `src/components/Layout.tsx:246` renderiza o `selection-button` sempre e acrescenta `selection-button--empty` quando `cart.itemCount === 0`; `src/styles.css` (bloco ≤1360px) reduz o estado vazio para 44×44 mantendo-o no cabeçalho, ensinando o mecanismo antes de precisar dele. Contrato `tests/ui/selecao-visivel.test.ts`.

### N-108 · [médio · S] · Estado ativo e foco próprios nos botões
- **O que é:** o botão não tem estado pressionado nem anel de foco próprio.
- **Como fazer:** completar os estados em `src/styles.css:426-520`, com variante sem deslocamento sob a preferência de menos movimento.
- **Benefício:** cada ação passa a confirmar que foi acionada.
- **Referência:** Material Design 3, estados de interação.
- Equivalente a N-080; executar uma das duas.

- **Entregue:** coberto por N-080 (estado pressionado `.button:active`/demais camadas de ação, contrato `tests/scripts/reduced-motion-feedback.test.ts`); o foco próprio vem de `:focus-visible` global (`src/styles.css:148-151`) e o deslocamento de hover já é zerado sob menos movimento. Nada novo necessário.

### N-109 · [médio · S] · Estados do botão de texto
- **O que é:** o botão de texto não tem estado de passagem nem desabilitado, mas é usado com desabilitado.
- **Como fazer:** acrescentar as regras em `src/styles.css:538-553`.
- **Benefício:** ações secundárias deixam de parecer inativas quando estão ativas, e vice-versa.
- **Referência:** Material Design 3, botão de texto.

- **Entregue:** `src/styles.css:230-231` (após `.text-button--danger`) acrescenta `.text-button:hover:not(:disabled)` (verde escuro) e `.text-button:disabled` (cinza, opacidade 0.6, `not-allowed`) — antes o botão de texto era usado com `disabled` em 3 pontos sem estado próprio. Contrato `tests/ui/estados-botao.test.ts`.

### N-110 · [médio · S] · Cursor coerente com o motivo do bloqueio
- **O que é:** todo botão desabilitado mostra cursor de espera, inclusive os que não esperam rede.
- **Como fazer:** em `src/styles.css:442-445`, usar cursor de ação indisponível no desabilitado e reservar o de espera para o estado de ocupado declarado.
- **Benefício:** o visitante distingue "não pode" de "estou processando".
- **Referência:** convenção de cursores.

- **Entregue:** `src/styles.css:201-204`: `.button:disabled`/`[aria-disabled=true]` passam a `cursor: not-allowed`; `cursor: progress` fica só em `.button[aria-busy=true]:disabled` (estado ocupado declarado, ex.: botão do briefing) e `.button[aria-disabled=true]:not(:disabled)` (anexo processando) também usa `not-allowed`. Contrato `tests/ui/estados-botao.test.ts`.

### N-111 · [médio · S] · Alvo de "adicionar" do cartão de produto
- **O que é:** o alvo de adicionar tem 40 pixels no celular, abaixo do mínimo recomendado.
- **Como fazer:** elevar o alvo no bloco de tela pequena que já trata o rodapé do cartão em `src/styles.css:3865-3867`, sem mudar a aparência do botão.
- **Benefício:** menos toques errados na ação mais repetida do catálogo.
- **Referência:** WCAG 2.5.8; Apple HIG e Material Design 3, tamanho de alvo.
- **[mockup]**

- **Entregue:** `src/styles.css:435-436` (dentro do `@media (max-width: 760px)`, junto ao rodapé do cartão) eleva `.product-card__actions > .button` a `min-height: 44px` sem alterar o `button--compact` global. Contrato `tests/ui/alvos-e-rodape.test.ts`.

### N-112 · [médio · S] · Navegação secundária do rodapé com alvo e estado
- **O que é:** 17 links de rodapé sem altura mínima e sem indicação de página atual.
- **Como fazer:** altura mínima e espaçamento em `src/styles.css:3702-3712`, e marcação de página corrente nos links de `src/components/Layout.tsx:214-243`.
- **Benefício:** o rodapé passa a ser navegável no celular e orienta como o menu.
- **Referência:** WCAG 2.5.8 e 3.2.3.
- **[mockup]** acrescentado em revisão: muda altura e espaçamento de 17 links visíveis.

- **Entregue:** `src/styles.css:1266-1267` dá `min-height: 44px` e `inline-flex` aos 17 links do rodapé e marca `[aria-current=page]`; `src/components/Layout.tsx:293-307` passa `aria-current={location.pathname === ... ? 'page' : undefined}` no bloco "Explore" e em Como funciona/Contato/Privacidade. Contrato `tests/ui/alvos-e-rodape.test.ts` (2 casos).

### N-113 · [médio · S] · Contato acessível no celular
- **O que é:** telefone e contato por mensagem desaparecem por completo no celular.
- **Como fazer:** acrescentar um bloco de contato ao fim da navegação de celular em `src/components/Layout.tsx:200`, reaproveitando os destinos já usados no cabeçalho.
- **Benefício:** o canal mais usado em compra B2B volta a existir no dispositivo mais usado.
- **Referência:** NN/g, acesso a contato em site de serviço.
- **[mockup]**

- **Entregue:** `src/components/Layout.tsx` (fim do `nav` do menu de celular) ganhou o bloco `.mobile-nav-contact` com telefone (`commercialPhoneHref`, icone `Phone`) e WhatsApp (`buildDefaultWhatsAppHref`, icone `MessageCircle`, evento `whatsapp_opened` com novo `placement: mobile_menu` em `src/lib/analytics.ts:54`); `src/styles.css` da alvo de 48px. Contrato `tests/ui/contato-no-celular.test.ts`.

### N-114 · [médio · S] · Botão de fechar único para as sobreposições
- **O que é:** cada sobreposição tem seu próprio botão de fechar, com tamanhos e nomes diferentes.
- **Como fazer:** um componente de botão de fechar usado em `src/components/Layout.tsx:269, 276`, `src/pages/CommemorativeDatesPage.tsx:337, 347`, `src/components/QuoteDrawer.tsx` e `src/components/ProductGallery.tsx`.
- **Benefício:** o visitante encontra o fechar no mesmo lugar e com o mesmo tamanho em toda sobreposição.
- **Referência:** prática de sistema de design.
- Depende de: N-032.

- **Entregue:** novo `src/components/OverlayCloseButton.tsx` (46x46, icone decorativo, rotulo obrigatorio) usado nos avisos do Layout, no aviso de data removida e no detalhe da data comemorativa, no painel da selecao (`QuoteDrawer`) e na foto ampliada (`ProductGallery`); `.overlay-close` em `src/styles.css`. Contrato `tests/ui/fechar-unico.test.ts` (5 casos).

### N-115 · [médio · M] · Um só padrão de chip de filtro
- **O que é:** quatro famílias de botão de filtro com aparências diferentes para a mesma função.
- **Como fazer:** uma classe de chip com estado pressionado, substituindo as variantes de `src/styles.css:96, 6158`, `src/pages/CatalogsPage.tsx:241-247` e `src/pages/CommemorativeDatesPage.tsx`.
- **Benefício:** o visitante reconhece o que é filtro e o que está ativo em qualquer tela.
- **Referência:** Material Design 3, chips de filtro.
- **[mockup]**
- **Entregue:** `src/styles.css:23` define a base única do chip (`.catalog-theme-filter button, .dates-audiences button, .profile-filter button`) e a regra de ativo nas três famílias; `.profile-filter button` e `.dates-audiences button` em `src/pages/commemorative.css` deixaram de redeclarar altura, borda e ativo. Contrato: `tests/ui/chip-de-filtro-unico.test.ts`.

### N-116 · [baixo · S] · Âncoras de rolagem diferentes de troca de rota
- **O que é:** âncoras que rolam na mesma página têm exatamente a aparência dos chamados que trocam de rota.
- **Como fazer:** ícone de direção para baixo e um modificador próprio nas âncoras de `src/pages/CatalogsPage.tsx:204`, `src/pages/CommemorativeDatesPage.tsx:292` e `src/pages/HomePage.tsx:177`, reservando a seta para a direita para navegação.
- **Benefício:** o visitante sabe se o clique troca de página ou desce na mesma.
- **Referência:** Material Design 3, ícones de direção.
- **Entregue:** âncoras de mesma página em `HomePage.tsx` (2), `CatalogsPage.tsx` e `CommemorativeDatesPage.tsx` usam `button--scroll` e `ArrowDown` com `aria-hidden`; a seta da direita ficou só em `<Link>`. CSS com deslocamento no hover e `prefers-reduced-motion`. Contrato: `tests/ui/ancoras-de-rolagem.test.ts` (4 âncoras verificadas).

### N-117 · [baixo · S] · Variante de link declarada de fato
- **O que é:** uma variante de link é usada em uma página mas nunca definida no estilo, e há regras mortas no ponto de quebra de celular.
- **Como fazer:** definir a variante junto das demais em `src/styles.css:533` e remover as regras mortas de `:6410-6412`.
- **Benefício:** o link em fundo escuro deixa de herdar a cor errada.
- **Referência:** prática de sistema de design.
- **Entregue:** `.text-link--light` declarada em `src/styles.css` (branco com sublinhado ácido, hover ácido) e aplicada em `CommemorativeDatesPage.tsx` no bloco escuro; as linhas citadas no plano não existem mais (arquivo com 2770 linhas), então não havia regra morta a remover. Contrato: `tests/ui/foco-e-variantes-de-link.test.ts`.

### N-118 · [médio · S] · Documentar o sistema de navegação no próprio repositório
- **O que é:** registrar as variantes válidas de botão, o glossário de rótulos e a política de retorno onde quem implementa vai ler.
- **Como fazer:** uma seção no arquivo de convenções do projeto (`.claude/skills/promo-brindes-v1/SKILL.md` e a cópia em `.agents/`), com três tabelas curtas. Rodar `npm run agents:instructions:check` no mesmo PR.
- **Benefício:** a próxima tela nasce consistente sem depender de quem a escreve.
- **Referência:** prática de sistema de design.
- Depende de: N-102, N-105, N-028.

---

# Bloco 6 — Acessibilidade e inclusão na navegação (N-119 a N-138)

## O problema central

A navegação por teclado quebra em três pontos: campos de busca que perdem o indicador de foco por completo, opções de sugestão que são botões focáveis dentro de um padrão que não admite isso, e sobreposições que declaram ser modais sem neutralizar o resto da página. A troca de rota move o foco, mas não anuncia nada.
- **Entregue:** seção "Sistema de navegação" em `.claude/skills/promo-brindes-v1/SKILL.md` e cópia idêntica em `.agents/skills/` com as três tabelas (papéis de botão, âncoras/foco, retorno). `npm run agents:instructions:check` OK. Contrato: `tests/ui/documentacao-de-navegacao.test.ts`.

### N-119 · [alto · S] · Devolver o indicador de foco aos campos de busca
- **O que é:** a busca de celular e o controle de quantidade removem o contorno de foco sem colocar nada no lugar.
- **Como fazer:** remover a anulação do contorno em `src/styles.css:764-769` e `:2240-2249`, deixando o padrão global agir, ou espelhar o anel já usado nos outros campos.
- **Benefício:** quem navega por teclado volta a ver onde está nos dois controles mais usados.
- **Referência:** WCAG 2.4.7 (foco visível).
- **Entregue:** `src/styles.css` devolve o anel a `mobile-search`, `catalog-search`, `filter-search`, `customer-dashboard__filters` e `kit-builder-search` via `:focus-within`, e a `.quantity-control`. Contrato em `tests/ui/foco-e-variantes-de-link.test.ts`.

### N-120 · [alto · S] · Token único de anel de foco
- **O que é:** o anel de foco dos campos muda de intensidade entre telas e em uma delas fica abaixo do contraste mínimo.
- **Como fazer:** um token de anel de foco nas variáveis de `src/styles.css:239`, aplicado nas quatro regras de `:662-667, 881-884, 1486-1488, 5164-5167`, com variante clara para os blocos escuros, no padrão já usado no rodapé.
- **Benefício:** o foco fica igualmente visível em fundo claro e escuro.
- **Referência:** WCAG 2.4.11 e 1.4.11 (contraste não textual).
- Depende de: N-119.
- **Entregue:** tokens `--focus-ring-color`, `--focus-ring` e `--focus-halo` no `:root`; `:focus-visible` global e as cinco regras de halo azul (`rgb(0 133 202 / …)` e `rgb(27 76 255 / 0.14)`) passam a usar o token; variante branca em `.own-date`, `.final-cta`, `.dates-hero`, `.site-footer` e `.footer-social`. Contrato: `tests/ui/anel-de-foco-unico.test.ts`.

### N-121 · [alto · M] · Sugestões de busca no padrão correto
- **O que é:** as opções de sugestão são botões focáveis, o que quebra o padrão de caixa de combinação: o leitor de tela anuncia a lista de forma errada e a tabulação entra na lista.
- **Como fazer:** em `src/components/SearchAutocomplete.tsx:119-134`, trocar os botões por elementos de opção não focáveis, mantendo a navegação por setas e a seleção por clique que já existem.
- **Benefício:** a busca passa a ser utilizável por leitor de tela, hoje o caminho mais rápido para o produto.
- **Referência:** WAI-ARIA Authoring Practices, padrão de caixa de combinação.


- **Entregue:** sugestões já saíam como `role="option"` com `tabIndex={-1}` e `aria-selected` (`src/components/SearchAutocomplete.tsx`); contrato de markup em `tests/ui/busca-sugestoes-padrao.test.ts` (listbox/option/itens fora da ordem de tabulação) e cobertura de fluxo em `src/components/SearchAutocomplete.test.tsx` e `e2e/smoke.spec.ts`.
### N-122 · [alto · S] · Anunciar quantas sugestões apareceram
- **O que é:** a lista de sugestões aparece sem anúncio, então quem não vê a tela não sabe que ela existe.
- **Como fazer:** uma região de status ao lado da lista em `src/components/SearchAutocomplete.tsx`, informando a contagem, e restaurar o termo digitado ao pressionar a tecla de escape.
- **Benefício:** paridade entre quem vê a lista e quem a ouve.
- **Referência:** WCAG 4.1.3.
- Depende de: N-121.


- **Entregue:** região `role="status" aria-live="polite"` fora do `listbox` anuncia a contagem de sugestões (`src/components/SearchAutocomplete.tsx`); contrato em `tests/ui/busca-sugestoes-padrao.test.ts` e caso de leitura em `src/components/SearchAutocomplete.test.tsx`.
### N-123 · [alto · M] · Neutralizar o fundo das sobreposições
- **O que é:** as sobreposições declaram ser modais sem tornar o resto da página inerte, então leitor de tela e busca do navegador continuam alcançando o conteúdo de trás.
- **Como fazer:** aplicar a propriedade de inércia ao conteúdo principal e ao cabeçalho enquanto houver camada aberta, em `src/components/Layout.tsx:142, 205`, `src/components/QuoteDrawer.tsx:172` e `src/pages/CatalogPage.tsx:55`.
- **Benefício:** a promessa de "modal" passa a valer para todas as formas de navegação, não só para a tabulação.
- **Referência:** WAI-ARIA Authoring Practices, diálogo modal.
- Equivalente a N-043; executar uma das duas.


- **Entregue:** hook compartilhado `src/lib/useBackgroundInert.ts` (cabeçalho, conteúdo e rodapé inertes enquanto há camada `aria-modal`), usado no menu de celular e na gaveta do carrinho (`src/components/Layout.tsx`) e nos filtros móveis (`src/pages/CatalogPage.tsx`); contrato em `tests/ui/roles-e-nomes-de-navegacao.test.ts` e verificação de `inert` em `e2e/smoke.spec.ts`.
### N-124 · [alto · S] · Rolagem interna no painel do menu de celular
- **O que é:** com a rolagem do corpo travada, o menu não rola e corta os últimos destinos.
- **Como fazer:** altura máxima e rolagem interna em `src/styles.css:734-738`, com contenção de rolagem.
- **Benefício:** todos os destinos voltam a ser alcançáveis no celular.
- **Referência:** WCAG 1.4.10 (refluxo).
- Equivalente a N-036 e à etapa correspondente do plano técnico; executar uma só.


- **Entregue:** `.mobile-nav` com `max-height` vindo de `--menu-max`, `overflow-y: auto` e `overscroll-behavior: contain`; a alça mede `visualViewport` e a altura do cabeçalho em `src/components/Layout.tsx`. Contrato em `tests/ui/menu-celular-modal.test.ts`.
### N-125 · [médio · S] · Menu de celular: escolher entre revelação e modal
- **O que é:** o painel declara ser modal e ao mesmo tempo se comporta como revelação simples, sem botão de fechar dentro da armadilha de foco.
- **Como fazer:** ou remover a declaração de modal em `src/components/Layout.tsx:186`, mantendo-o como revelação com o botão do cabeçalho como alternância, ou acrescentar um botão de fechar como primeiro filho do painel e um título ligado por identificador.
- **Benefício:** o comportamento passa a ser o que o leitor de tela anuncia.
- **Referência:** WAI-ARIA Authoring Practices, revelação e diálogo.


- **Entregue:** mantido como modal e completado: título `<h2 id="mobile-nav-title">` ligado por `aria-labelledby` e botão "Fechar menu" como primeira parada de tabulação dentro da armadilha de foco (`src/components/Layout.tsx`, `.mobile-nav__header` em `src/styles.css`); contrato em `tests/ui/menu-celular-modal.test.ts`.
### N-126 · [médio · S] · Papel nos contêineres que hoje têm nome ignorado
- **O que é:** o nome acessível aplicado a elementos sem papel é descartado pela interface de acessibilidade, em três pontos de navegação.
- **Como fazer:** acrescentar papel de grupo em `src/pages/CatalogPage.tsx:43, 65` e `src/components/QuoteDrawer.tsx:237`, ou trocar por título oculto com ligação por identificador.
- **Benefício:** os agrupamentos de busca rápida e de filtros ativos passam a ter nome.
- **Referência:** WAI-ARIA, nomes proibidos em papel genérico.
- **[190]** mesma etapa do plano técnico.
- **Entregue:** `aside.catalog-filters` recebeu papel nomeado próprio (`role="region"` — o axe recusa `group` em `aside`), somando-se aos contêineres nomeados que já o tinham (`catalog-quick-searches`, `active-filters`, `quote-drawer__campaign-context`); contrato em `tests/ui/roles-e-nomes-de-navegacao.test.ts`.
### N-127 · [médio · S] · Anunciar a nova página na troca de rota
- **O que é:** a troca de rota move o foco, mas não anuncia nada.
- **Como fazer:** uma região de status no layout alimentada após a troca de caminho, lendo o título da página.
- **Benefício:** quem usa leitor de tela sabe que a navegação ocorreu.
- **Referência:** WCAG 4.1.3.
- Equivalente a N-055; executar uma das duas.

- **Entregue:** equivalente a N-055, resolvido junto: o mesmo anunciador anuncia a rota nova e a tela atual mostra a página atual no menu (N-104, `aria-current`); cobertura em `src/components/RouteAnnouncer.test.tsx`.
- **Entregue:** equivalente a N-055 — `src/components/RouteAnnouncer.tsx` montado em `src/App.tsx`, alimentado por `TITLE_APPLIED_EVENT` (`Seo.tsx` / `src/lib/routeAnnouncement.ts`); contrato em `src/components/RouteAnnouncer.test.tsx`.

### N-128 · [médio · M] · Altura do cabeçalho medida de verdade
- **O que é:** o deslocamento de rolagem usa uma altura de cabeçalho fixa em pixels, então em zoom ou com texto maior o alvo da âncora fica atrás do cabeçalho.
- **Como fazer:** medir o cabeçalho e publicar a altura como variável em `src/components/Layout.tsx:150`, usada por `src/styles.css:258, 265-268`.
- **Benefício:** com zoom de 200 por cento, o conteúdo apontado por uma âncora deixa de ficar encoberto.
- **Referência:** WCAG 2.4.11 (foco não obscurecido).

- **Entregue:** o layout publica a altura real da barra fixa em `--header-measured` (medida inicial + `ResizeObserver` + `resize`, `src/components/Layout.tsx`) e o CSS passou a usá-la no `scroll-padding-top`, nas colunas fixas e nas camadas móveis, mantendo a estimativa como reserva; contrato em `tests/ui/altura-do-cabecalho.test.ts`.
### N-129 · [médio · S] · Aviso de desfazer com tempo suficiente e foco gerenciado
- **O que é:** o aviso desaparece em oito segundos, embora contenha uma ação.
- **Como fazer:** elevar o prazo ou remover o descarte automático em `src/context/QuoteCartContext.tsx:29-39`, deixando o fechamento no botão que já existe, e mover o foco para a ação quando a limpeza for total.
- **Benefício:** quem lê devagar ou usa teclado consegue desfazer.
- **Referência:** WCAG 2.2.1 (ajuste de tempo).
- Equivalente a N-039; executar uma das duas.

- **Entregue:** equivalente a N-039, resolvido junto: o aviso de limpeza total não tem mais descarte automático (fica até o fechar explícito ou a próxima ação na seleção), virou região nomeada e o foco vai para "Desfazer" e volta ao gatilho (`src/components/Layout.tsx`, `src/context/QuoteCartContext.tsx`); testes em `src/context/QuoteCartNotices.test.tsx` e `tests/ui/pagina-atual-e-aviso.test.ts`.
### N-130 · [médio · S] · Segundo atalho para os resultados do catálogo
- **O que é:** o site tem um único atalho de pular, para o conteúdo; os filtros e os resultados não têm.
- **Como fazer:** um atalho para o título dos resultados em `src/pages/CatalogPage.tsx:27, 62`, com o estilo de atalho já existente em `src/styles.css:344`.
- **Benefício:** quem usa teclado chega aos produtos sem percorrer cabeçalho, busca e filtros.
- **Referência:** WCAG 2.4.1 (ignorar blocos).
- Equivalente a N-066; executar uma das duas.

- **Entregue:** equivalente a N-066, resolvido junto: o catálogo publica o atalho de pular direto para os resultados, com o mesmo estilo do atalho global; contrato em `tests/ui/atalho-de-resultados.test.ts`.
### N-131 · [médio · M] · Marcação de página atual além do menu principal
- **O que é:** a marcação de página corrente existe só nos itens do menu principal.
- **Como fazer:** exportar a função de comparação de caminho para um módulo de navegação e aplicá-la também no rodapé e na barra de atendimento, tratando as rotas filhas (ficha de produto conta como catálogo, orçamento conta como seleção).
- **Benefício:** orientação consistente nas três superfícies de navegação.
- **Referência:** WCAG 3.2.3.
- Depende de: N-052, N-105.

- **Entregue:** regra compartilhada de página atual em `src/lib/navigation.ts` (`navSectionForPath`/`isCurrentNavPath`), aplicada ao menu, ao rodapé (incluindo ideias, orçamento e área do cliente) e à barra de atendimento; testes em `tests/ui/pagina-atual-e-aviso.test.ts` e nos testes de vocabulário.
### N-132 · [médio · S] · Alvo de toque dos atalhos de atendimento
- **O que é:** os links da barra de atendimento têm cerca de 17 pixels de altura de área de toque.
- **Como fazer:** altura mínima nos links e na própria barra em `src/styles.css:556-564, 4099-4100`, sem mudança visual perceptível.
- **Benefício:** telefone e contato por mensagem ficam acionáveis no celular.
- **Referência:** WCAG 2.5.8.

- **Entregue:** links, texto e barra de atendimento com alvo de 44px abaixo de 1280px e altura cheia da barra no desktop (`src/styles.css`); contrato em `tests/ui/pagina-atual-e-aviso.test.ts`.
### N-133 · [médio · S] · Trilha como lista ordenada
- **O que é:** a trilha do produto não é uma lista, então o leitor de tela não informa a posição nem o total de níveis.
- **Como fazer:** envolver em lista ordenada com um item por nível e marcar o último como página corrente em `src/pages/ProductPage.tsx:140-142`; o estilo atual continua valendo.
- **Benefício:** a trilha passa a ser navegável por estrutura.
- **Referência:** WAI-ARIA Authoring Practices, padrão de trilha.
- Equivalente a N-051; executar uma das duas.

- **Entregue:** equivalente a N-051, resolvido junto: `src/components/Breadcrumbs.tsx` publica `ol`/`li` por nível, separadores decorativos e o último nível como `aria-current="page"` sem link, usado na ficha de produto; testes em `src/components/Breadcrumbs.test.tsx`.
- **Entregue:** `src/components/Breadcrumbs.tsx` usa `nav > ol > li`, separadores marcados com `aria-hidden="true"` e o último nível como texto com `aria-current="page"` (sem link repetido). Contrato em `tests/ui/trilha-e-cabecalho.test.ts`.

### N-134 · [baixo · L] · Pontos de quebra e alturas em unidades relativas
- **O que é:** os 38 pontos de quebra estão em pixels, e as alturas de controle são fixas, então aumentar o tamanho da fonte do sistema não reorganiza o layout.
- **Como fazer:** converter os pontos de quebra para unidades relativas e trocar altura fixa por altura mínima nos campos de busca em `src/styles.css`.
- **Benefício:** quem aumenta a fonte do navegador passa a receber o layout de tela menor, em vez de texto cortado.
- **Referência:** WCAG 1.4.4 (redimensionar texto) e 1.4.10.
- **Entregue:** as 30 media queries de largura de `src/styles.css` passaram de `px` para `em` (mesmos cortes: `35em`, `42.5em`, `47.5em`, `56.25em`, `61.25em`, `68.75em`, `85em` e as variantes), e `useCatalogPageState.ts` consulta `(max-width: 47.5em)`, a mesma unidade. Contrato em `tests/ui/pontos-de-quebra-relativos.test.ts` (impede volta para px).

### N-135 · [baixo · S] · Miniaturas da galeria navegáveis por teclado
- **O que é:** a faixa de miniaturas rola horizontalmente sem alternativa de teclado, embora o projeto já tenha esse padrão em outro lugar.
- **Como fazer:** aplicar em `src/components/ProductGallery.tsx:81` o mesmo padrão de região rolável com nome e foco já usado na grade de destaques.
- **Benefício:** quem usa teclado alcança todas as fotos do produto.
- **Referência:** WCAG 2.1.1 (teclado).

- **Entregue:** a faixa de miniaturas recebe foco, nome e anel de foco (`ProductGallery.tsx`, `.product-gallery__thumbs:focus-visible`), além do deslocamento automático já existente; testes em `tests/ui/galeria-e-trilha.test.tsx`.
- **Entregue:** `ProductGallery.tsx` — a faixa de miniaturas recebeu `tabIndex={0}` e `handleStripKeys` (setas ← → movem a imagem com `preventDefault`); `.product-gallery__thumbs:focus-visible` em `src/styles.css`. Contrato em `tests/ui/galeria-e-trilha.test.tsx`.

### N-136 · [baixo · S] · Setas de navegação também na galeria em linha
- **O que é:** as setas do teclado trocam a foto apenas na ampliação, não na galeria da página.
- **Como fazer:** extrair o tratador de teclas de `src/components/ProductGallery.tsx:38-53` e aplicá-lo também à galeria em linha.
- **Benefício:** mesma interação dentro e fora da ampliação.
- **Referência:** WAI-ARIA Authoring Practices, carrossel.

- **Entregue:** as setas esquerda/direita trocam a foto também na galeria da página, com o mesmo tratador da ampliação (`handleStripKeys` em `src/components/ProductGallery.tsx`); testes em `tests/ui/galeria-e-trilha.test.tsx`.
- **Entregue:** o mesmo `handleStripKeys` serve à faixa de miniaturas e à navegação em linha (uma única implementação `moveImage(±1)`), coberto em `tests/ui/galeria-e-trilha.test.tsx`.

### N-137 · [médio · M] · Testes de acessibilidade da navegação
- **O que é:** cobertura de atalho de pular, sobreposições abertas e tela estreita, hoje ausente.
- **Como fazer:** em `e2e/smoke.spec.ts`, junto dos blocos de verificação automática: tabular e conferir o atalho de pular; rodar a verificação com painel de seleção, menu e filtros abertos; repetir em 360 pixels de largura.
- **Benefício:** as etapas deste bloco deixam de depender de inspeção manual.
- **Referência:** prática de teste de acessibilidade.
- **[190]** complementa as etapas de varredura em sobreposições.
- Depende de: N-119, N-121, N-123, N-124.
- **Entregue:** `e2e/smoke.spec.ts` → *“navegação continua acessível em tela estreita, atalhos e sobreposições (N-137)”*: viewport 360×740, varredura `axe` no catálogo, no menu móvel aberto, nos filtros e na barra de seleção.

### N-138 · [médio · M] · Foco programático nos estados vazio e de erro
- **O que é:** submeter uma busca ou cair em erro não move o foco, então quem usa leitor de tela não percebe o resultado.
- **Como fazer:** dar foco ao título dos resultados após submeter a busca em `src/pages/CatalogPage.tsx:62` e `src/lib/useCatalogPageState.ts`, e ao bloco de erro em `src/components/CatalogFeedback.tsx`.
- **Benefício:** o resultado da ação chega a quem não vê a tela.
- **Referência:** WCAG 2.4.3; WAI-ARIA, mensagens de status.
- Depende de: N-127.

---

# Bloco 7 — Fluxos de várias etapas: progresso, salvar, retomar e sair (N-139 a N-160)

## O problema central

O briefing tem rascunho, mas ele é recuperado em silêncio: os campos voltam preenchidos sem nenhum aviso de onde vieram. A barra de etapas não diz em que passo o visitante está. A confirmação e o número de protocolo existem só na memória da aplicação: recarregar apaga a prova do envio. A composição do montar kit não é persistida em lugar nenhum. E apagar o rascunho é irreversível, embora remover um produto tenha desfazer.
- **Entregue:** `CatalogPage.tsx` — efeito que observa `query|exactSku|catalogLoading` e foca o resultado de cada nova consulta (`preventScroll`), escolhendo o bloco `[data-catalog-outcome]` quando a busca veio vazia ou com erro. `CatalogFeedback.tsx` — os blocos vazio e de erro ganharam `tabIndex={-1}` e `data-catalog-outcome`. Contrato em `tests/ui/foco-em-resultados.test.ts`.

### N-139 · [alto · S] · Aviso de rascunho recuperado, com data e saída
- **O que é:** quando o briefing volta preenchido, o visitante é avisado de quando aquele rascunho foi salvo e pode descartá-lo.
- **Como fazer:** `src/lib/quoteDraft.ts` já grava o instante da última alteração; expor esse valor no carregamento e exibir um aviso em `src/pages/QuotePage.tsx:71, 82, 497` com a data e a ação de descartar.
- **Benefício:** acaba a confusão de "quem preencheu isso?", que faz o visitante apagar tudo por desconfiança.
- **Referência:** NN/g, salvamento automático e transparência de estado.
- **Entregue:** `src/lib/quoteDraft.ts` devolve `updatedAt` junto com `ageMs`; `QuotePage.tsx` monta o aviso `aside.quote-draft-resume` (`role="status"`, rótulo “Rascunho recuperado”) com a data em `pt-BR` e a ação “Descartar aviso”, que só fecha o aviso (`draftDismissed`) sem apagar o formulário. Estilo `.quote-draft-resume` em `src/styles.css`. Coberto em `src/lib/quoteDraft.test.ts` e `tests/ui/aviso-de-rascunho.test.ts`.

### N-140 · [alto · S] · Progresso textual e etapa atual marcada
- **O que é:** a barra de etapas passa a dizer "Passo 2 de 3" em texto e a marcar a etapa atual para leitor de tela.
- **Como fazer:** em `src/pages/QuotePage.tsx:466`, acrescentar a contagem acima da lista, marcar o item atual como etapa corrente e tornar o ícone de concluído decorativo.
- **Benefício:** o visitante sabe quanto falta, o que é o principal determinante de conclusão em formulário longo.
- **Referência:** NN/g, indicadores de progresso; WAI-ARIA, etapa atual.
- **Entregue:** `QuotePage.tsx` — `.quote-steps__count` diz “Passo 2 de 3 · Briefing”, o item corrente recebe `aria-current="step"`, o ícone de concluído é `aria-hidden` e cada etapa leva o rótulo textual (“Concluído”, “Etapa atual”); `.quote-steps li > .quote-steps__label` desfaz o estilo do círculo numerado. Coberto em `tests/ui/aviso-de-rascunho.test.ts`.

### N-141 · [alto · M] · Protocolo com endereço próprio, sobrevivente a recarregar
- **O que é:** a confirmação do envio ganha URL própria e um registro que sobrevive a recarregar a página.
- **Como fazer:** gravar os dados da confirmação no armazenamento de sessão ao receber a resposta de criação em `src/pages/QuotePage.tsx:330`, e registrar a rota de confirmação em `src/App.tsx` lendo esse registro.
- **Benefício:** o visitante não perde o número de protocolo por recarregar, e pode mostrá-lo a um colega.
- **Referência:** Material Design 3, estado em URL.
- Equivalente a N-014; executar uma das duas.
- **Entregue:** equivalente a N-014 — `src/lib/quoteReceipt.ts` grava o recibo na sessão, `QuotePage.tsx` grava `protocol` após a criação e a rota de confirmação em `src/App.tsx:157` lê esse registro (recarregar mantém o protocolo). Contrato em `src/lib/quoteReceipt.test.ts`.

### N-142 · [alto · M] · Rascunho da composição do kit
- **O que é:** o montar kit passa a salvar a composição no mesmo padrão do briefing.
- **Como fazer:** novo `src/lib/kitDraft.ts` espelhando `src/lib/quoteDraft.ts` (mesma validação de forma, mesma expiração), guardando estrutura escolhida, espaços preenchidos, nome e quantidade; hidratar no carregamento de `src/pages/KitBuilderPage.tsx:17-25`.
- **Benefício:** sair da página deixa de destruir uma composição que leva vários minutos para montar.
- **Referência:** NN/g, salvar e retomar.
- **Entregue:** `src/lib/kitDraft.ts` guarda estrutura, espaços preenchidos, nome e quantidade na sessão por 24 h; `KitBuilderPage.tsx` entra com o rascunho já no estado inicial e autossalva cada mudança, com aviso `Retomamos a composição que você deixou em …` (`role="status"`) e botão *Começar do zero* que apaga o rascunho. Chave `kitDraft` registrada em `storageKeys.ts`. Coberto por `src/lib/kitDraft.test.ts` (5 casos) e `KitBuilderPage.test.tsx` (que limpa o rascunho entre testes).
### N-143 · [alto · S] · Desfazer ao apagar o rascunho
- **O que é:** apagar o rascunho passa a ter desfazer, como já tem a remoção de produto.
- **Como fazer:** guardar o conteúdo apagado em uma referência em `src/pages/QuotePage.tsx:238-245` e exibir o mesmo aviso de desfazer usado pela seleção.
- **Benefício:** remove uma ação destrutiva sem volta de uma tela que contém dados pessoais já digitados.
- **Referência:** NN/g, desfazer em vez de confirmar.
- **Entregue:** `QuotePage.tsx` guarda a cópia em `discardedDraft` antes de limpar e o aviso do rascunho mostra *Desfazer*, que devolve contato, briefing e nome da ação e regrava o rascunho. CSS `.quote-draft-notice__undo`. Vale também para o formulário de contato (`ConversationForm.tsx`, botão *Desfazer* com `.conversation-form__undo`). Coberto por `QuotePage.context.test.tsx` › *desfazer ao apagar o rascunho (N-143)* e `ConversationForm.test.tsx` › *desfazer devolve o que foi apagado*.
### N-144 · [alto · M] · Tornar o reenvio do acesso visível, com contagem e foco
- **O que é:** o reenvio existe, mas ninguém o encontra: submeter com o campo de código vazio reenvia o e-mail, e nada na tela diz isso.
- **Como fazer:** após o envio em `src/pages/CustomerLoginPage.tsx:64-66`, mover o foco ao campo de código e exibir um bloco "Não recebeu? Reenviar" com contagem mínima entre tentativas, mostrando o e-mail de destino. **Verificado por leitura direta nesta sessão:** `CustomerLoginPage.tsx:50` só valida o código quando ele está preenchido; com o campo vazio o fluxo cai em `:58-66` e reenvia.
- **Benefício:** quem não recebe o e-mail tem saída dentro da tela, em vez de abandonar o acesso.
- **Referência:** NN/g, autenticação sem senha.
- **Entregue:** equivalente a E-156 — `CustomerLoginPage.tsx` foca o campo de código ao enviar (`codeRef`, l. 65-67), mostra `customer-auth-resend` com o e-mail de destino e o botão *Reenviar link e código* com contagem `RESEND_COOLDOWN_SECONDS` (30 s); coberto por `tests/ui/reenvio-acesso.test.tsx` e `CustomerLoginPage.test.tsx`.
### N-145 · [alto · M] · Diagnóstico correto do link expirado ✔ feito em 2026-11-29
- **Entrega:** `AuthConfirmPage` lê `error_code`/`error_description` da URL (query ou hash) e mostra três desfechos com ação própria: link expirado, link já usado (leva a entrar com a senha) e link inválido — todos com "Falar com o time" como saída.
- **Testes:** `src/pages/AuthConfirmPage.test.tsx` (+3).
- **O que é:** um link de acesso vencido recebe hoje o diagnóstico errado e nenhum caminho de recuperação.
- **Como fazer:** ler o código de erro devolvido na URL em `src/pages/AuthConfirmPage.tsx:18-21, 35` e ramificar a mensagem (vencido, já usado, inválido), cada uma com a ação correspondente.
- **Benefício:** transforma um beco sem saída no fluxo de login em um novo pedido de acesso.
- **Referência:** NN/g, mensagens de erro acionáveis.
- Depende de: N-012.

### N-146 · [médio · M] · Aviso ao trocar a estrutura do kit
- **O que é:** trocar a estrutura esconde componentes já escolhidos, sem aviso e sem forma de ver o que saiu.
- **Como fazer:** em `src/pages/KitBuilderPage.tsx:42-48`, comparar os espaços preenchidos com os da nova estrutura e, havendo perda, pedir confirmação nomeando o que sai.
- **Benefício:** evita perda silenciosa de escolhas no meio da composição.
- **Referência:** NN/g, prevenção de erro.

### N-147 · [médio · M] · Validação por campo no momento de sair do campo
- **O que é:** nenhum campo é validado antes do envio: o visitante só descobre os erros depois de preencher tudo.
- **Como fazer:** validar ao sair de cada campo em `src/pages/QuotePage.tsx:191-196, 264-268, 510-513`, reaproveitando a função de validação existente para uma chave só, e manter o foco no primeiro erro no envio. Acrescentar um resumo de erros no topo do formulário com âncoras.
- **Benefício:** corrige o erro mais custoso do formulário longo: descobrir tudo no fim.
- **Referência:** NN/g, validação em linha.

### N-148 · [médio · S] · Erro por campo e medidor de força ao definir senha
- **O que é:** três falhas distintas são colapsadas em um erro só, sem validação em linha e sem indicação de força.
- **Como fazer:** separar as mensagens por campo em `src/pages/SetPasswordPage.tsx:22, 40`, marcar os campos como inválidos, ligar à mensagem, focar o primeiro inválido e exibir a força da senha.
- **Benefício:** o visitante entende qual campo corrigir, em vez de tentar de novo às cegas.
- **Referência:** WCAG 3.3.1 e 3.3.3; NN/g, criação de senha.
- **[190]** relacionado à etapa de separação de mensagens.

### N-149 · [médio · S] · Recibo visível da senha alterada
- **O que é:** a senha é trocada sem confirmação visível: o visitante é redirecionado e não sabe se funcionou.
- **Como fazer:** redirecionar com um indicador na URL em `src/pages/SetPasswordPage.tsx:39` e exibir a confirmação como mensagem de status na área do cliente.
- **Benefício:** fecha o ciclo da ação mais sensível da conta.
- **Referência:** NN/g, confirmação de ação.

### N-150 · [médio · S] · Rascunho do formulário de contato ✔ feito em 2026-11-29
- **Entrega:** `src/lib/contactDraft.ts` guarda nome, e-mail, telefone, mensagem e canal por 24 horas na aba; o formulário recupera ao abrir, avisa que recuperou, tem "Apagar rascunho" e limpa o rascunho depois do envio bem-sucedido. A autorização de privacidade nunca é retomada — é pedida de novo a cada visita.
- **Testes:** `src/lib/contactDraft.test.ts` (6) e `src/components/ConversationForm.test.tsx` (+2).
- **O que é:** o formulário de contato não salva nada, ao contrário do briefing.
- **Como fazer:** novo `src/lib/contactDraft.ts` no mesmo padrão do rascunho do briefing, consumido por `src/components/ConversationForm.tsx:36, 130`, com aviso de recuperação.
- **Benefício:** quem fecha a aba sem enviar volta e continua.
- **Referência:** NN/g, salvamento automático.
- Equivalente a N-048; executar uma das duas.

### N-151 · [médio · M] · Bloquear o envio durante o anexo e mostrar progresso por arquivo ✔ feito em 2026-11-29
- **Entrega:** `BriefingAssetUploader` avisa o formulário por `onBusyChange`; o botão "Enviar briefing" fica desabilitado com o rótulo "Aguardando o anexo…" enquanto houver arquivo subindo ou sendo removido, e mostra progresso nomeado por arquivo (com a ressalva de que o avanço é indicativo até a resposta) mais a confirmação "Arquivo anexado" antes de reabilitar.
- **Testes:** `src/components/BriefingAssetUploader.test.tsx` (+1).
- **O que é:** o envio do briefing não espera o anexo em andamento, e o progresso não é mostrado por arquivo.
- **Como fazer:** o componente de anexo informa seu estado de ocupado ao formulário (`src/components/BriefingAssetUploader.tsx:119, 126`), e o botão de envio de `src/pages/QuotePage.tsx:549` respeita esse estado; exibir progresso por arquivo.
- **Benefício:** evita o pedido enviado sem o anexo que o visitante acabou de escolher.
- **Referência:** NN/g, envio de arquivos.

### N-152 · [médio · S] · Anexos no rascunho do briefing
- **O que é:** os arquivos anexados não entram no rascunho, então retomar perde a referência a eles.
- **Como fazer:** incluir os identificadores dos anexos no rascunho em `src/pages/QuotePage.tsx:84, 182` e, na retomada, validar contra os anexos que ainda existem.
- **Benefício:** retomar o briefing deixa de pedir o mesmo arquivo de novo.
- **Referência:** NN/g, salvar e retomar com anexos.
- Depende de: N-139.
- **Entregue:** o rascunho guarda só os identificadores (`QuoteDraft.assetIds`, no máximo 10, sem duplicata) e, ao retomar, `pruneMyBriefingAssetIds` mantém apenas os anexos que ainda existem na conta. Coberto por `quoteDraft.test.ts` (N-152) e `briefingAssets.prune.test.ts`.

### N-153 · [médio · S] · Nomear o que veio do orçamento repetido
- **O que é:** o briefing pré-preenchido pela função de repetir orçamento não é anunciado quando a campanha está vazia, e o aviso não diz o que foi recuperado.
- **Como fazer:** ajustar a condição e o texto em `src/pages/QuotePage.tsx:72-77, 498`, nomeando os campos trazidos (verba, data do evento, canal de resposta).
- **Benefício:** o visitante confia no que está na tela porque sabe de onde veio.
- **Referência:** NN/g, transparência de pré-preenchimento.
- Depende de: N-139.
- **Entregue:** `repeatBriefingFields` (`src/lib/quoteRepeat.ts`) traduz o briefing repetido em rótulos, e o formulário mostra *Este briefing vem do seu orçamento anterior* com os campos trazidos, independente de haver campanha. Coberto por `quoteRepeat.test.ts` › *nomeia só os campos que o orçamento anterior preencheu*.

### N-154 · [médio · S] · Desfazer ao recomeçar o questionário de campanha
- **O que é:** recomeçar apaga todas as respostas sem confirmação, e descarta o próprio desfazer que o componente já possui.
- **Como fazer:** guardar o estado anterior na referência existente em `src/components/CampaignFinder.tsx:142-150` e exibir o aviso com desfazer.
- **Benefício:** o visitante explora o questionário sem medo de perder as respostas.
- **Referência:** NN/g, desfazer.
- **Entregue:** `CampaignFinder.tsx` guarda a seleção em `resetSnapshot` ao recomeçar e mostra um aviso `role="status"` (`.brief-finder__undo`) com *Desfazer* no passo e no resumo; `undoReset()` devolve as respostas e reabre o resumo, e `openSummary()` limpa o aviso. Teste em `CampaignFinder.test.tsx` (23 verdes).

### N-155 · [médio · S] · Desfazer ao remover componente do kit
- **O que é:** remover um componente da composição não tem volta.
- **Como fazer:** guardar o componente removido em `src/pages/KitBuilderPage.tsx:105` e oferecer desfazer no resumo da composição.
- **Benefício:** simetria com a seleção de produtos, que já tem desfazer.
- **Referência:** NN/g, desfazer.
- Depende de: N-142.
- **Entregue:** remover um componente guarda o item e o resumo mostra `Nome saiu da composição` com *Desfazer*, que devolve produto e unidades ao mesmo espaço (`.kit-builder-summary__undo`). Coberto por `KitBuilderPage.test.tsx` › *devolve o componente removido pelo desfazer (N-155)*.

### N-156 · [médio · S] · Etapas reais no montar kit
- **O que é:** os rótulos "01 estrutura" e "02 produtos" são decorativos; passam a indicar estado de conclusão.
- **Como fazer:** em `src/pages/KitBuilderPage.tsx:91, 112`, transformar os rótulos em um indicador de etapas com progresso ("2 de 3 espaços preenchidos"), com o estilo correspondente.
- **Benefício:** o visitante sabe o que falta para concluir a composição.
- **Referência:** NN/g, indicadores de progresso.
- **[mockup]**
- **Entregue:** os rótulos `01 · Estrutura` e `02 · Produtos reais` informam `template.name` e `N de M espaços preenchidos` (`.kit-step-state`), com marca de concluído quando todos os espaços estão cheios. Coberto por `KitBuilderPage.test.tsx` › *etapas do montar kit mostram progresso (N-156)*.
### N-157 · [médio · S] · Separar as três causas do erro de saída do kit
- **O que é:** o erro ao levar o kit para a seleção mistura três causas distintas em uma frase só.
- **Como fazer:** ramificar conforme o retorno das funções de composição em `src/pages/KitBuilderPage.tsx:78`, nomeando o produto em conflito, o limite atingido ou a falha genérica, e comunicar o limite antes de o visitante chegar nele.
- **Benefício:** o visitante sabe o que fazer em vez de tentar de novo.
- **Referência:** NN/g, mensagens de erro acionáveis.
- **Entregue:** `addKitToBriefing` separa produto repetido na composição, produto que já está avulso na seleção (`componentesEmConflito`) e limite de `MAX_QUOTE_ITEMS`, cada um com frase própria e o nome do produto.
### N-158 · [baixo · S] · Gravação do rascunho com atraso curto
- **O que é:** o rascunho é gravado a cada caractere e também a cada mudança de aviso.
- **Como fazer:** aplicar um atraso curto antes de gravar e remover o aviso das dependências do efeito em `src/pages/QuotePage.tsx:177-189`.
- **Benefício:** menos escrita no armazenamento e menos trabalho por tecla em aparelho modesto.
- **Referência:** prática de salvamento com atraso.
- **[190]** mesma etapa do plano técnico.
- **Entregue:** a gravação com atraso de 400 ms e o aviso fora das dependências já estavam em `QuotePage.tsx` (E-085); a etapa fica coberta pela evidência de E-085.

### N-159 · [baixo · S] · Explicar a diferença entre seleção e rascunho na retenção
- **O que é:** o aviso de retenção trata seleção de produtos e dados pessoais do formulário como a mesma coisa, mas as regras de validade são diferentes.
- **Como fazer:** ajustar o texto de `src/pages/QuotePage.tsx:497` para distinguir os dois, com o prazo de cada um.
- **Benefício:** o visitante entende por que a seleção continua e os dados pessoais não.
- **Referência:** transparência de retenção.
- **Entregue:** o aviso do briefing diz que os dados ficam por 24 horas nesta aba e que a seleção de produtos fica guardada separadamente, sem expirar sozinha (`QuotePage.tsx`, `.quote-draft-notice`). Coberto por `QuotePage.context.test.tsx` › *distingue a retenção do rascunho e da seleção (N-159)*.

### N-160 · [médio · S] · Eventos de funil dentro dos fluxos de várias etapas
- **O que é:** o funil não vê nada dentro do briefing: não há como saber onde as pessoas desistem.
- **Como fazer:** acrescentar ao mapa de eventos de `src/lib/analytics.ts:18-21` e à lista de propriedades permitidas: rascunho retomado com idade, validação falhada por campo, composição de kit iniciada e concluída, etapa de briefing alcançada.
- **Benefício:** mostra em qual campo o visitante para, que é a informação que falta para melhorar a conversão.
- **Referência:** prática de instrumentação de funil.
- Depende de: N-191.

---

# Bloco 8 — Busca, filtros, estado na URL e múltiplas abas (N-161 a N-178)

## O problema central

Os filtros vivem na URL, o que é correto, mas cada toque empilha uma entrada no histórico: depois de refinar seis vezes e abrir um produto, voltar exige seis cliques para sair do catálogo. Toda mudança de filtro troca a grade inteira por esqueleto, mesmo com os dados anteriores em memória. A comparação não está na URL nem sincroniza entre abas, ao contrário da seleção. E não há como compartilhar uma busca filtrada, embora o site tenha esse recurso em quatro outras telas.

- **Entregue:** eventos de funil do briefing (validação, rascunho, descarte, envio) emitidos por `src/pages/QuotePage.tsx` e cobertos em `src/pages/QuotePage.context.test.tsx` e `e2e/helpers/analytics.ts`.
### N-161 · [alto · S] · Histórico granular: substituir ao refinar, empilhar ao buscar
- **O que é:** refinamento de filtro passa a substituir a entrada do histórico; busca, código e página continuam empilhando.
- **Como fazer:** em `src/lib/useCatalogPageState.ts:262-268`, aceitar o modo de histórico como opção e aplicá-lo por tipo de mudança, nas chamadas de filtro, busca, código exato e limpar.
- **Benefício:** voltar passa a desfazer uma decisão, não um ajuste fino; sair do catálogo deixa de exigir seis cliques.
- **Referência:** Material Design 3, comportamento de retorno previsível.
- Equivalente a N-016; executar uma das duas.

- **Entregue:** catálogo substitui a entrada ao refinar busca e empilha ao navegar por destino — ver `src/lib/useCatalogPageState.ts` e contrato em `tests/ui/`.
### N-162 · [alto · S] · Resultados anteriores em estado desatualizado, não esqueleto
- **O que é:** mudar um filtro apaga a grade e mostra esqueleto, mesmo quando os produtos anteriores já estão em memória.
- **Como fazer:** em `src/pages/CatalogPage.tsx:74-78`, usar esqueleto apenas quando não há nada em tela e, nos demais casos, manter a grade marcada como ocupada e esmaecida.
- **Benefício:** o visitante mantém a referência do que estava vendo ao refinar, o que reduz o abandono no catálogo.
- **Referência:** NN/g, atualização de listas sem perda de contexto.
- Equivalente a N-090; executar uma das duas.
- **[mockup]**


- **Entregue:** equivalente a N-090, já entregue (ver evidência em N-090): `src/pages/CatalogPage.tsx` mantém a grade anterior com `is-updating` + `aria-busy` ao refinar e só monta `ProductGridSkeleton` quando não há resultado em tela (`catalogLoading && !catalog.stale`); contrato em `tests/scripts/catalogo-refino-sem-esqueleto.test.ts`.
### N-163 · [alto · S] · Compartilhar a busca filtrada
- **O que é:** não há como compartilhar o catálogo filtrado, embora o padrão exista em coleções, datas, seleção e produto.
- **Como fazer:** um botão de compartilhar na barra de resultados de `src/pages/CatalogPage.tsx:61`, reaproveitando o fluxo já implementado em `src/pages/CatalogsPage.tsx:161-178`, com cópia para a área de transferência como alternativa e mensagem de status.
- **Benefício:** em compra B2B a decisão é coletiva; sem isso o visitante manda uma captura de tela.
- **Referência:** Baymard, compartilhamento de listas.
- **Entregue:** `CatalogPage.tsx` ganhou o botão *Compartilhar busca* na barra de resultados (`.catalog-share`), com `navigator.share` e cópia do link como alternativa, estado `role=\"status\"` e evento `catalog_shared` registrado em `analytics.ts`.
### N-164 · [alto · M] · Chips como fonte única dos filtros ativos
- **O que é:** o contador de filtros ativos não bate com os chips mostrados quando o briefing aplica um sinal, então o visitante vê "3 filtros" e dois chips.
- **Como fazer:** derivar a contagem da própria lista de chips em `src/lib/useCatalogPageState.ts:146-147`, expondo uma lista com rótulo, origem e função de remoção, consumida por `src/pages/CatalogPage.tsx:65-72`.
- **Benefício:** o visitante consegue desfazer exatamente o que está aplicado, inclusive o que veio do briefing.
- **Referência:** Baymard, filtros aplicados visíveis e removíveis.
- **Entregue:** `useCatalogPageState.ts` expõe `activeFilters` (rótulo, origem e `remove` por filtro) e `activeFilterCount` passa a ser o tamanho dessa lista; os chips de `CatalogPage.tsx` são renderizados a partir dela. 3 testes em `useCatalogPageState.test.tsx` (5 verdes).
### N-165 · [médio · S] · "Limpar tudo" não deve apagar a ordenação
- **O que é:** limpar os filtros também apaga a ordenação escolhida, sem aviso e sem chip que a represente.
- **Como fazer:** preservar a ordenação em `src/lib/useCatalogPageState.ts:279`, e separar na interface o que é filtrar do que é ordenar.
- **Benefício:** o visitante não perde a ordem que escolheu ao limpar um filtro.
- **Referência:** NN/g, ordenação e filtragem como controles distintos.
- **Entregue:** `clearAll()` preserva `ordem` ao limpar a URL e a ordenação continua em controle separado do filtro; teste em `useCatalogPageState.test.tsx` garante `?ordem=nome` após *Limpar filtros*.
### N-166 · [médio · M] · Comparação na URL e sincronizada entre abas
- **O que é:** a comparação não está na URL nem sincroniza entre abas, ao contrário da seleção de orçamento.
- **Como fazer:** refletir os identificadores comparados em um parâmetro de consulta e trocar o armazenamento de sessão por armazenamento compartilhado com escuta de alteração, em `src/lib/catalogComparison.ts:51-53` e `src/lib/useCatalogPageState.ts:71`.
- **Benefício:** a comparação passa a ser compartilhável e sobrevive a voltar e a abrir em outra aba.
- **Referência:** Material Design 3, estado em URL.


- **Entregue:** `src/lib/catalogComparison.ts` ganhou `loadComparisonIds` (lê `?comparar=id1,id2`, casa com o retrato guardado) e `saveCatalogComparison` passou a gravar o retrato em `localStorage` (fonte do evento `storage` entre abas); `src/lib/useCatalogPageState.ts` inicia a comparação pelo link, escuta `storage` e espelha o parâmetro na URL com `replace`. Teste em `src/lib/catalogComparison.test.ts` (restaura a comparação a partir do link compartilhado).
### N-167 · [médio · S] · Foco preservado ao remover um chip de filtro
- **O que é:** remover um chip perde o foco do teclado; o padrão de devolver o foco existe só na bandeja de comparação.
- **Como fazer:** replicar o padrão da bandeja na faixa de chips de `src/pages/CatalogPage.tsx:66-72`, focando o chip seguinte ou a ação de limpar quando era o último.
- **Benefício:** quem filtra por teclado não é jogado para o início da página a cada remoção.
- **Referência:** WCAG 2.4.3; WAI-ARIA Authoring Practices, gerenciamento de foco.


- **Entregue:** os chips de `src/pages/CatalogPage.tsx` têm `data-chip` e, depois de `item.remove()`, devolvem o foco ao chip seguinte, ao anterior quando era o último, ou a `.active-filters__clear`.
### N-168 · [médio · M] · Painel de filtros de celular no histórico
- **O que é:** o painel de filtros não participa do histórico, então o gesto de voltar muda um filtro em vez de fechar o painel.
- **Como fazer:** abrir o painel com entrada de histórico própria e fechá-lo no evento de retorno, em `src/lib/useCatalogPageState.ts:246-247`.
- **Benefício:** o gesto mais usado do celular passa a fazer o que o visitante espera dentro do painel.
- **Referência:** Material Design 3, retorno preditivo.
- Depende de: N-029.


- **Entregue:** o painel de filtros do celular usa `useOverlayHistory(mobileFiltersOpen, …)` em `src/lib/useCatalogPageState.ts`: abrir empilha entrada própria, o gesto de voltar fecha o painel e fechar por botão/escape/clique fora desempilha sem acumular passos. Teste em `src/lib/useCatalogPageState.test.tsx` ("abrir empilha uma entrada e o voltar fecha o painel").
### N-169 · [médio · M] · Estado vazio que remove um filtro por vez
- **O que é:** quando a busca não retorna nada, a única saída oferecida é limpar tudo.
- **Como fazer:** em `src/components/CatalogFeedback.tsx:32-42`, receber a lista de chips e oferecer a remoção individual, além da limpeza total.
- **Benefício:** o visitante chega a um resultado sem recomeçar a busca.
- **Referência:** Baymard, estados sem resultado.
- Depende de: N-164.


- **Entregue:** `CatalogEmpty` em `src/components/CatalogFeedback.tsx` recebe `filters` e lista um botão "Remover {rótulo}" por filtro ativo, além de "Limpar filtros"; `CatalogPage` passa `activeFilters`. Testes em `src/components/CatalogFeedback.test.tsx`.
### N-170 · [médio · M] · Buscas recentes no campo de busca
- **O que é:** não existem buscas recentes em nenhum ponto do site; as sugestões rápidas são uma lista fixa no código.
- **Como fazer:** novo `src/lib/recentSearches.ts` gravando os últimos termos submetidos, exibidos no campo de sugestões quando o texto digitado é curto, com rótulo próprio e opção de limpar.
- **Benefício:** quem volta ao site retoma a pesquisa anterior em um toque.
- **Referência:** NN/g, histórico de busca.


- **Entregue:** novo `src/lib/recentSearches.ts` (guarda os últimos 5 termos submetidos em `localStorage`, sem repetição, com `clearRecentSearches`), chave em `src/lib/storageKeys.ts` e exibição em `src/components/SearchAutocomplete.tsx`: com o texto curto a lista abre com os termos rotulados "Busca recente" e o botão "Limpar buscas recentes"; o aviso ao leitor de tela só fala o que está aberto. Teste em `src/components/SearchAutocomplete.recent.test.tsx`.
### N-171 · [médio · S] · Primeira sugestão sempre "buscar o termo digitado"
- **O que é:** a lista de sugestões não oferece a busca literal pelo que foi digitado, então um termo sem correspondência exata parece não ter resultado.
- **Como fazer:** prefixar a lista em `src/lib/search.ts:195-216` com a opção de buscar o texto digitado.
- **Benefício:** nenhum termo digitado fica sem caminho.
- **Referência:** WAI-ARIA Authoring Practices, caixa de combinação com valor livre.


- **Entregue:** `buildSearchSuggestions` em `src/lib/search.ts` prefixa a lista com a opção `kind: "query"` (`Buscar “termo”`), rotulada "Busca" em `SearchAutocomplete`; escolhê-la cai no mesmo `onSubmit` da busca livre. Teste em `src/lib/search.test.ts` e em `SearchAutocomplete.test.tsx`.
### N-172 · [médio · S] · Anunciar a contagem de filtros junto ao total de resultados
- **O que é:** a região que anuncia o total de produtos não menciona quantos filtros estão ativos.
- **Como fazer:** compor o texto da região já existente em `src/pages/CatalogPage.tsx:63` com a contagem de filtros.
- **Benefício:** quem usa leitor de tela entende por que o total mudou.
- **Referência:** WCAG 4.1.3.
- Depende de: N-164.


- **Entregue:** o total anunciado passou a ser montado por `catalogResultsSummary` (`src/lib/useCatalogPageState.ts`), que acrescenta "com N filtros ativos" (singular em 1); `CatalogPage` usa a função na região `aria-live` do total. Teste em `src/lib/useCatalogPageState.test.tsx`.
### N-173 · [médio · M] · Paginar com âncora nos resultados
- **O que é:** trocar de página rola para o topo da janela, acima do cabeçalho e dos filtros.
- **Como fazer:** rolar e mover o foco para o título dos resultados em `src/pages/CatalogPage.tsx:79`, em vez do topo absoluto, e oferecer salto direto de página.
- **Benefício:** o visitante continua de onde estava lendo, sem rolar de novo.
- **Referência:** NN/g, paginação.
- Depende de: N-064.


- **Entregue:** trocar de página rola até o título dos resultados (`scrollIntoView` com foco `preventScroll`) em vez do topo absoluto, e a paginação oferece salto direto: botões numerados com `aria-current="page"` até 7 páginas, seletor "Ir para a página" acima disso. `src/pages/CatalogPage.tsx` e `.pagination__jump/.pagination__select` em `src/styles.css`.
### N-174 · [médio · M] · Sinais do briefing como chips removíveis
- **O que é:** os sinais aplicados pelo briefing aparecem como texto explicativo, não como filtros que o visitante pode remover.
- **Como fazer:** transformar cada sinal de `src/pages/CatalogPage.tsx:44` em chip removível, usando a lista única de chips.
- **Benefício:** o visitante ajusta a curadoria em vez de abandoná-la por inteiro.
- **Referência:** Baymard, filtros aplicados.
- Depende de: N-164.


- **Entregue:** `CampaignSignalExplanation` passou a carregar `selection`/`selectionValue` (`src/lib/campaignPresets.ts`); `useCatalogPageState` monta `campaignSignalChips` e os inclui em `activeFilters` com origem "Briefing" e rótulo "{resposta} → {filtro}" — remover o chip desfaz só aquela resposta do briefing. Testes em `src/lib/campaignPresets.test.ts` e `src/lib/useCatalogPageState.test.tsx`.
### N-175 · [baixo · S] · Vocabulário único de parâmetro de categoria
- **O que é:** dois vocabulários de URL para categoria convivem: a busca do cabeçalho e da home escrevem o parâmetro antigo.
- **Como fazer:** unificar em `src/components/Layout.tsx:172` e `src/pages/HomePage.tsx:191`, e migrar o parâmetro antigo no carregamento de `src/lib/useCatalogPageState.ts:50-52`.
- **Benefício:** um link antigo continua funcionando e passa a produzir a mesma URL dos novos.
- **Referência:** prática de contrato de URL.


- **Entregue:** home, cabeçalho e ficha passaram a escrever `?categorias=` (`src/pages/HomePage.tsx`, `src/components/Layout.tsx`, `src/pages/ProductPage.tsx`) e `useCatalogPageState` migra o `?categoria=` antigo para `categorias` com `replace`, sem quebrar link existente. Teste em `src/lib/useCatalogPageState.test.tsx`.
### N-176 · [baixo · S] · Rascunho do termo de busca por sessão
- **O que é:** o termo digitado e não submetido vive só em memória; recarregar ou duplicar a aba o perde.
- **Como fazer:** gravar o rascunho no armazenamento de sessão com atraso curto em `src/lib/useCatalogPageState.ts:68` e reidratar quando não houver termo na URL.
- **Benefício:** quem recarrega a página não precisa digitar de novo.
- **Referência:** NN/g, salvamento automático.

- **Entregue:** `src/lib/searchDraft.ts` guarda o termo no `sessionStorage` (`promo-brindes:search-draft:v1`), com gravação adiada em 400 ms para não escrever a cada tecla; `useCatalogPageState` reidrata só quando a URL não traz `q` (leitura única via `useRef`) e zera o rascunho ao submeter, limpar ou remover o chip da busca. Testes em `src/lib/searchDraft.test.ts` e `src/lib/useCatalogPageState.test.tsx`.

### N-177 · [médio · M] · Canonical e indexação do catálogo por lista de parâmetros
- **O que é:** o canonical do catálogo ignora a consulta, então toda combinação filtrada aponta para o catálogo puro.
- **Como fazer:** canonical derivado de uma lista branca de parâmetros em ordem estável, e marcação de não indexar para combinações fora dessa lista ou páginas profundas, em `src/pages/CatalogPage.tsx:28` e `src/components/Seo.tsx:37`.
- **Benefício:** as combinações que valem tráfego passam a ter endereço próprio; o resto consolida.
- **Referência:** documentação de canonical e facetas.
- **[190]** mesma etapa do plano técnico.

### N-178 · [médio · S] · Evento por filtro aplicado
- **O que é:** nenhum evento distingue qual filtro foi aplicado ou removido.
- **Como fazer:** acrescentar o evento com dimensão, ação e contagem de filtros ativos em `src/lib/analytics.ts:4-46` e disparar em `src/lib/useCatalogPageState.ts:280-286`.
- **Benefício:** mostra quais filtros levam ao produto e quais são ruído, o que orienta o que simplificar.
- **Referência:** prática de instrumentação de catálogo.
- Depende de: N-191.

---

# Bloco 9 — Celular, tablet, gestos e multi-dispositivo (N-179 a N-190)

## O que eu confirmei no código, com os comandos

| Fato | Como conferi |
|---|---|
| Nenhuma regra de estado pressionado, nenhuma guarda de ponteiro, 63 regras de passagem do mouse | `grep -c ":active" src/styles.css` → 0 · `grep -c "@media (hover" src/styles.css` → 0 · `grep -c ":hover" src/styles.css` → 63 |
| A janela declara cobrir a área segura, mas só três pontos do estilo a respeitam | `index.html:5` tem `viewport-fit=cover`; `grep -n "env(safe-area" src/styles.css` → 3 ocorrências (2573, 2660, 5451) |
| Sem manifesto e sem ícone de toque | `ls public/` → marca, ícone, imagens e robôs; `index.html` não referencia manifesto |
| Cor de tema única e clara, sem variante escura | `index.html:6` |
| Testes de celular em um único aparelho, retrato | `playwright.config.ts:27-32` → quatro perfis, um deles celular (Pixel 7), nenhum tablet e nenhum modo horizontal |
| 38 blocos de consulta de mídia, todos em pixels, e nenhuma regra de orientação | `grep -c "@media" src/styles.css` → 38; nenhuma consulta de orientação ou de altura máxima |

### N-179 · [alto · M] · Feedback de toque em toda a camada de ação
- **O que é:** o realce nativo de toque está desligado no estilo global, não existe nenhuma regra de estado pressionado, e as 63 regras de passagem do mouse não têm guarda de ponteiro, então no celular elas disparam e ficam presas depois do toque.
- **Como fazer:** reverter ou substituir o desligamento em `src/styles.css:285-288` por um estado próprio; criar o bloco de estado pressionado para as classes de ação; e envolver as regras de passagem em uma guarda de ponteiro fino.
- **Benefício:** cada toque passa a confirmar que foi registrado, e nenhum efeito fica preso depois do toque.
- **Referência:** Material Design 3, estados de interação; Apple HIG, feedback de toque.
- **[mockup]**

### N-180 · [alto · S] · Campos que fazem o iOS dar zoom ao focar
- **O que é:** seis campos têm fonte abaixo de 16 pixels, e o Safari amplia a página ao focar, quebrando o layout do catálogo e do painel de seleção.
- **Como fazer:** forçar 16 pixels nesses campos (`src/styles.css:893, 1681, 2248, 2456, 2551, 5175`) dentro do bloco de tela pequena.
- **Benefício:** focar um campo deixa de deslocar a página inteira no aparelho mais usado.
- **Referência:** Apple HIG, campos de texto.
- **[190]** mesma etapa do plano técnico.

- **Entregue:** bloco `@media (max-width: 47.5em)` no fim de `src/styles.css` fixa `font-size: 16px` em `input` (exceto checkbox, radio, range e botões), `textarea` e `select`, cobrindo os seis campos apontados de uma vez.

### N-181 · [alto · S] · Menu de celular com rolagem própria
- **O que é:** com a rolagem do corpo travada, o menu não rola e corta os últimos itens em telas baixas e no modo horizontal.
- **Como fazer:** altura máxima relativa à janela e rolagem interna com contenção em `src/styles.css:734-751`, junto do travamento de `src/components/Layout.tsx:103`.
- **Benefício:** todos os destinos voltam a ser alcançáveis.
- **Referência:** WCAG 1.4.10 (refluxo).
- Equivalente a N-036 e N-124; executar uma só.

### N-182 · [alto · M] · Teclado virtual cobre a ação principal do painel
- **O que é:** o painel de seleção é dimensionado por posicionamento absoluto e altura total, sem unidade de janela dinâmica nem consulta da janela visível, então o teclado cobre o botão que transforma a seleção em briefing.
- **Como fazer:** usar unidade de janela dinâmica no painel (`src/styles.css:2343-2361`) e, quando o teclado aparecer, reduzir a altura pela janela visível, mantendo o rodapé do painel acima dele (`src/components/QuoteDrawer.tsx:173-186, 261-270`).
- **Benefício:** o visitante que digita a quantidade consegue concluir sem fechar o teclado às cegas.
- **Referência:** Apple HIG, teclado; Material Design 3, folhas e teclado.

### N-183 · [alto · M] · Manifesto de aplicativo, ícone de toque e cor de tema
- **O que é:** sem manifesto nem ícone de toque, adicionar à tela inicial gera atalho sem nome nem ícone adequados; e a cor de tema é única e clara, sem variante escura nem esquema de cor declarado.
- **Como fazer:** acrescentar o manifesto com nome, cor de tema e ícones, o ícone de toque e a variante escura da cor de tema, referenciados em `index.html:6`; incluí-los no mapeamento de rotas estáticas para não caírem no tratamento de página não encontrada; e repetir as duas metas no shell servido pelo backend (`api/_lib/pageShell.ts:65`), que hoje não as replica.
- **Benefício:** cliente recorrente passa a ter o site como atalho reconhecível, e a barra do navegador deixa de brigar com o tema do aparelho.
- **Referência:** especificação de manifesto de aplicativo web.

### N-184 · [médio · S] · Área segura em todos os elementos fixos
- **O que é:** a janela declara cobrir a área segura, mas apenas três pontos do estilo a respeitam; os insets lateral e superior não são tratados em nenhum.
- **Como fazer:** estender o tratamento já usado em `src/styles.css:2573, 2660, 5451` ao aviso de desfazer, à bandeja de comparação e ao rodapé das sobreposições, incluindo os insets lateral e superior onde há elemento fixo.
- **Benefício:** no aparelho com recorte e barra inferior, nenhum controle fixo fica parcialmente coberto.
- **Referência:** Apple HIG, áreas seguras.

### N-185 · [médio · M] · Deslizar entre as fotos do produto
- **O que é:** a galeria troca de foto só por botões, e na ampliação também não há gesto.
- **Como fazer:** tratar o deslize horizontal em `src/components/ProductGallery.tsx:70-85` e na ampliação (`:86-96`), chamando a mesma função das setas e mantendo os botões visíveis.
- **Benefício:** examinar o produto no celular passa a custar um gesto em vez de uma mira.
- **Referência:** Material Design 3, carrossel.

### N-186 · [médio · M] · Bandeja de comparação e botão flutuante deixam de brigar
- **O que é:** a bandeja fixa não respeita a área segura, e o botão flutuante de seleção fica sobre os botões dela; o aviso de desfazer também sobrepõe o botão flutuante na faixa de 561 a 760 pixels.
- **Como fazer:** reservar espaço na bandeja ou elevar o botão flutuante quando ela existe (`src/styles.css:1194-1203, 1259-1266, 2656-2673`), e mover a regra de posição do aviso para o mesmo ponto de quebra que exibe o botão (`:3201-3205, 3954`).
- **Benefício:** as três camadas fixas do celular param de se cobrir no momento da decisão.
- **Referência:** Material Design 3, ordem de empilhamento.
- **[mockup]** acrescentado em revisão: reposiciona controles fixos visíveis.
- Equivalente a N-037; executar uma das duas. Corrigido em revisão: a referência anterior apontava para a etapa errada.

### N-187 · [médio · S] · Fechar sobreposição tocando fora, de forma confiável no iOS
- **O que é:** o fechamento por toque fora depende do evento de pressionar o botão em um elemento sem indicação de clique, padrão que não dispara de forma confiável no iOS.
- **Como fazer:** usar eventos de ponteiro e exigir pressionar e soltar no próprio fundo, em `src/components/QuoteDrawer.tsx:173-179` e `src/pages/CatalogPage.tsx:54`.
- **Benefício:** o gesto mais natural para fechar passa a funcionar no aparelho em que hoje falha.
- **Referência:** especificação de eventos de ponteiro.
- Equivalente a N-042; executar uma das duas.

### N-188 · [médio · M] · Rolagem aninhada no painel de filtros
- **O que é:** a árvore de categorias tem rolagem própria dentro do painel, então o dedo fica preso no meio da folha.
- **Como fazer:** deixar uma única superfície de rolagem no painel, com a árvore crescendo dentro dela (`src/styles.css:5205-5209, 5439-5445`), e usar contenção de rolagem apenas na borda externa.
- **Benefício:** rolar os filtros no celular deixa de depender de acertar a região certa.
- **Referência:** Material Design 3, folhas com conteúdo rolável.

### N-189 · [médio · M] · Modo horizontal e faixa de tablet
- **O que é:** não existe nenhuma regra de orientação nem de altura máxima, então no celular na horizontal o bloco de abertura ocupa quase duas telas; e na faixa de 761 a 980 pixels o visitante fica sem atalho para a seleção, porque o menu compacto já está ativo, a barra de filtros está escondida e o botão flutuante ainda não aparece.
- **Como fazer:** acrescentar regras de altura máxima para o bloco de abertura e exibir o botão flutuante também na faixa de tablet (`src/styles.css:3818-3819, 3830, 3850, 3892`).
- **Benefício:** tablet e celular na horizontal deixam de ser estados sem saída para a seleção.
- **Referência:** WCAG 1.3.4 (orientação); Material Design 3, grades adaptativas.
- **[mockup]**

### N-190 · [médio · M] · Testes em tablet, modo horizontal e largura estreita
- **O que é:** a suíte tem quatro perfis e apenas um de celular, em retrato; não há tablet nem modo horizontal, e nenhum teste verifica estouro horizontal nas rotas de conversão.
- **Como fazer:** acrescentar perfis de tablet e de celular na horizontal em `playwright.config.ts:27-32`, e casos em 360 pixels de largura para catálogo com bandeja, orçamento com itens, painel aberto e detalhe do orçamento, exigindo largura do documento igual à da janela.
- **Benefício:** os estados que mais quebram passam a ter cobertura; hoje só um visitante os descobriria.
- **Referência:** WCAG 1.4.10.
- **[190]** complementa a etapa de estouro horizontal do plano técnico.

---

# Bloco 10 — Métricas, testes e iteração contínua (N-191 a N-200)

## O que existe hoje, e o buraco que a auditoria achou

Há um mapa de eventos de funil tipado em `src/lib/analytics.ts` com lista branca de propriedades, e um gancho de teste pronto para asserção de evento. O que falta é grave: **nenhum evento de navegação existe**, abrir o painel de seleção (a micro-conversão central, com seis pontos de entrada) não emite nada, e o envio de briefing pelo caminho de reserva por e-mail **não dispara o evento de envio**, então envios reais ficam fora do funil. Também não há evento de abandono de etapa, de retomada de rascunho, de erro de navegação nem de falha de carregamento. Há 62 testes de ponta a ponta e zero asserção de evento.

### N-191 · [alto · S] · Caminho de reserva por e-mail invisível no funil
- **O que é:** o evento de briefing enviado dispara apenas no caminho normal (`src/pages/QuotePage.tsx:311-312`). O caminho de reserva (`:360-363`) não emite nada, então não se sabe quantas pessoas caem nele.
- **Como fazer:** emitir um evento **próprio** no ramo de reserva, do tipo "rascunho de e-mail aberto", nunca o evento de pedido enviado.
- **Atenção, apontado em revisão e confirmado por leitura:** aquele ramo só faz `window.location.href = result.href` com um endereço de e-mail. Abrir o cliente de e-mail **não é** um pedido recebido: o visitante pode fechar o rascunho sem enviar. Contar como enviado inflaria a conversão, que é o erro oposto ao de hoje. O funil de N-192 deve tratar esse evento como etapa intermediária, não como conclusão, e o número de pedidos recebidos continua vindo do banco.
- **Benefício:** mostra quantas pessoas são jogadas no caminho de reserva, hoje invisível, sem contaminar a taxa de conversão.
- **Referência:** prática de integridade de funil.

- **Entregue:** o ramo de reserva passou a emitir `quote_email_draft_opened` com `item_count` em `src/pages/QuotePage.tsx` (nunca `quote_submitted`), evento declarado no mapa de funil de `src/lib/analytics.ts` com o comentário de que rascunho aberto não é pedido recebido. Teste em `src/pages/QuotePage.context.test.tsx`.

### N-192 · [alto · M] · Abrir a seleção passa a ser um evento
- **O que é:** abrir o painel de seleção não emite evento nenhum, nos seis pontos que o abrem.
- **Como fazer:** emitir o evento com o gatilho de origem (cabeçalho, botão flutuante, cartão, automático) em `src/context/QuoteCartContext.tsx:113, 126`, declarando o evento no mapa de `src/lib/analytics.ts:4-45`.
- **Benefício:** mede a micro-conversão central e mostra qual gatilho funciona, informação necessária para decidir a etapa N-031.
- **Referência:** prática de instrumentação de interface.

- **Entregue:** `selection_opened` com gatilho em `src/context/QuoteCartContext.tsx` (gatilhos em cabeçalho, FAB, cartão, produto, aviso e automático); `overlay_opened`/`overlay_closed` com via de fechamento em seleção, filtros e menu do celular. Guarda: `scripts/validate-analytics-contract.mjs`.
### N-193 · [alto · S] · Abandono de etapa visível
- **O que é:** as cinco saídas antecipadas do envio do briefing não emitem evento, então não se sabe por que o visitante não concluiu.
- **Como fazer:** emitir o evento de validação falhada com o nome do campo em cada uma das saídas de `src/pages/QuotePage.tsx:258-283`, sem nunca enviar o valor digitado.
- **Benefício:** aponta o campo que trava o pedido, que é a otimização mais rentável do site.
- **Referência:** NN/g, análise de formulários.

- **Entregue:** `quote_validation_failed` com o campo em `src/pages/QuotePage.tsx` (nunca o valor digitado).
### N-194 · [alto · S] · Retomada e descarte de rascunho medidos
- **O que é:** o rascunho existe e é central, mas retomar e descartar não são medidos.
- **Como fazer:** emitir eventos em `src/pages/QuotePage.tsx:71` (retomada, com a idade do rascunho em faixas) e `:238-245` (descarte), ligando a retomada ao resultado final.
- **Benefício:** mostra se o rascunho salva pedidos ou se as pessoas o descartam por desconfiança, que é o que a etapa N-139 ataca.
- **Referência:** prática de instrumentação de salvamento automático.
- Depende de: N-139.

- **Entregue:** `quote_draft_resumed` e `quote_draft_discarded` com faixa de idade em `src/pages/QuotePage.tsx`.
### N-195 · [alto · S] · Evento de navegação por destino e superfície
- **O que é:** nenhum evento distingue por onde o visitante chegou a um destino.
- **Como fazer:** declarar o evento com superfície (cabeçalho, menu de celular, rodapé, botão flutuante), destino e, no caso do retorno, origem; disparar nos componentes de navegação e no componente de retorno.
- **Benefício:** mede o que os blocos 1, 3 e 5 mudaram, inclusive o uso do retorno.
- **Referência:** prática de instrumentação de navegação.
- Depende de: N-003, N-051.

- **Entregue:** `navigation_used` no cabeçalho, no menu do celular e no rodapé de `src/components/Layout.tsx`, na trilha e nos componentes de retorno; `navigation_return_used` em `BackLink`/`ReturnActions`.
### N-196 · [médio · M] · Falha de carregamento e nova tentativa medidas
- **O que é:** falha de carregamento e clique em tentar novamente não são medidos em nenhuma das cinco telas que os têm; o evento de página não encontrada colapsa qualquer rota fora da lista.
- **Como fazer:** emitir o evento com superfície e motivo em `src/components/CatalogFeedback.tsx:21-30` e nas cinco telas, e separar a rota de página não encontrada na lista de rotas de `src/lib/analytics.ts:104-117`.
- **Benefício:** separa lentidão de falha e revela links internos quebrados.
- **Referência:** prática de observabilidade de cliente.

- **Entregue:** `CatalogError` em `src/components/CatalogFeedback.tsx` emite `load_failed`/`load_retried`; teste `src/pages/HomePage.loadFailure.test.tsx`.
### N-197 · [médio · M] · Asserção de evento nos testes de jornada
- **O que é:** 62 testes de ponta a ponta e nenhuma asserção de evento, embora exista um gancho pronto para isso em `src/lib/analytics.ts:144-146`.
- **Como fazer:** um utilitário de leitura de eventos no diretório de testes de ponta a ponta e asserções nos pontos de jornada de `e2e/journey.spec.ts`, exigindo a sequência do funil.
- **Benefício:** impede que uma refatoração apague um evento sem ninguém notar, que é como um funil morre.
- **Referência:** prática de teste de instrumentação.
- Depende de: N-191, N-192, N-193.

- **Entregue:** `e2e/helpers/analytics.ts` (`captureAnalytics`/`expectFunnelSequence`) e asserção de sequência em `e2e/journey.spec.ts`.
### N-198 · [médio · S] · Guarda de contrato dos eventos
- **O que é:** nada garante que um evento declarado tenha ponto de disparo, nem que um disparo exista no mapa.
- **Como fazer:** um verificador em `scripts/` que compare o mapa de eventos com as chamadas no código, registrado no gate de qualidade.
- **Benefício:** o contrato de medição para de divergir em silêncio.
- **Referência:** prática de contrato verificado.
- Depende de: N-191.

- **Entregue:** `scripts/validate-analytics-contract.mjs` compara o mapa com os disparos (62 eventos, 62 disparos), linha de base em `scripts/analytics-contract-baseline.json`, suíte `tests/validate-analytics-contract.node.mjs` no gate `test:node`.
### N-199 · [médio · M] · Base técnica para comparar duas variantes
- **O que é:** não há divisão por visitante, então não existe base para decidir por medição as mudanças arriscadas deste plano.
- **Como fazer:** um módulo de experimentos com divisão determinística por identificador local, exposto junto dos sinalizadores de `src/lib/siteFeatureFlags.ts:5-7`, enviando a variante como propriedade de todo evento de funil. Sem serviço externo e sem dado pessoal novo. Primeiros candidatos: abrir ou não o painel a cada item (N-031) e folha inferior contra painel lateral (N-179).
- **Benefício:** as duas mudanças de maior risco passam a ser decididas por dado.
- **Referência:** prática de experimentação.
- Depende de: N-191, N-031, N-179.

- **Entregue:** `src/lib/experiments.ts` (FNV-1a sobre identificador local, faixa `a`/`b`), ligado por `VITE_EXPERIMENTS_ENABLED`; a faixa entra como `experiment_cohort` em todo evento de funil. Teste `src/lib/experiments.test.ts`.
### N-200 · [médio · S] · Dicionário de métricas e respeito à preferência de não rastrear
- **O que é:** fechar o ciclo com um documento versionado de métricas e uma única guarda de consentimento. Hoje a coleta não observa a preferência de não rastrear do navegador nem oferece recusa.
- **Como fazer:** um documento em `docs/` com cada indicador, o evento que o alimenta, a meta e o valor atual declarado como desconhecido; e uma guarda única em `src/lib/analytics.ts:119-149` e `src/lib/clientObservability.ts:9-18` que respeite a preferência do navegador e a recusa do visitante, registrada no aviso de privacidade. Indicadores propostos: uso do retorno por visita ao produto, profundidade de filtros antes do primeiro produto aberto, tempo até o primeiro item adicionado em faixas, conclusão do briefing por etapa, retomada de rascunho ligada ao envio, e fechamento de sobreposição pelo gesto de voltar.
- **Benefício:** a medição cresce com base declarada e sem criar passivo de privacidade.
- **Referência:** LGPD, minimização de dados; prática de dicionário de métricas.
- Depende de: N-191, N-195.


---

# Anexo — Achados e sugestões que não entraram nas 200 etapas

Cabem em uma etapa cada, se o dono quiser ampliar o plano.

| Onde | Item |
|---|---|
| `src/styles.css:3880-3881`, `src/pages/CatalogPage.tsx:79` | Paginação vira só ícone no celular, sem nome acessível: ou mantém o texto reduzido, ou declara o nome. |
| `src/components/Layout.tsx:13-21, 194-197` | "Tendências" é um recorte do catálogo, mas aparece no menu como destino irmão: indentar no menu de celular deixaria a hierarquia visível. |
| `src/pages/CatalogPage.tsx:54-61` | Painel de filtros poderia aplicar ao fechar, com resumo do que mudou, em vez de aplicar a cada toque. |
| `src/components/Layout.tsx:175, 260`, `src/components/QuoteDrawer.tsx` | Proxy de mapa de calor com o serviço de análise já liberado na política de segurança: evento de clique com a posição relativa, sem gravação de sessão. |
| `src/pages/QuotePage.tsx` (bloco de sucesso) | Pesquisa de uma pergunta na confirmação do briefing, para capturar a intenção enquanto ela é fresca. |
| `src/lib/analytics.ts:49` | Segmentar o funil por dispositivo e por origem de campanha sem enviar a consulta da URL. |
| novo hook em `src/lib/` | Medir saída de etapa por mudança de visibilidade da aba, não por evento de descarregamento, que é descartado em celular. |
| `src/App.tsx:36-82`, `src/lib/customerAuthRedirect.ts` | Detecção de laço de redirecionamento na área do cliente, onde o risco existe de fato. |
| `scripts/smoke-deployment.mjs:90-101` | O smoke confirma a presença do script de análise, mas não prova que um evento é aceito, nem cobre o serviço de desempenho. |
| `src/components/SearchAutocomplete.tsx:51-56` | A tecla de escape no campo de busca poderia restaurar o termo digitado antes da navegação por setas. |
| `src/styles.css` (38 blocos de consulta de mídia) | Pontos de quebra consolidados em quatro valores, pré-requisito prático da faixa de tablet (N-189). |
| `src/pages/BackofficePage.tsx:179, 257` | Abrir um pedido por link em vez de botão, para permitir abrir em nova aba (complementa N-017). |
| `src/components/Layout.tsx:187-192` | A busca do menu de celular é um campo cru e perde o autocomplete que o cabeçalho de desktop tem. |
| `src/components/Layout.tsx:103`, `QuoteDrawer.tsx:46`, `ProductGallery.tsx:54`, `useCatalogPageState.ts:244` | O travamento de rolagem por ocultar o excesso vaza no iOS e não protege do gesto de atualizar a página; o contador de camadas de N-033 é o pré-requisito para trocar a técnica. |
| `src/styles.css:1219, 1258, 1262, 2544, 3951` | Alvos de toque abaixo do mínimo e com um pixel de espaçamento nas superfícies de decisão. |

> A verificação achado por achado das dimensões de navegação ainda estava em execução quando este documento foi fechado. Os fatos do bloco 9 foram conferidos por mim, com os comandos registrados na tabela do próprio bloco. Se a verificação pendente derrubar algum ponto, a correção entra como novo commit nesta mesma branch, com o motivo no texto da etapa, como foi feito no plano técnico.

- **Entregue:** `src/lib/analyticsConsent.ts` (GPC/DNT + recusa guardada, respeitada por `trackFunnelEvent`, que é o caminho de `reportClientError`), controle de recusa na seção 5 de `src/pages/PrivacyPage.tsx`, indicadores novos em `docs/METRICAS_FUNIL.md`. Teste `src/lib/analyticsConsent.test.ts`.