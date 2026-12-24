# PADRÃO-ALVO

Padrão único de tamanho, espaço, forma e cor do site Promo Brindes. Foi decidido a partir do que já predomina no código, para que a mudança seja a menor possível. As etapas do [PLANO-150.md](./PLANO-150.md) citam os tokens daqui; nenhuma etapa inventa valor novo.

Os tokens vivem no bloco `:root` de `src/styles.css`. Hoje existem dois blocos (`src/styles.css:95` e `src/styles.css:1660`); o padrão usa um só.

## 1. Regra comum (vale também para os outros sistemas)

### 1.1 Tela de trabalho e tela de vitrine

| Tipo | Telas | Corpo | Título de página | Maior texto permitido |
|---|---|---|---|---|
| Trabalho | `/orcamento`, `/orcamento/enviado/:protocol`, `/duelo`, `/aprovar/:token`, `/entrar`, `/auth/confirm`, `/definir-senha`, `/minha-conta`, `/minha-conta/orcamentos/:id`, `/estudio`, `/admin/orcamentos`, `/admin/contatos`, `/admin/marcar-area`, gaveta da seleção, filtros, diálogos | 14px | 24px fixo | 24px (número de destaque: até 32px) |
| Vitrine | todas as outras rotas | 16px | 32 a 52px | 72px, só no título da home e no "365" das datas |

`/entrar` é trabalho porque o que importa ali é o formulário: quem entra quer acompanhar um orçamento, não ler uma campanha. O nome do produto em `/produto/:identifier` usa `--text-title-1` limitado a duas linhas.

### 1.2 Texto: oito papéis

| Token | Tamanho | Linha | Peso | Tracking | Onde |
|---|---|---:|---:|---:|---|
| `--text-display` | `clamp(2.5rem, 5vw, 4.5rem)` | 1.05 | 700 | -0.04em | título da home e "365" |
| `--text-title-1` | `clamp(2rem, 3.5vw, 3.25rem)` | 1.1 | 700 | -0.03em | h1 de vitrine |
| `--text-title-2` | `clamp(1.75rem, 2.6vw, 2.5rem)` | 1.15 | 700 | -0.03em | h2 de vitrine |
| `--text-page` | `1.5rem` | 1.2 | 700 | -0.02em | h1 de trabalho |
| `--text-section` | `1.125rem` | 1.3 | 700 | -0.01em | h2 de trabalho, título de card |
| `--text-body-lg` | `1rem` | 1.6 | 400 | 0 | corpo de vitrine; campo no celular |
| `--text-body` | `0.875rem` | 1.5 | 400 | 0 | corpo de trabalho, botão, campo |
| `--text-caption` | `0.75rem` | 1.4 | 500 | 0 | apoio e etiqueta |

- Cada papel tem quatro variáveis: `--text-x`, `--text-x-line`, `--text-x-weight`, `--text-x-tracking`.
- Nada na tela abaixo de 12px. Impressão (`@media print`) usa pontos e fica fora desta regra.
- Campo tem 16px no celular, para o iPhone não dar zoom ao tocar.
- Caixa-alta só em etiqueta curta, com tracking `0.06em`.
- Texto corrido entre 50 e 75 caracteres por linha: `--width-text: 68ch`.
- Quantidade e número em lista: `font-variant-numeric: tabular-nums`, alinhados à direita.
- Exceção justificada: a altura de linha 1.05 do `--text-display` fica abaixo do piso de 1.1 porque o título de campanha compacto é traço da marca e tem no máximo três linhas.

### 1.3 Fonte e peso

- Interface: `system-ui` (já é a base). Título: Space Grotesk, via `--font-display`. Mono: só para código em `/admin/marcar-area`.
- `'DM Serif Display'` é citada em 8 regras de `src/components/magazine/magazine.css` e nunca é carregada; o que aparece hoje é Georgia. O padrão declara Georgia direto, sem mudar a aparência.
- Pesos: `--weight-regular: 400`, `--weight-medium: 500`, `--weight-semibold: 600`, `--weight-bold: 700`.

### 1.4 Espaço

