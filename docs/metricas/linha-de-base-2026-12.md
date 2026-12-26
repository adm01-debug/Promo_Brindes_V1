# Linha de base — dezembro de 2026

Registro do "antes" do plano Z. Toda tela nova do plano só pode ser avaliada contra estes
números. As células de "antes" são preenchidas pela coleta de 14 dias (Z-015, Z-016) e pelo
funil (Z-018); as de "depois", pela mesma coleta refeita com a experiência ligada.

Fonte de cada número está na coluna **Fonte**. Quando a fonte não existe, a célula diz
`sem dado` em vez de estimativa: número inventado contamina todas as decisões seguintes.

## 1. Regra de decisão (Q12)

- Experiência ligada por **30 dias** que **não move briefing por visita nem tempo por visita em
  pelo menos 10%** é desligada pela flag (Z-007) e volta para "adiada" — não vira dívida
  técnica nem fica ligada "porque já está no ar".
- A medição é a diferença entre a taxa de "antes" (média das duas semanas) e a taxa de
  "depois" (mesma janela de dias, mesma composição de dispositivo).
- Toda comparação usa **taxas**, nunca volumes: briefing por visita, conclusão por início,
  aprovação por link aberto. Volume muda com o mês, com o tráfego de campanha e com o robô;
  taxa é o que mede a tela.

## 2. Sazonalidade e período (Q12, Y01)

- Esta linha de base é de **dezembro**: pico de compra corporativa de fim de ano. Fevereiro é
  vale. Comparar dezembro com fevereiro em volume sempre "piora", mesmo com a tela melhor.
- Por isso: comparação sempre em taxa, e o mesmo período do ano anterior quando houver dado
  (dezembro de 2025 não tem Web Analytics neste projeto — registrar `sem dado` até existir).
- Cada tabela semanal gerada pelo script carrega o mês; o fechamento do plano (Z-293) usa a
  média das semanas do mesmo mês.

## 3. Tabela de métricas (seção 3.6 do plano)

| Métrica | Antes (dez/2026) | Depois | Fonte |
| --- | --- | --- | --- |
| Visitas (page views) | | | Vercel Web Analytics — `visits/count` (`scripts/metrics/weekly.mjs`) |
| Visitantes | | | Vercel Web Analytics — `visits/count` |
| Páginas por visitante | | | Vercel Web Analytics — visitas ÷ visitantes |
| Tempo por visita | | | Vercel Web Analytics (painel) — exportar para `docs/metricas/<ano>-S<semana>.md` |
| Participação mobile nas visitas | | | Vercel Web Analytics — `visits/aggregate` por `deviceType` (Z-017) |
| Participação mobile nos briefings | | | Evento `briefing_started` por `deviceType` (Z-017) |
| Catálogo → seleção | | | Eventos `first_selection_made` ÷ `pageview` em `/catalogo` |
| Seleção → briefing iniciado | | | `briefing_started` ÷ `selection_opened` |
| Briefing iniciado → enviado | | | `quote_submitted` ÷ `briefing_started` |
| Briefing enviado → orçamento enviado | | | Eventos (site) × Promo Champions (`briefing` → orçamento) — Z-018 |
| Orçamento enviado → pedido | | | Promo Champions (`orçamento` → `pedido`) — Z-018 |
| Aprovação por link aberto | | | Eventos `approval_open` ÷ `approval_marked` (bloco H) |
| Volta em 30 dias | | | Evento `session_start` com `retorno: sim` ÷ total de `session_start` (Z-019) |
| Ideia → briefing | | | Evento `idea_to_briefing` ÷ `idea_request` (dentro da sessão; ver §6) |

Preenchimento: Z-015 cola a primeira semana, Z-016 a segunda (a média das duas é o "antes"),
Z-017 e Z-018 completam mobile e funil. Até lá, as células ficam vazias de propósito.

## 4. Testes internos não entram na conta (W04)

- Produção é só visitante real. O time testa em **Preview**; teste em produção suja a linha de
  base e faz uma tela boa parecer ruim.
- O IP do escritório fica **filtrado no painel da Vercel** (Settings → Web Analytics → filtro de
  IP). Filtrar no painel não muda o que a API devolve: ao ler a API, conferir se o filtro de
  produção continua ativo antes de fechar a semana.
- Dispositivo de teste da equipe usa a URL de Preview, nunca o domínio oficial.

## 5. Como a tabela semanal é gerada (W09, Y19)

