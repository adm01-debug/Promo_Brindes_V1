## 6. Lotes e branches (uma PR por lote; cobre as 300 etapas)

Regras de paralelismo: lotes que tocam arquivos compartilhados (`src/App.tsx`, `src/components/Layout.tsx`, `vercel.json`, `shared/pageMeta.ts`, `src/lib/analytics.ts`, `package.json`) rodam **um de cada vez**; por isso todos os eventos entram de uma vez em Z-008 e as rotas novas são registradas no lote que as cria. Lotes de conteúdo (`content/`) e de pesquisa (mockups, testes com analistas) correm em paralelo com qualquer lote de código. Dois agentes ao mesmo tempo só em lotes sem arquivo em comum; a lista de PRs abertas (regra 3) é a trava.

| Lote | Etapas | Branch | Merge |
| --- | --- | --- | --- |
| L0 | Z-001..Z-010, Z-012..Z-014, Z-019 (Z-020 e Z-027 saíram deste lote: ver L12b) | `claude/chore-fundacao-plano-z-<AAMMDD-HHMM>` | agente |
| L0b | Z-015..Z-018, Z-030 (linha de base e relatório; sem código) | `claude/chore-linha-de-base-…` | agente |
| L1 | Z-011, Z-027, Z-028, Z-029 | `claude/infra-css-tailwind-prefixado-…` | agente (CSP com nota de segurança) |
| L1b | Z-020 (só com ZD-04) | `claude/infra-clarity-…` | agente, após ZD-04 |
| L2 | Z-021..Z-026 | `claude/feat-geo-html-servidor-…` | agente (Z-024/Z-025 podem ficar bloqueadas) |
| L3 | Z-031..Z-050 (PNGs + registro; pesquisa) | `claude/chore-mockups-fase0-…` | agente após aprovação escrita (ZD-12) |
| L4 | Z-051..Z-059 | `claude/feat-feed-casca-…` | agente |
| L5 | Z-060..Z-066 | `claude/feat-catalogo-continuo-…` | agente |
| L6 | Z-067..Z-075 | `claude/feat-video-blurhash-ranking-…` | agente |
| L6b | Z-076..Z-085 | `claude/chore-feed-qualidade-…` | agente; Z-085 só após Z-016 e Z-144 |
| L7 | Z-086..Z-098 | `claude/feat-quiz-cartao-…` | agente |
| L7b | Z-099..Z-102, Z-110 | `claude/chore-quiz-testes-…` | agente |
| L8 | Z-103..Z-109 | `claude/feat-navegacao-erros-progresso-…` | agente (mockup aprovado) |
| L9 | Z-111..Z-120 | `claude/feat-swipe-…` | agente |
| L10 | Z-121..Z-131 | `claude/feat-indice-uso-duelo-…` | agente |
| L10b | Z-132..Z-135 | `claude/chore-swipe-testes-…` | agente |
| L11 | Z-136..Z-141 | `claude/feat-camada-conteudo-…` | agente |
| L11b | Z-142..Z-144, Z-150, Z-163, Z-164, Z-166, Z-282, Z-284 (conteúdo; PRs `claude/chore-conteudo-lote-N-…`) | — | marketing revisa; agente mergeia |
| L12 | Z-145..Z-147, Z-149, Z-151, Z-152, Z-159, Z-160, Z-162, Z-165, Z-167..Z-170 | `claude/feat-camadas-produto-…` | agente |
| L12b | Z-148, Z-153..Z-158, Z-161, **Z-020, Z-027** (views no BD Gold, preço, prazo, cases, pack do produto) | `claude/feat-preco-prazo-pack-…` | agente (ZD-03/ZD-09 respondidas em 02/12; views criadas pelo agente) |
| L13 | Z-171..Z-186 | `claude/feat-kit-caixa-abertura-…` | agente |
| L14 | Z-187..Z-203 | `claude/feat-revista-…` | agente |
| L14b | Z-204, Z-205 | `claude/feat-revista-importacao-v4-…` | agente, após ZD-10 |
| L15 | Z-206..Z-214, Z-219..Z-235 | `claude/feat-aprovacao-conversa-calendario-…` | agente (Z-220/Z-221/Z-222 podem ficar bloqueadas por D4/D7/D12) |
| L16 | Z-239, Z-254 | `claude/infra-ddl-estudio-…` | agente (ZD-07: dono autorizou merge com CI verde; Z-254 continua com o dono) |
| L16b | Z-215..Z-218 (só com ZD-08; Z-216 é DDL) | `claude/infra-ddl-aprovacao-…` | **dono** |
| L17 | Z-236..Z-238, Z-240..Z-253, Z-255..Z-265 | `claude/feat-estudio-marca-…` | agente, após L16 |
| L18 | Z-266..Z-280 | `claude/feat-ideias-ia-…` | agente, após ZD-02 |
| L19 | Z-281, Z-283, Z-285..Z-292 | `claude/feat-tendencias-presente-…` | agente |
| L20 | Z-293..Z-300 | `claude/chore-encerramento-plano-z-…` | dono assina |