| Token | Valor | Uso |
|---|---:|---|
| `--space-1` | 4px | entre ícone e texto pequeno |
| `--space-2` | 8px | entre itens do mesmo grupo, rótulo e campo |
| `--space-3` | 12px | dentro de controle e de etiqueta |
| `--space-4` | 16px | entre campos; padding de card compacto; margem lateral no celular |
| `--space-5` | 24px | padding de card; margem lateral no desktop |
| `--space-6` | 32px | entre blocos |
| `--space-7` | 48px | entre seções de trabalho; seção de vitrine no celular |
| `--space-8` | 64px | seção de vitrine no desktop |

Até 2px é ajuste óptico e pode ficar.

### 1.5 Forma

| Grupo | Tokens |
|---|---|
| Raio | `--radius-sm: 8px`, `--radius-md: 12px` (controle), `--radius: 18px` (card, gaveta, diálogo), `--radius-full: 999px` |
| Sombra | `--shadow-hard-sm: 4px 4px 0 var(--ink)`, `--shadow-hard: 6px 6px 0 var(--blue)`, `--shadow-lg` (gaveta, diálogo, menu) |
| Borda | `1px solid var(--line)` em divisória; `1px solid var(--line-control)` em campo e botão contornado |
| Fundo de janela | `--backdrop: rgb(15 17 16 / 0.62)` |
| Camada | escala `--z-*` já existente em `src/styles.css:106` |
| Opacidade | 0, 1 e `--opacity-disabled: 0.6`. Texto suave usa cor, não opacidade |

### 1.6 Controles

| Token | Altura | Uso |
|---|---:|---|
| `--control-sm` | 36px | lista densa com mouse; vira 44px em `(pointer: coarse)` |
| `--control-md` | 44px | padrão de campo e botão |
| `--control-lg` | 52px | ação principal de vitrine |

O briefing sugere 32/36/40. Aqui o degrau é maior porque o site é público e muito usado no toque, e 44px já é a altura mais comum no código (57 usos). Campo e botão na mesma linha têm a mesma altura. Alvo mínimo: 24×24px com mouse, 44×44px no toque.

- Ícone: 16px ao lado de texto, 20px dentro de controle, 24px solto ou em estado vazio. Traço padrão da biblioteca.
- Um botão primário por tela. Secundário é contornado, terciário é texto sublinhado, destrutivo usa `--danger`.
- Foco: `--focus-ring` e `--focus-halo`, sempre visível.

### 1.7 Largura e quebra

- `.container`: 1440px. `--width-form: 720px`. `--width-text: 68ch`.
- Breakpoints: `35em` (560px), `47.5em` (760px), `61.25em` (980px), `76.25em` (1220px).
- Item flexível ou de grade com texto do usuário tem `min-width: 0` e `overflow-wrap: anywhere`.
- Nenhuma tela rola para o lado em 375px.

### 1.8 Movimento

`--duration: 180ms`, `--duration-slow: 240ms`, `--ease-standard: ease`. Animação decorativa e de carregamento pode ser mais longa, mas para com `prefers-reduced-motion: reduce`.

### 1.9 Formulário, lista e retorno

- Rótulo sempre visível. Erro abaixo do campo, dizendo como corrigir. Obrigatório marcado.
- Toda busca de dados tem carregando, vazio (com o próximo passo) e erro (com tentar de novo).
- Toda ação confirma sucesso ou falha. Ação destrutiva pede confirmação citando o item.
- Datas `dd/mm/aaaa`, números com `Intl.NumberFormat('pt-BR')`.
- Título e botão com inicial maiúscula só na primeira palavra. Um termo por conceito.

## 2. Próprio deste sistema (identidade, não muda)

### 2.1 Cores

Primitivas mantidas: `--ink`, `--ink-soft`, `--paper`, `--paper-deep`, `--white`, `--muted`, `--line`, `--line-dark`, `--green`, `--green-dark`, `--blue`, `--blue-dark`, `--acid`, `--coral`, `--lavender`, `--yellow`. Entra uma primitiva para um tom que já aparece escrito à mão no rodapé social: `--purple-dark: #32164f`.

Semânticas a criar em cima delas. Contraste calculado pela fórmula WCAG 2.x:

