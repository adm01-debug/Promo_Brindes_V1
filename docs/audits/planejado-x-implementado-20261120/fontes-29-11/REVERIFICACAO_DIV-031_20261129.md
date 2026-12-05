# Reverificação cética — lote div-031 (29/11/2026)

> Papel: CÉTICO. Tenta refutar a conclusão de outro agente para os quatro itens abaixo, lida
> contra o código de hoje (`main`, HEAD `3a436b1` conforme o brief; a pasta de trabalho desta
> sessão já estava em `499077d`, adiante do HEAD do brief com reverificações céticas de lotes
> anteriores — nenhum dos 29 commits entre os dois toca os arquivos discutidos aqui, confirmado
> por `git log --oneline 3a436b1..HEAD -- src/lib/useOccasionFavorites.ts
> src/lib/useOccasionFavorites.test.tsx src/pages/CatalogPage.tsx src/lib/catalog.ts
> src/lib/useCatalogPageState.ts e2e/smoke.spec.ts .github/workflows/*.yml
> api/_lib/commercialTeamAlerts.ts api/_lib/operationalAlerts.ts .env.example
> docs/PLANO_FECHAMENTO_100_ETAPAS_20261001.md`, vazio). Base da auditoria anterior: `a9dab6d`
> (20/11). As quatro conclusões se confirmam.

## DV-301 — Plano 50 etapas (24/09) e EXECUCAO_LOTE dão favoritos 06–10 como feitos; código confirma, sem divergência

**Conclusão do outro agente:** IMPLEMENTADO.

**Tentativa de refutação:** conclusão de presença; busquei por outro ponto do hook que reabra
alguma das lacunas que o plano listava como corrigidas (fila sem serialização, falta de evento de
outra aba, ausência de limite) e conferi a contagem de testes citada.

- `src/lib/useOccasionFavorites.ts` tem 415 linhas. `:211-224` — `enqueueRemoteWrite` encadeia por
  `mutationKey` (`${scope.owner}:${occasionId}`) em `writeChainsRef`, com comentário explícito
  sobre por que a serialização por titular/data é necessária (o banco não recebe versão do
  cliente). `:274-307` — bloco de promoção do cache anônimo para a conta, que respeita intenção
  autenticada já em voo (`!intentsRef.current.has(id)`). `:319-344` — listener de `storage` que
  reconcilia favoritos entre abas do mesmo navegador. Linha com o limite de 100 (mensagem
  "Você já salvou o máximo de 100 datas na sua conta...") está em `:401`, perto do intervalo
  399-400 citado (desvio de uma linha, sem efeito na conclusão).
- `grep -cE '^\s*(it|test)\(' src/lib/useOccasionFavorites.test.tsx` = 24, sem `it.each`/`test.each`
  no arquivo (`grep` vazio) — a nota anterior de 25 blocos (20/11) não se sustenta hoje nem parece
  ter se sustentado por `it.each`; é divergência de contagem do documento antigo, não do código.
- Não encontrei nenhum caminho em que uma escrita remota saia sem passar pela fila serializada, nem
  um segundo listener de `storage` incompleto.

**Veredito:** MANTIDO. IMPLEMENTADO — "sem divergência" continua correto.

## DV-306 — Etapa 043: "Curadoria Promo" parecia prometer ordenação global, mas o ranking só reordena a página carregada

**Conclusão do outro agente:** IMPLEMENTADO.

**Tentativa de refutação:** a conclusão é de que a divergência original foi corrigida pela UI
passar a informar o alcance; tentei achar um ponto em que a interface ainda prometa ordenação
global, ou em que `aria-describedby` não aponte para o texto certo.

- `src/pages/CatalogPage.tsx:64` — `<select id="catalog-sort" aria-describedby="catalog-sort-hint" ...>`
  com `<option value="curadoria">Curadoria Promo</option>` e, na mesma linha,
  `<span id="catalog-sort-hint" className="sort-control__hint">Curadoria equilibra relevância e
  variedade na página carregada, sem usar preço ou estoque.</span>` — o `id` do hint casa
  exatamente com o `aria-describedby` do `<select>`.
- `git log --oneline a9dab6d..HEAD -S'página carregada' -- src/pages/CatalogPage.tsx` → só
  `64e1dcc` ("feat: separa intencao do briefing dos filtros efetivos (F-40/PF-40) (#223)"),
  confirmando que o texto é novo desde a baseline de 20/11 e não existia em `a9dab6d`.
- `src/lib/catalog.ts:418-426` — para `sort==='curated'` o `order` enviado à API é
  `is_featured.desc.nullslast,is_bestseller.desc.nullslast,name.asc,id.asc`: existe uma ordem
  global no servidor para o recorte curado, coerente com o rótulo.
- `src/lib/useCatalogPageState.ts:129-137` — `rankedCatalogProducts` só chama `rankCatalogProducts`
  quando `sort === 'curadoria'`; para `'recentes'`/`'nome'` usa `catalog.data.products` sem
  reordenar, com comentário explícito (linhas 125-128) sobre por que reordenar esses dois
  quebraria o contrato visual entre páginas.
- `e2e/smoke.spec.ts:548-553` — teste `'seletor de ordem anuncia a dica apenas como descrição'`
  confirma `toHaveAccessibleName('Ordenar por')` e `toHaveAccessibleDescription(/Curadoria
  equilibra relevância e variedade na página carregada/)`, mais um check de Axe sobre o mesmo
  bloco — bate com a evidência citada.
- `docs/PLANO_FECHAMENTO_100_ETAPAS_20261001.md:397` (Etapa 043, critério de aceite): "interface
  não promete ordenação global sem implementá-la" — o texto da UI hoje é explícito sobre o
  alcance ("na página carregada"), atendendo ao critério.

