# PLANO DE 150 ETAPAS

Correções de design do site Promo Brindes, na ordem de execução. O que motivou cada uma está em [AUDITORIA.md](./AUDITORIA.md); os tokens citados estão em [PADRAO-ALVO.md](./PADRAO-ALVO.md).

**Total: 150 etapas.** Tipos: 83 Correção, 46 Padronização, 21 Ajuste. Impacto: 85 alto, 65 médio, 0 baixo. Esforço: 95 pequeno, 50 médio, 5 grande.

## Regras para quem executa

1. **Uma etapa, uma branch, uma PR.** Respeite "Depende de". Marque `[x]` no Status na mesma PR.
2. **Mockup antes do código.** `docs/agentes/aprovacao-visual-design.md` exige imagem aprovada pelo dono antes de mudança visual. Faça uma prancha por onda (desktop e celular) e peça uma aprovação só. Dispensam mockup, por não mudarem o desenho: E008, E023, E024, E025, E026, E027, E040, E041, E042, E043, E044, E045, E046, E047, E112, E134, E135, E136, E137, E139, E140, E141, E142, E144, E145, E146, E147, E148, E149, E150.
3. **Localize pelo seletor, não pela linha.** As linhas são do commit `32412a9` e mudam a cada etapa. O lado "de" e o "hoje" também são a foto desse commit; o destino é o que vale.
4. **Trate todas as versões do seletor.** Antes de trocar um valor, busque o seletor no arquivo inteiro. Se ele se repete dentro de `@media`, converta ou apague a repetição na mesma etapa.
5. **Procure o seletor em `tests/` e `e2e/`.** Vários testes travam texto de CSS. O teste muda na mesma PR.
6. **Peso do CSS.** `scripts/check-performance-budget.mjs` tem folga de cerca de 2 KiB. Se a troca por token passar do teto, ajuste o teto na mesma PR com o valor medido e diga na PR.
7. **Impressão.** Quem clarear texto sobre azul ou preto confere a prévia de impressão de `/orcamento` e `/aprovar`: o papel é branco.
8. **Texto do usuário em cartão** (`dd`, nome, e-mail) recebe `min-width: 0` e `overflow-wrap: anywhere` quando a letra aumentar.
9. **Toque.** Regras de `(pointer: coarse)` ficam em um bloco único no fim de `src/styles.css`.
10. **Medidas de primeira tela** contam do topo da janela, com o cabeçalho incluído, salvo quando a etapa disser o contrário.
11. **NÃO VERIFICADO VISUALMENTE** marca achado lido só no código. Confirme na tela antes de mexer.

## Índice por onda

| Onda | Etapas | Quantidade |
|---|---|---:|
| 1 Quebras de design | E001 a E039 | 39 |
| 2 Fundação | E040 a E056 | 17 |
| 3 Fontes e proporções globais | E057 a E096 | 40 |
| 4 Componentes base | E097 a E106 | 10 |
| 5 Telas das tarefas frequentes | E107 a E117 | 11 |
| 6 Demais telas | E118 a E119 | 2 |
| 7 Estados e retorno | E120 a E127 | 8 |
| 8 Navegação e acessibilidade | E128 a E134 | 7 |
| 9 Responsivo, textos e formatos | E135 a E143 | 9 |
| 10 Blindagem | E144 a E150 | 7 |
| **Total** | | **150** |

## As 15 primeiras, se só der para fazer 15

Fecham em si mesmas: nenhuma depende de etapa fora da lista.

| Etapa | O que faz | Impacto · Esforço |
|---|---|---|
| [E001](./PLANO-150.md#e001) | Fazer as colunas de /sobre empilharem no celular | A · P |
| [E007](./PLANO-150.md#e007) | Conter o detalhe do orçamento na largura do celular | A · P |
| [E008](./PLANO-150.md#e008) | Tirar o comentário de código impresso nos cartões da conta | A · P |
| [E009](./PLANO-150.md#e009) | Tornar legível a observação do cliente no pedido | A · P |
| [E010](./PLANO-150.md#e010) | Mostrar o botão que liga pedidos e contatos | A · P |
| [E024](./PLANO-150.md#e024) | Tirar do rodapé e do mapa do site as páginas desligadas | A · M |
| [E025](./PLANO-150.md#e025) | Levar os botões de campanha, aprovação e feed a páginas ligadas | A · M |
| [E037](./PLANO-150.md#e037) | Separar a barra e a busca de /catalogos das de /catalogo | A · M |
| [E038](./PLANO-150.md#e038) | Acabar com a rolagem lateral do admin no celular | A · M |
| [E040](./PLANO-150.md#e040) | Criar os tokens de texto e de peso | A · P |
| [E041](./PLANO-150.md#e041) | Criar a escala de espaço | A · P |
| [E062](./PLANO-150.md#e062) | Compactar o topo do catálogo para mostrar produto sem rolar | A · M |
| [E071](./PLANO-150.md#e071) | Reduzir o título do painel da conta e da administração | A · P |
| [E082](./PLANO-150.md#e082) | Subir para 12px os textos dos cartões, filtros e bandeja de comparação | A · M |
| [E111](./PLANO-150.md#e111) | Fechar os vãos de até 240px entre as seções da conta | A · P |

## Onda 1 · Quebras de design

Estas etapas vêm antes dos tokens. Por isso usam o que já existe ou o valor literal do token futuro.

<a id="e001"></a>

### E001 — Fazer as colunas de /sobre empilharem no celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: As regras de tela estreita de /sobre estão em src/styles.css, que carrega antes de about.css, então a regra de quatro colunas vence e a página fica com 706px de largura em uma tela de 375px.
- Usuário percebe: Quem abre Como funciona no celular lê os quatro passos um abaixo do outro, sem arrastar a tela para o lado.
- Evidência: src/pages/about.css:1, src/pages/about.css:4, src/pages/about.css:5, src/styles.css:1476, src/styles.css:1571, src/styles.css:1572, src/styles.css:1573 (4 regras anuladas; largura rolável de 706px em tela de 375px)
- Mudança:
  1. No fim de src/pages/about.css, criar `@media (max-width: 61.25em) { .about-steps { grid-template-columns: repeat(2, minmax(0, 1fr)); } }`.
  2. Logo abaixo, criar `@media (max-width: 47.5em) { .about-intro__grid, .about-steps { grid-template-columns: minmax(0, 1fr); } .about-steps li { min-height: 230px; } }`.
  3. Apagar de src/styles.css as linhas 1476, 1571, 1572 e 1573. A regra `.about-intro h2` é outro seletor e fica.
  Não mudar textos, cores nem o desenho acima de 980px.
- Arquivos: src/pages/about.css, src/styles.css
- Aceite: `grep -c "about-steps\|about-intro__grid" src/styles.css` devolve 0 (hoje 4). Em /sobre a 375px, document.documentElement.scrollWidth = 375 (hoje 706). Os passos ficam em 1 coluna a 375px, 2 a 900px e 4 a 1366px.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e002"></a>

### E002 — Empilhar os três cartões das páginas de ideia no celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A regra que põe os três cartões em uma coluna está em src/styles.css e perde para a grade de três colunas de idea.css, que carrega depois.
- Usuário percebe: Quem lê uma ideia no celular vê cada cartão na largura inteira, com o título sem cortar.
- Evidência: src/pages/idea.css:5, src/pages/idea.css:6, src/pages/idea.css:8, src/styles.css:2683 (3 cartões em 4 páginas de ideia; largura rolável de 379px em tela de 375px)
- Mudança:
  1. Logo depois da linha 9 de src/pages/idea.css, criar `@media (max-width: 47.5em) { .idea-landing-checkpoints { grid-template-columns: minmax(0, 1fr); } }`.
  2. Apagar a linha 2683 de src/styles.css.
  O corte passa de 35em para 47.5em porque a 560px cada cartão ainda teria cerca de 112px úteis. As regras `.idea-landing-next` de src/styles.css ficam onde estão, pois a base delas está no mesmo arquivo.
- Arquivos: src/pages/idea.css, src/styles.css
- Aceite: `grep -c "idea-landing-checkpoints" src/styles.css` devolve 0 (hoje 1). Em /ideias/onboarding, /ideias/eventos, /ideias/clientes-vip e /ideias/sustentaveis a 375px, 1 coluna e scrollWidth = 375 (hoje 379 em /ideias/onboarding). A 1366px continuam 3 colunas.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e003"></a>

### E003 — Empilhar os cartões de contato no celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: As regras de tela estreita de /contato estão em src/styles.css e perdem para contact.css, então os cartões seguem em duas colunas a 375px e o e-mail quebra em três linhas.
- Usuário percebe: Quem quer falar com a empresa pelo celular lê telefone e e-mail inteiros, em uma linha, e toca sem errar.
- Evidência: src/pages/contact.css:1, src/pages/contact.css:2, src/pages/contact.css:6, src/pages/contact.css:18, src/styles.css:1516, src/styles.css:1574, src/styles.css:1575 (6 declarações anuladas; 5 cartões em 2 colunas; e-mail em 3 linhas a 375px)
- Mudança:
  1. No fim de src/pages/contact.css, criar `@media (max-width: 47.5em)` com:
  `.contact-grid { grid-template-columns: minmax(0, 1fr); }`
  `.contact-card { min-height: auto; padding: 24px; }` (futuro --space-5)
  `.contact-card a, .contact-card strong { font-size: 1.125rem; line-height: 1.3; }` (futuro --text-section)
  `.contact-prompt__inner { min-height: 390px; align-items: flex-start; flex-direction: column; justify-content: center; }`
  2. Em src/styles.css, tirar `.contact-prompt__inner` do seletor das linhas 1515 e 1516, deixando só `.final-cta__inner`, e apagar as linhas 1574 e 1575.
  O corte de 700px da linha 15 de contact.css é da E143.
- Arquivos: src/pages/contact.css, src/styles.css
- Aceite: `grep -c "contact-prompt__inner\|contact-grid\|^  .contact-card {" src/styles.css` devolve 0 (hoje 3). Em /contato a 375px, os cartões ficam em 1 coluna e o link de e-mail tem getClientRects().length = 1 (hoje 3). A 1366px nada muda.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e004"></a>

### E004 — Reativar as regras de celular do topo de /catalogos

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Em catalogs.css os blocos de tela estreita vêm antes das regras de base, que têm o mesmo peso e anulam 14 declarações.
- Usuário percebe: No celular, os três fatos do topo de Catálogos aparecem um por linha e a imagem não ocupa espaço demais.
- Evidência: src/pages/catalogs.css:14, src/pages/catalogs.css:22, src/pages/catalogs.css:27, src/pages/catalogs.css:32, src/pages/catalogs.css:46, src/pages/catalogs.css:58, src/pages/catalogs.css:66, src/pages/catalogs.css:70 (14 declarações anuladas em 2 blocos)
- Mudança:
  1. Mover os dois blocos `@media` de src/pages/catalogs.css (linhas 12 a 20, de 1080px, e 22 a 53, de 760px), com os comentários, para o fim do arquivo, nessa ordem e com os mesmos valores.
  2. Apagar a linha 26 (`.catalogs-hero__copy h1` com 17vw). Ela está anulada hoje e, reativada, aumentaria o título de 57,6px para 63,75px a 375px. O tamanho do título é da E064.
  Efeito esperado até 760px: `.catalogs-hero__facts` de 3 colunas → 1 coluna; `.catalogs-hero__visual` de 540px → 380px; `.catalogs-cta__inner` com itens alinhados à esquerda no lugar da direita (a direção em coluna já vale hoje).
  A troca dos cortes de px para em é da E143.
- Arquivos: src/pages/catalogs.css
- Aceite: Em /catalogos a 375px: `.catalogs-hero__facts` com 1 coluna (hoje 3), `.catalogs-hero__visual` com 380px de altura (hoje 540px) e 0 `span` dos fatos com scrollWidth maior que clientWidth. A 1366px as medidas ficam iguais às de hoje.
- Impacto: A · Esforço: P · Risco: M
- Depende de: —
- Status: [ ]

<a id="e005"></a>

### E005 — Empilhar as Seleções salvas no celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: As regras de tela estreita das Seleções salvas estão em src/styles.css e perdem para saved-selections.css, então os cartões seguem em três colunas a 375px.
- Usuário percebe: O cliente vê cada seleção salva inteira no celular e alcança todos os botões.
- Evidência: src/components/saved-selections.css:7, src/components/saved-selections.css:12, src/components/saved-selections.css:21, src/components/saved-selections.css:40, src/styles.css:2640, src/styles.css:2641, src/styles.css:2657, src/styles.css:2658 (6 regras anuladas; 3 cartões com conteúdo vazando; botão termina em x = 394px na tela de 375px)
- Mudança:
  1. No fim de src/components/saved-selections.css, criar `@media (max-width: 61.25em)` com `.saved-selections__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }`, `.saved-selections__save { grid-template-columns: minmax(220px, 1fr) auto; }` e `.saved-selections__save > span { grid-column: 1 / -1; padding: 0; }`.
  2. Logo abaixo, criar `@media (max-width: 47.5em)` com `.saved-selections__heading { align-items: flex-start; flex-direction: column; }`, `.saved-selections__grid, .saved-selections__save { grid-template-columns: minmax(0, 1fr); }`, `.saved-selections__save button { justify-self: start; }`, `.saved-selections__dialog > .saved-selections__conflict-compare { grid-template-columns: minmax(0, 1fr); }` e `.saved-selections__conflict-actions .button { margin-left: 0; }`.
  3. Apagar de src/styles.css as linhas 2640 a 2642 e 2657 a 2661.
  O corte de duas colunas sai de 68.75em para 61.25em, que é o do padrão.
- Arquivos: src/components/saved-selections.css, src/styles.css
- Aceite: `grep -c "saved-selections" src/styles.css` devolve 3 (hoje 11). Em /minha-conta a 375px, os cartões ficam em 1 coluna e 0 botões do bloco terminam depois de 375px (hoje até 394px). A 900px ficam 2 colunas e a 1366px, 3.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e006"></a>

### E006 — Alinhar e conter revistas, kits e mockups na conta

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Os três blocos ficam fora do contêiner da página, colados na borda e entre si, e um nome longo no campo de seleção da revista alarga a tela para 637px no celular.
- Usuário percebe: Minhas revistas, Meus kits e Meus mockups ficam alinhados ao resto da conta e cabem na tela do celular.
- Evidência: src/pages/CustomerAccountPage.tsx:119, src/pages/CustomerAccountPage.tsx:121, src/pages/CustomerAccountPage.tsx:122, src/components/account/my-magazines.css:1, src/components/account/my-magazines.css:9, src/components/account/my-magazines.css:10, src/components/account/my-magazines.css:11 (3 blocos em x = 0 com 0px entre eles; largura rolável de 637px em tela de 375px)
- Mudança:
  1. Em src/pages/CustomerAccountPage.tsx, envolver `<MyMagazines>`, `<MyKits>` e `<MockupGallery>` em um único `<div className="container customer-account-library">`, mantendo ordem, `key` e comentários. `<CompanyCalendar>` já tem contêiner próprio e fica fora.
  2. Em src/styles.css, junto das regras `.customer-dashboard`, criar `.customer-account-library { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; padding-block: 48px; }` (futuros --space-5 e --space-7).
  3. Em src/components/account/my-magazines.css, somar `grid-template-columns: minmax(0, 1fr)` a `.my-magazines`, `.my-magazines__save` e `.my-magazines__save label`.
  4. No mesmo arquivo, somar `width: 100%; min-width: 0` a `.my-magazines__save select` e `.my-magazines__save input[type="text"]`.
- Arquivos: src/pages/CustomerAccountPage.tsx, src/styles.css, src/components/account/my-magazines.css
- Aceite: Em /minha-conta a 375px com uma seleção de nome longo, scrollWidth = 375 (hoje 637). A 375px e 1366px, a esquerda dos 3 blocos é igual à esquerda do `.container` vizinho (hoje 0) e há 24px entre eles (hoje 0).
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e007"></a>

### E007 — Conter o detalhe do orçamento na largura do celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: As grades do detalhe do orçamento usam 1fr sem mínimo zero, então nomes longos e o e-mail da sessão alargam a tela para 545px.
- Usuário percebe: O cliente lê o orçamento inteiro no celular, sem texto cortado nem rolagem para o lado.
- Evidência: src/styles.css:2637, src/styles.css:2554, src/styles.css:2559, src/styles.css:2562, src/styles.css:2567, src/styles.css:2668, src/styles.css:2671, src/pages/customer-quote.css:5 (largura rolável de 545px em tela de 375px)
- Mudança: Em src/styles.css:
  1. Linha 2637: `grid-template-columns: 1fr` → `minmax(0, 1fr)`.
  2. Linha 2554, `.customer-quote-main`: somar `grid-template-columns: minmax(0, 1fr)`.
  3. Linha 2559: `92px 1fr auto` → `92px minmax(0, 1fr) auto`.
  4. Linha 2668: `72px 1fr` → `72px minmax(0, 1fr)`.
  5. Linhas 2561, 2562 e 2567 (`.customer-briefing-data dd`): somar `overflow-wrap: anywhere`.
  6. Linha 2671, `.customer-briefing-data` no bloco de celular: `1fr` → `minmax(0, 1fr)`. Sem os itens 5 e 6 o bloco do briefing segura a página em 543px.
  Em src/pages/customer-quote.css:
  7. Criar `.customer-quote-session > span { min-width: 0; overflow-wrap: anywhere; }`.
  8. Criar `@media (max-width: 47.5em) { .customer-quote-session { justify-content: flex-start; } }`.
- Arquivos: src/styles.css, src/pages/customer-quote.css
- Aceite: Em /minha-conta/orcamentos/:id a 375px, scrollWidth = 375 (hoje 545). Todo texto da página começa em x ≥ 14px e termina em x ≤ 361px. A 1366px as colunas ficam iguais às de hoje.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e008"></a>

### E008 — Tirar o comentário de código impresso nos cartões da conta

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Um comentário escrito sem chaves no JSX virou texto e aparece na tela em todos os cartões de orçamento.
- Usuário percebe: O cliente deixa de ver uma anotação interna dentro de cada orçamento.
- Evidência: src/pages/CustomerAccountPage.tsx:142 (1 comentário no código, impresso 12 vezes por página)
- Mudança: Em src/pages/CustomerAccountPage.tsx, linha 142: `</dl>/* N-008: ... */<Link` → `</dl>{/* N-008: ... */}<Link`. O texto do comentário e o link ficam iguais. A guarda contra a volta do erro é da E148.
- Arquivos: src/pages/CustomerAccountPage.tsx
- Aceite: `grep -c '</dl>/\*' src/pages/CustomerAccountPage.tsx` devolve 0 (hoje 1). Em /minha-conta com 12 orçamentos, document.body.innerText tem 0 ocorrências de "N-008" (hoje 12).
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e009"></a>

### E009 — Tornar legível a observação do cliente no pedido

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A observação do cliente fica direto sobre o fundo escuro da grade, com texto da mesma cor do fundo e contraste de 1:1.
- Usuário percebe: Quem atende consegue ler o que o cliente escreveu no pedido.
- Evidência: src/pages/BackofficePage.tsx:518, src/pages/BackofficePage.tsx:519, src/pages/BackofficePage.tsx:520, src/styles.css:2564, src/styles.css:2565 (1 bloco em todo pedido com observação; contraste de 1:1)
- Mudança: Em src/pages/BackofficePage.tsx, linhas 518 a 521, trocar o `<div>` com `<h3>` e `<p>` por:
  `<dl className="customer-briefing-data"><div className="customer-briefing-data__wide"><dt>Observação do cliente</dt><dd>{detail.notes}</dd></div></dl>`.
  As classes já existem em src/styles.css: o `div` recebe o fundo claro (linha 2565) e a variação `__wide` ocupa a linha inteira. Não criar regra nova. A condição `detail.notes ?` fica igual.
- Arquivos: src/pages/BackofficePage.tsx
- Aceite: No detalhe de um pedido com observação em /admin/orcamentos, o rótulo e o texto têm contraste ≥ 4,5:1 (hoje 1:1). `.customer-briefing-data > h3, .customer-briefing-data > p` encontra 0 elementos (hoje 2).
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e010"></a>

### E010 — Mostrar o botão que liga pedidos e contatos

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Os dois links do topo da área interna usam o botão de contorno escuro sobre fundo escuro, com contraste de 1:1 no texto.
- Usuário percebe: A equipe enxerga o botão para passar dos pedidos aos contatos e voltar.
- Evidência: src/pages/BackofficePage.tsx:132, src/pages/ContactBackofficePage.tsx:325, src/styles.css:213, src/styles.css:2625, src/styles.css:2921 (2 botões invisíveis em 2 telas)
- Mudança: Trocar `button--outline` → `button--ghost-light` só nestes dois links:
  1. src/pages/BackofficePage.tsx, linha 132.
  2. src/pages/ContactBackofficePage.tsx, linha 325.
  A classe já existe, com texto var(--white) e contorno claro (src/styles.css, linha 2625) e estado de mouse na linha 2921. Os outros `button--outline` desses arquivos ficam sobre fundo claro e não mudam.
- Arquivos: src/pages/BackofficePage.tsx, src/pages/ContactBackofficePage.tsx
- Aceite: Em /admin/orcamentos e /admin/contatos, `.customer-dashboard-hero .button--outline` encontra 0 elementos (hoje 1 em cada) e o texto do botão tem contraste ≥ 4,5:1 (hoje 1:1). `npx vitest run tests/ui/botoes-backoffice.test.ts` passa.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e011"></a>

### E011 — Clarear a trilha no topo azul do orçamento

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A trilha de navegação usa cinza e preto sobre o topo azul do detalhe do orçamento, com contraste de até 1,11:1.
- Usuário percebe: O cliente lê onde está e volta para a conta sem procurar o link.
- Evidência: src/pages/CustomerQuotePage.tsx:379, src/styles.css:644, src/styles.css:649, src/styles.css:2549, src/styles.css:2878, src/styles.css:2881 (1 trilha em todo detalhe de orçamento; contraste de 1,11:1)
- Mudança: Em src/styles.css, logo depois da linha 2549, criar:
  `.customer-quote-hero .breadcrumbs, .customer-quote-hero .breadcrumbs [aria-current='page'], .customer-quote-hero .breadcrumbs a:hover, .customer-quote-hero .back-link:hover { color: var(--white); }` (mesmo valor do futuro --on-dark, E043).
  Isso cobre o texto, o item atual e o estado de mouse, que hoje vira verde-escuro. Não mover `.text-link--light`: tests/ui/foco-e-variantes-de-link.test.ts exige que ela venha depois de `.customer-quote-hero {`.
- Arquivos: src/styles.css
- Aceite: Em /minha-conta/orcamentos/:id, todos os itens da trilha têm contraste ≥ 4,5:1 sobre o azul, em repouso e com o mouse (hoje 1,11:1; esperado 5,48:1). `npx vitest run tests/ui/foco-e-variantes-de-link.test.ts` passa.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e012"></a>

### E012 — Esconder os atalhos do catálogo até receberem foco

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Os atalhos do catálogo são só deslocados para cima e continuam visíveis sobre o conteúdo da página.
- Usuário percebe: O catálogo abre sem uma etiqueta preta solta, e quem usa teclado continua com os atalhos.
- Evidência: src/styles.css:166, src/styles.css:167, src/pages/CatalogPage.tsx:237, tests/ui/atalho-de-resultados.test.ts:23 (2 atalhos em /catalogo)
- Mudança: Em src/styles.css:
  1. Linha 166, `.section-skip-links a`: `transform: translateY(-150%)` → `clip-path: inset(50%)`.
  2. Linha 167, `.section-skip-links a:focus`: `transform: none` → `clip-path: none`. Manter `position: fixed`, `z-index` e `top: 10px`.
  No mesmo PR, atualizar a linha 23 de tests/ui/atalho-de-resultados.test.ts, que trava o texto antigo da regra de foco: `transform: none;` → `clip-path: none;`.
  O `.skip-link` geral do site funciona e não muda.
- Arquivos: src/styles.css, tests/ui/atalho-de-resultados.test.ts
- Aceite: `grep -c "section-skip-links a.*translateY" src/styles.css` devolve 0 (hoje 1). Em /catalogo sem foco, nenhum dos 2 atalhos aparece na captura; ao receber foco pelo Tab, só o atalho focado aparece, a 10px do topo. `npx vitest run tests/ui/atalho-de-resultados.test.ts` e e2e/skip-links.spec.ts passam.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e013"></a>

### E013 — Impedir que o botão do cartão de produto saia da borda

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O rótulo Proposta sob medida e o botão disputam a mesma linha, e o botão passa da borda do cartão, que corta o excesso.
- Usuário percebe: O botão de adicionar aparece inteiro em todos os produtos.
- Evidência: src/styles.css:364, src/styles.css:388, src/styles.css:390, src/styles.css:1819, src/styles.css:1508, src/components/ProductCard.tsx:88, src/components/ProductCard.tsx:89, src/components/ProductCard.tsx:108 (24 de 24 cartões do catálogo a 1366px)
- Mudança: Em src/styles.css:
  1. Linha 388, `.product-card__footer`: somar `flex-wrap: wrap` e trocar `gap: 10px` → `gap: 8px` (futuro --space-2).
  2. Linha 1819, `.consult-label`: `max-width: 80px` → `max-width: none; width: 100%`. Usar `width`, e não `flex-basis`, porque no celular o rodapé do cartão vira coluna.
  3. Linha 390, `.product-card__actions`: somar `width: 100%`.
  4. Criar, logo abaixo, `.product-card__actions > .button { flex: 1; }`.
  O rótulo fica em uma linha e as ações na linha de baixo. `.consult-label` só é usada em src/components/ProductCard.tsx. Não mudar textos nem ordem.
- Arquivos: src/styles.css
- Aceite: Em /catalogo a 1366px, 0 de 24 botões terminam depois da borda direita do cartão (hoje 24). O rótulo ocupa 1 linha. A 375px o botão continua com 44px de altura e dentro do cartão.
- Impacto: A · Esforço: P · Risco: M
- Depende de: —
- Status: [ ]

<a id="e014"></a>

### E014 — Parar de mostrar um pedaço da terceira linha no título do produto

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A altura mínima do título é de 2,7em com entrelinha de 1,12, então sobra espaço e o topo da terceira linha aparece cortado.
- Usuário percebe: O nome do produto termina limpo na segunda linha, sem letras pela metade.
- Evidência: src/styles.css:384, src/styles.css:1807 (3 de 8 cartões na home, 4 de 24 no catálogo e 4 de 4 em relacionados com nome longo)
- Mudança: Em src/styles.css:
  1. Linha 384, `.product-card__title`: `min-height: 2.7em` → `min-height: 2.6em; max-height: 2.6em` e `line-height: 1.18` → `1.3`.
  2. Linha 1807, `.product-card__title`: `line-height: 1.12` → `1.3`.
  Duas linhas de 1,3 somam 2,6em, que é a altura exata da caixa. `-webkit-line-clamp: 2` e o tamanho da letra ficam como estão; o tamanho muda na onda 3.
- Arquivos: src/styles.css
- Aceite: Na home, em /catalogo e nos relacionados da ficha, a altura de todo `.product-card__title` é igual a 2 vezes a entrelinha calculada, com folga de 1px, a 375px e 1366px. Hoje 11 títulos dos 36 medidos mostram a terceira linha cortada.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e015"></a>

### E015 — Separar a legenda do nome nos cartões de categoria

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A legenda Ver produtos tem posição fixa no canto do cartão e cai em cima do nome da categoria no celular.
- Usuário percebe: O nome da categoria e o convite Ver produtos ficam legíveis, um abaixo do outro.
- Evidência: src/styles.css:1801, src/styles.css:356, src/styles.css:358, src/styles.css:1604, src/styles.css:1605, src/pages/HomePage.tsx:98 (8 de 8 cartões a 375px e 1 de 8 a 1366px)
- Mudança: Em src/styles.css, linha 1801, `.category-card__caption`:
  `position: absolute; right: 48px; bottom: 25px` → `position: static; margin-top: 4px; padding-right: 30px` (4px é o futuro --space-1).
  A legenda passa a ocupar a linha abaixo do nome e o espaço à direita livra a seta. Tamanho da letra, peso e caixa ficam como estão; o tamanho muda na E082. Não mexer na ordem dos elementos de src/pages/HomePage.tsx.
- Arquivos: src/styles.css
- Aceite: Na home a 375px, 900px e 1366px, a caixa da legenda cruza a caixa do nome em 0 de 8 cartões (hoje 8 de 8 a 375px) e a da seta em 0 de 8.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e016"></a>

### E016 — Clarear o aviso de rascunho no formulário roxo

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O aviso de rascunho e os botões Apagar rascunho e Desfazer usam cinza e preto sobre o fundo roxo, com contraste entre 1,2:1 e 2,5:1.
- Usuário percebe: Quem escreve no formulário lê que o texto fica salvo e encontra como apagar ou desfazer.
- Evidência: src/styles.css:1094, src/styles.css:1096, src/styles.css:1099, src/styles.css:224, src/styles.css:2883, src/components/ConversationForm.tsx:168, src/components/ConversationForm.tsx:209, src/components/ConversationForm.tsx:211 (3 textos; contraste de 1,4 a 2,5 no aviso e de 1,2 a 2,2 nos botões)
- Mudança: Em src/styles.css:
  1. Linha 1094, `.conversation-form__draft`: `color: var(--muted)` → `color: #c8cec9` (futuro --on-dark-muted, E043).
  2. Depois da linha 1099, criar `.conversation-form .conversation-form__discard, .conversation-form .conversation-form__undo, .conversation-form .conversation-form__discard:hover:not(:disabled), .conversation-form .conversation-form__undo:hover:not(:disabled) { color: var(--white); }` (mesmo valor do futuro --on-dark).
  O estado de mouse entra na regra porque a linha 2883 pinta todo `.text-button` de verde-escuro. O tamanho de letra muda na E087.
- Arquivos: src/styles.css
- Aceite: No formulário de conversa, os 3 textos têm contraste ≥ 4,5:1 contra o ponto mais claro do fundo roxo, em repouso e com o mouse (hoje de 1,2:1 a 2,5:1).
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e017"></a>

### E017 — Dar margem à página de campanha compartilhada

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A página de campanha não tem margem lateral nem centralização, e um único produto estica até 803px de largura.
- Usuário percebe: Quem abre o link de uma campanha vê o texto afastado da borda e a foto em tamanho normal.
- Evidência: src/pages/campaign.css:4, src/pages/campaign.css:5, src/pages/campaign.css:59, src/pages/campaign.css:76, src/pages/CampaignResultPage.tsx:43, src/pages/CampaignResultPage.tsx:70, src/pages/CampaignResultPage.tsx:100 (6 de 6 capturas com o texto colado na borda; foto de 803px a 1366px)
- Mudança: Em src/pages/campaign.css:
  1. Linha 4, `.campaign-page`: `padding: 2rem 0 5rem` → `padding: 32px 24px 64px` (futuros --space-6, --space-5 e --space-8).
  2. Linha 5: manter `max-width: 52rem` e somar `margin-inline: auto`.
  3. Logo depois dessa regra, criar `@media (max-width: 47.5em) { .campaign-page { padding-inline: 16px; } }` (futuro --space-4, a margem lateral do padrão no celular).
  4. Linha 59, `.campaign-grid`: `repeat(auto-fit, minmax(12rem, 1fr))` → `repeat(auto-fill, minmax(12rem, 1fr))`.
  Com auto-fill, um produto só ocupa uma coluna. Os apelidos `--color-*` do arquivo são da E055.
- Arquivos: src/pages/campaign.css
- Aceite: `grep -c auto-fit src/pages/campaign.css` devolve 0 (hoje 1). Em /campanha/:token, válida e inválida, o h1 começa em x = 16px a 375px (hoje 0) e as margens esquerda e direita são iguais a 1366px, com folga de 2px. Com 1 produto, a foto tem no máximo 280px (hoje 803px).
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e018"></a>

### E018 — Trocar as classes de botão sem estilo por contorno

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: As classes button--paper e button--ghost não têm regra de estilo, então nove botões saem sem contorno nem fundo e parecem texto solto.
- Usuário percebe: Compartilhar, baixar, remover logo e salvar passam a ter cara de botão.
- Evidência: src/components/brand/BrandKitAccount.tsx:226, src/components/brand/BrandKitCard.tsx:151, src/components/brand/LogoUpload.tsx:203, src/components/brand/LogoUpload.tsx:284, src/components/product/ShareProductSheet.tsx:246, src/components/product/SeeWithMyBrand.tsx:146, src/components/product/SeeWithMyBrand.tsx:198, src/components/product/DownloadPackButton.tsx:28 (9 botões em 7 arquivos: 4 com button--paper e 5 com button--ghost)
- Mudança:
  1. Trocar `button--paper` e `button--ghost` → `button--outline` nas 8 linhas das evidências e também em src/pages/TrendsPage.tsx, linha 140. As outras classes de cada botão ficam.
  2. Não tocar em `present-button--ghost` (src/pages/PresentPage.tsx), que é outra classe e tem estilo.
  3. No mesmo PR, em tests/ui/marcacao-sem-estilo.test.ts, tirar 'button--paper' de COBERTAS (linha 52), tirar 'button--ghost' e o comentário dela de PENDENTES_DE_APROVACAO (linhas 76 a 78) e trocar `toHaveLength(34)` → `toHaveLength(32)` (linha 132).
  Busca de conferência: `grep -rnE '"button button--(paper|ghost)[ "]' src --include=*.tsx`.
- Arquivos: src/components/brand/BrandKitAccount.tsx, src/components/brand/BrandKitCard.tsx, src/components/brand/LogoUpload.tsx, src/components/product/ShareProductSheet.tsx, src/components/product/SeeWithMyBrand.tsx, src/components/product/DownloadPackButton.tsx, src/pages/TrendsPage.tsx, tests/ui/marcacao-sem-estilo.test.ts
- Aceite: `grep -rnE '"button button--(paper|ghost)[ "]' src --include=*.tsx | wc -l` devolve 0 (hoje 9). `npx vitest run tests/ui/marcacao-sem-estilo.test.ts` passa com 32 classes declaradas.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e019"></a>

### E019 — Trocar os botões cinza do navegador pelos botões do site

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Botões da fila de orçamentos, da home, de kits, revistas e mockups não têm classe com estilo e saem com o cinza nativo do navegador, de 26 a 36px de altura.
- Usuário percebe: As ações da conta e da fila ficam iguais às do resto do site e fáceis de tocar.
- Evidência: src/pages/BackofficePage.tsx:235, src/components/CampaignFinder.tsx:287, src/components/account/MyKits.tsx:315, src/components/account/MyMagazines.tsx:281, src/components/account/MockupGallery.tsx:140, src/components/account/my-kits.css:27, src/components/account/my-magazines.css:30, src/components/account/mockup-gallery.css:22 (18 botões no código (1 na fila, repetido 25 vezes por página; 1 na home; 6 em kits; 7 em revistas; 3 em mockups) e 3 links ao lado deles)
- Mudança:
  1. Fila, src/pages/BackofficePage.tsx linha 235: `className="customer-quote-card__open"` → `"button button--outline customer-quote-card__open"`. Em src/styles.css, depois da linha 2532, criar `.customer-quote-card__open { align-self: stretch; margin-top: auto; min-height: 44px; }` (futuro --control-md). É contorno, e não botão cheio, porque há 25 por página.
  2. Home, src/components/CampaignFinder.tsx linha 287: `text-link` → `text-button`.
  3. MyKits.tsx: botões das linhas 315, 318, 323, 329, 332 e 335 e o Link da 311 → `button button--outline button--compact`.
  4. MyMagazines.tsx: botões das linhas 315, 318, 332, 339, 342 e 345 e o link da 324 → a mesma combinação. O envio da linha 281 → `button button--dark my-magazines__submit`.
  5. MockupGallery.tsx: botões das linhas 140, 143 e 146 e o Link da 135 → a mesma combinação.
  6. Os três botões de exclusão confirmada mantêm `is-danger`; somar a classe na linha 140 de MockupGallery.tsx. Nos três CSS, a regra usa `border-color: var(--danger); color: var(--danger)` no lugar de `var(--red, #b42318)`, que não existe.
  7. Nas regras `__actions button, __actions a` de my-kits.css (27), my-magazines.css (30) e mockup-gallery.css (22), apagar as declarações e deixar só `min-height: 44px`.
  8. No mesmo PR, em tests/ui/marcacao-sem-estilo.test.ts, tirar 'customer-quote-card__open' e o comentário dela de PENDENTES_DE_APROVACAO e trocar a contagem de 32 → 31.
  Textos, aria-label e ações não mudam. O texto da confirmação é da E121 e os demais botões cinza são da E056.
- Arquivos: src/pages/BackofficePage.tsx, src/components/CampaignFinder.tsx, src/components/account/MyKits.tsx, src/components/account/MyMagazines.tsx, src/components/account/MockupGallery.tsx, src/components/account/my-kits.css, src/components/account/my-magazines.css, src/components/account/mockup-gallery.css, src/styles.css, tests/ui/marcacao-sem-estilo.test.ts
- Aceite: Em /admin/orcamentos, os 25 botões Abrir pedido têm 44px de altura (hoje 27px) e a mesma base em cada linha da grade. Nos blocos de kits, revistas e mockups de /minha-conta e no bloco de campanha da home, 0 botões com fundo rgb(239, 239, 239), e as ações dos três blocos têm no mínimo 44px. `npx vitest run tests/ui/marcacao-sem-estilo.test.ts` passa com 31.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E018
- Status: [ ]

<a id="e020"></a>

### E020 — Tirar o anel verde de cima do texto da tela de entrada

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O anel decorativo ocupa 70% da largura do painel e passa por trás do parágrafo e da lista, que perdem leitura.
- Usuário percebe: Quem vai entrar na conta lê a lista de vantagens sem um desenho atravessando as frases.
- Evidência: src/styles.css:2457, src/styles.css:2460, src/styles.css:2461, src/styles.css:2462, src/styles.css:2651 (1 anel nas telas que usam o painel de entrada, sobre o parágrafo e a lista)
- Mudança: Em src/styles.css:
  1. Linha 2457, `.customer-auth-intro::after`: `width: 70%` → `38%`; `right: -18%` → `-22%`; `bottom: -30%` → `-22%`; `border: clamp(50px, 7vw, 110px)` → `clamp(28px, 3vw, 48px)`. Cor, giro e forma ficam.
  2. No bloco `@media (max-width: 47.5em)`, depois da linha 2652, criar `.customer-auth-intro::after { display: none; }`, porque no celular não há área livre para o anel.
  Não mudar textos nem o fundo do painel.
- Arquivos: src/styles.css
- Aceite: Em /entrar a 900px, 1366px e 1920px, a área pintada do anel não cruza a caixa de nenhum texto do painel. A 375px o anel não aparece. Hoje ele cruza o parágrafo e a lista.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e021"></a>

### E021 — Suavizar o desenho atrás do título nas capas de catálogo

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O anel e as listras das capas usam a cor de destaque cheia e passam por trás do título, que ainda tem linhas sobrepostas pela entrelinha de 0,82.
- Usuário percebe: O nome de cada coleção fica legível em qualquer capa.
- Evidência: src/styles.css:32, src/styles.css:33, src/styles.css:36, src/pages/CatalogsPage.tsx:47, src/pages/CatalogsPage.tsx:52 (2 desenhos e 1 título em todas as capas de /catalogos)
- Mudança: Em src/styles.css:
  1. Linha 32, `.catalog-cover::before`: cor da borda `var(--catalog-accent)` → `color-mix(in srgb, var(--catalog-accent) 18%, transparent)`.
  2. Linha 33, `.catalog-cover::after`: nas listras, `var(--catalog-accent)` → `color-mix(in srgb, var(--catalog-accent) 14%, transparent)`, e apagar a opacidade de 0.8. O padrão só aceita opacidade 0, 1 ou a de controle desativado.
  3. Linha 36, `.catalog-cover strong`: `line-height: 0.82` → `1.05` e `letter-spacing: -0.08em` → `-0.03em`.
  Cores de cada coleção, tamanho do título, bolinha e foto do produto ficam como estão.
- Arquivos: src/styles.css
- Aceite: Em /catalogos a 375px e 1366px, o título de toda capa tem contraste ≥ 4,5:1 contra qualquer ponto do anel e das listras, e nenhuma linha do título encosta na outra. Nenhum título é cortado pela borda da capa.
- Impacto: M · Esforço: P · Risco: M
- Depende de: —
- Status: [ ]

<a id="e022"></a>

### E022 — Afastar o texto do feed dos botões de ação no celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Os botões de ação do feed ficam fixos à direita do cartão e o título passa por baixo deles em telas estreitas.
- Usuário percebe: O nome do brinde aparece inteiro no feed, sem ficar atrás dos botões.
- Evidência: src/components/feed/feed.css:265, src/components/feed/feed.css:281, src/components/feed/feed.css:328, src/components/feed/feed.css:344, src/components/feed/renderers/AccountFeedItem.tsx:18, src/components/feed/FeedItemActions.tsx:103 (1 coluna de botões de 44px sobre o texto dos cartões do feed a 375px)
- Mudança: Em src/components/feed/feed.css, logo depois da linha 265, criar:
  `@media (max-width: 47.5em) { .feed-card__body, .feed-product__body:first-child { padding-right: 60px; } }`
  O segundo seletor pega só o cartão Conta Promo (AccountFeedItem.tsx), que não tem foto antes do texto. No cartão de produto os botões ficam sobre a foto e nada muda.
  São 44px do botão mais 16px de respiro (futuro --space-4). Posição, tamanho e ordem dos botões não mudam. Acima de 760px nada muda.
- Arquivos: src/components/feed/feed.css
- Aceite: Em /feed a 375px, nenhum texto de `.feed-card__title` e do cartão Conta Promo passa por baixo de `.feed-actions` (hoje o título da pergunta e o texto da conta passam). A largura rolável continua em 375px.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e023"></a>

### E023 — Repor os acentos quebrados nas mensagens

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Mensagens de Minhas revistas, do Modo escolha e da prévia do link de presente foram gravadas com interrogação no lugar das letras acentuadas; e o botão da revista na gaveta mostra o código &eacute; no meio de "prévia".
- Usuário percebe: Quem recebe um aviso ou um link de presente lê uma frase escrita corretamente.
- Evidência: src/lib/magazines.ts:71, src/lib/magazines.ts:74, src/lib/magazines.ts:80, src/lib/magazines.ts:176, src/lib/magazines.ts:186, shared/pageMeta.ts:58, src/pages/SwipePage.tsx:253, src/components/QuoteDrawer.tsx:488 (25 linhas em 6 arquivos, das quais 18 são texto mostrado a alguém: 13 em revistas, 4 no Modo escolha e 1 na prévia do presente; mais 1 texto com código de acento) · NÃO VERIFICADO VISUALMENTE
- Mudança:
  1. src/lib/magazines.ts:
  71 'Dê um nome de até ${MAGAZINE_NAME_MAX} caracteres para a revista.'
  72 'Escolha um dos modelos de revista disponíveis.'
  73 '... produtos válidos.'
  74 'A marca aplicada à revista não é válida. Gere a paleta de novo no estúdio.'
  75 'O link desta revista não é válido.'
  76 'Sua conta guarda até ...'
  77 'Muitas gravações seguidas. ...'
  79 'Sua sessão expirou. Entre novamente.'
  80 'Não foi possível guardar a revista agora. Tente de novo.'
  85 'Dê um nome para a revista.'
  86 'O nome da revista vai até ...'
  176 'Escolha uma seleção com produtos para montar a revista.'
  186 'A revista não voltou com um identificador válido.'
  2. shared/pageMeta.ts linha 58: 'Um kit de brindes montado para você: abra para ver as peças, quem enviou e como pedir o seu.' Repor também os acentos dos comentários 54 e 55.
  3. src/pages/SwipePage.tsx: 235 'Preparando o cartão.'; 253 'Cartão salvo: pronto para o story.'; 255 'Não consegui montar o cartão agora. Use o link.'; 583 'Gerando o cartão…' e 'Baixar cartão'; 593 'Preparando o link…'. Repor o acento do comentário 140.
  4. Repor os acentos dos comentários de src/lib/personalDataReset.ts (42) e src/lib/storageKeys.ts (22).
  5. No mesmo PR, em e2e/swipe.mobile.spec.ts, a linha 92 passa a esperar 'Cartão salvo: pronto para o story.' e a linha 68 recebe os acentos.
  Manter as crases e as variáveis das mensagens e as chaves em inglês. Acentos apenas omitidos são da E135.
  6. src/components/QuoteDrawer.tsx:488: 'Ocultar pr&eacute;via da revista' → 'Ocultar prévia da revista'.
- Arquivos: src/lib/magazines.ts, shared/pageMeta.ts, src/pages/SwipePage.tsx, src/lib/personalDataReset.ts, src/lib/storageKeys.ts, e2e/swipe.mobile.spec.ts, src/components/QuoteDrawer.tsx
- Aceite: `grep -hE "[A-Za-z]\?[a-z]+[ '.]|\?\?(es|o)|pe\?as|(D|at|j)\? " src/lib/magazines.ts shared/pageMeta.ts src/pages/SwipePage.tsx src/lib/personalDataReset.ts src/lib/storageKeys.ts e2e/swipe.mobile.spec.ts | wc -l` devolve 0 (hoje 25). `grep -c "\.\.\.'" src/pages/SwipePage.tsx` devolve 0 (hoje 2). `grep -c "pr&eacute;via da revista'" src/components/QuoteDrawer.tsx` devolve 0 (hoje 1).
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e024"></a>

### E024 — Tirar do rodapé e do mapa do site as páginas desligadas

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O rodapé, o mapa do site e o sitemap anunciam /quiz, /escolher e /ideia sem consultar a chave que liga cada página, e em produção esses endereços caem na página de erro.
- Usuário percebe: Todo link do rodapé e do mapa do site abre uma página que existe.
- Evidência: src/lib/navigation.ts:37, src/lib/navigation.ts:40, src/lib/navigation.ts:90, src/App.tsx:224, src/App.tsx:242, shared/siteMap.ts:19, src/pages/SiteMapPage.tsx:24, api/sitemap.ts:62 (2 links no rodapé de todas as páginas, 3 de 14 links fixos no mapa do site e 3 endereços no sitemap) · NÃO VERIFICADO VISUALMENTE
- Mudança:
  1. src/lib/navigation.ts: somar o campo opcional `flag?: FeatureFlag` a NavSection; marcar '/ideia' com `flag: 'ideasAi'` e '/escolher' com `flag: 'swipe'`; em navSectionsForTask, devolver só as seções sem `flag` ou com `featureFlagEnabled(section.flag)`. navSections continua completa, para rótulos e testes.
  2. shared/siteMap.ts: somar `flag?: 'quizV2' | 'swipe' | 'ideasAi'` ao tipo e marcar /quiz, /escolher e /ideia.
  3. src/pages/SiteMapPage.tsx, linha 24: filtrar com `!link.flag || featureFlagEnabled(link.flag)` antes do `map`.
  4. Criar api/_lib/featureFlags.ts com `serverFlagEnabled(flag)`, que lê process.env.VITE_QUIZ_V2, VITE_SWIPE ou VITE_IDEAS_AI e aceita os mesmos valores do site: on, true, 1 e yes.
  5. api/sitemap.ts: marcar as três páginas em STATIC_PAGES com `flag` e calcular a lista publicada dentro do handler. Usar essa lista nas linhas 153 e 182.
  6. No mesmo PR: em src/pages/SiteMapPage.test.tsx, a linha 17 passa a comparar só os links publicados, com um caso de chaves ligadas; em tests/api/sitemap.test.ts, o limite esperado passa de '939' → '942', e entra um caso com as três variáveis ligadas que espera '939'.
  Não ligar nem desligar chave, não mexer nas rotas nem nos textos.
- Arquivos: src/lib/navigation.ts, shared/siteMap.ts, src/pages/SiteMapPage.tsx, api/_lib/featureFlags.ts (novo), api/sitemap.ts, src/pages/SiteMapPage.test.tsx, tests/api/sitemap.test.ts
- Aceite: Com as três variáveis vazias, há 0 links para /escolher ou /ideia no rodapé (hoje 2), 0 das três páginas em /mapa-do-site (hoje 3) e 0 em /sitemap.xml (hoje 3). Com as variáveis em `on`, todos voltam. Os testes de SiteMapPage, sitemap, vocabulario-navegacao e alvos-e-rodape passam.
- Impacto: A · Esforço: M · Risco: M
- Depende de: —
- Status: [ ]

<a id="e025"></a>

### E025 — Levar os botões de campanha, aprovação e feed a páginas ligadas

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Botões da campanha compartilhada, da aprovação e do feed apontam para /quiz e /escolher mesmo quando essas páginas estão desligadas, como em produção.
- Usuário percebe: Quem toca em Montar a minha campanha chega a uma página que funciona.
- Evidência: src/pages/CampaignResultPage.tsx:56, src/pages/CampaignResultPage.tsx:57, src/pages/CampaignResultPage.tsx:123, src/pages/ApprovalPage.tsx:208, src/pages/ApprovalPage.tsx:356, api/site-page.ts:226, src/components/feed/useFeedSource.ts:47, src/components/feed/FeedJourneyChip.tsx:18 (12 destinos: 3 na campanha, 3 na aprovação, 2 no HTML do servidor, 2 no feed e 2 na tela Me dá uma ideia) · NÃO VERIFICADO VISUALMENTE
- Mudança: Regra: `/quiz` só com a chave quizV2 ligada e `/escolher` só com a swipe ligada; desligada, o botão principal vai para `/catalogo` e o link secundário some. No site, usar featureFlagEnabled; na API, serverFlagEnabled, criada na E024.
  1. src/pages/CampaignResultPage.tsx: linhas 56 e 123, `/quiz` → quizV2 ? '/quiz' : '/catalogo'. Linha 57, mostrar só com swipe. Linha 124, mostrar só com quizV2, para não haver dois botões com o mesmo destino.
  2. src/pages/ApprovalPage.tsx: criar uma constante única, swipe ? '/escolher' : '/catalogo', e usar nas linhas 208, 210 e 356.
  3. api/site-page.ts: a mesma escolha nas linhas 226 e 261.
  4. src/components/feed/useFeedSource.ts linha 47: `quizHref: '/quiz'` → quizV2 ? '/quiz' : undefined. QuestionFeedItem.tsx já esconde o link quando o valor falta (linha 57).
  5. src/components/feed/FeedJourneyChip.tsx linha 18: mostrar Continuar o quiz só com quizV2.
  6. src/pages/IdeaAiPage.tsx: linha 344, mostrar Escolher produto a produto e o separador só com swipe; linha 353, mostrar o botão do quiz só com quizV2.
  7. No mesmo PR, em src/pages/CampaignResultPage.test.tsx (linhas 50 e 61) e src/components/feed/FeedJourneyChip.test.tsx (linha 19), ligar VITE_QUIZ_V2 com vi.stubEnv nos casos atuais e somar um caso com a chave desligada. Os testes e2e já rodam com as chaves ligadas.
  Os textos dos botões não mudam. A guarda contra novos casos é da E150.
- Arquivos: src/pages/CampaignResultPage.tsx, src/pages/ApprovalPage.tsx, api/site-page.ts, src/components/feed/useFeedSource.ts, src/components/feed/FeedJourneyChip.tsx, src/pages/IdeaAiPage.tsx, src/pages/CampaignResultPage.test.tsx, src/components/feed/FeedJourneyChip.test.tsx
- Aceite: Com VITE_QUIZ_V2 e VITE_SWIPE vazias, há 0 links para /quiz ou /escolher em /campanha/:token (hoje 1 na válida e 2 na inválida), em /aprovar/:token, no HTML do servidor dessas duas páginas e em /feed. Com as variáveis em `on`, os destinos são os de hoje. Os testes de CampaignResultPage, FeedJourneyChip, QuestionFeedItem e site-page passam.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E024
- Status: [ ]

<a id="e026"></a>

### E026 — Corrigir o link de entrar em Veja com a sua marca

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O link aponta para /conta, rota que não existe no App.tsx e cai na página não encontrada.
- Usuário percebe: Quem quer salvar a arte da marca clica em entrar e vê uma página de erro no lugar do acesso à conta.
- Evidência: src/components/product/SeeWithMyBrand.tsx:201, src/components/product/SeeWithMyBrand.tsx:3, src/App.tsx:247, src/App.tsx:258, src/components/CustomerRoute.tsx:13, src/lib/customerAccount.ts:337 (1 link para rota inexistente) · NÃO VERIFICADO VISUALMENTE
- Mudança: 1) SeeWithMyBrand.tsx:3: importar também useLocation. Linha 201: to="/conta" → to={`/entrar?next=${encodeURIComponent(location.pathname + location.search)}`}, mesmo formato de CustomerRoute.tsx:13. 2) Só trocar o link não basta: sanitizeCustomerNextPath (src/lib/customerAccount.ts:336-337) aceita apenas /orcamento, /datas-comemorativas e /montar-kit fora da conta e levaria o cliente para /minha-conta. Aceitar também /^\/produto\/[^/?#]+(?:[?#]|$)/. Os demais caminhos seguem recusados. 3) Acrescentar em src/lib/customerAccount.test.ts o caso '/produto/caneca?cor=azul' preservado. Os casos atuais (/catalogo e /orcamentos recusados) não mudam.
- Arquivos: src/components/product/SeeWithMyBrand.tsx; src/lib/customerAccount.ts; src/lib/customerAccount.test.ts
- Aceite: `grep -rn 'to="/conta"' src | wc -l` dá 0 (hoje 1). `npx vitest run src/lib/customerAccount.test.ts` passa com o caso novo, que falha hoje. No navegador, o clique abre /entrar e o login volta ao mesmo produto.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e027"></a>

### E027 — Declarar o site como somente claro

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O index.html anuncia suporte a tema escuro que o CSS não tem, e o navegador escurece fundos e campos sem trocar os textos.
- Usuário percebe: Quem usa o celular ou o computador no modo escuro encontra textos escuros sobre fundo escuro, difíceis de ler.
- Evidência: index.html:6, index.html:7, index.html:8, index.html:9, src/styles.css:95, public/manifest.webmanifest:10, tests/scripts/manifesto-aplicativo.test.ts:27 (60 textos com contraste baixo a 1366 px no modo escuro, contra 1 no modo claro (admin/orçamentos 26, feed 15, conta 14, produto 3, home 1, kit 1))
- Mudança: index.html: linha 9, content="light dark" → content="light". Linha 7: tirar o atributo media e manter #f5f2ea, igual ao manifesto. Linha 8 (theme-color #151816): apagar. Linha 6: corrigir o comentário para dizer que o site é só claro. src/styles.css:95: acrescentar color-scheme: light; no :root. No mesmo PR, tests/scripts/manifesto-aplicativo.test.ts:26-30 passa a exigir um único theme-color #f5f2ea sem media e color-scheme light. O tema escuro próprio do feed sai na E028.
- Arquivos: index.html; src/styles.css; tests/scripts/manifesto-aplicativo.test.ts
- Aceite: `grep -c "light dark" index.html` dá 0 (hoje 1). `grep -c 'name="theme-color"' index.html` dá 1 (hoje 2). Com emulação de tema escuro a 1366 px, /admin/orcamentos e /minha-conta ficam iguais às capturas no tema claro.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e028"></a>

### E028 — Remover o tema escuro parcial do feed

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O feed troca só parte das cores no modo escuro e deixa textos e botões com contraste entre 1,02:1 e 1,47:1.
- Usuário percebe: No modo escuro, as opções de pergunta e os botões Salvar e Entrar do feed quase somem.
- Evidência: src/components/feed/feed.css:2, src/components/feed/feed.css:15, src/components/feed/feed.css:238, src/components/feed/feed.css:239, src/components/feed/feed.css:460, src/components/feed/feed.css:462 (2 blocos de tema escuro e 1 color-scheme. Contrastes medidos: 1,02:1 nas opções, 1,11:1 e 1,47:1 em Salvar e Entrar)
- Mudança: src/components/feed/feed.css: linha 15, color-scheme: light dark → color-scheme: light. Apagar os dois blocos @media (prefers-color-scheme: dark), linhas 238-246 e 460-463. Corrigir o comentário da linha 2, que promete seguir o tema do aparelho. As regras claras já existem e não mudam.
- Arquivos: src/components/feed/feed.css
- Aceite: `grep -cE "prefers-color-scheme|light dark" src/components/feed/feed.css` dá 0 (hoje 3). Com emulação de tema escuro a 375 px, /feed fica igual à captura no tema claro e as opções de pergunta têm no mínimo 4,5:1.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e029"></a>

### E029 — Fazer o anel de foco aparecer em faixas azuis, roxas e escuras

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A exceção troca só --focus-ring-color, mas --focus-ring já foi calculado no :root, então o anel continua azul sobre azul; o feed usa anel verde e a busca de datas não tem anel.
- Usuário percebe: Quem navega pelo teclado perde de vista em que botão ou campo está nas faixas coloridas.
- Evidência: src/styles.css:1684, src/styles.css:1685, src/styles.css:1688, src/styles.css:2226, src/pages/sharedselection.css:1, src/pages/commemorative.css:40, src/components/feed/feed.css:235, tests/ui/anel-de-foco-unico.test.ts:13 (5 seções na exceção e 0 anel branco. 20 elementos com anel entre 1:1 e 1,07:1. Redes sociais do rodapé a 2,78:1. 12 controles do feed entre 1,44:1 e 1,61:1. 1 busca sem foco visível) · NÃO VERIFICADO VISUALMENTE
- Mudança: 1) src/styles.css:1688: na mesma regra, redeclarar --focus-ring: 3px solid var(--focus-ring-color) e --focus-halo: 0 0 0 3px var(--focus-ring-color), para recalcular com o branco (var(--white), futuro --on-dark). Acrescentar à lista .catalog-hero, .quote-page__header, .customer-quote-hero, .idea-landing-next, .catalog-how, .saved-dates, .filter-drawer__header, .customer-auth-intro, .conversation-section e .shared-selection-hero. 2) Logo abaixo, devolver o anel azul às ilhas claras dentro dessas faixas: .search-suggestions, .relationship-moments__form, .relationship-moments__list li, com --focus-ring-color: var(--blue) e as mesmas duas redeclarações. 3) commemorative.css, após a linha 40: .dates-search > div:focus-within { outline: var(--focus-ring); outline-offset: 2px; }. 4) feed.css:235, 359 e 531: 3px solid var(--green, #00c853) → var(--focus-ring), mantendo o outline-offset. Linha 30: var(--green, #00c853) → var(--blue). No mesmo PR, tests/ui/anel-de-foco-unico.test.ts passa a exigir a lista nova e as redeclarações da linha 1688.
- Arquivos: src/styles.css; src/pages/commemorative.css; src/components/feed/feed.css; tests/ui/anel-de-foco-unico.test.ts
- Aceite: `grep -cE "focus-visible.*var\(--green" src/components/feed/feed.css` dá 0 (hoje 4). Com Tab em /catalogo, /orcamento, /datas-comemorativas, no formulário de conversa de /contato e no rodapé, outline-color dos botões e links sobre faixa azul, roxa ou escura é rgb(255, 254, 248) (hoje rgb(61, 80, 255)). A busca de datas mostra anel de 3 px.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e030"></a>

### E030 — Trocar as variáveis de cor inexistentes por tokens reais

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O CSS chama 13 variáveis que ninguém define; sem reserva a cor some, e com reserva entra uma cor fora do padrão.
- Usuário percebe: Na conta, no detalhe do produto e no admin, avisos, molduras e fundos aparecem sem cor nenhuma.
- Evidência: src/components/account/my-magazines.css:7, src/components/account/my-kits.css:8, src/components/account/mockup-gallery.css:15, src/components/brand/brand-kit-card.css:10, src/styles.css:993, src/styles.css:2614, src/styles.css:3095, src/components/feed/feed.css:176 (36 usos em 31 linhas: 25 sem reserva (--cream 10, --border 4, --mint 3, --accent 3, --surface 3, --lime 2) e 11 com reserva)
- Mudança: Listar com o grep do aceite e converter. --mint → #dcf6e6 (futuro --success-bg). --cream nas 3 classes __error e em brand-kit-card.css:10 → #f8dcd9 (futuro --danger-bg). Nos demais usos de --cream (my-magazines 9 e 23, my-kits 19 e 43, mockup-gallery 15, styles.css 993) → var(--paper-deep). --accent → var(--blue-dark). --border → var(--line) em styles.css 3085, 3099 e 3104, e → #868a83 (futuro --line-control) na 3095, que é campo. --surface → var(--white), também em magazine.css:642. 9px 9px 0 var(--lime) em styles.css 2614 e 3062 → var(--shadow-lg), porque são janelas. var(--red, #b42318) → var(--danger). --muted-strong (285) e --color-text-muted (764) → var(--muted). feed.css: 107 → inherit; 176 → var(--paper-deep); 177 → var(--ink); 361 → var(--green-dark). Junto: #b3261e em relationship-moments.css:76-77 → var(--danger). Ficam fora: quiz (E039), --color-* de campanha, presente e seleção rápida (E055) e --glitch-background, que é parâmetro opcional do GlitchText.
- Arquivos: src/styles.css; src/components/account/my-magazines.css; src/components/account/my-kits.css; src/components/account/mockup-gallery.css; src/components/brand/brand-kit-card.css; src/components/magazine/magazine.css; src/components/feed/feed.css; src/components/relationship-moments.css
- Aceite: `grep -rnE --include=*.css "var\(--(mint|cream|accent|border|surface|lime|red|muted-strong|color-text-muted|brand-accent|surface-2|text-1|green-ink)\b" src | wc -l` dá 0 (hoje 31). O aviso de sucesso em Minhas revistas tem fundo rgb(220, 246, 230), hoje transparente.
- Impacto: M · Esforço: M · Risco: B
- Depende de: —
- Status: [ ]

<a id="e031"></a>

### E031 — Fazer os títulos das capas da home caberem no celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: As três capas continuam lado a lado no celular com letra de 2rem, e as palavras passam da largura da capa e são cortadas.
- Usuário percebe: No celular, os nomes das coleções na página inicial aparecem cortados no meio da palavra.
- Evidência: src/pages/home.css:12, src/pages/home.css:13, src/pages/home.css:18, src/pages/home.css:22, src/pages/home.css:25, src/pages/home.css:26, src/pages/HomePage.tsx:257 (3 capas cortadas a 375 px. Cada capa tem cerca de 95 px de largura e o título usa 32 px)
- Mudança: src/pages/home.css: criar um bloco novo @media (max-width: 47.5em) depois da linha 27, sem tocar nas regras base, porque tests/ui/classe-so-dentro-de-media.test.ts exige que elas existam fora de media. No bloco: .catalog-shelf-teaser__covers com gap 8px (futuro --space-2) e min-height 220px; cada capa (> div) com min-width 0 e padding 12px (futuro --space-3); strong com font-size 1.125rem (futuro --text-section), line-height 1.1 e letter-spacing -.01em; span e small com letter-spacing 0 e overflow-wrap: anywhere, para RELACIONAMENTO caber. O tamanho de span e small não muda aqui.
- Arquivos: src/pages/home.css
- Aceite: A 375 px, 0 texto das 3 capas com scrollWidth maior que clientWidth (hoje os 3 títulos passam). A 1366 px a captura da faixa não muda. `npx vitest run tests/ui/classe-so-dentro-de-media.test.ts` passa.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e032"></a>

### E032 — Colocar o link de voltar em linha própria acima do título

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O link de voltar e o rótulo da página são inline-flex, então ficam colados na mesma linha.
- Usuário percebe: O link de voltar aparece grudado no nome da seção e parece parte dele.
- Evidência: src/styles.css:221, src/styles.css:173, src/styles.css:1698, src/components/BackLink.tsx:31, src/pages/KitBuilderPage.tsx:491, src/pages/IdeaLandingPage.tsx:53, src/pages/QuotePage.tsx:856, src/pages/admin/AreaMarkerPage.tsx:114 (4 telas com 0 px entre os dois: montar kit, ideia por tópico, orçamento e marcar área. O link de voltar tem 5 usos do componente e 1 escrito à mão)
- Mudança: src/styles.css: depois da linha 222, criar a regra .back-link { display: flex; width: fit-content; margin-bottom: 16px; } (futuro --space-4). As margens próprias de .quote-page__header .back-link (42 px na linha 1029 e 30 px no celular, linha 1553) têm mais especificidade e passam a valer; a altura desse topo é acertada na E074. src/pages/admin/AreaMarkerPage.tsx:114: className "text-link" → "back-link".
- Arquivos: src/styles.css; src/pages/admin/AreaMarkerPage.tsx
- Aceite: Em /montar-kit, uma página de ideia, /orcamento e marcar área, a 375, 1366 e 1920 px, a distância entre a base do link e o topo do rótulo é de no mínimo 16 px (hoje os dois ficam na mesma linha). `grep -c 'className="text-link" to="/admin/orcamentos"' src/pages/admin/AreaMarkerPage.tsx` dá 0 (hoje 1).
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e033"></a>

### E033 — Dar contraste aos momentos de relacionamento sobre a faixa azul

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O bloco foi pintado para fundo claro, mas fica sobre a faixa azul das datas salvas, com bordas, nomes e mensagens quase invisíveis.
- Usuário percebe: Quem cadastra aniversários e datas não enxerga o contorno dos botões, o nome na lista nem o aviso de erro.
- Evidência: src/components/relationship-moments.css:46, src/components/relationship-moments.css:62, src/components/relationship-moments.css:88, src/components/relationship-moments.css:98, src/components/relationship-moments.css:118, src/components/relationship-moments.css:136, src/components/relationship-moments.css:141, src/pages/commemorative.css:88 (Borda dos botões 1,27:1. Nome na lista 1,53:1. Mensagem de erro 1,10:1. Mensagem de sucesso 1,30:1. Origem 3,8:1)
- Mudança: src/components/relationship-moments.css: borda dos botões de ação e do link de WhatsApp (46 e 62) rgba(15, 32, 26, 0.2) → #c8cec9 (futuro --on-dark-muted, 3,70:1). Botões dentro do formulário claro (__form-actions) → #868a83 (futuro --line-control, 3,45:1). Item da lista (88-95): fundo rgba(255, 255, 255, 0.72) → var(--white) e cor var(--ink); data e origem → var(--muted). Erro (136-139): caixa com fundo #f8dcd9 (futuro --danger-bg) e texto var(--danger), 5,51:1. Aviso (141-144): caixa com fundo #dcf6e6 (futuro --success-bg) e texto var(--green-dark), 4,90:1. As duas caixas com padding 12px 16px e raio 12px (futuros --space-3, --space-4 e --radius-md). A janela do cadastro é a E125.
- Arquivos: src/components/relationship-moments.css
- Aceite: Medido em /datas-comemorativas com um momento salvo: borda dos botões ≥3:1 (hoje 1,27:1), nome na lista ≥4,5:1 (hoje 1,53:1), erro e aviso ≥4,5:1 (hoje 1,10:1 e 1,30:1).
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e034"></a>

### E034 — Aproximar mensagem e botão no produto com erro ou não encontrado

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A grade de 75vh espalha a mensagem e o botão conforme a altura da tela, então o vão vai de 15 a 132px, e a página fica sem título principal.
- Usuário percebe: Ao abrir um produto que saiu do ar, o botão de voltar ao catálogo fica sempre perto da mensagem.
- Evidência: src/styles.css:866, src/pages/ProductPage.tsx:193, src/pages/ProductPage.tsx:196, src/components/CatalogFeedback.tsx:72 (Vão entre a borda do cartão da mensagem e o botão: 32px a 375, 15px a 1366 e 132px a 1920. 0 h1 nos 2 estados)
- Mudança: 1) src/styles.css:866: .standalone-message { display: grid; place-items: center } → display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 24px (futuro --space-5). Manter min-height e padding. 2) src/components/CatalogFeedback.tsx: a mensagem recebe headingLevel?: 1 | 2, padrão 2, e a linha 72 usa a tag correspondente. 3) ProductPage.tsx:193 e 196: passar headingLevel={1}. 4) No CSS, todo seletor .catalog-message h2 passa a valer também para .catalog-message h1, para o texto não mudar de tamanho.
- Arquivos: src/styles.css; src/components/CatalogFeedback.tsx; src/pages/ProductPage.tsx
- Aceite: Em /produto/inexistente: 1 h1 na página (hoje 0) e 24px entre a borda de baixo de `.catalog-message` e o botão a 375, 1366 e 1920px (hoje 32, 15 e 132px).
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e035"></a>

### E035 — Tirar a linha das etapas de cima do texto no orçamento

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A linha que liga as etapas começa logo após o círculo e passa por cima do nome, que é transparente; no celular os círculos das seções ficam ovais.
- Usuário percebe: No topo do pedido de orçamento, os nomes das etapas aparecem riscados.
- Evidência: src/styles.css:1054, src/styles.css:1039, src/styles.css:1048, src/styles.css:1999, src/styles.css:1558, src/styles.css:1070, src/pages/QuotePage.tsx:863, tests/ui/etapas-do-orcamento-contraste.test.ts:18 (2 das 3 etapas riscadas a 1366 px. 2 círculos de seção ovais a 375 px)
- Mudança: src/styles.css: criar regra separada, sem editar as linhas 1039 a 1048, que tests/ui/etapas-do-orcamento-contraste.test.ts compara letra por letra: @media (min-width: 47.5625em) { .quote-steps li:not(:last-child) > .quote-steps__label { z-index: 1; padding-right: 8px; background: var(--blue); } } (8px, futuro --space-2), colocada depois da linha 1999. No celular a linha já passa acima do texto e não muda. Na linha 1070, .quote-section-heading > div > span: acrescentar flex: 0 0 auto, para o círculo de 43 px não encolher.
- Arquivos: src/styles.css
- Aceite: Em /orcamento a 1366 px, 0 nome de etapa cruzado pela linha (hoje 2). A 375 px, os círculos numerados das seções medem 43 × 43 px. `npx vitest run tests/ui/etapas-do-orcamento-contraste.test.ts` passa sem alterar o teste.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e036"></a>

### E036 — Tirar o botão de voltar ao topo de cima de outros controles

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O botão fixo do canto esquerdo cobre o começo de "Abrir o duelo lado a lado" na comparação e a mensagem de erro do formulário de orçamento no celular.
- Usuário percebe: A pessoa consegue ler e tocar no botão do duelo e na mensagem de erro.
- Evidência: src/styles.css:1024, src/styles.css:397, src/styles.css:425, src/components/BackToTop.tsx:30, src/components/Layout.tsx:383 (2 telas; em 1366px o botão (x 16 a 60, y 708 a 752) cobre 19px do link do duelo (x 41 a 198, y 707 a 737))
- Mudança: Em src/styles.css, depois da linha 1024, criar `body:has(.compare-tray) .back-to-top { display: none; }` e, dentro de `@media (max-width: 47.5em)`, `body:has(.quote-form) .back-to-top { display: none; }`. O arquivo já usa body:has na linha 1547. O botão continua igual nas outras telas.
- Arquivos: src/styles.css
- Aceite: Em /catalogo a 1366px, rolado e com 2 itens na comparação, há 0 `.back-to-top` visível (hoje 1). Em /orcamento a 375px, rolado, há 0. Em /datas-comemorativas rolado continua 1. `npx vitest run tests/scripts/areas-seguras-e-camadas.test.ts` passa.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e037"></a>

### E037 — Separar a barra e a busca de /catalogos das de /catalogo

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: As duas telas usam .catalog-toolbar e .catalog-search com desenhos diferentes no mesmo arquivo, e as regras de uma vazam para a outra.
- Usuário percebe: No catálogo, a barra acima dos produtos ganha uma caixa alta que empurra a lista para baixo, e o botão de busca fica com o canto errado.
- Evidência: src/styles.css:17, src/styles.css:19, src/styles.css:511, src/styles.css:544, src/pages/catalogs.css:35, src/pages/CatalogsPage.tsx:235, src/pages/CatalogPage.tsx:259, src/components/SearchAutocomplete.tsx:128 (2 classes com 2 desenhos cada. Barra de /catalogo com 153 px de altura a 1366 px)
- Mudança: Renomear só o lado de /catalogos. CatalogsPage.tsx:235-236: catalog-toolbar → library-toolbar e catalog-search → library-search. src/styles.css:17-22: mesmos nomes novos em todos os seletores, inclusive nos grupos das linhas 18 e 22, onde .catalog-theme-filter e os demais ficam. src/pages/catalogs.css:35-38: idem. Acrescentar .library-search:focus-within na linha 1391 e .library-search button:active na 2834. Não levar para .library-search as regras 511, 513, 1518-1519 e 1756: são de /catalogo, e a busca da biblioteca já tem a própria moldura na linha 19. As demais regras .catalog-search e .catalog-toolbar ficam só para /catalogo. No mesmo PR: tests/ui/estilos-legibilidade.test.ts:41-43 passa a ler .library-search button[type='button'], e e2e/smoke.spec.ts:451, que roda em /catalogos, usa .library-search. A linha 821 do smoke é de /catalogo e não muda.
- Arquivos: src/styles.css; src/pages/catalogs.css; src/pages/CatalogsPage.tsx; tests/ui/estilos-legibilidade.test.ts; e2e/smoke.spec.ts
- Aceite: `grep -cE 'className="catalog-(toolbar|search)"' src/pages/CatalogsPage.tsx` dá 0 (hoje 2). Em /catalogo a 1366 px, a barra não tem borda e mede no máximo 90 px (hoje 153), e o botão Buscar tem raio 0 12px 12px 0. Em /catalogos, busca e filtros ficam dentro da caixa a 375 e 1366 px.
- Impacto: A · Esforço: M · Risco: M
- Depende de: —
- Status: [ ]

<a id="e038"></a>

### E038 — Acabar com a rolagem lateral do admin no celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Formulários do admin usam a classe de paginação, que não quebra linha, e os cartões e o topo do detalhe não aceitam texto longo.
- Usuário percebe: Quem atende pelo celular precisa arrastar a tela para o lado para ver botões, e-mails e nomes.
- Evidência: src/pages/BackofficePage.tsx:134, src/pages/BackofficePage.tsx:147, src/pages/ContactBackofficePage.tsx:87, src/pages/BackofficePage.tsx:469, src/styles.css:2531, src/styles.css:2662, src/styles.css:2763, src/styles.css:2983 (3 telas passam de 375 px: 606 px em orçamentos, 529 px em contatos e 498 px no detalhe. Cartão com 463 px)
- Mudança: 1) Os 3 formulários (BackofficePage.tsx:134 e 147, ContactBackofficePage.tsx:87): className "customer-pagination" → "suppression-form", com cada par de label e input dentro de <div className="suppression-form__field">, como em BackofficeSuppressionLookup.tsx:166-186. O CSS já existe em styles.css:2983-3001. Os parágrafos de erro e de situação desses formulários recebem flex-basis: 100%. 2) styles.css:2763, .customer-data-actions: acrescentar flex-wrap: wrap e gap: 8px (futuro --space-2). 3) styles.css:2530, dt do cartão: flex: 0 0 auto e white-space: nowrap. 2531, dd: min-width: 0 e overflow-wrap: anywhere. 4) styles.css:2662, .customer-quote-grid: 1fr → minmax(0, 1fr). 5) Topo do detalhe (BackofficePage.tsx:469-472): .customer-dashboard-hero h1 e p com overflow-wrap: anywhere. Handlers e textos não mudam. A confirmação de Limpar fila é a E126.
- Arquivos: src/pages/BackofficePage.tsx; src/pages/ContactBackofficePage.tsx; src/styles.css
- Aceite: `grep -c '<form className="customer-pagination"'` dá 0 em src/pages/BackofficePage.tsx (hoje 2) e 0 em src/pages/ContactBackofficePage.tsx (hoje 1). A 375 px, document.documentElement.scrollWidth é 375 nas 3 telas (hoje 606, 529 e 498).
- Impacto: A · Esforço: M · Risco: B
- Depende de: —
- Status: [ ]

<a id="e039"></a>

### E039 — Dar borda, fundo e cor de ação às perguntas do quiz

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O quiz.css usa quatro variáveis --color-* que não existem, então bordas, fundos, barra de progresso e botão principal ficam sem cor.
- Usuário percebe: No quiz, as respostas parecem texto solto, não dá para ver qual foi escolhida e o botão de continuar some.
- Evidência: src/pages/quiz.css:13, src/pages/quiz.css:24, src/pages/quiz.css:40, src/pages/quiz.css:46, src/pages/quiz.css:52, src/pages/quiz.css:64, src/pages/quiz.css:69, src/pages/quiz.css:102 (25 usos em 20 linhas: --color-border 10, --color-accent 7, --color-surface 5, --color-surface-muted 3)
- Mudança: src/pages/quiz.css. --color-border → #868a83 (futuro --line-control) em botões e campos (13, 40, 52, 61, 104, 114, 119) e → var(--line) na barra e nas molduras (23, 84, 108). --color-surface → var(--white) (41, 52, 62, 84, 114). --color-surface-muted → var(--paper-deep) (91, 94, 128). --color-accent: preenchimento da barra (24) → var(--green); resposta escolhida (46 e 64) → var(--ink), na borda e na sombra interna; botão principal (69 e 102) → var(--green), e nas mesmas duas linhas color: #fff → var(--ink). Nada muda na ordem das perguntas nem nas respostas.
- Arquivos: src/pages/quiz.css
- Aceite: `grep -c 'var(--color-' src/pages/quiz.css` dá 0 (hoje 20 linhas). No quiz a 375 px, cada resposta tem borda de 1px rgb(134, 138, 131), a escolhida tem borda rgb(17, 20, 16) e o botão principal tem fundo rgb(43, 232, 115).
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

## Onda 2 · Fundação

<a id="e040"></a>

### E040 — Criar os tokens de texto e de peso

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Não existe token de tamanho, altura de linha, peso ou espaçamento de letra, e cada tela escreve o seu.
- Usuário percebe: Títulos e textos do mesmo tipo têm tamanhos diferentes de uma página para outra.
- Evidência: src/styles.css:95, src/styles.css:1660, src/styles.css:173, src/styles.css:323, src/styles.css:1750, src/styles/README.md:6 (0 token de texto. 233 valores distintos em 939 usos de font-size; 6,9% já batem com a escala) · NÃO VERIFICADO VISUALMENTE
- Mudança: Só definição, no :root da linha 1660 de src/styles.css, uma variável por linha. Cada papel tem quatro: --text-x, --text-x-line, --text-x-weight e --text-x-tracking. Valores (tamanho / linha / peso / letra): display clamp(2.5rem, 5vw, 4.5rem) / 1.05 / 700 / -0.04em; title-1 clamp(2rem, 3.5vw, 3.25rem) / 1.1 / 700 / -0.03em; title-2 clamp(1.75rem, 2.6vw, 2.5rem) / 1.15 / 700 / -0.03em; page 1.5rem / 1.2 / 700 / -0.02em; section 1.125rem / 1.3 / 700 / -0.01em; body-lg 1rem / 1.6 / 400 / 0; body 0.875rem / 1.5 / 400 / 0; caption 0.75rem / 1.4 / 500 / 0. Pesos: --weight-regular 400, --weight-medium 500, --weight-semibold 600, --weight-bold 700. Acrescentar a tabela de papéis em src/styles/README.md. Nenhuma regra troca de valor aqui; as telas migram nas ondas seguintes.
- Arquivos: src/styles.css; src/styles/README.md
- Aceite: `grep -cE "^ *--text-(display|title-1|title-2|page|section|body-lg|body|caption)(-line|-weight|-tracking)?:" src/styles.css` dá 32 (hoje 0). `grep -cE "^ *--weight-(regular|medium|semibold|bold):" src/styles.css` dá 4 (hoje 0). Capturas de / e /catalogo iguais.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e041"></a>

### E041 — Criar a escala de espaço

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Não existe token de espaço, e margens, vãos e preenchimentos usam 107 valores diferentes.
- Usuário percebe: Blocos parecidos ficam mais apertados numa tela e mais soltos em outra.
- Evidência: src/styles.css:1660, src/styles.css:171, src/styles.css:173, src/styles.css:599, src/styles.css:866, src/styles/README.md:6 (0 token. 107 valores distintos em 2.332 usos; 755 de 2.149 valores fixos (35%) já estão na escala) · NÃO VERIFICADO VISUALMENTE
- Mudança: Só definição, no :root da linha 1660 de src/styles.css, uma por linha: --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-5: 24px; --space-6: 32px; --space-7: 48px; --space-8: 64px. Acrescentar a tabela em src/styles/README.md, com a regra: valor novo de margin, gap ou padding usa um destes tokens. Nenhuma regra troca de valor aqui.
- Arquivos: src/styles.css; src/styles/README.md
- Aceite: `grep -cE "^ *--space-[1-8]:" src/styles.css` dá 8 (hoje 0). Capturas de / e /catalogo iguais.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e042"></a>

### E042 — Criar os tokens de raio, sombra dura e borda

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Raio tem só dois tokens, e a sombra dura e a borda de campo, que são marca do site, estão escritas à mão.
- Usuário percebe: Cartões, campos e botões têm cantos, sombras e contornos diferentes na mesma tela.
- Evidência: src/styles.css:599, src/styles.css:1679, src/styles.css:1680, src/styles.css:1712, src/styles.css:552, src/styles.css:771, src/styles.css:1155, tests/ui/estilos-legibilidade.test.ts:64 (54 raios em 463 usos. 68 sombras em 127 usos. #868a83 cru em 8 linhas. Bordas de 1,5 px em 54 lugares e de 2 px em 82) · NÃO VERIFICADO VISUALMENTE
- Mudança: No :root da linha 1660 de src/styles.css, uma por linha: --radius-sm: 8px; --radius-md: 12px; --radius-full: 999px (manter --radius: 18px); --shadow-hard-sm: 4px 4px 0 var(--ink); --shadow-hard: 6px 6px 0 var(--blue) (manter --shadow-lg); --line-control: #868a83; --border-brand: 2px solid var(--ink). Linha 599: var(--radius-lg) → var(--radius), e apagar --radius-lg (1680). Trocar #868a83 → var(--line-control) nas linhas 48, 552, 747, 771, 921, 1155, 2093 e 2408 e nos pontos deixados pelas E030, E033 e E039; listar com `grep -rn --include=*.css "#868a83" src`. Trocar 6px 6px 0 var(--blue) em .customer-confirmation e .product-share → var(--shadow-hard). No mesmo PR, tests/ui/estilos-legibilidade.test.ts:64 passa a exigir a definição --line-control: #868a83.
- Arquivos: src/styles.css; src/pages/quiz.css; src/components/relationship-moments.css; tests/ui/estilos-legibilidade.test.ts
- Aceite: `grep -rn --include=*.css "#868a83" src | wc -l` dá 1, só a definição (hoje 8). `grep -c "radius-lg" src/styles.css` dá 0 (hoje 2). `grep -cE "^ *--(radius-sm|radius-md|radius-full|shadow-hard-sm|shadow-hard|line-control|border-brand):" src/styles.css` dá 7 (hoje 0).
- Impacto: M · Esforço: P · Risco: B
- Depende de: E030, E033, E039
- Status: [ ]

<a id="e043"></a>

### E043 — Criar os tokens de status, de ação e de texto sobre escuro

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Só --danger existe; sucesso, alerta, informação e texto claro sobre fundo escuro usam dezenas de cores soltas.
- Usuário percebe: Um aviso de sucesso tem um verde na conta e outro no orçamento, e cada linha do rodapé tem um cinza.
- Evidência: src/styles.css:104, src/styles.css:1117, src/styles.css:1220, src/styles.css:2520, src/styles.css:2536, src/styles.css:411, src/styles.css:1376, src/pages/idea.css:3 (1 token de status para 4 famílias. Mais de 45 cores cruas de status e cerca de 30 tons claros de texto) · NÃO VERIFICADO VISUALMENTE
- Mudança: No :root da linha 1660 de src/styles.css, uma por linha: --success: #00783b; --success-bg: #dcf6e6; --warning: #75300e; --warning-bg: #fff3d8; --danger-bg: #f8dcd9; --info: #2435dc; --info-bg: #e9e7ff; --success-on-dark: #8df6b8; --on-dark: #fffef8; --on-dark-muted: #c8cec9; --action: var(--green); --on-action: var(--ink). Trocar pelos tokens os literais iguais que as E030 e E033 deixaram em my-magazines.css, my-kits.css, mockup-gallery.css, brand-kit-card.css e relationship-moments.css (#dcf6e6, #f8dcd9 e #c8cec9). Documentar em src/styles/README.md: sobre --blue, texto pequeno usa sempre --on-dark, porque --on-dark-muted dá 3,46:1. Os status crus das demais telas são a E054.
- Arquivos: src/styles.css; src/styles/README.md; src/components/account/my-magazines.css; src/components/account/my-kits.css; src/components/account/mockup-gallery.css; src/components/brand/brand-kit-card.css; src/components/relationship-moments.css
- Aceite: `grep -cE "^ *--(success|success-bg|warning|warning-bg|danger-bg|info|info-bg|success-on-dark|on-dark|on-dark-muted|action|on-action):" src/styles.css` dá 12 (hoje 0). Cada par de texto e fundo dá no mínimo 4,5:1 (sucesso 4,90:1, perigo 5,51:1). Nenhuma tela muda.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E030, E033
- Status: [ ]

<a id="e044"></a>

### E044 — Criar os tokens de controle, largura e movimento

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Altura de botão e campo, largura de leitura e tempo de animação não têm token e variam de regra para regra.
- Usuário percebe: Botões lado a lado têm alturas diferentes e alguns textos ficam largos demais para ler.
- Evidência: src/styles.css:188, src/styles.css:205, src/styles.css:169, src/styles.css:872, src/styles.css:2125, src/styles/README.md:6 (44 px em 57 usos, ao lado de 32, 34, 40, 42, 46, 48, 50 e 52. 78 larguras máximas em 181 usos. 26 durações. 6 curvas em 69 usos) · NÃO VERIFICADO VISUALMENTE
- Mudança: Só definição, no :root da linha 1660 de src/styles.css, uma por linha: --control-sm: 36px; --control-md: 44px; --control-lg: 52px; --width-form: 720px; --width-text: 68ch; --duration: 180ms; --duration-slow: 240ms; --ease-standard: ease; --opacity-disabled: 0.6. A largura da página continua na classe .container (1440px, linha 169), sem token novo. Documentar em src/styles/README.md quando usar cada altura; --control-sm só em controle secundário de mesa, nunca em toque principal. Nenhuma regra troca de valor aqui.
- Arquivos: src/styles.css; src/styles/README.md
- Aceite: `grep -cE "^ *--(control-(sm|md|lg)|width-(form|text)|duration|duration-slow|ease-standard|opacity-disabled):" src/styles.css` dá 9 (hoje 0). Capturas de / e /catalogo iguais.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e045"></a>

### E045 — Unir os dois blocos :root e corrigir o comentário

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Os tokens estão em dois :root, e o comentário diz que só o segundo define cor, mas --danger está no primeiro.
- Usuário percebe: A tela não muda; o ajuste evita que uma correção futura seja feita no lugar errado.
- Evidência: src/styles.css:95, src/styles.css:98, src/styles.css:104, src/styles.css:1660, src/styles.css:1483, tests/ui/tokens-e-botoes-unicos.test.ts:21 (2 blocos de tokens e 1 cor fora do bloco declarado) · NÃO VERIFICADO VISUALMENTE
- Mudança: Mover todas as declarações do :root da linha 1660 para o :root da linha 95 de src/styles.css, agrupadas em cor, texto, espaço, forma, controle, movimento e camada, e apagar o segundo bloco. Manter os nomes e valores, inclusive --focus-ring e --focus-halo, e a troca de --header-height no celular (1483). Trocar o comentário da linha 98 por: tokens do site, bloco único. Manter o comentário "/* Gen Z marketing direction" onde está, agora acima da regra .site-shell; ele marca o início da camada nova para as E046 e E047. No mesmo PR, tests/ui/tokens-e-botoes-unicos.test.ts ganha uma asserção de que /^:root \{/gm aparece uma vez; o teste atual continua aceitando só --header-height repetido.
- Arquivos: src/styles.css; tests/ui/tokens-e-botoes-unicos.test.ts
- Aceite: `grep -cE "^:root" src/styles.css` dá 1 (hoje 2). `npx vitest run tests/ui/tokens-e-botoes-unicos.test.ts tests/ui/anel-de-foco-unico.test.ts tests/ui/altura-do-cabecalho.test.ts` passa. Capturas de /, /catalogo e /orcamento iguais.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E040, E041, E042, E043, E044
- Status: [ ]

<a id="e046"></a>

### E046 — Apagar as declarações da base que a camada nova anula

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: A camada a partir da linha 1659 repete seletores da base com outros valores, e os antigos nunca valem.
- Usuário percebe: A tela não muda; o ajuste evita que alguém altere um valor e nada aconteça.
- Evidência: src/styles.css:173, src/styles.css:1698, src/styles.css:182, src/styles.css:1708, src/styles.css:323, src/styles.css:1750, src/styles.css:507, src/styles.css:1974 (114 declarações da base sem efeito, fora de media e sem contar .button: 108 anuladas por inteiro, em 53 regras, e 6 em que só um seletor do grupo é anulado) · NÃO VERIFICADO VISUALMENTE
- Mudança: Uma declaração está morta quando o mesmo seletor e a mesma propriedade voltam a aparecer depois do comentário "/* Gen Z". Apagar só a declaração antiga; a nova fica onde está, para a ordem das regras não mudar. Exemplo: em .section-kicker (173), apagar gap, margin-bottom, color, font-size e letter-spacing, que a 1698 redefine. Regra que ficar vazia sai inteira. Nos 6 casos de grupo (linhas 23, 342, 348, 432 e 1328), separar o seletor morto do grupo. A E045 vem antes e junta os blocos :root. Conferir que o comentário "/* Gen Z" continua logo acima da regra `.site-shell { --focus-ring-color` e, se ele tiver subido com o :root, recolocar ali. Sem isso o script do aceite dá 0 sem nada ter sido apagado. Para listar cada linha, usar o script do aceite e imprimir x[0], x[2] e d.prop. Não mexer em seletor com .button (E103) nem nas media (E047). A regra .final-cta continua com duas definições, como exige tests/ui/tokens-e-botoes-unicos.test.ts.
- Arquivos: src/styles.css
- Aceite: Na raiz do projeto: node -e "const c=require('fs').readFileSync('src/styles.css','utf8'),G=c.slice(0,c.indexOf('/* Gen Z')).split('\n').length,b={},r=[0,0];require('postcss').parse(c).walkDecls(d=>{const p=d.parent;if(p.type=='rule'&&p.parent.name!='keyframes')for(const s of p.selectors)(b[s+d.prop+!!d.important]??=[]).push([d.source.start.line,p.parent.params||'',s,d])});const v=new Set;for(const k in b)for(const x of b[k])if(x[0]<G&&!/\.button/.test(x[3].parent.selector)&&b[k].some(y=>y[0]>=G&&(!y[1]||y[1]==x[1]))&&!v.has(x[3])){v.add(x[3]);r[x[1]?1:0]++}console.log(r)" imprime 0 no primeiro número (hoje [ 114, 24 ]). Capturas de /, /catalogo e /orcamento a 375 e 1366 px idênticas. `npx vitest run tests/ui tests/scripts` passa.
- Impacto: M · Esforço: G · Risco: M
- Depende de: E037, E045
- Status: [ ]

<a id="e047"></a>

### E047 — Apagar as regras de celular que não têm efeito no styles.css

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Medias escritas antes da camada nova são anuladas por ela, então os ajustes de celular dessas linhas não valem.
- Usuário percebe: A tela não muda agora; os próximos ajustes de celular passam a funcionar de primeira.
- Evidência: src/styles.css:1397, src/styles.css:1465, src/styles.css:1495, src/styles.css:1499, src/styles.css:1513, src/styles.css:1550, src/styles.css:1600, src/styles.css:2968 (20 declarações sem efeito a apagar: 18 anuladas por regra base posterior e 2 repetidas na mesma media mais abaixo (1485 e a opacity da 1496). Outras 4 sem efeito ficam, porque testes as exigem) · NÃO VERIFICADO VISUALMENTE
- Mudança: Apagar em src/styles.css, dentro das medias anteriores ao comentário "/* Gen Z": só min-height em .hero (1465), mantendo align-items: flex-end, que ainda vale entre 761 e 980 px; .hero__media img, .hero__veil e .hero__content (1466-1468); .section (1485); .hero, .hero__media img (as duas propriedades), .hero__veil, .hero__content, .hero h1 e .hero__lead (1495-1500); só border-radius em .hero-search button (1503); .occasion-grid article (1511); só min-height e padding em .process-list > li (1513); só gap em .category-grid (1600); só min-height em .category-card (1601); só font-size em .category-card__label (1604). Na 1550, tirar só .filter-search input do grupo: a regra 2968-2971 já dá 16 px ao campo. Ficam 4 declarações sem efeito, porque testes exigem que existam e fazê-las valer muda a tela: .utility-bar__inner > span (1397), cobrada por tests/ui/vocabulario-navegacao.test.ts:99, e as 3 da media de celular deitado (1592-1593), cobradas por tests/scripts/areas-seguras-e-camadas.test.ts.
- Arquivos: src/styles.css
- Aceite: `grep -cE '^  \.(hero \{ min-height: 7[12]0px|hero__media img \{ object-position: 6[17]%|hero__veil \{ background: (linear-gradient\(90deg|rgb\()|hero__content \{ padding-block: (65|54)px|section \{ padding-block: 74px|hero h1 \{ font-size: clamp\(3\.4rem|hero__lead \{ max-width: 590px|occasion-grid article \{ min-height: 205px)' src/styles.css` devolve 0 (hoje 12). Capturas de / a 375, 560, 768 e 900 px idênticas. `npx vitest run tests/scripts/campo-sem-zoom.test.ts tests/scripts/areas-seguras-e-camadas.test.ts tests/ui/vocabulario-navegacao.test.ts` passa.
- Impacto: M · Esforço: P · Risco: M
- Depende de: —
- Status: [ ]

<a id="e048"></a>

### E048 — Usar a escala de camadas e um só fundo escurecido nas janelas

- Onda: 2 Fundação
- Tipo: Correção
- Problema: Cinco regras globais escrevem z-index à mão, até 9999, e cada janela escurece a página com um tom próprio.
- Usuário percebe: Uma janela pode cobrir um aviso ou ficar atrás de outra, e cada uma escurece a tela de um jeito.
- Evidência: src/components/approval-presentation.css:6, src/components/feed/feed.css:426, src/components/feed/feed.css:430, src/components/relationship-moments.css:156, src/styles.css:3023, src/styles.css:2306, src/styles.css:2145, src/styles.css:2715 (5 z-index globais crus (9999, 130, 80, 60 e 12) e 10 fundos de janela em 8 tons diferentes) · NÃO VERIFICADO VISUALMENTE
- Mudança: Camadas: approval-presentation.css:6, 9999 → var(--z-overlay-nested), abaixo de --z-notice, que deve ficar sempre visível. feed.css:426, 130 → var(--z-overlay-nested), que continua acima do painel de seleção. relationship-moments.css:156, 60 → var(--z-dialog). styles.css:3023, 80 → var(--z-dialog). styles.css:2306, 12 → var(--z-suggestions). feed.css:206, var(--z-fab, 45) → var(--z-fab). Os z-index de -2 a 4 são locais e ficam. Fundo: criar --backdrop: rgb(15 17 16 / 0.62) no :root e usar em feed.css:430, relationship-moments.css:160, saved-selections.css:33 e styles.css:272, 870, 1006, 2145, 2613, 2715 e 3043, mantendo os desfoques. Não aplicar em approval-presentation.css, que é tela cheia, nem em .product-image-dialog::backdrop (677), que é a ampliação da foto. Acrescentar --backdrop em src/styles/README.md.
- Arquivos: src/styles.css; src/styles/README.md; src/components/approval-presentation.css; src/components/feed/feed.css; src/components/relationship-moments.css; src/components/saved-selections.css
- Aceite: `grep -rnE --include=*.css "z-index: *[0-9]{2,}" src | wc -l` dá 0 (hoje 5). `grep -rn --include=*.css "var(--backdrop)" src | wc -l` dá 10 (hoje 0). Com o painel de seleção aberto no feed, a folha do motivo continua por cima. `npx vitest run tests/scripts` passa.
- Impacto: M · Esforço: P · Risco: M
- Depende de: E045
- Status: [ ]

<a id="e049"></a>

### E049 — Unificar azul, coral, verde e roxo soltos com as cores da marca

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Datas, momentos, feed e faixas de topo usam variantes cruas das cores da marca em vez dos tokens.
- Usuário percebe: O azul, o coral e o verde da página de datas são um pouco diferentes dos do resto do site.
- Evidência: src/pages/commemorative.css:58, src/pages/commemorative.css:60, src/pages/commemorative.css:23, src/pages/home.css:15, src/styles.css:2698, src/styles.css:2872, src/pages/approval.css:2, src/styles.css:2234 (#4844ff 9 vezes, #ff8d80 7, verdes soltos 12 (4 no feed, que saem na E029), #252195 2, #552080 2, #35105f 1 e #32164f 1)
- Mudança: Listar com o grep do aceite. #4844ff → var(--blue), inclusive no comentário de relationship-moments.css:24, onde vira o nome do token. #ff8d80 → var(--coral), menos no número da folha de trás (commemorative.css:23) → var(--on-dark), porque coral sobre o azul dá 2,11:1. Como o texto branco sobre coral dá 2,60:1, criar .commemorative-card--cultura .commemorative-card__date, .occasion-detail--cultura .occasion-detail__date { color: var(--ink); } (7,08:1). #16dc68 → var(--green). rgb(0 200 83 / 0.2) → color-mix(in srgb, var(--green) 20%, transparent) em 209 e 749, e 30% na 2872. #0e7540 → var(--green-dark). #252195 → var(--blue-dark) em approval.css:2 e sharedselection.css:1. Criar --purple-dark: #32164f no :root e usar em .footer-social (1401), na ponta escura do degradê (#35105f, 2234) e nos dois #552080 do preenchimento automático (2266 e 2915). Ficam como estão #4f167c e #68239a do degradê, #31164d do topo de datas e #7b39b2 da ocasião sazonal.
- Arquivos: src/styles.css; src/pages/commemorative.css; src/pages/home.css; src/pages/approval.css; src/pages/sharedselection.css; src/components/relationship-moments.css
- Aceite: `grep -rniE --include=*.css "#4844ff|#ff8d80|#00c853|0 200 83|#16dc68|#0e7540|#252195|#552080|#35105f" src | wc -l` dá 0 (hoje 32 linhas). `grep -rn --include=*.css "#32164f" src | wc -l` dá 1, só a definição. Data dos cartões de cultura e número da folha de trás com no mínimo 4,5:1.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E029, E043, E045
- Status: [ ]

<a id="e050"></a>

### E050 — Trocar os cinzas de texto soltos pelos tokens de texto

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Textos de apoio usam mais de 12 cinzas escuros e cerca de 30 cinzas claros quase iguais, todos fora dos tokens.
- Usuário percebe: Descrições do mesmo tipo têm tons diferentes, e no rodapé a cor muda de linha para linha.
- Evidência: src/styles.css:789, src/styles.css:803, src/components/saved-selections.css:9, src/pages/kit-builder.css:103, src/styles.css:406, src/styles.css:1376, src/styles.css:1424, src/pages/commemorative.css:91 (28 linhas com cinza escuro (#505752 7 vezes, #343646 5, #454a47 4) e 26 com cinza claro. #b6bbb7 aparece em 3.453 textos medidos)
- Mudança: Listar com os dois greps do aceite e converter. Escuros: de #333 a #3f4540, que inclui #343646, #343a35, #3c4740 e #3d443f → var(--ink-soft). De #435048 a #6b6b6b, que inclui #454a46, #454a47, #4c534f, #505651 e #505752 → var(--muted). Claros sobre preto ou roxo: mais claros que #e0e0e0 (#e4e2db, #f2f4f1) → var(--on-dark); os demais → var(--on-dark-muted). Exceção obrigatória: sobre fundo azul usar sempre var(--on-dark), porque --on-dark-muted dá 3,46:1. Isso vale para commemorative.css:91, 98 e 100 e para styles.css:509. Só a propriedade color muda; bordas e fundos cinza ficam para as E051 e E053, e textos de status para a E054.
- Arquivos: src/styles.css; src/components/saved-selections.css; src/components/feed/feed.css; src/pages/duel.css; src/pages/customer-quote.css; src/pages/kit-builder.css; src/pages/idea.css; src/pages/trends.css; src/pages/contact.css; src/pages/commemorative.css
- Aceite: `grep -rnEi --include=*.css "color: *#(505752|343646|454a46|454a47|3f4540|3c4740|4c534f|505651|435048|343a35|3d443f)" src | wc -l` dá 0 (hoje 28). `grep -rnEi --include=*.css "color: *#(f2f4f1|e4e2db|c8cec9|edeaff|afb4b0|b6bbb7|8a908b|9ca29d|bfc4c0|bbc0bc|aeb4b0|c3c8c4|cbd0cc|d4d8d4)" src | wc -l` dá 0 (hoje 26). Texto da faixa de datas salvas com no mínimo 4,5:1.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E043
- Status: [ ]

<a id="e051"></a>

### E051 — Escurecer a borda de botões e filtros contornados

- Onda: 2 Fundação
- Tipo: Correção
- Problema: Botões contornados, filtros e chips usam cinzas claros soltos na borda, com contraste de 1,49 a 2,40 para 1, abaixo do mínimo de 3 para 1.
- Usuário percebe: A pessoa não percebe onde começa e termina o botão, principalmente em tela com brilho baixo.
- Evidência: src/styles.css:23, src/styles.css:213, src/styles.css:291, src/styles.css:2125, src/styles.css:2137, src/styles.css:2355, src/pages/commemorative.css:50, src/pages/commemorative.css:74 (8 regras em src/styles.css e 3 em src/pages/commemorative.css; só em /datas são 45 controles (33 favoritos e 12 meses))
- Mudança: Trocar só a cor da borda, sem mexer em espessura, raio ou estado ativo. Em src/styles.css: `.catalog-theme-filter button, .dates-audiences button, .profile-filter button` de #aba99f para var(--line-control); `.button--outline` e `.button--secondary` de #a9aaa4 para var(--line-control); `.color-filter button` e `.boolean-filter label` de #c8c8c2 para var(--line-control); `.brief-finder__progress button` de #aeb2ad para var(--line-control); `.brief-finder__options > button` de #b9bcb6 para var(--line-control). A oitava ocorrência, `.bf-grid article`, é cartão e não botão: de #b9bcb6 para var(--line). Em src/pages/commemorative.css, as três bordas #aaa69c (linhas 50, 52 e 74) passam para var(--line-control). Os campos de formulário ficam na E052.
- Arquivos: src/styles.css, src/pages/commemorative.css
- Aceite: `grep -cEi "#(a9aaa4|aba99f|c8c8c2|aeb2ad|b9bcb6)" src/styles.css` devolve 0 (hoje 8) e `grep -c "#aaa69c" src/pages/commemorative.css` devolve 0 (hoje 3). No navegador, a borda dos botões citados tem contraste de 3 para 1 ou mais com o fundo.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E042
- Status: [ ]

<a id="e052"></a>

### E052 — Dar a mesma borda visível a todos os campos de formulário

- Onda: 2 Fundação
- Tipo: Correção
- Problema: Campos de texto, seleções e a busca da página 404 usam bordas de 1,32 a 2,11 para 1, diferentes da borda dos campos do orçamento.
- Usuário percebe: Em várias telas o campo parece um texto solto e a pessoa não vê onde digitar.
- Evidência: src/styles.css:971, src/styles.css:986, src/styles.css:1269, src/styles.css:3124, src/pages/kit-builder.css:42, src/pages/kit-builder.css:139, src/pages/idea.css:102, src/pages/approval.css:28 (15 regras de campo com borda fraca e mais a busca da 404, em 9 arquivos)
- Mudança: Trocar a borda para `1px solid var(--line-control)` nestes seletores. src/styles.css: `.drawer-item__decision select, .quote-item__decision select`, `.quote-reason__chip`, `.quote-reason__text input`, `.cnpj-field__button`. src/pages/kit-builder.css: `.kit-builder__box select, .kit-builder__message textarea`, `.kit-builder__identity input`, `.kit-slot__controls input`, `.kit-prompt__row textarea`, `.kit-identity__campos input`. src/components/brand/brand-kit-account.css: `.brand-account__save input`. src/components/account/my-magazines.css: `.my-magazines__save select` e `input`. src/pages/approval.css: `.approval__builder input`. src/components/approval/approve-actions.css: `.approve-actions__adjust textarea`. src/pages/swipe.css: `.swipe-team__input`. src/pages/idea.css: `.idea-ai__bands input`. Manter a borda de chip selecionado e a borda de erro. Na 404, `.not-found__search` ganha `background: var(--white)`, `border: 1px solid var(--line-control)`, `padding-right: 0` (hoje 6px) e `margin-bottom: var(--space-5)`. A altura dos campos fica na E100.
- Arquivos: src/styles.css, src/pages/kit-builder.css, src/pages/approval.css, src/pages/swipe.css, src/pages/idea.css, src/components/brand/brand-kit-account.css, src/components/account/my-magazines.css, src/components/approval/approve-actions.css
- Aceite: `grep -cE "(select|textarea|input).*border: 1(\.5)?px solid (#aaa89f|#b9b5a8|#d9d5c8|var\(--line[,)])" src/pages/kit-builder.css src/pages/approval.css src/pages/idea.css` devolve 0 nos três arquivos (hoje 5, 1 e 1). No navegador, a borda dos campos em /orcamento, /montar-kit, /minha-conta e na busca da 404 mede rgb(134, 138, 131).
- Impacto: A · Esforço: M · Risco: B
- Depende de: E041, E042
- Status: [ ]

<a id="e053"></a>

### E053 — Trocar fundos claros, divisórias e branco puro pelos tokens

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Fundos creme, linhas divisórias e branco puro estão escritos em dezenas de códigos de cor quase iguais, fora dos tokens da marca.
- Usuário percebe: Os blocos têm tons de creme que não combinam entre si, e a página parece montada em pedaços.
- Evidência: src/styles.css:49, src/styles.css:1289, src/styles.css:3010, src/styles.css:3023, src/styles.css:3049, src/pages/commemorative.css:17, src/pages/commemorative.css:79, src/components/saved-selections.css:10 (30 usos dos 10 cremes mais repetidos, 12 divisórias e 139 usos de #fff em fundo ou texto) · NÃO VERIFICADO VISUALMENTE
- Mudança: Aplicar três regras de conversão, sem tocar em src/components/magazine/magazine.css, src/pages/approval-print.css, no fundo do QR em src/components/kit/present-qr.css e no bloco @media print de src/styles.css (2783 em diante, com 3 usos de #fff em 2789, 2791 e 2795): papel impresso continua branco puro. 1) Fundos: #fffdf7 e #fbfaf6 para var(--white); #f8f7f2, #f7f6f1, #f4f2ec, #f4f1e8, #f1efe8 e #f0eee7 para var(--paper); #eeece5 e #e4e1d5 para var(--paper-deep). 2) Divisórias: bordas #d8d4ca, #d8d3c7, #d8d3ca, #cbc9c1, #d0cdc4 e #dcdad2 para var(--line). A borda #d9d5c8 de src/components/social/sectorDemand.css também vira var(--line); a de `.idea-ai__bands input` é campo e fica na E052. 3) Branco: `background: #fff` para var(--white) e `color: #fff` para var(--on-dark). Os três comandos do aceite listam todos os pontos. No mesmo PR, atualizar tests/ui/etapas-do-orcamento-contraste.test.ts: ele exige o texto literal `color: #fff` nas regras `.quote-steps` e passa a exigir `color: var(--on-dark)`. O contraste sobre o azul fica em 5,48 para 1.
- Arquivos: src/styles.css, src/pages/*.css, src/components/**/*.css, tests/ui/etapas-do-orcamento-contraste.test.ts
- Aceite: `grep -rnoEi --include=*.css --exclude=magazine.css --exclude=approval-print.css "#(f8f7f2|eeece5|f0eee7|e4e1d5|fffdf7|f1efe8|f7f6f1|fbfaf6|f4f2ec|f4f1e8)" src | wc -l` devolve 0 (hoje 30). `grep -rnoEi --include=*.css "border[^;]*#(d8d4ca|d8d3c7|d8d3ca|cbc9c1|d0cdc4|dcdad2)" src | wc -l` devolve 0 (hoje 12). `grep -rnoEi --include=*.css --exclude=present-qr.css --exclude=approval-print.css "(background(-color)?|[^-]color): *#fff\b" src | wc -l` devolve 7: 4 de magazine.css e 3 da impressão em styles.css (hoje 139). O teste de contraste das etapas passa.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E043
- Status: [ ]

<a id="e054"></a>

### E054 — Usar um só verde, âmbar, vermelho e azul nas mensagens de status

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Sucesso, aviso, erro e informação aparecem em dezenas de tons diferentes, conforme a tela.
- Usuário percebe: O mesmo tipo de aviso muda de cor de uma tela para outra, e a pessoa demora a saber se deu certo ou errado.
- Evidência: src/styles.css:1117, src/styles.css:1185, src/styles.css:1220, src/styles.css:2520, src/styles.css:2536, src/styles.css:2592, src/pages/idea.css:69, src/components/relationship-moments.css:77 (65 cores soltas de status: 13 de sucesso, 16 de aviso, 26 de erro e 10 de informação) · NÃO VERIFICADO VISUALMENTE
- Mudança: Converter pela função da mensagem, trocando texto e fundo juntos. Sucesso (`.customer-item-priority`, `.briefing-assets__progress small`, `.customer-auth-message`, `.customer-status--ready`, `.is-success`, `.customer-data-note`, `.suppression-tag--ok`): texto var(--success) e fundo var(--success-bg). Aviso (`.quote-item__unavailable`, `.customer-item-priority.is-alternative`, `.field-hint`, `.briefing-assets__warning`, `.customer-status--progress`, `.customer-quote-card__wait.is-warning` e `.is-late`, `.customer-proposal-expired`, `.suppression-tag--warn`, ícones de aviso de approval.css e sharedselection.css): var(--warning) e var(--warning-bg). Erro (`.submit-error`, `.is-error`, `.customer-results-state--error`, `.customer-proposal-error`, `.customer-data-error`, `.suppression-tag--bad`, `.product-share__error`, `.idea-ai__error`, `.idea-ai__counter[data-over]`, `.approval__builder-error`, `.approve-actions__error`, `.saved-selections__message--error`, `.kit-builder-summary__error`, relationship-moments): var(--danger) e var(--danger-bg), com a barra lateral #d45425 em var(--danger). Informação (`.quote-form__account-hint`, `.quote-item__kit`, `.briefing-assets`, `.privacy-check--optional`, `.customer-status--new`, `.customer-quote-card__wait.is-ok`): var(--info) e var(--info-bg), com borda var(--line). O tom #75300e vira var(--warning) em `.is-late` e var(--danger) nas três mensagens `.is-error`. O verde claro #8df6b8 usado como texto em fundo escuro vira var(--success-on-dark). O --red de kits e revistas é da E030.
- Arquivos: src/styles.css, src/pages/idea.css, src/pages/approval.css, src/pages/sharedselection.css, src/pages/kit-builder.css, src/components/relationship-moments.css, src/components/saved-selections.css, src/components/approval/approve-actions.css
- Aceite: Quatro buscas com `grep -rnoEi --include=*.css "#(LISTA)\b" src | wc -l` devolvem 0. Sucesso, LISTA = 17613a|153c26|ddf7e5|d8f5e3|173e2a|174a29|d9f7df (hoje 13). Aviso = 973b16|8a5a00|a25d00|704000|644600|6b4a00|6b3d05|6c4010|fff0b9|fff0b8|fff0cc|fff0c2|fff2d9|ffe4d6 (hoje 16). Erro = b3261e|a2231d|a3251c|a4161a|a33322|812017|7f1d1d|b91c1c|6c1813|7b1e17|7d221c|721f19|79320f|d45425|ffd9d3|fdecec|fff0e9|5d1712|ffd8d3 (hoje 26). Informação = 2439ac|e1e6ff|34308f|f0edff|143c53|e6f1f7|33485c|f7f5ff|f6fafd (hoje 10).
- Impacto: M · Esforço: M · Risco: B
- Depende de: E043
- Status: [ ]

<a id="e055"></a>

### E055 — Ligar campanha, decisão rápida e presente aos tokens da marca

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Essas telas chamam variáveis de cor que não existem e caem sempre na cor reserva, que não é a da marca.
- Usuário percebe: Campanha, decisão rápida e presente têm cinzas e verdes próprios e parecem de outro site.
- Evidência: src/pages/campaign.css:40, src/pages/campaign.css:71, src/pages/swipe.css:288, src/pages/present.css:52, src/components/feed/feed.css:107, src/components/feed/feed.css:176, src/styles.css:285, src/components/approval/approve-actions.css:12 (37 usos de --color-* fora do quiz, 9 usos de outros nomes inexistentes e 34 reservas diferentes do token real)
- Mudança: Trocar cada variável pelo token que existe e apagar a cor reserva. Mapa: --color-text-soft, --color-text-muted e --color-muted para var(--muted); --color-text-soft-strong para var(--ink-soft); --color-border e --color-line para var(--line); --color-surface-soft para var(--paper); --color-accent para var(--ink); --color-accent-ink para var(--white); --color-focus para var(--focus-ring-color); --color-green para var(--green-dark); --color-danger e --red para var(--danger). Outros nomes: --surface-2 para var(--paper-deep); --text-1 para var(--ink); --green-ink e --brand-accent para var(--green-dark); --muted-strong para var(--muted). Manter var(--campaign-accent), que é definida pela página, trocando só a reserva dela. Depois, nas chamadas a tokens que já existem, como `var(--line, #e2ded2)`, deixar apenas `var(--line)`. A borda do campo `.swipe-team__input` é da E052, que usa var(--line-control). O quiz.css fica na E039 e o --red pode já ter saído na E030: nesse caso, só conferir.
- Arquivos: src/pages/campaign.css, src/pages/swipe.css, src/pages/present.css, src/pages/approval.css, src/components/kit/present-qr.css, src/components/feed/feed.css, src/components/account/my-kits.css, src/components/account/my-magazines.css, src/components/approval/approve-actions.css, src/styles.css
- Aceite: `grep -rnoE --include=*.css "var\(--color-" src | grep -v quiz.css | wc -l` devolve 0 (hoje 37). `grep -rnoE --include=*.css "var\(--(red|surface-2|text-1|green-ink|muted-strong|brand-accent)\b" src | wc -l` devolve 0 (hoje 9). `grep -rnoE --include=*.css "var\(--(ink|line|muted|paper|green|green-dark|ink-soft), *#" src | wc -l` devolve 0 (hoje 34).
- Impacto: M · Esforço: M · Risco: B
- Depende de: E030
- Status: [ ]

<a id="e056"></a>

### E056 — Tirar o fundo cinza do navegador dos botões sem variante

- Onda: 2 Fundação
- Tipo: Correção
- Problema: A classe .button não define fundo, então todo botão sem variante aparece com o cinza padrão do navegador.
- Usuário percebe: Botões como Buscar foto, Sugerir identidade e Cancelar parecem desativados ou inacabados.
- Evidência: src/styles.css:188, src/components/kit/KitIdentity.tsx:83, src/pages/admin/AreaMarkerPage.tsx:123, src/pages/admin/AreaMarkerPage.tsx:166, src/pages/IdeaAiPage.tsx:298, src/pages/CustomerAccountPage.tsx:213, src/pages/CustomerAccountPage.tsx:347 (8 botões sem variante em 4 arquivos)
- Mudança: 1) Em src/styles.css, na regra base `.button`, acrescentar `background: transparent`. As variantes vêm depois no arquivo e continuam com o fundo delas. 2) Trocar `className="button"` por `className="button button--outline"` em KitIdentity.tsx (Sugerir identidade), IdeaAiPage.tsx (linhas 298, 338 e 353) e CustomerAccountPage.tsx (os dois Cancelar). 3) Trocar `className="button button--compact"` por `className="button button--outline button--compact"` em AreaMarkerPage.tsx (Buscar foto e Copiar JSON). As variantes paper e ghost são da E018, e as listas de kits, revistas, mockups e a home são da E019. O select da conversa é da E098. Se alguma delas já tiver trocado um destes pontos, só conferir.
- Arquivos: src/styles.css, src/components/kit/KitIdentity.tsx, src/pages/admin/AreaMarkerPage.tsx, src/pages/IdeaAiPage.tsx, src/pages/CustomerAccountPage.tsx
- Aceite: `grep -rnoE 'className="button( button--compact)?"' src --include=*.tsx | wc -l` devolve 0 (hoje 8). No navegador, nenhum botão com a classe button tem fundo rgb(239, 239, 239) em /montar-kit e /admin/marcar-area (hoje 1 em cada).
- Impacto: M · Esforço: P · Risco: M
- Depende de: E018, E019
- Status: [ ]

## Onda 3 · Fontes e proporções globais

<a id="e057"></a>

### E057 — Reduzir os pesos de letra a 400, 500, 600 e 700

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: O CSS pede oito pesos de letra intermediários ou extrapesados que a escala não tem.
- Usuário percebe: Quase tudo aparece em negrito forte, e o que é importante não se destaca do resto.
- Evidência: src/styles.css:158, src/styles.css:188, src/styles.css:1117, src/pages/kit-builder.css:91, src/pages/commemorative.css:19, src/pages/duel.css:14 (216 declarações: 59 de 800, 48 de 750, 46 de 850, 36 de 900, 17 de 650, 5 de 780, 3 de 720 e 2 de 760)
- Mudança: Regra única de conversão em todos os arquivos CSS de src: `font-weight: 650` → `var(--weight-semibold)` (600); 720, 750, 760, 780, 800, 850 e 900 → `var(--weight-bold)` (700). Se --weight-regular, --weight-medium, --weight-semibold e --weight-bold ainda não estiverem no :root depois da E040, acrescentar ali com 400, 500, 600 e 700, como manda o PADRAO-ALVO 1.3. Não mudar tamanho, cor nem espaçamento de letra. O comando do aceite lista todos os pontos, 143 deles em src/styles.css. Se o teto de CSS de scripts/check-performance-budget.mjs estourar, recalibrar com o valor medido. Depois, abrir home, catálogo, produto, orçamento e conta em 375 e 1366 e conferir que nenhum botão ou selo mudou de linha.
- Arquivos: src/styles.css, src/pages/*.css, src/components/**/*.css, scripts/check-performance-budget.mjs (só se o teto estourar)
- Aceite: `grep -rnoE --include=*.css "font-weight: *(650|720|750|760|780|800|850|900)" src | wc -l` devolve 0 (hoje 216). `grep -cE "^ *--weight-(semibold|bold):" src/styles.css` devolve 2 (hoje 0).
- Impacto: A · Esforço: M · Risco: B
- Depende de: E040
- Status: [ ]

<a id="e058"></a>

### E058 — Carregar só a fonte usada e tirar a serifa que não existe

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: O site pré-carrega um peso de fonte que os títulos não usam, pede uma serifa que nunca é carregada e repete o nome da fonte de título em 13 lugares.
- Usuário percebe: A página baixa um arquivo a mais no começo, e alguns títulos saem com espessura diferente dos outros.
- Evidência: index.html:34, src/styles.css:96, src/styles.css:403, src/styles.css:1277, src/components/magazine/magazine.css:50, src/lib/pg4/magazine/models.ts:22, tests/api/page-shell-preload.test.ts:34, e2e/performance-document.spec.ts:32 (2 fontes pré-carregadas em vez de 1, 10 usos de DM Serif Display e 13 nomes de fonte escritos à mão) · NÃO VERIFICADO VISUALMENTE
- Mudança: 1) index.html: apagar o preload de space-grotesk-latin-500-normal.woff2 e manter o de 700. 2) Títulos em fonte de título com `font-weight` 400, 500 ou 600 passam para 700. Para listar: `grep -rnE --include=*.css "font-weight: *(400|500|600)\b" src | grep -E "font-display|Grotesk"`. Exemplos: `.sp-panel h1`, `.compare-tray__header h2`, `.footer-social strong`. 3) Em magazine.css (8 regras), `'DM Serif Display', Georgia, ...` vira `Georgia, serif`; em models.ts (linhas 22 e 38), `heading` vira 'Georgia'. 4) Os 13 textos `'Space Grotesk', sans-serif` (12 em src/styles.css e 1 em GiftLoversSignature.css) viram `var(--font-display)`. 5) `--font-display` passa de `'Space Grotesk', 'Inter', sans-serif` para `'Space Grotesk', system-ui, sans-serif`. No mesmo PR: tests/api/page-shell-preload.test.ts passa a exigir preload só de 700, mantendo a checagem dos arquivos no CSS; e2e/performance-document.spec.ts passa a esperar 1 preload e a conferir o peso 700 no lugar do 500.
- Arquivos: index.html, src/styles.css, src/components/magazine/magazine.css, src/components/GiftLoversSignature.css, src/lib/pg4/magazine/models.ts, src/pages/contact.css, src/pages/about.css, tests/api/page-shell-preload.test.ts, e2e/performance-document.spec.ts
- Aceite: `grep -c 'as="font"' index.html` devolve 1 (hoje 2). `grep -rn "DM Serif" src | wc -l` devolve 0 (hoje 10). `grep -rn --include=*.css "'Space Grotesk'" src | wc -l` devolve 4: três @font-face e o token (hoje 17). Os dois testes citados passam.
- Impacto: M · Esforço: M · Risco: M
- Depende de: E057
- Status: [ ]

<a id="e059"></a>

### E059 — Abrir a entrelinha e o espaço entre letras dos títulos

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: Dezenas de títulos usam entrelinha abaixo de 1 e letras comprimidas até -0,13em, e as linhas se tocam.
- Usuário percebe: Em títulos de duas linhas, acentos e pernas das letras se encostam e a leitura fica difícil.
- Evidência: src/styles.css:1889, src/styles.css:2502, src/styles.css:2551, src/pages/kit-builder.css:12, src/pages/idea.css:2, src/pages/sharedselection.css:2, src/pages/commemorative.css:13, src/pages/catalogs.css:56 (69 regras com entrelinha abaixo de 1,05, 58 delas abaixo de 1, e 80 com letras mais juntas que -0,04em)
- Mudança: Trocar só `line-height` e `letter-spacing`, pelo papel do texto. h1 da home: var(--text-display-line) e var(--text-display-tracking). Título com tamanho máximo acima de 40px: var(--text-title-1-line) e var(--text-title-1-tracking). De 28 a 40px: var(--text-title-2-line) e var(--text-title-2-tracking). De 24 a 27px: var(--text-page-line) e var(--text-page-tracking). De 18 a 23px: var(--text-section-line) e var(--text-section-tracking). Abaixo de 18px: tirar o espaçamento negativo e usar a entrelinha do papel. Exceção única: `line-height: 1` pode ficar em ícone, selo ou botão de uma linha só. Os dois comandos do aceite listam os pontos. O tamanho dos títulos muda nas etapas E061 a E075, então aqui ele não é tocado.
- Arquivos: src/styles.css, src/pages/*.css, src/components/**/*.css
- Aceite: `grep -rnoE --include=*.css "line-height: *0?\.[0-9]+" src | wc -l` devolve 0 (hoje 58). `grep -rnoE --include=*.css "letter-spacing: *-0?\.(04[1-9]|0[5-9]|1)" src | wc -l` devolve 0 (hoje 80). Nenhum título fica cortado em 375 e 1366.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E040
- Status: [ ]

<a id="e060"></a>

### E060 — Padronizar a entrelinha do texto e o espaço das caixas-altas

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: Parágrafos usam entrelinhas quebradas entre 1,42 e 1,85, e os rótulos em maiúsculas têm espaços diferentes entre letras.
- Usuário percebe: Textos parecidos ficam mais apertados ou mais soltos de uma tela para outra.
- Evidência: src/pages/idea.css:3, src/pages/about.css:2, src/styles.css:467, src/styles.css:1334, src/styles.css:1358, src/styles.css:2242, src/pages/commemorative.css:65, src/pages/approval.css:52 (110 entrelinhas fora da escala e 112 espaços positivos entre letras diferentes de 0,06em, sem contar a impressão) · NÃO VERIFICADO VISUALMENTE
- Mudança: Entrelinha: valores de 1.42 a 1.58 viram `var(--text-body-line)` (1,5); valores de 1.65 a 1.85 viram `var(--text-body-lg-line)` (1,6). Espaço entre letras: regra com `text-transform: uppercase`, na própria regra ou herdado, passa para `0.06em`; texto em caixa normal com espaço positivo passa para `0`. Não mexer em approval-print.css, que é a versão de impressão. O valor `.06em` já usado em `.quote-steps small` continua, então tests/ui/etapas-do-orcamento-contraste.test.ts não quebra. Os comandos do aceite listam todos os pontos.
- Arquivos: src/styles.css, src/pages/*.css, src/components/**/*.css
- Aceite: `grep -rnoE --include=*.css "line-height: *1\.(4[2-9]|5[1-8]|6[5-9]|7[0-9]?|8[0-5]?)\b" src | grep -v approval-print.css | wc -l` devolve 0 (hoje 110). `grep -rnoE --include=*.css "letter-spacing: *0?\.[0-9]+em" src | grep -v approval-print.css | grep -vcE "0?\.06em"` devolve 0 (hoje 112).
- Impacto: M · Esforço: M · Risco: B
- Depende de: E040
- Status: [ ]

<a id="e061"></a>

### E061 — Reduzir o título da home para a busca caber na primeira tela

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: O título principal da home mede 87,4 px em 1366 e empurra a busca para baixo da dobra.
- Usuário percebe: Quem abre o site no notebook vê um título gigante e não encontra a busca sem rolar.
- Evidência: src/styles.css:1750, src/styles.css:2041, src/styles.css:2044, src/styles.css:1744, src/styles.css:1734, src/styles.css:323 (Título de 45, 87,4 e 118,4 px em 375, 1366 e 1920; ocupa 332 px de altura em 1366)
- Mudança: Em src/styles.css, na regra `.hero h1` da camada nova: tamanho de clamp(3.7rem, 6.4vw, 7.4rem) para var(--text-display); entrelinha de 0.89 para var(--text-display-line); letras de -0.075em para var(--text-display-tracking); peso var(--text-display-weight); `margin-bottom` de 28px para var(--space-5). Em `.hero__content` da camada nova (linha 1744), `padding-block` de 72px para var(--space-8): sem isso a busca termina em 769px. Na regra `.hero h1` do bloco de celular (linha 2041), apagar `font-size`, `line-height` e `margin-bottom` e manter só o `max-width`. Conferir que nenhuma outra regra de `.hero h1` fica valendo. Texto, imagem, selo e ordem da home não mudam.
- Arquivos: src/styles.css
- Aceite: No navegador, o h1 da home mede 40 px em 375, 68,3 px em 1366 e 72 px em 1920 (hoje 45, 87,4 e 118,4). Em 1366x768, a base do campo de busca do hero fica em 768 px ou menos.
- Impacto: A · Esforço: P · Risco: M
- Depende de: E040, E041
- Status: [ ]

<a id="e062"></a>

### E062 — Compactar o topo do catálogo para mostrar produto sem rolar

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: Título de 90,2 px, respiro grande e a nota de ordenação espremida fazem o primeiro produto surgir só a 1032 px em 1366.
- Usuário percebe: A pessoa entra no catálogo e precisa rolar uma tela inteira para ver o primeiro brinde.
- Evidência: src/styles.css:505, src/styles.css:511, src/styles.css:519, src/styles.css:554, src/styles.css:1472, src/styles.css:1517, src/styles.css:1974, src/pages/CatalogPage.tsx:262 (Título de 52,8, 90,2 e 112 px; primeiro produto a 1230, 1032 e 1059 px do topo em 375, 1366 e 1920)
- Mudança: Em src/styles.css: `.catalog-hero` com `padding-block` de clamp(58px, 7vw, 100px) para var(--space-6), e apagar a versão de celular `.catalog-hero { padding-block: 58px; }` (:1517); `.catalog-hero h1` com os valores de --text-title-1 (tamanho, entrelinha, peso e letras); `.catalog-search` com `margin-top` de 30px para var(--space-4); `.catalog-layout` com respiro de cima de 54px para var(--space-5), e tirar o `padding-top: 30px` da versão de tablet e celular (:1472), mantendo o `display: block`. Remover do fundo do hero a camada `radial-gradient(circle at 83% 25%, ...)`, o círculo verde-limão solto. Nota de ordenação, só no CSS: a barra que contém `.sort-control` ganha `flex-wrap: wrap` e `row-gap: var(--space-2)`; `.sort-control` vira `display: contents`; `.sort-control__hint` recebe `order: 9`, `flex: 0 0 100%`, `max-width: none` e tamanho e entrelinha de --text-caption; `.catalog-share` recebe `white-space: nowrap`. A nota não usa --width-text, porque com 68ch ela passa a 3 linhas e empurra os produtos. O texto da nota e a ligação com o campo em CatalogPage.tsx não mudam. A separação das duas regras `.catalog-toolbar` é da E037.
- Arquivos: src/styles.css
- Aceite: Em /catalogo a 1366x768, o topo do primeiro cartão fica em 768 px ou menos (hoje 1032) e o h1 mede 47,8 px (hoje 90,2). `grep -c "circle at 83% 25%" src/styles.css` devolve 0 (hoje 1). A 1366, a nota de ordenação ocupa no máximo 2 linhas em 12 px. A 375, o primeiro cartão fica acima dos 1230 px de hoje.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E037, E040, E041
- Status: [ ]

<a id="e063"></a>

### E063 — Reduzir o topo de Montar kit para o montador aparecer antes

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: O título de 122,9 px e 175 px de respiro empurram o montador para 805 px do topo em 1366.
- Usuário percebe: A tela serve para montar um kit, mas a pessoa vê primeiro uma tela inteira só de título.
- Evidência: src/pages/kit-builder.css:11, src/pages/kit-builder.css:12, src/pages/kit-builder.css:114 (Título de 67,5, 122,9 e 152 px em 375, 1366 e 1920; montador começa a 805 px em 1366)
- Mudança: Em src/pages/kit-builder.css: `.kit-builder-hero` com `padding` de clamp(100px, 13vw, 175px) 0 75px para var(--space-8) 0 var(--space-7). `.kit-builder-hero h1` com tamanho de clamp(4.2rem, 9vw, 9.5rem) para var(--text-title-1), entrelinha de .78 para var(--text-title-1-line), letras de -.085em para var(--text-title-1-tracking), peso var(--text-title-1-weight) e margem de 12px 0 24px para var(--space-3) 0 var(--space-5). Apagar a regra `.kit-builder-hero h1` do bloco de celular (linha 114). Textos e fluxo do montador não mudam.
- Arquivos: src/pages/kit-builder.css
- Aceite: Em /montar-kit, o h1 mede 32 px em 375, 47,8 px em 1366 e 52 px em 1920 (hoje 67,5, 122,9 e 152). Em 1366, o bloco `.kit-builder` começa a 600 px do topo ou menos (hoje 805).
- Impacto: A · Esforço: P · Risco: B
- Depende de: E040, E041
- Status: [ ]

<a id="e064"></a>

### E064 — Reduzir os títulos da página de catálogos

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: O título da página passa de 90 px e quatro subtítulos vão de 61,5 a 82 px, competindo com ele.
- Usuário percebe: A lista de catálogos para abrir fica lá embaixo, e tudo na página parece título principal.
- Evidência: src/pages/catalogs.css:4, src/pages/catalogs.css:26, src/pages/catalogs.css:56, src/pages/catalogs.css:71, src/styles.css:57, src/styles.css:59, src/styles.css:15 (Título de 57,6, 92,9 e 124,8 px; subtítulos de 82, 75,1, 65,6 e 61,5 px em 1366; topo da página com 902 px de altura)
- Mudança: Em src/pages/catalogs.css: `.catalogs-hero__copy h1` de clamp(3.6rem, 6.8vw, 7.8rem) para os valores de --text-title-1 e margem de 24px 0 para var(--space-5) 0 (a versão de celular do mesmo título já saiu na E004); respiro de cima do hero de clamp(76px, 10vw, 144px) para var(--space-8); `.catalogs-cta h2` para os valores de --text-title-2. Em src/styles.css: título de `.catalog-library__heading`, `.catalog-card--featured .catalog-card__content h2` e `.catalog-how .section-heading h2` para os valores de --text-title-2; `.catalog-card--featured .catalog-cover strong`, que é a capa desenhada, de clamp(4rem, 6.4vw, 7.1rem) para var(--text-title-1). A correção do corte da capa é da E021 e deve ser mantida.
- Arquivos: src/pages/catalogs.css, src/styles.css
- Aceite: Em /catalogos a 1366, o h1 mede 47,8 px (hoje 92,9), nenhum h2 passa de 40 px (hoje até 82) e o bloco `.catalogs-hero` mede no máximo 700 px de altura (hoje 902).
- Impacto: M · Esforço: P · Risco: B
- Depende de: E004, E021, E040, E041
- Status: [ ]

<a id="e065"></a>

### E065 — Reduzir os títulos de Datas e parar de cortar nomes no celular

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: O título de 102,5 px, o número 365 e os nomes das datas usam tamanho de cartaz, e nomes longos são cortados no celular.
- Usuário percebe: O calendário só aparece depois de rolar, e no celular alguns nomes de datas ficam pela metade.
- Evidência: src/pages/commemorative.css:11, src/pages/commemorative.css:13, src/pages/commemorative.css:20, src/pages/commemorative.css:36, src/pages/commemorative.css:69, src/pages/commemorative.css:144, src/pages/commemorative.css:163, src/styles.css:2704 (Título de 71,3, 102,5 e 139,2 px; faixa do topo com 1246, 962 e 1063 px de altura, e planejador a 1448, 1173 e 1274 px do topo da página em 375, 1366 e 1920; 2 de 33 nomes cortados em 375)
- Mudança: Em src/pages/commemorative.css: `.dates-hero__copy h1` de clamp(4.2rem, 7.5vw, 8.7rem) para os valores de --text-title-1; `.dates-hero__grid` com `padding-block` de clamp(74px, 9vw, 130px) para var(--space-8) e sem o `min-height: 660px`; número do dia em `.dates-hero__sheet > strong` de clamp(8rem, 15vw, 13rem) para os valores de --text-title-1, porque o padrão reserva o tamanho maior ao 365; `.dates-planner__heading h2` e `.saved-dates h2` para os valores de --text-title-2; `.commemorative-card h2` de clamp(2rem, 3.2vw, 3.4rem) para os valores de --text-page, mais `overflow-wrap: anywhere`. Apagar as regras de celular que voltariam aos tamanhos antigos: `.own-date__number { font-size: 13rem; }` na media de 880px e, na de 620px, o font-size de `.dates-hero__copy h1` (4rem a 6.2rem), de `.dates-hero__sheet > strong` (9rem) e de `.commemorative-card h2` (2.25rem). Em src/styles.css, o número 365 em `.own-date__number` (:2704) de clamp(9rem, 20vw, 22rem) para os valores de --text-display, mantendo cor, giro e sombra. As colunas de 118px e 82px do cartão, os filtros e a ordem não mudam.
- Arquivos: src/pages/commemorative.css, src/styles.css
- Aceite: Em /datas-comemorativas, o h1 mede 47,8 px em 1366 (hoje 102,5) e a seção `.dates-planner` começa a 950 px do topo da página ou menos (hoje 1173). O 365 mede 68,3 px em 1366 (hoje 273,2). Em 375, 0 dos 33 títulos de cartão têm scrollWidth maior que clientWidth (hoje 2).
- Impacto: A · Esforço: P · Risco: B
- Depende de: E040, E041
- Status: [ ]

<a id="e066"></a>

### E066 — Igualar o topo de Tendências, Ideias e Ideia por tema

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: As telas de tendências e ideias usam título de 82 px e respiro de até 104 px para uma lista simples.
- Usuário percebe: A lista que a pessoa quer ver começa no meio da tela, atrás de um título grande demais.
- Evidência: src/pages/trends.css:3, src/pages/trends.css:4, src/pages/idea.css:21, src/pages/idea.css:22 (Título de 41,6, 82 e 96 px em 375, 1366 e 1920; conteúdo começa entre 387 e 442 px do fim do cabeçalho em 1366)
- Mudança: Em src/pages/trends.css e src/pages/idea.css, tratar `.trends-hero` e `.idea-index-hero` do mesmo jeito. `padding-block` de clamp(56px, 8vw, 104px) para var(--space-7). h1 de clamp(2.6rem, 6vw, 6rem) para var(--text-title-1), entrelinha de .86 para var(--text-title-1-line), letras de -.08em para var(--text-title-1-tracking), peso var(--text-title-1-weight) e margem de 16px 0 para var(--space-4) 0. Cores, textos e links não mudam. A página de um tema específico, `.idea-landing-hero`, é da E067.
- Arquivos: src/pages/trends.css, src/pages/idea.css
- Aceite: Em todas as telas que usam `.trends-hero` e `.idea-index-hero`, o h1 mede 32 px em 375, 47,8 px em 1366 e 52 px em 1920 (hoje 41,6, 82 e 96). Em 1366, a altura de cada hero é de 320 px ou menos.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E040, E041
- Status: [ ]

<a id="e067"></a>

### E067 — Reduzir o topo das páginas de tema de ideias

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: O título das páginas de tema mede 109,3 px em 1366, com até 160 px de respiro, e o topo ocupa 829 px de altura.
- Usuário percebe: Quem chega pela busca do Google vê uma frase enorme e nenhum brinde na primeira tela.
- Evidência: src/pages/idea.css:1, src/pages/idea.css:2, src/pages/idea.css:11 (Título de 56, 109,3 e 144 px em 375, 1366 e 1920; topo com 829 px de altura em 1366)
- Mudança: Em src/pages/idea.css: `.idea-landing-hero` com `padding-block` de clamp(80px, 12vw, 160px) para var(--space-8). `.idea-landing-hero h1` com tamanho de clamp(3.5rem, 8vw, 9rem) para var(--text-title-1), entrelinha de .8 para var(--text-title-1-line), letras de -.09em para var(--text-title-1-tracking), peso var(--text-title-1-weight) e margem de 20px 0 para var(--space-4) 0. `.idea-landing-next h2` com tamanho de clamp(2.1rem, 4vw, 4.5rem) para os valores de --text-title-2. Textos, links e dados de busca da página não mudam.
- Arquivos: src/pages/idea.css
- Aceite: Numa página de tema em 1366, o h1 mede 47,8 px (hoje 109,3), o h2 do bloco final mede 35,5 px e o bloco `.idea-landing-hero` mede no máximo 440 px de altura (hoje 829).
- Impacto: M · Esforço: P · Risco: B
- Depende de: E040, E041
- Status: [ ]

<a id="e068"></a>

### E068 — Reduzir e clarear os títulos de Sobre, Contato e páginas legais

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: Os títulos institucionais medem 82 px em 1366, e o de Sobre é escuro sobre azul, com contraste de 3,35 para 1.
- Usuário percebe: O título da página Sobre é difícil de ler, e o texto que interessa começa muito abaixo.
- Evidência: src/styles.css:1328, src/styles.css:1332, src/styles.css:1348, src/styles.css:1992, src/styles.css:1997, src/pages/AboutPage.tsx:15 (Título de 52,8, 82 e 107,2 px; contraste de 3,35 para 1; hero com 547, 517 e 726 px de altura em 375, 1366 e 1920)
- Mudança: Em src/styles.css: `.content-hero` com `padding-block` de clamp(75px, 9vw, 145px) para var(--space-8). `.content-hero h1` de clamp(3.3rem, 6vw, 6.7rem) e `.legal-hero h1` de clamp(3rem, 6vw, 5.8rem) para var(--text-title-1), com entrelinha, letras e peso do mesmo papel, retirando o peso e as letras repetidos da regra `.legal-hero h1` da camada nova. Acrescentar `.content-hero--green h1 { color: var(--on-dark); }` junto da regra que pinta esse bloco de azul. O fundo azul, os textos e a estrutura não mudam. AboutPage.tsx usa essa variante e não precisa de edição.
- Arquivos: src/styles.css
- Aceite: Em /sobre, /contato e nas páginas legais, o h1 mede 47,8 px em 1366 (hoje 82) e o hero tem 340 px de altura ou menos em 1366 (hoje 517). O contraste do h1 sobre o azul é de 4,5 para 1 ou mais (hoje 3,35).
- Impacto: M · Esforço: P · Risco: B
- Depende de: E040, E041, E043
- Status: [ ]

<a id="e069"></a>

### E069 — Deixar relacionados e perguntas menores que o nome do produto

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: Na página de produto, os títulos de relacionados e de perguntas são maiores que o próprio nome do produto.
- Usuário percebe: O olho vai para Produtos relacionados antes de ler o nome do brinde que a pessoa abriu.
- Evidência: src/styles.css:710, src/styles.css:1708, src/styles.css:2076, src/styles.css:2405, src/pages/ProductPage.tsx:347, src/pages/ProductPage.tsx:350 (Em 1366: nome do produto com 34,2 px, relacionados com 65,6 px e perguntas com 47,8 px)
- Mudança: Em src/styles.css: criar `.related-section .section-heading h2` com os valores de --text-page (24 px, entrelinha 1,2, peso e letras do papel), depois da regra comum de títulos de seção para valer também no celular. Em `.contextual-faq__heading h2`, trocar clamp(2rem, 3.5vw, 3.8rem) pelos valores de --text-page e a margem de 8px 0 16px para var(--space-2) 0 var(--space-4). As perguntas também aparecem no catálogo e nas ideias, e lá valem os mesmos 24 px, porque são conteúdo de apoio. O nome do produto, a ordem e os textos não mudam.
- Arquivos: src/styles.css
- Aceite: Em uma página de produto, os h2 de relacionados e de perguntas medem 24 px em 375, 1366 e 1920 (hoje 41,3, 65,6 e 88 em relacionados, e 32, 47,8 e 60,8 em perguntas). Nas três larguras, os dois são menores que o h1.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E040, E041
- Status: [ ]

<a id="e070"></a>

### E070 — Padronizar os títulos de seção da home e das páginas de apoio

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: Cada seção define o próprio tamanho de título, de 57 a 84 px em 1366, com ajustes repetidos para celular.
- Usuário percebe: Toda seção da home grita na mesma altura do título principal, e a página parece mais longa do que é.
- Evidência: src/styles.css:1708, src/styles.css:1825, src/styles.css:1850, src/styles.css:1912, src/styles.css:2081, src/styles.css:2244, src/pages/home.css:10, src/pages/idea.css:48 (11 regras de título com tamanho próprio e 7 repetições só para celular)
- Mudança: Em src/styles.css, a regra comum `.section-heading h2, .process-heading h2, .about-intro h2, .principles-title h2` da camada nova (linha 1708) passa de clamp(2.45rem, 4.8vw, 5.5rem) para os valores de --text-title-2: tamanho, entrelinha, peso e letras. Tirar da mesma lista de seletores as declarações de fonte da camada antiga (linha 182) e da regra de celular (linha 2076). Passar também para --text-title-2: `.occasion-intro h2` (apagar a versão de celular, linha 2081), `.brand-manifesto__intro h2` (apagar a versão de celular, linha 1940), `.campaign-lab__intro h2` (linha 1825, apagar a versão de celular, linha 2080), `.brand-statement h3` e `.brand-statement--delight h3` (apagar as versões de celular, linhas 1951 e 1952), `.conversation-section h2` (apagar a versão de celular, linha 2292), `.brief-finder__intro h2`, `.own-date h2` e, em src/pages/home.css, `.catalog-shelf-teaser__copy h2`. Em src/pages/idea.css, `.idea-ai-hero h1` é título de página e vai para --text-title-1. Catálogos, datas e produto ficam nas etapas E064, E065 e E069.
- Arquivos: src/styles.css, src/pages/home.css, src/pages/idea.css
- Aceite: Na home, todo h2 de seção mede 28 px em 375, 35,5 px em 1366 e 40 px em 1920, e nenhum passa de 40 px (hoje até 84 em 1366). O h1 de /ideia mede 47,8 px em 1366.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E040
- Status: [ ]

<a id="e071"></a>

### E071 — Reduzir o título do painel da conta e da administração

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: O título do painel mede 109 px em 1366, tamanho de vitrine em telas de trabalho diário.
- Usuário percebe: Cliente e equipe rolam a tela toda vez que abrem o painel só para chegar aos pedidos.
- Evidência: src/styles.css:2501, src/styles.css:2502, src/styles.css:2654, src/styles.css:2655, src/pages/BackofficePage.tsx:125, src/pages/BackofficePage.tsx:469, src/pages/ContactBackofficePage.tsx:317 (Título de 64, 109 e 136 px em 375, 1366 e 1920, em 4 telas)
- Mudança: Em src/styles.css: `.customer-dashboard-hero h1` com tamanho de clamp(4rem, 8vw, 8.5rem) para var(--text-page), entrelinha de .78 para var(--text-page-line), letras de -.09em para var(--text-page-tracking), peso var(--text-page-weight) e margem de 18px 0 para var(--space-2) 0. Apagar a regra do mesmo título no bloco de celular (linha 2655). `.customer-dashboard-hero__inner` com `padding-block` de clamp(68px, 8vw, 120px) para var(--space-6), e apagar a versão de celular `padding-block: 60px` (linha 2654), para valer nas 3 larguras. A mudança vale para /minha-conta, /admin/orcamentos, o pedido no admin e /admin/contatos. O respiro que falta nos heros do admin é da E109.
- Arquivos: src/styles.css
- Aceite: O h1 mede 24 px em /minha-conta, /admin/orcamentos, no pedido do admin e em /admin/contatos, nas larguras 375, 1366 e 1920 (hoje 64, 109 e 136). Em /minha-conta, o padding vertical de `.customer-dashboard-hero__inner` é 32 px nas 3 larguras (hoje 60 em 375 e 109 em 1366).
- Impacto: A · Esforço: P · Risco: B
- Depende de: E040, E041
- Status: [ ]

<a id="e072"></a>

### E072 — Reduzir os títulos de seção da conta e do orçamento

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: Os títulos internos da conta medem até 82 px em 1366 e ficam maiores que o conteúdo que apresentam.
- Usuário percebe: A área do cliente parece um folheto: títulos enormes e pouca informação por tela.
- Evidência: src/styles.css:1079, src/styles.css:2508, src/styles.css:2524, src/styles.css:2542, src/styles.css:2615, src/components/saved-selections.css:8, src/pages/CustomerAccountPage.tsx:134, src/components/account/CompanyCalendar.tsx:70 (5 títulos de 48, 82 e 96 px e o de seleções salvas com 40, 68 e 86 px em 375, 1366 e 1920)
- Mudança: Em src/styles.css, passar para os valores de --text-section (18 px, com --text-section-line, --text-section-weight e --text-section-tracking): `.customer-dashboard__heading h2`, `.customer-quote-card h2`, `.customer-confirmation h2`, `.quote-section-heading h2` e `.customer-empty h2`. Em src/components/saved-selections.css, `.saved-selections__heading h2` vai para os mesmos valores. Margens de 10px e 12px dessas regras viram var(--space-3). A caixa do estado vazio, com ícone, borda e espaço, é da E105. O bloco Repetir pedido, `.customer-repeat-cta h2`, é da E073. O nível h2 no HTML não muda.
- Arquivos: src/styles.css, src/components/saved-selections.css
- Aceite: Em /minha-conta e /orcamento a 1366, todo h2 de seção mede 18 px (hoje até 82) e nenhum h2 passa de 24 px.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E040, E041
- Status: [ ]

<a id="e073"></a>

### E073 — Reduzir os títulos do detalhe do orçamento do cliente

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: O número do orçamento mede 109 px em 1366, e a primeira seção só começa a 1013 px do topo.
- Usuário percebe: O cliente abre o orçamento para ver os itens e precisa passar por uma tela inteira de título.
- Evidência: src/styles.css:2549, src/styles.css:2550, src/styles.css:2551, src/styles.css:2557, src/styles.css:2570, src/styles.css:2620, src/styles.css:2666, src/pages/CustomerQuotePage.tsx:396 (Título de 64, 109 e 128 px em 375, 1366 e 1920; 7 títulos de seção acima de 18 px; primeira seção a 1013 px)
- Mudança: Em src/styles.css: `.customer-quote-hero` com `padding-block` de 55px 72px para var(--space-5); `.customer-quote-hero__meta` com `margin-top` de 54px para var(--space-4); `.customer-quote-hero h1` de clamp(4rem, 8vw, 8rem) para os valores de --text-page e margem de 18px 0 8px para var(--space-2) 0; apagar a versão de celular do mesmo título (linha 2666). `.customer-detail-section__heading h2`, `.customer-timeline h2` e `.customer-repeat-cta h2` para os valores de --text-section. `.customer-repeat-cta` com `padding-block` de 70px para var(--space-6). Os espaços do miolo da página ficam na E114, e a cor do caminho de navegação na E011.
- Arquivos: src/styles.css
- Aceite: No detalhe de um orçamento a 1366x768, o h1 mede 24 px (hoje 109), todos os h2 medem 18 px e o título Seleção enviada começa a 640 px do topo ou menos (hoje 1013). O resto do espaço acima dele sai na E114.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E040, E041
- Status: [ ]

<a id="e074"></a>

### E074 — Reduzir e clarear o topo da página de orçamento

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: O título do orçamento mede 82 px, é escuro sobre azul com contraste de 3,35 para 1 e empurra os produtos para 809 px.
- Usuário percebe: Na tela mais importante do site, o título é difícil de ler e os produtos escolhidos ficam fora da primeira tela.
- Evidência: src/styles.css:1027, src/styles.css:1029, src/styles.css:1031, src/styles.css:1552, src/styles.css:1553, src/styles.css:1996, src/styles.css:2791, src/pages/QuotePage.tsx:858 (Título de 48, 82 e 96 px em 375, 1366 e 1920; contraste de 3,35 para 1; primeiro bloco a 809 px em 1366)
- Mudança: Em src/styles.css: `.quote-page__header` com `padding-block` de 48px 58px para var(--space-5); `.quote-page__header .back-link` com `margin-bottom` de 42px para var(--space-3); `.quote-page__header h1` de clamp(3rem, 6vw, 6rem) para os valores de --text-page, com `color: var(--on-dark)` e `margin-bottom` de 15px para var(--space-2); espaço acima do bloco `.quote-steps` de 34px para var(--space-4). Apagar as duas versões de celular, que manteriam o respiro antigo: `.quote-page__header { padding-block: 35px 48px; }` (:1552) e `.quote-page__header .back-link { margin-bottom: 30px; }` (:1553). No bloco @media print (:2783), acrescentar `.quote-page__header h1, .quote-page__header > .container > p { color: #000; }`, porque ali o fundo vira branco e o texto claro sumiria do PDF. O fundo azul, a ordem das etapas, os textos e o formulário não mudam. tests/ui/etapas-do-orcamento-contraste.test.ts confere só as legendas das etapas e continua valendo.
- Arquivos: src/styles.css
- Aceite: Em /orcamento com itens, a 1366, o h1 mede 24 px (hoje 82), tem contraste de 4,5 para 1 ou mais sobre o azul (hoje 3,35) e o título Produtos selecionados começa a 600 px do topo ou menos (hoje 809). A 375, ele começa a 670 px ou menos (hoje 817). Na prévia de impressão, o h1 e o texto de apoio têm cor rgb(0, 0, 0).
- Impacto: A · Esforço: M · Risco: B
- Depende de: E040, E041, E043
- Status: [ ]

<a id="e075"></a>

### E075 — Reduzir o topo da página de aprovação

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: A página de aprovação usa título de 82 px e respiro de até 104 px, e a lista de itens só começa a 851 px do topo.
- Usuário percebe: Quem recebe o link para aprovar precisa rolar antes de ver o que está sendo aprovado.
- Evidência: src/pages/approval.css:2, src/pages/approval.css:3 (Título de 38, 82 e 83 px em 375, 1366 e 1920; lista de itens a 851 px do topo em 1366)
- Mudança: Em src/pages/approval.css: `.approval-hero` com `padding-block` de clamp(56px, 8vw, 104px) para var(--space-6). `.approval-hero h1` com tamanho de clamp(2.4rem, 6vw, 5.2rem) para var(--text-page), entrelinha de .95 para var(--text-page-line), letras de -.05em para var(--text-page-tracking), peso var(--text-page-weight) e margem de 14px 0 10px para var(--space-3) 0 var(--space-2). O degradê do fundo não muda aqui: o tom #252195 é da E049. A versão de impressão, approval-print.css, não muda.
- Arquivos: src/pages/approval.css
- Aceite: Na página de aprovação, o h1 mede 24 px em 375, 1366 e 1920 (hoje 38, 82 e 83). Em 1366, a lista `.approval__list` começa a 700 px do topo ou menos (hoje 851).
- Impacto: A · Esforço: P · Risco: B
- Depende de: E040, E041
- Status: [ ]

<a id="e076"></a>

### E076 — Reduzir os títulos da seleção compartilhada

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: O título da seleção compartilhada chega a 141px, o maior do site, e o aviso de link inválido chega a 72px.
- Usuário percebe: Os produtos escolhidos viram o assunto da página, e o aviso de link vencido cabe em uma linha com o botão perto.
- Evidência: src/pages/sharedselection.css:1, src/pages/sharedselection.css:2, src/pages/sharedselection.css:18, src/pages/sharedselection.css:28, src/pages/SharedSelectionPage.tsx:218, src/pages/SharedSelectionPage.tsx:244 (h1 com 54/109/141px, h2 da contagem com 35/68/74px, aviso com 32/68/72px (375/1366/1920). Primeiro produto em y=1559 a 1366)
- Mudança: Em src/pages/sharedselection.css: (1) .shared-selection-hero, padding-block de clamp(70px, 10vw, 145px) → var(--space-7). (2) .shared-selection-hero h1, font-size de clamp(3.4rem, 8vw, 8.8rem) → var(--text-title-1), com line-height, letter-spacing e font-weight do mesmo papel (1.1, -0.03em, 700). (3) .shared-selection__heading h2, de clamp(2.2rem, 5vw, 4.6rem) → var(--text-title-2) (1.15, -0.03em, 700). (4) .shared-selection-state h1 e h2, de clamp(2rem, 5vw, 4.5rem) → var(--text-page) (1.2, -0.02em, 700). Não mexer no TSX nem nas cores.
- Arquivos: src/pages/sharedselection.css
- Aceite: Em /selecoes/compartilhada com itens: h1 de no máximo 52px (hoje 141 a 1920), h2 da contagem de no máximo 40px (hoje 74) e primeiro produto em y de no máximo 1000 a 1366 (hoje 1559). Com link inválido: h1 = 24px em 375, 1366 e 1920 (hoje 32/68/72).
- Impacto: A · Esforço: P · Risco: B
- Depende de: E040, E041
- Status: [ ]

<a id="e077"></a>

### E077 — Reduzir os títulos do login e das telas de aviso de acesso

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: As telas de aviso de acesso têm título de até 112px, e o login tem 128px no painel e 64px no cartão.
- Usuário percebe: O recado e o botão de saída aparecem juntos, e no login o olho vai direto para o campo de e-mail.
- Evidência: src/styles.css:2497, src/styles.css:2459, src/styles.css:2466, src/styles.css:2652, src/pages/AuthConfirmPage.tsx:76, src/pages/SetPasswordPage.tsx:90, src/pages/BackofficePage.tsx:875, src/components/CustomerRoute.tsx:10 (Avisos com 51/96/112px em 7 arquivos que usam a classe. Login com h1 de 68/96/128px e h2 de 37/55/64px)
- Mudança: Em src/styles.css: (1) .customer-state h1, font-size de clamp(3.2rem, 7vw, 7rem) → var(--text-page), com line-height var(--text-page-line), letter-spacing var(--text-page-tracking) e font-weight var(--text-page-weight). (2) .customer-auth-card h2, de clamp(2.3rem, 4vw, 4rem) → var(--text-page), com os mesmos três tokens. (3) .customer-auth-intro h1, de clamp(4rem, 7vw, 8rem) → var(--text-page), com os mesmos três tokens, porque /entrar é tela de trabalho no padrão. (4) Apagar a exceção de celular .customer-auth-intro h1 { font-size: clamp(3.5rem, 18vw, 6.5rem) } dentro de @media (max-width: 47.5em). O azul, a palavra em verde-limão e o anel do painel não mudam. Altura mínima e alinhamento dessas telas ficam para a E118.
- Arquivos: src/styles.css
- Aceite: h1 = 24px em /auth/confirm e /definir-senha nas 3 larguras (hoje 51/96/112). Em /entrar: h2 do cartão = 24px (hoje 37/55/64) e h1 do painel = 24px (hoje 68/96/128). `grep -c '18vw, 6.5rem' src/styles.css` dá 0 (hoje 1).
- Impacto: M · Esforço: P · Risco: B
- Depende de: E040
- Status: [ ]

<a id="e078"></a>

### E078 — Reduzir os títulos do briefing vazio e da confirmação de envio

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: O título do briefing vazio chega a 83px e o da confirmação de envio a 70px, em telas que só dão um recado e o próximo passo.
- Usuário percebe: O próximo passo aparece sem rolar a página.
- Evidência: src/styles.css:1264, src/styles.css:1265, src/styles.css:1277, src/styles.css:1318 (43/68/83px no briefing vazio e 38/61/70px na confirmação (375/1366/1920))
- Mudança: Em src/styles.css: (1) separar a regra dupla .empty-quote h1, .not-found h1. A .not-found h1 mantém os valores de hoje. A .empty-quote h1 mantém max-width, margem e família, com font-size de clamp(2.7rem, 5vw, 5.2rem) → var(--text-page), line-height de 0.98 → var(--text-page-line), letter-spacing de -0.045em → var(--text-page-tracking) e font-weight de 400 → var(--text-page-weight). (2) .sp-panel h1, font-size de clamp(2.15rem, 4.5vw, 4.35rem) → var(--text-page), line-height de 0.98 → var(--text-page-line), letter-spacing de -0.045em → var(--text-page-tracking) e font-weight de 600 → var(--text-page-weight). (3) Apagar a exceção .sp-panel h1 { font-size: clamp(2rem, 10vw, 3.05rem) } dentro de @media (max-width: 42.5em). O bloco de 42.5em continua, porque tem outras regras.
- Arquivos: src/styles.css
- Aceite: h1 = 24px em /orcamento sem itens (hoje 43/68/83) e em /orcamento/enviado/:id (hoje 38/61/70) nas 3 larguras. O h1 de página não encontrada continua com o tamanho atual.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E040
- Status: [ ]

<a id="e079"></a>

### E079 — Reduzir o topo e os títulos dos passos do estúdio

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: O estúdio é uma tela de envio de logo, mas abre com título de 80px e três passos com título de 46px.
- Usuário percebe: O envio do logo aparece na primeira tela.
- Evidência: src/pages/studio.css:2, src/pages/studio.css:4, src/pages/studio.css:11, src/pages/studio.css:28, src/pages/studio.css:32 (h1 com 42/80/80px, 3 títulos de passo com 46px e Passo 1 em y=773 a 1366)
- Mudança: Em src/pages/studio.css: (1) .studio-hero, padding-block de clamp(48px, 7vw, 96px) → var(--space-6). (2) .studio-hero h1, de clamp(2.6rem, 6vw, 5rem) → var(--text-page), line-height 1.2, letter-spacing -0.02em, font-weight 700. (3) .studio-section__heading h2, de clamp(1.9rem, 3.4vw, 3rem) → var(--text-section), line-height 1.3, letter-spacing -0.01em. (4) .studio-empty h2, de clamp(1.3rem, 2.4vw, 1.9rem), e .studio-section--note h2, de 1.3rem → var(--text-section), com os mesmos valores do papel.
- Arquivos: src/pages/studio.css
- Aceite: Em /estudio: h1 = 24px (hoje 42/80/80), todos os h2 = 18px (hoje 46 nos passos) e o título Seu logo em y de no máximo 560 a 1366 (hoje 773).
- Impacto: M · Esforço: P · Risco: B
- Depende de: E040, E041
- Status: [ ]

<a id="e080"></a>

### E080 — Reduzir os títulos da gaveta e das janelas

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: A gaveta tem 520px de largura e título de 32px, e as janelas de filtro, limpar seleção e conta repetem títulos de 24 a 32px.
- Usuário percebe: O título da gaveta deixa de ocupar o espaço dos produtos.
- Evidência: src/styles.css:895, src/styles.css:1002, src/styles.css:1011, src/styles.css:2157, src/components/saved-selections.css:35 (5 regras com títulos entre 23 e 32px)
- Mudança: font-size → var(--text-section), line-height var(--text-section-line), letter-spacing var(--text-section-tracking) e font-weight var(--text-section-weight) em 4 regras: .quote-drawer__header h2 (de 2rem), .quote-clear-confirmation h3 (de clamp(1.45rem, 4vw, 1.9rem)), .filter-drawer__header h2 (de 1.5rem) e .saved-selections__dialog h2 (de 2rem). No estado vazio, .quote-drawer__empty h3 de 2rem → var(--text-page), com var(--text-page-line), var(--text-page-tracking) e var(--text-page-weight). A janela .customer-confirmation fica na E106.
- Arquivos: src/styles.css; src/components/saved-selections.css
- Aceite: Com a gaveta aberta: h2 = 18px (hoje 32) e, sem itens, título vazio = 24px (hoje 32). Título da gaveta de filtros = 18px (hoje 24). Título das janelas de Seleções salvas = 18px (hoje 32).
- Impacto: M · Esforço: P · Risco: B
- Depende de: E040
- Status: [ ]

<a id="e081"></a>

### E081 — Subir para 12px os textos do cabeçalho, do destaque da home e do rodapé

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: A barra do topo, os selos de seção, o menu do celular, o destaque da home e o rodapé usam letra de 10 a 11,8px.
- Usuário percebe: Telefone, horário, endereço e links do rodapé ficam legíveis em todas as páginas.
- Evidência: src/styles.css:285, src/styles.css:1698, src/styles.css:1718, src/styles.css:1760, src/styles.css:1770, src/styles.css:1350, src/styles.css:1376, src/styles.css:1424 (13 regras: 9 no cabeçalho e destaque, 4 no rodapé e na página legal. Na home, 52% dos textos têm menos de 12px)
- Mudança: Em src/styles.css, font-size → var(--text-caption) em .section-kicker, .utility-bar, .mobile-nav__task-label, .hero__eyebrow, .hero__quick-links, .hero__sticker span, .signal-strip p span, .legal-hero p, .footer-grid h2 e .footer-bottom. Links e textos do rodapé (.footer-grid a, .footer-grid span), de 0.74rem → var(--text-body). As versões antigas de .section-kicker (linha 173) e .utility-bar (linha 232) são anuladas pelas linhas 1698 e 1718: se a E046 já apagou a fonte delas, nada a fazer. Busca: `grep -nE '^ *\.(section-kicker|utility-bar|mobile-nav|hero__|signal-strip p span|footer-|legal-hero)' src/styles.css`. Não alterar .utility-bar a, travada por tests/ui/pagina-atual-e-aviso.test.ts, nem os 44px de .footer-grid a, travados por tests/ui/alvos-e-rodape.test.ts.
- Arquivos: src/styles.css
- Aceite: `grep -E '^ *\.(section-kicker|utility-bar|mobile-nav|hero__|signal-strip p span|footer-|legal-hero)' src/styles.css | grep -cE 'font-size: ?0?\.(6[0-9]*|7|7[0-4][0-9]*)rem'` dá 0 (hoje 13). A barra do topo continua em uma linha em 1366.
- Impacto: A · Esforço: P · Risco: M
- Depende de: E040
- Status: [ ]

<a id="e082"></a>

### E082 — Subir para 12px os textos dos cartões, filtros e bandeja de comparação

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: Referência, etiquetas, filtros, ordenação e a bandeja de comparação usam letra de 10 a 11,8px.
- Usuário percebe: Código do produto, filtros e dados da comparação ficam legíveis e mais fáceis de tocar.
- Evidência: src/styles.css:374, src/styles.css:382, src/styles.css:2401, src/styles.css:526, src/styles.css:552, src/styles.css:2125, src/styles.css:2204, src/styles.css:411 (35 regras: 7 nos cartões, 20 nos filtros e 8 na bandeja. No catálogo, 68% dos textos têm menos de 12px)
- Mudança: Em src/styles.css, font-size → var(--text-caption) nas 35 regras, com estas exceções → var(--text-body): .sort-control select, .filter-search input, .category-tree__row label, .color-filter button, .material-filter label, .boolean-filter strong, .active-filters button, .filter-group__heading button, .filter-show-more e .compare-tray__duel-link. Seletores: .product-card*, .consult-label (linha 459), .category-card*, .badge, .compare-tray*, .filter-*, .sort-control*, .active-filters*, .catalog-share, .category-tree*, .color-filter*, .material-filter*, .boolean-filter* e o contador em várias linhas perto da linha 2204. O campo de busca do celular segue em 16px por causa de tests/scripts/campo-sem-zoom.test.ts. Os botões de .profile-filter são da E089. A disposição da nota de ordenação é da E062.
- Arquivos: src/styles.css
- Aceite: `grep -E '^ *\.(product-card|category-card|badge|compare-tray|filter-|sort-control|active-filters|catalog-share|category-tree|color-filter|material-filter|boolean-filter)' src/styles.css | grep -cE 'font-size: ?0?\.(6[0-9]*|7|7[0-4][0-9]*)rem'` dá 0 (hoje 33, mais o contador em várias linhas e .consult-label, que a busca não pega). Em /catalogo, 0 texto abaixo de 12px em .product-card, nos filtros (menos .profile-filter, da E089) e na bandeja. A bandeja continua com até 380px de altura no celular (e2e/smoke.spec.ts:1579).
- Impacto: A · Esforço: M · Risco: M
- Depende de: E040
- Status: [ ]

<a id="e083"></a>

### E083 — Subir para 12px os textos da página do produto

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: A ficha do produto e os blocos de pack, técnicas, prazo, prévia e combina com usam letra de 10 a 11,8px.
- Usuário percebe: Referência, cor, quantidade, prazo e técnica de gravação ficam legíveis na hora de decidir.
- Evidência: src/styles.css:705, src/styles.css:716, src/styles.css:742, src/styles.css:769, src/styles.css:811, src/styles.css:3010, src/styles.css:3075, src/styles.css:3082 (28 regras: 17 na ficha e 11 nos extras. 44% dos textos da página têm menos de 12px)
- Mudança: Em src/styles.css, font-size → var(--text-caption) nas 28 regras, com estas exceções → var(--text-body): .share-button, .color-picker__options .color-none, .product-limits dt, .techniques__jargon e .lead-time__source. Busca: `grep -nE '^ *\.(product-(info|code|limits|quantity|reassurance|life|facts|materials|ideas|pack|share)|share-button|share-action|quote-explainer|color-picker|usage-check|techniques|lead-time|pairs-with|see-brand|progress-trail)' src/styles.css`. A etiqueta .suppression-tag (linha 2995) é do back-office e entra na E085.
- Arquivos: src/styles.css
- Aceite: O comando de busca acima, seguido de | `grep -cE 'font-size: ?0?\.(6[0-9]*|7|7[0-4][0-9]*)rem'`, dá 0 (hoje 28). Em /produto/:slug, 0 texto abaixo de 12px dentro de .product-detail. e2e/product-detail.spec.ts segue verde: base das especificações abaixo de 1300px (hoje 1261).
- Impacto: A · Esforço: M · Risco: M
- Depende de: E040
- Status: [ ]

<a id="e084"></a>

### E084 — Subir para 12px os textos da gaveta, do orçamento e da confirmação

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: No caminho do pedido, da gaveta à confirmação, 72 regras usam letra de 10 a 11,8px.
- Usuário percebe: Rótulos, ajudas, avisos e mensagens de erro do formulário principal deixam de exigir zoom.
- Evidência: src/styles.css:913, src/styles.css:944, src/styles.css:971, src/styles.css:1048, src/styles.css:1151, src/styles.css:1167, src/styles.css:1220, src/styles.css:1292 (72 regras: 22 na gaveta, 46 no orçamento e 4 na confirmação. No orçamento, 72% a 75% dos textos têm menos de 12px)
- Mudança: Em src/styles.css, regra de conversão. Dicas, contadores, metadados, etiquetas e números de etapa → var(--text-caption). Viram var(--text-body): campos e chips (.drawer-item__decision select, .quote-reason__chip, .quote-reason__text input), consentimento (.logo-consent__choice, .privacy-check), rótulos (.form-field label, .briefing-assets__toolbar label > span), erros (.field-error, .submit-error, .submit-error__recovery), avisos (.quote-draft-resume, .quote-draft-notice, .quote-drawer__notice, .quote-item__unavailable, .briefing-assets__warning), botões e links (.quote-print-button, .quote-section-heading > button, .add-more-link, .selection-undo, os botões de desfazer e apagar rascunho) e o texto dos próximos passos (.sp-next li small, .sp-confirm small). Lista: `grep -nE '^ *\.(quote-(drawer|reason|print|steps|section|draft|item|campaign|submit)|drawer-|logo-consent|conversation-form__(draft|discard|undo)|customer-item|add-more|form-field|field-|char-count|briefing-assets|privacy-check|submit-error|selection-undo|success-page|sp-)' src/styles.css`. No mesmo PR, ajustar tests/ui/etapas-do-orcamento-contraste.test.ts, que trava .quote-steps small em font-size: .74rem. A altura do seletor Decisão fica na E100.
- Arquivos: src/styles.css; tests/ui/etapas-do-orcamento-contraste.test.ts
- Aceite: O comando de lista acima, seguido de | `grep -cE 'font-size: ?0?\.(6[0-9]*|7|7[0-4][0-9]*)rem'`, dá 0 (hoje 72). 0 texto com menos de 12px em .quote-drawer, no main de /orcamento e no de /orcamento/enviado/:id, em 375, 1366 e 1920.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E040
- Status: [ ]

<a id="e085"></a>

### E085 — Subir para 12px os textos da conta, do admin e das seleções

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: Status, protocolo, datas e dados dos pedidos na conta e no admin, além das seleções salvas e compartilhadas, usam letra de 10 a 11,8px.
- Usuário percebe: Protocolo, prazo, contato e detalhes da seleção ficam legíveis no uso diário.
- Evidência: src/styles.css:2518, src/styles.css:2519, src/styles.css:2529, src/styles.css:2576, src/styles.css:2995, src/pages/customer-quote.css:5, src/components/saved-selections.css:13, src/pages/sharedselection.css:23 (36 regras: 25 em styles.css, 1 em customer-quote.css, 5 em saved-selections.css e 5 em sharedselection.css. Na fila de orçamentos, 76% dos textos têm menos de 12px)
- Mudança: Regra de conversão. Status, datas, protocolo, contadores e rótulos de seção → var(--text-caption). Viram var(--text-body): .customer-quote-card dl div, .customer-quote-card__wait, .customer-detail-items p, .customer-timeline p, .customer-proposals span, .customer-adjustment label, .customer-dashboard__filters form > label e .form-field > label, .customer-auth-links button, .customer-dashboard-hero__account button, .customer-auth-card .form-field small, .customer-pagination span, .saved-selections__save label, .saved-selections__card p, .saved-selections__actions button e .shared-selection__grid a. A etiqueta .suppression-tag → var(--text-caption). Em customer-quote.css, .customer-quote-session → var(--text-body). Lista: `grep -nE 'font-size: ?0?\.(6[0-9]*|7|7[0-4][0-9]*)rem' nos 3 arquivos menores e`, em styles.css, nas regras que começam por .customer- e .suppression-tag. A regra .customer-item-priority é da E084.
- Arquivos: src/styles.css; src/pages/customer-quote.css; src/components/saved-selections.css; src/pages/sharedselection.css
- Aceite: `grep -E '^ *\.(customer-[^i]|suppression-tag)' src/styles.css | grep -cE 'font-size: ?0?\.(6[0-9]*|7|7[0-4][0-9]*)rem'` dá 0 (hoje 25) e a mesma busca nos outros 3 arquivos soma 0 (hoje 11). 0 texto com menos de 12px no main de /admin/orcamentos, /admin/contatos, /minha-conta e /selecoes/compartilhada.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E040
- Status: [ ]

<a id="e086"></a>

### E086 — Subir para 12px os textos do montador de kit e das datas

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: O montador de kit, a página de datas e a janela de detalhe da data usam letra de 10 a 11,8px.
- Usuário percebe: Nome das peças, botões do calendário, prazos e sugestões da data ficam legíveis.
- Evidência: src/pages/kit-builder.css:39, src/pages/kit-builder.css:62, src/pages/kit-builder.css:90, src/pages/commemorative.css:53, src/pages/commemorative.css:73, src/pages/commemorative.css:82, src/styles.css:2738, src/styles.css:2741 (45 regras: 20 em kit-builder.css, 17 em commemorative.css e 8 em styles.css. No montador, 59% dos textos têm menos de 12px)
- Mudança: Regra de conversão: rótulos em caixa-alta, códigos, contadores e datas → var(--text-caption). Descrições, mensagens, rótulos de campo e botões → var(--text-body). Viram body no kit-builder.css: .kit-builder__box, .kit-builder__message, .kit-builder__identity label, .kit-builder__custom small, .kit-template-grid button small, .kit-builder-summary p, .kit-builder-summary__draft e .kit-builder-summary__undo. No commemorative.css: .dates-search button, .dates-view button, .dates-results-meta button, .commemorative-card__actions button e .dates-sources p. Em styles.css: .occasion-detail__ideas p, .occasion-detail__ideas a e os botões de .occasion-detail__actions e __calendar-actions. As 32 restantes vão para caption, inclusive .dates-months button span e .dates-calendar__day button. Lista: `grep -nE 'font-size: ?0?\.(6[0-9]*|7|7[0-4][0-9]*)rem'` nos arquivos.
- Arquivos: src/pages/kit-builder.css; src/pages/commemorative.css; src/styles.css
- Aceite: A busca acima dá 0 em kit-builder.css (hoje 20) e 0 em commemorative.css (hoje 17). `grep -E '^ *\.occasion-detail' src/styles.css | grep -cE` com a mesma expressão dá 0 (hoje 8). Em 390px, o calendário não corta nome de data nem cria rolagem lateral.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E040
- Status: [ ]

<a id="e087"></a>

### E087 — Subir para 12px os textos do contato, da busca e do guia de brindes

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: Rótulos e mensagens do formulário de conversa, sugestões da busca e o guia Encontre o brinde usam letra de 10 a 11,8px.
- Usuário percebe: Rótulos dos campos, avisos de erro e opções do guia ficam fáceis de ler.
- Evidência: src/styles.css:2256, src/styles.css:2264, src/styles.css:2271, src/styles.css:2273, src/styles.css:2318, src/styles.css:2359, src/styles.css:2395, src/pages/contact.css:4 (20 regras: 9 do formulário, 10 da busca e do guia, 1 em contact.css. No contato, 51% dos textos têm menos de 12px)
- Mudança: font-size → var(--text-body) em .conversation-field label, .conversation-field__error, .conversation-consent, .conversation-form__submit, .conversation-form__message, .brief-finder__options > button small, .brief-finder__reset, .campaign-context p e .campaign-signals li. font-size → var(--text-caption) em .conversation-section__kicker, .conversation-field label span, .conversation-field small, .conversation-section__footnote, .search-suggestions button small, .brief-finder__progress button, .brief-finder__question > span, .bf-head > span, .bf-grid article small, .bf-trust e .contact-card small. O seletor de canal sem estilo fica na E098. Os textos de rascunho deste formulário já entram na E084.
- Arquivos: src/styles.css; src/pages/contact.css
- Aceite: `grep -E '^ *\.(conversation-(section|field|consent|form__(submit|message))|search-suggestions|brief-finder|bf-|campaign-(context|signals))' src/styles.css | grep -cE 'font-size: ?0?\.(6[0-9]*|7|7[0-4][0-9]*)rem'` dá 0 (hoje 19). A mesma expressão em contact.css dá 0 (hoje 1).
- Impacto: A · Esforço: P · Risco: B
- Depende de: E040
- Status: [ ]

<a id="e088"></a>

### E088 — Subir para 12px os textos do feed, da revista e da aprovação

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: O contador da barra do feed tem 9,6px, o menor texto do site, e revista, seleção rápida e aprovação têm rótulos de 11 a 11,8px.
- Usuário percebe: O número de itens no feed e os dados de quem aprova pelo link ficam legíveis no celular.
- Evidência: src/components/feed/feed.css:236, src/components/feed/feed.css:229, src/components/feed/feed.css:352, src/components/magazine/magazine.css:42, src/pages/swipe.css:162, src/pages/approval.css:42, src/pages/approval.css:72, src/components/approval-presentation.css:237 (17 regras: 5 no feed, 3 na revista, 3 na seleção rápida, 5 na aprovação e 1 na apresentação)
- Mudança: font-size → var(--text-caption) nas 17 regras. Única exceção: .approval__usage small, de .74rem → var(--text-body). Lista: `grep -nE 'font-size: ?0?\.(6[0-9]*|7|7[0-4][0-9]*)rem' nos 5 arquivos`. Se o rótulo da barra do feed não couber em 320px, reduzir só o espaço lateral do botão, nunca a letra. A folha de impressão approval-print.css fica fora.
- Arquivos: src/components/feed/feed.css; src/components/magazine/magazine.css; src/pages/swipe.css; src/pages/approval.css; src/components/approval-presentation.css
- Aceite: A busca acima soma 0 nos 5 arquivos (hoje 17). Em /feed a 390px, 0 texto abaixo de 12px, e e2e/feed-viewports.mobile.spec.ts segue verde com a barra inteira em 320px.
- Impacto: M · Esforço: P · Risco: M
- Depende de: E040
- Status: [ ]

<a id="e089"></a>

### E089 — Zerar os textos abaixo de 12px nas telas restantes

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: Catálogos, ideias, tendências, duelo, blocos da home e telas pequenas ainda têm 48 regras com letra de 10 a 11,8px.
- Usuário percebe: Nenhum texto do site fica pequeno demais para ler, em nenhuma tela.
- Evidência: src/styles.css:23, src/styles.css:433, src/styles.css:1905, src/styles.css:1984, src/pages/idea.css:52, src/pages/duel.css:13, src/components/brand/brand-kit-account.css:23, tests/ui/estilos-legibilidade.test.ts:18 (48 regras: 21 em styles.css, 10 em idea.css, 6 em duel.css, 2 em trends.css e 9 em outros 7 arquivos. Em /catalogos, 61% dos textos têm menos de 12px)
- Mudança: font-size → var(--text-caption), com estas exceções → var(--text-body): .catalog-quick-searches button e a base dos chips (.catalog-theme-filter button, .dates-audiences button, .profile-filter button) em styles.css. Em idea.css, .idea-ai__label, .idea-ai__bands legend e .idea-index__action. Em duel.css, .duel__crown, .duel__meta e .duel__encerrar. Em logo-upload.css, .brand-logo-upload__roles button. Lista: `grep -rnE --include=*.css 'font-size: ?0?\.(6[0-9]*|7|7[0-4][0-9]*)rem' src`. No mesmo PR, em tests/ui/estilos-legibilidade.test.ts, subir o piso de 0.625 → 0.75 e trocar expect(tamanhosRem).toContain(0.625) por toContain(0.75) ou por outro tamanho que ainda exista na folha. Se o orçamento de CSS de scripts/check-performance-budget.mjs estourar, recalibrar o teto no mesmo PR com o valor medido.
- Arquivos: src/styles.css; src/pages/catalogs.css; src/pages/idea.css; src/pages/trends.css; src/pages/duel.css; src/pages/home.css; src/pages/about.css; src/pages/studio.css; src/components/brand/brand-kit-account.css; src/components/brand/logo-upload.css; src/components/social/sectorDemand.css; tests/ui/estilos-legibilidade.test.ts
- Aceite: `grep -rnE --include=*.css 'font-size: ?0?\.(6[0-9]*|7|7[0-4][0-9]*)rem' src | grep -vc approval-print` dá 0 (antes da onda de letras, 314; ao começar esta etapa, 48). tests/ui/estilos-legibilidade.test.ts passa com piso de 0.75rem.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E040, E081, E082, E083, E084, E085, E086, E087, E088
- Status: [ ]

<a id="e090"></a>

### E090 — Trocar os tamanhos de letra soltos de 12 a 27px pelos papéis

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: Entre 12 e 27px há mais de 40 tamanhos de letra diferentes escritos à mão para poucos papéis de texto.
- Usuário percebe: Textos e títulos do mesmo nível passam a ter o mesmo tamanho.
- Evidência: src/styles.css:188, src/styles.css:644, src/styles.css:186, src/styles.css:787, src/styles.css:1807, src/styles.css:1839, src/pages/idea.css:28, src/pages/kit-builder.css:31 (396 linhas fora da impressão: 304 de 12,2 a 14,9px, 39 de 15 a 17px (sem contar 16) e 53 de 17,1 a 27px) · NÃO VERIFICADO VISUALMENTE
- Mudança: Fora de src/pages/approval-print.css, um commit por faixa. (1) 0.76 a 0.78rem → var(--text-caption), exceto botão e link clicável, que vão → var(--text-body). 0.8 a 0.93rem → var(--text-body). (2) 0.94 a 1.0625rem → var(--text-body-lg). Títulos de cartão nessa faixa → var(--text-section): .drawer-item__name, .customer-detail-items h3, .customer-quote-data-card h3, .customer-privacy-card__title, .product-overview h2 e .shared-selection__grid h2. (3) 1.07 a 1.65rem → var(--text-section), inclusive .saved-selections__empty h3 e .trends-empty h3, que a E105 mantém em 18px. Exceções da faixa 3 → var(--text-page): .duel-state h1, .kit-builder-summary dd e .approval__quantity. Ao trocar título, pôr também a altura de linha, o espaçamento de letra e o peso do papel. Listas: os 3 comandos do aceite. Não tocar na regra de 16px dos campos no celular, travada por tests/scripts/campo-sem-zoom.test.ts. No mesmo PR, em tests/ui/estilos-legibilidade.test.ts, o caso 'mede o piso de verdade' troca suas duas verificações (mais de 100 tamanhos em rem e presença de 0.625) pela contagem de font-size: var(--text-, maior que 100. Se a E089 já tiver trocado a de 0.625, ajustar só a outra. Se o teto de CSS de scripts/check-performance-budget.mjs estourar, recalibrar com o valor medido.
- Arquivos: src/styles.css; src/pages/*.css; src/components/**/*.css; tests/ui/estilos-legibilidade.test.ts
- Aceite: Fora de approval-print.css, 3 buscas com `grep -rnE --include=*.css em src` dão 0: 'font-size: ?0?\.(7[6-9]|8[0-9]*|9[0-3][0-9]*)rem' (hoje 304), 'font-size: ?(0?\.9[4-9][0-9]*|1\.0[1-6][0-9]*)rem' (hoje 39) e 'font-size: ?1\.(0[7-9]|[1-6])[0-9]*rem' (hoje 53). `npx vitest run tests/ui/estilos-legibilidade.test.ts` passa.
- Impacto: A · Esforço: G · Risco: M
- Depende de: E040, E089
- Status: [ ]

<a id="e091"></a>

### E091 — Padronizar o respiro das seções da vitrine

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: As seções da vitrine têm de 109 a 128px de vazio em cima e embaixo, e vários blocos calculam o próprio respiro.
- Usuário percebe: Há menos vazio entre os blocos e menos rolagem até o próximo assunto.
- Evidência: src/styles.css:171, src/styles.css:2020, src/styles.css:2229, src/styles.css:2291, src/styles.css:2403, src/styles.css:2632, src/pages/catalogs.css:55, src/pages/catalogs.css:69 (.section com 109px a 1366, 128px a 1920 e 68px no celular. No CSS todo, 77 usos de clamp em espaço, 73 distintos)
- Mudança: padding-block nos blocos de vitrine: 64px no desktop e 48px no celular. (1) .section, de clamp(72px, 8vw, 128px) → var(--space-8), e na regra de @media (max-width: 47.5em), de 68px → var(--space-7) na linha 2020, que é a que vale. A regra igual da linha 1485 (74px) está anulada: apagar, se a E047 ainda não tiver apagado. (2) .conversation-section, de clamp(78px, 9vw, 138px) clamp(54px, 7vw, 92px) → var(--space-8) var(--space-7), e no celular, de 72px 48px → var(--space-7). (3) .contextual-faq, de clamp(58px, 7vw, 95px) → var(--space-8), e no celular, de 52px → var(--space-7). (4) .idea-landing-next > .container, de 75px → var(--space-8). (5) .catalogs-cta, de clamp(68px, 9vw, 126px) 0 → var(--space-8) 0, e .catalogs-hero__copy, padding-bottom de clamp(60px, 8vw, 100px) → var(--space-7). (6) .idea-ai-hero e .idea-ai → var(--space-7). Os topos com título próprio já saem nas E062 a E068, E075, E076 e E079. A conta fica na E111 e o detalhe do orçamento na E114.
- Arquivos: src/styles.css; src/pages/catalogs.css; src/pages/idea.css
- Aceite: O padding vertical calculado de .section é 64px em 1366 e 1920 (hoje 109 e 128) e 48px em 390 (hoje 68). `grep -c 'padding-block: clamp(72px, 8vw, 128px)' src/styles.css` dá 0 (hoje 1).
- Impacto: A · Esforço: M · Risco: M
- Depende de: E041
- Status: [ ]

<a id="e092"></a>

### E092 — Levar os espaços pequenos do styles.css para a escala

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: Margens e vãos de 3 a 19px usam 11 medidas quase iguais no styles.css.
- Usuário percebe: Itens de uma mesma lista passam a ter a mesma distância entre si.
- Evidência: src/styles.css:188, src/styles.css:420, src/styles.css:552, src/styles.css:644, src/styles.css:1035, src/styles.css:1117, tests/scripts/areas-seguras-e-camadas.test.ts:1, tests/ui/pagina-atual-e-aviso.test.ts:1 (558 valores de 3 a 19px fora de 4, 8, 12 e 16 em margin, padding e gap de src/styles.css) · NÃO VERIFICADO VISUALMENTE
- Mudança: Só em margin, padding e gap: 3, 5 → var(--space-1). 6, 7, 9 → var(--space-2). 10, 11, 13 → var(--space-3). 14, 15, 17, 18, 19 → var(--space-4). Valor negativo usa calc(var(--space-N) * -1). Valores de 0 a 2px ficam. Não mexer em top, right, width, height nem em regras de impressão. Dentro de max() com env(), trocar só o número. O 62px de body:has(.mobile-selection-fab) .compare-tray fica, porque deriva da altura do botão. Fazer em commits por trecho do arquivo. Trocar também os literais 4, 8, 12 e 16 é permitido na mesma regra tocada. No mesmo PR, ajustar 2 testes que travam o texto atual: tests/scripts/areas-seguras-e-camadas.test.ts (padding-block: 14px max(18px, ...) da .compare-tray) e tests/ui/pagina-atual-e-aviso.test.ts (padding-block: 6px de .utility-bar a). Se o teto de CSS de scripts/check-performance-budget.mjs estourar, recalibrar com o valor medido.
- Arquivos: src/styles.css; tests/scripts/areas-seguras-e-camadas.test.ts; tests/ui/pagina-atual-e-aviso.test.ts
- Aceite: node -e 'let n=0;for(const m of require("fs").readFileSync("src/styles.css","utf8").replace(/\/\*[^]*?\*\//g,"").matchAll(/(?<![\w-])(margin|padding|gap|row-gap|column-gap)[a-z-]*\s*:\s*([^;}]+)/g))for(const v of m[2].replace(/(clamp|calc|max|min|env)\(.*/,"").matchAll(/(\d*\.?\d+)(px|rem)\b/g)){const p=v[1]*(v[2]=="rem"?16:1);if(p>=3&&p<=19&&![4,8,12,16].includes(p))n++}console.log(n)' dá 0 (hoje 558). e2e/viewports.spec.ts segue sem rolagem lateral em 360px.
- Impacto: M · Esforço: G · Risco: M
- Depende de: E041
- Status: [ ]

<a id="e093"></a>

### E093 — Levar os espaços grandes do styles.css para a escala

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: Blocos e cartões usam 20, 22, 25, 26, 28, 30, 34, 42, 54, 58, 60, 70, 80 e 110px sem critério.
- Usuário percebe: Margens de cartões e blocos ficam iguais em telas parecidas.
- Evidência: src/styles.css:1027, src/styles.css:1029, src/styles.css:2507, src/styles.css:2509, src/styles.css:2516, src/styles.css:2549, src/styles.css:2618 (253 valores fixos de 20px ou mais fora de 24, 32, 48 e 64 em margin, padding e gap de src/styles.css, mais 38 linhas com clamp) · NÃO VERIFICADO VISUALMENTE
- Mudança: Só em margin, padding e gap: 20 a 28 → var(--space-5). 30 a 38 → var(--space-6). 40 a 55 → var(--space-7). 56 ou mais → var(--space-8). Valor negativo usa calc(var(--space-N) * -1). Nos clamps que sobrarem, manter o meio e trocar as pontas pela mesma tabela: clamp(24px, 5vw, 36px) → clamp(var(--space-5), 5vw, var(--space-6)). Se as duas pontas caírem no mesmo token, usar só o token. Não alterar scroll-padding-top nem top com calc, travados por tests/ui/altura-do-cabecalho.test.ts, nem o 62px da .compare-tray. Os pontos já trocados pelas etapas de título e pela E091 ficam como estão. Se o teto de CSS de scripts/check-performance-budget.mjs estourar, recalibrar com o valor medido.
- Arquivos: src/styles.css
- Aceite: node -e "const c=require('fs').readFileSync('src/styles.css','utf8').replace(/\/\*[\s\S]*?\*\//g,'');let n=0;for(const m of c.matchAll(/(?<![\w-])(?:margin|padding|gap|row-gap|column-gap)[a-z-]*\s*:\s*([^;}]+)/g)){let v=m[1],w;do{w=v;v=v.replace(/[a-z-]+\([^()]*\)/g,'')}while(v!==w);for(const x of v.matchAll(/(\d+(?:\.\d+)?)px/g)){const p=+x[1];if(p>=20&&![24,32,48,64].includes(p))n++}}console.log(n)" dá 0 (hoje 253). `grep -cE '(margin|padding|gap)[a-z-]*: *[^;]*clamp\([0-9]' src/styles.css` dá 0 (hoje 38). e2e/viewports.spec.ts segue sem rolagem lateral em 360px.
- Impacto: M · Esforço: G · Risco: M
- Depende de: E041, E091
- Status: [ ]

<a id="e094"></a>

### E094 — Levar os espaços dos arquivos de página e componente para a escala

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: Fora do styles.css, 32 arquivos somam 562 espaços fora da escala, inclusive valores como 0,35, 0,6 e 0,85rem.
- Usuário percebe: As telas passam a ter o mesmo ritmo de espaços.
- Evidência: src/pages/commemorative.css:27, src/pages/kit-builder.css:42, src/pages/quiz.css:91, src/components/account/my-kits.css:27, src/components/account/my-kits.css:6, src/components/saved-selections.css:34, src/pages/catalogs.css:59 (562 valores fora da escala: commemorative 65, kit-builder 60, idea 39, approval 32, feed 32, quiz 30, saved-selections 29, magazine 27, swipe 21, logo-upload 20, sharedselection 19 e outros 21 arquivos) · NÃO VERIFICADO VISUALMENTE
- Mudança: Só em margin, padding e gap, converter rem em px (x16) e aplicar a tabela: 3, 5 → var(--space-1). 6 a 9 → var(--space-2). 10 a 13 → var(--space-3). 14 a 19 → var(--space-4). 20 a 28 → var(--space-5). 30 a 38 → var(--space-6). 40 a 55 → var(--space-7). 56 ou mais → var(--space-8). Valores de 0 a 2px ficam. Valor quebrado vai para o token mais próximo. Negativo usa calc(var(--space-N) * -1). Nos clamps, manter o meio e trocar as pontas pela tabela, como na E093. Um commit por arquivo, na ordem da contagem. Fora: src/pages/approval-print.css e os blocos @media print. Se o teto de CSS de scripts/check-performance-budget.mjs estourar, recalibrar com o valor medido.
- Arquivos: src/pages/*.css; src/components/**/*.css (exceto src/pages/approval-print.css)
- Aceite: Na raiz do projeto: node -e "const fs=require('fs'),P=require('path'),pc=require('postcss');let n=0;const w=d=>fs.readdirSync(d,{withFileTypes:true}).forEach(e=>{const f=P.join(d,e.name);if(e.isDirectory())return w(f);if(!/\.css$/.test(f)||/approval-print/.test(f))return;pc.parse(fs.readFileSync(f,'utf8')).walkDecls(/^(margin|padding|gap|row-gap|column-gap)/,x=>{for(let p=x.parent;p;p=p.parent)if(p.name=='media'&&/print/.test(p.params))return;for(const m of x.value.replace(/(clamp|calc|max|min|env)\(.*\)/g,'').matchAll(/(\d*\.?\d+)(px|rem)/g)){const v=m[1]*(m[2]=='rem'?16:1);if(v>=3&&![4,8,12,16,24,32,48,64].includes(v))n++}})});w('src/pages');w('src/components');console.log(n)" imprime 0 (hoje 562). e2e/viewports.spec.ts e e2e/feed-viewports.mobile.spec.ts seguem verdes.
- Impacto: M · Esforço: G · Risco: M
- Depende de: E041, E091
- Status: [ ]

<a id="e095"></a>

### E095 — Migrar os cantos arredondados para os quatro tokens

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: Cantos de 7, 9, 10, 11, 13, 14, 15, 16, 17, 20, 22, 24 e 28px convivem com os 3 tamanhos do padrão.
- Usuário percebe: Campo, botão e cartão lado a lado passam a ter o mesmo desenho de canto.
- Evidência: src/styles.css:17, src/styles.css:552, src/styles.css:1803, src/styles.css:2516, src/pages/kit-builder.css:42, src/components/account/my-kits.css:6, tests/ui/chip-de-filtro-unico.test.ts:16, e2e/product-detail.spec.ts:52 (377 linhas com canto escrito à mão. 213 usos fora de 8, 12, 18 e redondo: 10px 46, 14px 29, 16px 16, 20px 15, 9px 14, 22px 9, 24px 8)
- Mudança: border-radius: 2 a 9px → var(--radius-sm). 10 a 14px → var(--radius-md). 15 a 30px → var(--radius). 99px e 999px → var(--radius-full). Valores em rem seguem a mesma tabela (x16). Cantos diferentes entre si usam os tokens canto a canto: 22px 22px 0 0 → var(--radius) var(--radius) 0 0. Ficam: 50% em círculo, 0, 0.08em de FoldText.css, a forma 44% 56% 62% 38% e a impressão (approval-print.css). Lista: `grep -rnE --include=*.css 'border-radius: *[^;]*[0-9](px|rem)' src`. No mesmo PR: tests/ui/chip-de-filtro-unico.test.ts procura a base por border-radius: 999px e passa a procurar border-radius: var(--radius-full); e2e/product-detail.spec.ts espera radius '20px' nos 2 painéis e passa a esperar '18px'.
- Arquivos: src/styles.css; src/pages/*.css; src/components/**/*.css; tests/ui/chip-de-filtro-unico.test.ts; e2e/product-detail.spec.ts
- Aceite: `grep -rnE --include=*.css 'border-radius: *[^;]*[0-9](px|rem)' src | grep -vc approval-print` dá 0. A forma simples, `grep -rnE --include=*.css 'border-radius: *[0-9.]+(px|rem)' src`, sai de 377 e só retorna approval-print.css.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E042
- Status: [ ]

<a id="e096"></a>

### E096 — Migrar as sombras duras e difusas para os três tokens

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: Sombras duras vão de 2 a 18px em várias cores e 8 beges quase iguais, e as sombras de janelas são escritas à mão em 14 regras.
- Usuário percebe: Cartões e janelas do mesmo tipo passam a ter a mesma sombra.
- Evidência: src/styles.css:1803, src/styles.css:2516, src/styles.css:2755, src/styles.css:3067, src/styles.css:872, src/styles.css:1019, src/pages/commemorative.css:17, src/pages/swipe.css:105 (87 sombras duras escritas à mão, 14 difusas e 3 mistas)
- Mudança: Duras: até 5px, qualquer cor → var(--shadow-hard-sm). 6px ou mais → var(--shadow-hard) em bloco de destaque, ou var(--shadow-hard-sm) quando o fundo atrás for azul. Bege em cartão, de qualquer tamanho → var(--shadow-hard-sm). 3px 3px 0 transparent → none. Difusas → var(--shadow-lg): .compare-tray, .quote-drawer, .quote-clear-confirmation, .mobile-selection-fab, .filter-drawer, .filter-drawer__footer, .occasion-detail, .see-brand__sheet, .product-share, swipe.css (linha 105) e magazine.css (linha 503). No hover de .button--green (linha 2872), a difusa → var(--shadow-hard-sm), igual ao botão parado. Mistas: em .hero-search:focus-within e .dates-hero__sheet, trocar só a parte difusa → var(--shadow-lg), e a dura da folha → var(--shadow-hard-sm). Em .catalogs-hero__book, manter a dura de lado negativo e trocar só a difusa. As sombras de .button--green (209) e .hero-search (331) são anuladas pelas linhas 1712 e 1756: apagar, se a E046 ainda não apagou. Ficam o anel de seleção .color-picker__options button.is-active, as sombras inset (tests/ui/menu-celular-ativo.test.ts trava uma) e as duras de deslocamento negativo. No mesmo PR, tests/ui/chip-de-filtro-unico.test.ts troca box-shadow: 3px 3px 0 var(--ink) por box-shadow: var(--shadow-hard-sm).
- Arquivos: src/styles.css; src/pages/*.css; src/components/**/*.css; tests/ui/chip-de-filtro-unico.test.ts
- Aceite: `grep -rnE --include=*.css 'box-shadow: *[0-9]+px [0-9]+px 0 ' src | wc -l` dá 0 (hoje 87). `grep -rnE --include=*.css 'box-shadow:[^;]*rgb' src` só retorna 2 linhas: o anel de seleção em styles.css e a sombra dura de .catalogs-hero__book (hoje 18).
- Impacto: M · Esforço: M · Risco: B
- Depende de: E042
- Status: [ ]

## Onda 4 · Componentes base

<a id="e097"></a>

### E097 — Fazer a prévia com a marca funcionar como janela de verdade

- Onda: 4 Componentes base
- Tipo: Correção
- Problema: A prévia se declara janela, mas abre embaixo do cabeçalho, não fecha com Esc, deixa o foco atrás e tem botão de fechar de 34px.
- Usuário percebe: A prévia abre por cima de tudo, fecha com Esc ou clique fora e devolve a pessoa ao botão de onde saiu.
- Evidência: src/components/product/SeeWithMyBrand.tsx:153, src/components/product/SeeWithMyBrand.tsx:154, src/styles.css:3023, src/styles.css:3024, src/lib/dialogLayer.ts:53, src/components/product/ShareProductSheet.tsx:199, tests/ui/fechar-unico.test.ts:13 (1 janela sem 4 de 5 comportamentos (foco inicial, Tab preso, Esc e devolução do foco). O Tab saiu em 13 de 14 passos. Botão de fechar com 34px)
- Mudança: Em SeeWithMyBrand.tsx, seguir ShareProductSheet.tsx: (1) criar layerRef e closeRef e chamar useDialogLayer({ open: aberto, layerRef, onEscape: fechar, focusOnOpen: () => closeRef.current?.focus() }), antes do retorno de indisponivel, porque é hook. (2) Renderizar com createPortal em document.body um fundo <div className="see-brand__backdrop" role="presentation" {...backdropDismissProps(fechar)}> com o painel dentro, e pôr ref={layerRef} no painel. (3) Trocar o botão .see-brand__close → <OverlayCloseButton ref={closeRef} className="see-brand__dismiss" onClick={fechar} aria-label="Fechar prévia" /> e remover o import de X. Em styles.css: criar .see-brand__backdrop com position fixed, inset 0, z-index var(--z-overlay), display grid, place-items center, padding var(--space-4) e background var(--backdrop). Em .see-brand__sheet, remover position fixed, inset, z-index e margin auto; pôr width min(100%, 560px), max-height 90dvh e border-radius var(--radius). Apagar .see-brand__close e criar .see-brand__dismiss { align-self: flex-end; }. No mesmo PR, incluir o arquivo na lista de tests/ui/fechar-unico.test.ts. Conteúdo, textos e ajuste por setas não mudam.
- Arquivos: src/components/product/SeeWithMyBrand.tsx; src/styles.css; tests/ui/fechar-unico.test.ts
- Aceite: Em /produto/:slug com área de logo: 14 toques em Tab com 0 saída do painel (hoje 13), Esc e clique no fundo fecham, o foco volta para Ver com minha marca e o topo do painel fica acima do cabeçalho. Botão de fechar com 46x46px (hoje 34x34). `grep -rc 'see-brand__close' src/styles.css` dá 0 (hoje 1). SeeWithMyBrand.save.test.tsx e e2e/account-a11y.spec.ts seguem verdes.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E041, E048
- Status: [ ]

<a id="e098"></a>

### E098 — Dar ao seletor de canal da conversa o mesmo estilo dos outros campos

- Onda: 4 Componentes base
- Tipo: Correção
- Problema: O campo Como prefere conversar? aparece como caixa branca do navegador, com 24px de altura, entre campos de 52px sem fundo.
- Usuário percebe: O campo de canal fica com o mesmo tamanho e a mesma cor dos outros.
- Evidência: src/components/ConversationForm.tsx:189, src/styles.css:2260, src/styles.css:2261, src/styles.css:2296 (1 de 5 campos sem estilo, em 2 telas (contato e home): 24px contra 52px)
- Mudança: Em src/styles.css: (1) na regra .conversation-field input, .conversation-field textarea, incluir .conversation-field select, com min-height de 52px → var(--control-lg), color de #fff → var(--on-dark) e font-size de clamp(1rem, 1.6vw, 1.2rem) → var(--text-body-lg). Fundo transparente, borda 0 e texto centralizado já vêm da regra. (2) Criar .conversation-field select option { color: var(--ink); background: var(--white); }, para a lista aberta ser legível. (3) Apagar .conversation-field input { min-height: 48px; } de @media (max-width: 47.5em), para os campos ficarem em 52px também no celular, dentro das alturas do padrão. (4) A linha de foco amarela já vem de .conversation-field:focus-within. ConversationForm.tsx não muda.
- Arquivos: src/styles.css
- Aceite: Em /contato e na home, #conversation-channel tem fundo calculado transparente e altura igual à de #conversation-name: 52px em 1366 e em 375 (hoje 24 contra 52 em 1366). Aberto, o texto das opções aparece escuro sobre branco.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E040, E043, E044
- Status: [ ]

<a id="e099"></a>

### E099 — Arrumar as colunas do rodapé no desktop e no celular

- Onda: 4 Componentes base
- Tipo: Ajuste
- Problema: O rodapé tem 5 colunas para 6 blocos, então o contato cai sozinho embaixo, e no celular tudo fica em uma coluna de 2.235px.
- Usuário percebe: Telefone e WhatsApp aparecem junto dos outros links, e o fim da página fica curto no celular.
- Evidência: src/styles.css:1365, src/styles.css:1371, src/styles.css:1378, src/styles.css:1479, src/styles.css:1576, src/styles.css:1635, src/components/Layout.tsx:386, src/components/Layout.tsx:416 (6 blocos em 5 colunas. Rodapé com 1.070px em 1366 e 1920, e 2.235px em 375)
- Mudança: Em src/styles.css: (1) .footer-grid, grid-template-columns de 1.4fr 0.7fr 0.7fr 0.7fr 1fr → 1.4fr repeat(5, minmax(0, 1fr)), e gap de 55px → var(--space-6). (2) .footer-grid > div:not(:first-child), gap de 13px → 0. Os links continuam com 44px de altura. (3) Acrescentar .footer-grid a { overflow-wrap: anywhere; } em regra separada, para o e-mail caber na coluna. A regra de 44px fica igual, travada por tests/ui/alvos-e-rodape.test.ts. (4) Em @media (max-width: 61.25em), apagar .footer-grid > div:last-child { grid-column: 2 / -1; }, para fechar 2 linhas de 3. (5) Em @media (max-width: 35em), apagar .footer-grid { grid-template-columns: 1fr; } e a regra grid-column: auto de .footer-brand e do último bloco. Assim vale a de 47.5em: duas colunas, com a marca e o último bloco na largura toda.
- Arquivos: src/styles.css
- Aceite: Em 1366 e 1920, os 6 blocos têm o mesmo topo e o rodapé tem no máximo 850px (hoje 1.070). Em 375, rodapé de no máximo 1.400px (hoje 2.235), links com 44px ou mais e sem rolagem lateral.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E041
- Status: [ ]

<a id="e100"></a>

### E100 — Igualar a altura dos campos de formulário

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: Os campos aparecem com 18 alturas diferentes, de 26 a 52px.
- Usuário percebe: Campos ficam alinhados com o botão ao lado e fáceis de tocar.
- Evidência: src/styles.css:921, src/styles.css:971, src/styles.css:986, src/styles.css:1155, src/styles.css:2473, src/styles.css:2514, src/pages/kit-builder.css:42, src/components/account/my-magazines.css:11 (125 campos em 1366px com 18 alturas. Só 16 (13%) estão em 36, 44 ou 52px)
- Mudança: min-height ou height → var(--control-md) em: styles.css .quote-drawer__campaign input (40px), .drawer-item__decision select e .quote-item__decision select (32px), .quote-reason__text input (34px), .form-field input, textarea e select (51px), .sort-control select, .pagination__select select (46px), .briefing-assets__toolbar select, .customer-dashboard__filters select (48px), .customer-quote-data-card input, .suppression-form__field input, .area-marker__search input e .area-marker__surface select. Nos outros arquivos: my-magazines.css .my-magazines__save select e input[type="text"] (sem altura hoje), saved-selections.css .saved-selections__save input (46px), relationship-moments.css, input e select do formulário (42px), logo-upload.css .brand-logo-upload__save input (46px), kit-builder.css .kit-builder__box select, .kit-builder__identity input (50px) e .kit-slot__controls input (42px), commemorative.css .dates-year select (50px), idea.css .idea-ai__bands input (40px), quiz.css, os 2 campos de 2.9rem, swipe.css .swipe-team__input e feed.css .feed-card__identity input. Acesso (.customer-auth-card e .customer-password .form-field input), de 52px → var(--control-lg). Campo de texto longo mantém a altura mínima atual: em kit-builder.css, separar .kit-builder__message textarea antes de trocar o select. Fora: caixas de marcar, buscas em pílula (E101), campos crus do admin (E102), letra do seletor Decisão (E084) e conversa (E098).
- Arquivos: src/styles.css; src/components/account/my-magazines.css; src/components/saved-selections.css; src/components/relationship-moments.css; src/components/brand/logo-upload.css; src/components/feed/feed.css; src/pages/kit-builder.css; src/pages/commemorative.css; src/pages/idea.css; src/pages/quiz.css; src/pages/swipe.css
- Aceite: Em 1366 e 375, 100% dos campos de uma linha e seletores listados medem 36, 44 ou 52px (hoje 13% de todos os campos). Seletor Decisão da gaveta com 44px (hoje 32). Campos de /orcamento com 44px (hoje 51) e de /entrar com 52px.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E044, E098
- Status: [ ]

<a id="e101"></a>

### E101 — Deixar as seis buscas em uma linha só no celular

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: No celular, seis buscas quebram em duas linhas, com o botão embaixo do campo dentro da pílula, e quatro delas não abrem o teclado de busca.
- Usuário percebe: A busca cabe em uma linha e o botão fica sempre ao lado do campo.
- Evidência: src/styles.css:1501, src/styles.css:1518, src/styles.css:2663, src/pages/catalogs.css:37, src/pages/commemorative.css:157, src/pages/kit-builder.css:123, src/components/SearchAutocomplete.tsx:176, src/pages/KitBuilderPage.tsx:558 (6 buscas em 2 linhas em 375px; 4 campos sem type=search)
- Mudança: Até 47.5em, nas buscas `.hero-search` (home), `.catalog-search` (/catalogo), `.library-search > div` (/catalogos, nome dado pela E037), `.dates-search`, `.kit-builder-search` e `.customer-dashboard__filters form > div` (conta):
  1. Caixa: de flex-wrap ou grade de 2 linhas → `display: flex; flex-wrap: nowrap; align-items: center`, altura var(--control-lg), borda `1px solid var(--line-control)`, raio de 999px → var(--radius-md). Apagar `grid-column: 1 / -1`, `width: 100%` e margens do botão nas regras de celular dessas buscas.
  2. Campo: `flex: 1; min-width: 0`.
  3. Botão de enviar: quadrado de var(--control-md), só com a lupa. No TSX, acrescentar `<Search size={20} className="search-submit__icon" aria-hidden="true" />` e pôr o texto atual em `<span className="search-submit__label">`. No celular o ícone aparece e o texto some; no desktop é o contrário. A lupa decorativa à esquerda do campo some no celular, para não haver duas.
  4. Nome acessível: `aria-label="Buscar"` nas que não têm. Manter 'Explorar produtos' na home e 'Buscar' no catálogo, porque e2e/smoke.spec.ts:901 e :451 usam esses nomes.
  5. Acrescentar `type="search"` e `enterKeyHint="search"` nos campos de CatalogsPage.tsx:240, CommemorativeDatesPage.tsx:339, KitBuilderPage.tsx:558 e CustomerAccountPage.tsx:136. O X nativo já é escondido em src/styles.css:302.
  Não mexer na regra de foco do kit, travada por tests/ui/foco-e-variantes-de-link.test.ts:19, nem no botão de limpar, travado por tests/ui/estilos-legibilidade.test.ts:41.
- Arquivos: src/styles.css; src/pages/catalogs.css; src/pages/commemorative.css; src/pages/kit-builder.css; src/components/SearchAutocomplete.tsx; src/pages/CatalogsPage.tsx; src/pages/CommemorativeDatesPage.tsx; src/pages/KitBuilderPage.tsx; src/pages/CustomerAccountPage.tsx
- Aceite: Em 375px, nas 6 buscas, o centro vertical do botão é igual ao do campo (diferença ≤ 1px), a borda direita do botão fica dentro da caixa e o botão mede 44px. Hoje as 6 têm o botão na segunda linha. `npx playwright test e2e/smoke.spec.ts` continua passando.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E037, E042, E043, E044
- Status: [ ]

<a id="e102"></a>

### E102 — Trocar os campos crus do pedido no admin pelo formulário padrão

- Onda: 4 Componentes base
- Tipo: Correção
- Problema: Reprocessar envio, publicar proposta e responder ajuste usam campos sem estilo do navegador, com rótulo e campo colados.
- Usuário percebe: O operador lê o rótulo, acerta o campo e preenche sem confundir um com o outro.
- Evidência: src/pages/BackofficePage.tsx:370, src/pages/BackofficePage.tsx:542, src/pages/BackofficePage.tsx:562, src/pages/BackofficePage.tsx:585, src/styles.css:2499, src/styles.css:2983 (3 formulários e 5 campos sem estilo)
- Mudança: Usar o padrão que já existe em src/styles.css:2983-2988:
  1. BackofficePage.tsx:370: `<div className="customer-password">` → `<div className="suppression-form">`.
  2. BackofficePage.tsx:542: `<form className="customer-password">` → `<form className="suppression-form">`.
  3. BackofficePage.tsx:585: formulário sem classe → `className="suppression-form"`.
  4. Cada par de rótulo e campo (5 no total: 1, 3 e 1) entra em um `<div className="suppression-form__field">`.
  5. No CSS: `.suppression-form` com `max-width: var(--width-form)`; campo de `.suppression-form__field` com altura mínima var(--control-md), borda `1px solid var(--line-control)` e raio var(--radius-md).
  6. No CSS, acrescentar `.suppression-form > h3, .suppression-form > p { flex-basis: 100%; margin: 0; }`, porque o formulário de proposta tem título, nota e erro soltos e eles cairiam ao lado dos campos.
  Manter ids, `htmlFor`, textos e envios. As buscas das filas são da E038.
- Arquivos: src/pages/BackofficePage.tsx; src/styles.css
- Aceite: `grep -c 'className="customer-password"' src/pages/BackofficePage.tsx` dá 0 (hoje 2). Os 5 campos medem 44px ou mais de altura em 375 e 1366px. Em 1366px, o título e a nota de Publicar nova versão ficam acima dos campos, cada um em sua linha.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E038, E042, E044
- Status: [ ]

<a id="e103"></a>

### E103 — Juntar as duas definições de .button em uma só

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: O botão base é definido duas vezes, a segunda anula parte da primeira, e o desabilitado tem 12 opacidades diferentes.
- Usuário percebe: Todo botão tem a mesma altura e todo botão desabilitado parece desabilitado do mesmo jeito.
- Evidência: src/styles.css:188, src/styles.css:1710, src/styles.css:200, src/styles.css:205, src/styles.css:290, src/styles.css:2584, src/pages/IdeaAiPage.tsx:287, src/components/feed/FeedItemActions.tsx:221 (2 regras .button; 18 regras de desabilitado com 12 opacidades; 6 usos e 1 regra de button--primary)
- Mudança:
  1. Levar para a regra de src/styles.css:188 os valores que hoje vencem na de :1710 (raio var(--radius-md), fonte de título, peso 700, borda) e apagar a de :1710. Fazer o mesmo com as variantes repetidas de :1712 a :1716. A aparência não muda. A sombra já está em token pela E096.
  2. Alturas: `.button` de 46px → var(--control-md); `.button--large` de 54px → var(--control-lg); `.customer-proposals button` (:2584) de 42px → var(--control-md). `.button--compact` fica para a E129.
  3. Usar `--opacity-disabled`, criado na E044. Regra: toda opacidade numérica em `:disabled` ou `[aria-disabled='true']` → var(--opacity-disabled), com `cursor: not-allowed`. `cursor: progress` só em `[aria-busy='true']`. Exceção: `.submission-lock:disabled { opacity: 1 }` (:2472). Busca: `grep -rnE "(:disabled|aria-disabled='true')[^{]*\{[^}]*opacity: ?0?\.[0-9]" src --include=*.css`.
  4. `button--primary` → `button--green` nos 6 usos: IdeaAiPage.tsx 287, 337 e 352, FeedItemActions.tsx:221, AccountFeedItem.tsx:25 e ProductFeedItem.tsx:103. Apagar a regra de :290.
  No mesmo PR, tirar 'primary' da lista de tests/ui/tokens-e-botoes-unicos.test.ts, que exige `.button--primary {` no CSS.
- Arquivos: src/styles.css; src/pages/kit-builder.css; src/pages/quiz.css; src/components/approval-presentation.css; src/components/saved-selections.css; src/components/feed/feed.css; src/components/approval/approve-actions.css; src/pages/IdeaAiPage.tsx; src/components/feed/FeedItemActions.tsx; src/components/feed/renderers/AccountFeedItem.tsx; src/components/feed/renderers/ProductFeedItem.tsx; tests/ui/tokens-e-botoes-unicos.test.ts
- Aceite: `grep -cE "^\.button \{" src/styles.css` dá 1 (hoje 2). `grep -rn "button--primary" src | wc -l` dá 0 (hoje 7). A busca do item 3 com `| wc -l` dá 0 (hoje 18). `npx vitest run tests/ui` passa.
- Impacto: M · Esforço: M · Risco: M
- Depende de: E042, E044, E096
- Status: [ ]

<a id="e104"></a>

### E104 — Reduzir os ícones a 16, 20 e 24px

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: Os ícones usam 19 tamanhos, de 13 a 42px, e botões iguais têm ícones de tamanhos diferentes.
- Usuário percebe: Os ícones ficam do mesmo tamanho em telas e botões parecidos.
- Evidência: src/components/ProductCard.tsx:115, src/components/QuoteDrawer.tsx:562, src/components/QuoteDrawer.tsx:584, src/components/ReturnActions.tsx:38, src/components/ApprovalPresentation.tsx:160, src/components/ApprovalPresentation.tsx:220, src/components/OverlayCloseButton.tsx:12, src/pages/kit-builder.css:58 (412 ícones em 19 tamanhos; 113 (27%) já em 16, 20 ou 24)
- Mudança: Regra de conversão para todo `size={n}`:
  - 13 a 17 → 16.
  - 18 → 16 ao lado de texto; 20 em botão só com ícone.
  - 19 a 23 → 20.
  - 26 a 42 → 24.
  Busca: `grep -rnE "size=\{[0-9]+\}" src --include=*.tsx`.
  Outros pontos:
  1. OverlayCloseButton.tsx:12: `size = 22` → `size = 20`.
  2. Larguras e alturas de `svg` no CSS seguem a mesma regra. Busca: `grep -rnE "svg[^{]*\{[^}]*(width|height): ?[0-9]+px" src --include=*.css`. Logotipo e ilustração ficam de fora.
  3. Espaço vazio do kit (kit-builder.css:58 e :120, ícone `PackagePlus` de KitBuilderPage.tsx): a caixa continua com 90px, e 70px no celular, mas o desenho cai para 24px com `padding: calc((90px - 24px) / 2)` e `calc((70px - 24px) / 2)`. Separar a regra de `img` da de `svg`, para a foto não mudar.
  O botão em volta mantém o tamanho atual.
- Arquivos: src/**/*.tsx com size={n}; src/components/OverlayCloseButton.tsx; src/styles.css; src/pages/kit-builder.css; src/pages/quiz.css; src/pages/about.css; src/pages/commemorative.css
- Aceite: `grep -rhoE "size=\{[0-9]+\}" src --include=*.tsx | sort -u | wc -l` dá 3: 16, 20 e 24 (hoje 19). `npx vitest run` passa.
- Impacto: M · Esforço: M · Risco: B
- Depende de: —
- Status: [ ]

<a id="e105"></a>

### E105 — Criar um estado vazio único para as oito listas

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: Oito blocos de lista vazia têm título de até 68px, ícone, borda e espaço próprios, e alguns ocupam mais que a lista cheia.
- Usuário percebe: Quando não há nada na lista, o aviso é curto, igual em todo lugar e mostra o próximo passo.
- Evidência: src/styles.css:62, src/styles.css:599, src/styles.css:2540, src/pages/BackofficePage.tsx:206, src/pages/StudioPage.tsx:95, src/pages/TrendsPage.tsx:94, src/components/SavedSelections.tsx:194, src/pages/CommemorativeDatesPage.tsx:351 (8 blocos com 8 aparências)
- Mudança:
  1. Criar em src/styles.css a regra `.empty-state, .catalog-message`: `display: grid; justify-items: center; align-content: center; text-align: center; gap: var(--space-3); min-height: 0; padding: var(--space-7) var(--space-5); border: 1px dashed var(--line-control); border-radius: var(--radius); background: var(--white)`. Título: tamanho, linha e peso de var(--text-section), margem 0. Texto: var(--text-body), cor var(--muted), margem 0. Ícone: 24px. No máximo 1 botão com fundo.
  2. Somar a classe `empty-state` em: `.catalog-empty` (CatalogsPage.tsx:280, HomePage.tsx:226 e :287), `.customer-empty` (BackofficePage.tsx:206, ContactBackofficePage.tsx:134, CustomerAccountPage.tsx:141, CompanyCalendar.tsx:89), `.studio-empty` (StudioPage.tsx:95), `.trends-empty` (TrendsPage.tsx:94), `.idea-ai__empty` (IdeaAiPage.tsx:349), `.saved-selections__empty` (SavedSelections.tsx:194) e `.dates-empty` (CommemorativeDatesPage.tsx:351).
  3. Apagar de cada classe antiga padding, borda, raio, fundo, min-height, alinhamento e tamanho de título e ícone. Se a regra ficar vazia, apagar a regra e a classe.
  4. `.catalog-message` entra só pelo seletor do CSS, sem mudar o TSX: tests/ui/foco-em-resultados.test.ts:21 trava o `className` exato.
  Duelo e seleção inválida, que são telas inteiras, ficam para a E118.
- Arquivos: src/styles.css; src/pages/catalogs.css; src/pages/studio.css; src/pages/trends.css; src/pages/idea.css; src/pages/commemorative.css; src/components/saved-selections.css; src/pages/CatalogsPage.tsx; src/pages/HomePage.tsx; src/pages/BackofficePage.tsx; src/pages/ContactBackofficePage.tsx; src/pages/CustomerAccountPage.tsx; src/components/account/CompanyCalendar.tsx; src/pages/StudioPage.tsx; src/pages/TrendsPage.tsx; src/pages/IdeaAiPage.tsx; src/components/SavedSelections.tsx; src/pages/CommemorativeDatesPage.tsx
- Aceite: Nos 8 blocos, o título mede 18px e o ícone 24px (hoje o título de `.customer-empty` chega a 68px). A caixa de `.customer-empty` mede no máximo 280px em 1366px. `npx vitest run tests/ui/foco-em-resultados.test.ts tests/ui/css-sem-alvo.test.ts` passa.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E040, E041, E042, E104
- Status: [ ]

<a id="e106"></a>

### E106 — Padronizar as seis janelas e as gavetas laterais

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: Seis janelas pequenas têm 5 larguras, 3 raios e 5 sombras, e a gaveta de filtros tem largura e botão de fechar diferentes da gaveta de seleção.
- Usuário percebe: Toda janela abre com a mesma cara e o X está sempre no mesmo lugar.
- Evidência: src/styles.css:1008, src/styles.css:2614, src/styles.css:3023, src/styles.css:3044, src/components/saved-selections.css:34, src/components/relationship-moments.css:167, src/styles.css:2147, src/pages/CatalogPage.tsx:251 (6 janelas com 420, 480, 520, 540 e 560px; 3 gavetas com 480, 520 e 680px)
- Mudança:
  1. Confirmação → `width: min(100%, 480px)`: `.quote-clear-confirmation` (styles.css:1008, hoje 420), `.customer-confirmation` (:2614, hoje 540) e a janela de seleções salvas (saved-selections.css:34).
  2. Formulário e prévia → `width: min(100%, 560px)`: `.see-brand__sheet` (:3023), `.product-share` (:3044, hoje 520) e `.relationship-moments__form` (relationship-moments.css:167, hoje 420).
  3. Nas 6: raio var(--radius), borda `1px solid var(--line)`, porque a borda grossa é só de card e botão de vitrine e do botão primário, sombra var(--shadow-lg), padding var(--space-5). No celular, `.product-share` continua como folha embaixo, com raio só em cima.
  4. Gaveta de filtros (:2147): `min(100%, 480px)` → `min(100%, 520px)`, igual à de seleção (:872). O detalhe de data (:2716) fica com 680px, porque o conteúdo é longo. Sombra var(--shadow-lg) nas 3.
  5. CatalogPage.tsx:251: o botão próprio → `<OverlayCloseButton ref={mobileCloseRef} aria-label="Fechar filtros" onClick={() => closeFilters('close_button')} />`. Apagar `.filter-drawer__header > button` (:2159) e criar `.filter-drawer__header .overlay-close { background: var(--acid); }`, para o X não ficar preto sobre azul. O nome 'Fechar filtros' é usado em e2e/smoke.spec.ts:811 e não muda.
  O botão de fechar da prévia com a marca é da E097.
- Arquivos: src/styles.css; src/components/saved-selections.css; src/components/relationship-moments.css; src/pages/CatalogPage.tsx
- Aceite: `grep -c "min(100%, 480px); height: 100dvh" src/styles.css` dá 0 (hoje 1). `grep -c "filter-drawer__header > button" src/styles.css` dá 0 (hoje 1). Em 1366px, as 6 janelas medem só 480 ou 560px, com raio 18px e padding 24px.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E041, E097
- Status: [ ]

## Onda 5 · Telas das tarefas frequentes

<a id="e107"></a>

### E107 — Mostrar a informação, e não a pontuação, na tabela do duelo

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: A tabela do duelo imprime os pontos internos (0, 1, 2) no lugar do dado, e a foto de cada produto ocupa toda a primeira tela.
- Usuário percebe: Quem compara dois brindes lê o mínimo, as cores e os materiais de cada um, e vê a tabela mais cedo.
- Evidência: src/pages/DuelPage.tsx:117, src/pages/DuelPage.tsx:118, src/lib/duel.ts:74, src/components/CatalogComparisonTray.tsx:60, src/pages/duel.css:4, src/pages/duel.css:10, src/pages/duel.css:14, src/pages/duel.css:25 (7 ou 8 critérios com número de ponto; "Quantidade mínima" mostra 0 para um produto com mínimo de 10)
- Mudança:
  1. DuelPage.tsx:117 e :118: trocar `{criterio.a}` e `{criterio.b}` pelo dado do produto, por id do critério: minimum → `10 un.` ou `A confirmar`; customization e engraving → `Publicada` ou `A confirmar`; bestseller e novelty → `Sim` ou `Não`; colors → `2 opções`, no singular quando for 1; materials → nomes separados por vírgula ou `A confirmar`; usage → `4 de 5`. Os textos de mínimo, cores e materiais seguem os de CatalogComparisonTray.tsx:60 a :63. A pontuação continua decidindo o destaque `is-best`, sem mudar src/lib/duel.ts.
  2. duel.css:4: título de clamp(1.4rem, 3vw, 2rem) → var(--text-page).
  3. duel.css:10: foto com altura livre → `height: 240px`.
  4. duel.css:14 e :22: `Levar os dois` → classes `button button--green`; `Levar o vencedor` e `Levar este` → `button button--outline`. Apagar o estilo próprio.
  5. duel.css:25: margem de baixo de 0 → var(--space-4), para não colar em Voltar ao catálogo.
- Arquivos: src/pages/DuelPage.tsx; src/pages/duel.css
- Aceite: Com dois produtos, nenhuma célula de `.duel__tabela td` tem só um algarismo (hoje 14 de 14). A foto mede 240px de altura e a tabela começa antes de 768px em 1366×768. e2e/duel.mobile.spec.ts continua com 8 linhas na tabela e passa.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E040, E041, E103
- Status: [ ]

<a id="e108"></a>

### E108 — Numerar as etapas do montador de kit na ordem da tela

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: As etapas aparecem na tela como 01, 03 e 02.
- Usuário percebe: A pessoa segue os passos em ordem, sem achar que pulou um.
- Evidência: src/pages/KitBuilderPage.tsx:495, src/pages/KitBuilderPage.tsx:538, src/pages/KitBuilderPage.tsx:554 (2 de 3 números fora de ordem)
- Mudança: Trocar só o texto, sem mover blocos:
  - KitBuilderPage.tsx:538: "03 · Caixa e recado" → "02 · Caixa e recado".
  - KitBuilderPage.tsx:554: "02 · Produtos reais" → "03 · Produtos reais".
  - A linha 495, "01 · Estrutura", não muda.
  Nenhum teste cita esses textos.
- Arquivos: src/pages/KitBuilderPage.tsx
- Aceite: `grep -cE "02 · Caixa e recado|03 · Produtos reais" src/pages/KitBuilderPage.tsx` dá 2 (hoje 0). Em 375, 1366 e 1920px, a ordem de cima para baixo é 01, 02, 03.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e109"></a>

### E109 — Dar respiro interno ao topo preto do admin

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: No admin, o texto do topo encosta nas bordas do bloco preto, porque o padding só existe na versão da conta do cliente.
- Usuário percebe: O operador lê o título da tela sem o texto colado na borda.
- Evidência: src/styles.css:2501, src/pages/BackofficePage.tsx:125, src/pages/BackofficePage.tsx:465, src/pages/BackofficePage.tsx:469, src/pages/ContactBackofficePage.tsx:317 (3 telas com 0px de padding no topo)
- Mudança: Acrescentar em src/styles.css, depois da linha 2501:
  `.customer-dashboard > .customer-dashboard-hero { margin-block: var(--space-4); padding: var(--space-4) var(--space-5); border-radius: var(--radius); }`
  O topo da conta do cliente não é filho direto de `.customer-dashboard` e não muda. O tamanho do título é da E071 e o botão invisível é da E010.
- Arquivos: src/styles.css
- Aceite: Em /admin/orcamentos, no pedido aberto e em /admin/contatos, o padding calculado do topo é 16px 24px (hoje 0). A distância entre o botão Voltar para a fila e o topo é de 16px ou mais.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E041
- Status: [ ]

<a id="e110"></a>

### E110 — Separar os blocos do admin em 24px

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: Os blocos do admin encostam uns nos outros e no rodapé, e as listas mostram marcadores soltos do navegador.
- Usuário percebe: O operador distingue onde termina um bloco e começa o outro.
- Evidência: src/pages/BackofficePage.tsx:297, src/pages/BackofficePage.tsx:479, src/pages/BackofficePage.tsx:503, src/pages/BackofficePage.tsx:528, src/pages/BackofficePage.tsx:610, src/pages/BackofficePage.tsx:886, src/pages/ContactBackofficePage.tsx:315, src/styles.css:2579 (7 títulos sem espaço e 5 listas com marcador; 0px até o rodapé)
- Mudança: Em src/styles.css:
  1. `.container.customer-dashboard { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-5); padding-block: var(--space-4) var(--space-7); }`.
  2. `.container.customer-dashboard > * { margin-block: 0; }`. Vale também para o topo da E109: a distância passa a vir do gap.
  3. `.container.customer-dashboard .customer-detail-section h2`: tamanho var(--text-section), margem `0 0 var(--space-3)`.
  4. `.customer-proposals:is(ul) { list-style: none; padding: 0; margin: 0; }`. Cada `li`: `display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); padding-block: var(--space-3); border-bottom: 1px solid var(--line)`. A lista de `article` do cliente (:2579) não muda.
- Arquivos: src/styles.css
- Aceite: Em 1366px, a distância entre blocos vizinhos é 24px nas 3 telas do admin (hoje há pares com 0px). O último bloco fica a 48px do rodapé. As 5 listas têm `list-style: none`.
- Impacto: A · Esforço: P · Risco: M
- Depende de: E040, E041, E109
- Status: [ ]

<a id="e111"></a>

### E111 — Fechar os vãos de até 240px entre as seções da conta

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: As seções da conta somam o respiro de vitrine de cima e de baixo e deixam vãos vazios de 160 a 240px.
- Usuário percebe: O cliente vê seus orçamentos e seleções com menos rolagem.
- Evidência: src/styles.css:171, src/styles.css:2020, src/styles.css:2507, src/pages/CustomerAccountPage.tsx:132 (5 vãos somando 960px em 1366; 7 vãos somando 1440px em 1920)
- Mudança: Em src/styles.css:
  1. Criar `.customer-dashboard.section, .saved-selections.section { padding-block: var(--space-6); }` logo antes de `.customer-dashboard__heading`. Com duas classes, a regra vence `.section` nas 3 larguras, em qualquer posição.
  2. Margem de baixo de 34px do cabeçalho de seção `.customer-dashboard__heading` → var(--space-4).
  O respiro do topo, `.customer-dashboard-hero__inner`, é da E071. As outras páginas com `.section` ficam com a E091.
- Arquivos: src/styles.css
- Aceite: Em /minha-conta com dados, nenhum vão entre seções passa de 80px em 375, 1366 e 1920px (hoje 5 vãos de 160px ou mais em 1366).
- Impacto: A · Esforço: P · Risco: B
- Depende de: E041
- Status: [ ]

<a id="e112"></a>

### E112 — Fazer o link de erro da autorização levar ao campo

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: No resumo de erros do orçamento, o link Aviso de privacidade aponta para um id que não existe.
- Usuário percebe: Quem esqueceu de marcar a autorização toca no erro e chega direto na caixinha.
- Evidência: src/pages/QuotePage.tsx:977, src/pages/QuotePage.tsx:1003 (1 de 6 links sem destino)
- Mudança: Em QuotePage.tsx:1003, de `<input name="privacyAccepted"` → `<input id="privacyAccepted" name="privacyAccepted"`. O link da linha 977 já usa `#privacyAccepted`.
- Arquivos: src/pages/QuotePage.tsx
- Aceite: `grep -c 'id="privacyAccepted"' src/pages/QuotePage.tsx` dá 1 (hoje 0). Ao enviar o formulário vazio, os 6 links do resumo têm um elemento com o id correspondente (hoje 5).
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e113"></a>

### E113 — Mostrar no campo o erro de CNPJ inválido

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: O CNPJ inválido bloqueia o envio, mas o campo não fica marcado nem mostra a mensagem, e três nomes do resumo não existem na tela.
- Usuário percebe: A pessoa vê qual campo corrigir e o encontra pelo mesmo nome.
- Evidência: src/pages/QuotePage.tsx:65, src/pages/QuotePage.tsx:88, src/pages/QuotePage.tsx:89, src/pages/QuotePage.tsx:101, src/pages/QuotePage.tsx:986 (1 campo sem marca de erro; 3 rótulos diferentes da tela)
- Mudança:
  1. QuotePage.tsx:986, no `<input id="cnpj">`: acrescentar `aria-invalid={Boolean(errors.cnpj)}` e `aria-describedby={errors.cnpj ? 'cnpj-error' : undefined}`.
  2. Depois do `</div>` de `.cnpj-field`: `{errors.cnpj && <span id="cnpj-error" className="field-error">{errors.cnpj}</span>}`.
  3. A nota da consulta aparece só sem erro: `{cnpjNote && ...}` → `{!errors.cnpj && cnpjNote && ...}`.
  4. Nomes do resumo, iguais aos rótulos da tela: linha 88, 'Canal de resposta' → 'Como prefere continuar a conversa?'; linha 89, 'Materiais da marca' → 'Identidade visual'; linha 101, 'Observações' → 'Qual é a ideia da ação?'.
  A regra de validação não muda: CNPJ vazio continua aceito.
- Arquivos: src/pages/QuotePage.tsx
- Aceite: `grep -cE "'Observações'|'Canal de resposta'|'Materiais da marca'" src/pages/QuotePage.tsx` dá 0 (hoje 3). Ao enviar com 11.111.111/1111-11, `#cnpj` fica com `aria-invalid="true"` e aparece 1 `#cnpj-error` (hoje 0).
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e114"></a>

### E114 — Reduzir os espaços do detalhe do orçamento e soltar o próximo passo

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: O detalhe do orçamento usa até 110px de padding e 65px entre seções, enquanto o aviso Próximo passo encosta no primeiro evento.
- Usuário percebe: O próximo passo se destaca e o pedido cabe em menos telas.
- Evidência: src/styles.css:2553, src/styles.css:2554, src/styles.css:2571, src/styles.css:2578, src/pages/CustomerQuotePage.tsx:394 (Página com 5557px em 1366; 0px entre o aviso e a lista)
- Mudança: Em src/styles.css:
  1. `.customer-quote-layout` (:2553): gap de clamp até 100px → var(--space-6); padding-block de clamp até 110px → var(--space-6).
  2. `.customer-quote-main` (:2554): gap de 65px → var(--space-6).
  3. `.customer-timeline__next` (:2578): margem `10px 0 0` → `var(--space-2) 0 var(--space-4)`.
  O título e o topo são da E073.
- Arquivos: src/styles.css
- Aceite: Em 1366px, a distância entre o aviso e o primeiro evento é 16px (hoje 0). Padding vertical do layout e distância entre seções medem 32px. A página fica com menos de 5557px com os mesmos dados.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E041
- Status: [ ]

<a id="e115"></a>

### E115 — Juntar as ações da aprovação e encurtar os itens

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: Na aprovação, o terceiro botão cai sozinho na segunda linha, o bloco de decidir encosta no convite preto e cada item ocupa 236px por causa da foto fixa.
- Usuário percebe: Quem aprova confere os itens e decide com menos rolagem.
- Evidência: src/components/approval/ApproveActions.tsx:79, src/components/approval/ApproveActions.tsx:87, src/components/approval/approve-actions.css:3, src/pages/approval.css:75, src/pages/approval.css:31, src/pages/approval.css:55, src/pages/approval.css:56, src/pages/ApprovalPage.tsx:349 (2 linhas para 3 botões; 0px entre os 2 blocos; 236px por item)
- Mudança:
  1. ApproveActions.tsx: envolver as duas `.approve-actions__row` (:79 e :87) em `<div className="approve-actions__group">`, sem mudar a ordem.
  2. approve-actions.css: `.approve-actions__group { display: grid; gap: var(--space-2); }`. A partir de 47.5em: `.approve-actions__group { display: flex; flex-wrap: wrap; }` e `.approve-actions__row { display: contents; }`.
  3. approval.css:75, `.approval__decide`: `margin-top: 18px` → `margin-block: var(--space-4) var(--space-6)`.
  4. approval.css:55 e :56: coluna e foto de 180px → 112px.
  5. approval.css:32: padding de 18px → var(--space-4). approval.css:31: gap de 18px → var(--space-3).
  No celular, a foto continua na largura toda.
- Arquivos: src/components/approval/ApproveActions.tsx; src/components/approval/approve-actions.css; src/pages/approval.css
- Aceite: Em 1366px, com a seleção salva vazia, Aprovo, Pedir ajuste e o pedido de preço têm o mesmo top (hoje 2 linhas). A distância até o convite preto é 32px (hoje 0). O passo entre itens é de 160px ou menos (hoje 236).
- Impacto: M · Esforço: P · Risco: B
- Depende de: E041, E075
- Status: [ ]

<a id="e116"></a>

### E116 — Compactar os cards das filas do admin

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: Cada card das filas mede de 372 a 569px, com título de 30px e espaço vazio, e nenhum pedido aparece inteiro na primeira tela.
- Usuário percebe: O operador vê vários pedidos de uma vez e decide por onde começar.
- Evidência: src/styles.css:2516, src/styles.css:2517, src/styles.css:2524, src/styles.css:2528, src/pages/BackofficePage.tsx:213, src/pages/ContactBackofficePage.tsx:149, src/pages/ContactBackofficePage.tsx:154 (0 pedidos inteiros na primeira tela em 1366×768; páginas de 6283px (25 pedidos) e 7372px (25 contatos))
- Mudança: Em src/styles.css, só em `.container.customer-dashboard .customer-quote-card`, para não mexer nos cards da conta do cliente:
  1. `min-height: 0` (hoje 330px, e 300px no celular em :2665); padding de 25px → var(--space-4); raio de 22px → var(--radius-md); borda de 2px → `1px solid var(--line)`; `box-shadow: none`.
  2. `.customer-quote-card__top`: margem de 28px → var(--space-2).
  3. `h2`: de 1.9rem → var(--text-section), limitado a 2 linhas com `-webkit-line-clamp: 2`; margem `0 0 var(--space-2)`.
  4. `dl`: gap de 10px → var(--space-1); margem de 23px → var(--space-2).
  5. Parágrafos do card: `min-height: 0`; margem de 18px ou 22px → var(--space-2).
  6. Gap da grade nas filas: de 24px → var(--space-4).
  Em ContactBackofficePage.tsx:154, mostrar só o caminho da página, com o endereço completo em `title`. Usar uma função pequena com `new URL(...)`; se der erro, mostrar o texto original.
- Arquivos: src/styles.css; src/pages/ContactBackofficePage.tsx
- Aceite: Em 1366px, card de pedido com nome em 1 linha e 1 aviso mede 300px ou menos (hoje 379). Com o topo da grade no topo da tela, 6 pedidos aparecem inteiros em 768px de altura (hoje 3). Nenhum card de contato mostra texto começando por https://. A página de contatos com 25 itens mede 6100px ou menos (hoje 7372).
- Impacto: A · Esforço: M · Risco: M
- Depende de: E019, E040, E041, E042, E110
- Status: [ ]

<a id="e117"></a>

### E117 — Trazer o primeiro produto para a tela ao abrir a gaveta

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: Na gaveta cheia, cabeçalho, campanha, compartilhar e WhatsApp somam 706px antes da lista, e nenhum produto aparece sem rolar em 1366×768.
- Usuário percebe: Quem abre a seleção vê logo o que escolheu.
- Evidência: src/components/QuoteDrawer.tsx:406, src/components/QuoteDrawer.tsx:444, src/components/QuoteDrawer.tsx:454, src/components/QuoteDrawer.tsx:456, src/components/QuoteDrawer.tsx:513, src/styles.css:891, src/styles.css:923, src/styles.css:996 (0 de 12 produtos visíveis em 1366×768; o primeiro começa em y=706)
- Mudança: Sem mudar a ordem dos blocos nem do foco:
  1. Cabeçalho (styles.css:891): min-height de 108px → 64px; padding de 20px 24px → `var(--space-2) var(--space-5)`. Esconder a etiqueta `.quote-drawer__header .section-kicker`, que repete o título. O tamanho do h2 é da E080.
  2. `.quote-drawer__intro` (:907): min-height de 54px → 44px; padding vertical 0.
  3. Campanha: envolver os 2 rótulos de QuoteDrawer.tsx:444 e :449 em `<div className="quote-drawer__campaigns">`. A partir de 35em, grade de 2 colunas iguais; abaixo disso, 1 coluna. Padding de `.quote-drawer__campaign` (:911) de 14px 24px → `var(--space-2) var(--space-5)`.
  4. `.quote-drawer__share` (:923): margem de 18px 24px 4px → `0 var(--space-5)`; padding de 15px → var(--space-2). Gap das ações (:930) entre linhas → 0.
  5. `.quote-drawer__whatsapp` (:934): margem → `0 var(--space-5)`; padding → var(--space-2) na vertical. A caixinha da amostra e o link ficam na mesma linha, com grade de 2 colunas e o texto ocupando as duas.
  6. `.quote-drawer__magazine` (:949): padding vertical 0. `.quote-drawer__items` (:952): padding vertical 0. `.drawer-item` (:954): padding-block de 18px → var(--space-3).
  7. Rodapé (:996): padding de cima de 20px → var(--space-3); de baixo, de `max(22px, ...)` → `max(var(--space-3), env(safe-area-inset-bottom))`. Manter os `env()` laterais, exigidos por tests/scripts/areas-seguras-e-camadas.test.ts:35.
- Arquivos: src/components/QuoteDrawer.tsx; src/styles.css
- Aceite: Com 12 itens em 1366×768, o primeiro `.drawer-item` começa em y ≤ 515 (hoje 706), com nome e código visíveis acima do rodapé sem rolar. Em 1920×1080, o primeiro produto aparece inteiro. O card tem 286px, por isso não cabe inteiro em 768px de altura.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E041, E080
- Status: [ ]

## Onda 6 · Demais telas

<a id="e118"></a>

### E118 — Centralizar as telas de aviso

- Onda: 6 Demais telas
- Tipo: Ajuste
- Problema: Confirmação de acesso, nova senha, link inválido e duelo sem itens ficam no canto esquerdo de uma área de até 1440px.
- Usuário percebe: O recado fica no centro, onde se olha primeiro, e parece uma tela pronta.
- Evidência: src/styles.css:2495, src/pages/SetPasswordPage.tsx:87, src/pages/sharedselection.css:26, src/pages/SharedSelectionPage.tsx:218, src/pages/duel.css:26, src/pages/duel.css:28, src/pages/DuelPage.tsx:68, src/styles.css:2636 (4 telas com mais de 60% da largura vazia em 1366 e 1920)
- Mudança:
  1. Em `.customer-state` (styles.css:2495), `.shared-selection-state` (sharedselection.css:26) e `.duel-state` (duel.css:26): `max-width: var(--width-form); margin-inline: auto; min-height: 0; padding-block: var(--space-7)`. Saem min-height 620px e 340px.
  2. DuelPage.tsx:68 e SharedSelectionPage.tsx:218: somar a classe `empty-state`, criada na E105, no elemento que já existe. Ícone de 42 → 24. Título com var(--text-page), pela regra `.empty-state h1`.
  3. Apagar de `.duel-state` e `.shared-selection-state` o `justify-items: start`, o gap e o tamanho do título, que passam a vir de `.empty-state`. Nos avisos internos de SharedSelectionPage.tsx:239, :240 e :244, somar a mesma classe.
  4. Painel de /entrar: apagar as alturas mínimas de `.customer-auth-intro` (styles.css:2636 e :2651) e reduzir o respiro da :2455 e da :2651 para `var(--space-7) var(--space-5)`, porque o título já está em 24px.
  Nova senha e confirmação de acesso mantêm o texto e o formulário alinhados à esquerda dentro do bloco central.
- Arquivos: src/styles.css; src/pages/sharedselection.css; src/pages/duel.css; src/pages/DuelPage.tsx; src/pages/SharedSelectionPage.tsx
- Aceite: Em 1366px, a margem esquerda é igual à direita (diferença de até 1px) nas 4 telas. No duelo sem itens e na seleção inválida, o título mede 24px e o ícone 24px, em 375 e 1366px (hoje ícone de 42px).
- Impacto: M · Esforço: P · Risco: B
- Depende de: E040, E041, E044, E076, E077, E105
- Status: [ ]

<a id="e119"></a>

### E119 — Enxugar a barra e a capa da revista no celular

- Onda: 6 Demais telas
- Tipo: Ajuste
- Problema: No celular, dez botões ocupam quatro linhas da barra fixa e cortam o nome da revista, e a capa começa com até 389px vazios.
- Usuário percebe: Sobra tela para a revista e o nome dela aparece inteiro.
- Evidência: src/components/magazine/magazine.css:20, src/components/magazine/magazine.css:48, src/components/magazine/magazine.css:61, src/components/magazine/magazine.css:68, src/components/magazine/magazine.css:186, src/components/magazine/magazine.css:199, src/pages/MagazinePage.tsx:275 (10 botões em 4 linhas em 375px; vazio de 231, 233 e 389px no alto da capa)
- Mudança: Em src/components/magazine/magazine.css:
  1. `@media (max-width: 47.5em)`: `.magazine-reader__bar { flex-direction: column; align-items: stretch; gap: var(--space-2); }`; `.magazine-reader__actions { flex-wrap: nowrap; justify-content: flex-start; overflow-x: auto; }`; `.magazine-reader__zoom { flex: 0 0 auto; }`; `.magazine-reader__button { flex: 0 0 auto; min-height: var(--control-md); display: inline-flex; align-items: center; }`.
  2. `.magazine-sheet__masthead` (:199), em todas as larguras: `margin: auto 0` → `margin: 0 0 auto`, com `padding-top: var(--space-5)`.
  A folha de impressão não muda: dentro de `@media print`, repor `margin: auto 0` e `padding-top: 0`. A miniatura do modelo usa a mesma folha e acompanha a capa.
- Arquivos: src/components/magazine/magazine.css
- Aceite: Em 375px, a barra mede 116px ou menos, com os botões em 1 linha (hoje 4), e o título tem scrollWidth ≤ clientWidth. Em 375, 1366 e 1920px, o primeiro texto da capa começa a 80px ou menos do topo da folha (hoje 231, 233 e 389).
- Impacto: M · Esforço: P · Risco: M
- Depende de: E041, E044
- Status: [ ]

## Onda 7 · Estados e retorno

<a id="e120"></a>

### E120 — Destacar o ajuste pendente do cliente na fila

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: O aviso de ajuste aguardando resposta aparece como texto cinza comum no card do pedido.
- Usuário percebe: O operador percebe na hora qual cliente está esperando resposta.
- Evidência: src/pages/BackofficePage.tsx:231, src/styles.css:2533, src/styles.css:2535 (1 aviso sem cor e sem ícone, em todos os cards com ajuste)
- Mudança:
  1. BackofficePage.tsx:231: `<p className="customer-adjustment">` → `<p className="customer-quote-card__wait is-warning">`, com `<MessageSquare aria-hidden="true" size={16} />` antes do texto. O texto não muda.
  2. styles.css:2535, `.is-warning`: cor #6b3d05 → var(--warning); fundo #fff2d9 → var(--warning-bg).
  ContactBackofficePage.tsx:157 usa a classe antiga para a mensagem do contato e fica como está.
- Arquivos: src/pages/BackofficePage.tsx; src/styles.css
- Aceite: `grep -c 'className="customer-adjustment"' src/pages/BackofficePage.tsx` dá 0 (hoje 1). Na fila, o aviso tem fundo #fff3d8, ícone de 16px e contraste de 4,5:1 ou mais.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E043
- Status: [ ]

<a id="e121"></a>

### E121 — Confirmar a exclusão citando o item na conta

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Marca e logo são apagados no primeiro clique, um clique duplo apaga um momento, e revista e mockup confirmam sem dizer qual item.
- Usuário percebe: A pessoa lê o nome do que vai apagar e pode desistir.
- Evidência: src/components/brand/BrandKitAccount.tsx:227, src/components/brand/LogoUpload.tsx:284, src/components/RelationshipMoments.tsx:219, src/components/RelationshipMoments.tsx:223, src/components/relationship-moments.css:69, src/components/account/MyMagazines.tsx:339, src/components/account/MockupGallery.tsx:140, src/components/account/MyKits.tsx:329 (2 exclusões diretas; 1 sem Cancelar; 6 botões sem o nome do item) · NÃO VERIFICADO VISUALMENTE
- Mudança: Seguir o padrão de MyKits.tsx:327-335: o primeiro clique troca o botão por uma pergunta e dois botões. Cancelar fica no lugar do botão clicado e recebe o foco, para o clique duplo não apagar.
  1. BrandKitAccount.tsx:224-232: pergunta 'Apagar a marca {nome}?', com Apagar marca (`color: var(--danger)`) e Cancelar. Só Apagar marca chama `remover(kit)`.
  2. LogoUpload.tsx:284: pergunta 'Apagar o logo e as cores de {nome}?'. Sem nome: 'Apagar o logo e as cores?'. Só a confirmação chama `onRemove`.
  3. RelationshipMoments.tsx:217-224: o texto 'Apagar?' → 'Apagar "{título}"?', com Apagar (var(--danger)) e Cancelar. Manter os `aria-label` atuais, usados em RelationshipMoments.test.tsx:139 e :141. Em relationship-moments.css:69, min-height de 32px → var(--control-md). A cor da confirmação já foi trocada na E030.
  4. MyMagazines.tsx:337-347 e MockupGallery.tsx:138-148: antes dos botões, `<p role="alert">Excluir {nome}? Não dá para desfazer.</p>`. Nos 6 botões, `aria-label` com o nome: 'Excluir a revista {nome}', 'Confirmar exclusão da revista {nome}', 'Cancelar exclusão da revista {nome}', e o mesmo com 'do mockup'. Sem nome do produto, usar o código. Texto do mockup: 'Apagar' → 'Excluir' e 'Excluir agora' → 'Confirmar exclusão'.
  No mesmo PR, atualizar BrandKitAccount.test.tsx:121, que espera apagar em 1 clique, e MockupGallery.test.tsx:96, :99, :108 e :109, que usam os textos antigos. Na :110, trocar a busca pelo primeiro alerta por uma busca pelo texto do erro, porque a pergunta também é um alerta.
- Arquivos: src/components/brand/BrandKitAccount.tsx; src/components/brand/LogoUpload.tsx; src/components/RelationshipMoments.tsx; src/components/relationship-moments.css; src/components/account/MyMagazines.tsx; src/components/account/MockupGallery.tsx; src/components/brand/BrandKitAccount.test.tsx; src/components/brand/LogoUpload.test.tsx; src/components/RelationshipMoments.test.tsx; src/components/account/MockupGallery.test.tsx
- Aceite: Testes novos passam: 1 clique não chama `deleteMyBrandKit` nem `writeBrandKitDraft(null)`; 2 cliques no mesmo ponto não apagam o momento. `grep -c 'Excluir agora' src/components/account/MockupGallery.tsx` dá 0 (hoje 1). 6 de 6 botões citam o nome (hoje 0).
- Impacto: A · Esforço: M · Risco: B
- Depende de: E030, E044
- Status: [ ]

<a id="e122"></a>

### E122 — Oferecer Tentar novamente no kit, no quiz e no modo escolha

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Quando a busca de produtos falha, as três telas mostram só uma frase, sem como tentar de novo.
- Usuário percebe: Quem perdeu a conexão continua de onde parou, sem recarregar a página.
- Evidência: src/pages/KitBuilderPage.tsx:560, src/pages/KitBuilderPage.tsx:218, src/pages/QuizPage.tsx:343, src/pages/QuizPage.tsx:138, src/pages/SwipePage.tsx:419, src/pages/SwipePage.tsx:121, src/components/CatalogFeedback.tsx:48, src/lib/hooks.ts:50 (3 erros sem nova tentativa) · NÃO VERIFICADO VISUALMENTE
- Mudança: Usar `CatalogError` com `onRetry` (CatalogFeedback.tsx:48). `useCatalog` já refaz a busca quando o segundo parâmetro, `refreshKey`, muda (hooks.ts:50).
  1. Nas 3 páginas, criar `const [retryKey, setRetryKey] = useState(0)` e passar `retryKey` no segundo parâmetro de `useCatalog`: KitBuilderPage.tsx:218, QuizPage.tsx:138, SwipePage.tsx:116 e :118.
  2. KitBuilderPage.tsx:560: `<div className="kit-builder-state" role="alert">` → `<CatalogError message={catalog.error} onRetry={() => setRetryKey((key) => key + 1)} />`.
  3. QuizPage.tsx:343 e SwipePage.tsx:418-422: o `<p role="status">` → o mesmo componente, com a frase atual em `message`. Manter abaixo o link Ver o catálogo inteiro.
  4. SwipePage.tsx:121: `failed` só olha a busca filtrada. Sem campanha, a falha aparece como 'A curadoria está vazia'. Passar a valer também para a curadoria: `(Boolean(filtered.error) || Boolean(curated.error))`, sem nenhum produto nas duas listas.
  As respostas do quiz, o kit em andamento e o progresso das cartas não são apagados.
- Arquivos: src/pages/KitBuilderPage.tsx; src/pages/QuizPage.tsx; src/pages/SwipePage.tsx
- Aceite: `grep -l "CatalogError" src/pages/KitBuilderPage.tsx src/pages/QuizPage.tsx src/pages/SwipePage.tsx | wc -l` dá 3 (hoje 0). Com a rede bloqueada, as 3 telas mostram o botão Tentar novamente. Ao liberar a rede e clicar, os produtos aparecem.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e123"></a>

### E123 — Dar cor de perigo à exclusão da conta

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Excluir minha conta e Confirmar exclusão têm o mesmo botão escuro de Salvar correção, e o Cancelar aparece sem contorno.
- Usuário percebe: O cliente percebe que está prestes a apagar tudo.
- Evidência: src/pages/CustomerAccountPage.tsx:337, src/pages/CustomerAccountPage.tsx:347, src/pages/CustomerAccountPage.tsx:349, src/styles.css:2608, src/pages/CustomerQuotePage.tsx:390 (2 botões de exclusão com a cor de salvar; mais 2 botões de perigo com regra própria no orçamento do cliente)
- Mudança:
  1. Criar em src/styles.css, junto das variantes de botão: `.button--danger { color: var(--white); background: var(--danger); border-color: var(--danger); }` e `.button--danger-outline { color: var(--danger); background: transparent; border-color: var(--danger); }`.
  2. CustomerAccountPage.tsx:349, Excluir minha conta: `button button--dark` → `button button--danger-outline`.
  3. CustomerAccountPage.tsx:347, Confirmar exclusão: `button button--dark` → `button button--danger`; Cancelar: `button` → `button button--outline`.
  4. Salvar correção (:337) continua `button--dark`.
  A confirmação por e-mail digitado não muda.
  5. CustomerQuotePage.tsx:390 e :399: `customer-quote-data-card__danger-button` → `button button--danger`; apagar a regra de styles.css:2608.
- Arquivos: src/pages/CustomerAccountPage.tsx; src/styles.css; src/pages/CustomerQuotePage.tsx
- Aceite: `grep -cE "button--dark.*(Confirmar exclusão|Excluir minha conta)" src/pages/CustomerAccountPage.tsx` dá 0 (hoje 2). Texto branco sobre var(--danger) tem contraste de 4,5:1 ou mais. `npx vitest run src/pages/CustomerAccountPage.test.tsx` passa. `grep -rn "danger-button" src | wc -l` dá 0 (hoje 3).
- Impacto: M · Esforço: P · Risco: B
- Depende de: E103
- Status: [ ]

<a id="e124"></a>

### E124 — Dar uma saída principal ao catálogo vazio e corrigir o ícone de erro

- Onda: 7 Estados e retorno
- Tipo: Ajuste
- Problema: O catálogo sem resultado mostra quatro saídas com três estilos e nenhuma principal, o erro usa ícone verde de sucesso, e o seletor de ordem continua sem produtos.
- Usuário percebe: A pessoa entende o que houve e sabe qual é o melhor próximo passo.
- Evidência: src/components/CatalogFeedback.tsx:106, src/components/CatalogFeedback.tsx:114, src/components/CatalogFeedback.tsx:115, src/components/CatalogFeedback.tsx:116, src/components/CatalogFeedback.tsx:71, src/styles.css:602, src/styles.css:608, src/pages/CatalogPage.tsx:262 (4 ações, 3 estilos, 0 principal; 1 seletor sem função)
- Mudança:
  1. CatalogFeedback.tsx:115, Limpar filtros: `button--outline` → `button--green`, movido para logo depois do parágrafo.
  2. CatalogFeedback.tsx:114 e :116: juntar Descrever o que procuro e Revise o seu briefing em `<div className="catalog-message__links">`, com `display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-4)`.
  3. styles.css:608, `.catalog-message__filters button`: acrescentar `text-decoration: none`, porque a pílula já parece botão.
  4. Criar `[data-catalog-outcome='error'] .catalog-message__icon { color: var(--danger); background: var(--danger-bg); }`.
  5. CatalogPage.tsx:262: mostrar `.sort-control` só com `!catalogError && (catalogLoading || catalog.data.total > 0)`. Durante a carga ele fica no lugar, para a barra não pular.
  Manter a `<div className="catalog-message" role="alert"...>` como está: tests/ui/foco-em-resultados.test.ts:21 trava esse trecho. O nome Limpar filtros também não muda.
- Arquivos: src/components/CatalogFeedback.tsx; src/styles.css; src/pages/CatalogPage.tsx
- Aceite: No catálogo vazio com filtro, há 1 `.button--green` dentro de `.catalog-message` (hoje 0). Com erro ou 0 resultados, `document.querySelectorAll('.sort-control').length` dá 0 (hoje 1). No erro, o fundo do ícone é #f8dcd9 (hoje #c8f7da).
- Impacto: M · Esforço: P · Risco: B
- Depende de: E041, E043, E105
- Status: [ ]

<a id="e125"></a>

### E125 — Fazer o formulário Novo momento funcionar como janela

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: O formulário Novo momento cobre a tela, mas não prende o foco, não fecha com Esc e não se apresenta como janela.
- Usuário percebe: Quem usa teclado ou leitor de tela preenche e fecha sem se perder na página de trás.
- Evidência: src/components/RelationshipMoments.tsx:238, src/components/RelationshipMoments.tsx:239, src/components/RelationshipMoments.tsx:241, src/components/RelationshipMoments.tsx:264, src/components/relationship-moments.css:156, src/lib/dialogLayer.ts:53, src/lib/overlayDismiss.ts:14 (0 janelas anunciadas; o foco sai do formulário depois de 5 Tabs)
- Mudança:
  1. RelationshipMoments.tsx:238: envolver o formulário em `<div ref={dialogRef} className="relationship-moments__dialog" role="dialog" aria-modal="true" aria-labelledby="novo-momento-titulo">` e dar esse id ao `<h4>` da linha 241. O `aria-label` do formulário sai.
  2. Usar `useDialogLayer({ open, layerRef: dialogRef, onEscape: () => setOpen(false) })`, com o foco inicial no campo Que momento é este?. Ao fechar, o foco volta ao botão Novo momento.
  3. Fundo: o `onClick` manual da linha 238 → `{...backdropDismissProps(() => setOpen(false))}`.
  4. Cancelar (:264): sem classe → `className="button button--outline"`.
  5. relationship-moments.css:156: `z-index: 60` → `z-index: var(--z-dialog)`, se a E048 ainda não tiver trocado.
  6. relationship-moments.css: criar `.relationship-moments__dialog { width: min(100%, 560px); }` e deixar `.relationship-moments__form` com `width: 100%`. Sem isso a caixa nova encolhe o formulário de 560 para cerca de 320px.
  Os campos, o envio e as mensagens não mudam.
- Arquivos: src/components/RelationshipMoments.tsx; src/components/relationship-moments.css; src/components/RelationshipMoments.test.tsx
- Aceite: Teste novo em RelationshipMoments.test.tsx passa: `getByRole('dialog', { name: 'Novo momento' })` encontra 1 (hoje 0) e Esc fecha a janela. A 1366px o formulário mede 560px de largura. No navegador, 14 Tabs seguidos ficam dentro dela e, ao fechar, o foco volta ao botão.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E048, E106
- Status: [ ]

<a id="e126"></a>

### E126 — Confirmar Limpar fila, Encerrar e Spam no admin

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Limpar fila, Encerrar e Spam agem no primeiro clique, com o mesmo botão das ações comuns, e o estágio final do pedido não volta.
- Usuário percebe: Ninguém cancela avisos nem encerra um pedido por um toque errado.
- Evidência: src/pages/BackofficePage.tsx:161, src/pages/BackofficePage.tsx:485, src/pages/BackofficePage.tsx:489, src/pages/BackofficePage.tsx:785, src/pages/BackofficePage.tsx:846, src/pages/ContactBackofficePage.tsx:211, src/pages/ContactBackofficePage.tsx:217, src/styles.css:2613 (3 ações sem volta em 2 telas; 0 confirmações)
- Mudança: Reaproveitar a janela `.customer-confirmation`, com `useDialogLayer` e `backdropDismissProps`, igual a CustomerQuotePage.tsx:399. Cancelar (`button--outline`) recebe o foco inicial; o botão que confirma usa `button--danger`, criado na E123.
  1. Limpar fila (BackofficePage.tsx:846): o envio valida o motivo como hoje e, se passar, abre a janela 'Limpar a fila de notificações?', com o motivo digitado e o aviso de que os envios pendentes serão cancelados. Só o botão Limpar fila da janela chama a rotina atual.
  2. Estágio do pedido (BackofficePage.tsx:488-492): para `closed` e `spam`, abrir a janela com a empresa e o protocolo. Texto: 'Encerrar o pedido de {empresa}?' ou 'Marcar o pedido de {empresa} como spam?', seguido de 'Este estágio é final e não pode ser desfeito aqui.'.
  3. Estágio do contato (ContactBackofficePage.tsx:211-220): a mesma janela para `closed` e `spam`, citando o nome ou o e-mail do contato, sem a frase de estágio final, porque nessa tela ele pode mudar de novo.
  4. O botão Spam nas 2 telas: `button--outline` → `button--danger-outline`, mantendo `button--compact`. Os outros estágios seguem em 1 clique.
  No mesmo PR, atualizar ContactBackofficePage.test.tsx:81, que clica em Encerrado e espera a mudança direta.
- Arquivos: src/pages/BackofficePage.tsx; src/pages/ContactBackofficePage.tsx; src/pages/BackofficePage.test.tsx; src/pages/ContactBackofficePage.test.tsx
- Aceite: Testes novos passam nas 2 páginas: 1 clique em Limpar fila, Encerrada, Encerrado ou Spam abre 1 `role="dialog"` e faz 0 chamadas ao banco (hoje faz 1). Só o botão da janela faz 1 chamada. Cancelar e Esc fazem 0.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E106, E123
- Status: [ ]

<a id="e127"></a>

### E127 — Unificar o carregamento: esqueleto, giro único e abertura nas cores da marca

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Cinco telas carregam só com uma linha de texto, três ícones de espera ficam parados, outros seis usam duas animações próprias e a tela de abertura tem cores fora da paleta.
- Usuário percebe: A pessoa vê a tela quase vazia ou um ícone parado e acha que o site travou.
- Evidência: src/pages/CustomerAccountPage.tsx:139, src/pages/CustomerQuotePage.tsx:367, src/pages/SharedSelectionPage.tsx:239, src/pages/BackofficePage.tsx:204, src/components/LoadingSurface.tsx:9, src/components/account/CompanyCalendar.tsx:79, src/components/product/SeeWithMyBrand.tsx:156, index.html:41 (5 carregamentos só com texto; 9 ícones sem a classe padrão (3 parados, 6 com classe própria); 7 cores fora da paleta na abertura) · NÃO VERIFICADO VISUALMENTE
- Mudança: 1) Texto solto → LoadingSurface com 3 a 6 .route-skeleton__card dentro de .route-skeleton__cards (modelo em src/components/RouteSkeleton.tsx:11) em CustomerAccountPage:139, CustomerQuotePage:367, SharedSelectionPage:239, BackofficePage:204 e :449. O label é o mesmo texto de hoje, sem as reticências, que o componente já acrescenta. 2) Em src/styles.css, criar .loading-surface__frames { display: contents }, para os quadros voltarem à grade do pai (.product-loading, linha 860, em 3 colunas). Tirar essa classe de PENDENTES_DE_APROVACAO e baixar em 1 o toHaveLength em tests/ui/marcacao-sem-estilo.test.ts, no mesmo PR. 3) Giro: em CompanyCalendar:79 e SeeWithMyBrand:156 e :197, acrescentar className="is-spinning". Em RelationshipMoments:209 e :266 e IdeaAiPage:296, spin → is-spinning. Em BrandKitAccount:175, :198 e :230, brand-account__spin → is-spinning. Apagar as regras antigas em relationship-moments.css:202-207 e brand-kit-account.css:26 e :28, com os @keyframes que elas usavam. Não tocar em .submit-spinner, travado por tests/scripts/reduced-motion-feedback.test.ts. 4) Abertura (#app-boot em index.html), com valor literal porque o CSS ainda não carregou: #12203f → #111410; #5b6478 → #5d635e; #f5f2ea → #f3f1e8; #fbf9f4 → #fffef8; #e6e0d2, #e0d9c9 e #e8e2d4 → #e8e5d9; 13px → 12px; max-width 1180px → 1440px. Na linha 7 de index.html, a meta theme-color #f5f2ea → #f3f1e8. Em public/manifest.webmanifest, background_color e theme_color #f5f2ea → #f3f1e8. tests/scripts/manifesto-aplicativo.test.ts trava #f5f2ea na meta theme-color e passa a esperar #f3f1e8 no mesmo PR.
- Arquivos: src/pages/CustomerAccountPage.tsx, src/pages/CustomerQuotePage.tsx, src/pages/SharedSelectionPage.tsx, src/pages/BackofficePage.tsx, src/pages/IdeaAiPage.tsx, src/components/account/CompanyCalendar.tsx, src/components/product/SeeWithMyBrand.tsx, src/components/RelationshipMoments.tsx, src/components/relationship-moments.css, src/components/brand/BrandKitAccount.tsx, src/components/brand/brand-kit-account.css, src/styles.css, index.html, public/manifest.webmanifest, tests/ui/marcacao-sem-estilo.test.ts, tests/scripts/manifesto-aplicativo.test.ts
- Aceite: `grep -rnE "<Loader(2|Circle)" src --include=*.tsx | grep -v is-spinning | grep -v test | wc -l` passa de 9 para 0. `grep -ciE "12203f|5b6478|f5f2ea|fbf9f4" index.html` dá 0. As 5 telas mostram ao menos 3 blocos de esqueleto durante a espera. Com movimento reduzido, o ícone fica parado.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E027
- Status: [ ]

## Onda 8 · Navegação e acessibilidade

<a id="e128"></a>

### E128 — Deixar um só botão verde por tela na conta, no orçamento e na aprovação

- Onda: 8 Navegação e acessibilidade
- Tipo: Padronização
- Problema: A conta do cliente mostra até sete botões verdes ao mesmo tempo, a aprovação mostra dois e, no orçamento, o verde está em pedir de novo enquanto abrir a proposta fica preto.
- Usuário percebe: Com vários botões na mesma cor forte, a pessoa não sabe qual é o próximo passo.
- Evidência: src/pages/CustomerAccountPage.tsx:134, src/pages/CustomerAccountPage.tsx:329, src/components/brand/BrandKitCard.tsx:89, src/components/account/CompanyCalendar.tsx:94, src/components/SavedSelections.tsx:188, src/pages/ApprovalPage.tsx:356, src/pages/CustomerQuotePage.tsx:379, src/pages/CustomerQuotePage.tsx:385 (Até 7 verdes em /minha-conta, 2 em /aprovar e 1 no lugar errado no detalhe do orçamento)
- Mudança: Conta: fica verde só Criar novo briefing (CustomerAccountPage:134). Passam de button--green para button--outline: CustomerAccountPage:141 (Explorar o radar) e :329 (Baixar meus dados), BrandKitCard:89, CompanyCalendar:94 e :108, SavedSelections:188. O botão de SavedSelections:231 está dentro de janela e fica como está. Aprovação: Aprovo (src/components/approval/ApproveActions.tsx:80) fica verde; Montar a minha campanha (ApprovalPage:356) passa de button--green para button--light. O envio em ApprovalPage:299 é de outro estado e fica. Orçamento: Solicitar novamente (CustomerQuotePage:379) passa de button--green para button--light. Em :385, Abrir proposta é um <button> sem classe: na proposta vigente (proposal.isCurrent e não vencida) recebe className="button button--green"; nas demais continua preto. Em src/styles.css:2584, .customer-proposals button → .customer-proposals button:not(.button), porque a regra atual vence .button--green. A regra de celular (linha 2674), que só ajusta largura, continua valendo para todos.
- Arquivos: src/pages/CustomerAccountPage.tsx, src/pages/CustomerQuotePage.tsx, src/pages/ApprovalPage.tsx, src/components/brand/BrandKitCard.tsx, src/components/account/CompanyCalendar.tsx, src/components/SavedSelections.tsx, src/styles.css
- Aceite: No navegador, document.querySelectorAll('main .button--green') devolve no máximo 1 item visível em /minha-conta, no detalhe do orçamento com proposta vigente e em /aprovar. No detalhe, esse item é Abrir proposta.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E103
- Status: [ ]

<a id="e129"></a>

### E129 — Dar 44px de toque aos botões compactos e aos links soltos da conta e do admin

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: O botão compacto tem 40px fixos também no toque e cinco grupos de link de texto ficam abaixo de 44px.
- Usuário percebe: No celular, a pessoa toca no vizinho em vez do botão que queria.
- Evidência: src/styles.css:207, src/pages/ContactBackofficePage.tsx:215, src/pages/BackofficePage.tsx:185, src/pages/customer-quote.css:6, src/styles.css:2493, src/styles.css:2506, src/components/approval/approve-actions.css:9, src/pages/duel.css:25 (112 alvos pequenos na fila de contatos e 41 na de orçamentos em 375px, mais 5 regras de link)
- Mudança: Em src/styles.css:207, .button--compact min-height: 40px → var(--control-sm). Acrescentar @media (pointer: coarse) { .button--compact { min-height: var(--control-md); } }. Nos links de customer-quote.css:6, styles.css:2493 (34px), styles.css:2506 (40px), approve-actions.css:9 e duel.css:25: → display: inline-flex; align-items: center; min-height: var(--control-md), sem mudar cor nem texto. Dois testes mudam no mesmo PR: tests/ui/alvos-e-rodape.test.ts:16 exige ".button--compact { min-height: 40px" e passa a exigir var(--control-sm), com um caso novo para o bloco de toque; e2e/backoffice.spec.ts, no teste D30, exige altura mínima de 40 na fila com mouse e passa a exigir 36, com o comentário atualizado.
- Arquivos: src/styles.css, src/pages/customer-quote.css, src/components/approval/approve-actions.css, src/pages/duel.css, tests/ui/alvos-e-rodape.test.ts, e2e/backoffice.spec.ts
- Aceite: Em 375px com toque, todo .button--compact e todo link dessas 5 regras mede ao menos 44px de altura em /admin/contatos e /admin/orcamentos. Com mouse, o compacto mede 36px. `grep -n "button--compact { min-height: 40px" src/styles.css` passa de 1 para 0.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E044, E103
- Status: [ ]

<a id="e130"></a>

### E130 — Levar quantidade, ordem e lixeira da gaveta a 44px

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: No celular, os botões de mais e menos da gaveta têm 30px de largura, as setas de ordem têm 32px e a lixeira tem 42px.
- Usuário percebe: Ao ajustar a quantidade na Minha seleção, o dedo pega o botão errado e pode apagar um item.
- Evidência: src/styles.css:1630, src/styles.css:779, src/styles.css:991, src/styles.css:994, src/styles.css:954, src/styles.css:1628, src/styles.css:989, tests/ui/estilos-legibilidade.test.ts:34 (Com 12 itens: 24 botões de 30x42px, 24 setas de 32x32px e 12 lixeiras de 42px) · NÃO VERIFICADO VISUALMENTE
- Mudança: Em src/styles.css: linha 1630, colunas 30px 62px 30px → var(--control-md) minmax(56px, 1fr) var(--control-md). Linha 779, height: 44px → calc(var(--control-md) + 2px), para sobrar 44px por dentro da borda. Linha 991, setas 32x32px → var(--control-md) nos dois lados. Linha 994, lixeira 42x42px → var(--control-md). Linha 954, terceira coluna 42px → var(--control-md). Linha 1628, terceira coluna 40px → var(--control-md). Linha 989, gap 2px → var(--space-2). As setas continuam empilhadas; lado a lado ocupariam 88px e estourariam em 320px. tests/ui/estilos-legibilidade.test.ts:34 exige height: 44px e muda no mesmo PR para o novo valor.
- Arquivos: src/styles.css, tests/ui/estilos-legibilidade.test.ts
- Aceite: Em 375px e 320px, com 12 itens na gaveta, os botões de quantidade, as setas e a lixeira medem ao menos 44x44px, nenhum se sobrepõe e scrollWidth da gaveta é igual a clientWidth.
- Impacto: A · Esforço: P · Risco: M
- Depende de: E041, E044
- Status: [ ]

<a id="e131"></a>

### E131 — Reduzir a trilha de progresso a uma linha no celular

- Onda: 8 Navegação e acessibilidade
- Tipo: Ajuste
- Problema: No celular a trilha mostra os passos e uma frase que quebra linha, e toma 73px antes do conteúdo.
- Usuário percebe: Sobra menos tela para ver os produtos.
- Evidência: src/styles.css:3010, src/styles.css:3016, src/components/ProgressTrail.tsx:33 (73px de altura em 375px; meta de 36px)
- Mudança: Em src/styles.css, criar @media (max-width: 35em) com duas regras. .progress-trail: padding 8px 16px → var(--space-1) var(--space-4). .progress-trail__sentence: some só da vista, com as mesmas propriedades de .sr-only (linha 154). A frase continua no HTML com aria-live, então o leitor de tela segue anunciando. Não usar display: none. Acima de 35em nada muda.
- Arquivos: src/styles.css
- Aceite: Em 375px, .progress-trail mede até 36px de altura (hoje 73px) e document.querySelector('.progress-trail__sentence').textContent não é vazio. Em 768px a frase continua visível.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E041
- Status: [ ]

<a id="e132"></a>

### E132 — Tirar a trilha de progresso das telas de admin, conta, acesso e aprovação

- Onda: 8 Navegação e acessibilidade
- Tipo: Ajuste
- Problema: A trilha de ideia, seleção, kit e briefing aparece em toda rota, até na fila do admin e no orçamento já enviado.
- Usuário percebe: Quem já enviou o pedido, ou trabalha na fila, vê um passo a passo que não serve ali.
- Evidência: src/components/Layout.tsx:379, src/components/ProgressTrail.tsx:33 (7 grupos de rota mostram a trilha sem precisar)
- Mudança: Em src/components/Layout.tsx:379, só renderizar <ProgressTrail /> quando location.pathname não casar com /^\/(admin|minha-conta|entrar|auth\/confirm|definir-senha|orcamento\/enviado|aprovar)(\/|$)/. Ela continua em /catalogo, /produto, /montar-kit, /orcamento e nas demais telas de escolha. Acrescentar em src/components/Layout.progressTrail.test.tsx um caso com /orcamento (aparece) e um para cada grupo da lista (não aparece). A trilha em si não muda, e src/components/ProgressTrail.test.tsx continua igual.
- Arquivos: src/components/Layout.tsx, src/components/Layout.progressTrail.test.tsx (novo)
- Aceite: Com itens na seleção, document.querySelectorAll('.progress-trail').length é 0 em /admin/orcamentos, /minha-conta, /entrar e /aprovar (hoje 1) e continua 1 em /catalogo e /orcamento. O teste novo falha antes da mudança e passa depois.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e133"></a>

### E133 — Aumentar o toque em atalhos, setas, mapa do site e rodapé

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: Atalhos de 34px, setas de 28px de largura e links do mapa do site e do rodapé ficam abaixo do mínimo de toque.
- Usuário percebe: No celular é difícil acertar o atalho ou o link certo na primeira tentativa.
- Evidência: src/styles.css:1984, src/styles.css:1762, src/styles.css:2105, src/styles.css:2110, src/pages/idea.css:40, src/pages/idea.css:38, src/styles.css:1424, src/components/Layout.tsx:434 (40 atalhos de 34px, 16 setas de 28x40px, 60 links do mapa do site e 1 link do rodapé)
- Mudança: Em src/styles.css:1984 e :1762, min-height: 34px → var(--control-sm). Em um bloco @media (pointer: coarse), colocado depois dessas regras (criar, se ainda não existir): os atalhos das linhas 1984 e 1762 → min-height: var(--control-md); .category-tree__row, coluna de 28px → var(--control-md); .category-tree__expand e .category-tree__spacer, de 28x40px → var(--control-md) nos dois lados. Em src/pages/idea.css:40, .site-map__group a → display: inline-flex; align-items: center; min-height: var(--control-sm), e var(--control-md) em um bloco @media (pointer: coarse) do próprio arquivo. Linha 39, gap 4px → 0. Linha 38, espaço entre linhas 14px → var(--space-2). Em src/styles.css, criar .footer-bottom a { display: inline-flex; align-items: center; min-height: var(--control-md); } para o link de Layout.tsx:434. O tamanho da letra do rodapé é da E081.
- Arquivos: src/styles.css, src/pages/idea.css
- Aceite: Em 375px com toque, os atalhos, as setas, os links de /mapa-do-site e o link final do rodapé medem ao menos 44px de altura, e as setas 44px de largura. Com mouse, nenhum mede menos de 36px. Sem rolagem lateral em 375px.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E041, E044
- Status: [ ]

<a id="e134"></a>

### E134 — Informar ao leitor de tela os campos obrigatórios e o item de cada botão

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: Oito campos obrigatórios só trazem o asterisco e os botões de mais e menos da gaveta têm todos o mesmo nome.
- Usuário percebe: Quem usa leitor de tela não sabe o que é obrigatório nem de qual produto está mudando a quantidade.
- Evidência: src/pages/QuotePage.tsx:985, src/pages/QuotePage.tsx:1003, src/components/ConversationForm.tsx:174, src/components/ConversationForm.tsx:179, src/components/ConversationForm.tsx:203, src/components/QuoteDrawer.tsx:562, src/components/QuoteDrawer.tsx:575 (8 campos sem aria-required e 2 botões por item com nome repetido (24 em uma seleção de 12 itens)) · NÃO VERIFICADO VISUALMENTE
- Mudança: Acrescentar aria-required="true" em QuotePage.tsx:985 (nome), :987 (empresa), :989 (e-mail), :990 (telefone) e :1003 (autorização), e em ConversationForm.tsx:174, :179 e :203. Não usar required, para manter o noValidate e os avisos próprios. Em QuoteDrawer.tsx:562, aria-label 'Diminuir quantidade' → `Diminuir quantidade de ${item.name}`; em kit, 'Diminuir quantidade de kits' → `Diminuir quantidade de kits de ${item.name}`. Em :575, o mesmo com Aumentar. e2e/smoke.spec.ts:934 e :958 buscam por parte do nome e continuam passando.
- Arquivos: src/pages/QuotePage.tsx, src/components/ConversationForm.tsx, src/components/QuoteDrawer.tsx
- Aceite: `grep -o 'aria-required="true"' src/pages/QuotePage.tsx src/components/ConversationForm.tsx | wc -l` passa de 0 para 8. Com 2 itens na gaveta, os 4 botões de quantidade têm 4 nomes diferentes.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

## Onda 9 · Responsivo, textos e formatos

<a id="e135"></a>

### E135 — Corrigir os textos sem acento no site e nas telas internas

- Onda: 9 Responsivo, textos e formatos
- Tipo: Correção
- Problema: Avisos, títulos, mensagens compartilhadas e telas internas saem sem acento, como "Nao achou?", "Uma peca nova" e "Marcar a area do logo".
- Usuário percebe: O texto parece descuidado e tira a confiança, até na mensagem que vai pelo WhatsApp.
- Evidência: src/components/CatalogFeedback.tsx:116, src/lib/novelties.ts:53, src/lib/brandKit.ts:45, src/components/product/RealLife.tsx:20, src/lib/handoffLink.ts:9, src/pages/ProductPage.tsx:116, src/pages/admin/AreaMarkerPage.tsx:41, src/pages/admin/AreaMarkerPage.tsx:50 (21 linhas em 15 arquivos no site; 13 linhas em 2 arquivos no back-office)
- Mudança: Regra: só o texto visível muda, sem tocar em nome de variável, chave ou comentário. O comando do aceite lista os pontos. CatalogFeedback:116 → 'Não achou? Revise o seu briefing'. NoveltyFeedItem:36 → 'Ver o catálogo inteiro'. novelties:53 e :54 → 'Uma peça nova entrou no catálogo nos últimos sete dias.' e '… peças novas entraram no catálogo nos últimos sete dias.'. magazines:25 → 'Grade de catálogo'. brandKit:45 e :46 → 'autorização' e 'você'. RealLife:20 → 'já' e 'autorização'. usageIndex:103 → 'dado do próprio cliente'. QuoteDrawer:250 e handoffLink:9 → 'Seleção de brindes'. SharedSelectionPage:192 passa a ignorar as duas formas, 'Selecao de brindes' e 'Seleção de brindes', porque há links antigos já enviados. ProductPage:116 → `Ajustamos para o mínimo deste item: ${product.minQuantity.toLocaleString('pt-BR')}.`. ProductPage:157 → 'Depois de um mês'. QuotePage:70 → 'Marque a autorização de contato para podermos responder seu briefing.'. api/present-page.ts:44, :45 e :64 → 'Presente não encontrado', 'Este QR não abre mais um presente. Peça o link de novo para quem mandou o kit.' e 'peça'/'peças'. api/shared-selections.ts:90 e :98 → 'não está disponível' e 'as peças do kit'. api/_lib/publicProductPage.ts:172 → 'Técnicas de personalização'. Mudam no mesmo PR: src/lib/novelties.test.ts:58 e :63 e tests/api/product-content-metadata.test.ts:84. Fora daqui: interrogação no lugar do acento (E023).
  Telas internas: Só texto visível; nomes de variável e a rota ficam. AreaMarkerPage:41 → 'Não encontrei o SKU … no catálogo.'. :50 → 'O catálogo não respondeu agora. Tente de novo em instantes.'. :107 → 'O navegador não deixou copiar. Selecione o texto abaixo e copie.'. :113 → 'Marcar área do logo'. :114 → 'Voltar ao back-office'. :116 → 'Marcar a área do logo'. :117 → 'desenhar o retângulo' e 'nada é gravado aqui'. :132 → 'Superfície'. :135 → 'Curva (desliga o mockup até a fase 3)'. :144 → 'Foto do produto com a área do logo'. :160 → 'Área marcada sobre esta foto'. ContactBackofficePage:154 → 'Página'. :170 → 'Próxima'.
- Arquivos: src/components/CatalogFeedback.tsx, src/components/feed/renderers/NoveltyFeedItem.tsx, src/lib/novelties.ts, src/lib/magazines.ts, src/lib/brandKit.ts, src/lib/usageIndex.ts, src/lib/handoffLink.ts, src/components/product/RealLife.tsx, src/components/QuoteDrawer.tsx, src/pages/SharedSelectionPage.tsx, src/pages/ProductPage.tsx, src/pages/QuotePage.tsx, api/present-page.ts, api/shared-selections.ts, api/_lib/publicProductPage.ts, src/lib/novelties.test.ts, tests/api/product-content-metadata.test.ts, src/pages/admin/AreaMarkerPage.tsx, src/pages/ContactBackofficePage.tsx
- Aceite: `grep -rnE "Nao achou|catalogo inteiro|(Uma peca|pecas) nova|Grade de catalogo|autorizacao (para|de contato|escrita)|voce tem|para o minimo|Depois de um mes|'Selecao de brindes|Presente nao|QR nao abre|'pecas'|presente nao esta|as pecas do kit|Tecnicas de person|do proprio cliente" src api --include=*.ts --include=*.tsx | grep -v "\.test\." | grep -vE ":[0-9]+: *(//|/?\*)" | wc -l` passa de 21 para 1 (a comparação com links antigos em SharedSelectionPage). Telas internas: `grep -nE "area do logo|catalogo|Nao encontrei|nao deixou|retangulo e|nada e gravado|>Superficie|mockup ate|Area marcada|backoffice<" src/pages/admin/AreaMarkerPage.tsx | wc -l` passa de 11 para 0. `grep -nE "/> Pagina|^ *Proxima" src/pages/ContactBackofficePage.tsx | wc -l` passa de 2 para 0.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E023
- Status: [ ]

<a id="e136"></a>

### E136 — Tirar do mapa do site a promessa de preço e de filtro por orçamento e prazo

- Onda: 9 Responsivo, textos e formatos
- Tipo: Correção
- Problema: O mapa do site diz que os produtos filtram por orçamento e prazo e que o kit tem preço por volume, o que o site não oferece.
- Usuário percebe: A pessoa entra para ver preço e filtro que não existem.
- Evidência: src/lib/navigation.ts:30, src/lib/navigation.ts:33, src/pages/SiteMapPage.tsx:26, src/pages/SiteMapPage.tsx:49 (2 descrições) · NÃO VERIFICADO VISUALMENTE
- Mudança: Em src/lib/navigation.ts:30, 'Todos os brindes, filtráveis por categoria, orçamento e prazo.' → 'Todos os brindes, com busca e filtros por categoria.'. Em :33, 'Combine itens em um kit com preço por volume.' → 'Combine itens em um kit e peça a proposta do conjunto.'. Rótulos, rotas e ordem não mudam. Nenhum teste trava esses textos hoje.
- Arquivos: src/lib/navigation.ts
- Aceite: `grep -cE "preço por volume|orçamento e prazo" src/lib/navigation.ts` passa de 2 para 0, e /mapa-do-site mostra os dois textos novos.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e137"></a>

### E137 — Citar nos avisos o nome real dos botões de envio e de exclusão

- Onda: 9 Responsivo, textos e formatos
- Tipo: Correção
- Problema: O aviso de reenvio manda clicar em Solicitar orçamento e o do consentimento cita Excluir meus dados, mas os botões se chamam Enviar briefing e Excluir minha conta.
- Usuário percebe: A pessoa procura na tela um botão que não existe e fica sem saída.
- Evidência: src/lib/visitorErrors.ts:94, src/lib/visitorErrors.ts:95, src/pages/QuotePage.tsx:1009, src/pages/CustomerQuotePage.tsx:390, src/pages/CustomerAccountPage.tsx:349, src/lib/visitorErrors.test.ts:75, src/pages/QuotePage.context.test.tsx:487 (3 textos que citam botão inexistente) · NÃO VERIFICADO VISUALMENTE
- Mudança: Em src/lib/visitorErrors.ts:94 e :95, 'clique em Solicitar orçamento de novo' → 'clique em Enviar briefing de novo'. Em src/pages/CustomerQuotePage.tsx:390, 'para apagar tudo use “Excluir meus dados”.' → 'para apagar tudo, use “Excluir minha conta” em Meus orçamentos.', com Meus orçamentos como <Link className="text-link" to="/minha-conta">. Mudam no mesmo PR: src/lib/visitorErrors.test.ts:75 e src/pages/QuotePage.context.test.tsx:477 e :487. A regra de reenvio e a de exclusão não mudam.
- Arquivos: src/lib/visitorErrors.ts, src/pages/CustomerQuotePage.tsx, src/lib/visitorErrors.test.ts, src/pages/QuotePage.context.test.tsx
- Aceite: `grep -c "Solicitar orçamento" src/lib/visitorErrors.ts` passa de 2 para 0 e `grep -c "Excluir meus dados" src/pages/CustomerQuotePage.tsx` passa de 1 para 0. Os dois arquivos de teste passam com o texto novo.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e138"></a>

### E138 — Levar a 16px os campos que ainda dão zoom no iPhone

- Onda: 9 Responsivo, textos e formatos
- Tipo: Correção
- Problema: Cinco regras de campo são mais fortes que a regra geral de 16px e deixam o texto menor no celular.
- Usuário percebe: Ao tocar no campo, o iPhone aproxima a tela sozinho e a pessoa precisa voltar com os dedos.
- Evidência: src/styles.css:2971, src/styles.css:2588, src/pages/kit-builder.css:42, src/pages/idea.css:54, src/components/approval/approve-actions.css:6, src/components/account/my-magazines.css:11 (8 de 158 campos abaixo de 16px: 5 com 13,12px, 2 com 14,4px e 1 com 15,2px) · NÃO VERIFICADO VISUALMENTE
- Mudança: No arquivo de cada regra, acrescentar @media (max-width: 47.5em) com o mesmo seletor e font-size: var(--text-body-lg), depois da regra base: .customer-adjustment textarea (styles.css:2588, hoje .82rem), .kit-builder__box select e .kit-builder__message textarea (kit-builder.css:42, .9rem), .idea-ai__field textarea (idea.css:54, .95rem), .approve-actions__adjust textarea (approve-actions.css:6, .88rem), .my-magazines__save select e input de texto (my-magazines.css:11, font: inherit). No computador os tamanhos ficam como estão. Não mexer no bloco geral de styles.css:2971, travado por tests/scripts/campo-sem-zoom.test.ts. Acrescentar nesse teste os 5 seletores.
- Arquivos: src/styles.css, src/pages/kit-builder.css, src/pages/idea.css, src/components/approval/approve-actions.css, src/components/account/my-magazines.css, tests/scripts/campo-sem-zoom.test.ts
- Aceite: Em 375px, getComputedStyle(campo).fontSize é 16px ou mais nos campos dessas 5 regras. O total de campos abaixo de 16px passa de 8 para 0, e o caso novo do teste falha antes e passa depois.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E040
- Status: [ ]

<a id="e139"></a>

### E139 — Trocar códigos internos por texto em português no admin

- Onda: 9 Responsivo, textos e formatos
- Tipo: Correção
- Problema: O admin mostra valores crus do sistema: estado do ajuste e ação em inglês, nome de tabela, máquina de estados e o código do operador.
- Usuário percebe: Quem atende lê "new" ou "status_changed" e não sabe o que fazer.
- Evidência: src/pages/BackofficePage.tsx:581, src/pages/BackofficePage.tsx:628, src/pages/BackofficePage.tsx:482, src/pages/BackofficePage.tsx:130, src/pages/BackofficePage.tsx:878, src/pages/ContactBackofficePage.tsx:196, src/pages/ContactBackofficePage.tsx:307, src/lib/commercialBackofficeContract.ts:540 (9 textos técnicos em 3 arquivos)
- Mudança: 1) Em src/lib/commercialBackofficeContract.ts, ao lado de SITE_QUOTE_STATUS_LABELS, criar dois mapas. Ajuste: new 'Novo', triaged 'Em análise', resolved 'Respondido', closed 'Encerrado', reserva 'Outro estado'. Ação: status_changed 'Mudou o estágio', adjustment_replied 'Respondeu um ajuste', proposal_published 'Publicou uma proposta', contact_status_changed 'Mudou o estágio do contato', reserva 'Outra ação'. Usar em BackofficePage:581 e :628. 2) BackofficePage:482 → 'Só aparecem os estágios possíveis a partir do atual.'. 3) ContactBackofficePage:196 → 'Só aparecem os contatos desta página. Algumas mudanças não são aceitas, como voltar de encerrado para novo.'. 4) BackofficePage:878 e ContactBackofficePage:307 → 'Sua conta ainda não tem acesso ao back-office. Peça a liberação a quem administra o site.'. O título 'Acesso restrito.' fica, porque e2e/backoffice.spec.ts procura por ele. 5) Remover ' Operador: …' de BackofficePage:130 e ContactBackofficePage:323. 6) commercialBackofficeContract.ts:540 → 'Não é possível ir do estágio atual para esse.'. Mudam no mesmo PR: src/pages/ContactBackofficePage.test.tsx:59 (passa a exigir que Operador não apareça) e :83, src/lib/contactBackofficeContract.test.ts:117 e src/lib/commercialBackofficeContract.test.ts:170. O banco e os valores gravados não mudam.
- Arquivos: src/lib/commercialBackofficeContract.ts, src/pages/BackofficePage.tsx, src/pages/ContactBackofficePage.tsx, src/pages/ContactBackofficePage.test.tsx, src/lib/contactBackofficeContract.test.ts, src/lib/commercialBackofficeContract.test.ts
- Aceite: `grep -cE "commercial_operators|Operador:|máquina de estados|\{adjustment\.status\}|\{entry\.action\}"` passa de 5 para 0 em src/pages/BackofficePage.tsx e de 3 para 0 em src/pages/ContactBackofficePage.tsx.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e140"></a>

### E140 — Usar Cód. no lugar de SKU na busca e no pedido

- Onda: 9 Responsivo, textos e formatos
- Tipo: Padronização
- Problema: Os cartões dizem Cód., mas a busca por código, o catálogo sem resultado e o pedido no admin dizem SKU.
- Usuário percebe: A mesma informação aparece com dois nomes e um deles é sigla técnica.
- Evidência: src/pages/CatalogPage.tsx:260, src/components/CatalogFeedback.tsx:101, src/pages/BackofficePage.tsx:510 (3 textos em 3 arquivos)
- Mudança: CatalogPage.tsx:260, `SKU “${exactSku}”` → `Cód. “${exactSku}”`. CatalogFeedback.tsx:101, 'Buscar pelo SKU exato “…”' → 'Buscar pelo código exato “…”'. BackofficePage.tsx:510, '· SKU {item.sku} ·' → '· Cód. {item.sku} ·'. Nomes de variável e de parâmetro ficam. A ferramenta interna Marcar área continua com SKU, porque o arquivo da ficha usa esse nome.
- Arquivos: src/pages/CatalogPage.tsx, src/components/CatalogFeedback.tsx, src/pages/BackofficePage.tsx
- Aceite: `grep -nE "SKU (“|exato|\{)" src/pages/CatalogPage.tsx src/components/CatalogFeedback.tsx src/pages/BackofficePage.tsx | wc -l` passa de 3 para 0.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [ ]

<a id="e141"></a>

### E141 — Mostrar quantidades com ponto de milhar e acertar o singular de kit

- Onda: 9 Responsivo, textos e formatos
- Tipo: Correção
- Problema: Nove pontos imprimem a quantidade crua, como 12000, e o montador escreve "1 kits".
- Usuário percebe: Número grande sem ponto é fácil de ler errado, e o erro vai para o pedido.
- Evidência: src/pages/BackofficePage.tsx:510, src/components/magazine/MagazineSheet.tsx:128, src/components/magazine/MagazineSheet.tsx:134, src/pages/ApprovalPage.tsx:321, src/components/ApprovalPresentation.tsx:195, src/pages/ApprovalPrintPage.tsx:251, src/pages/SharedSelectionPage.tsx:246, src/pages/KitBuilderPage.tsx:594 (9 linhas sem ponto de milhar e 1 plural errado, em 8 arquivos)
- Mudança: Aplicar .toLocaleString('pt-BR') ao número exibido: item.quantity em BackofficePage:510 e MagazineSheet:134; item.kitQuantity em MagazineSheet:128, ApprovalPage:321, ApprovalPresentation:195, ApprovalPrintPage:251 e SharedSelectionPage:246, junto com o item.unitsPerKit da mesma frase (em MagazineSheet ele está na linha 129); item.unitsPerKit na conta exibida em QuotePage:883; catalog.data.total em KitBuilderPage:565. Não mudar o valor dos campos de digitação. Em KitBuilderPage:594, que já tem o ponto de milhar, `{minimum.toLocaleString('pt-BR')} kits` → `{minimum.toLocaleString('pt-BR')} {minimum === 1 ? 'kit' : 'kits'}`. e2e/smoke.spec.ts:377 e e2e/kit-journeys.spec.ts:45 usam 60 e 100 kits e continuam passando.
- Arquivos: src/pages/BackofficePage.tsx, src/components/magazine/MagazineSheet.tsx, src/pages/ApprovalPage.tsx, src/components/ApprovalPresentation.tsx, src/pages/ApprovalPrintPage.tsx, src/pages/SharedSelectionPage.tsx, src/pages/QuotePage.tsx, src/pages/KitBuilderPage.tsx
- Aceite: Com quantidade 12000, as telas mostram 12.000. Com mínimo 1, o montador mostra "mínimo calculado: 1 kit". `grep -rnE "\{item\.kitQuantity\} kits" src --include=*.tsx | wc -l` passa de 4 para 0.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E140
- Status: [ ]

<a id="e142"></a>

### E142 — Chamar de orçamento, e não de solicitação, na área do cliente

- Onda: 9 Responsivo, textos e formatos
- Tipo: Padronização
- Problema: A área do cliente mistura solicitação, orçamento, pedido e briefing para a mesma coisa, e um aviso fala em carrinho, que o site não tem.
- Usuário percebe: A pessoa não sabe se solicitação e orçamento são coisas diferentes.
- Evidência: src/pages/CustomerAccountPage.tsx:142, src/pages/CustomerQuotePage.tsx:368, src/pages/CustomerQuotePage.tsx:379, src/pages/CustomerQuotePage.tsx:386, src/pages/CustomerLoginPage.tsx:156, src/lib/customerAccount.ts:79, src/lib/quoteConfirmation.ts:26, src/components/SavedSelections.tsx:214 (19 menções em 6 arquivos e 1 "carrinho")
- Mudança: Regra: o item da conta é orçamento; o formulário enviado é briefing; a ação de repetir é Pedir de novo. O comando do aceite lista os pontos. CustomerAccountPage:109 → 'seus orçamentos'; :141 → 'envie um briefing'; :142 'Ver solicitação' → 'Ver orçamento'. CustomerQuotePage:133 → 'este orçamento'; :367 → 'Carregando orçamento'; :368 e :369 'SOLICITAÇÃO' → 'ORÇAMENTO'; :379 e :396 'Solicitar novamente' → 'Pedir de novo'; :386 → 'vinculado a este orçamento'; :396 → 'enviar um novo briefing'. CustomerLoginPage:152, :156, :162 e :194 → 'orçamentos'. customerAccount.ts:67 'Encerrada' → 'Encerrado'; :79 → 'Este orçamento foi encerrado. Você pode usar o briefing como ponto de partida para um novo orçamento.'. quoteConfirmation.ts:26 → 'Seu briefing foi registrado aqui.'. CustomerRoute:10 → 'Seus orçamentos continuam registrados normalmente.'. SavedSelections:214 → 'A seleção salva será removida da sua conta. Os produtos da Minha seleção, neste navegador, continuam lá.'. Mudam no mesmo PR: e2e/kit-journeys.spec.ts:87 e :95, e2e/smoke.spec.ts:1939, :1942, :1951, :1952 e :2033, src/pages/CustomerQuotePage.dados.test.tsx:132 e src/lib/customerAccount.test.ts:17, que exige a palavra encerrada. tests/ui/glossario-jornada.test.ts continua passando.
- Arquivos: src/pages/CustomerAccountPage.tsx, src/pages/CustomerQuotePage.tsx, src/pages/CustomerLoginPage.tsx, src/lib/customerAccount.ts, src/lib/quoteConfirmation.ts, src/components/CustomerRoute.tsx, src/components/SavedSelections.tsx, src/pages/CustomerQuotePage.dados.test.tsx, src/lib/customerAccount.test.ts, e2e/kit-journeys.spec.ts, e2e/smoke.spec.ts
- Aceite: `grep -oE "[Ss]olicitaç(ão|ões)|SOLICITAÇÃO|Solicitar novamente" nos 6 primeiros arquivos soma 0 (hoje 19`). `grep -c "no carrinho" src/components/SavedSelections.tsx` passa de 1 para 0. tests/ui/glossario-jornada.test.ts passa.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E127, E128
- Status: [ ]

<a id="e143"></a>

### E143 — Reduzir os pontos de quebra a quatro medidas em em

- Onda: 9 Responsivo, textos e formatos
- Tipo: Padronização
- Problema: O CSS tem 29 cortes de largura diferentes, 26 regras deles em px ou rem, e telas vizinhas mudam de layout em larguras distintas.
- Usuário percebe: Em tablet e janela estreita, partes da mesma página ficam em formatos diferentes, umas de celular e outras de computador.
- Evidência: src/components/account/my-kits.css:29, src/styles.css:1395, src/styles.css:3060, src/styles.css:3116, src/pages/catalogs.css:14, src/pages/commemorative.css:121, src/components/magazine/magazine.css:464, src/styles.css:1427 (29 cortes diferentes; 26 regras em px ou rem (23 em páginas e componentes, 3 em src/styles.css)) · NÃO VERIFICADO VISUALMENTE
- Mudança: Regra de conversão, para max-width e min-width. 35em ← 420px, 560px, 620px, 640px, 30rem, 40rem, 37.5em. 47.5em ← 700px, 720px, 760px, 880px, 48rem, 42.5em, 45em, 47.5625em. 61.25em ← 900px, 1080px, 56.25em, 68.75em. 76.25em ← 1180px, 79.9375em. Listar com: `grep -rnE --include=*.css "@media[^{]*width: *[0-9.]+(px|rem|em)" src`. Exceção única: src/styles.css:1427 fica em 85em, porque entre 1220px e 1360px o cabeçalho com nomes completos não cabe (N-065); deixar isso escrito no comentário da regra. Quando duas regras do mesmo arquivo caírem no mesmo corte, manter as duas na ordem atual, sem fundir. O corte de src/lib/useCatalogPageState.ts já é 47.5em e não muda. Em src/lib/useIsMobileViewport.ts, MOBILE_VIEWPORT_QUERY passa de (max-width: 767px) para (max-width: 47.5em), e o teste ao lado (linha 31) acompanha; hoje, entre 761 e 767px, a página é de celular com estilo de tablet. Outros quatro testes mudam no mesmo PR: tests/ui/pontos-de-quebra-relativos.test.ts lista os cortes antigos e só lê styles.css com max-width, e passa a ler src/**/*.css, max-width e min-width, com os 4 cortes e a exceção; tests/ui/vocabulario-navegacao.test.ts:98 e :99 trocam 56.25em por 61.25em; tests/ui/pagina-atual-e-aviso.test.ts:35 troca 79.9375em por 76.25em; tests/scripts/areas-seguras-e-camadas.test.ts:71 troca 47.5625em por 47.5em.
- Arquivos: src/styles.css, src/lib/useIsMobileViewport.ts, src/lib/useIsMobileViewport.test.tsx, src/pages/*.css e src/components/**/*.css listados pelo comando, tests/ui/pontos-de-quebra-relativos.test.ts, tests/ui/vocabulario-navegacao.test.ts, tests/ui/pagina-atual-e-aviso.test.ts, tests/scripts/areas-seguras-e-camadas.test.ts
- Aceite: `grep -rnE --include=*.css "@media[^{]*width: *[0-9.]+(px|rem)" src | wc -l` passa de 26 para 0. `grep -rohE --include=*.css "(max|min)-width: *[0-9.]+em\)" src | grep -oE "[0-9.]+em" | sort -u` devolve só 35em, 47.5em, 61.25em, 76.25em e 85em. Os 4 testes citados passam. Sem rolagem lateral em 375, 390, 600, 768, 1024, 1240, 1280 e 1366px nas rotas de e2e/viewports.spec.ts.
- Impacto: M · Esforço: M · Risco: A
- Depende de: E001, E002, E003, E004, E005
- Status: [ ]

## Onda 10 · Blindagem

<a id="e144"></a>

### E144 — Criar teste que barra token inexistente e botão sem estilo

- Onda: 10 Blindagem
- Tipo: Padronização
- Problema: Um token que não existe ou uma variante de botão sem regra passa em todos os testes e só aparece como botão sem cor na tela.
- Usuário percebe: Botões e bordas somem sem ninguém perceber antes de publicar.
- Evidência: src/styles.css:3095, src/styles.css:2614, src/components/account/my-magazines.css:7, src/pages/quiz.css:13, src/pages/quiz.css:69, tests/ui/botoes-backoffice.test.ts:6, src/components/Layout.tsx:162, src/components/Layout.tsx:333 (50 usos de 10 nomes inexistentes em 6 arquivos; 117 de 402 botões sem classe) · NÃO VERIFICADO VISUALMENTE
- Mudança: 1) Criar tests/ui/tokens-definidos.test.ts (Vitest, sem dependência nova). Ele lê src/**/*.css e src/**/*.tsx, sem os arquivos .test.tsx, junta as definições e falha com arquivo e linha quando var(--nome) não tem definição nem valor de reserva. Valem como definição: --nome: no CSS, '--nome' como chave de objeto de estilo, ['--nome' as string] (Layout.tsx:333) e setProperty('--nome', …) (Layout.tsx:162 e :182). 2) tests/ui/botoes-backoffice.test.ts deixa de ler só BackofficePage.tsx e passa a ler src/**/*.tsx, sem os testes: toda classe button--x usada precisa de regra no CSS; <button> sem className só passa se estiver em uma lista de exceções com total gravado, que só pode baixar. As listas de tests/ui/marcacao-sem-estilo.test.ts já foram limpas na E018. Nenhum CSS de tela muda aqui.
- Arquivos: tests/ui/tokens-definidos.test.ts (novo), tests/ui/botoes-backoffice.test.ts
- Aceite: `npx vitest run tests/ui` passa. Trocar por engano var(--ink) por var(--inkk) em qualquer CSS, ou usar button--inexistente em qualquer tela, faz o teste falhar citando arquivo e linha; hoje os dois casos passam.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E018, E019, E030, E039, E055, E056
- Status: [ ]

<a id="e145"></a>

### E145 — Criar teste com teto para cor, peso, raio, sombra e texto fora do padrão

- Onda: 10 Blindagem
- Tipo: Padronização
- Problema: Nada impede que valores fora da escala voltem, e o teste de legibilidade aceita texto de 10px e lê só um arquivo.
- Usuário percebe: A cada mudança as telas voltam a ficar diferentes entre si e com letra miúda.
- Evidência: tests/ui/estilos-legibilidade.test.ts:13, tests/ui/estilos-legibilidade.test.ts:18, tests/ui/tokens-e-botoes-unicos.test.ts:1, src/styles/README.md:1, package.json:31 (Antes das migrações: 773 cores cruas, 216 pesos, 213 raios, 104 sombras e 321 textos abaixo de 12px (34,5%)) · NÃO VERIFICADO VISUALMENTE
- Mudança: 1) Criar tests/ui/padrao-visual.test.ts. Ele lê src/**/*.css e conta, fora dos blocos :root, os valores que não usam token em 7 dimensões: cor, peso, tamanho de texto, raio, sombra, tamanho de ícone e altura de controle. Cada dimensão tem um teto gravado no arquivo com o total medido no dia deste PR. O valor 0.75rem escrito à mão conta como fora do token. Acima do teto, falha e lista arquivo e linha; abaixo, falha pedindo para baixar o teto. 2) tests/ui/estilos-legibilidade.test.ts: limite < 0.625 → < 0.75, apagar a exceção da linha 18 e ler todos os src/**/*.css, menos approval-print.css e os blocos @media print. 3) Registrar em src/styles/README.md as escalas de texto, espaço, raio, sombra e altura com o nome de cada token. Sem script novo no package.json: `npm run check já roda o Vitest`.
- Arquivos: tests/ui/padrao-visual.test.ts (novo), tests/ui/estilos-legibilidade.test.ts, src/styles/README.md
- Aceite: `npx vitest run tests/ui/padrao-visual.test.ts tests/ui/estilos-legibilidade.test.ts` passa. Acrescentar color: #123456, border-radius: 7px ou font-size: .7rem em qualquer CSS de tela faz falhar; hoje passa.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E040, E041, E042, E043, E044, E049, E054, E057, E081, E082, E083, E084, E085, E086, E087, E088, E089, E090, E095, E096, E104
- Status: [ ]

<a id="e146"></a>

### E146 — Criar teste que acusa regra de celular anulada por outra folha

- Onda: 10 Blindagem
- Tipo: Padronização
- Problema: Regras de celular em src/styles.css perdem para o CSS da tela, carregado depois, e o ajuste nunca chega ao celular.
- Usuário percebe: A tela fica espremida no celular mesmo com o conserto já escrito.
- Evidência: src/main.tsx:4, src/styles.css:1476, src/styles.css:1572, src/styles.css:2640, src/styles.css:2682, src/styles.css:2683, src/pages/about.css:4, tests/ui/css-chega-na-tela.test.ts:18 (21 declarações anuladas: seleções salvas 6, contato 5, sobre 4, datas 3, seleção compartilhada 2, ideias 1) · NÃO VERIFICADO VISUALMENTE
- Mudança: 1) Em tests/ui/css-chega-na-tela.test.ts, acrescentar um caso: para cada par seletor e propriedade dentro de @media em src/styles.css, falhar se outra folha de src/ declarar o mesmo par fora de @media. A mensagem cita os dois arquivos e as linhas. 2) Mover o que sobrar depois de E001, E002, E003 e E005 para o arquivo da tela, dentro do mesmo @media e depois da regra base: src/pages/sharedselection.css (2 declarações) e src/pages/commemorative.css (3, de movimento reduzido). Apagar a versão morta em src/styles.css. Os valores não mudam, só o lugar.
- Arquivos: tests/ui/css-chega-na-tela.test.ts, src/styles.css, src/pages/sharedselection.css, src/pages/commemorative.css
- Aceite: O caso novo falha antes da movimentação e depois lista 0 pares anulados (21 hoje, contando os que E001 a E005 resolvem). Com movimento reduzido, a página de datas não anima. Em 375px, a seleção compartilhada aplica as 2 declarações que hoje se perdem.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E001, E002, E003, E005, E143
- Status: [ ]

<a id="e147"></a>

### E147 — Estender o teste de rolagem lateral à conta, ao admin e a 375px

- Onda: 10 Blindagem
- Tipo: Padronização
- Problema: O teste de rolagem lateral cobre 9 rotas públicas e deixa de fora a conta, o admin, o sobre e as ideias, onde o estouro aconteceu.
- Usuário percebe: A página volta a andar de lado no celular sem ninguém ser avisado.
- Evidência: e2e/viewports.spec.ts:11, e2e/viewports.spec.ts:33, e2e/helpers/overflow.ts:6, src/styles.css:2637, src/styles.css:2662, src/components/saved-selections.css:21, src/components/account/my-magazines.css:1 (9 rotas cobertas → 15; larguras medidas de até 637px em tela de 375px)
- Mudança: Em e2e/viewports.spec.ts, somar 6 rotas: /sobre, /ideias/onboarding, /minha-conta, /minha-conta/orcamentos/:id, /admin/orcamentos (fila e pedido aberto) e /admin/contatos. Além da largura de cada projeto, medir todas em 375px com page.setViewportSize. Para a conta, usar os dados simulados de e2e/helpers/customerAccount.ts. Para o admin, mover signInAsOperator, listPage e requestDetail de e2e/backoffice.spec.ts para e2e/helpers/backoffice.ts e importar nos dois arquivos. Os dados simulados levam e-mail de 60 letras, nome de empresa de 80 e uma revista, um kit e uma seleção salva. Tudo fictício, sem acesso ao banco.
- Arquivos: e2e/viewports.spec.ts, e2e/helpers/backoffice.ts (novo), e2e/backoffice.spec.ts
- Aceite: O teste cobre 15 rotas e passa com scrollWidth igual a clientWidth em 375px. Desfazer localmente a correção de E001 ou E007 faz o teste falhar citando a rota. e2e/backoffice.spec.ts continua passando.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E001, E002, E005, E006, E007, E038
- Status: [ ]

<a id="e148"></a>

### E148 — Barrar no lint comentário solto, código de acento e palavra sem acento

- Onda: 10 Blindagem
- Tipo: Padronização
- Problema: Comentário de código na tela, pr&eacute;via no botão e palavras sem acento passam no lint e na checagem de voz.
- Usuário percebe: Erros de texto já corrigidos voltam a aparecer no site.
- Evidência: src/pages/CustomerAccountPage.tsx:142, src/components/QuoteDrawer.tsx:488, eslint.config.js:57, scripts/validate-voice.mjs:24, scripts/validate-voice.mjs:38, package.json:31 (3 tipos de erro sem trava; a checagem de voz passa em 438 arquivos com eles dentro) · NÃO VERIFICADO VISUALMENTE
- Mudança: 1) Em eslint.config.js, no bloco files: ['src/**/*.{ts,tsx}'] (linha 57), acrescentar no-restricted-syntax em nível error com dois seletores: JSXText[value=/\/\*|\*\//] (comentário escrito como texto) e JSXExpressionContainer Literal[value=/&[a-z]+;/] (código de acento dentro de expressão). 2) Em scripts/validate-voice.mjs, a comparação tira os acentos antes de olhar, por isso não enxerga a falta deles. Acrescentar regras que leem o texto original: interrogação entre duas letras, ignorando endereço de página; código HTML em texto comum; e as palavras inteiras nao, voce, catalogo, selecao, autorizacao, solicitacao, pagina, proxima e minimo. Ignorar o que for só identificador ou caminho. Exceção única e comentada: a comparação com 'Selecao de brindes' em SharedSelectionPage, mantida por E135 para links antigos. 3) Em tests/validate-voice.node.mjs, um caso que reprova e um que aprova para cada regra.
- Arquivos: eslint.config.js, scripts/validate-voice.mjs, tests/validate-voice.node.mjs
- Aceite: `npm run lint e npm run voz:check` passam no código corrigido. Escrever /* teste */ solto no JSX faz o lint falhar. Escrever 'Nao achou' em um texto de tela faz voz:check falhar. Hoje os dois casos passam.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E008, E023, E135
- Status: [ ]

<a id="e149"></a>

### E149 — Criar página de referência dos componentes só para desenvolvimento

- Onda: 10 Blindagem
- Tipo: Padronização
- Problema: Não existe um lugar que mostre botão, campo, aviso e janela em todos os estados, e cada tela acaba criando a sua versão.
- Usuário percebe: Sem um modelo à vista, telas novas saem diferentes das antigas.
- Evidência: src/styles.css:289, src/components/OverlayCloseButton.tsx:8, src/components/LoadingSurface.tsx:5, src/App.tsx:223 (0 páginas de referência hoje; 131 combinações de classe de botão no código) · NÃO VERIFICADO VISUALMENTE
- Mudança: Criar src/pages/DesignReferencePage.tsx e registrar a rota /__design em src/App.tsx só quando import.meta.env.DEV for verdadeiro, com import dinâmico dentro da condição, para não entrar na versão publicada. Deixar a condição e o `<Route path="/__design" ...>` na mesma linha, como já é feito com as rotas de featureFlagEnabled. No mesmo PR, dois testes que leem App.tsx passam a ignorar as linhas com import.meta.env.DEV: tests/api/vercelContract.test.ts (lista rotasDoApp, ao lado do filtro de featureFlagEnabled) e src/lib/analytics.test.ts (caso 'toda rota declarada no App.tsx é reconhecida'). Não criar rewrite em vercel.json. A página usa os componentes e classes reais, sem CSS próprio, em 10 blocos: botão, campo, etiqueta, cartão, aviso, vazio, esqueleto, paginação, gaveta e janela. Cada bloco mostra normal, foco, desabilitado, carregando e erro, quando o estado existir, mais as escalas de texto, espaço, raio e cor pelos nomes dos tokens. Usar noIndex e não citar a rota em menu, rodapé, mapa do site ou sitemap. Dados fictícios fixos, sem chamada de rede.
- Arquivos: src/pages/DesignReferencePage.tsx (novo), src/App.tsx, src/lib/analytics.test.ts, tests/api/vercelContract.test.ts
- Aceite: Em `npm run dev`, /__design abre com 10 blocos e sem rolagem lateral em 375px. Depois de `npm run build`, `grep -rl "__design" dist | wc -l` dá 0, e em produção a rota mostra a página de não encontrado. `npx vitest run src/lib/analytics.test.ts tests/api/vercelContract.test.ts` passa.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E040, E041, E042, E043, E044, E103, E105, E106
- Status: [ ]

<a id="e150"></a>

### E150 — Criar teste que barra link para rota inexistente ou desligada

- Onda: 10 Blindagem
- Tipo: Padronização
- Problema: Nenhum teste compara os links internos com as rotas, e links para página inexistente ou desligada chegaram à produção.
- Usuário percebe: A pessoa clica em um link do próprio site e cai na página de não encontrado.
- Evidência: src/App.tsx:223, src/lib/navigation.ts:37, src/components/product/SeeWithMyBrand.tsx:201, src/components/feed/useFeedSource.ts:47, src/components/brand/BrandKitCard.tsx:89, src/pages/CustomerAccountPage.tsx:117, src/pages/IdeaAiPage.tsx:344, src/pages/IdeaAiPage.tsx:353 (1 link para rota inexistente e 13 destinos para 4 rotas com chave, em 7 arquivos, antes de E024 a E026) · NÃO VERIFICADO VISUALMENTE
- Mudança: Criar tests/ui/links-de-rota.test.ts (Vitest, sem dependência nova). Ele lê os path de src/App.tsx e separa os que só existem com chave ligada. Depois lê em src/**/*.tsx e src/**/*.ts, sem os arquivos de teste, os valores literais ou com modelo de to=, href=, fallbackTo=, to: e quizHref: que começam com /, tira busca e âncora e troca cada trecho variável por um segmento qualquer. Falha em dois casos, citando arquivo e linha: destino sem rota correspondente, e destino de rota com chave em arquivo que não consulta featureFlagEnabled. Lista de exceções, com o motivo escrito: src/components/brand/BrandKitCard.tsx, porque CustomerAccountPage.tsx:117 só o monta com a chave brandStudio ligada. Ignorar /api/, arquivos de public/ e a rota coringa. Se IdeaAiPage.tsx:344 (/escolher) e :353 (/quiz) ainda não tiverem a condição aplicada na E025, aplicar ali a mesma condição: sem a chave, o destino é /catalogo.
- Arquivos: tests/ui/links-de-rota.test.ts (novo); src/pages/IdeaAiPage.tsx (só se a E025 não tiver coberto)
- Aceite: `npx vitest run tests/ui/links-de-rota.test.ts` passa depois de E024, E025 e E026. Trocar um destino por /conta faz o teste falhar com arquivo e linha; hoje não há teste que acuse.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E024, E025, E026
- Status: [ ]

## Backlog além das 150

105 achados reais que ficaram fora por terem menos impacto. Só os títulos, por impacto.

**Impacto médio**

- Retângulo azul em volta do título na confirmação de envio
- Dois erros de português em títulos e textos
- Trazer Momentos de relacionamento para a paleta
- Trazer a apresentação de aprovação para a paleta
- /privacidade: título grande e texto fora do alinhamento
- Limitar os números decorativos gigantes
- Trocar a opacidade em texto por cor de apoio
- Aviso neutro do admin usa verde de sucesso
- Listas do pedido com marcador e ícone colado no texto
- Painel de notificações termina em um quadrado preto
- Trocar os botões principais feitos à mão pela classe comum
- Criar uma etiqueta única para situação e selo
- Usar uma única paginação
- Padronizar o espaço interno dos cartões
- Caixas de seleção de 13 a 20px sem área de toque
- Catálogo: lista de categorias corta o último item ao meio
- Montar kit: nome do produto cortado em uma linha
- Produto: três botões de apoio com larguras diferentes
- Passo 2 de 3 colado no botão de imprimir do briefing
- Buraco ao lado de Seu nome no formulário do briefing
- Contato: explicar o asterisco
- Contato: telefone diz “opcional” quando é obrigatório
- Corrigir telefone do pedido: aplicar a máscara
- Conta: preenchimento automático e tipo de e-mail
- Montar kit: teclado numérico nas quantidades
- /contato: cinco cartões em grade de dois deixam um buraco
- /tendencias: ações do cartão com estilos e larguras diferentes
- /escolher: três botões quebram em duas linhas no celular
- /ideia: duas respostas de prazo aparecem marcadas ao mesmo tempo
- /ideia: rótulo do setor diferente dos outros e exemplo que parece resposta
- Feed: links Pular e Continuar sem cara de clicáveis
- Quiz: Voltar, Pular e Ver o catálogo com três tamanhos
- Grade de 4 colunas com vaga vazia e foto com faixas cinza
- Topo do estúdio desalinhado das seções
- Vãos grandes entre os passos do estúdio
- Buscar foto não parece botão
- Fila de notificações em linguagem do atendimento
- Publicar proposta: explicar o arquivo sem falar em bucket
- Aviso de senha alterada aparece fora da tela
- Estilizar Tentar novamente da conta e o erro de repetir pedido
- Avisar que Sair e as ações de dados estão em andamento
- Modo apresentação deixa o Tab ir para a página de trás
- Texto de exemplo dos campos abaixo de 4,5:1
- Botão de repetir com um nome só
- Dar retorno de passagem e toque aos botões que não têm
- Pedido do admin abre no meio da página e perde o foco
- /datas: data escrita com iniciais maiúsculas em tudo
- Botão Buscar da conta desalinhado dentro do campo no celular
- Plurais com (s) na conta e no admin
- Convite para WhatsApp no briefing não parece link
- Cores e ícones do kit com 26 e 32px e título como nome
- Botões do leitor da revista com 31 e 35px
- Links da aprovação e da campanha com 15 a 20px
- Botão que leva ao catálogo com um nome só
- Feed: rótulos curtos que dizem a ação
- Home: etiquetas em inglês viram português

**Impacto baixo**

- Remover os !important de aparência
- Aplicar os tokens de duração e curva
- /ideia: título do topo
- 404: número e título competindo
- Trocar a borda de 1,5 px pelas duas espessuras do padrão
- Círculo ácido decorativo atrás do botão da chamada final
- Unificar o rótulo pequeno acima dos títulos
- Fundir os dois componentes de trilha de navegação
- Traço da trilha de progresso entra na pílula da etapa atual
- “opcional” escrito de um jeito só
- Mover estilos fixos do contexto de campanha para o CSS
- Home: vazio grande dentro do cartão do manifesto
- Home: cartões das três etapas com vazio interno
- /contato: WhatsApp com o mesmo ícone do telefone
- /escolher: título e cartas em colunas desalinhadas
- /presente: Falar com a Promo Brindes não parece link
- /presente: textos dos cartões em alturas diferentes
- Consulta de e-mail bloqueado sem jargão
- Impedir que a sombra cresça no passar do mouse
- Aviso de saída usa janela nativa do navegador
- “Não consegui” vira “Não conseguimos”
- Mapa do site: caminho da página abaixo do topo
- Voltar a respeitar movimento reduzido nas datas comemorativas
- Botões de ícone da apresentação com nome só no title
- Feed carregando ou vazio fica sem h1
- Revista pula de h1 para h3
- Rodapé e menu não marcam 'Novidades' como página atual
- Estúdio da marca sem trilha nem volta
- Marcar área do logo só funciona arrastando
- /datas: clipe do calendário cobre o mês
- Montar kit: dois campos de nome parecidos
- Nota do login e da confirmação coladas no botão
- Mesmo ícone para duas informações e CTA com nome diferente
- Usar o mesmo formato de data na conta do cliente
- Ícones sociais do rodapé com 38px
- Links secundários do feed com 16 e 32px
- Link 'Entrar ou criar conta' do briefing com 17px
- Passos do assistente da home com 34px
- Baixar meus dados sem citar JSON
- Logo: trocar “contraste AA” por explicação simples
- Botão de falar com a empresa com um nome só
- Excluir ou apagar: um verbo por ação
- Salvar ou guardar: um verbo na conta
- Inglês solto em estados e etiquetas
- Palavra vetada pelo guia na frase final do formulário de contato
- Nota do Google com vírgula
- Caixa alta feita pelo CSS, não digitada
- Aspas curvas em todos os textos
- “Minha logo” vira “meu logo”

## Propostas além do refinamento

Mexem em estrutura, fluxo ou vocabulário. Precisam de decisão do dono.

- Subir Meus orçamentos para logo abaixo do topo da conta
- Levar os botões de estágio para dentro de cada cartão de contato
- Colocar a lista de produtos antes dos blocos de compartilhar na gaveta
- Escolher um nome só entre "briefing" e "pedido" em todo o site
- Ligar, em produção, Quiz, Modo escolha, Me dá uma ideia e Estúdio da marca, ou retirar as páginas