| Token | Valor | Uso | Contraste |
|---|---|---|---|
| `--action` / `--on-action` | `var(--green)` / `var(--ink)` | botão primário | 11,40:1 |
| `--success` / `--success-bg` | `#00783b` / `#dcf6e6` | confirmação | 4,90:1 |
| `--warning` / `--warning-bg` | `#75300e` / `#fff3d8` | atenção | 8,72:1 |
| `--danger` / `--danger-bg` | `#a32c24` / `#f8dcd9` | erro, destrutivo | 5,51:1 |
| `--info` / `--info-bg` | `#2435dc` / `#e9e7ff` | informação | 6,62:1 |
| `--line-control` | `#868a83` | borda de campo e de botão contornado | 3,48:1 no branco, 3,11:1 no papel |
| `--on-dark` | `#fffef8` | texto sobre `--ink` e `--blue` | 18,37:1 no preto, 5,48:1 no azul |
| `--on-dark-muted` | `#c8cec9` | apoio sobre `--ink` | 11,60:1 |
| `--success-on-dark` | `#8df6b8` | destaque sobre `--ink` | 14,15:1 |

Regras de par: texto `--ink` sobre `--blue` dá 3,35:1, então só serve para título a partir de 24px; texto menor sobre azul é `--on-dark`. `--coral` sobre branco dá 2,60:1, então é fundo ou enfeite, nunca texto.

### 2.2 Traço da marca

- `--border-brand: 2px solid var(--ink)` com sombra dura: só em card e botão de vitrine e no botão primário. É a exceção à borda de 1px.
- Etiqueta `.section-kicker` em pílula verde-limão, título em Space Grotesk, topo verde-limão.
- Tema: só claro. O `index.html` passa a declarar `color-scheme: light`.

## 3. Migração: valor atual → token

Contagem feita por script em todos os `.css` de `src/`, sem `@font-face`, `@keyframes` e `@media print`. Quando a linha traz dois destinos, vale o papel do texto na tela: título de página ou de seção, trabalho ou vitrine.

### Tamanho de texto

