# Auditoria de órfãos em `src/` — 17/12/2026

Varredura completa de `src/` em busca de módulo criado ou extraído que nada consome (o padrão "o módulo existe e nada o importa"). Commit auditado: `4a8e6cc` (`origin/main` em 17/12/2026).

## 1. Comandos e números

```
# grafo de imports a partir de src/main.tsx (parser estrito: import/export ... from,
# import sem binding, import() dinamico, vi.mock, import.meta.glob; resolve extensao e index.*)
node orfaos-src.mjs   # o anexo A traz o arquivo

# exports e arquivos sem consumidor
npx knip@latest --no-progress --include files,exports,types,duplicates --reporter json
```

| Medida | Valor |
| --- | --- |
| Arquivos em `src/` | 509 |
| Arquivos `.ts`/`.tsx` | 484 |
| Arquivos de teste (`*.test.ts(x)` + `src/test/setup.ts`) | 218 |
| Código não-teste | 266 |
| Alcançáveis a partir de `src/main.tsx` | 263 |
| **Órfãos de arquivo** | **3** |
| **Exports sem consumidor** | **127** |

Por categoria (exports sem consumidor): **B** 3 · **C** 8 · **D** 116. Os 3 órfãos de arquivo são todos **D**.

Por pasta: `src/lib` 92 · `src/components/feed` 10 · `src` 6 · `src/components/gesture` 4 · `src/components/brand` 2 · `src/components/product` 2 · `src/lib/mockup` 2 · `src/pages` 2 · `src/components` 1 · `src/components/ideas` 1 · `src/components/kit` 1 · `src/components/swipe` 1 · `src/context` 1 · `src/lib/image` 1 · `src/lib/pg4/magazine` 1.

## 2. Critérios

- **ÓRFÃO DE ARQUIVO** — arquivo de `src/` com export, inalcançável a partir de `src/main.tsx` (inclui ilha e arquivo usado só por teste). Não há barrel `index.*` em `src/`, então não houve re-export a descontar.
- **EXPORT SEM CONSUMIDOR** — símbolo exportado que nenhum outro módulo importa. É o padrão desta auditoria: o módulo existe, o símbolo existe, e nada o consome.
- **A** feature perdida · **B** duplicata/substituído · **C** morto · **D** intencional.

## 3. Órfãos de arquivo

| Arquivo | Categoria | Evidência | Destino |
| --- | --- | --- | --- |
| `src/lib/searchRelevance.ts` | D | Corpus de julgamentos de relevância; o próprio arquivo diz "baseline editorial versionada para impedir regressões" (`src/lib/searchRelevance.ts:11-15`). Importado só por `src/lib/searchRelevance.test.ts:1`. | Sem destino — é guarda de regressão, não tela |
| `src/types/qrcode-core.d.ts` | D | Declaração de tipo ambiente para `qrcode` (sem `@types`); o TypeScript a carrega pelo `include` de `tsconfig.app.json:24`, não por import. | Sem destino |
| `src/vite-env.d.ts` | D | Tipos do cliente Vite, carregados pelo `include` do tsconfig. | Sem destino |

## 4. Exports sem consumidor (todos)

