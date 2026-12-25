# Runbook — feed, conteúdo e estúdio (Z-299)

Para quem **opera** o site: marketing e o dono. Cada seção responde uma pergunta
prática. Nada aqui exige saber programar; onde precisa de um agente de IA, está
dito.

Fonte de cada afirmação: o código citado. Se o código mudar e este documento
ficar velho, conserte-o no mesmo PR do código — é regra do `AGENTS.md`.

---

## 1. Adicionar um produto curado

Produto curado é o que aparece em destaque no feed e nos trilhos de curadoria.
São duas coisas separadas, e a confusão entre elas é o erro mais comum:

| O quê | Onde | Para quê |
| --- | --- | --- |
| **Entrar na lista de curados** | `content/curados.json` (campo `skus`) | o SKU passa a poder aparecer no feed e nos trilhos |
| **Ter conteúdo editorial** | `content/produtos/<SKU>.json` | foto na mão, vídeo de uso, "vida do brinde", índice de uso, área de gravação |

O catálogo em si (nome, cor, medida, estoque) **não se edita aqui** — vem do
banco do Promo Gifts V4, somente leitura.

**Passo a passo**

1. Acrescente o SKU em `content/curados.json`.
2. Crie `content/produtos/<SKU>.json`. O caminho curto é preencher a planilha
   `content/planilha-modelo.csv` e rodar
   `node scripts/content/import-sheet.mjs content/planilha-modelo.csv`, que gera
   os JSON.
3. Rode `npm run content:check`.
4. Abra PR. Marketing edita **sempre por PR**, nunca pelo painel do banco
   (`content/README.md`).