| Token de destino | Usos | Valores atuais (usos) |
|---|---:|---|
| `--text-title-1 (h1) ou --text-title-2 (h2)` | 91 | `clamp(3rem, 6vw, 6rem)` (4), `clamp(3rem, 6vw, 6.4rem)` (2), `3rem` (2), `clamp(2.6rem, 6vw, 6rem)` (2), `clamp(2rem, 6vw, 4rem)` (1), `clamp(2.2rem, 9vw, 4.4rem)` (1), `clamp(2.5rem, 5vw, 5.4rem)` (1), `clamp(2.4rem, 6vw, 5.2rem)` (1), `clamp(3.4rem, 17vw, 5.8rem)` (1), `clamp(3.6rem, 6.8vw, 7.8rem)` (1), `clamp(2.6rem, 4vw, 4.8rem)` (1), `clamp(3rem, 6vw, 6.5rem)` (1), `clamp(4.2rem, 7.5vw, 8.7rem)` (1), `clamp(8rem, 15vw, 13rem)` (1), `4rem` (1), `clamp(2rem, 3.2vw, 3.4rem)` (1), `clamp(2.3rem, 5vw, 4.7rem)` (1), `clamp(3.5rem, 7vw, 7.5rem)` (1), `13rem` (1), `clamp(4rem, 19vw, 6.2rem)` (1), `9rem` (1), `2.7rem` (1), `clamp(2.3rem, 4vw, 4.5rem)` (1), `clamp(2.6rem, 4.6vw, 5.1rem)` (1), `2.8rem` (1), `clamp(3.5rem, 8vw, 9rem)` (1), `clamp(2.1rem, 4vw, 4.5rem)` (1), `clamp(2.4rem, 5.6vw, 5rem)` (1), `clamp(4.2rem, 9vw, 9.5rem)` (1), `clamp(3.9rem, 18vw, 6rem)` (1), `clamp(2rem, 9vw, 3.25rem)` (1), `clamp(3.4rem, 8vw, 8.8rem)` (1), `clamp(2.2rem, 5vw, 4.6rem)` (1), `clamp(2rem, 5vw, 4.5rem)` (1), `clamp(2.6rem, 6vw, 5rem)` (1), `clamp(2.7rem, 5.5vw, 5.7rem)` (1), `clamp(2.45rem, 4vw, 4.5rem)` (1), `clamp(4rem, 6.4vw, 7.1rem)` (1), `clamp(2.6rem, 4.5vw, 5rem)` (1), `clamp(2.2rem, 4vw, 4.2rem)` (1), `clamp(2.25rem, 4vw, 4.7rem)` (1), `clamp(3.65rem, 6.6vw, 7.25rem)` (1), `clamp(2.75rem, 5vw, 5.5rem)` (1), `clamp(2.5rem, 5vw, 5.2rem)` (1), `clamp(2.7rem, 5vw, 5.2rem)` (1), `clamp(2.15rem, 4.5vw, 4.35rem)` (1), `clamp(5rem, 12vw, 10rem)` (1), `clamp(3.3rem, 6vw, 6.7rem)` (1), `clamp(3rem, 6vw, 5.8rem)` (1), `clamp(3.4rem, 16vw, 5.5rem)` (1), `clamp(2.2rem, 5.2vw, 3.6rem)` (1), `clamp(2.4rem, 6vw, 5.5rem)` (1), `clamp(2.45rem, 4.8vw, 5.5rem)` (1), `clamp(3.7rem, 6.4vw, 7.4rem)` (1), `clamp(2.7rem, 4.7vw, 5.3rem)` (1), `clamp(2.8rem, 5.3vw, 6rem)` (1), `clamp(3.5rem, 6vw, 7rem)` (1), `clamp(2rem, 3.1vw, 4.15rem)` (1), `clamp(2.7rem, 4.8vw, 6rem)` (1), `clamp(3.25rem, 16vw, 5rem)` (1), `clamp(2.35rem, 11vw, 3.8rem)` (1), `clamp(3rem, 13.5vw, 4.6rem)` (1), `clamp(3.3rem, 6.6vw, 7rem)` (1), `clamp(2.75rem, 12vw, 4rem)` (1), `clamp(2.35rem, 11vw, 3.4rem)` (1), `clamp(2.55rem, 12vw, 3.7rem)` (1), `clamp(2.65rem, 12vw, 3.8rem)` (1), `clamp(2.6rem, 5.6vw, 6.5rem)` (1), `clamp(2.8rem, 13vw, 4.4rem)` (1), `clamp(2.7rem, 5vw, 5.6rem)` (1), `clamp(2rem, 3.5vw, 3.8rem)` (1), `clamp(4rem, 7vw, 8rem)` (1), `clamp(2.3rem, 4vw, 4rem)` (1), `clamp(3.2rem, 7vw, 7rem)` (1), `clamp(4rem, 8vw, 8.5rem)` (1), `clamp(2.2rem, 5vw, 4.8rem)` (1), `clamp(4rem, 8vw, 8rem)` (1), `clamp(2rem, 4vw, 3.6rem)` (1), `clamp(2.8rem, 5vw, 5.5rem)` (1), `clamp(3.5rem, 18vw, 6.5rem)` (1), `clamp(3.7rem, 17vw, 6.5rem)` (1), `clamp(3.4rem, 17vw, 6rem)` (1), `clamp(9rem, 20vw, 22rem)` (1), `3.8rem` (1), `clamp(2.5rem, 6vw, 5.2rem)` (1) |
| `--text-title-2` | 27 | `2rem` (6), `clamp(1.8rem, 3vw, 3rem)` (2), `clamp(1.6rem, 3.6vw, 2.8rem)` (1), `clamp(1.8rem, 7vw, 3.2rem)` (1), `clamp(1.8rem, 3.4vw, 2.6rem)` (1), `clamp(1.8rem, 4vw, 2.6rem)` (1), `clamp(1.7rem, 5vw, 2.5rem)` (1), `2.25rem` (1), `clamp(1.7rem, 3vw, 2.6rem)` (1), `clamp(1.6rem, 5vw, 2.4rem)` (1), `clamp(1.9rem, 3.4vw, 3rem)` (1), `clamp(1.6rem, 5vw, 2.3rem)` (1), `clamp(1.6rem, 3vw, 2.8rem)` (1), `1.8rem` (1), `clamp(1.75rem, 2.5vw, 2.6rem)` (1), `clamp(1.8rem, 2.5vw, 2.7rem)` (1), `clamp(2rem, 10vw, 3.05rem)` (1), `clamp(1.7rem, 6vw, 2.5rem)` (1), `1.9rem` (1), `clamp(1.8rem, 5vw, 2.7rem)` (1), `clamp(1.65rem, 3vw, 3rem)` (1) |
| `--text-page (trabalho) ou --text-title-2 (vitrine)` | 14 | `clamp(1.3rem, 2.4vw, 1.9rem)` (2), `clamp(1.4rem, 2.4vw, 2rem)` (1), `clamp(1.1rem, 3.2vw, 1.7rem)` (1), `clamp(1.4rem, 5vw, 2.2rem)` (1), `clamp(1.25rem, 2.4vw, 2.1rem)` (1), `clamp(1.3rem, 2.5vw, 2.15rem)` (1), `clamp(1.4rem, 3vw, 2rem)` (1), `clamp(1.5rem, 4.5vw, 2rem)` (1), `clamp(1.6rem, 5vw, 2.2rem)` (1), `clamp(1.55rem, 2.2vw, 2.15rem)` (1), `clamp(1.45rem, 4vw, 1.9rem)` (1), `clamp(1.3rem, 3vw, 2rem)` (1), `clamp(1.35rem, 5vw, 1.9rem)` (1) |
| `--text-page` | 24 | `1.35rem` (12), `1.55rem` (2), `1.5rem` (2), `1.45rem` (2), `1.7rem` (2), `1.6rem` (1), `1.42rem` (1), `1.4rem` (1), `1.65rem` (1) |
| `--text-section` | 42 | `1.15rem` (9), `1.2rem` (5), `1.3rem` (4), `1.1rem` (3), `1.25rem` (3), `1.0625rem` (3), `1.28rem` (2), `1.125rem` (2), `1.08rem` (2), `clamp(1rem, 1.6vw, 1.3rem)` (1), `clamp(1.05rem, 2.4vw, 1.6rem)` (1), `1.12rem` (1), `clamp(1rem, 2.4vw, 1.25rem)` (1), `clamp(1.1rem, 3.4vw, 1.6rem)` (1), `clamp(1.1rem, 3.6vw, 1.6rem)` (1), `clamp(1rem, 2vw, 1.25rem)` (1), `1.16rem` (1), `1.18rem` (1) |
| `--text-body-lg` | 69 | `1rem` (18), `1.05rem` (17), `.95rem` (6), `0.95rem` (5), `1.02rem` (4), `0.9375rem` (4), `0.98rem` (3), `16px` (2), `clamp(0.875rem, 1.3vw, 1.125rem)` (1), `clamp(1rem, 1.4vw, 1.2rem)` (1), `clamp(1rem, 1.5vw, 1.22rem)` (1), `1.06rem` (1), `1.03rem` (1), `.98rem` (1), `clamp(1rem, 1.4vw, 1.18rem)` (1), `clamp(1rem, 1.35vw, 1.2rem)` (1), `0.94rem` (1), `clamp(1rem, 1.6vw, 1.2rem)` (1) |
| `--text-body` | 166 | `0.85rem` (24), `0.82rem` (18), `0.86rem` (16), `.82rem` (15), `0.875rem` (9), `.84rem` (9), `.875rem` (9), `.88rem` (8), `0.8125rem` (8), `.85rem` (7), `.9rem` (7), `0.9rem` (7), `0.84rem` (7), `0.92rem` (5), `.86rem` (5), `.8125rem` (4), `0.88rem` (3), `14px` (1), `0.87rem` (1), `0.93rem` (1), `.83rem` (1), `.92rem` (1) |
| `--text-caption` | 494 | `0.625rem` (53), `0.8rem` (39), `0.78rem` (31), `0.7rem` (29), `.72rem` (29), `0.68rem` (28), `.8rem` (26), `0.72rem` (26), `.78rem` (21), `.7rem` (20), `.68rem` (19), `.74rem` (18), `0.76rem` (17), `.76rem` (15), `0.74rem` (12), `0.75rem` (12), `.66rem` (12), `0.65rem` (11), `.75rem` (9), `.65rem` (9), `0.66rem` (7), `.67rem` (7), `.63rem` (7), `0.77rem` (4), `0.64rem` (4), `.625rem` (4), `.69rem` (3), `.64rem` (3), `0.6875rem` (3), `0.73rem` (3), `0.63rem` (3), `.73rem` (3), `0.6rem` (2), `0.67rem` (2), `.71rem` (1), `0.69rem` (1), `0.71rem` (1) |
| `manter` | 4 | `0` (1), `var(--signature-size)` (1), `inherit` (1), `.95em` (1) |