---

## 7. Simulação de cenários (revisão de 02/12/2026, antes de qualquer execução)

### 7.1 Caminho crítico e estimativa

Premissas: um agente executando lotes em sequência; dono responde ZD em até 1 dia útil quando não há custo; conteúdo gravado por uma pessoa em meio período. Estimativas são de esforço de agente e podem errar; servem para ordenar, não para prometer data.

| Semana | O que anda | O que trava se o dono não responder |
| --- | --- | --- |
| 1 | L0, L2, início da linha de base (14 dias), guia de voz, mockups Z-033..Z-048 produzidos | ZD-01 e ZD-05 (L1), ZD-11 (lista dos 40, quem grava) |
| 2 | Rodada de aprovação dos mockups (ZD-12, 5 dias úteis), L1, L11, roteiro e pipeline de mídia | sem ZD-12 nada visual começa |
| 3–4 | L4, L5, L6 (feed), lote 1 de conteúdo (10 produtos), linha de base fecha | sem lote 1 o feed não liga (Z-085) |
| 5 | L6b (feed liga), L7 (quiz), L8 | — |
| 6 | L7b, L9, L10 (swipe, índice, duelo), lote 2 de conteúdo | ZD-03/ZD-09 (preço, técnicas, prazo) já deveriam estar respondidas |
| 7–8 | L12, L13 (kit), L14 (revista), lote 3 de conteúdo | ZD-01 (Tailwind) é pré-requisito da revista e da caixa |
| 9 | L15 (aprovação, conversa, calendário), L16 aberta para o dono | ZD-07 (DDL) trava o estúdio inteiro |
| 10–11 | L17 (estúdio), L18 (IA) | ZD-02 (provedor e teto), ZD-06 (OAuth) |
| 12 | L19 (tendências, presente), L12b (preço/prazo quando as views existirem) | ZD-09, ZD-10 |
| 13–16 | 30 dias com tudo ligado, L20 | — |

Com dois agentes em lotes sem arquivo em comum (ex.: um no feed, outro na camada de conteúdo), o build cai para cerca de 9 semanas. O conteúdo (40 produtos) é o item mais provável de atrasar: 30 minutos por produto é otimista com dois takes e edição; contar 1 hora.

### 7.2 Cenários e o que o plano faz em cada um

