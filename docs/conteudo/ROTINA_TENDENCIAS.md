# Rotina semanal do cartao de tendencia (Z-284)

Quem cuida: marketing. Quem rascunha: agente de IA. Quem aprova: marketing, **por PR**.

O cartao de tendencia e o unico conteudo do site que fala do mundo, nao de produto.
Por isso ele carrega uma regra a mais: **sem fonte, o cartao nao existe**. O
`content:check` barra cartao sem `fonte.url`, `fonte.nome` e `fonte.data`, e o
`npm run content:orphans -- --links` acusa quando a URL citada sai do ar.

## 1. Toda segunda-feira: rascunhar

1. Le as fontes da lista abaixo e escolhe **um** assunto com gancho para brinde
   corporativo (data comercial, comportamento de compra, mudanca de rotina).
2. Escreve o cartao em `content/tendencias/<AAAA-MM-DD>-<slug>.json`, seguindo
   `content/schema/tendencia.schema.json`:
   - `titulo` com ate 90 caracteres;
   - `oQueEstaAcontecendo` e `porQueImportaParaUmaCampanha` com ate 400 cada;
   - `fonte` com `url` (https), `nome` e `data` da leitura;
   - `publicadoEm` = quando o cartao entra no ar; `expiraEm` = quando ele sai.
3. Abre PR com o rotulo `conteudo`. O corpo diz de onde veio o assunto e o que
   muda para quem compra.

**Proibido:** raspar rede social (Instagram, TikTok, X, LinkedIn). A fonte e
sempre uma pagina publica, conferivel e citavel.

## 2. Fontes aceitas

| Fonte | O que rende cartao | Ultima conferencia |
| --- | --- | --- |
| Calendario Promocional Sebrae (https://cliente.sebraees.com.br/calendario-promocional) | datas comerciais e janelas de campanha | 2026-12-14 |
| IBGE (https://www.ibge.gov.br) | calendario, populacao, renda | 2026-12-14 |
| ASI (https://www.asicentral.com) | pesquisa de uso do brinde | 2026-12-14 |
| Calendario oficial do governo (https://www.gov.br) | feriados e datas nacionais | 2026-12-14 |

Fonte nova so entra nesta tabela junto com o cartao que a usa, e com a data de
conferencia preenchida.

## 3. Todo mes (dia 1): conferir os links

```bash
npm run content:orphans -- --links
```

- Link com HTTP 400 ou maior = **fonte morta**. O cartao que cita essa fonte tem
  o `expiraEm` antecipado para a data da conferencia: ele sai do ar antes de
  ficar sem lastro (K01).
- Link que nao deu para conferir (rede recusada, 403 de robo) vira **aviso**, e a
  conferencia fica para o mes seguinte; aviso nunca e aprovacao.
- O relatorio inteiro (SKU fora da view + link morto + foto trocada) sai como
  issue com o rotulo `conteudo`.

## 4. SLA de revisao: 2 dias uteis

PR com o rotulo `conteudo` fica na fila de marketing por **no maximo 2 dias
uteis** (L07). Passado o prazo, o relatorio do agente (secao 5) lista a PR como
atrasada em vez de reabrir o assunto: cartao parado 2 semanas perde a data que
justificava o cartao.

O SLA e combinacao entre pessoas; o que o codigo faz e **cobrar**:

```bash
npm run conteudo:pendencias            # lista PR de conteudo aberta e dias parados
npm run conteudo:pendencias -- --json  # o mesmo, para o relatorio do agente
```

## 5. O que o relatorio do agente lembra

Todo relatorio semanal/mensal escreve, nesta ordem:

1. PR de conteudo aberta, com dias parados e se passou do SLA (secao 4).
2. Fonte com link morto ou sem conferencia no mes.
3. Cartao ativo (no ar hoje) e cartao que vence nos proximos 15 dias.
4. `npm run content:orphans -- --links` com zero orfao ou com a lista.

Fonte vencida sai do rodape antes de republicar: numero sem fonte e o risco que
mais custa caro para a marca.