### Peso

| Token de destino | Usos | Valores atuais (usos) |
|---|---:|---|
| `--weight-bold 700` | 286 | `700` (87), `800` (59), `750` (48), `850` (46), `900` (36), `780` (5), `720` (3), `760` (2) |
| `--weight-medium 500` | 12 | `500` (12) |
| `--weight-semibold 600` | 55 | `600` (38), `650` (17) |
| `--weight-regular 400` | 30 | `400` (30) |

### Altura de linha

| Token de destino | Usos | Valores atuais (usos) |
|---|---:|---|
| `manter` | 4 | `inherit` (4) |
| `a do papel de título (1.05 a 1.2)` | 106 | `1` (9), `1.1` (9), `1.2` (9), `0.9` (6), `1.05` (5), `0.98` (5), `1.12` (4), `.85` (4), `1.15` (4), `0.82` (3), `.86` (3), `.88` (3), `0.92` (3), `0.95` (3), `1.08` (2), `.95` (2), `0.84` (2), `0.83` (2), `.8` (2), `.78` (2), `1.18` (2), `0.94` (2), `0.91` (2), `.9` (2), `1.02` (1), `.94` (1), `0.85` (1), `.81` (1), `.72` (1), `1.22` (1), `.87` (1), `.92` (1), `.89` (1), `0.96` (1), `1.14` (1), `1.04` (1), `0.8` (1), `0.89` (1), `0.93` (1), `.65` (1) |
| `1.4 (--text-caption)` | 31 | `1.4` (23), `1.35` (7), `1.42` (1) |
| `1.5 (--text-body)` | 72 | `1.5` (37), `1.45` (34), `1.52` (1) |
| `1.3 (--text-section)` | 15 | `1.3` (8), `1.25` (7) |
| `1.6 (--text-body-lg)` | 108 | `1.6` (33), `1.55` (31), `1.65` (22), `1.7` (14), `1.85` (2), `1.58` (2), `1.75` (2), `1.8` (1), `1.62` (1) |