| # | Cenário | Efeito | Resposta prevista no plano |
| --- | --- | --- | --- |
| S1 | Dono responde todas as ZD na semana 1 | Cronograma de 7.1 | — |
| S2 | ZD-09 e ZD-03 (BD Gold) não saem | Sem técnicas por produto, sem prazo por SKU, sem preço, sem prova social por setor, sem áreas de impressão do banco | Técnicas e áreas entram por `content/` (Z-149 fallback, Z-162 manual); prazo por categoria com D13; preço fica fora (Z-153..Z-157 adiadas); Z-288/Z-289 bloqueadas. O resto do plano segue |
| S3 | Mockup da home-feed (Z-033) reprovado | Bloco C inteiro bloqueado | ZD-12 (02/12): o dono quer todos de uma vez, numa rodada; Z-033 vai no mesmo pacote, mas com variante B obrigatória, para a objeção ter saída na própria rodada; reprovação de um mockup só bloqueia a experiência dele (Z-050) |
| S4 | Conteúdo atrasa (lote 1 passa de 3 semanas) | Feed não liga (Z-085) | Cortar o lote 1 para 10 produtos com take 1 (catálogo) e foto na mão, sem take 2 e sem texturas; ligar o feed; completar depois |
| S5 | Vercel no plano Hobby | Sem eventos custom; coleta pausa em 50 mil eventos/mês; toda a medição do plano cai para page views | Z-008 confirma o plano antes do bloco C; se Hobby, o dono decide o upgrade (ZD-13) ou o plano mede só por page views e briefings |
| S6 | Promo Gifts V4 muda ou retira SKUs dos 40 | Conteúdo órfão | Validador avisa e não quebra o build (Z-137); camada some em runtime (Z-141); relatório semanal lista órfãos |
| S7 | Preview do WhatsApp não aparece | Compartilhamento perde o efeito | Toda rota nova tem rewrite para `api/site-page` com OG dinâmico (Gate C); teste manual com captura em Z-093, Z-191, Z-212, Z-290 |
| S8 | Dois agentes no mesmo arquivo | PR sobrescreve a outra | Regras de paralelismo da seção 6; eventos todos em Z-008; lista de PRs abertas antes de cada lote |
| S9 | CSP quebra vídeo ou fonte em produção | Feed sem vídeo, revista sem fonte | Smoke de deploy confere cabeçalhos (Z-011); rollback = reverter a PR; flags desligam a experiência sem deploy de código |
| S10 | IA responde preço, prazo ou elogio | Promessa que a operação não cumpre | Números vêm do código, não do modelo (Z-267); guard em runtime (Z-269); testes adversários (Z-277); teto diário (Z-275) |
| S11 | Orçamento de performance estoura com Tailwind ou revista | CI vermelha | CSS do vendor só nas rotas novas (Z-027); limites por chunk (Z-028); home medida separadamente |
| S12 | Logo guardado sem consentimento | Violação de LGPD | Consentimento desmarcado por padrão (Z-194, Z-240); apagamento cobre tudo (Z-253); teste e2e do consentimento |
| S13 | Analista de teste não aparece (Z-031) | Testes de voz e de tela atrasam | Mockups não dependem do recrutamento (Z-033 depende de Z-010); testes com analistas ajustam depois, não antes |
| S14 | Seleção compartilhada expira e a revista some | Link morto na mão do chefe | Tela avisa a validade (Z-189); conta guarda cópia própria (Z-249); recomendação de criar conta ao compartilhar revista |

### 7.3 Decisão adicional encontrada na simulação

| ZD | Decisão | Minha recomendação | Destrava |
| --- | --- | --- | --- |
| ZD-13 | Plano da Vercel: se for Hobby, subir para Pro para ter eventos custom e não pausar a coleta (custo por assento + US$ 0,03 por mil eventos) | Confirmar o plano no painel antes do bloco C; subir só se for Hobby | A (Z-008), toda a medição |

---

## 8. Registro da revisão de 02/12/2026 (o que mudou em relação à primeira versão)

1. Referências cruzadas corrigidas: eventos (Z-008, não Z-014..Z-018), cores do logo (Z-242), lembrete por WhatsApp (Z-226), Reels (Z-285..Z-286), consentimento do logo (Z-194), "descrever o que procuro" (Z-270).
2. Flags `VITE_*` são de build: toda etapa que "liga a flag" passou a dizer "variável + redeploy"; o plano não promete mais "sem deploy".
3. Toda rota nova exige rewrite em `vercel.json`, `shared/pageMeta.ts` e decisão de `noindex` (o catch-all mandaria para 404 e o WhatsApp não veria o OG).
4. Assinatura de tokens sai do navegador: `api/campaign-token.ts` assina; `api/og-card.ts` só aceita token assinado.
5. "Continuar em outro aparelho" reaproveita a seleção compartilhada em vez de link assinado de 60 itens.
6. Validador de conteúdo: SKU ausente é aviso, não erro de build (o catálogo está em ajuste).
7. Canvas do mockup: fotos pelo proxy com CORS, senão o canvas fica "tainted" e não salva.
8. `customer_occasion_favorites` não guarda data própria: calendário da empresa vai para `customer_moments` no lote ZD-07.
9. Quiz reaproveita `budgetScope`/`budgetRange`/`eventDate` que o briefing já tem; contexto vai em `contact.notes` (máximo 800 caracteres) em formato compacto.
10. `LIMITS` do verificador de persuasão vai para `shared/persuasionLimits.ts`, porque o script só varre `src/` e `content/`/`api/` precisam das mesmas regras.
11. Vercel Analytics cobra por evento e não tem evento custom no Hobby: amostragem de `feed_item_view`, `session_start` uma vez por sessão, origem de link por evento próprio (o painel de UTM é add-on), ZD-13.
12. Mockups não dependem mais do recrutamento de analistas; o da home-feed é apresentado primeiro e sozinho.
13. O feed só liga com a linha de base fechada (Z-016) e com o lote 1 de conteúdo no ar (Z-144).
14. `approval_events` saiu do lote ZD-07 (só existe com ZD-08); página do presente devolve só itens, nome e mensagem (nunca motivos ou verba de quem comprou).
15. Tabela de lotes passou a cobrir as 300 etapas, com regras de paralelismo entre agentes.

