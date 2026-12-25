# AUDITORIA DE DESIGN

Site Promo Brindes, `adm01-debug/Promo_Brindes_V1`, código em `main` no commit `32412a9`, dezembro de 2026.

As telas foram vistas em navegador real, em 375×812, 1366×768 e 1920×1080: produção (somente leitura) e o mesmo código rodando localmente, com dados simulados nas telas que pedem login. O CSS principal de produção é idêntico ao do build auditado. O padrão decidido está em [PADRAO-ALVO.md](./PADRAO-ALVO.md) e as correções em [PLANO-150.md](./PLANO-150.md).

## 1. Resumo para o dono

O site tem identidade forte, contraste de texto bom e quase tudo tem carregando, vazio e erro. O que pesa contra ele é tamanho: título de campanha usado em tela de trabalho, letra miúda demais logo ao lado e espaço grande entre blocos. Quem procura um produto ou um pedido precisa rolar antes de ver o primeiro. No celular, sete telas passam da largura do aparelho.

### Nota por dimensão

Cada nota é a média dos percentuais da coluna ao lado, dividida por 10 e arredondada para meio ponto. Não há peso escondido.

| Dimensão | Nota | Números que sustentam |
|---|---:|---|
| Escala e proporção | 1,5 | 7% dos tamanhos de texto na escala; título até 28px em 1 de 22 telas de trabalho (5%); título de vitrine no padrão em 6 de 23 telas (26%) |
| Componentes | 2 | altura padrão em 20% dos botões e 13% dos campos; 34% dos botões usam a classe comum |
| Texto | 4 | 66% das regras com 12px ou mais; 39% das alturas de linha e 16% dos espaçamentos de letra no padrão |
| Espaçamento | 4 | 34% na escala; 44% em múltiplo de 4px |
| Espaços vazios | 5 | 24 de 48 cenários sem faixa vazia de 160px ou mais em 1366px (50%) |
| Fontes | 5,5 | 65% das famílias por token; 44% dos pesos no padrão |
| Ícones | 5,5 | 28% em 16, 20 ou 24px; 78% proporcionais ao texto ao lado |
| Quebras de design | 6 | 39 de 48 cenários sem rolagem lateral em 375px (81%); 15 de 37 rotas sem nenhuma quebra visível (41%) |
| Estados | 6 | 53 dos 92 estados esperados existem (58%) |
| Forma | 6,5 | raio 56%, sombra 15%, borda 82%, camada 92%, duração 75% |
| Textos de interface | 6,5 | "Tentar de novo" com o mesmo nome em 44% das telas; botão do catálogo em 31%; etiquetas 95%; aspas 80%; máscara de telefone 67% |
| Layout | 7 | 68% das regras responsivas nos quatro cortes do padrão |
| Cor | 7,5 | 64% por token; 99,9% dos textos com contraste; 62% das bordas de controle visíveis |
| Acessibilidade | 7,5 | alvo de 24px 95%; alvo de 44px 67%; foco visível 93%; exemplo de campo legível 36%; borda 62%; títulos em ordem 95% |

As 15 rotas sem quebra visível: `/tendencias`, `/escolher`, `/selecoes/compartilhada`, `/aprovar/:token/imprimir`, `/revista/:token`, `/revista/:token/imprimir`, `/presente/:token`, `/ideias`, `/ideia`, `/privacidade`, `/mapa-do-site`, `/auth/confirm`, `/definir-senha`, `/estudio` e a página 404.

### Os 10 piores problemas