### Espaçamento de letra

| Token de destino | Usos | Valores atuais (usos) |
|---|---:|---|
| `0` | 7 | `0` (4), `-0.01em` (2), `0.01em` (1) |
| `manter` | 3 | `inherit` (3) |
| `-0.03em (--text-title-*) ou -0.04em (--text-display)` | 92 | `-0.045em` (11), `-0.075em` (10), `-0.08em` (10), `-0.055em` (8), `-0.065em` (8), `-0.07em` (8), `-0.04em` (7), `-0.06em` (6), `-0.05em` (6), `-0.085em` (6), `-0.09em` (5), `-0.035em` (5), `-0.12em` (1), `-0.13em` (1) |
| `-0.02em ou -0.03em, conforme o papel` | 13 | `-0.02em` (6), `-0.03em` (4), `-0.025em` (2), `-0.015em` (1) |
| `0.06em (só caixa-alta)` | 126 | `0.08em` (23), `0.1em` (20), `0.04em` (18), `0.12em` (14), `0.06em` (12), `0.07em` (12), `0.11em` (6), `0.09em` (6), `0.02em` (5), `0.14em` (4), `0.16em` (2), `0.05em` (2), `0.22em` (1), `0.03em` (1) |

### Espaço

| Token de destino | Usos | Valores atuais (usos) |
|---|---:|---|
| `exceção óptica (≤ 2px)` | 44 | `2px` (27), `1px` (14), `0px` (2), `1.6px` (1) |
| `--space-1 4px` | 178 | `4px` (73), `5px` (55), `3px` (21), `5.6px` (17), `3.2px` (6), `4.8px` (4), `2.4px` (2) |
| `--space-2 8px` | 478 | `8px` (198), `6px` (148), `7px` (65), `9px` (52), `6.4px` (9), `8.8px` (3), `7.2px` (2), `6.72px` (1) |
| `--space-3 12px` | 509 | `12px` (231), `10px` (190), `11px` (38), `13px` (26), `9.6px` (9), `13.6px` (6), `12.8px` (4), `11.2px` (3), `10.4px` (2) |
| `--space-4 16px` | 446 | `14px` (153), `18px` (118), `16px` (111), `15px` (43), `17px` (13), `19.2px` (5), `14.4px` (2), `19px` (1) |
| `--space-5 24px` | 364 | `20px` (107), `24px` (84), `22px` (62), `28px` (53), `25px` (22), `26px` (20), `23px` (5), `21px` (3), `25.6px` (2), `29px` (2), `27px` (2), `22.4px` (1), `21.6px` (1) |
| `--space-6 32px` | 90 | `32px` (29), `30px` (28), `34px` (17), `35px` (5), `36px` (5), `38px` (4), `37px` (1), `31px` (1) |
| `--space-7 48px` | 83 | `48px` (16), `40px` (14), `42px` (13), `50px` (9), `54px` (8), `55px` (5), `45px` (5), `44px` (4), `46px` (4), `52px` (4), `41.6px` (1) |
| `--space-8 64px` | 129 | `80px` (10), `60px` (10), `56px` (9), `72px` (9), `70px` (9), `100px` (8), `58px` (7), `110px` (6), `64px` (5), `120px` (5), `145px` (4), `68px` (4), `130px` (4), `76px` (3), `104px` (3), `140px` (3), `75px` (3), `65px` (3), `88px` (2), `74px` (2), `95px` (2), `96px` (2), `62px` (2), `90px` (2), `144px` (1), `112px` (1), `126px` (1), `160px` (1), `175px` (1), `150px` (1), `128px` (1), `180px` (1), `260px` (1), `78px` (1), `138px` (1), `92px` (1) |