**Revisão 2 (mesmo dia):** 294 cenários do dia a dia simulados (`07-cenarios-dia-a-dia.md`); 66 viraram ajuste em etapas existentes. Os mais importantes: SVG de logo rasterizado antes de guardar (XSS), logo anônimo fora do `localStorage` (cota de 5 MB), lista de termos bloqueados para texto que vira imagem pública (cartão, capa, presente), modo escuro e paisagem no feed, fallback de `dvh` em navegadores antigos, "desfazer" e zero-salvas no swipe, nome do resultado editável, filtro por quantidade mínima, hash da foto na área do logo, termo de uso de imagem para quem aparece no vídeo, limites por conta no estúdio, 404 amigável em token inválido, CTA "monte a sua" em toda página recebida por link, marcação de lote "em execução" para dois agentes não colidirem.

**Revisão 3 (03/12/2026):** 195 cenários da rodada 2 (`08-cenarios-rodada-2.md`), com ângulos que a primeira não cobriu; 51 viraram ajuste em etapas existentes, mais 6 riscos com mitigação. Três premissas conferidas no repo entraram no texto: a seleção compartilhada é instantâneo (Z-176), `MAX_QUOTE_ITEMS` é ignorado em silêncio pelo reducer (Z-054) e a spec de paisagem precisa ficar em `e2e/viewports.spec.ts` (Z-051). Os mais importantes: token do presente cifrado, não só assinado (o recebedor não pode chegar à seleção inteira, Z-290); capa da campanha e motivos viajam num token assinado `?c=` porque o contrato da seleção não tem campos livres (Z-098/Z-207); logo em página pública só com conta, consentimento, link de denúncia e revogação pelo operador (Z-194); Clarity só com banner de consentimento ou fora (Z-020/ZD-04); comparação de métricas por taxa com nota de sazonalidade, exportação mensal porque o Hobby guarda 1 mês (Z-014); os 10 primeiros itens do feed vêm do build, não do BD Gold (Z-056); proxy de vídeo com checagem de origem (Z-068); satori só com flex (Z-092); DeepSeek com `json_object` + Zod + 2 tentativas atrás de um adaptador de provedor (Z-267); migration de apagamento só depois das PRs #353/#357 (Z-239); janela de flags ter–qui de manhã (Z-007); `browserslist`, `color-scheme`, safe-area, `forced-colors` e matriz de viewports no feed (Z-051/Z-053/Z-076/Z-077); "juntar com a minha seleção" ao abrir um link (Z-098/Z-214); até 5 marcas por conta para agências (Z-243). Contagem de etapas inalterada: 300.

**Revisão 4 (02/12/2026, noite):** as 13 decisões ZD foram respondidas pelo dono (seção 2.1). Quatro divergem da recomendação e mudaram o plano: ZD-01 = reescrever as telas no padrão do site (fim de `src/vendor/pg4` e do Tailwind; V4 só como lógica em `src/lib/pg4/`; lotes G/E/H/I ~50 % mais longos); ZD-02 = IA pelo Fator X V2 (`widget-proxy/chat` com `x-api-key`; pré-requisitos no Fator X listados em Z-029 — hoje ele tem 1 agente em rascunho, 0 chaves e 0 orçamento); ZD-07 = DDL do estúdio mergeada pelo agente com CI verde; ZD-09 = agente cria as views direto no BD Gold (Gate G reescrito; Z-148/Z-153/Z-158 viram execução com migration espelho no repo do V4). ZD-04 = não gravar sessões (Z-020 cancelada); ZD-12 = mockups numa rodada só. Pedido novo do dono entrou nos dois números vagos sem mudar a contagem: **pack do produto** — Z-020 (baixar: PDF de 1 página, peça comercial com foto da cor escolhida, ficha, gravação, prazo, QR, logo) e Z-027 (mandar o mesmo pack no WhatsApp/Instagram por `navigator.share`), ambas no lote L12b. Fatos fixados por ZD-11: SLA 4 h úteis, domínio `promobrindes.com.br`, sem prazo genérico (D13 descartada), cases anônimos até autorização, lista dos 40 a receber do dono.