1. **Quatro páginas perdem a versão de celular.** `/sobre` chega a 706px de largura numa tela de 375px, em produção. O arquivo de estilo da página carrega depois do geral e apaga a regra de celular. [E001](./PLANO-150.md#e001), [E002](./PLANO-150.md#e002), [E003](./PLANO-150.md#e003), [E005](./PLANO-150.md#e005) e a trava [E146](./PLANO-150.md#e146).
2. **Links que caem em página de erro.** "Modo escolha" e "Me dá uma ideia" no rodapé, os botões finais da campanha e da aprovação e "Entre na sua conta" levam a página que não existe em produção. [E024](./PLANO-150.md#e024), [E025](./PLANO-150.md#e025), [E026](./PLANO-150.md#e026).
3. **O comercial não vê nenhum pedido inteiro ao abrir a fila.** Em 1366×768 cabem zero cartões completos. O título tem 109px, contra 24px no padrão do Shopify. [E071](./PLANO-150.md#e071), [E116](./PLANO-150.md#e116).
4. **A observação do cliente fica preta sobre preto no pedido do back-office.** O botão que troca de fila também some. [E009](./PLANO-150.md#e009), [E010](./PLANO-150.md#e010).
5. **O catálogo não mostra produto na primeira tela.** O primeiro cartão aparece a 1032px, numa tela de 768px. [E062](./PLANO-150.md#e062).
6. **Cada orçamento do cliente mostra um comentário de programador na tela.** [E008](./PLANO-150.md#e008).
7. **Letra abaixo de 12px em mais da metade dos textos** do catálogo (68%), do briefing (72%) e da fila de orçamentos (77%). [E082](./PLANO-150.md#e082), [E084](./PLANO-150.md#e084), [E085](./PLANO-150.md#e085).
8. **Minha conta e as filas rolam para o lado no celular:** 637px na conta, 606px em orçamentos, 545px no detalhe, 529px em contatos. [E006](./PLANO-150.md#e006), [E007](./PLANO-150.md#e007), [E038](./PLANO-150.md#e038).
9. **Botões cinza do navegador em ações importantes,** como Abrir pedido, Baixar pack e as ações de kits e revistas. [E019](./PLANO-150.md#e019), [E018](./PLANO-150.md#e018).
10. **Limpar fila, Encerrar e Spam acontecem em um clique,** sem confirmação. [E126](./PLANO-150.md#e126).

### O que a pessoa vai perceber depois

- O comprador abre o catálogo e já vê produto. No celular nada vaza da tela.
- O cliente chega ao histórico de orçamentos rolando menos e lê tudo sem forçar a vista.
- Quem aprova encontra os itens e o botão Aprovo mais cedo.
- O comercial vê seis pedidos por tela na fila, em vez de três, lê o que o cliente escreveu e não encerra um pedido por engano.
- Botões, campos, cores e mensagens passam a se comportar igual em todas as telas. Menu, caminhos e identidade continuam os mesmos.

## 2. O que importa neste sistema (Fase 0)

**Finalidade.** Site B2B de brindes sem preço, pagamento ou pedido. O comprador escolhe produtos, conta o contexto e recebe uma proposta feita pelo time. Fontes: `docs/agentes/regras-dominio.md`, `src/App.tsx`, `src/lib/navigation.ts`.

### Perfis e tarefas

**1. Visitante comprador** (marketing, RH, eventos)
1. Achar um produto: `/` ou `/catalogo` → buscar ou filtrar → `/produto/:id`.
2. Montar a seleção: `/produto` → cor e quantidade, Adicionar → gaveta Minha seleção.
3. Pedir proposta: gaveta → Transformar em briefing → `/orcamento` → Enviar briefing → `/orcamento/enviado/:protocolo`.
4. Montar um kit: `/montar-kit` → escolher estrutura e itens → Minha seleção.
5. Comparar dois itens: `/catalogo` → marcar dois → `/duelo`.
6. Partir de uma data ou coleção: `/datas-comemorativas` ou `/catalogos` → abrir → `/catalogo` filtrado.
7. Buscar aprovação interna: gaveta → gerar link → WhatsApp → `/aprovar/:token`.
8. Falar com a empresa: `/contato` → formulário, telefone ou WhatsApp.

**2. Cliente logado**
1. Entrar: `/entrar` → link, código ou senha → `/minha-conta`.
2. Ver o andamento: `/minha-conta` → abrir orçamento → `/minha-conta/orcamentos/:id`.
3. Baixar a proposta: detalhe → abrir arquivo.
4. Pedir ajuste: detalhe → Precisa ajustar algo? → enviar.
5. Repetir: detalhe → Solicitar novamente → `/orcamento`.
6. Retomar seleção salva: `/minha-conta` → Retomar → gaveta.
7. Cuidar de marca, kits, revistas e mockups: `/minha-conta`.
8. Cuidar dos próprios dados: parar WhatsApp, baixar dados, excluir conta.

**3. Quem recebe o link** (chefe, colega, presenteado)
1. Aprovar: `/aprovar/:token` → conferir → Aprovo.
2. Pedir ajuste ou preço: mesma tela → WhatsApp ou `/orcamento`.
3. Apresentar ou imprimir: mesma tela → Apresentar, ou `/aprovar/:token/imprimir`.
4. Usar a seleção recebida: `/selecoes/compartilhada` → duplicar ou juntar.
5. Ler revista, campanha ou presente: `/revista`, `/campanha`, `/presente` (QR do kit).

**4. Operador comercial**
1. Ver o que chegou: `/admin/orcamentos` → filtrar por estágio.
2. Achar um pedido: busca → detalhe (`?pedido=`).
3. Mudar o estágio: detalhe → botão do estágio.
4. Publicar proposta: detalhe em curadoria → título, PDF, validade.
5. Responder ajuste: detalhe → Registrar resposta.
6. Cuidar de avisos que falharam: fila de notificações → motivo → Reprocessar.
7. Tratar contatos: `/admin/contatos` → mudar estágio.

**Onde é usado (INFERÊNCIA, sem dado de analítica):** comprador e operador em notebook 1366x768, em horário comercial; link de aprovação e presente no celular, abertos do WhatsApp; feed no celular.

### O que cada tela precisa entregar primeiro

| Tela | Tipo | Procurado primeiro | Ação principal |
|---|---|---|---|
| `/` | vitrine | o que a empresa oferece, busca | Explorar o catálogo |
| `/feed` | vitrine | próximo item | Adicionar |
| `/catalogo` | vitrine, lista | busca e fotos | Adicionar |
| `/produto` | vitrine, detalhe | foto, mínimo, cor | Adicionar à minha seleção |
| `/catalogos`, `/ideias`, `/tendencias` | vitrine, índice | tema | Abrir |
| `/datas-comemorativas` | vitrine, calendário | próxima data e prazo | Ver ideias |
| `/montar-kit` | vitrine com formulário | espaços do kit | Adicionar kit |
| `/duelo` | trabalho, comparação | diferenças | Pedir preço |
| Gaveta | trabalho, revisão | itens e quantidades | Transformar em briefing |
| `/orcamento` | trabalho, formulário | o que falta preencher | Enviar briefing |
| `/orcamento/enviado` | trabalho, confirmação | protocolo e próximo passo | Acompanhar |
| `/aprovar` | trabalho, decisão | itens e quantidades | Aprovo |
| `/contato` | vitrine com formulário | telefone, WhatsApp | Enviar |
| `/entrar`, `/definir-senha`, `/auth/confirm` | trabalho, acesso | campo de e-mail | Entrar |
| `/minha-conta` | trabalho, lista | situação do orçamento | Ver solicitação |
| `/minha-conta/orcamentos/:id` | trabalho, detalhe | situação e proposta | Abrir proposta |
| `/admin/orcamentos` | trabalho, fila | novos e tempo de espera | Abrir pedido |
| `/admin/contatos` | trabalho, fila | novos | Mudar estágio |
| `/admin/marcar-area` | trabalho, ferramenta | foto | Copiar |
| `/privacidade`, `/sobre`, `/mapa-do-site`, 404 | vitrine, leitura | título | Voltar ao catálogo |

### Referências de proporção na web

| Link aberto | O que mostra | O que serve aqui |
|---|---|---|
| https://www.4imprint.com/tag/97/t-shirts (imagem vista) | h1 30px, texto 16px, faixa de título com cerca de 150px; ordenar e paginação antes da grade; 50 por página; filtros à esquerda | título de lista pequeno, produtos mais cedo na tela |
| https://www.4imprint.com/ | busca no cabeçalho, 13 categorias em cartão | busca como caminho principal |
| https://www.4imprint.com/search/category/30/drinkware | cartão com foto, nome, mínimo, prazo de envio e código | mínimo e código visíveis no cartão |
| https://www.vistaprint.com/promotional-products (imagem vista) | h1 36px, h2 28, h3 18,7, texto 14; botões com raio 8; 1 botão cheio e 2 de contorno | uma ação principal por bloco |
| https://www.stickermule.com/ | 1 título curto, 2 botões, 7 blocos com imagem e nome | poucas opções na abertura |
| https://www.xbzbrindes.com.br/ | fornecedor brasileiro: foto, código e nome, sem preço nos lançamentos; h1 37, h3 18, texto 16 | catálogo sem preço funciona com código em destaque |
| https://unpkg.com/@shopify/polaris-tokens@9.4.2/dist/css/styles.css | texto 13px (16px no celular), títulos 14, 20 e 24px, respiro de cartão 16px, célula de tabela 6px | densidade do back-office |
| https://shopify.dev/docs/api/app-home/patterns/templates/resource-index | tabela com 1 ação principal, situação em selo, números marcados, vazio só quando não há nada | modelo para as filas |

**Comparação direta:** o h1 da fila de orçamentos mede 109px em 1366px, contra 24px no Polaris. O h1 do catálogo mede 112px em 1920px, contra 30px na 4imprint.

**Não consegui abrir ou não tentei:** páginas de tipografia e densidade do Polaris (redirecionam para shopify.dev); 4imprint `/tag/71/tumblers` (redirecionou para todas as categorias); catálogo da Innovation Brindes (não achado na busca). A frase de que o admin do Shopify usa densidade alta por padrão veio só do resumo da busca.

### Reconhecimento técnico

- React 19, Vite e TypeScript, com CSS puro. Não há Tailwind nem biblioteca de componentes. Ícones: lucide-react. Animação: gsap e CSS.
- Tokens: dois blocos `:root` em `src/styles.css:95` e `src/styles.css:1660`.
- Fontes: `system-ui` na interface; Space Grotesk 500, 600 e 700 em `public/fonts`, com `font-display: optional` e pré-carga de 500 e 700.
- 37 folhas de CSS com 12.407 declarações; `src/styles.css` sozinho tem 3.130 linhas.
- 37 rotas em `src/App.tsx:215` a `src/App.tsx:258`, quatro delas atrás de chave de ligação.
- 91 componentes em `src/components`.

## 3. Inventário em números

### Linha de base

É o número que mede o progresso. Contagem por script em todos os `.css` de `src/`, sem impressão, `@font-face` e `@keyframes`.

| Dimensão | No padrão | Usos |
|---|---:|---:|
| Tamanho de texto (12/14/16/18/24) | 7% | 66 de 931 |
| Peso (400/500/600/700) | 44% | 167 de 383 |
| Altura de linha (1.05/1.1/1.15/1.2/1.3/1.4/1.5/1.6) | 39% | 132 de 336 |
| Tracking (-0.04/-0.03/-0.02/-0.01/0/0.06em) | 16% | 38 de 241 |
| Espaço na escala (4/8/12/16/24/32/48/64) | 34% | 790 de 2321 |
| Espaço em múltiplo de 4 px | 44% | 1011 de 2321 |
| Raio (8/12/18/pílula) | 56% | 257 de 462 |
| Sombra (3 tokens, foco ou none) | 15% | 18 de 124 |
| z-index em token ou local (−2 a 4, auto) | 92% | 56 de 61 |
| Duração entre 150 e 250 ms | 75% | 48 de 64 |
| Breakpoint (35/47.5/61.25/76.25em) | 68% | 520 de 763 |
| Cor por token | 64% | 1484 de 2336 |
| Borda de 1px (ou 2px da marca) | 82% | 363 de 445 |
| Altura de botão em 36, 44 ou 52px (1366px) | 20% | 79 de 396 |
| Altura de campo em 36, 44 ou 52px (1366px) | 13% | 16 de 125 |
| Ícones em 16, 20 ou 24px | 28% | 111 de 399 |
| Texto com contraste suficiente, tema claro | 99,9% | 21.171 de 21.201 |
| Borda de controle com 3:1 ou mais | 62% | 267 de 433 |
| Alvo de toque com 44px ou mais (375px) | 67% | 2.064 de 3.065 |
| Campos com letra de 16px ou mais no celular | 95% | 150 de 158 |

### 3.1 Distintos, usos e onde concentra

| Dimensão | Distintos | Usos | Onde concentra |
|---|---|---|---|
| Tamanho de fonte | 233 | 939 (931 de tela) | styles.css; fora da escala: styles 458, commemorative 45, idea 38, kit-builder 36, approval 25, magazine 24 |
| Peso | 12 | 389 | fora do padrão: styles.css 143, commemorative 23, kit-builder 13, idea 12 |
| Família | 10 | 80 | --font-display 52, 'Space Grotesk' escrito 13, DM Serif Display 8 |
| Altura de linha | 58 | 336 | abaixo de 1,05: styles 45, commemorative 7, idea 4 |
| Espaço entre letras | 61 | 241 | 80 abaixo de -0,04em; 115 positivos fora de 0,06em |
| Espaço | 107 | 2.332 | fora da escala: styles 818, commemorative 65, kit-builder 60, idea 39, approval 32, feed 32, quiz 30 |
| Raio | 54 | 463 | 999px 92, 50% 61, 12px 60, 10px 47, 14px 29, 18px 21 |
| Sombra | 68 | 127 | 3px tinta 12, 5px tinta 10, 4px tinta 6, 6px azul 6 |
| z-index | 23 | 61 | 18 por token, 5 globais crus, cerca de 38 locais |
| Opacidade | 36 | 105 | 28 em texto, 16 em desabilitado |
| Ponto de quebra | 28 | 64 cortes | 35em 9, 47.5em 8, 61.25em 7, 620px 5 |
| Largura máxima | 78 | 181 | styles.css |
| Duração | 26 | 73 a 75 | 180ms 28, 160ms 8, 220ms 6 |
| Curva | 6 | 69 | ease 43, ease-out 10, ease-in-out 7 |
| Largura de borda | 8 | 458 | 1px 296, 2px 82, 1,5px 54, 3px 10 |
| Cor (hex e rgb) | 459 | 866 | cruas: styles 480, commemorative 43, feed 31, approval-presentation 26, approval 20 |
| !important | - | 48 | 9 de aparência |

Camadas: 194 declarações sobrescritas pelo mesmo seletor no styles.css. Dessas, 131 em 67 seletores são regras da base mortas pela camada da linha 1659 em diante.

### 3.2 Os 30 maiores textos

| # | Texto | Tela | px em 1366 | px em 1920 | Regra |
|---|---|---|---|---|---|
| 1 | 365 | datas | 273 | 352 | src/styles.css:2704 |
| 2 | 12 / 25 da folha | datas | 205 | 208 | src/pages/commemorative.css:20 |
| 3 | 404 | não encontrada | 160 | 160 | src/styles.css:1325 |
| 4 | h1 | montar kit | 123 | 152 | src/pages/kit-builder.css:12 |
| 5 | h1 | conta e admin (trabalho) | 109 | 136 | src/styles.css:2502 |
| 6 | h1 | orçamento do cliente (trabalho) | 109 | 128 | src/styles.css:2551 |
| 7 | h1 | seleção compartilhada | 109 | 141 | src/pages/sharedselection.css:2 |
| 8 | h1 | ideia por tópico | 109 | 144 | src/pages/idea.css:2 |
| 9 | h1 | datas | 103 | 139 | src/pages/commemorative.css:13 |
| 10 | h1 | definir senha e confirmação (trabalho) | 96 | 112 | src/styles.css:2497 |
| 11 | h2 Minhas datas | datas | 96 | 120 | src/pages/commemorative.css:90 |
| 12 | h1 | entrar (trabalho) | 96 | 128 | src/styles.css:2459 |
| 13 | h1 | catálogos | 93 | 125 | src/pages/catalogs.css:56 |
| 14 | h1 | catálogo | 90 | 112 | src/styles.css:1974 |
| 15 | capa em destaque | catálogos | 87 | 114 | src/styles.css:57 |
| 16 | h1 | home | 87 | 118 | src/styles.css:1750 |
| 17 | h1 | orçamento (trabalho) | 82 | 96 | src/styles.css:1031 |
| 18 | h1 | tendências | 82 | 96 | src/pages/trends.css:4 |
| 19 | h1 | ideias e mapa do site | 82 | 96 | src/pages/idea.css:22 |
| 20 | h1 | privacidade | 82 | 93 | src/styles.css:1348 |
| 21 | h2 | sua data | 82 | 102 | src/styles.css:2705 |
| 22 | h2 chamada | catálogos | 82 | 104 | src/pages/catalogs.css:71 |
| 23 | h2 | conta (trabalho) | 82 | 96 | src/styles.css:2508 |
| 24 | h1 | sobre e contato | 82 | 107 | src/styles.css:1332 |
| 25 | h2 manifesto | home | 82 | 112 | src/styles.css:1889 |
| 26 | h1 | aprovar (trabalho) | 82 | 83 | src/pages/approval.css:3 |
| 27 | h1 | estúdio (trabalho) | 80 | 80 | src/pages/studio.css:4 |
| 28 | h2 | ideia com IA | 77 | 80 | src/pages/idea.css:48 |
| 29 | h2 | conversa | 77 | 104 | src/styles.css:2244 |
| 30 | h2 biblioteca | catálogos | 75 | 91 | src/styles.css:15 |

### 3.3 Textos de 30px ou mais em tela de trabalho

| Tela | Texto | px | Regra |
|---|---|---|---|
| conta e admin | h1 | 109 / 136 | src/styles.css:2502 |
| orçamento do cliente | h1 | 109 / 128 | src/styles.css:2551 |
| definir senha, confirmação | h1 | 96 / 112 | src/styles.css:2497 |
| entrar | h1 | 96 / 128 | src/styles.css:2459 |
| orçamento | h1 | 82 / 96 | src/styles.css:1031 |
| conta | h2 do painel | 82 / 96 | src/styles.css:2508 |
| aprovar | h1 | 82 / 83 | src/pages/approval.css:3 |
| estúdio | h1 | 80 / 80 | src/pages/studio.css:4 |
| orçamento do cliente | h2 repetir pedido | 68 / 88 | src/styles.css:2620 |
| conta vazia | h2 | 68 / 77 | src/styles.css:2542 |
| conta | h2 seleções salvas | 68 / 86 | src/components/saved-selections.css:8 |
| orçamento vazio | h1 | 68 / 83 | src/styles.css:1265 |
| enviado | h1 | 61 / 70 | src/styles.css:1277 |
| entrar | h2 do cartão | 55 / 64 | src/styles.css:2466 |
| orçamento do cliente | h2 da seção | 55 / 58 | src/styles.css:2557 |
| folha de aprovação | h1 | 42 | src/pages/approval-print.css:11 |
| gaveta | h2 | 32 | src/styles.css:895 |
| gaveta vazia | h3 | 32 | src/styles.css:1002 |
| orçamento do cliente | h2 linha do tempo | 32 | src/styles.css:2570 |
| conta | h2 dos diálogos | 32 | src/components/saved-selections.css:35 |
| duelo | h1 | 21 a 32 | src/pages/duel.css:4 |
| admin/área | h1 | 32 | sem regra, padrão do navegador |
| conta e admin | h2 do cartão de pedido | 30 | src/styles.css:2524 |

Acima de 30 px, sem px renderizado anotado: src/pages/studio.css:11, src/pages/approval.css:50, src/styles.css:2615, src/styles.css:1011.

**Título dividido pelo corpo mais comum (1366):** montar kit 12,3 vezes, admin 9,8, catálogo 7,4, orçamento 7,1, conta 6,8, entrar 6,0.

**Textos abaixo de 12 px na tela, por rota:** admin/orçamentos 77%, orçamento 72 a 75%, catálogo 68%, catálogos 61%, montar kit 59%, definir senha 57%, admin/contatos 56%, home 52%, contato 51%, datas 50%, gaveta 47%, conta 46%, produto 44%.

### 3.4 Primeira tela em 1366×768

O cabeçalho fixo e a trilha de progresso somam 149px. Primeiro produto visível: catálogo a 1.032px, home a 1.348px, ideias por tema a 1.992px. Pedidos inteiros visíveis na fila de orçamentos: 0. Itens visíveis na gaveta com 12 produtos: 0.

### 3.5 Contraste

161 pares, 21.201 textos. 3 pares reprovam:
| Texto / fundo | Contraste | Onde | Textos |
|---|---|---|---|
| #111410 / #111410 | 1:1 | botão no topo do admin | 18 |
| #5d635e / #3d50ff | 1,11:1 | trilha do orçamento do cliente | 9 |
| #ff8d80 / #4844ff | 2,64:1 | folha de trás em datas (decorativo) | 3 |

Os mais baixos que passam: #111410/#3d50ff 3,35 (título grande), #414b5e/#b6b4ff 4,55, #6b6b6b/#f3f1e8 4,71, #eeedff/#3d50ff 4,80, #3d50ff/#d9ff43 4,84, #5d635e/#e8e5d9 4,88, #3d50ff/#f3f1e8 4,90, #00783b/#f3f1e8 4,95, #5d635e/#f3f1e8 5,44.

Os mais usados: #b6bbb7/#101210 9,66 (3.453 textos), #111410/#fffef8 18,37 (2.551), #5d635e/#fffef8 6,09 (2.160).

**Aparelho em modo escuro, 1366, textos reprovados:** admin/orçamentos 26, feed 15, conta 14, produto 3, montar kit 1, home 1. Total 60. Pior caso: opção do quiz no feed, 1,02:1.

**Borda de controle sobre o fundo #f3f1e8 (mínimo 3:1):** --line 1,47; #c8c8c2 1,49; #b9bcb6 1,70; #b9b5a8 1,81; #aeb2ad 1,90; #a9aaa4 2,07; #aba99f 2,08; #aaa89f 2,11.

### 3.6 Fontes

| Fonte | Peso | Arquivo | Pré-carregada | Textos renderizados |
|---|---|---|---|---|
| Space Grotesk | 400 | cai no 500 | - | 320 |
| Space Grotesk | 500 | sim | sim | 0 |
| Space Grotesk | 600 | sim | não | 161 |
| Space Grotesk | 700 | sim | sim | 3.345 |
| Space Grotesk | 650, 750, 800, 900 | não existe | - | 716 |
| DM Serif Display | - | não existe | - | 18, com a reserva |
| Inter (assinatura) | 500 | subconjunto by Promo | não | só na assinatura |

system-ui: 400 9.518, 700 1.991, 850 1.269, 750 1.243, 800 772, 780 714, 600 517, 900 417, 650 229, 500 145, 720 90.

### 3.7 Variáveis sem definição

| Token | Usos | Arquivos | Trocar por |
|---|---|---|---|
| --cream | 10 | mockup-gallery, my-kits, my-magazines | --paper-deep; --danger-bg no erro |
| --color-border | 10 | quiz | --line ou --line-control |
| --color-accent | 7 | quiz | --ink |
| --color-surface | 5 | quiz | --white |
| --border | 4 | styles.css 3085, 3095, 3099, 3104 | --line ou --line-control |
| --mint | 3 | mockup-gallery, my-kits, my-magazines | --success-bg |
| --accent | 3 | os mesmos | --blue-dark |
| --surface | 3 | styles.css 3085, 3095, 3104 | --white |
| --color-surface-muted | 3 | quiz | --paper-deep |
| --lime | 2 | styles.css 2614, 3062 | --shadow-hard |

Tokens definidos e nunca usados: --z-base, --z-raised, --z-content.

### 3.8 Componentes e ícones

**Alturas mais comuns em 1366px.** Botão: 46px (114), 44 (71), 32 (55), 40 (44), 42 (24), 54 (20). Campo: 17 (53, dentro de cápsula), 51 (14), 26 (11), 44 (10), 46 (7).

**Tamanhos de ícone.** 16 (85), 15 (73), 18 (69), 17 (65), 20 (25), 19 (20), 14 (19), 42 (11), 22 (9), 13 (6), 34, 28 e 26 (3 cada), 40 e 27 (2 cada), 30, 24, 23, 21 (1 cada). Espessura: 2 em tudo, com uma exceção de 1.6 em `magazine/MagazineSheet.tsx`.

| Papel | Implementações |
|---|---|
| Botão principal | button--green (38 usos), button--primary (5), quiz-step__primary, quiz-actions__primary, swipe-actions__primary, conversation-form__submit, present-button, campaign-button |
| Janela | 6 pequenas (420, 420, 480, 520, 540, 560 px), imagem 960 px |
| Gaveta | seleção 520, filtros 480, data 680 |
| Fechar | OverlayCloseButton (12 usos), see-brand__close (34 px), filtro |
| Etiqueta | badge, customer-status, suppression-tag, swipe-card__badge |
| Rótulo de seção | section-kicker (71) e 17 outras classes (31) |
| Vazio | mais de 10 |
| Erro | 13 cores cruas; 5 regras com --danger |
| Paginação | 3, em 4 telas |
| Esqueleto | route-skeleton, skeleton, feed-skeleton, magazine-reader__skeleton, category-card--loading |
| Trilha | Breadcrumbs, InternalBreadcrumbs |
| Envio de arquivo | LogoUpload (sem barra de progresso), BriefingAssetUploader (com barra) |
| Giro | .spin, .is-spinning, .brand-account__spin, .submit-spinner |
| Avatar | não há componente; 1 foto em WhoAnswers |

**No CSS e no código**

- 37 folhas CSS, 12.407 declarações, 48 `!important`.
- 459 cores cruas (866 usos), 233 tamanhos de fonte (939), 54 raios (463), 68 sombras (127), 58 `@media`, 26 durações.
- 34 classes no TSX sem CSS. Parte é gancho intencional declarado no teste.
- 2 classes CSS sem uso: `button--secondary` (styles.css:291) e `button--quiet` (:293), já marcadas como decisão do dono.
- 10 variáveis sem definição nem reserva, 50 usos: cream 10, color-border 10, color-accent 7, color-surface 5, border 4, mint 3, accent 3, surface 3, color-surface-muted 3, lime 2.
- **21 regras de tela menor ou movimento reduzido em styles.css anuladas por folhas carregadas depois**: about 4, contact 5, saved-selections 6, sharedselection 2, idea 1, commemorative 3. Confirmado na imagem em 4 delas: sobre, contato, seleções salvas e ideia. Em sharedselection a captura mostra 1 coluna, sem defeito visível.
- 38 linhas com `style`: 5 fixas a mover, o resto é dinâmico.

### 3.9 Matriz de estados

S = tem, N = falta, - = não se aplica. O foco usa a regra geral de styles.css:150.

| Controle | hover | foco | active | disabled | carregando | erro |
|---|---|---|---|---|---|---|
| .button | S | S | S | S | S | - |
| .text-button | S | S | S | S | N | - |
| .nav-link | S | S | S | - | - | - |
| Fechar (overlay-close) | S | S | N | N | - | - |
| Campo do briefing | N | S | - | N | - | S |
| Campo de conversa | N | S | - | S (fieldset) | S | S |
| Paginação do catálogo | N | S | N | S | N | - |
| Paginação da conta | N | S | N | S | N | - |
| Abrir proposta | N | S | N | N | S (texto) | S |
| Ações das seleções salvas | N | S | N | S | N | S |
| Ações de kits, revistas e mockups | N | S | N | N (só o do navegador) | N | S |
| Opções do quiz | N | S | N | - | - | - |
| Espaço do kit | N | S | N | - | - | - |
| Barra e ações do feed | N | S | N | S | N | - |
| Buscar CNPJ | N | S | N | S | N | - |
| Ajuste do logo | N | S | N | N | N | S |
| Opções de compartilhar | S | S | N | S | S | S |
| Seletor de quantidade | S | S | N | N | - | S (aviso) |
| Cartão de produto | S | S | S | - | S (esqueleto) | S |

### 3.10 Estados por tela

| Tela | Carregando | Vazio | Erro | Sucesso |
|---|---|---|---|---|
| Catálogo, home, produto | esqueleto | com ação | tentar novamente | aviso no rodapé |
| Conta | texto | com ação | botão sem estilo | sim |
| Detalhe do orçamento | texto | com ação | tentar novamente | sim |
| Fila de orçamentos e contatos | texto | frase | tentar de novo | sim |
| Montar kit | texto | com ação | **sem nova tentativa** | sim |
| Quiz | texto | não tem | **só link ao catálogo** | sim |
| Modo escolha | texto | link | **só link ao catálogo** | sim |
| Seleção compartilhada | texto | com ação | tentar novamente | sim |
| Aprovação | ícone e texto | com ação | tentar novamente | sim |
| Revista | esqueleto | sim | recarregar | sim |
| Feed | esqueleto | com ação | tentar de novo | aviso |
| Datas, tendências, catálogos | - | com ação | aviso local | sim |
| Duelo, presente, campanha | texto | com ação | sim | sim |

### 3.11 Acessibilidade

| Regra | Total | Falhas | Linha de base |
|---|---|---|---|
| Imagem renderizada com alt | todas | 0 | 100% |
| Botão de ícone com nome | todos | 0 (2 só com title na apresentação) | 100% |
| Campo com label | 114 no código | 0 | 100% |
| Clique em div | 2 | 0 (são fundos de sobreposição) | 100% |
| outline removido com substituto | 12 | 1 (busca das datas) | 91,7% |
| Página com exatamente 1 h1 | 55 | 1 (produto-404) | 98,2% |
| Página com dois h1 | 55 | 0 | 100% |
| Sem salto de título | 55 | 3 (produto-404, revista, revista-imprimir) | 94,5% |
| Alvo de pelo menos 24px (375px) | 3.065 | 141 | 95,4% |
| Alvo de pelo menos 44px (375px) | 3.065 | 1.001 | 67,3% |
| Contraste de texto, claro | 21.201 | 30 | 99,86% |
| Contraste de texto, sistema escuro | 4.067 | 120 | 97,05% |
| Anel de foco de pelo menos 3:1 | 2.175 | cerca de 147 | cerca de 93,2% |
| Borda de controle de pelo menos 3:1 | 433 | 166 | 61,7% |
| Placeholder de pelo menos 4,5:1 | 56 | 36 | 35,7% |
| Movimento reduzido | regra global + JS | 0 | 100% |
| Diálogos na camada única | 11 arquivos ou telas com sobreposição própria | 3 (prévia da marca, momento, apresentação) | 72,7% |
| Rotas com flag sem link solto | 4 | 3 (/quiz, /escolher, /ideia) | 25% |
| Media query de styles.css anulada | - | 18 em 5 folhas | meta 0 |

### Correções a leituras anteriores
- **Feed tem h1.** Ele é só para leitor de tela (FeedShell.tsx:273). Faltam apenas os estados carregando e vazio.
- **"Apagar rascunho"** no briefing e no contato não é achado: os dois têm desfazer.
- **/estudio** só é ligado por BrandKitCard, que já respeita a flag. Não é link quebrado.
- A contagem de foco exclui falsos positivos (campos em transição, buscas com halo no contêiner, cores da revista em outro formato). Por isso é aproximada.

**Alvos pequenos no celular**

| Alvo | Tamanho | Quantidade |
|---|---|---|
| Botões compactos do admin | 40px de altura | mais de 125 |
| Links do mapa do site | cerca de 19px | 60 |
| "Mapa do site" no rodapé | 62x12 | 56 capturas |
| Chips do catálogo | 34px | 36 |
| Caixas nativas | 13x13 | 35 |
| "Abrir pedido" | 27px | 25 |
| Quantidade na gaveta | 30x42 | 24 |
| Mover item na gaveta | 32x32 | 24 |
| Abrir categoria | 28x40 | 16 |

### 3.12 Vocabulário

| Termo | Textos | Arquivos |
|---|---|---|
| seleção | 203 | 63 |
| briefing | 144 | 50 |
| catálogo | 136 | 57 |
| pedido | 70 | 21 |
| orçamento | 67 | 22 |
| proposta | 50 | 23 |
| solicitação | 36 | 14 |
| time de especialistas | 34 | 21 |
| mockup | 21 | 7 |
| equipe | 17 | 8 |
| pack | 12 | 4 |

## 4. Espaços vazios e quebras

O padrão de medida é o mesmo do plano: vazio é faixa sem texto, imagem nem controle. Em vitrine conta a partir de 120px; em trabalho, a partir de 160px. "h1" é o tamanho do título em 375, 1366 e 1920px.

### Telas de vitrine

| Tela | h1 px | Topo (altura px) | Altura total px | Vazios > 120 px (quantos / soma) | O que salta primeiro e quebras |
|---|---|---|---|---|---|
| home | 45 / 87,4 / 118,4 | 1033 / 851 / 1073 | 15808 / 11300 / 12553 | 15/2612 · 10/2634 · 10/2832 | Título. Legenda sobre categoria 8 de 8 em 375; botão cru; capas cortadas |
| catálogo | 52,8 / 90,2 / 112 | 608 / 656 / 704 | 12150 / 6041 / 6268 | 1/171 · 1/214 · 1/214 | Círculo ácido. Botão fora do cartão 24 de 24 em 1366; atalho visível |
| catálogo vazio | igual | igual | 4753 / 3240 / 3563 | 2/414 · 0 · 0 | 4 saídas sem ação principal; Nao sem acento |
| catálogo erro | igual | igual | 4575 / 3186 / 3563 | 2/391 · 0 · 0 | Ícone verde no erro; ordenar sem lista |
| produto | 27,2 / 34,2 / 43,2 | sem | 8851 / 4270 / 4601 | 0 · 2/371 · 2/393 | h2 de relacionados até 2x o h1 |
| produto longo | 27,2 / 34,2 / 43,2 | sem | 9194 / 4438 / 4771 | 0 · 2/371 · 2/393 | 4 de 4 relacionados com título cortado em 375 |
| produto 404 | sem h1 | sem | 2984 / 1795 / 2029 | 2/334 · 2/376 · 2/552 | Botão longe do cartão |
| montar kit | 67,5 / 122,9 / 152 | 624 / 594 / 757 | 8233 / 5143 / 5495 | 2/295 · 2/370 · 2/370 | Título. Ordem 01, 03, 02; voltar colado |
| catálogos | 57,6 / 92,9 / 124,8 | 1224 / 902 / 1017 | 14570 / 7278 / 8042 | 4/624 · 4/821 · 5/1054 | Capas. Título sobre anel; fatos cortados em 375 |
| datas | 71,3 / 102,5 / 139,2 | 1246 / 962 / 1063 | 24564 / 12485 / 13279 | 7/1076 · 8/1581 · 8/1748 | 365. Nomes cortados em 375; borda sem contraste |
| tendências | 41,6 / 82 / 96 | 374 / 415 / 509 | 7449 / 3296 / 3467 | 1/137 · 2/362 · 2/381 | Topo escuro. Ações desalinhadas |
| feed | h1 só para leitor de tela | sem | 3048 / 1839 / 2151 | 0 · 0 · 1/140 | Ficha sobre o título em 375 |
| ideias | 41,6 / 82 / 96 | 428 / 442 / 454 | 4365 / 2445 / 2705 | 1/136 · 2/361 · 2/380 | Topo escuro vazio |
| ideias/tópico | 56 / 109,3 / 144 | 681 / 829 / 912 | 10848 / 5383 / 5866 | 4/699 · 5/1158 · 5/1232 | Título. Rolagem 379 px em 375; voltar colado |
| sobre | 52,8 / 82 / 107,2 | 547 / 517 / 726 | 7559 / 4878 / 5646 | 5/852 · 7/1473 · 7/1609 | Título preto no azul. Rolagem 706 px em 375 |
| contato | 52,8 / 82 / 107,2 | 547 / 517 / 629 | 6076 / 4732 / 5089 | 5/787 · 7/1460 · 7/1523 | Título. E-mail partido em 375; buraco na grade |
| revista | 35,2 / 70,4 / 70,4 | não se aplica | 3376 / 2070 / 2382 | 5/989 · 4/1464 · 5/2333 | Vazio no alto da capa; 4 linhas de botões em 375 |
| presente | 25,6 / 38,4 / 38,4 | sem | 3434 / 2015 / 2015 | 0 · 0 · 0 | Cartões; textos desalinhados |
| campanha | 27,2 / 40 / 40 | sem | 3323 / 2566 / 2566 | 0 · 0 · 0 | Foto de 803 px; margem esquerda 0 |
| quiz | 25,6 / 35,2 / 35,2 | sem | 3238 / 2031 / 2031 | 0 · 0 · 0 | Pergunta; opções sem borda |
| escolher | 25,6 / 36,8 / 36,8 | sem | 3494 / 2251 / 2251 | 0 · 0 · 0 | Carta; colunas 32 px desalinhadas |
| ideia | 38,4 / 76,5 / 80 | 285 / 372 / 375 | 4070 / 2673 / 2676 | 0 · 1/192 · 1/192 | Título; 2 prazos marcados |
| privacidade | 48 / 82 / 92,8 | 356 / 339 / 352 | 12247 / 6504 / 6517 | 1/178 nas 3 | Título; texto a 234 px da margem do título |
| mapa | 41,6 / 82 / 96 | 347 / 387 / 399 | 7700 / 3482 / 3454 | 0 · 2/290 · 2/309 | Topo escuro; links de 19 px |
| 404 | 43,2 / 68,3 / 83,2 | sem | 3047 / 1892 / 2018 | 0 · 0 · 0 | 404 em 80 / 160 / 160 px; campo sem borda |

Campanha inválida foi vista nas 3 larguras e tem a mesma margem 0; não entrou nesta medição.

Com dois produtos na comparação do catálogo, em 1366px, o botão de voltar ao topo cobre parte de "Abrir o duelo lado a lado" ([E036](./PLANO-150.md#e036)).

### Telas de trabalho

Formato: h1 em px · número de vãos e soma em px · quebra.

| Tela | 375 | 1366 | 1920 |
|---|---|---|---|
| orcamento-vazio | 43 · 0 · ok | 68 · 0 · ok | 83 · 2/320 |
| orcamento-1 | 48 · 1/160 · círculos ovais, seletor cortado, h1 3,35:1 | 82 · 1/240 · hero ≈560px, buraco no nome | 96 · 1/200 · link colado na etiqueta |
| orcamento-ext | 48 · 1/160 · 59 alvos pequenos | 82 · 1/240 · iguais ao anterior | 96 · 1/200 |
| orcamento-enviado | 38 · 0 · contorno no h1, CTA em 2 linhas | 61 · 0 · contorno no h1, nota colada | 70 · 1/160 |
| orcamento-enviado-sem | 38 · 0 · ok | 61 · 0 · ok | 70 · 2/400 |
| selecao-compartilhada | 54 · 0 · ok | 109 · 0 · coluna vazia, faixas na foto | 141 · 1/160 · maior h1 do site |
| selecao-invalida | 32 · 0 | 68 · 0 · bloco no canto | 72 · 0 · bloco no canto |
| duelo (sem itens) | 21 · 0 | 21 · 0 · bloco no canto | 21 · 0 · bloco no canto |
| aprovar | 38 · 0 | 82 · 1/160 · Pedir preço em 2ª linha, blocos colados | 83 · 2/360 |
| aprovar-imprimir | 29 · 0 · ok | 42 · 0 · ok | 42 · 0 · ok |
| entrar | 68 · 0 · formulário após ≈750px | 96 · 0 · anel sobre texto | 128 · 0 · anel sobre título, parágrafo e lista |
| auth-confirm | 51 · 0 | 96 · 1/160 · bloco no canto | 112 · 0 · bloco no canto |
| definir-senha | 51 · 0 | 96 · 0 · formulário de 480px à esquerda | 112 · 0 · idem |
| conta-vazia | 64 · 2/320 | 109 · 6/1200 | 136 · 6/1400 |
| conta-cheia | 64 · **largura 637**, 3 colunas ilegíveis, comentário na tela | 109 · 5/960 · blocos na borda da janela | 136 · 7/1440 |
| conta-orcamento | 64 · 1/160 · **largura 545**, e-mail cortado | 109 · 1/160 · breadcrumb 1,11:1 | 128 · 1/160 · idem, h1 em 4 linhas |
| admin-orc | 64 · **largura 606** | 109 · 0 · hero sem padding, botão 1:1, campos de 26px | 136 · 0 · idem |
| admin-orc-vazio | 64 · **largura 606** | 109 · 0 · idem | 136 · 0 · idem |
| admin-orc-detalhe | 64 · **largura 498** | 109 · 0 · observação preto no preto | 136 · 0 · idem |
| admin-contatos | 64 · **largura 529**, 112 alvos pequenos | 109 · 0 · botão 1:1 | 136 · 0 · idem |
| admin-contatos-vazio | 64 · **largura 529** | 109 · 0 | 136 · 0 |
| admin-area | 32 · 0 · campo sem borda | 32 · 0 · idem | 32 · 0 · idem |
| estudio | 42 · 0 | 80 · 4/760 · hero desalinhado ≈221px | 80 · 5/1040 · idem |
| gaveta-vazia | largura 706 (vem de /sobre) | ok | ok |
| gaveta-ext | largura 706 (vem de /sobre), 103 alvos pequenos | 0 de 12 produtos visíveis | medida, não vista |
| filtros-celular | sem quebra; 54 alvos pequenos | não se aplica | não se aplica |
| menu-celular | largura 706 (vem de /sobre); 2 botões de fechar ao mesmo tempo | não se aplica | não se aplica |
| compartilhar-produto | sem quebra visível | ok | ok |

Com dois produtos, o duelo mostra pontos internos no lugar do dado e a tabela fica fora da primeira tela ([E107](./PLANO-150.md#e107)).

### Largura da página em 375px

| Tela | Largura | Causa | Etapa |
|---|---:|---|---|
| `/sobre` | 706 | estilo da página anula a regra de celular | [E001](./PLANO-150.md#e001) |
| `/minha-conta` com dados | 637 | revista sem coluna definida; seleções em 3 colunas | [E006](./PLANO-150.md#e006), [E005](./PLANO-150.md#e005) |
| `/admin/orcamentos` | 606 | busca e filtros não quebram linha | [E038](./PLANO-150.md#e038) |
| `/minha-conta/orcamentos/:id` | 545 | coluna `1fr` sem mínimo zero | [E007](./PLANO-150.md#e007) |
| `/admin/contatos` | 529 | busca e filtros não quebram linha | [E038](./PLANO-150.md#e038) |
| `/admin/orcamentos`, pedido aberto | 498 | e-mail longo | [E038](./PLANO-150.md#e038) |
| `/ideias/:topic` | 379 | estilo da página anula a regra de celular | [E002](./PLANO-150.md#e002) |

### Aparelho em modo escuro

O site não tem tema escuro, mas `index.html` diz que aceita e o feed tem um pela metade. Resultado: 60 textos sem contraste em 1366px e campos escuros nativos no admin. Correção em [E027](./PLANO-150.md#e027) e [E028](./PLANO-150.md#e028).

## 5. Percurso das tarefas

As quatro perguntas: a pessoa sabe o que fazer, vê onde clicar, entende o controle e vê que deu certo?

### Comprador

| Passo | Sabe o que fazer | Vê onde clicar | Entende o controle | Vê que deu certo |
|---|---|---|---|---|
| Home | Sim: busca e Explorar o catálogo | Parcial: topo de 851px em 1366 | Parcial: "Ainda não sei" parece botão do navegador | Sim |
| Catálogo | Parcial: nenhum produto na primeira tela | Parcial: Adicionar passa da borda em 24 de 24 cartões | Sim | Sim: o botão vira "Na seleção" (lido no código) |
| Produto | Sim | Parcial: botão verde a 887px em 1366 e a 1.297px em 375 | Parcial: 3 botões de apoio soltos | Não verificado: o clique não foi executado |
| Gaveta | Parcial: com 12 itens nenhum produto aparece | Sim: botão verde fixo | Sim | Sim |
| Briefing | Sim: três passos no topo | Parcial: topo de 560px antes do formulário | Parcial: CNPJ inválido sem marca no campo | Sim: tela de confirmação com protocolo |
| Duelo | Sim | Sim | Não: a tabela mostra pontos | Sim: mensagem de seleção (lido no código) |

### Cliente logado

| Passo | Sabe o que fazer | Vê onde clicar | Entende o controle | Vê que deu certo |
|---|---|---|---|---|
| Entrar | Sim no cartão; não no painel azul, coberto pelo anel | Sim | Sim | Sim, há mensagem no cartão (lido no código) |
| Definir senha | Sim | Sim | Sim | Não: o aviso fica abaixo de 6 seções |
| Achar um orçamento | Parcial: histórico só em y=5843 | Sim, depois de rolar | Parcial: buscar desalinhado no celular | Sim |
| Abrir proposta | Parcial: verde está em Solicitar novamente | Parcial: Abrir proposta é preto | Sim | Parcial: só o rótulo Abrindo… |
| Pedir ajuste | Sim | Sim | Sim | Sim, há mensagem no formulário (lido no código) |
| Gerir revista ou kit | Sim | Não: botões cinza nativos de 26 a 33px | Parcial | Parcial: aviso sem fundo por token inexistente |
| Excluir conta | Sim | Sim | Não: mesma cor de salvar | Sim: tela Conta encerrada |

### Quem aprova

| Passo | Sabe o que fazer | Vê onde clicar | Entende o controle | Vê que deu certo |
|---|---|---|---|---|
| Abrir o link | Parcial: 1º item em y=890, fora da primeira tela | Sim | Sim | Sim |
| Conferir itens | Sim | Sim | Sim | Sim |
| Aprovar | Parcial: Aprovo só em y≈1650 | Parcial: 2 botões verdes | Sim | Parcial: abre o WhatsApp e a página não mostra registro visível |
| Pedir ajuste | Sim | Sim | Sim | Parcial: idem |
| Pedir preço | Sim | Parcial: sozinho na 2ª linha | Sim | Não verificado |
| Imprimir | Sim | Sim | Sim | Sim |

### Operador comercial

| Passo | Sabe o que fazer | Vê onde clicar | Entende o controle | Vê que deu certo |
|---|---|---|---|---|
| Ver a fila | Não: 0 pedidos completos na 1ª tela | Não: Abrir pedido é botão nativo cinza | Sim | Sim |
| Buscar | Sim | Parcial: campo de 26px; no celular sai da tela | Parcial: Limpar fila logo abaixo, com o mesmo peso | Sim |
| Achar quem espera resposta | Não: ajuste pendente sem destaque | Sim, depois de achar | Sim | Não se aplica |
| Ler o pedido | Não: observação preto no preto | Não se aplica | Não: status new em inglês | Não se aplica |
| Mudar estágio | Sim | Sim | Não: Encerrar e Spam iguais aos demais, sem confirmar | Parcial: aviso verde igual aos avisos neutros |
| Publicar proposta | Sim, há instrução | Parcial | Não: campos crus em linha | Parcial: idem |
| Ir para contatos | Não: botão invisível | Não | Não se aplica | Não se aplica |
| Mudar estágio de contato | Parcial: painel no fim da página, longe do card | Parcial | Sim | Sim |

### Navegação

| Tema | Situação |
|---|---|
| Skip link | Existe e leva a #conteudo em todas as páginas do Layout |
| Item ativo | Menu e rodapé usam aria-current. Falha só em Novidades no rodapé |
| Trilha | 16 páginas com trilha. Falta em /estudio. Detalhe do admin e /aprovar usam voltar |
| URL com filtro | Catálogo, catálogos, datas, conta e as 2 filas do admin gravam na URL |
| Voltar no catálogo | Preserva a rolagem: 718px antes e 712px depois |
| Voltar no admin | Preserva filtro e busca. Perde rolagem (600 para 0) e foco |
| Avisos | 219 linhas com aria-live, role status ou role alert |
| Estado só por cor | Nenhum caso confirmado. Chips usam aria-pressed e mudam o preenchimento |

## 6. As 10 heurísticas de Nielsen

| # | Heurística | Situação | Evidência |
|---|---|---|---|
| 1 | Visibilidade do estado | Boa, com falha | 219 avisos vivos. Traço dentro da pílula de progresso (styles.css:3013) |
| 2 | Linguagem do usuário | Regular | "máquina de estados do banco" e "commercial_operators" no admin (BackofficePage.tsx:484 e 873-880) |
| 3 | Controle e liberdade | Regular | Desfazer na gaveta e no rascunho. Esc não fecha 2 painéis (SeeWithMyBrand.tsx:153, RelationshipMoments.tsx:238) |
| 4 | Consistência | Fraca | 2 verdes primários, 2 trilhas, 5 tamanhos de caixa, 3 vermelhos |
| 5 | Prevenção de erro | Fraca no admin | Limpar fila, Encerrada e Spam sem confirmação (BackofficePage.tsx:147 e 494) |
| 6 | Reconhecer em vez de lembrar | Boa, com falha | Trilha em 16 páginas. Botão entre as filas invisível (BackofficePage.tsx:132) |
| 7 | Eficiência | Boa | Filtros na URL e atalhos de teclado na apresentação. Perda de posição na fila |
| 8 | Estética e foco | Regular | 4 telas com grade quebrada no celular. Texto sobre o círculo em /entrar |
| 9 | Recuperação de erro | Boa, com falha | "Tentar de novo" nas listas. Links que caem em 404 (navigation.ts:37 e 40) |
| 10 | Ajuda | Boa | Dicas de campo e avisos de privacidade. Exemplos dos campos com contraste baixo em 36 de 56 |

## 7. Cobertura

### Rotas: 37 de 37

Todas capturadas em 375, 1366 e 1920px.

| Rota | Tipo | Condições vistas | Auditada |
|---|---|---|---|
| `/` | vitrine | home | sim |
| `/feed` | vitrine | feed | sim |
| `/catalogo` | vitrine | com itens, vazio, com erro, filtros no celular, comparação aberta | sim |
| `/catalogos` | vitrine | padrão | sim |
| `/montar-kit` | vitrine | padrão | sim |
| `/datas-comemorativas` | vitrine | lista e gaveta de uma data | sim |
| `/tendencias` | vitrine | padrão | sim |
| `/quiz` | vitrine | primeira pergunta; desligada em produção | sim |
| `/escolher` | vitrine | primeira carta; desligada em produção | sim |
| `/campanha/:token` | vitrine | válida e inválida | sim |
| `/duelo` | trabalho | sem itens e com dois | sim |
| `/produto/:identifier` | vitrine | comum, nome de 81 caracteres, inexistente, janela de compartilhar | sim |
| `/orcamento` | trabalho | vazio, 1 item, 12 itens com nome longo e quantidade 999.999 | sim |
| `/orcamento/enviado/:protocol` | trabalho | com e sem recibo | sim |
| `/selecoes/compartilhada` | trabalho | válida e inválida | sim |
| `/aprovar/:token` | trabalho | válida | sim |
| `/aprovar/:token/imprimir` | trabalho | válida | sim |
| `/revista/:token` | vitrine | válida | sim |
| `/revista/:token/imprimir` | vitrine | válida | sim |
| `/presente/:token` | vitrine | válido e inválido | sim |
| `/ideias` | vitrine | padrão | sim |
| `/ideias/:topic` | vitrine | onboarding | sim |
| `/ideia` | vitrine | formulário, sem resposta gerada; desligada em produção | sim |
| `/sobre` | vitrine | padrão | sim |
| `/contato` | vitrine | padrão | sim |
| `/privacidade` | vitrine | padrão | sim |
| `/mapa-do-site` | vitrine | padrão | sim |
| `/entrar` | trabalho | padrão | sim |
| `/auth/confirm` | trabalho | link inválido | sim |
| `/definir-senha` | trabalho | padrão | sim |
| `/minha-conta` | trabalho | vazia e cheia | sim |
| `/minha-conta/orcamentos/:id` | trabalho | com proposta | sim |
| `/estudio` | trabalho | sem logo enviado; desligada em produção | sim |
| `/admin/orcamentos` | trabalho | fila, vazia, pedido aberto | sim |
| `/admin/contatos` | trabalho | fila e vazia | sim |
| `/admin/marcar-area` | trabalho | sem foto | sim |
| `* (404)` | vitrine | padrão | sim |

Também capturados: menu do celular, gaveta da seleção vazia e cheia, e 11 rotas com o aparelho em modo escuro.

### Componentes compartilhados: 91 de 91

Todos lidos no código e varridos por script (classe, ícone, estilo solto). "(código)" quer dizer que o componente não apareceu nas capturas: NÃO VERIFICADO VISUALMENTE.

| Pasta | Componentes auditados |
|---|---|
| raiz | AppErrorBoundary (código), ApprovalPresentation (código), BackLink, BackToTop, BackofficeSuppressionLookup, BrandManifesto, Breadcrumbs, BriefingAssetUploader, CampaignFinder, CatalogComparisonTray, CatalogFeedback, CatalogFilterPanel, ClearSelectionConfirm (código), ContextualFaq, ConversationForm, CustomerRoute, FoldText, GiftLoversSignature, GlitchText, InternalBreadcrumbs, Layout, LoadingSurface, MobileHomeGate (sem aparência própria), OverlayCloseButton, PrefetchLink (sem aparência própria), ProductApplications, ProductCard, ProductDescription, ProductGallery, ProductLimits, ProgressTrail, QuoteDrawer, QuoteReasonPicker (código), RelationshipMoments, ReturnActions, RouteAnnouncer, RouteProgress, RouteSkeleton (código), RouteTransition (código), SavedSelections, SearchAutocomplete, Seo (sem aparência própria) |
| account | CompanyCalendar, LocalStateImport (sem aparência própria), MockupGallery, MyKits, MyMagazines |
| approval | ApproveActions |
| brand | BrandKitAccount, BrandKitCard, LogoUpload |
| contact | WhoAnswers |
| feed | FeedBar, FeedItemActions, FeedJourneyChip (código), FeedShell, FilterChips |
| feed/renderers | AccountFeedItem, BehindTheScenesFeedItem (código), ClosingFeedItem (código), DeadlineFeedItem (código), IdeaFeedItem, KitFeedItem (código), NoveltyFeedItem, ProductFeedItem (código), QuestionFeedItem, TrendFeedItem |
| ideas | IdeaCard (código), VoiceInput |
| kit | BoxOpening (código), KitIdentity, KitPrompt, PresentQr (código) |
| magazine | LogoConsentField (código), MagazineItemTuning (código), MagazineModelPreview (código), MagazineSheet |
| media | BlurImage, ShortVideo (código) |
| product | DownloadPackButton, DownloadPackLink, LeadTime (código), PairsWith (código), RealLife (código), SeeWithMyBrand, ShareProductSheet, Techniques (código), UsageQuickCheck (código) |
| quiz | ShareResult (código) |
| social | SectorDemand (código) |
| swipe | SwipeCard |

## 8. Fora de escopo

Achados que não são de design e por isso não viraram etapa:

- **Verba em `/ideia`.** O rótulo diz "Verba por pessoa" e as faixas vão de R$ 2 mil a R$ 30 mil (`shared/ideaBands.ts`). É regra de negócio e a página está desligada.
- **"Briefing" ou "pedido".** `docs/GUIA_DE_VOZ.md:55` manda trocar "briefing" por "pedido"; `tests/ui/glossario-jornada.test.ts` exige "Enviar briefing". São 144 textos. O plano mantém o que está no ar.
- **Privacidade.** A caixa "Pendente de preenchimento" depende de configuração do ambiente.

## 9. Não verificado

- **Login real.** Não havia credencial de teste. Conta e back-office foram vistos com respostas simuladas no formato dos contratos do código.
- **iPhone e Safari.** Tudo foi medido no Chromium. O zoom do iOS em campo menor que 16px é comportamento conhecido, não foi reproduzido aqui.
- **Uso real.** Frequência de tarefa e aparelho são inferência a partir das rotas e dos textos. Não houve acesso a analítica.
- **Passar o mouse, tocar e desabilitado.** Avaliados pelo código. Foco, Tab e Esc foram medidos em navegador em 28 cenários e 3 painéis.
- **Envio de formulários.** Nenhum formulário foi enviado em produção.
- **Imagens e PDF gerados** (peças de compartilhar, pack do produto) e **e-mails**: NÃO VERIFICADO VISUALMENTE.
- **Componentes com estado raro** marcados como "código" na tabela de cobertura: NÃO VERIFICADO VISUALMENTE.
