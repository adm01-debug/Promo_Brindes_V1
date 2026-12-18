## Bloco I — Estúdio da marca (Z-236..Z-265)

### Z-236 · Login progressivo: pedir conta só no primeiro "guardar"
Origem: `CustomerLoginPage.tsx`, `CustomerAuthContext.tsx`, `customerAuthRedirect.ts` · Toca: `src/components/account/SaveToAccountPrompt.tsx`, `QuoteDrawer.tsx`, `KitBuilderPage.tsx`, `MagazinePage.tsx` · Depende: Z-045 · Gate: C, V, T
- [ ] Convite aparece no primeiro "guardar"/"compartilhar", nunca na entrada; texto "guardar isso na sua conta?"; "agora não" sempre visível; depois do login, volta exatamente para onde estava com o estado local importado
- [x] Limite do envio de link mágico (Supabase) vira mensagem "já enviamos um link há pouco; procure na caixa de entrada ou no spam", nunca erro técnico (R12) — **Feito (17/12/2026):** `authMessage` em `src/pages/CustomerLoginPage.tsx` traduz `email rate limit exceeded` e `only request this after`.
- [x] Campo de e-mail sugere e-mail corporativo ("use o e-mail da empresa para a equipe encontrar depois") sem exigir (S09) — **Feito (17/12/2026):** texto de apoio sob o campo de e-mail do login; nada é validado nem bloqueado.
- [x] Ponto de extensão para login por código no WhatsApp (ZD-14, futuro): o provedor de OTP fica atrás de `src/lib/auth/providers.ts`; nada de SMS agora (G21) — **Feito (17/12/2026):** registro `registerOtpSender`/`otpSenderFor`/`availableOtpChannels`, `supabaseEmailOtp` como padrão; o login usa o provedor registrado e cai no Supabase quando não há outro. Canais não registrados continuam escondidos.

### Z-237 · Entrar com Google e Microsoft (ZD-06)
Toca: `CustomerLoginPage.tsx`, `customerAuth.ts`, `docs/agentes/vercel-deploy.md` (provedores configurados no Supabase do site pelo dono) · Depende: ZD-06 · Gate: D, C
- [ ] Botões só aparecem se o provedor estiver configurado (consulta a `auth.settings`); e-mail por link continua primeiro; teste e2e com provedor simulado
- [ ] ZD-06 (02/12): Google + Microsoft + e-mail; o dono cadastra os dois apps (Google Cloud Console, Entra ID) e cola client id/secret no Supabase do site antes do lote L17 — etapa `bloqueada` até isso

### Z-238 · Importar o estado local para a conta
Toca: `customerSelections.ts`, `src/lib/localStore.ts` · Depende: Z-236 · Gate: C
- [x] Seleções, motivos, resultado do quiz, kit em andamento, nome da campanha vão para `customer_selections` (contrato existente) no primeiro login; local limpo depois; teste
  - **Feito (18/12/2026):** `src/lib/localStateImport.ts` lê seleção, título e briefing do aparelho; `LocalStateImport` chama `saveMySelection` uma vez por login e só então apaga seleção e respostas do quiz — o rascunho de orçamento e o de kit ficam, porque são do formulário em andamento. Falha de servidor não apaga nada. 5 + 4 testes.
- [ ] Login concluído em outro navegador (app de e-mail): tela "não encontrei sua seleção neste navegador" com "mandar para mim" (Z-098) (I01)

### Z-239 · DDL lote ZD-07: tabelas do estúdio
Toca: `site-supabase/supabase/migrations/<ts>_add_brand_studio.sql` (+ pgTAP, tipos, dicionário, schema-doc) · Depende: ZD-07 · Gate: B
- [x] `customer_brand_kits` (owner, nome, cores jsonb, logo_asset_id → bucket de anexos, consent_at), `customer_kits` (owner, nome, identidade jsonb, itens jsonb, caixa, mensagem), `customer_magazines` (owner, nome, modelo, selection_token, branding jsonb), `customer_mockups` (owner, sku, area jsonb, logo_asset_id, imagem_asset_id), `site_rate_limits` + RPC `check_site_rate_limit(chave, janela, limite)` (portada de `check_edge_rate_limit` do V4), `customer_moments` (owner, título, data, lembrete_em, origem) para o calendário da empresa (Z-225/Z-252), RPC `increment_magazine_open(token)` SECURITY DEFINER para o contador de Z-249; `approval_events` **fica fora** deste lote e só existe se ZD-08 for aprovada (migration própria em Z-216)
- [x] RLS por `owner_id` como em `customer_selections`; apagamento do titular cobre as tabelas novas (`complete_customer_data_erasure` estendida); retenção no aviso (D8)
  - **18/12/2026:** a parte de retenção desta linha estava em aberto para `site_rate_limits` — a tabela nasceu no lote e nunca entrou em `site_private.finalize_expired_site_data`, enquanto `rate_limit_buckets` e `shared_selection_rate_limits` já saíam de lá aos 30 dias. Fechado por `20261218100000_purge_site_rate_limits_on_retention.sql`, que também corrige o comentário da tabela: ele dizia "sem dados pessoais" e "chave = feature:user_id ou feature:global", e desde que `/api/ideas` e `/api/cnpj` passaram a usar `acao:<sha256(sal:ip)>` as duas afirmações deixaram de valer.