**Revisão 5 (02/12/2026):** revisão como especialista em geração Z (`09-revisao-genz.md`, seção 11): 24 achados, 22 viraram ajuste em etapa. Os que mais mudam o resultado: glossário interno → visível com validador (`briefing` → "pedido", "orçamento oficial" → "Pedir preço"/"Fechar com a Promo"), legenda queimada no vídeo, take de bastidores por técnica e tipo de item `bastidores`, toque duplo para guardar e toque longo para prévia, fim do feed honesto em vez de rolagem infinita, carrossel pronto para Instagram, campo "como prefere a resposta" no pedido (ligar sem pedido proibido), nota do Google lida por script, testes só com analistas de 22 a 30 anos, proibição de foto de banco de imagens como regra de domínio. ZD-14 (login por WhatsApp) aberta para depois. Contagem: 300 etapas.

## Anexo A — Esquema de `content/produtos/<SKU>.json`

```json
{
  "sku": "02469",
  "atualizadoEm": "2026-12-15",
  "seo": { "titulo": "", "descricao": "" },
  "videoUso": { "mp4": "produtos/02469/uso.mp4", "poster": "produtos/02469/uso.jpg", "legenda": "Abre com uma mão, cabe no bolso da mochila", "duracaoS": 7 },
  "tamanhoNaMao": { "foto": "produtos/02469/mao.jpg", "blurhash": "" },
  "texturas": [ { "foto": "produtos/02469/tex1.jpg", "alt": "Capa de PU com grão fino", "blurhash": "" } ],
  "tecnicas": [ { "id": "laser", "amostra": "tecnicas/laser-pu.jpg", "serveParaLogoPequeno": true } ],
  "vidaDoBrinde": { "resumo": "Vai para a mesa no primeiro dia e fica.", "umDia": "", "umaSemana": "", "umMes": "" },
  "indiceDeUso": { "valor": 4, "fonte": "asi" },
  "combinaCom": [ "02470", "03112" ],
  "naVidaReal": [ { "foto": "", "legenda": "", "autorizacao": { "arquivo": "", "data": "" } } ],
  "areaLogo": { "x": 32, "y": 40, "w": 36, "h": 12, "rotacao": 0, "superficie": "plana" },
  "giro360": null,
  "fontes": [ { "afirmacao": "indiceDeUso", "url": "", "data": "" } ]
}
```

Regras do verificador: todo campo é opcional menos `sku` e `atualizadoEm`; caminho de mídia relativo ao proxy; `indiceDeUso.valor` só com `fonte`; `naVidaReal[]` só com `autorizacao` preenchida; `areaLogo` em porcentagem da foto principal.

## Anexo B — Esquema de `content/tendencias/<data>-<slug>.json`

```json
{
  "titulo": "O leque virou estrela do festival",
  "oQueEstaAcontecendo": "",
  "porQueImportaParaUmaCampanha": "",
  "fonte": { "url": "", "nome": "", "data": "" },
  "skus": [ "" ],
  "categoria": "",
  "midia": { "mp4": "", "poster": "", "legenda": "" },
  "publicadoEm": "2026-12-15",
  "expiraEm": "2027-02-13"
}
```

## Anexo C — Eventos de funil adicionados (propriedades em faixas, sem texto livre)

`feed_item_view`, `feed_item_save`, `feed_item_share`, `quiz_start`, `quiz_step`, `quiz_finish`, `quiz_share`, `quiz_to_catalog`, `quiz_to_ideas`, `swipe_start`, `swipe_card`, `swipe_finish`, `swipe_share`, `duel_open`, `duel_decide`, `product_video_play`, `kit_template_pick`, `kit_box_pick`, `kit_open_box`, `kit_ai_request`, `kit_share`, `magazine_create`, `magazine_open`, `magazine_share`, `magazine_print`, `approval_open`, `approval_marked`, `approval_present`, `contact_whatsapp_prefilled`, `calendar_ics`, `calendar_whatsapp`, `account_prompt_shown`, `account_prompt_accepted`, `brandkit_create`, `mockup_create`, `mockup_save`, `kit_save`, `magazine_save`, `idea_request`, `idea_result`, `idea_combine`, `idea_to_briefing`, `idea_to_contact`, `idea_error`, `trend_view`, `trend_save`, `present_page_open`, `share_landing`, `feed_classic_open`.