| Arquivo:linha | Símbolo | Categoria | Evidência | Destino |
| --- | --- | --- | --- | --- |
| `src/lib/navigation.ts:48` | `navItems` | B | copia local viva em src/components/Layout.tsx:26; este export nao e consumido | LIGADO — PR #700 |
| `src/lib/productPackDownload.ts:9` | `colorSlug` | B | copia local viva em src/components/product/ShareProductSheet.tsx:27; este export nao e consumido | NÃO LIGAR — `productPackDownload` só entra por `import()` (`DownloadPackButton.tsx:17`, `DownloadPackLink.tsx:33`) para o motor do pack não pesar na ficha (`productPackDownload.ts:4-7`); importá-lo estaticamente levaria o módulo para o chunk da ficha de produto |
| `src/lib/scrollBehavior.ts:3` | `prefersReducedMotion` | B | copia local viva em src/components/feed/useFeedPosition.ts:44; este export nao e consumido | LIGADO — PR #700 |
| `src/lib/catalogRanking.ts:144` | `compareCatalogCursor` | C | nenhuma referencia em src/api/shared, nem em teste | Sem destino — C, nada a ligar |
| `src/lib/catalogTransport.ts:7` | `setActiveProductResource` | C | nenhuma referencia em src/api/shared, nem em teste | Sem destino — C, nada a ligar |
| `src/lib/catalogTransport.ts:8` | `isPublicProductResource` | C | nenhuma referencia em src/api/shared, nem em teste | Sem destino — C: o helper é superfície para outro módulo, e nenhum chegou |
| `src/lib/ics.ts:101` | `icsFileName` | C | nenhuma referencia em src/api/shared, nem em teste | EM PR ABERTA #698 (`src/pages/CommemorativeDatesPage.tsx`) |
| `src/lib/image/whiteToAlpha.ts:100` | `whiteToAlphaFromUrl` | C | nenhuma referencia em src/api/shared, nem em teste | Sem destino — C, nada a ligar |
| `src/lib/kitDraft.ts:159` | `markKitDraftNoticeSeen` | C | nenhuma referencia em src/api/shared, nem em teste | EM PR ABERTA #698 (`src/pages/KitBuilderPage.tsx`) |
| `src/lib/kitDraft.ts:168` | `hasSeenKitDraftNotice` | C | nenhuma referencia em src/api/shared, nem em teste | EM PR ABERTA #698 (`src/pages/KitBuilderPage.tsx`) |
| `src/lib/useCatalogPageState.ts:82` | `catalogOriginParam` | C | nenhuma referencia em src/api/shared, nem em teste | Sem destino — C, nada a ligar |
| `src/components/brand/BrandKitAccount.tsx:241` | `default` | D | lido so pelo teste (src/components/MobileHomeGate.test.tsx:19) | Sem destino — D, mantido |
| `src/components/brand/BrandKitCard.tsx:185` | `default` | D | lido so pelo teste (src/components/MobileHomeGate.test.tsx:19) | Sem destino — D, mantido |
| `src/components/Breadcrumbs.tsx:12` | `BreadcrumbItem` (tipo) | D | uso interno no proprio modulo (src/components/Breadcrumbs.tsx:19); so o `export` sobra | Sem destino — D, mantido |
| `src/components/feed/feedItems.ts:21` | `FeedQuestionItem` (tipo) | D | uso interno no proprio modulo (src/components/feed/feedItems.ts:140); so o `export` sobra | Sem destino — D, mantido |
| `src/components/feed/feedItems.ts:30` | `FeedProductItem` (tipo) | D | uso interno no proprio modulo (src/components/feed/feedItems.ts:136); so o `export` sobra | Sem destino — D, mantido |
| `src/components/feed/feedItems.ts:73` | `FeedTrendItem` (tipo) | D | uso interno no proprio modulo (src/components/feed/feedItems.ts:139); so o `export` sobra | Sem destino — D, mantido |
| `src/components/feed/feedItems.ts:86` | `FeedBehindTheScenesItem` (tipo) | D | uso interno no proprio modulo (src/components/feed/feedItems.ts:141); so o `export` sobra | Sem destino — D, mantido |
| `src/components/feed/feedItems.ts:97` | `FeedAccountItem` (tipo) | D | uso interno no proprio modulo (src/components/feed/feedItems.ts:142); so o `export` sobra | Sem destino — D, mantido |
| `src/components/feed/feedItems.ts:107` | `FeedDeadlineItem` (tipo) | D | uso interno no proprio modulo (src/components/feed/feedItems.ts:144); so o `export` sobra | Sem destino — D, mantido |
| `src/components/feed/feedItems.ts:126` | `FeedClosingItem` (tipo) | D | uso interno no proprio modulo (src/components/feed/feedItems.ts:143); so o `export` sobra | Sem destino — D, mantido |
| `src/components/feed/FilterChips.tsx:3` | `FilterChip` (tipo) | D | uso interno no proprio modulo (src/components/feed/FilterChips.tsx:11); so o `export` sobra | Sem destino — D, mantido |
| `src/components/feed/useFeedPosition.ts:9` | `FEED_OVERSCAN` | D | uso interno no proprio modulo (src/components/feed/useFeedPosition.ts:131); so o `export` sobra | Sem destino — D, mantido |
| `src/components/feed/useFeedPosition.ts:11` | `FeedWindow` (tipo) | D | uso interno no proprio modulo (src/components/feed/useFeedPosition.ts:22); so o `export` sobra | Sem destino — D, mantido |
| `src/components/gesture/useSwipeCard.ts:13` | `SWIPE_COMMIT_RATIO` | D | uso interno no proprio modulo (src/components/gesture/useSwipeCard.ts:51); so o `export` sobra | Sem destino — D, mantido |
| `src/components/gesture/useSwipeCard.ts:17` | `SWIPE_VELOCITY` | D | uso interno no proprio modulo (src/components/gesture/useSwipeCard.ts:102); so o `export` sobra | Sem destino — D, mantido |
| `src/components/gesture/useSwipeCard.ts:20` | `SwipeCardPoint` (tipo) | D | uso interno no proprio modulo (src/components/gesture/useSwipeCard.ts:37); so o `export` sobra | Sem destino — D, mantido |
| `src/components/gesture/useSwipeCard.ts:28` | `SwipeCardFrame` (tipo) | D | uso interno no proprio modulo (src/components/gesture/useSwipeCard.ts:38); so o `export` sobra | Sem destino — D, mantido |
| `src/components/ideas/VoiceInput.tsx:34` | `voiceInputSupported` | D | uso interno no proprio modulo (src/components/ideas/VoiceInput.tsx:46); so o `export` sobra | Sem destino — D, mantido |
| `src/components/kit/PresentQr.tsx:11` | `PRESENT_QR_ERROR_CORRECTION_LEVEL` | D | uso interno no proprio modulo (src/components/kit/PresentQr.tsx:14); so o `export` sobra | Sem destino — D, mantido |
| `src/components/product/ShareProductSheet.tsx:84` | `ShareProductSheetProps` (tipo) | D | uso interno no proprio modulo (src/components/product/ShareProductSheet.tsx:93); so o `export` sobra | Sem destino — D, mantido |
| `src/components/product/ShareProductSheet.tsx:93` | `ShareProductSheet` | D | uso interno no proprio modulo (src/components/product/ShareProductSheet.tsx:249); so o `export` sobra | Sem destino — D, mantido |
| `src/components/swipe/SwipeCard.tsx:6` | `SwipeCardLayer` (tipo) | D | uso interno no proprio modulo (src/components/swipe/SwipeCard.tsx:13); so o `export` sobra | Sem destino — D, mantido |
| `src/context/QuoteCartContext.tsx:20` | `NOTICE_MIN_DURATION_MS` | D | uso interno no proprio modulo (src/context/QuoteCartContext.tsx:85); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/analytics.ts:13` | `OverlayName` (tipo) | D | uso interno no proprio modulo (src/lib/analytics.ts:128); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/analytics.ts:20` | `LoadFailureReason` (tipo) | D | uso interno no proprio modulo (src/lib/analytics.ts:130); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/analytics.ts:28` | `EditorialSource` (tipo) | D | uso interno no proprio modulo (src/lib/analytics.ts:67); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/analytics.ts:31` | `CatalogFilterChangeScope` (tipo) | D | uso interno no proprio modulo (src/lib/analytics.ts:132); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/analytics.ts:45` | `ExperienceSurface` (tipo) | D | uso interno no proprio modulo (src/lib/analytics.ts:186); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/analytics.ts:49` | `SwipeCardDirection` (tipo) | D | uso interno no proprio modulo (src/lib/analytics.ts:162); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/analytics.ts:51` | `MagazineOpenOrigin` (tipo) | D | uso interno no proprio modulo (src/lib/analytics.ts:177); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/analytics.ts:53` | `TechniqueGroup` (tipo) | D | uso interno no proprio modulo (src/lib/analytics.ts:189); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/analytics.ts:57` | `ProductShareFormat` (tipo) | D | uso interno no proprio modulo (src/lib/analytics.ts:200); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/analytics.ts:439` | `FEED_VIEW_SESSION_RATE` | D | uso interno no proprio modulo (src/lib/analytics.ts:447); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/atendimento.ts:17` | `GOOGLE_RATING_MIN_COUNT` | D | uso interno no proprio modulo (src/lib/atendimento.ts:91); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/brandKits.ts:9` | `BRAND_KIT_NAME_MAX` | D | uso interno no proprio modulo (src/lib/brandKits.ts:90); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/brandKits.ts:11` | `BrandKitColors` (tipo) | D | uso interno no proprio modulo (src/lib/brandKits.ts:21); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/brandKits.ts:78` | `colorsFromDraft` | D | uso interno no proprio modulo (src/lib/brandKits.ts:127); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/briefingAssets.ts:8` | `BRIEFING_ASSET_MIME_TYPES` | D | uso interno no proprio modulo (src/lib/briefingAssets.ts:39); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/campaignResult.ts:26` | `ResultName` (tipo) | D | uso interno no proprio modulo (src/lib/campaignResult.ts:71); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/catalogTransport.ts:6` | `activeProductResource` | D | uso interno no proprio modulo (src/lib/catalogTransport.ts:7); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/commemorativeDates.ts:13` | `OccasionIdea` (tipo) | D | uso interno no proprio modulo (src/lib/commemorativeDates.ts:29); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/commemorativeDates.ts:253` | `nthWeekdayOfMonth` | D | uso interno no proprio modulo (src/lib/commemorativeDates.ts:261); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/commemorativeDates.ts:354` | `LEAD_WEEKS_DISCLAIMER` | D | uso interno no proprio modulo (src/lib/commemorativeDates.ts:419); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/commemorativeDates.ts:405` | `WHATSAPP_REMINDER_MAX_DATES` | D | uso interno no proprio modulo (src/lib/commemorativeDates.ts:412); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/commercialBackofficeContract.ts:28` | `SiteQuoteListItem` (tipo) | D | uso interno no proprio modulo (src/lib/commercialBackofficeContract.ts:51); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/commercialBackofficeContract.ts:54` | `SiteQuoteItem` (tipo) | D | uso interno no proprio modulo (src/lib/commercialBackofficeContract.ts:123); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/commercialBackofficeContract.ts:69` | `SiteQuoteEvent` (tipo) | D | uso interno no proprio modulo (src/lib/commercialBackofficeContract.ts:124); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/commercialBackofficeContract.ts:89` | `SiteQuoteAdjustment` (tipo) | D | uso interno no proprio modulo (src/lib/commercialBackofficeContract.ts:126); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/commercialBackofficeContract.ts:97` | `SiteQuoteAuditEntry` (tipo) | D | uso interno no proprio modulo (src/lib/commercialBackofficeContract.ts:127); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/commercialBackofficeContract.ts:194` | `SiteNotificationExhaustedDelivery` (tipo) | D | uso interno no proprio modulo (src/lib/commercialBackofficeContract.ts:214); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/commercialBackofficeContract.ts:220` | `SITE_NOTIFICATION_SKIP_REASONS` | D | uso interno no proprio modulo (src/lib/commercialBackofficeContract.ts:228); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/commercialBackofficeContract.ts:228` | `SiteNotificationSkipReason` (tipo) | D | uso interno no proprio modulo (src/lib/commercialBackofficeContract.ts:233); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/commercialBackofficeContract.ts:464` | `parseSiteNotificationSkipReason` | D | uso interno no proprio modulo (src/lib/commercialBackofficeContract.ts:498); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/commercialSla.ts:9` | `FIRST_REPLY_WARNING_BUSINESS_HOURS` | D | uso interno no proprio modulo (src/lib/commercialSla.ts:44); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/commercialSla.ts:11` | `QueueWaitTone` (tipo) | D | uso interno no proprio modulo (src/lib/commercialSla.ts:15); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/contactBackofficeContract.ts:27` | `SiteContactChannel` (tipo) | D | uso interno no proprio modulo (src/lib/contactBackofficeContract.ts:35); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/contactBackofficeContract.ts:29` | `SiteContactListItem` (tipo) | D | uso interno no proprio modulo (src/lib/contactBackofficeContract.ts:46); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/customerAccount.ts:24` | `CustomerDataExport` (tipo) | D | uso interno no proprio modulo (src/lib/customerAccount.ts:230); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/customerAccount.ts:230` | `exportMyData` | D | uso interno no proprio modulo (src/lib/customerAccount.ts:239); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/customerQuoteContract.ts:10` | `CustomerQuoteSummary` (tipo) | D | uso interno no proprio modulo (src/lib/customerQuoteContract.ts:65); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/customerQuoteContract.ts:25` | `CustomerQuoteEvent` (tipo) | D | uso interno no proprio modulo (src/lib/customerQuoteContract.ts:60); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/duel.ts:10` | `DuelCriterionId` (tipo) | D | uso interno no proprio modulo (src/lib/duel.ts:20); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/duel.ts:19` | `DuelCriterion` (tipo) | D | uso interno no proprio modulo (src/lib/duel.ts:35); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/feedDeadline.ts:5` | `DEADLINE_HORIZON_DAYS` | D | uso interno no proprio modulo (src/lib/feedDeadline.ts:25); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/feedRanking.ts:22` | `FeedAffinitySignal` (tipo) | D | uso interno no proprio modulo (src/lib/feedRanking.ts:30); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/feedRanking.ts:54` | `feedAffinityIsEmpty` | D | uso interno no proprio modulo (src/lib/feedRanking.ts:95); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/handoffLink.ts:9` | `HANDOFF_TITLE` | D | uso interno no proprio modulo (src/lib/handoffLink.ts:30); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/ics.ts:5` | `SAO_PAULO_TIMEZONE` | D | uso interno no proprio modulo (src/lib/ics.ts:69); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/kitBuilder.ts:105` | `KitBoxFit` (tipo) | D | uso interno no proprio modulo (src/lib/kitBuilder.ts:108); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/kitDraft.ts:12` | `KitDraftComponent` (tipo) | D | uso interno no proprio modulo (src/lib/kitDraft.ts:24); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/kitDraft.ts:77` | `hasKitContent` | D | uso interno no proprio modulo (src/lib/kitDraft.ts:84); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/magazineItemTuning.ts:7` | `TuneableMagazineItem` (tipo) | D | uso interno no proprio modulo (src/lib/magazineItemTuning.ts:14); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/magazines.ts:6` | `MAX_MAGAZINES` | D | uso interno no proprio modulo (src/lib/magazines.ts:74); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/magazines.ts:7` | `MAGAZINE_NAME_MAX` | D | uso interno no proprio modulo (src/lib/magazines.ts:69); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/magazines.ts:8` | `MAGAZINE_ITEMS_MAX` | D | uso interno no proprio modulo (src/lib/magazines.ts:71); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/mockup/compose.ts:18` | `BrandLogo` (tipo) | D | tipo exportado sem consumidor (contrato de tipo) | Sem destino — D, mantido |
| `src/lib/mockup/compose.ts:29` | `PHOTO_FETCH_MAX_SIDE` | D | uso interno no proprio modulo (src/lib/mockup/compose.ts:54); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/pg4/magazine/types.ts:22` | `MagazinePageKind` (tipo) | D | uso interno no proprio modulo (src/lib/pg4/magazine/types.ts:26); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/presentLink.ts:29` | `presentPathFor` | D | uso interno no proprio modulo (src/lib/presentLink.ts:54); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/productApplications.ts:8` | `ProductApplications` (tipo) | D | homonimo vivo em src/components/ProductApplications.tsx:5 (declaracao local, nao este export) | Sem destino — D, mantido |
| `src/lib/productPack.ts:22` | `PackPhoto` (tipo) | D | uso interno no proprio modulo (src/lib/productPack.ts:34); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/productPack.ts:69` | `textWidth` | D | uso interno no proprio modulo (src/lib/productPack.ts:89); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/productPackMedia.ts:5` | `PhotoMime` (tipo) | D | uso interno no proprio modulo (src/lib/productPackMedia.ts:9); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/productShareCard.ts:8` | `ShareField` (tipo) | D | uso interno no proprio modulo (src/lib/productShareCard.ts:19); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/productShareCard.ts:29` | `SHARE_SIZES` | D | uso interno no proprio modulo (src/lib/productShareCard.ts:142); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/productShareCard.ts:212` | `CAROUSEL_MAX_SLIDES` | D | uso interno no proprio modulo (src/lib/productShareCard.ts:213); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/progressTrail.ts:18` | `KIT_CATEGORY_THRESHOLD` | D | uso interno no proprio modulo (src/lib/progressTrail.ts:31); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/progressTrail.ts:20` | `selectionCategoryIds` | D | uso interno no proprio modulo (src/lib/progressTrail.ts:31); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/quoteBriefing.ts:81` | `businessDay` | D | uso interno no proprio modulo (src/lib/quoteBriefing.ts:120); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/quoteRepeat.ts:9` | `QuoteRepeatQuantityChange` (tipo) | D | uso interno no proprio modulo (src/lib/quoteRepeat.ts:20); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/recentSearches.ts:7` | `MAX_RECENT_SEARCHES` | D | uso interno no proprio modulo (src/lib/recentSearches.ts:35); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/session.ts:11` | `RETURNING_TTL_MS` | D | uso interno no proprio modulo (src/lib/session.ts:65); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/session.ts:14` | `SESSION_KEY` | D | uso interno no proprio modulo (src/lib/session.ts:111); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/shareLanding.ts:4` | `SHARE_ORIGIN_PARAM` | D | uso interno no proprio modulo (src/lib/shareLanding.ts:11); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/siteSupabase.ts:18` | `hasSiteAuthConfiguration` | D | lido so pelo teste (src/context/CustomerAuthContext.test.tsx:16) | Sem destino — D, mantido |
| `src/lib/siteSupabase.ts:18` | `resolveSitePublishableKey` | D | lido so pelo teste (src/lib/siteSupabase.test.ts:2) | Sem destino — D, mantido |
| `src/lib/siteSupabase.ts:18` | `resolveSiteSupabaseUrl` | D | lido so pelo teste (src/lib/siteSupabase.test.ts:2) | Sem destino — D, mantido |
| `src/lib/siteSupabaseConfig.ts:3` | `SITE_SUPABASE_URL` | D | uso interno no proprio modulo (src/lib/siteSupabaseConfig.ts:13); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/swipeGesture.ts:9` | `SwipePoint` (tipo) | D | uso interno no proprio modulo (src/lib/swipeGesture.ts:12); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/swipeStyle.ts:11` | `SwipeStyleKey` (tipo) | D | uso interno no proprio modulo (src/lib/swipeStyle.ts:15); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/swipeStyle.ts:32` | `SwipeStyleBasis` (tipo) | D | uso interno no proprio modulo (src/lib/swipeStyle.ts:39); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/trends.ts:16` | `TrendSource` (tipo) | D | uso interno no proprio modulo (src/lib/trends.ts:32); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/usageIndex.ts:37` | `UsageIndexFonte` (tipo) | D | uso interno no proprio modulo (src/lib/usageIndex.ts:42); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/usageIndexSelection.ts:10` | `INDICE_VIVE_NA_ROTINA` | D | uso interno no proprio modulo (src/lib/usageIndexSelection.ts:33); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/useCatalogPageState.ts:84` | `catalogHistoryPolicy` | D | uso interno no proprio modulo (src/lib/useCatalogPageState.ts:473); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/visitorErrors.ts:51` | `VisitorErrorContext` (tipo) | D | uso interno no proprio modulo (src/lib/visitorErrors.ts:53); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/whatsappContact.ts:10` | `resolveWhatsAppNumber` | D | uso interno no proprio modulo (src/lib/whatsappContact.ts:17); so o `export` sobra | Sem destino — D, mantido |
| `src/lib/whatsappContact.ts:48` | `SELECTION_WHATSAPP_MAX_ITEMS` | D | uso interno no proprio modulo (src/lib/whatsappContact.ts:74); so o `export` sobra | Sem destino — D, mantido |
| `src/pages/FeedPage.tsx:13` | `FeedPage` | D | uso interno no proprio modulo (src/pages/FeedPage.tsx:44); so o `export` sobra | Sem destino — D, mantido |
| `src/pages/SwipePage.tsx:27` | `SWIPE_STYLE_AFTER` | D | uso interno no proprio modulo (src/pages/SwipePage.tsx:226); so o `export` sobra | Sem destino — D, mantido |
| `src/types.ts:109` | `QuoteBudgetRange` (tipo) | D | uso interno no proprio modulo (src/types.ts:118); so o `export` sobra | Sem destino — D, mantido |
| `src/types.ts:110` | `QuoteBudgetScope` (tipo) | D | uso interno no proprio modulo (src/types.ts:119); so o `export` sobra | Sem destino — D, mantido |
| `src/types.ts:112` | `QuoteBrandAssetStatus` (tipo) | D | uso interno no proprio modulo (src/types.ts:123); so o `export` sobra | Sem destino — D, mantido |
| `src/types.ts:113` | `QuoteDeadlineFlexibility` (tipo) | D | uso interno no proprio modulo (src/types.ts:121); so o `export` sobra | Sem destino — D, mantido |
| `src/types.ts:183` | `PrivacyConsentReceipt` (tipo) | D | uso interno no proprio modulo (src/types.ts:191); so o `export` sobra | Sem destino — D, mantido |
| `src/types.ts:191` | `SubmittedPrivacyConsent` (tipo) | D | uso interno no proprio modulo (src/types.ts:154); so o `export` sobra | Sem destino — D, mantido |

## 5. Duplicatas de implementação fora da lista do knip

O knip só vê o export sem consumidor. Estas três cópias locais consomem um nome que já existe vivo em outro módulo, então não aparecem acima — foram achadas comparando cada export de `src/lib` com declarações locais de mesmo nome:

| Cópia local | Módulo canônico | Categoria | Consequência | Destino |
| --- | --- | --- | --- | --- |
| `src/pages/SwipePage.tsx:31` `const CAMPAIGN_NAME_LIMIT = 40` | `src/lib/campaignResult.ts:32` (importado por `src/pages/QuizPage.tsx:19`) | B | Mudar o limite na biblioteca corta o nome em `cleanCampaignName` (`campaignResult.ts:117`) mas deixa o `maxLength` do campo do swipe em 40. | LIGADO — PR #700 |
| `src/lib/customerSelections.ts:11` `UUID_PATTERN` | `src/lib/quoteItems.ts:7` (importado por `src/lib/customerQuoteContract.ts:2`) | B | Cópia idêntica; divergirá na próxima alteração. | LIGADO — PR #701 |
| `src/lib/sharedSelection.ts:13` `UUID_PATTERN` | `src/lib/quoteItems.ts:7` | B | **Já divergiu**: a cópia aceita só `[1-5]` (UUID v1–v5) e a canônica aceita `[1-8]`. Um id de produto v6/v7/v8 passaria no briefing e seria recusado na seleção compartilhada (`sharedSelection.ts:109`). | LIGADO — PR #701 |

## 6. Rotas registradas sem link

Nenhuma. As 33 rotas de `src/App.tsx:205-242` têm pelo menos um caminho de entrada na interface. As que parecem isoladas num `grep` por caminho literal são alcançadas por constante ou por link de serviço:

| Rota | Entrada |
| --- | --- |
| `/mapa-do-site` | `src/components/Layout.tsx:422` (rodapé, via `SITE_MAP_PATH` de `shared/siteMap.ts:10`) |
| `/estudio` | `src/components/brand/BrandKitCard.tsx:89` (cartão da área do cliente) |
| `/admin/orcamentos` | `src/pages/ContactBackofficePage.tsx:325` |
| `/admin/contatos` | `src/pages/BackofficePage.tsx:132` |
| `/feed` | `src/pages/PresentPage.tsx:66` e `:113`; e a home no celular com `VITE_FEED_MOBILE` ligada (`src/components/MobileHomeGate.tsx:24`) |
| `/definir-senha` | `src/pages/CustomerLoginPage.tsx:129` (destino do e-mail de acesso) |
| `/selecoes/compartilhada` | `src/lib/sharedSelection.ts:170` e `:180` (link gerado ao compartilhar) |
| `/ideia` | Rota condicional à flag `ideasAi` (`src/App.tsx:228`); rodapé em `src/lib/navigation.ts:37` |

## 7. Componentes, CSS e flags

- **Componentes nunca renderizados**: nenhum. Os 110 componentes exportados de `src/components` e `src/pages` aparecem em JSX; os 12 que um `grep` ingênuo acusa são renderizados dentro do próprio arquivo (`ShareProductSheet` por `ShareProductButton`, `FeedItemActions` por `FeedItemSlot`) ou por registro (`src/components/feed/feedItems.ts:3-12` monta os 10 renderizadores do feed).
- **CSS órfão**: nenhum dos arquivos `.css` de `src/` está sem importador.
- **Flags declaradas sem porta**: `quizV2`, `swipe`, `magazine` e `brandStudio` estão em `FEATURE_FLAG_VALUES` (`src/lib/featureFlags.ts:19-30`) e nenhuma chamada de `featureFlagEnabled` as lê — ligar `VITE_QUIZ_V2`, `VITE_SWIPE`, `VITE_MAGAZINE` ou `VITE_BRAND_STUDIO` não muda nada. `VITE_MAGAZINE` já estava registrada como no-op em `docs/plano-z` (#695). As telas correspondentes (`/quiz`, `/escolher`, `/revista/:token`, `/estudio`) estão sempre no ar. **Tratado (Pós-17/12)**: `quizV2`, `swipe` e `brandStudio` ganharam porta (`src/App.tsx:218-219`, `:248`; cartão da marca em `src/pages/CustomerAccountPage.tsx:115`) e o teste `src/lib/featureFlags.test.ts` passa a reprovar qualquer flag sem leitura fora dos testes. `magazine` segue no-op por decisão da #695.
- **Re-export sem consumidor**: `src/lib/siteSupabase.ts:18` reexporta `hasSiteAuthConfiguration`, `resolveSitePublishableKey` e `resolveSiteSupabaseUrl`; todos os 4 consumidores importam direto de `src/lib/siteSupabaseConfig.ts`.

## 8. Não verificado

- Uso dos exports por fora de `src/`, `api/` e `shared/` (por exemplo um script de `scripts/` que importe de `src/`): não varrido — a missão delimita `src/`.
- Divergência do `UUID_PATTERN` em produção: nenhum id de produto v6/v7/v8 foi observado no catálogo; a divergência é de contrato, não um defeito reproduzido.

## 9. Destino de cada item tratado

| Item | Categoria | PR | Estado |
| --- | --- | --- | --- |
| `navItems`, `prefersReducedMotion`, `CAMPAIGN_NAME_LIMIT` — tela recopiava o módulo canônico | B | #700 | LIGADO |
| `UUID_PATTERN` — duas cópias, uma já divergente | B | #701 | LIGADO |
| Aviso de retomada do rascunho do kit (`markKitDraftNoticeSeen`/`hasSeenKitDraftNotice`) | A | — | EM PR ABERTA #698 (`src/pages/KitBuilderPage.tsx`) |
| `icsFileName` — nome do arquivo montado inline na tela | B | — | EM PR ABERTA #698 (`src/pages/CommemorativeDatesPage.tsx`) |
| `colorSlug` — cópia local em `ShareProductSheet.tsx` | B | — | NÃO LIGAR, justificado: o módulo canônico é carregado só por `import()` de propósito |
| `compareCatalogCursor`, `setActiveProductResource`, `isPublicProductResource`, `whiteToAlphaFromUrl`, `catalogOriginParam` | C | — | Sem destino: nada a ligar |
| Flags `quizV2`, `swipe`, `magazine`, `brandStudio` sem porta | B | #698 | `quizV2`, `swipe` e `brandStudio` LIGADOS (rota condicional + cartão da marca); `magazine` mantido no-op pela #695 |

## Anexo A — a varredura

O contrato de automação local exige registro e gatilho para todo arquivo em `scripts/`
(`scripts/automation.mjs:558`), e esta varredura é de uso manual, sem gatilho. Então ela fica aqui,
fora de `scripts/`: salve o bloco como `orfaos-src.mjs` na raiz do repositório e rode `node orfaos-src.mjs`.

```js
#!/usr/bin/env node
/**
 * Varredura de órfãos em `src/`: arquivo com export que nenhuma entrada alcança.
 *
 * Nasceu da auditoria de 17/12/2026 (docs/audits/orfaos-src-20261217/00-inventario.md)
 * para que o número possa ser refeito depois de cada correção, em vez de
 * depender de um script de sessão que não ficou no repositório.
 *
 * Entrada única: `src/main.tsx` — é o que `index.html` carrega. O resolvedor
 * cobre `import`/`export ... from`, import sem binding, `import()` dinâmico,
 * `vi.mock` e `import.meta.glob`, e resolve extensão e `index.*`. Não há barrel
 * `index.*` em `src/`, então re-export não entra como uso por acidente.
 *
 * Arquivo de teste não é entrada: um módulo lido só pelo próprio teste é órfão,
 * como manda o critério da auditoria.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd(); // rode da raiz do repositório
const ENTRIES = ['src/main.tsx'];
const EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.css', '.json'];

const SPEC_PATTERNS = [
  /\bimport\s+(?:type\s+)?[\w${}*,\s[\]]*\s*from\s*['"]([^'"]+)['"]/g,
  /\bimport\s*['"]([^'"]+)['"]/g,
  /\bexport\s+(?:type\s+)?(?:\*|\{[^}]*\})\s*(?:as\s+\w+\s*)?from\s*['"]([^'"]+)['"]/g,
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  /\bvi\.mock\(\s*['"]([^'"]+)['"]/g,
  /import\.meta\.glob\(\s*\[?\s*['"]([^'"]+)['"]/g,
];

export function isTestFile(relative) {
  return /\.test\.tsx?$/.test(relative) || relative === 'src/test/setup.ts';
}

/** Comentário citando um caminho não é import; tirá-los evita aresta inventada. */
export function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => line.replace(/(^|[^:"'`\\])\/\/.*$/, '$1'))
    .join('\n');
}

function listFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const child = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(child) : [child];
  });
}