**O que o verificador barra** (lista completa em `content/README.md`): número de
uso sem fonte; foto de pessoa sem autorização assinada; caminho de mídia
absoluto ou com `..`; termo interno de glossário ("briefing", "orçamento
oficial" — o guia manda dizer "pedido" e "Pedir preço"); mídia que não seja
`jpg`, `png`, `webp` ou `mp4`; "sustentável"/"eco"/"verde"/"consciente" sem
`fimDeVida.fonte`.

**SKU fora do catálogo gera aviso, não erro** (Z-141): o catálogo pode estar em
ajuste, e um SKU retirado não derruba o deploy — em produção a camada some
sozinha. Então um aviso de `content:check` sobre SKU ausente **não** é motivo
para segurar a PR.

---

## 2. Adicionar um cartão de tendência

Um arquivo por cartão, em `content/tendencias/<data>-<slug>.json` (hoje são 12,
de `2026-12-14-black-friday.json` a `2026-12-14-volta-as-aulas.json`).

1. Copie um cartão existente da mesma família como molde.
2. **Toda afirmação precisa de fonte com data de publicação.** `content:check`
   reprova cartão sem fonte. Não vale raspagem de rede social.
3. Rode `npm run content:check` e abra PR.

Os cartões aparecem em `/tendencias` e, quando a flag `trendsFeed` está ligada,
também como item dentro do feed (`src/lib/trends.ts`).

**Relatório de conteúdo órfão:** `npm run content:orphans` lista SKU com ficha ou
na curadoria que saiu de `v_site_products_public`. Com `npm run content:orphans --
--links` ele também confere, um por um, se os links de fonte dos produtos e dos
cartões de tendência ainda respondem (precisa de rede; um link que não dá para
conferir vira **aviso**, nunca acusação de link morto). Sem a chave do catálogo a
conferência de SKU é **pulada com aviso**, nunca dada por aprovada.

Uma parte da etapa Z-284 segue **sem existir**, e é melhor saber: a conferência
de "foto trocada" exige um campo de hash de mídia que o esquema não tem (e a mídia
é servida por Worker externo). A rotina semanal, a conferência mensal de links das
fontes e o SLA de 2 dias úteis para PR de conteúdo estão em
`docs/conteudo/ROTINA_TENDENCIAS.md`.

---

## 3. Adicionar uma caixa (modelo de kit)

Os modelos de caixa ficam em `src/lib/kitBuilder.ts` (`kitTemplates`). Cada
modelo tem medida interna, e `kitTemplateIdForBrief()` escolhe o modelo a partir
do momento que o visitante marcou no quiz.

Isto é **mudança de código**, não de conteúdo: peça a um agente de IA, citando
esta seção. O encaixe de cada peça na caixa é calculado, não chutado — o
resultado é `cabe` (a menor caixa sobra pelo menos 15%), `apertado` (sobra entre
0% e 15%), `nao-cabe` (nenhuma caixa serve) ou `sem-medida`. Peça sem medida
publicada no catálogo cai em `sem-medida` em vez de afirmar que cabe
(`src/lib/kitBuilder.ts:121,144`).

---

## 4. Ligar e desligar cada experiência (flags)

São oito. Todas **nascem desligadas** e nenhuma liga sozinha
(`src/lib/featureFlags.ts`):

| Experiência | Variável na Vercel |
| --- | --- |
| Feed no celular | `VITE_FEED_MOBILE` |
| Quiz versão 2 | `VITE_QUIZ_V2` |
| Swipe (passar cartões) | `VITE_SWIPE` |
| Ideias com IA | `VITE_IDEAS_AI` |
| Revista | `VITE_MAGAZINE` |
| Estúdio ("ver com minha marca") | `VITE_BRAND_STUDIO` |
| Tendências no feed | `VITE_TRENDS_FEED` |
| Catálogo em rolagem contínua | `VITE_CATALOGO_CONTINUO` |

**Como ligar:** na Vercel, em Environment Variables do projeto
`promo-brindes-2027/promo-brindes-v1`, ponha o valor `on`. Ligam também `true`,
`1` e `yes`; **qualquer outro valor, inclusive vazio, desliga.** Precisa de um
novo deploy para valer (são variáveis de build).

**Janela de mudança: terça a quinta, de manhã** (Q13). Depois de ligar,
acompanhe o smoke e `/api/health` por 60 minutos. Nunca ligue na sexta nem no
fim do dia: se quebrar, não há ninguém para desligar.

**Regra de desligamento (Q12):** experiência ligada que, em 30 dias, não mover
pedido/visita nem tempo por visita em 10% é **desligada pela flag** e volta para
"adiada". Desligar é só trocar o valor para `off` e fazer deploy — não se apaga
código.

---

## 5. Responder um pedido com o contexto da campanha

Quando o visitante passa pelo quiz ou pelo localizador de campanha, o pedido
chega com o contexto: momento (evento, data comemorativa, boas-vindas…),
público, escala e clima. Esse contexto vai junto no e-mail/WhatsApp do pedido.

Na página de orçamento o visitante pode **ajustar ou remover** esse contexto
(botões "Ajustar contexto" e "Remover contexto", `src/pages/QuotePage.tsx:869`).
Então o contexto que chegou é o que **ele confirmou**, não um palpite do site:
pode usar como está.

O contexto confirmado viaja no próprio pedido, como linhas "Direção da campanha:
…" (`src/lib/quoteRequest.ts:78`) — então chega junto no e-mail/WhatsApp, não
fica só na tela.

Na **página de aprovação** (o link que o cliente manda para quem decide), o
prazo mostrado sai do prazo publicado de cada peça, valendo o mais lento, e
**fica em branco quando não há prazo publicado**, em vez de inventar data
(`src/lib/approvalLeadTime.ts`). Se aparecer em branco, é porque o catálogo não
publicou prazo para aquela peça — pergunte ao fornecedor, não chute.

---

## 6. Quando a IA estoura o teto

Dois tetos independentes, ambos por dia:

| Onde | Por visitante | No site inteiro | O que acontece ao estourar |
| --- | --- | --- | --- |
| Ideias com IA (`api/ideas.ts`) | 10 | 200 | o visitante recebe uma mensagem de "fechado por hoje", nunca um erro técnico |
| Busca por texto livre (`api/search-intent.ts`) | 60 | 300 | a busca volta para o dicionário do aparelho, e o visitante não vê erro |

**Alerta antes de fechar:** ao passar de 80% do teto global de ideias (ou seja,
160 das 200), o sistema dispara um alerta operacional
(`IDEA_GLOBAL_ALERT_PERCENT`). Quando esse alerta chegar:

1. Veja se é uso real ou rajada de um visitante só.
2. Sendo uso real, o teto pode subir — é mudança de código (`IDEA_GLOBAL_DAILY_LIMIT`),
   com custo por chamada. Decisão do dono, não do agente.
3. Enquanto não sobe, **o site não quebra**: ideias fecham por hoje e a busca cai
   no dicionário local. Ninguém vê erro.

Desligar a IA por completo é a flag `VITE_IDEAS_AI` em `off`.

---

## 7. Rotinas com data marcada

| Rotina | Quando | Como |
| --- | --- | --- |
| **Revisão anual das fontes do índice de uso** (Q19) | até **01/12/2027** | `USAGE_INDEX_SOURCE` em `src/lib/usageIndex.ts` declara `publicadoEm: '2026'` e `revisarEm: '2027-12-01'`. Na data, conferir se a pesquisa ASI saiu em versão nova; se saiu, atualizar a fonte e a data. Pesquisa velha sustentando número no site é o risco. |
| **Exportação mensal das métricas** (Z-014) | todo início de mês | `npm run metrics:weekly` grava a tabela em `docs/metricas/<ano>-S<semana>.md`. **Por que não dá para pular:** o plano Hobby da Vercel guarda cerca de **um mês** de analytics; sem a exportação, a linha de base de dezembro desaparece e a comparação "antes × depois" de cada experiência deixa de existir. Precisa do segredo `VERCEL_ANALYTICS_TOKEN`. Rodar duas vezes na mesma semana troca o bloco, nunca duplica. |
| **Relatório de conteúdo órfão** (Z-284, Q18) | mensal | `npm run content:orphans -- --links`. Em 18/12/2026 os 40 curados e as 10 fichas estavam todos na view: zero órfão. |
| **PR de conteúdo parada** (Z-284, L07) | semanal | `npm run conteudo:pendencias` lista as PRs com rótulo `conteudo` e marca as que passaram de 2 dias úteis. A rotina completa está em `docs/conteudo/ROTINA_TENDENCIAS.md`. |
| **Janela de flags** (Q13) | terça a quinta, de manhã | seção 4. |

---

## 8. O que **não** fazer

- Não editar produto ou tendência pelo painel do banco: só por PR.
- Não pôr preço, carrinho ou frete em nada de `content/` — o site não vende online.
- Não usar foto de banco de imagens: `naVidaReal` só aceita foto de cliente com
  autorização assinada (arquivo e data).
- Não ligar flag fora da janela de terça a quinta de manhã.
- Não subir número de uso sem fonte com data: o verificador barra, e com razão.

---

## Onde isto é citado

- `src/lib/usageIndex.ts` (`USAGE_INDEX_SOURCE`) aponta a revisão anual para cá.
- `docs/plano-z/05-blocos-I-J-K-L.md`, etapa Z-299.
- `docs/plano-z/03-blocos-E-F.md`, etapa Z-121 (Q19).