### Raio

| Token de destino | Usos | Valores atuais (usos) |
|---|---:|---|
| `--radius-sm 8px` | 41 | `9px` (14), `8px` (11), `7px` (5), `6px` (3), `0.5rem` (2), `0.08em` (1), `3px` (1), `0.4rem` (1), `0.2rem` (1), `0.35rem` (1), `2px` (1) |
| `--radius-md 12px` | 161 | `12px` (54), `10px` (47), `14px` (29), `.75rem` (4), `11px` (4), `0.6rem` (3), `0 12px 12px 0` (3), `13px` (3), `0 0 12px 12px` (2), `0.75rem` (2), `12px 0 0 12px` (1), `5px 12px 12px 5px` (1), `0.85rem` (1), `.875rem` (1), `0.625rem` (1), `0 13px 13px 0` (1), `0 0 13px 13px` (1), `0 11px 11px 0` (1), `0 0 10px 10px` (1), `0 0 14px 14px` (1) |
| `--radius-full 999px` | 156 | `999px` (92), `50%` (61), `99px` (3) |
| `--radius 18px` | 100 | `18px` (21), `16px` (16), `20px` (15), `22px` (9), `24px` (8), `var(--radius)` (7), `1rem` (5), `1.25rem` (4), `28px` (3), `17px` (3), `22px 22px 0 0` (2), `20px 20px 0 0` (1), `0.9rem` (1), `0 0 20px 20px` (1), `7px 16px 16px 7px` (1), `18px 18px 0 0` (1), `15px` (1), `var(--radius-lg)` (1) |
| `forma decorativa (manter)` | 1 | `44% 56% 62% 38%` (1) |
| `manter 0` | 3 | `0` (3) |

### Sombra