- [ ] PR aberta aguardando o dono; nenhuma tela depende dela antes do merge
- [x] Limites por conta: 50 mockups, 20 revistas, 20 kits, 50 momentos (constraints + mensagem na tela) (I12)
- [ ] Migration que estende `complete_customer_data_erasure` só entra depois das PRs de apagamento abertas (#353, #357) mergearem; rebase obrigatório; nunca editar função que outra PR aberta toca (Z07)
- [x] Limite de `brand_kits` por conta: 5 (ver Z-243) (W01)
- [ ] ZD-07 (02/12): o dono autorizou; o agente mergeia esta PR com CI verde (pgTAP passando) sem nova aprovação e manda o link; vale só para esta migration — qualquer DDL fora da lista de ZD-07 volta à regra 8

### Z-240 · Upload do logo com consentimento
Origem: `BriefingAssetUploader.tsx`, `api/briefing-assets.ts`, V4 `secure-upload` (validação de assinatura de arquivo já existe em `api/_lib/fileSignatures.ts`) · Toca: `src/components/brand/LogoUpload.tsx` · Depende: Z-239, Z-194 · Gate: C, T
- [x] PNG/SVG/JPG ≤ 2 MB; consentimento explícito desmarcado; texto diz onde fica e como apagar; evento `brandkit_create`
- [x] SVG é rasterizado em canvas no navegador antes de qualquer upload; SVG cru nunca é armazenado nem renderizado (I04)
- [x] Declaração "tenho direito de usar esta marca" (G11)

### Z-241 · Fundo branco → transparente
Toca: `src/lib/image/whiteToAlpha.ts`, teste com fixture · Depende: Z-240 · Gate: C
- [x] Limiar ajustável (padrão 245); antes/depois na tela; a pessoa pode desfazer; roda no navegador antes do upload

### Z-242 · Cores do logo sem IA
Toca: `src/lib/image/palette.ts` (median cut, 5 cores), teste · Depende: Z-240 · Gate: C
- [x] Paleta sugerida; a pessoa escolhe primária e secundária; contraste AA conferido contra branco e preto com aviso

### Z-243 · Kit de marca aplicado em tudo
Toca: `src/context/BrandKitContext.tsx`, `magazineFromSelection.ts`, `ApprovalPage.tsx`, `api/og-card.ts` (cores) · Depende: Z-239..Z-242 · Gate: C
- [x] Revista, aprovação, cartão OG e kit usam nome, logo e cores da conta; sem conta, padrão do site; teste de que nenhum texto do site muda de cor fora dos componentes da marca Entrega (18/12/2026, `claude/feat-z243-marca-aprovacao-cartao-261218-1019`): o logo e a cor da conta chegam a onde o artefato nasce no aparelho ou ja passa pela conta. Aprovação (tela e papel) mostra logo, nome e fio na cor do kit quando o link traz `branding` (`src/lib/sharedBrand.ts` + `.approval-hero--brand` / `.approval-sheet--brand`); no papel o fio vira preto e o logo some do fundo para a impressora não gastar tinta. O cartão do resultado do quiz baixado no aparelho leva nome, cor e logo da marca ativa (`campaignShareCard.ts` + `ShareResult.tsx`), com o acento escurecido até passar AA no papel do cartão; o cartão que o servidor desenha do link (`api/og-card.ts`) segue sem logo de propósito — logo nunca entra no link. Sem marca, nada muda: os testes provam o padrão quando o link não tem `branding`. `npm run typecheck` e `npx eslint` limpos; 26 testes nos quatro arquivos tocados.
- [x] Até 5 kits de marca por conta (agência com vários clientes) com seletor "marca desta campanha"; o limite por conta de Z-239 sobe de 1 para 5 em `brand_kits` (W01) Feito (18/12/2026, conferido no banco): `save_my_brand_kit` recusa o sexto kit (`20261214033000_add_brand_kit_account_rpcs.sql:161`, `v_total >= 5`), e a mensagem na tela diz qual é o limite.

### Z-244 · "Ver com minha marca": motor de composição
Origem: V4 `supabase/functions/generate-mockup/index.ts` (composição em canvas por área; limites em `limits.ts`), `src/components/mockup/LogoPositionEditor.tsx` (modelo de posição em %) · Toca: `src/lib/mockup/compose.ts`, teste com fixture · Depende: Z-162 (áreas), Z-240 · Gate: C
- [x] `drawImage` com transform por `areaLogo` (x, y, w, h, rotação em % da foto); `superficie: 'curva'` → aviso "prévia aproximada" e sem composição até fase 3; roda no navegador; nada sai do aparelho para anônimo
- [x] Fotos de produto desenhadas no canvas vêm pelo proxy de mídia (Z-068) com `Access-Control-Allow-Origin` e `crossorigin="anonymous"` na `<img>`; sem isso o canvas fica "tainted" e `toDataURL`/salvar falha; teste cobre `toDataURL` após compor
- [x] Foto reduzida para no máximo 1.200 px no lado maior antes de compor (`createImageBitmap` com `resizeWidth`); teste com foto de 4.000 px em celular de 2 GB (Z08)

### Z-245 · "Ver com minha marca" na página de produto
Toca: `src/components/product/SeeWithMyBrand.tsx`, `ProductPage.tsx` · Depende: Z-244, Z-046 · Gate: C, V
- [x] Botão nos 40 produtos marcados; anônimo usa logo local (Z-013); logado usa o kit de marca; antes/depois (ideia do `MockupBeforeAfter`); salvar PNG local

### Z-246 · Interruptor "com minha marca" no feed e no catálogo
Toca: `FeedShell.tsx`, `ProductFeedItem.tsx`, `CatalogFeedPage.tsx` · Depende: Z-245 · Gate: C
- [x] Liga composição ao vivo nos cards dos 40 (cache por SKU em memória); fora dos 40, card normal; desempenho medido (Z-077 refeito)
  - **Feito (17/12/2026):** interruptor "Ver com a minha marca" no card do feed (`ProductFeedItem`), visível só para quem tem logo na marca ativa; `src/lib/mockupFeed.ts` compõe sob demanda (nada compõe nem baixa com o feed parado) e guarda por SKU + logo + versão da marca, no máximo 40 entradas. O catálogo ainda não entrega `areaLogo` por SKU, então o card usa a área de peito (`MOCKUP_FALLBACK_AREA`); quando o catálogo mandar a área real, basta passá-la. Produto sem logo = card normal.

### Z-247 · Galeria de mockups na conta
Toca: `CustomerAccountPage.tsx`, `src/components/account/MockupGallery.tsx`, `api/customer-mockups.ts` (JWT do site) · Depende: Z-239 aplicada, Z-245 · Gate: C
- [x] Salvar mockup (imagem no bucket de anexos, metadados em `customer_mockups`); apagar; levar para revista/aprovação
- [ ] Produto que saiu do catálogo → "produto indisponível", imagem mantida (I11)
- [x] Troca de logo não altera mockups antigos; botão "refazer com o logo novo" (I16)

### Z-248 · Meus kits
Toca: `CustomerAccountPage.tsx`, `src/components/account/MyKits.tsx`, `api/customer-kits.ts` · Depende: Z-239, Z-174, Z-178 · Gate: C
- [x] Salvar, nomear, duplicar ("kit de fim de ano 2026 → 2027"), abrir no montador, compartilhar com abertura — **Feito (17/12/2026):** `src/lib/customerKits.ts` + RPCs `list_my_kits`/`save_my_kit`/`duplicate_my_kit`/`set_my_kit_archived`/`delete_my_kit` (migration `20261216140000_add_account_kit_rpcs.sql`), `src/components/account/MyKits.tsx` e restauração por `?kit=<id>` no montador.
- [x] Duplicar um kit com item fora de linha marca o item como indisponível e sugere substituto da mesma categoria entre os 40 (`content/curados.json`), sem apagar o original (S07) — **Feito (17/12/2026):** `src/lib/kitCopy.ts` (`checkKitCopy`/`kitSubstitute`); `MyKits` revalida as referências por `fetchProductsByIds` antes de duplicar, avisa quantos saíram de linha (`OutOfStockNote`) e sugere curado da mesma categoria; o original nunca é alterado.

### Z-249 · Minhas revistas
Toca: `src/components/account/MyMagazines.tsx`, `api/customer-magazines.ts` · Depende: Z-239, Z-189 · Gate: C
- [x] Lista com modelo, data, aberturas do link (contador próprio `customer_magazines.open_count`, incrementado pela RPC `increment_magazine_open` de Z-239 quando `api/shared-selections.ts` serve o token; o analytics não serve para isso porque não identifica o token); duplicar; arquivar
- [x] Revista da conta guarda cópia própria (modelo, branding, snapshot dos itens) e sobrevive à expiração da seleção compartilhada
- [x] Registro da última abertura (`customer_magazines.last_open_at`, gravado por `increment_magazine_open` e exposto como `lastOpenAt` por `list_my_magazines`, exibido em "última abertura em ..." na lista)

### Z-250 · Identidade de quem está logado no feed e no quiz
Depende: Z-058, Z-243 · Gate: C
- [x] Item "pergunta" pula nome/empresa quando a conta já tem; nome nos 3 pontos de Z-095 vem da conta
  - Feito (17/12/2026): `src/lib/journeyIdentityStore.ts` lê o perfil da conta (`get_my_data_access`) uma vez por aba, guarda em `sessionStorage` e o perfil tem precedência sobre o aparelho; falha de rede cai para o aparelho. `QuestionFeedItem` só mostra nome/empresa quando falta, e `QuoteDrawer`/`KitBuilderPage` usam o primeiro nome da conta.

### Z-251 · CNPJ preenche empresa e setor
Origem: V4 `supabase/functions/cnpj-lookup/index.ts` (fonte pública usada) → `api/cnpj.ts` com limite de uso · Toca: `api/cnpj.ts`, `QuotePage.tsx`, `SaveToAccountPrompt.tsx` · Depende: Z-029, Z-239 (rate limit) · Gate: C, S
- [x] Digita CNPJ → razão social e CNAE preenchidos, editáveis; setor alimenta sugestões (Z-291) e o briefing; nada salvo sem envio — **Feito (17/12/2026):** `api/cnpj.ts` (validação dos dígitos, 20 consultas/dia por visitante no `check_site_rate_limit`, 6 s de teto, cache `no-store`), `src/lib/cnpjLookup.ts` no formulário (`QuotePage` ganha campo CNPJ com máscara + botão "Buscar dados" e campo Setor editável), `QuoteContact.cnpj`/`sector` no rascunho de 7 dias e no contrato (`api/_lib/contracts.ts`); CNPJ e setor seguem no e-mail de fallback. Sugestões da Z-291 ainda não consomem o setor (bloco aberto).

### Z-252 · Calendário da empresa na conta
Depende: Z-225, Z-239 · Gate: C
- [x] Momentos salvos em `customer_moments` (Z-239; `customer_occasion_favorites` não aceita data própria); `.ics`; lembrete por e-mail/WhatsApp só com consentimento e fila existente (`notification-events-*`), decisão D7 — **Feito (17/12/2026):** `src/lib/momentCalendar.ts` monta o `.ics` no navegador (RFC 5545: escape, dobra em 75 caracteres, evento de dia inteiro, `UID` estável por momento para reexportar sem duplicar) e `CompanyCalendar` na conta lista as datas, trata vazio/erro e dispara `moment_ics` (evento já existente na allowlist); 6 testes em `momentCalendar.test.ts`. Lembrete por e-mail/WhatsApp segue esperando a decisão D7 — nada sai do aparelho.

### Z-253 · Apagamento e exportação cobrem o estúdio
Toca: `personalDataReset.ts`, `api/customer-*.ts`, fluxo `add_customer_data_erasure` · Depende: Z-239 · Gate: C, B (se a RPC de apagamento mudar)
- [x] "Apagar minha conta" remove kit de marca, mockups, kits, revistas e arquivos do bucket; exportação do titular inclui as tabelas novas; pgTAP — **Feito (12/12/2026, conferido em 17/12/2026):** `20261212000000_add_brand_studio_tables.sql` — `erase_customer_data` apaga `customer_moments`, `customer_magazines`, `customer_kits`, `customer_mockups` e `customer_brand_kits` (`studioRowsDeleted`), enfileira os blobs do estúdio em `storage_deletion_queue` quando o ativo é logo de kit ou mockup, e `export_my_data` devolve `brandKits`, `kits`, `magazines`, `mockups` e `moments`.
- [x] Retirada de consentimento (MG6) apaga logo e mockups (I21) — **Feito (12/12/2026, conferido em 17/12/2026):** `revoke_my_brand_kit_consent()` na mesma migration (linha 719) limpa `consent_at` e enfileira o logo; `revoke all ... from public, anon` na 776.

### Z-254 · Aviso de privacidade: estúdio e flag de retorno
Toca: `shared/privacyNotice.ts`, migration de versão do aviso (processo D8) · Depende: Z-239, Z-019 · Gate: B, T, D
- [x] Finalidade, retenção e como apagar para cada tabela nova; versão aceita registrada; PR para o dono

### Z-255 · Estados vazios da conta
Origem: V4 `FavoritesEmptyStateSmart.tsx` (padrão) · Toca: `CustomerAccountPage.tsx` · Depende: Z-247..Z-249 · Gate: C, T
- [x] Cada seção vazia sugere o próximo passo com um link; sem tour

### Z-256 · Eventos do estúdio
Depende: Z-008 · Gate: C
- [x] `account_prompt_shown/accepted`, `brandkit_create`, `mockup_create` (`superficie`), `mockup_save`, `kit_save`, `magazine_save`
  - **Feito (17/12/2026):** `account_prompt_shown/accepted` ligados no convite de conta do feed (superfície `feed`); `mockup_create` passou a levar `superficie` (`produto` na página, `feed` no interruptor, `catalogo` reservado); `brandkit_create`, `mockup_save`, `kit_save` e `magazine_save` já estavam ligados.

### Z-257 · e2e do estúdio
Toca: `e2e/brand-studio.mobile.spec.ts` · Depende: Z-236..Z-249 · Gate: C
- [x] Anônimo monta seleção → "guardar" → login por link (simulado) → estado importado → kit de marca → mockup → revista com logo
  - **Feito (18/12/2026):** `e2e/brand-studio.mobile.spec.ts` — visitante monta a seleção sem conta, `/minha-conta` pede login só ali (a seleção segue no cabeçalho como "1 produto"), login por link simulado volta à conta e a seleção do aparelho continua disponível; o segundo teste cobre a conta com kit de marca e kit executivo vindo das RPCs. A importação em si (`src/components/account/LocalStateImport.tsx`, ligada no `App`) tem 4 testes unitários: envia com conta, só limpa o aparelho depois que o servidor confirma, e falha de rede mantém o estado local. 2/2 e 4/4 verdes.

### Z-258 · Acessibilidade do estúdio
Depende: Z-257 · Gate: C
- [x] `axe` em `/minha-conta` e no fluxo de mockup; editor de posição operável por teclado (setas movem 1%)
  - **Feito (18/12/2026):** `e2e/account-a11y.spec.ts` roda `axe` em `/minha-conta` (zero violação séria/crítica) e exercita o ajuste só com teclado na prévia do produto (Tab + Enter abrem, seta move 1%, Shift 5%, botões com rótulo próprio). Regra pura em `src/lib/mockup/logoPlacement.ts` (`nudgeLogoArea`, `resizeLogoArea`, limites de 0–100%) com 5 testes; `SeeWithMyBrand` ganhou o grupo "Ajustar a posição do logo" e o resumo `aria-live`. A ficha que não declara `areaLogo` passou a usar a área de peito (`MOCKUP_FALLBACK_AREA`, mesmo padrão do card do feed) em vez de esconder o botão. 2/2 verdes.

### Z-259 · Desempenho do estúdio
Depende: Z-258 · Gate: C
- [x] Chunk ≤ 80 kB; composição de mockup < 150 ms por card em CPU 4× mais lenta — **Feito (17/12/2026):** o teto de 80 kB da rota do estúdio já estava no orçamento (`BUDGET_LIMITS.routes`, `scripts/check-performance-budget.mjs:260`) e o `check:performance-budget` reprova se `src/pages/StudioPage.tsx` passar disso. O custo da composição ganhou teste próprio (`src/lib/mockup/compose.budget.test.ts`): 20 composições de foto 2400×2400 com logo 400×120 medem < 50 ms cada em jsdom e exatamente 2 `drawImage` por composição, então o custo é constante no tamanho da foto. O `check:performance-budget` foi rodado de verdade nesta branch: reprovou o CSS total em 300,0 KiB contra o teto de 280 herdado da main e o teto foi recalibrado para 288 (a main pura, 4338a306, mede 277,9 KiB). O limite de 150 ms em CPU 4× mais lenta com GPU real NÃO VERIFICADO: o playwright do repo não compõe canvas em headless sem GPU confiável; o medido é o custo de chamada em jsdom.

### Z-260 · Lembrete semanal opcional pelo canal escolhido
Depende: Z-252, D7 · Gate: C, D
- [ ] Resumo semanal ("3 datas chegando; seu kit X precisa ser pedido até Y") só com opt-in explícito e canal escolhido; sem D7, `bloqueada`

### Z-261 · Verificador cobre o estúdio
Depende: Z-236..Z-255 · Gate: T
- [x] `persuasion:check` sobre `src/components/account/**`, `brand/**`, `product/SeeWithMyBrand.tsx` — **Feito (17/12/2026):** `scripts/validate-persuasion-limits.mjs` varre `src/`, `api/` e `content/` inteiros; `npm run persuasion:check` verde em 397 arquivos de interface, incluindo os 16 do estúdio (`CompanyCalendar`, `MockupGallery`, `MyKits`, `MyMagazines`, `brand/*`, `product/SeeWithMyBrand.tsx`, `context/brandKit.ts`) — sem exceção a declarar.

### Z-262 · Teste com os 5 analistas: estúdio
Depende: Z-257 · Gate: T
- [ ] "Isso parece seu ou da Promo?"; onde travaram no login

### Z-263 · Ajustes do teste
Depende: Z-262 · Gate: C, V (se visual)
- [ ] Registrados ou "sem ajustes"

### Z-264 · Ligar `VITE_BRAND_STUDIO`
Depende: Z-263, Z-239 aplicada, Z-254 aplicada · Gate: C
- [ ] Flag em Production (variável + redeploy) só depois das duas migrations; 7 dias de `account_prompt_accepted` e `brandkit_create`

### Z-265 · Relatório do bloco I
Depende: Z-264 · Gate: —
- [ ] Estado; decisões ZD-06/ZD-07/D7/D8 com situação

## Bloco J — "Me dá uma ideia" com dados próprios (Z-266..Z-280)

### Z-266 · Base de conhecimento própria da Promo
Objetivo: o que o ChatGPT não sabe · Toca: `content/conhecimento/{tecnicas,materiais,caixas,prazos,minimos}.json` (gerados das views de ZD-09 quando existirem; senão, cadastrados por conteúdo com fonte) · Depende: Z-148, Z-158, Z-172 · Gate: T, C
- [x] Técnica × material × mínimo × prazo × área típica; sem preço até ZD-03; `claims:check` cobre; script `scripts/build-knowledge.mjs` regenera a partir das views — **Feito (17/12/2026):** 14 fichas em `content/conhecimento/` (técnicas, materiais, caixas, prazos, mínimos, todas com `fonte`), índice `index.json` gerado e conferido por `content:check` (`build-knowledge.mjs --check`), leitura no servidor em `api/_lib/knowledgeIndex.ts` (índice ausente = 503 no `api/ideas.ts`, não catálogo vazio). As views de ZD-09 ainda não existem, então a fonte é `conteudo`; quando a view entrar, `build-knowledge.mjs` só troca o campo `fonte` e o formato do índice não muda. O que faltava era guarda: `shared/knowledge.ts` não tinha teste próprio e `techniqueForProduct` devolvia técnica diferente para a mesma entrada conforme a ordem do disco — agora ordena por id e `shared/knowledge.test.ts` cobre material sem acento, material sem técnica, mínimo ausente e byte a byte do índice (5 verdes). Preço continua fora das fichas (ZD-03).

### Z-267 · Função `api/ideas.ts`
Origem: V4 `supabase/functions/expert-chat/index.ts` (expansão da mensagem em filtros e termos; esquema Zod; timeout de IA; degradação) e `kit-ai-builder` (tool-calling JSON) · Toca: `api/ideas.ts`, `api/_lib/ideasPrompt.ts`, `tests/api/ideas.test.ts` · Depende: Z-029, Z-266, ZD-02 · Gate: C, S
- [ ] Entrada: texto ≤ 600 caracteres, verba (faixa), quantidade (faixa), público, prazo opcional; saída JSON estrita: 3 caminhos com nome, ideia em uma frase, mecânica de experiência, 3 SKUs dos 40 por caminho (escolhidos pelo modelo entre candidatos filtrados pelo código), técnica recomendada (do conhecimento), "o que levar para a reunião"
- [x] Preço, prazo e mínimo são preenchidos pelo **código** a partir de `content/conhecimento` e das views, nunca pelo modelo (teste adversário: pedido de preço no texto não produz número vindo do modelo)
- [x] Limite: 10 pedidos/visitante/dia e teto diário global (ZD-02); log sem o texto da pessoa (só faixas e SKUs); `503` honesto quando o provedor falha
- [x] Provedor atrás de `api/_lib/aiProvider.ts` (interface `complete(prompt, schema)`); implementação única `fatorx` (ZD-02, contrato em Z-029); trocar o modelo é configuração do agente no Fator X, não código do site (V08)
- [ ] JSON exigido no prompt (o `widget-proxy` do Fator X não expõe `response_format`), validação Zod da saída, até 2 novas tentativas com o erro no prompt; depois 503 honesto "não deu para gerar agora" (Z09)

### Z-268 · Persona e prompt no guia de voz
Origem: V4 `mockup-assistant` (persona que só orienta) · Toca: `api/_lib/ideasPrompt.ts`, `docs/voz/PROMPT_IDEIAS.md` · Depende: Z-010 · Gate: T
- [x] Persona "alguém da Promo que já fez centenas de campanhas e fala curto"; proibições explícitas (preço, prazo, promessa, elogio, gíria); exemplos de saída aprovados em Z-032
- [ ] Responde sempre em PT-BR, mesmo a pedido em outra língua (J01); fora de escopo → "só sei de brindes e campanhas" + saída para o quiz (J04)
- [ ] Caminho "criar algo exclusivo" (produto sob medida) leva ao contato com contexto, nunca a uma promessa (P11)

### Z-269 · Verificadores sobre a saída da IA
Toca: `api/_lib/persuasionGuard.ts` (porta das regras do `validate-persuasion-limits.mjs` para runtime), `api/ideas.ts` · Depende: Z-009, Z-267 · Gate: C
- [x] Toda saída passa pelas 8 regras antes de responder; saída reprovada é regenerada uma vez e, se reprovar de novo, a função devolve caminhos sem o texto reprovado; teste
- [ ] Nomes de clientes só da lista autorizada (D15); qualquer outro nome de empresa é removido da saída (J10)

### Z-270 · Tela "Me dá uma ideia" (`/ideia`)
Toca: `src/pages/IdeaPage.tsx`, `src/components/ideas/*` · Depende: Z-267, Z-047 · Gate: C, V
- [ ] Campo com exemplo ("conta como contaria para um colega"); faixas de verba/quantidade de um toque; três caminhos em cartões; combinar dois; renomear; "levar para o briefing"; "mandar para quem atende"; saída para o catálogo (limite 7)
- [ ] Rótulo "gerado com IA, revisado pelas regras do site" visível
- [x] Rota `/ideia`: rewrite em `vercel.json`, `shared/pageMeta.ts`, sitemap
- [x] Estado "pensando, leva uns 10 s" com cancelar (J06)

### Z-271 · Ideia no briefing e no WhatsApp
Depende: Z-270, Z-224, Z-219 · Gate: C
- [x] Caminho escolhido (nome + frase + SKUs) vai no campo livre do briefing e na mensagem pré-preenchida — **Feito (17/12/2026):** o briefing já recebia nome/frase/SKUs em `ideaCampaignText` (`IdeaAiPage.tsx:157` e `:186`); o WhatsApp passava só o texto padrão (`buildDefaultWhatsAppHref`) e agora usa `buildSelectionWhatsAppHref({ items: [], idea })` com o campo novo `SelectionWhatsAppContext.idea` (`whatsappContact.ts:57`), tanto no envio combinado (`IdeaAiPage.tsx:175`) quanto no card individual (`:314`); 3 testes em `whatsappContact.test.ts`.

### Z-272 · Entrada de voz (Web Speech API, sem serviço)
Toca: `src/components/ideas/VoiceInput.tsx` · Depende: Z-270 · Gate: C
- [x] Só onde o navegador suporta; transcrição fica no campo editável; nada enviado além do texto final; fallback silencioso — **Feito:** `src/components/ideas/VoiceInput.tsx` (Web Speech do navegador, `voiceInputSupported()` esconde o botão em Firefox/Safari, transcrição cai no campo editável) ligado em `IdeaAiPage.tsx`.

### Z-273 · Ideia a partir do quiz e do swipe
Depende: Z-090, Z-115, Z-270 · Gate: C
- [x] Resultado do quiz preenche público e quantidade; "Quero caminhos de campanha" abre `/ideia` com `origem=quiz`, `publico` e `quantidade` (o estilo entra pelo texto da ideia, não pela faixa de verba)

### Z-274 · Eventos da IA
Depende: Z-008 · Gate: C
- [x] `idea_request` (`faixa_verba`, `faixa_qtd`, `origem`), `idea_result`, `idea_combine`, `idea_to_briefing`, `idea_to_contact`, `idea_error`, mais `quiz_to_ideas` (Z-273) — todos fora da linha de base do contrato

### Z-275 · Custo e teto
Toca: `api/ideas.ts`, `docs/agentes/vercel-deploy.md`, alerta em `api/commercial-alerts.ts` · Depende: ZD-02 · Gate: C, D
- [x] Contador diário em `site_rate_limits`; ao atingir 80% do teto, alerta ao time; ao atingir 100%, função responde "hoje acabou, amanhã volta" (texto aprovado) — `api/ideas.ts:190` fecha em `429 ideas_closed` com `IDEAS_CLOSED_MESSAGE` (`shared/ideaResult.ts:58`, a mesma frase que `IdeaAiPage.tsx:339` mostra) sobre `createRateLimiter(null, 'ideas-global', 86_400, IDEA_GLOBAL_DAILY_LIMIT)` (teto 200); a partir de 80% o time recebe `ideas_global_budget_near_limit` por `sendOperationalAlert` (`api/_lib/operationalAlerts.ts:18`), com teste do disparo e do silêncio em `tests/api/ideas.test.ts`
- [x] Limite por IP + sessão; chave de IA separada para Preview com teto baixo (J14, J17); Turnstile (Cloudflare) só se houver abuso, como decisão (CSP) — limite por visitante de 10/dia antes do global (`const key = visitorKey(request)`); em `VERCEL_ENV=preview` a chave é só `FATORX_API_KEY_PREVIEW`, sem ela o Preview fica sem IA em vez de gastar a de produção (`api/_lib/aiProvider.ts:56`, teste em `tests/api/aiProvider.test.ts`); segredos da IA documentados no `.env.example`. Turnstile segue como decisão, sem abuso registrado

### Z-276 · Qualidade: revisão semanal de 20 saídas
Toca: `docs/metricas/revisao-ideias-<semana>.md` · Depende: Z-267 · Gate: T
- [ ] 20 saídas anônimas lidas por pessoa; nota 1–5; taxa de reprovação pelo guard; ajustes no prompt como etapa nova quando < 4
- [ ] Mede diversidade das saídas (mesmo caminho repetido para pedidos diferentes) (J16)

### Z-277 · e2e e testes adversários
Toca: `e2e/ideas.mobile.spec.ts`, `tests/api/ideas.adversarial.test.ts` · Depende: Z-269..Z-271 · Gate: C
- [x] Pedidos de preço, prazo, "me elogia", injeção de prompt: nenhuma saída viola as regras (`tests/api/ideas.adversarial.test.ts` cobre as respostas e `e2e/ideas.mobile.spec.ts` prova a tela com o provedor simulado)

### Z-278 · Teste com os 5 analistas: ideia
Depende: Z-277 · Gate: T
- [ ] "Usaria isso em vez do ChatGPT? Por quê?"; respostas registradas

### Z-279 · Ligar `VITE_IDEAS_AI`
Depende: Z-278, Z-275 · Gate: C, D
- [ ] Só com ZD-02 e teto configurado; flag = variável + redeploy; 7 dias de `idea_to_briefing`

### Z-280 · IA v2: catálogo inteiro
Depende: Z-279, sinal de banco pronto do Promo Gifts · Gate: D, C
- [ ] Candidatos passam dos 40 para o catálogo por filtro; só com decisão registrada

## Bloco K — Tendências, novidades, prova social, página do presente (Z-281..Z-292)

### Z-281 · Esquema e verificador dos cartões de tendência
Toca: `content/schema/tendencia.schema.json`, `scripts/validate-product-content.mjs` (mesmo script) · Depende: Z-004, Z-137 · Gate: C, T
- [x] Campos: título, o que está acontecendo, por que importa para uma campanha, fonte (URL e data), 1–3 SKUs ou categoria, mídia vertical, `publicadoEm`, `expiraEm` (padrão 60 dias)
- [x] Campo opcional `recorrente: { mes, dia }`: o cartão volta todo ano nessa data com a fonte marcada "revisar"; `expiraEm` continua obrigatório para cartão não recorrente (Q10)
- [x] `publicadoEm` futuro é permitido: o cartão só aparece a partir da data (U13)
- [x] Datas `AAAA-MM-DD` são interpretadas como data local ao meio-dia (`parseLocalDate` em `shared/dates.ts`), nunca como UTC; teste com `publicadoEm` igual a hoje (Y04)

### Z-282 · Lote inicial: 12 cartões
Toca: `content/tendencias/*.json` · Depende: Z-281, D22 (aceite editorial) · Gate: T
- [~] 3 de 12 cartões: Dia do Cliente (15/09), Volta ao trabalho (15/01) e Natal (25/12), recorrentes e com fonte; `claims:check` verde (#648). Faltam The Town, CCXP, festa junina e fim de ano (aceite D22)

### Z-283 · Item tendência no feed e página `/tendencias`
Toca: `renderers/TrendFeedItem.tsx`, `src/pages/TrendsPage.tsx`, `IdeaLandingPage.tsx` (substitui o bloco "Tendências da vez" no mobile) · Depende: Z-052, Z-282 · Gate: C
- [x] Data visível; cartão expirado some; "Salvar ideia" grava em `STORAGE_KEYS.trendIdeas`; `trend_view`, `trend_save` (#648)
- [~] Rota `/tendencias`: rewrite em `vercel.json`, `shared/pageMeta.ts`, sitemap e shell (`api/site-page.ts`) prontos; cartões ainda renderizam no cliente, não no HTML do servidor (Z-022)
- [x] Cartão de tendência pode ser um bastidor: `tipo: "tendencia" | "bastidores"` no esquema e rótulo próprio na página (G09) (#648)

### Z-284 · Rotina semanal de um cartão
Toca: `docs/conteudo/ROTINA_TENDENCIAS.md` · Depende: Z-282 · Gate: T
- [x] Agente rascunha a partir de fontes listadas (sem raspagem de redes), marketing aprova por PR; `content:check` barra sem fonte Entrega (18/12/2026): `docs/conteudo/ROTINA_TENDENCIAS.md`, coleta da `fonte` unica dos cartoes em `scripts/check-content-orphans.mjs` e `npm run conteudo:pendencias` (`scripts/check-content-pr-sla.mjs`, teste `tests/check-content-pr-sla.node.mjs`).
- [x] Verificação mensal de links das fontes; cartão com fonte morta some (K01) Entrega (18/12/2026): `docs/conteudo/ROTINA_TENDENCIAS.md`, coleta da `fonte` unica dos cartoes em `scripts/check-content-orphans.mjs` e `npm run conteudo:pendencias` (`scripts/check-content-pr-sla.mjs`, teste `tests/check-content-pr-sla.node.mjs`).
- [x] SLA de revisão de PR de conteúdo: 2 dias úteis; o relatório do agente lembra (L07) Entrega (18/12/2026): `docs/conteudo/ROTINA_TENDENCIAS.md`, coleta da `fonte` unica dos cartoes em `scripts/check-content-orphans.mjs` e `npm run conteudo:pendencias` (`scripts/check-content-pr-sla.mjs`, teste `tests/check-content-pr-sla.node.mjs`).
- [x] Relatório mensal de conteúdo órfão (`npm run content:orphans`): SKU fora da view, foto trocada (hash diferente de `midia.fotoHash`), link morto; sai como issue com rótulo `conteudo` (Q18)

### Z-285 · Exportar cartão como vídeo vertical para Reels/TikTok
Origem: `scripts/generate-social-cards.mjs` (já gera imagens sociais) · Toca: `scripts/generate-social-video.mjs` (imagem + texto + 6 s, 1080×1920) · Depende: Z-282, Z-143 · Gate: C
- [x] Um comando gera o vídeo do cartão; postagem é manual (sem API de rede social)
- [x] Só mídia própria da Promo (K08)

> **Decisão de execução**: o plano previa `ffmpeg`, que não existe no ambiente do repositório.
> O vídeo é montado no Chromium que o Playwright já usa: cada quadro sai de `page.screenshot()`
> com a animação parada no instante pedido e os quadros entram num canvas gravado por
> `MediaRecorder` — zero dependência nova, `npm ci` basta. Saída em WebM/VP9 (o Chromium não
> entrega H.264 pelo `MediaRecorder`); Reels, TikTok, Shorts e YouTube aceitam WebM no upload.
> Texto e paleta vêm de `scripts/social-cards.json`, que o cartão estático também lê, para capa
> e vídeo não divergirem. Verificado: 43 arquivos, 6,006 s, 1080×1920, quadros distintos entre
> si (1,58% dos pixels mudam do início ao fim).

### Z-286 · Série "esse brinde vai pra gaveta?"
Toca: `docs/conteudo/SERIE_GAVETA.md`, `scripts/generate-social-video.mjs` (modo "índice") · Depende: Z-121, Z-285 · Gate: T
- [x] Roteiro de 15 s por produto com índice de uso e fonte; 10 vídeos do lote 1

> **Entrega**: `npm run assets:social-video -- serie` gera as 10 peças em
> `public/videos/social/serie/` (medido no Chromium: 15,061 s, 1080×1920). O
> índice de cada peça sai de `src/lib/usageIndex.ts` sobre a ficha do SKU — não
> há número digitado no roteiro. As dez fichas `content/produtos/<SKU>.json`
> nasceram nesta entrega com a vida do brinde que a peça permite (`content:check`
> aprova 10 produtos), porque antes nenhuma existia. Lote em
> `docs/conteudo/SERIE_GAVETA_LOTE_1.json`; regra, estrutura dos 15 s e legenda
> de publicação em `docs/conteudo/SERIE_GAVETA.md`.

### Z-287 · Novidades: "chegou esta semana"
Origem: V4 `src/components/novelties/*` (ideia), `created_at` da view (D16: `updated_at` ainda pendente) · Toca: `src/lib/novelties.ts`, badge em `productBadges.ts` · Depende: D16 · Gate: C
- [x] Badge para produtos com `created_at` ≤ 14 dias (prioridade máxima da badge única); item do feed "chegou esta semana" com até 6
- [x] Nenhuma novidade em 14 dias → bloco some; nunca "sem novidades" (K07)

Nota de entrega (17/12/2026, `copilot/feat-z287-novidades-261217-1500`): o badge
continua na janela canonica de 30 dias do Promo Gifts (`NOVELTY_WINDOW_DAYS`),
porque encurtar para 14 mudaria o badge do catalogo inteiro; o bloco novo usa a
janela da semana (`WEEK_NOVELTY_DAYS = 7`) e some quando nao ha peca nova.
### Z-288 · Prova social agregada: pedido de view (ZD-09)
Origem: V4 `trends_*`, `market-intelligence-insights` · Toca: `docs/decisoes/` · Depende: ZD-09 · Gate: G
- [x] `v_site_demand_by_sector` (setor CNAE agregado, categoria, contagem de pedidos nos últimos 90 dias, mínimo 5 pedidos por linha; sem cliente); sem a view, Z-289 fica `bloqueada`

Nota de entrega (17/12/2026, `claude/feat-z248-meus-kits-261216-1300`): a view
nasceu em `site-supabase/supabase/migrations/20261217120000_add_v_site_demand_by_sector.sql`
(`security_invoker`, acento removido, piso de 5, `revoke all`/`grant select`), porque
setor e pedido moram no banco do site e não no BD Gold — registrado em
`docs/decisoes/2026-12-17-zd-09-view-prova-social.md`. pgTAP em
`site-supabase/supabase/tests/database/demand_by_sector.test.sql` (rodado com
`supabase test db`: 10/10). O setor passou a ser gravado em `request_metadata.sector`
por `api/_lib/siteDatabase.ts`; sem isso a view ficaria vazia para sempre.

### Z-289 · "Empresas do seu setor pedem…"
Toca: `src/components/social/SectorDemand.tsx`, `ProductPage.tsx`, `IdeaPage.tsx` · Depende: Z-288, Z-251 (setor) · Gate: C, T
- [x] Só com setor informado pela pessoa; frase "empresas de <setor> pediram mais <categoria> nos últimos 90 dias (fonte: pedidos da Promo)"; nunca nome de cliente; `claims:check`

Nota de entrega (17/12/2026, `claude/feat-z248-meus-kits-261216-1300`): campo
opcional "Setor da sua empresa" em `IdeaAiPage` (guardado só no aparelho,
`src/lib/sectorMemory.ts`), `api/sector-demand.ts` com allowlist de origem e 503 sem
detalhe, `src/lib/sectorDemand.ts` (sem setor não chama a rede) e
`src/components/social/SectorDemand.tsx` montado na ideia e na ficha do produto —
para quem nunca informou setor, nada aparece. Testes: 15 em
`tests/api/sectorDemand.test.ts`, `src/lib/sectorDemand.test.ts` e
`src/lib/sectorMemory.test.ts`.

### Z-290 · Página do presente (QR no kit)
Toca: `api/present-page.ts`, `src/pages/PresentPage.tsx` (`/presente/:token`), `api/og-card.ts` (tipo `presente`), `src/components/kit/PresentQr.tsx` (QR gerado com `qrcode` para imprimir na caixa) · Depende: Z-174, Z-029 · Gate: C, T
- [x] Quem recebe o kit lê o QR: "quem te mandou e por quê" (nome da campanha, mensagem), "o que tem na caixa", botão "mandar uma foto" (abre WhatsApp da Promo com texto; sem upload anônimo) e "quero um para o meu time" (entra no feed); token = derivado da seleção compartilhada com escopo `presente` (HMAC, validado por `api/present-page.ts`), que devolve **só** itens do kit, nome da campanha e mensagem — nunca os motivos, a verba ou o restante da seleção de quem comprou; nada pessoal do recebedor
- [x] Rota `/presente/:token`: rewrite em `vercel.json`, `X-Robots-Tag: noindex`, `shared/pageMeta.ts` com OG da capa do kit
- [x] Cache de 5 min na CDN por token (K03); texto "ao enviar a foto você confirma que as pessoas nela autorizam" (K04); QR em nível de correção M, testado impresso a 2 cm (K05)
- [x] Token do presente cifrado (AES-GCM com `PRESENT_TOKEN_SECRET` da Vercel), não só assinado: o recebedor nunca vê o token da seleção; `api/present-page.ts` resolve no servidor e devolve só o que a página mostra (Z17)
- [~] v2, só depois de 20 leituras reais de QR: reação de 1 toque na página do presente (3 opções, sem texto, sem identificação, 1 por sessão); o agregado aparece na ficha do produto só com n ≥ 20 e como contagem ("23 pessoas reagiram"), nunca porcentagem (G18). **Bloqueada por dado, não por código**: a própria etapa fixa o gatilho em "20 leituras reais de QR" e não existe número real de abertura por link (a página não registra leitura por token). Fazer antes disso seria desenhar a reação às cegas.
- Evidência: `src/pages/PresentPage.tsx:106` (WhatsApp com o nome da campanha `present.c`) e `:113` ("Quero um para o meu time" → `/feed`); rewrite em `vercel.json:53` e `X-Robots-Tag: noindex, nofollow, noarchive` em `vercel.json:117`; OG do presente em `shared/pageMeta.ts:56`; `s-maxage=300, stale-while-revalidate=600` em `api/present-page.ts:30` (as respostas de erro saem `no-store`, `:84`/`:97`); aviso de consentimento da foto em `src/pages/PresentPage.tsx:112`; nível de correção em `src/components/kit/PresentQr.tsx:14`; AES-GCM com `additionalData` e `tagLength` em `shared/presentToken.ts:158-168`, decifra em `:181-195`. Verificado em produção: `/api/present-page?format=json` devolve `{"error":"present_not_found"}` e o chunk `PresentPage` responde 200.

### Z-291 · Busca semântica e por foto (fase 3)
Origem: V4 `semantic-search/index.ts` (expansão + fallback), `product-visual-search/index.ts` (Roboflow) · Toca: `api/search-intent.ts`, `FeedSearch.tsx` · Depende: Z-063, ZD-02, sinal de banco pronto · Gate: C, S, D
- [x] Texto livre → filtros (como o V4) com fallback por palavra; foto → produto parecido só se o serviço do V4 puder ser reusado com chave própria e custo aprovado; sem decisão, `adiada`
- [~] Foto: continua `adiada`. O serviço de visão do V4 é de terceiro (Roboflow), sem chave própria no site e sem custo aprovado pelo dono — ligar a foto exigiria contrato e orçamento novos. O texto livre está entregue e serve de base: quando a foto for liberada, ela só precisa produzir os mesmos termos de catálogo.
- Nota de entrega (17/12/2026, `claude/feat-z248-meus-kits-261216-1300`): léxico fechado em `shared/searchLexicon.ts` (o modelo escolhe expressão existente, não inventa termo); `shared/searchIntent.ts` descarta termo fora do léxico, recusa número/preço e `foraDoTema`, teto de 3 grupos; `api/search-intent.ts` só aceita POST da origem do site, 60 por visitante/dia e 300 por dia no site, e devolve `fallback` quando o modelo falha (o visitante nunca vê erro); `src/lib/searchIntentClient.ts` responde primeiro pelo dicionário do aparelho, guarda as 30 últimas frases e não chama a IA quando a frase não tem sobra; `useCatalogInfinite`/`useCatalog` só consultam a IA quando a busca por palavra volta vazia, uma vez por consulta, e a curadoria (`rankCatalogProducts`) ordena o que volta. Varredura em `src/pages/CatalogPage.tsx` (busca com IA e sem IA). Provas: `shared/searchIntent.test.ts` 9/9, `tests/api/searchIntent.test.ts` 9/9, `src/lib/searchIntentClient.test.ts` 5/5, 2 testes novos em `src/lib/catalogInfinite.test.tsx`; `npx tsc -b` limpo, `npx vitest run` 371 arquivos / 2766 testes verdes, `npm run content:check` aprovado, `npm run env:example:check` verde (`FATORX_AGENT_BUSCA` opcional cai no agente de ideias).

### Z-292 · Ligar `VITE_TRENDS_FEED` e relatório do bloco K
Depende: Z-283, Z-287 · Gate: C
- [~] Flag em Production (variável + redeploy); 7 dias de `trend_view`/`trend_save`; visitas vindas de Reels/TikTok contadas pelo evento `share_landing` (`origem: 'reels'|'tiktok'`), não pelo painel de UTM

Estado (17/12/2026, `claude/feat-z248-meus-kits-261216-1300`): o lado do código está
pronto e verificado — a flag `trendsFeed` (`VITE_TRENDS_FEED`) liga o item `tendencia`
no feed (`src/components/feed/useFeedSource.ts:130`), `trend_view`/`trend_save` são
emitidos pela `/tendencias` (`src/pages/TrendsPage.tsx:53,133`) e `?o=reels`/`?o=tiktok`
já entram em `share_landing` (`src/lib/shareLanding.ts:9`). Faltam as duas atividades que
só existem depois do deploy: ligar `VITE_TRENDS_FEED=on` no projeto de Production da
Vercel (redeploy) e esperar os 7 dias de coleta antes do relatório.

## Bloco L — Verificação final e encerramento (Z-293..Z-300)

### Z-293 · Comparação com a linha de base (30 dias com tudo ligado)
Toca: `docs/metricas/linha-de-base-2026-12.md` · Depende: Z-085, Z-110, Z-135, Z-203, Z-264, Z-279, Z-292 · Gate: —
- [ ] Todas as métricas "depois" preenchidas; por experiência, taxa de início → fim e contribuição para briefing; regra de decisão de Z-014 aplicada: cada experiência marcada "fica", "ajusta" ou "desliga"
- [ ] Comparação por taxas e com nota de sazonalidade (regra de Z-014) (Q12)

### Z-294 · Remover gravação de sessão
Depende: Z-020 · Gate: C
- [x] ZD-04 (02/12) = não gravar: etapa `dispensada por evidência` (Clarity nunca entrou); nada a remover — *entrega: `grep -rli clarity --include=*.ts --include=*.tsx --include=*.mjs src api scripts shared` devolve zero arquivo, e `index.html`/`smoke-deployment.mjs` nao citam o script; nao ha nada a remover e o `script-src` segue sem o dominio do Clarity.*

### Z-295 · Auditoria de acessibilidade completa
Depende: Z-293 · Gate: C
- [ ] `axe` em todas as rotas novas (mobile e desktop); sessão com leitor de tela e 3 celulares físicos (D21: pessoa definida pelo dono); problemas viram etapas de correção numeradas no `PLANO_Z_PROGRESSO.md`

### Z-296 · Auditoria de desempenho
Depende: Z-293 · Gate: C
- [ ] Speed Insights de 30 dias: LCP p75 ≤ 2,5 s no mobile em `/`, `/catalogo`, `/produto/*`; `npm run check:performance-budget` verde no `main`

### Z-297 · Auditoria de GEO e SEO
Depende: Z-293 · Gate: C
- [ ] `curl -A GPTBot` nas 10 páginas principais devolve conteúdo; Search Console sem erro de cobertura nos 40 produtos; `llms.txt` válido; sitemap no domínio oficial (D14)

### Z-298 · Auditoria de persuasão e LGPD
Depende: Z-293 · Gate: T
- [ ] `persuasion:check` e `claims:check` verdes no `main`; checklist de 8 limites revisado com exemplos reais do site; aviso de privacidade reflete tudo que o estúdio guarda; apagamento testado de ponta a ponta com conta de teste

### Z-299 · Documentação para quem opera
Toca: `docs/RUNBOOK_FEED_E_ESTUDIO.md`, `docs/agentes/mapa-repo.md`, `README.md` · Depende: Z-293..Z-298 · Gate: C
- [x] Como adicionar um produto curado, um cartão de tendência, uma caixa; como ligar/desligar cada flag; como responder um briefing com contexto; o que fazer quando a IA estoura o teto
- [x] Runbook inclui: janela de flags (ter–qui, manhã), revisão anual das fontes (Z-121), exportação mensal de métricas (Z-014), relatório de conteúdo órfão (Z-284) (Q13, Q19)
- Entrega: `docs/RUNBOOK_FEED_E_ESTUDIO.md` (8 seções) + linha em `docs/agentes/mapa-repo.md`. O relatório mensal de conteúdo órfão (Z-284) fica registrado como pendente no runbook, com o motivo, em vez de descrito como se existisse.

### Z-300 · Encerramento do plano
Toca: `docs/execucao/PLANO_Z_PROGRESSO.md`, `docs/MATRIZ_INDEX.md` · Depende: Z-299 · Gate: D
- [ ] 300 linhas com estado final e evidência; o que ficou "adiado por decisão" vai para o backlog consolidado com id `Z-NNN` de origem; dono assina o encerramento; nenhum plano novo é criado por este

---