export function resolveSpec(fromRelative, spec, root = ROOT) {
  if (!spec.startsWith('.')) return null;
  const base = path.resolve(root, path.dirname(fromRelative), spec.split('?')[0]);
  const candidates = [
    base,
    ...EXTENSIONS.map((extension) => base + extension),
    ...EXTENSIONS.map((extension) => path.join(base, `index${extension}`)),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return path.relative(root, candidate).split(path.sep).join('/');
    }
  }
  return null;
}

export function scan(root = ROOT) {
  const all = listFiles(path.join(root, 'src')).map((file) =>
    path.relative(root, file).split(path.sep).join('/'),
  );
  const code = all.filter((file) => /\.(ts|tsx)$/.test(file));
  const dependencies = new Map();
  for (const file of all) {
    if (!/\.(ts|tsx|js|jsx)$/.test(file)) {
      dependencies.set(file, []);
      continue;
    }
    const source = stripComments(fs.readFileSync(path.join(root, file), 'utf8'));
    const specs = new Set();
    for (const pattern of SPEC_PATTERNS) {
      pattern.lastIndex = 0;
      let match;
      while ((match = pattern.exec(source))) specs.add(match[1]);
    }
    dependencies.set(
      file,
      [...new Set([...specs].map((spec) => resolveSpec(file, spec, root)).filter(Boolean))],
    );
  }
  const reachable = new Set();
  const pending = [...ENTRIES];
  while (pending.length) {
    const file = pending.pop();
    if (reachable.has(file)) continue;
    reachable.add(file);
    for (const dependency of dependencies.get(file) || []) pending.push(dependency);
  }
  const orphans = code.filter((file) => !reachable.has(file) && !isTestFile(file));
  return {
    filesInSrc: all.length,
    codeFiles: code.length,
    testFiles: all.filter(isTestFile).length,
    nonTestCode: code.filter((file) => !isTestFile(file)).length,
    reachableSrcCode: [...reachable].filter((file) => file.startsWith('src/') && /\.(ts|tsx)$/.test(file)).length,
    orphans,
    importersOf: (target) => code.filter((file) => (dependencies.get(file) || []).includes(target)),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = scan();
  console.log(`arquivos em src/: ${report.filesInSrc}`);
  console.log(`arquivos .ts/.tsx: ${report.codeFiles} (teste: ${report.testFiles}, nao-teste: ${report.nonTestCode})`);
  console.log(`alcancaveis de ${ENTRIES.join(', ')}: ${report.reachableSrcCode}`);
  console.log(`orfaos: ${report.orphans.length}`);
  for (const orphan of report.orphans) {
    console.log(`  ${orphan}  importado por: [${report.importersOf(orphan).join(', ') || 'ninguem'}]`);
  }
}
```