## Anexo D — Mapa V4 → site (resumo para o agente)

ZD-01 (02/12) = **reescrever**: onde a coluna "Como" diz "cópia + codemod", leia "lógica (hooks, dados, tipos, funções) copiada para `src/lib/pg4/`; componente reescrito em React + CSS BEM em `src/components/<área>/` a partir do mockup aprovado". Nenhum `.tsx` do V4 entra no site como está.

| Arquivo no V4 | Destino no site | Como |
| --- | --- | --- |
| `src/pages/magazine/components/templates/*` (4 modelos), `MagazinePageRenderer.tsx`, `pagination.ts`, `printReadiness.ts`, `magazine.css` | `src/lib/pg4/magazine/` (dados dos modelos, paginação, prontidão) + `src/components/magazine/` (telas novas) | lógica copiada; telas reescritas; sem preço |
| `src/pages/magazine/hooks/*` | `src/lib/pg4/magazine/reader/` | cópia (lógica pura) |
| `src/components/presentation/PresentationMode.tsx`, `hooks/usePresentationMode.ts` | `src/lib/pg4/presentation/` (hook) + `src/components/presentation/` | hook copiado; tela reescrita |
| `src/components/kit-builder/{KitIsometricPreview,BoxSelector,BoxComparisonDialog,VolumeIndicator}.tsx`, `kitMockupDimensions.ts` | `src/lib/pg4/kit/` (dimensões, cálculo de volume) + `src/components/kit/` | lógica copiada; telas reescritas |
| `src/components/compare/{ComparisonDuelView,ComparisonMobileView,ComparisonHighlights,ComparisonScoreCard}.tsx` | `src/lib/pg4/compare/` (pontuação, destaques) + `src/components/compare/` | lógica copiada sem preço/fornecedor; telas reescritas |
| `src/components/personalization/{TechniqueSelector,TechniqueSLACard}.tsx`, `mockup/TechniqueTooltip.tsx` | `src/lib/pg4/techniques/` (regras) + `src/components/product/` | lógica copiada; telas reescritas |
| `src/components/search/{SmartSearchInput.tsx,useQuickSuggestions.ts,searchCache.ts}` | `src/lib/pg4/search/` (hook e cache) + `src/components/search/` | hook e cache copiados; campo reescrito |
| `src/components/pricing/{QuantityPriceCalculator.tsx,calculator/QuantityComparisonTable.tsx}` | `src/lib/pg4/pricing/` | só com ZD-03 |
| `supabase/functions/kit-ai-builder/index.ts`, `kit-identity-suggest/index.ts` | `api/kit-ai.ts` | prompt + Zod reescritos para Node/Vercel |
| `supabase/functions/expert-chat/index.ts` (expansão e tool-calling), `mockup-assistant/index.ts` (persona) | `api/ideas.ts`, `api/_lib/ideasPrompt.ts` | lógica portada, persona nova |
| `supabase/functions/generate-mockup/index.ts` (composição), `limits.ts` | `src/lib/mockup/compose.ts` | reescrito para canvas do navegador |
| `supabase/functions/rate-limit-check/index.ts` + RPC `check_edge_rate_limit` | `api/_lib/rateLimit.ts` + RPC `check_site_rate_limit` (migration do site) | portado |
| `supabase/functions/word-magic/index.ts` | `scripts/content/draft-product-life.mjs` | roda local, prompt novo |
| `supabase/functions/generate-product-seo/index.ts` | `scripts/generate-product-seo.mjs` | roda local |
| `supabase/functions/generate-blurhashes/index.ts` | `scripts/generate-blurhashes.mjs` | roda local |
| `supabase/functions/cnpj-lookup/index.ts` | `api/cnpj.ts` | portado com limite |
| `supabase/functions/commemorative-dates/index.ts` | `content/datas/<ano>.json` | exportação anual |
| `supabase/functions/magazine-public-view`, `magazine-import-local`, RPCs `magazine_*_v2` | pedido ZD-10 ao dono do Promo Gifts | não copiado |
| `src/components/{favorites,collections}/*EmptyStateSmart.tsx`, `favorites/ItemNoteEditor.tsx`, `effects/*` | padrões, não cópia | reescritos no CSS do site |