**Veredito:** MANTIDO. IMPLEMENTADO — a UI deixou de prometer alcance que não tem, e o re-rank por
página é isolado ao modo "curadoria".

## DV-308 — Etapa 083: a composite action setup-node-project não era usada por nenhum workflow

**Conclusão do outro agente:** PARCIAL (migrado em `quality.yml`; faltam 7 workflows).

**Tentativa de refutação:** se a conclusão é de presença parcial, o alvo é confirmar se o "falta"
(a lista de 7 workflows) realmente falta, e se algum deles foi migrado nos commits mais recentes
desta sessão de auditoria (que tocam `.github/` só sob regra 8 — improvável, mas a checar).

- `grep -ln 'setup-node-project' .github/workflows/*.yml` → só `quality.yml` (linhas `:32` e
  `:162`, confirmado por leitura direta: `uses: ./.github/actions/setup-node-project`).
- `grep -ln 'actions/setup-node@' .github/workflows/*.yml` → exatamente os 7 citados:
  `automation-local.yml`, `catalog-contract.yml`, `contexto.yml`, `database.yml`, `graphify.yml`,
  `inventario-estado-semanal.yml`, `release.yml`. Nenhum foi migrado.
- `git log --oneline 3a436b1..HEAD -- .github/workflows/*.yml .github/actions/setup-node-project`
  vazio — nenhum dos 29 commits desta leva de auditoria tocou workflows ou a composite action
  (esperado: mexer em workflows exige aval do dono pela regra 8 do Fluxo Git, e os commits desta
  sessão são todos documentação de reverificação).

**Veredito:** MANTIDO. PARCIAL — a migração continua restrita a `quality.yml`; os 7 workflows
restantes ainda chamam `actions/setup-node@` direto.

## DV-309 — O plano diz que webhooks e alertas continuam adiados; o código ativa alerta comercial e operacional só pela presença de env var, sem o registro de liberação da etapa 005

**Conclusão do outro agente:** DIVERGÊNCIA.

**Tentativa de refutação:** tentei achar, com termos adicionais aos do outro agente
("liberad", "autoriza", "flag", "feature flag", nomes das variáveis em si), um registro de decisão
que module a ativação além da simples presença da env var, e tentei achar um guard de
código que exija algo mais do que isso.

- `api/_lib/commercialTeamAlerts.ts:28-32` — `commercialAlertChannel()` retorna `'webhook'` se
  `COMMERCIAL_TEAM_WEBHOOK_URL` não for vazia, `'email'` se `RESEND_API_KEY` + `SITE_EMAIL_FROM`
  estiverem presentes, e `null` caso contrário; `:44-45` — `commercialAlertsEnabled()` é
  `VERCEL_ENV !== 'preview' && commercialAlertChannel() !== null` — nenhum terceiro gate (flag,
  tabela de configuração, registro de decisão) além do ambiente e da presença das envs.
- `api/_lib/operationalAlerts.ts:8-13` — `alertEndpoint()` só lê `OPERATIONS_ALERT_WEBHOOK_URL` e
  valida que é HTTPS; mesmo padrão, sem gate adicional.
- `docs/PLANO_FECHAMENTO_100_ETAPAS_20261001.md:29` — "Resend, WhatsApp, webhooks, alertas e
  `SITE_SUPABASE_SERVICE_JWT` permanecem adiados. As etapas correspondentes ficam condicionadas a
  nova liberação; encontrar uma chave não é autorização para usá-la." `:84-85` (Etapa 005,
  critério de aceite) — "ativação depende de autorização identificável; bloqueio não impede
  trabalho local independente nem desaparece dos relatórios." O código não implementa nenhuma
  "autorização identificável" distinta da env var — a própria env, uma vez configurada na Vercel,
  já é a chave que o plano diz explicitamente não bastar.
- Busca ampliada por registro de liberação: `grep -rln 'liberad\|autoriza.*comercial\|autoriza.*alerta'
  docs/` retorna só documentos de plano antigos, matrizes de revisão e as próprias auditorias de
  reverificação de 29/11 (que relatam o mesmo achado, não uma decisão nova) — nenhum documento
  registra uma liberação formal específica para `COMMERCIAL_TEAM_WEBHOOK_URL` ou
  `OPERATIONS_ALERT_WEBHOOK_URL`. `.env.example:87-99` só documenta como preencher as variáveis,
  sem exigir um passo extra de autorização.
- Não achei, em `src/` nem em `api/`, nenhuma flag `VITE_*` ou env adicional (ex.:
  `COMMERCIAL_ALERTS_RELEASED`) que module a ativação para além da env de destino — ou seja, o
  "faltou" do outro agente (exigir uma flag explícita além da env var, ou documentar a liberação)
  continua faltando de fato.

**Veredito:** MANTIDO. DIVERGÊNCIA — o plano exige um registro de liberação distinto da própria
credencial; o código de hoje não tem esse segundo gate, só a presença da env var e
`VERCEL_ENV !== 'preview'`. Estado das env vars na Vercel continua NÃO VERIFICADO (estado remoto).

## Resumo

| ID | Veredito do cético | Estado correto |
|---|---|---|
| DV-301 | MANTIDO | IMPLEMENTADO |
| DV-306 | MANTIDO | IMPLEMENTADO |
| DV-308 | MANTIDO | PARCIAL |
| DV-309 | MANTIDO | DIVERGÊNCIA |

As quatro conclusões do outro agente se confirmam sem ressalva: código, testes e buscas
ampliadas por termos alternativos batem com a evidência original item a item; nenhuma lacuna
apontada como "falta" foi encontrada já coberta, e nenhuma implementação apontada como ausente
foi encontrada sob outro nome.