O plano Hobby da Vercel guarda cerca de **um mês** de Web Analytics: sem exportação, a linha de
base desaparece e a comparação "antes × depois" deixa de existir.

```bash
# token com escopo de leitura (segredo VERCEL_ANALYTICS_TOKEN — nunca no código)
export VERCEL_ANALYTICS_TOKEN=... VERCEL_PROJECT_ID=prj_...
node scripts/metrics/weekly.mjs --week 2026-S50   # ou --since/--until; --dry-run só imprime
```

- Grava `docs/metricas/<ano>-S<semana>.md` num bloco entre `<!-- metrics:auto:start -->` e
  `<!-- metrics:auto:end -->`: rodar de novo na mesma semana troca o bloco, não duplica, e o
  texto escrito à mão no arquivo é preservado.
- Sem token ou sem projeto, o script **falha com mensagem clara** — nunca gera tabela vazia
  como se fosse dado real.
- O script não inventa número: etapa do funil sem evento na semana aparece zerada, e
  orçamento/pedido vêm do Promo Champions digitados à mão.
- Rotina: rodar na segunda-feira seguinte à semana fechada (semana ISO, segunda a domingo).

## 6. Limite declarado da jornada sem conta (Y07)

O site não tem login. Uma pessoa pode ver uma ideia hoje e enviar o briefing daqui a três dias:
são **duas sessões**, e o funil `ideia → briefing` não liga as duas sem identificador.

- O que medimos hoje: `idea_to_briefing` dentro da **mesma sessão** (30 min sem interação ou nova
  aba abre sessão nova, Z-019).
- Com conta (fase 3 do plano, bloco I), a mesma métrica passa a ser por usuário e a jornada de
  vários dias vira mensurável.
- Até lá, a taxa ideia → briefing é **piso**, não total: número menor que o real. Registrar isso
  impede interpretar a diferença como queda de conversão quando for só limite de medição.

## 7. Status do Promo Champions (Y06, preenchido por Z-018)

Sem a tabela de status do Champions, "briefing que vira pedido" não é mensurável. Z-018 escreve
aqui o de-para `status do Champions` → `briefing` / `orçamento enviado` / `pedido`, com a data
em que cada status muda. Enquanto não existir, as duas últimas linhas do funil ficam `sem dado`.

## 8. "O produto convence?" (Z-169)

Pergunta: depois de ganhar a camada editorial, o **mesmo produto** é salvo na seleção por uma
parte maior de quem o vê? Não se compara o grupo curado com o resto do catálogo: os curados já
foram escolhidos por serem fortes, e a diferença seria da escolha, não da camada.

| Item | Definição |
| --- | --- |
| Taxa produto → seleção | visitantes com `product_saved` ÷ visitantes com `product_viewed`, filtrando `product_id` |
| Data da troca | `camadaNoArEm` em `content/produtos/<SKU>.json` (dia em UTC em que a primeira camada foi ao ar) |
| Janelas | mesmo tamanho antes e depois, em semanas inteiras, até 28 dias; o dia da publicação fica fora das duas; só conta dia fechado |
| Leitura | diferença em pontos percentuais; com menos de 30 visitantes com `product_viewed` numa das janelas, `amostra insuficiente` |

```bash
export VERCEL_ANALYTICS_TOKEN=... VERCEL_PROJECT_ID=prj_... VERCEL_TEAM_ID=team_...
export CATALOG_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
node scripts/metrics/convince.mjs   # opcional: --days 14 --min-viewers 50
```

O script só imprime a tabela (uma linha por SKU); ele não grava arquivo nem inventa número.
As 10 fichas publicadas pelo PR #698 têm `camadaNoArEm: 2026-12-17` (deploy de produção do SHA
`593ae76`, 17/12 às 19:16 UTC, só com a camada "vida do brinde").

Limites que a tabela não resolve, para ler junto com ela:

- É comparação antes × depois, **não experimento**: dezembro contra janeiro, campanha ou outra
  mudança de tela no período também mexem na taxa. Indício, não prova.
- `product_saved` também sai do card do catálogo e do feed, sem a pessoa abrir a página. Vale
  para as duas janelas, mas a taxa não é um funil fechado e pode passar de 100%.
- Camada acrescentada depois (vídeo, textura, técnica) não muda a data: o "depois" mede a página
  do produto como ela foi evoluindo a partir da primeira camada.
- Quem recusou medição (GPC, DNT ou a opção em `/privacidade`) fica fora das duas janelas.