| Token de destino | Usos | Valores atuais (usos) |
|---|---:|---|
| `--shadow-hard-sm` | 47 | `3px 3px 0 var(--ink)` (12), `5px 5px 0 var(--ink)` (10), `4px 4px 0 var(--ink)` (6), `4px 4px 0 #d4d0c4` (3), `2px 2px 0 var(--ink)` (3), `var(--shadow-sm)` (2), `5px 5px 0 var(--blue)` (2), `4px 4px 0 var(--blue)` (2), `-7px 9px 0 var(--ink)` (1), `5px 5px 0 #d6d3ff` (1), `5px 5px 0 var(--acid)` (1), `4px 4px 0 #d5d1c5` (1), `4px 4px 0 var(--green)` (1), `3px 3px 0 var(--blue)` (1), `4px 4px 0 var(--acid)` (1) |
| `borda de 1px/2px ou --focus-halo` | 9 | `inset 0 0 0 1px var(--color-accent)` (2), `0 0 0 1000px #552080 inset` (2), `inset 0 0 0 3px var(--green, #00c853)` (1), `0 0 0 1px currentColor inset` (1), `0 0 0 1px var(--green-dark) inset` (1), `0 0 0 2px var(--acid)` (1), `0 0 0 3px rgb(0 200 83 / 0.2)` (1) |
| `--shadow-lg` | 17 | `0 0.4rem 1.4rem rgb(20 17 15 / 12%)` (1), `-10px 12px 0 rgba(0,0,0,0.72), 0 30px 70px rgba(0,0,0,0.36)` (1), `18px 22px 0 #151116, 0 38px 70px rgb(0 0 0 / 34%)` (1), `0 12px 32px rgba(0, 0, 0, 0.14)` (1), `0 8px 22px rgb(0 200 83 / 0.2)` (1), `0 12px 38px rgb(23 26 24 / 0.12)` (1), `0 -14px 38px rgb(23 26 24 / 0.16)` (1), `-30px 0 80px rgb(0 0 0 / 0.22)` (1), `0 24px 70px rgb(0 0 0 / 0.28)` (1), `0 15px 38px rgb(0 0 0 / 0.28)` (1), `-12px 0 40px rgb(0 0 0 / 0.24)` (1), `0 -8px 24px rgb(0 0 0 / 0.08)` (1), `-22px 0 70px rgb(0 0 0 / 34%)` (1), `0 12px 30px rgb(0 200 83 / 0.3)` (1), `var(--shadow-lg)` (1), `0 30px 80px rgba(0,0,0,.35)` (1), `0 -18px 60px rgb(0 0 0 / 32%)` (1) |
| `--shadow-hard` | 41 | `6px 6px 0 var(--blue)` (6), `6px 6px 0 var(--ink)` (5), `8px 8px 0 var(--blue)` (3), `7px 7px 0 var(--ink)` (3), `8px 8px 0 #d8d3c7` (2), `10px 10px 0 var(--blue)` (2), `9px 9px 0 var(--blue)` (2), `8px 8px 0 var(--acid)` (2), `7px 7px 0 #d4d0c5` (2), `9px 9px 0 var(--lime)` (2), `8px 8px 0 #d7d2c7` (1), `11px 11px 0 var(--occasion-accent)` (1), `9px 9px 0 #d1cbbe` (1), `17px 17px 0 var(--catalog-ink)` (1), `12px 12px 0 var(--blue)` (1), `7px 7px 0 var(--blue)` (1), `12px 12px 0 var(--acid)` (1), `7px 7px 0 var(--acid)` (1), `7px 7px 0 #eecfbe` (1), `11px 11px 0 var(--blue)` (1), `13px 13px 0 var(--blue)` (1), `10px 10px 0 var(--ink)` (1) |
| `borda interna: trocar por border` | 3 | `inset 0 6px 0 var(--approval-brand)` (1), `inset 3px 0 0 var(--green)` (1), `inset 4px 0 0 var(--blue)` (1) |
| `foco (--focus-halo)` | 5 | `var(--focus-halo)` (4), `var(--focus-halo), 0 12px 38px rgb(23 26 24 / 0.12)` (1) |
| `manter` | 2 | `3px 3px 0 transparent` (1), `none` (1) |

### Duração

| Token de destino | Usos | Valores atuais (usos) |
|---|---:|---|
| `animação decorativa ou de carregamento: manter, com prefers-reduced-motion` | 11 | `1000ms` (2), `1400ms` (2), `700ms` (2), `1050ms` (1), `850ms` (1), `1300ms` (1), `1100ms` (1), `900ms` (1) |
| `--duration-slow 240ms` | 13 | `220ms` (6), `400ms` (1), `250ms` (1), `280ms` (1), `420ms` (1), `260ms` (1), `240ms` (1), `350ms` (1) |
| `--duration 180ms` | 40 | `180ms` (28), `160ms` (8), `200ms` (2), `150ms` (2) |

### Breakpoint (declarações dentro da media query)

| Token de destino | Usos | Valores atuais (usos) |
|---|---:|---|
| `35em (560px)` | 155 | `35em` (78), `620px` (58), `640px` (10), `40rem` (3), `30rem` (2), `37.5em` (2), `560px` (1), `420px` (1) |
| `61.25em (980px)` | 120 | `61.25em` (72), `68.75em` (23), `1080px` (18), `56.25em` (4), `900px` (3) |
| `47.5em (760px)` | 446 | `47.5em` (299), `42.5em` (56), `760px` (47), `880px` (16), `720px` (15), `700px` (6), `47.5625em` (4), `45em` (2), `48rem` (1) |
| `76.25em (1220px)` | 42 | `76.25em` (23), `85em` (10), `1180px` (7), `79.9375em` (2) |
