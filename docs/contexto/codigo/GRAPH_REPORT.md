# Relatório Graphify — Promo Brindes V1 — aplicação

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 6504 nodes · 20298 edges · 222 communities (213 shown, 9 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 230 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 12
- Community 13
- Community 14
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33
- Community 34
- Community 35
- Community 36
- Community 37
- Community 38
- Community 39
- Community 40
- Community 41
- Community 42
- Community 43
- Community 44
- Community 45
- Community 46
- Community 47
- Community 48
- Community 49
- Community 50
- Community 51
- Community 52
- Community 53
- Community 54
- Community 55
- Community 56
- Community 57
- Community 58
- Community 59
- Community 60
- Community 61
- Community 62
- Community 63
- Community 64
- Community 65
- Community 66
- Community 67
- Community 68
- Community 69
- Community 70
- Community 71
- Community 72
- Community 73
- Community 74
- Community 75
- Community 76
- Community 77
- Community 78
- Community 79
- Community 80
- Community 81
- Community 82
- Community 83
- Community 84
- Community 85
- Community 86
- Community 87
- Community 88
- Community 89
- Community 90
- Community 91
- Community 92
- Community 93
- Community 94
- Community 95
- Community 96
- Community 97
- Community 98
- Community 99
- Community 100
- Community 101
- Community 102
- Community 103
- Community 104
- Community 105
- Community 106
- Community 107
- Community 108
- Community 109
- Community 110
- Community 111
- Community 112
- Community 113
- Community 114
- Community 115
- Community 116
- Community 117
- Community 118
- Community 119
- Community 120
- Community 121
- Community 122
- Community 123
- Community 124
- Community 125
- Community 126
- Community 127
- Community 128
- Community 129
- Community 130
- Community 131
- Community 132
- Community 133
- Community 134
- Community 135
- Community 136
- Community 137
- Community 138
- Community 139
- Community 140
- Community 141
- Community 142
- Community 143
- Community 144
- Community 145
- Community 146
- Community 147
- Community 148
- Community 149
- Community 150
- Community 151
- Community 152
- Community 153
- Community 154
- Community 155
- Community 156
- Community 157
- Community 158
- Community 159
- Community 160
- Community 161
- Community 162
- Community 163
- Community 164
- Community 165
- Community 166
- Community 167
- Community 168
- Community 169
- Community 170
- Community 171
- Community 172
- Community 173
- Community 174
- Community 175
- Community 176
- Community 177
- Community 178
- Community 179
- Community 180
- Community 181
- Community 182
- Community 183
- Community 184
- Community 185
- Community 186
- Community 187
- Community 188
- Community 189
- Community 190
- Community 191
- Community 192
- Community 193
- Community 194
- Community 195
- Community 196
- Community 197
- Community 198
- Community 199
- Community 200
- Community 201
- Community 202
- Community 203
- Community 204
- Community 205
- Community 206
- Community 207
- Community 208
- Community 209
- Community 210
- Community 211
- Community 212
- Community 213
- Community 214
- Community 215
- Community 216
- Community 218
- Community 219
- Community 220

## God Nodes (most connected - your core abstractions)
1. `CatalogProduct` - 194 edges
2. `trackFunnelEvent()` - 187 edges
3. `ApiRequest` - 109 edges
4. `Seo()` - 86 edges
5. `QuotePage()` - 84 edges
6. `QuoteItem` - 81 edges
7. `ApiResponse` - 79 edges
8. `useQuoteCart()` - 68 edges
9. `FeedItem` - 66 edges
10. `runSiteRpc()` - 65 edges

## Surprising Connections (you probably didn't know these)
- `product()` --type_reference--> `CatalogProduct`  [EXTRACTED]
  tests/ui/product-card-memo.test.tsx → src/types.ts
- `request()` --type_reference--> `ApiRequest`  [EXTRACTED]
  tests/api/briefing-assets.test.ts → api/_lib/apiTypes.ts
- `request()` --type_reference--> `ApiRequest`  [EXTRACTED]
  tests/api/commercial-alerts-cron.test.ts → api/_lib/apiTypes.ts
- `request()` --type_reference--> `ApiRequest`  [EXTRACTED]
  tests/api/cron-watchdog.test.ts → api/_lib/apiTypes.ts
- `request()` --type_reference--> `ApiRequest`  [EXTRACTED]
  tests/api/ideas.test.ts → api/_lib/apiTypes.ts

## Import Cycles
- 2-file cycle: `api/_lib/apiError.ts -> api/_lib/contractVersion.ts -> api/_lib/apiError.ts`

## Communities (222 total, 9 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.02
Nodes (81): ContentIndex, loadIndex(), readProductContent(), resetProductContentCacheForTests(), pairs, root, normalizeVercelDeploymentUrl(), destination (+73 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (36): FeedBar(), mocks, Probe(), product(), DrawerHarness(), DrawerWithOutsideField(), DrawerWithUrl(), trackMock (+28 more)

### Community 2 - "Community 2"
Cohesion: 0.09
Nodes (39): AGENT_ENV, AI_JSON_ATTEMPTS, AI_REQUEST_TIMEOUT_MS, AiAgentKey, AiAgentName, aiApiKey(), AiCallInput, AiConfig (+31 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (56): ProductContent, ProductContentMedia, PairsWith(), Techniques(), TechniquesProps, produto, renderCard(), ProductCard (+48 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (94): acquireLock(), argumentValue(), assertSafeRoot(), benchmark(), build(), CODE_EXTENSIONS, COMMAND_ARGS, commandTimeoutMs() (+86 more)

### Community 5 - "Community 5"
Cohesion: 0.05
Nodes (86): handler(), header(), requireOrigin(), handler(), header(), requireOrigin(), CNPJ_DAILY_LIMIT, CNPJ_TIMEOUT_MS (+78 more)

### Community 6 - "Community 6"
Cohesion: 0.08
Nodes (43): EXPECTED_CATALOG_COLUMNS, EXPECTED_CATEGORY_COLUMNS, cleanSupplierText(), stripMarkup(), DownloadPackLink(), download(), PackState, resolveColor() (+35 more)

### Community 7 - "Community 7"
Cohesion: 0.09
Nodes (33): CatalogEmpty(), CatalogEmptyFilter, CatalogError(), retry(), loadSurfaceFor(), ProductDetailSkeleton(), ProductGridSkeleton(), clamp() (+25 more)

### Community 8 - "Community 8"
Cohesion: 0.10
Nodes (38): item(), items, firstSheet(), MagazineModelPreview(), MagazineModelPreviewProps, item, dateFormat, capa (+30 more)

### Community 9 - "Community 9"
Cohesion: 0.02
Nodes (71): AGG_KEYS, ALIAS_FALLBACK, aliasesByBase, ALL, allDocs, ambiguos, apiHttp, args (+63 more)

### Community 10 - "Community 10"
Cohesion: 0.04
Nodes (82): catalogPreviews(), CuratedPagePreview, occasionPreviews, configuredSiteOrigin(), pageIdentifierSchema, pageParam(), SitePageQuery, sitePageQuerySchema (+74 more)

### Community 11 - "Community 11"
Cohesion: 0.09
Nodes (54): rpc(), LeadKind, UUID_PATTERN, errorClass(), presentTokenSecret(), createSharedSelection(), hasSharedSelectionLogo(), hasUnsafeDisplayControls() (+46 more)

### Community 12 - "Community 12"
Cohesion: 0.12
Nodes (44): ADJUSTMENT_PENDING_LIMIT_MESSAGE, claimMyQuoteRequests(), correctMyData(), correctMyQuotePhone(), CUSTOMER_AREA_GENERIC_MESSAGE, CUSTOMER_AREA_MESSAGES, customerAreaError(), customerAreaErrorMessage() (+36 more)

### Community 13 - "Community 13"
Cohesion: 0.12
Nodes (25): CatalogFilterPanel(), renderCategory(), CatalogFilterPanelProps, displayName(), safeCatalogId(), categoryDescendantIds(), categoryQueryIds(), COLOR_FILTERS (+17 more)

### Community 14 - "Community 14"
Cohesion: 0.06
Nodes (53): declaredContentLength(), declaresOversizedBody(), readRawBodyWithLimit(), logServerInfo(), ResendEvent, resendEventSchema, whatsappBounceTitle(), WhatsAppEvent (+45 more)

### Community 15 - "Community 15"
Cohesion: 0.03
Nodes (45): fixture(), kit, text(), calculateCiHealthMetrics(), FAILURE_CONCLUSIONS, isDirectExecution(), MODULE_BASENAME, runCli() (+37 more)

### Community 16 - "Community 16"
Cohesion: 0.09
Nodes (56): steps, buildCampaignCatalogUrl(), CAMPAIGN_AUDIENCES, CAMPAIGN_FIRST_QUESTION, CAMPAIGN_MOMENTS, CAMPAIGN_MOODS, CAMPAIGN_QUANTITIES, CAMPAIGN_SCALES (+48 more)

### Community 17 - "Community 17"
Cohesion: 0.06
Nodes (64): applySearchIntent(), buildSearchIntentMessage(), normalizeIntentTerm(), SEARCH_INTENT_LIMIT, SearchIntentAnswer, SearchIntentPlan, SearchIntentResult, plan (+56 more)

### Community 18 - "Community 18"
Cohesion: 0.06
Nodes (46): REQUEST_TIMEOUT_MS, COMMERCIAL_ALERTS_TIMEOUT_MS, CRON_WATCHDOG_TIMEOUT_MS, handler(), header(), isUnhealthy(), matchesCronSecret(), REQUEST_TIMEOUT_MS (+38 more)

### Community 19 - "Community 19"
Cohesion: 0.16
Nodes (27): canvasToPngFile(), carregarImagem(), SeeWithMyBrand(), MockupSurface, BrandLogo, ContextoFalso, montarCanvas(), COMPOSE_MAX_SIDE (+19 more)

### Community 20 - "Community 20"
Cohesion: 0.13
Nodes (33): contrastLabel, LogoUpload(), onFile(), onRemove(), onSave(), onThreshold(), runAnalysis(), toggleBackground() (+25 more)

### Community 21 - "Community 21"
Cohesion: 0.09
Nodes (31): mergeIntoSaved(), LogoConsentField(), LogoConsentFieldProps, MagazineItemTuning(), MagazineItemTuningProps, QuoteDrawer(), commitQuantityDraft(), ensureSelectionUrl() (+23 more)

### Community 22 - "Community 22"
Cohesion: 0.07
Nodes (59): createKitAiHandler(), fallbackIdentity(), fallbackKit(), header(), KIT_AI_DAILY_LIMIT, KIT_AI_GLOBAL_DAILY_LIMIT, KitAiDeps, KitAiRequest (+51 more)

### Community 23 - "Community 23"
Cohesion: 0.10
Nodes (45): dateLabel(), errorLabel(), MyMagazines(), copyLink(), duplicate(), handleSave(), remove(), run() (+37 more)

### Community 24 - "Community 24"
Cohesion: 0.23
Nodes (13): isValidAppShell(), loadAppShell(), handler(), imageUrlFor(), metadataFor(), notFoundMetadata(), PresentRequest, PresentResponse (+5 more)

### Community 25 - "Community 25"
Cohesion: 0.09
Nodes (53): briefingLabels, campaignLabels, configuredChannels(), confirmationContext(), emailChannelConfigured(), html(), itemDescription(), localizedDate() (+45 more)

### Community 26 - "Community 26"
Cohesion: 0.14
Nodes (35): openMagazine(), randomUuid(), buildKitQuoteItems(), itemVolumeLiters(), KitBox, kitBoxes, KitBoxEstimate, kitBoxEstimate() (+27 more)

### Community 27 - "Community 27"
Cohesion: 0.10
Nodes (43): dateLabel(), errorLabel(), MyKits(), duplicate(), remove(), share(), toggleArchived(), nameLabel() (+35 more)

### Community 28 - "Community 28"
Cohesion: 0.12
Nodes (48): acquire(), activeChildren, checked(), commitWithHooks(), dependencyFingerprint(), digest(), directoryHash(), visit() (+40 more)

### Community 29 - "Community 29"
Cohesion: 0.16
Nodes (14): CatalogComparisonTray(), CatalogComparisonTrayProps, comparisonDimensions(), product(), renderTray(), capped(), DuelCriterion, DuelCriterionId (+6 more)

### Community 30 - "Community 30"
Cohesion: 0.14
Nodes (12): CATALOG_ALERT_RETRY_MS, CATALOG_ALERT_SILENCE_MS, handler(), identifierFrom(), VercelRequest, VercelResponse, Handler, handlerNovo() (+4 more)

### Community 31 - "Community 31"
Cohesion: 0.12
Nodes (24): BrandKitCard(), retirarConsentimento(), plural(), recadoDaRetirada(), authValue(), kit, kitSemConsentimento, renderCard() (+16 more)

### Community 32 - "Community 32"
Cohesion: 0.09
Nodes (33): FeedIdeaItem, CLOSING_ITEM, FEED_AUDIENCE_LABELS, feedKitTemplate(), FeedSource, QUESTION_ITEM, catalogoLongo, mocks (+25 more)

### Community 33 - "Community 33"
Cohesion: 0.12
Nodes (28): APPROVAL_TOKEN_AUTHOR_LIMIT, APPROVAL_TOKEN_IDEA_LIMIT, APPROVAL_TOKEN_NAME_LIMIT, APPROVAL_TOKEN_TTL_SECONDS, signApprovalToken(), base64UrlDecode(), base64UrlEncode(), BLOCKED_TERMS (+20 more)

### Community 34 - "Community 34"
Cohesion: 0.08
Nodes (28): latestMigrationDate(), main(), MIGRATIONS_DIR, OUT_FILE, query(), ROOT, tableCell(), latestMigrationDate() (+20 more)

### Community 35 - "Community 35"
Cohesion: 0.23
Nodes (14): ProgressTrail(), ProgressTrailProps, campaign, categories, item(), categoryLabel(), KIT_CATEGORY_THRESHOLD, plural() (+6 more)

### Community 36 - "Community 36"
Cohesion: 0.11
Nodes (36): titular, draftOfA, expectAccountOf(), mockTwoAccounts(), nameOf(), quoteHistoryOf(), savedSelectionsOf(), selecaoNoNavegador (+28 more)

### Community 37 - "Community 37"
Cohesion: 0.07
Nodes (44): AboutPage, App(), ApprovalPage, ApprovalPrintPage, AreaMarkerPage, AuthConfirmPage, BackofficePage, CampaignResultPage (+36 more)

### Community 38 - "Community 38"
Cohesion: 0.05
Nodes (27): base(), comp(), fails, GERADOR, JS, PKG(), scenarios, SNIPPETS (+19 more)

### Community 39 - "Community 39"
Cohesion: 0.08
Nodes (45): run(), agendaYearWarnings(), ALIASES_PATH, ALLOWED_MEDIA_EXT, BLOCKED_MEDIA_EXT, checkCuradosPresence(), checkFormat(), checkLogoArea() (+37 more)

### Community 40 - "Community 40"
Cohesion: 0.08
Nodes (25): product, categoria, produto, mockCatalog(), productFor(), products, roots, seeds (+17 more)

### Community 41 - "Community 41"
Cohesion: 0.08
Nodes (25): comparar(), par, A11Y_TAGS, abrirFeed(), feedProducts, manyProducts, feedProducts, PRODUCTS (+17 more)

### Community 42 - "Community 42"
Cohesion: 0.15
Nodes (37): acquire(), acquireGlobal(), active, adoptInitial(), assertResources(), atomic(), canonical(), checked() (+29 more)

### Community 43 - "Community 43"
Cohesion: 0.14
Nodes (25): PREVIOUS_PRIVACY_NOTICE_VERSION, PREVIOUS_PRIVACY_NOTICE_VERSION_ACCEPTED_UNTIL, PRIVACY_NOTICE_VERSION, PrivacyNoticeVersion, campaignBriefLabels(), buildContactEmailHref(), buildContactPayload(), ContactSubmitResult (+17 more)

### Community 44 - "Community 44"
Cohesion: 0.09
Nodes (30): QuoteFormField, celebrate(), CelebrationOptions, podeCelebrar(), CnpjCompany, CnpjResult, formatCnpj(), isValidCnpj() (+22 more)

### Community 45 - "Community 45"
Cohesion: 0.14
Nodes (22): PROIBIDO, TELAS, BODIES, EXPECTED, malformedRequest(), THROWING_BODY, UNSUPPORTED, UNSUPPORTED_BODY (+14 more)

### Community 46 - "Community 46"
Cohesion: 0.11
Nodes (28): openMagazinePreview(), revokeShare(), misuseReportHref(), createPersistentSharedSelection(), createPersistentSharedSelectionFromReferences(), fetchPersistentSharedSelection(), isManagementTokenActive(), managedSharedSelectionToken() (+20 more)

### Community 47 - "Community 47"
Cohesion: 0.18
Nodes (25): BrandKitAccount(), guardar(), remover(), savedLabel(), authValue(), draft, kit, renderCard() (+17 more)

### Community 48 - "Community 48"
Cohesion: 0.17
Nodes (37): adapter(), appendExclude(), APPROVED, approved(), atomic(), command(), digest(), doctor() (+29 more)

### Community 49 - "Community 49"
Cohesion: 0.10
Nodes (38): claimCommercialAlerts(), CronJobOutcome, handler(), header(), matchesCronSecret(), COMMERCIAL_ALERT_TIMEOUT_MS, CommercialAlertChannel, commercialAlertChannel() (+30 more)

### Community 50 - "Community 50"
Cohesion: 0.10
Nodes (36): assert(), BOOLEAN_COLUMNS, catalogConfig(), checkCatalogCategoriesContract(), checkCatalogPublicContract(), DEFAULT_RETRY_DELAYS_MS, describeNetworkFailure(), exactCount() (+28 more)

### Community 51 - "Community 51"
Cohesion: 0.15
Nodes (39): check(), isValidCnpj(), FieldIssue, FieldIssueCode, boolean(), businessCalendarDate(), campaignBrief(), clientRequestId() (+31 more)

### Community 52 - "Community 52"
Cohesion: 0.10
Nodes (30): occasionCatalogUrl(), filterOccasions(), monthNames, OccasionAudience, audienceLabels, CalendarGrid(), CalendarView, CommemorativeDatesPage() (+22 more)

### Community 53 - "Community 53"
Cohesion: 0.16
Nodes (24): LocalStateImport(), clearImportedLocalState(), hasLocalState(), localCampaignBrief(), LocalStateEnvelope, parseJson(), peekLocalState(), store (+16 more)

### Community 54 - "Community 54"
Cohesion: 0.10
Nodes (35): { fetchProduct }, produto(), CatalogResult, CatalogInfiniteOptions, CatalogInfiniteState, emptyState(), InfiniteInternalState, completeSearchIntent (+27 more)

### Community 55 - "Community 55"
Cohesion: 0.16
Nodes (37): describeSiteNotificationSkipReasons(), isRecord(), isSiteOperatorError(), isSiteProposalRejected(), isSiteQuoteConflict(), parseAdjustment(), parseAuditEntry(), parseEvent() (+29 more)

### Community 56 - "Community 56"
Cohesion: 0.07
Nodes (48): createSwipeCardTracker(), SWIPE_AXIS_LOCK_PX, SWIPE_COMMIT_RATIO, SWIPE_NON_TOUCH_MIN_PX, SWIPE_VELOCITY, SwipeCardFrame, SwipeCardHandlers, SwipeCardPoint (+40 more)

### Community 57 - "Community 57"
Cohesion: 0.14
Nodes (34): listContactRequests(), SiteContactListQuery, updateContactStatus(), isRecord(), isSiteContactConflict(), isSiteContactStatus(), parseListItem(), parseSiteContactListPage() (+26 more)

### Community 58 - "Community 58"
Cohesion: 0.12
Nodes (25): assetIdFrom(), handler(), header(), inspectStoredAsset(), readStoredObject(), removeRejectedAsset(), rewriteStoredAsset(), serviceHeaders() (+17 more)

### Community 59 - "Community 59"
Cohesion: 0.15
Nodes (32): selection(), dateLabel(), errorLabel(), SavedSelections(), act(), confirmAction(), openConfirmation(), reload() (+24 more)

### Community 60 - "Community 60"
Cohesion: 0.10
Nodes (23): catalogBaseline(), CatalogIndexDecision, catalogIndexDecision(), indexableMoments, indexableParams, ContextualFaq(), FAQS, FaqScope (+15 more)

### Community 61 - "Community 61"
Cohesion: 0.21
Nodes (14): LeadTime(), LeadTimeProps, ApprovalLeadItem, ApprovalLeadTime, approvalLeadTime(), approvalLeadTimeSentence(), LEAD_TIME_IMPOSSIBLE, LEAD_TIME_SOURCE (+6 more)

### Community 62 - "Community 62"
Cohesion: 0.09
Nodes (28): audienceValues, campaignBriefFieldLabels, labels, lookup(), momentValues, moodValues, occasion(), occasionAudienceContext() (+20 more)

### Community 63 - "Community 63"
Cohesion: 0.07
Nodes (27): assets(), assetsDirectory, brotli, BUDGET_LIMITS, builtChunk(), collectInitial(), manifestUrl, ROUTE_BUDGETS (+19 more)

### Community 64 - "Community 64"
Cohesion: 0.14
Nodes (22): carregarFontes(), escapeHtml(), fontFace(), main(), mainSerie(), nomesDoCatalogo(), outDir, recordFrame() (+14 more)

### Community 65 - "Community 65"
Cohesion: 0.16
Nodes (31): cancelNotificationBacklog(), rpc, fetchSiteNotificationDeliveryReport(), fetchSiteQuoteDetail(), listSiteQuoteRequests(), publishSiteQuoteProposal(), replySiteQuoteAdjustment(), reprocessSiteNotificationDeliveries() (+23 more)

### Community 66 - "Community 66"
Cohesion: 0.08
Nodes (49): EMAIL_PATTERN, emailIsValid(), formatPhone(), PHONE_MAX_CHARS, PHONE_MIN_DIGITS, phoneDigits(), phoneIsValid(), channelOptions (+41 more)

### Community 67 - "Community 67"
Cohesion: 0.15
Nodes (17): RealLife(), RealLifeProps, foto, AreaStatus, areaStatus(), photoHash(), legendaAnonima(), RealLifePhoto (+9 more)

### Community 68 - "Community 68"
Cohesion: 0.10
Nodes (35): ALLOWED_PROPERTIES, CatalogFilterChangeScope, CatalogFilterDimension, DraftAgeBand, draftAgeBand(), EditorialSource, ExperienceOrigin, ExperienceSurface (+27 more)

### Community 69 - "Community 69"
Cohesion: 0.11
Nodes (42): QuoteReasonPicker(), QuoteReasonPickerProps, item, CartAction, cartReducer(), CartState, initialState, SELECTION_IDEA_LIMIT (+34 more)

### Community 70 - "Community 70"
Cohesion: 0.05
Nodes (48): decodeCampaignToken(), campaignCardImage(), DEFAULT_SOCIAL_IMAGE, DEFAULT_SOCIAL_IMAGE_SIZE, ogTypeForPath(), pathOf(), SOCIAL_CARD_SIZE, SocialImageSize (+40 more)

### Community 71 - "Community 71"
Cohesion: 0.17
Nodes (25): confirmationDeliveryLabel(), ConfirmationDeliveryStatus, quoteAnalysisPromise(), quoteConfirmationTitle(), asStatus(), clearQuoteReceipt(), loadQuoteReceipt(), parseAssetIds() (+17 more)

### Community 72 - "Community 72"
Cohesion: 0.09
Nodes (28): BrandManifesto(), GiftLoversSignature(), SocialIcon(), socialLinks, PrefetchLink(), start(), prefetchRoute, CUSTOMER_AREA_LABEL (+20 more)

### Community 73 - "Community 73"
Cohesion: 0.23
Nodes (9): isValidCalendarTimestamp(), MIGRATION_DIRS, ROOT, runCli(), validateMigrationDirsNotEmpty(), validateMigrationDirsOnDisk(), validateMigrationFileNames(), validateNoTopLevelSupabaseMigrationsDir() (+1 more)

### Community 74 - "Community 74"
Cohesion: 0.11
Nodes (22): argumentos(), ARQUIVOS, blocoDiff(), celulas(), COLUNAS, comparar(), lerOuNulo(), linhasDoArquivo() (+14 more)

### Community 75 - "Community 75"
Cohesion: 0.12
Nodes (37): catalogEditorialEntries, CatalogEditorialEntry, CatalogEditorialId, catalogEditorialIssues(), catalogEditorialSource, CatalogEditorialStatus, commonGovernance, editorialDate() (+29 more)

### Community 76 - "Community 76"
Cohesion: 0.14
Nodes (24): client(), listMyOccasionFavorites(), normalizeOccasionId(), parseItems(), setMyOccasionFavorite(), { rpc }, STORAGE_KEY_PREFIXES, applyIntents() (+16 more)

### Community 77 - "Community 77"
Cohesion: 0.20
Nodes (32): assertDetail(), assertEvent(), assertProposal(), assertSummary(), calendarDate(), CustomerProposal, CustomerQuoteDetail, CustomerQuoteEvent (+24 more)

### Community 78 - "Community 78"
Cohesion: 0.52
Nodes (6): createPresentLink(), fetchPresentLink(), PresentLink, PresentLinkItem, presentPathFor(), openPresentQr()

### Community 79 - "Community 79"
Cohesion: 0.15
Nodes (37): CompanyCalendar(), futureFirst(), RelationshipMoments(), remove(), resetForm(), submit(), RelationshipMomentsProps, buildMomentsIcs() (+29 more)

### Community 80 - "Community 80"
Cohesion: 0.23
Nodes (12): audit(), check(), collectTextures(), CONTENT_DIR, generate(), loadEncoder(), main(), photoPixels() (+4 more)

### Community 81 - "Community 81"
Cohesion: 0.18
Nodes (26): BriefingAssetUploader(), remove(), upload(), fileSize(), asset, auth, trackMock, briefingAssetSizeBand() (+18 more)

### Community 82 - "Community 82"
Cohesion: 0.14
Nodes (27): closingItem, mocks, PathProbe(), renderClosing(), FeedItemSlotProps, ANALYTICS_TYPE, FeedAccountItem, FeedBehindTheScenesItem (+19 more)

### Community 83 - "Community 83"
Cohesion: 0.10
Nodes (25): celebrate, items, renderActions(), selection, track, Layout(), isNavItemActive(), isSectionActive() (+17 more)

### Community 84 - "Community 84"
Cohesion: 0.11
Nodes (43): AGENDA_FILE_KEYS, agendaFileYears(), agendaYearWarning(), CommemorativeOccasion, commemorativeOccasions, DatedOccasion, easterDate(), fixed() (+35 more)

### Community 85 - "Community 85"
Cohesion: 0.13
Nodes (21): ASCII, concat(), EXIF_HEADER, exifOrientation(), fourCC(), JPEG_DROPPED_MARKERS, minimalOrientationApp1(), PNG_DROPPED_CHUNKS (+13 more)

### Community 86 - "Community 86"
Cohesion: 0.14
Nodes (23): additionalData(), base64UrlDecode(), base64UrlEncode(), bufferSource(), decryptPresentToken(), keyOf(), PRESENT_IMAGE_HOSTS, PRESENT_TOKEN_MAX_ITEMS (+15 more)

### Community 87 - "Community 87"
Cohesion: 0.26
Nodes (15): WhoAnswers(), asRecord(), asText(), businessHoursLabel(), firstName(), firstReplyLabel(), GOOGLE_RATING_MAX_AGE_DAYS, GOOGLE_RATING_MIN_COUNT (+7 more)

### Community 88 - "Community 88"
Cohesion: 0.21
Nodes (20): errorLabel(), MockupGallery(), productUrl(), authValue(), mockup, renderGallery(), usuario, fetchProductsBySkus() (+12 more)

### Community 89 - "Community 89"
Cohesion: 0.10
Nodes (36): FeedItemActions(), openInBrowser(), save(), share(), FeedItemActionsProps, FeedItemSlot(), clearLongPress(), endPress() (+28 more)

### Community 90 - "Community 90"
Cohesion: 0.21
Nodes (15): availableOtpChannels(), OtpChannel, OtpRequest, OtpSender, otpSenderFor(), registerOtpSender(), registry, supabaseEmailOtp() (+7 more)

### Community 91 - "Community 91"
Cohesion: 0.06
Nodes (14): emptyReport, listPage, operatorUser, requestDetail, PNG_BYTES, product, reserved, user (+6 more)

### Community 92 - "Community 92"
Cohesion: 0.08
Nodes (34): IDEA_CLOSED_MESSAGE, IDEA_DAILY_LIMIT, IDEA_GLOBAL_ALERT_PERCENT, IDEA_GLOBAL_DAILY_LIMIT, IdeaDeps, IdeaRequest, ideaRequestSchema, offeredTechniques() (+26 more)

### Community 93 - "Community 93"
Cohesion: 0.11
Nodes (21): ACTIONS_PROVIDED, API_DIR, ENV_EXAMPLE_FILE, extractEnvNames(), extractViteConfigEnv(), findUndocumentedConfigEnvVars(), findUndocumentedEnvVars(), findUndocumentedWorkflowSecrets() (+13 more)

### Community 94 - "Community 94"
Cohesion: 0.12
Nodes (29): EMPTY_QUOTE_BRIEFING, clearQuoteDraft(), DraftStorage, draftStorage(), EMPTY_QUOTE_CONTACT, isQuoteContact(), legacyStorage(), loadQuoteDraft() (+21 more)

### Community 95 - "Community 95"
Cohesion: 0.12
Nodes (16): asksLessData(), asksLessMotion(), matchMediaSafe(), ShortVideo(), playWithSound(), toggleSound(), ShortVideoSource, MockIntersectionObserver (+8 more)

### Community 96 - "Community 96"
Cohesion: 0.17
Nodes (22): PositionBand, positionBand(), ActiveTrend, activeTrends(), dateFormat, idFromPath(), nextOccurrence(), parseTrendCards() (+14 more)

### Community 97 - "Community 97"
Cohesion: 0.09
Nodes (37): findDefaultCheckedConsentInputs(), findInputTags(), findMissingExperienceExits(), findNegativeResultLabels(), findPersuasionViolations(), foldText(), LIMITS, listInterfaceFiles() (+29 more)

### Community 98 - "Community 98"
Cohesion: 0.14
Nodes (17): CART, AnalyticsWindow, captureAnalytics(), CapturedAnalyticsEvent, containsInOrder(), expectFunnelSequence(), readAnalytics(), categories (+9 more)

### Community 99 - "Community 99"
Cohesion: 0.14
Nodes (22): BackToTop(), serializeFilterIds(), scrollBehavior(), scrollToTop(), readSearchDraft(), scheduleSearchDraft(), storage(), writeSearchDraft() (+14 more)

### Community 100 - "Community 100"
Cohesion: 0.23
Nodes (14): FeedShell(), FeedShellProps, FeedSkeleton(), offlineFeedItems(), useHeaderOffset(), selectFeedViewSession(), shouldTrackFeedItemView(), clearFeedViews() (+6 more)

### Community 101 - "Community 101"
Cohesion: 0.15
Nodes (22): AGENTS_FILE, baseSizes(), CLAUDE_FILE, currentSizes(), docFileNamesOnDisk(), DOCS_DIR, FILE_SHRINK_THRESHOLD, main() (+14 more)

### Community 102 - "Community 102"
Cohesion: 0.12
Nodes (18): briefingSchema, calendarDate, campaignSchema, checkLeadShape(), colorHex, commonFields, contactFields, contactPayloadSchema (+10 more)

### Community 103 - "Community 103"
Cohesion: 0.05
Nodes (78): DownloadPackButton(), download(), PackState, PRODUCT, { trackFunnelEvent }, colorSlug(), shareLink(), shareManyOrDownload() (+70 more)

### Community 104 - "Community 104"
Cohesion: 0.14
Nodes (17): assert(), cspDirective(), describeFailure(), runSmoke(), assertHtmlPage(), assertServerContent(), fetchWithRetry(), readLimited() (+9 more)

### Community 105 - "Community 105"
Cohesion: 0.12
Nodes (27): BUSINESS_CLOSE_HOUR, BUSINESS_OPEN_HOUR, BUSINESS_TIME_ZONE, businessHoursElapsed(), businessMinutesElapsed(), dayKey(), isBusinessDay(), localMidnightMs() (+19 more)

### Community 106 - "Community 106"
Cohesion: 0.11
Nodes (29): ideas, BreadcrumbItem, breadcrumbJsonLd(), catalogCollectionBreadcrumbs(), ideaIndexBreadcrumbs(), ideaLandingBreadcrumbs(), jsonLdGraph(), META_DESCRIPTION_MAX_LENGTH (+21 more)

### Community 107 - "Community 107"
Cohesion: 0.12
Nodes (40): budgetBandFromScale(), IDEA_AI_LABEL, IDEA_AUDIENCES, IDEA_BUDGET_BANDS, IDEA_DEADLINE_BANDS, IDEA_EMPTY_MESSAGE, IDEA_GUARDED_NOTE, IDEA_OPENING (+32 more)

### Community 108 - "Community 108"
Cohesion: 0.11
Nodes (27): ApproveActions(), copy(), mark(), requestQuote(), ApproveActionsProps, ApprovalPresentationProps, BreadcrumbItem, Breadcrumbs() (+19 more)

### Community 109 - "Community 109"
Cohesion: 0.13
Nodes (32): brandAssetStatuses, BUDGET_RANGE_OPTIONS, BUDGET_SCOPE_OPTIONS, budgetRanges, budgetScopes, deadlineFlexibilities, getQuoteBriefingValidationError(), normalizeQuoteBriefing() (+24 more)

### Community 110 - "Community 110"
Cohesion: 0.24
Nodes (12): APPROVAL_MERGE_LABEL, APPROVAL_REQUEST_LABEL, approvalRequestHref(), ApprovalRequestInput, buildDefaultWhatsAppHref(), buildSelectionWhatsAppHref(), buildSelectionWhatsAppMessage(), buildWhatsAppHref() (+4 more)

### Community 111 - "Community 111"
Cohesion: 0.12
Nodes (22): CANONICAL_PROJECT_ID, CatalogEnv, isPublicCatalogKey(), LEGACY_PRODUCT_RESOURCE, PUBLIC_PRODUCT_RESOURCE, resolveCatalogApiKey(), resolveCatalogOrigin(), resolveCatalogResource() (+14 more)

### Community 112 - "Community 112"
Cohesion: 0.19
Nodes (14): CardRequest, CardResponse, handler(), CAMPAIGN_CARD_HEIGHT, CAMPAIGN_CARD_WIDTH, campaignCardColor(), CampaignCardInput, campaignCardSvg() (+6 more)

### Community 113 - "Community 113"
Cohesion: 0.12
Nodes (15): A11Y_TAGS, titular, violacoesGraves(), A11Y_TAGS, semViolacoesGraves(), expectNoA11yViolations(), AxeBuilder, AxeBuilderOptions (+7 more)

### Community 114 - "Community 114"
Cohesion: 0.21
Nodes (20): API_BASE, BLOCK_END, BLOCK_START, buildReport(), collect(), createClient(), FUNNEL_STEPS, isoDate() (+12 more)

### Community 115 - "Community 115"
Cohesion: 0.16
Nodes (10): AppErrorBoundary, createIncidentId(), Props, State, describeErrorReason(), errorClass(), reportClientError(), { track } (+2 more)

### Community 116 - "Community 116"
Cohesion: 0.23
Nodes (21): clearFeedAffinityProfile(), emptyFeedAffinityProfile(), FEED_DWELL_MS, FEED_RANK_WINDOW, FEED_SIMILAR_CEILING, FeedAffinityAttributes, feedAffinityAttributes(), feedAffinityIsEmpty() (+13 more)

### Community 117 - "Community 117"
Cohesion: 0.15
Nodes (20): download(), exportMoments(), buildIcs(), compactDate(), escapeIcsText(), eventLines(), foldLine(), formatStamp() (+12 more)

### Community 118 - "Community 118"
Cohesion: 0.17
Nodes (25): approvalAuthorName(), ApprovalTokenPayload, approvalTokenPayload(), decodeApprovalToken(), campaignTokenText(), ApprovalCopyInput, ApprovalCover, approvalIssuedLabel() (+17 more)

### Community 119 - "Community 119"
Cohesion: 0.15
Nodes (21): aggregate(), anyFile(), appFiles, camadaDe(), cap(), closure(), componentes, dominioDe() (+13 more)

### Community 120 - "Community 120"
Cohesion: 0.11
Nodes (21): allMatches(), changelogTopo, composes, countLines(), dockerfiles, docsRaiz, docTitle(), envCitadas (+13 more)

### Community 121 - "Community 121"
Cohesion: 0.36
Nodes (6): KIT_AI_TEXT_LIMIT, KitPrompt(), pedirSugestao(), KitPromptProps, KitPromptResult, trackMock

### Community 122 - "Community 122"
Cohesion: 0.07
Nodes (40): ClearSelectionConfirm(), ClearSelectionConfirmProps, FeedReasonSheet(), BoxOpening(), BoxOpeningProps, OverlayCloseButton, OPTIONS, ShareOptionId (+32 more)

### Community 123 - "Community 123"
Cohesion: 0.20
Nodes (10): LinkBrand, linkBrand(), customerAdjustmentsEnabled, persistentSharedSelectionsEnabled, quoteDecisionGroupsEnabled, ApprovalPrintPage(), Phase, mocks (+2 more)

### Community 124 - "Community 124"
Cohesion: 0.12
Nodes (6): A11Y_TAGS, contrastOf(), paintOf(), parseRgb(), product, relativeLuminance()

### Community 125 - "Community 125"
Cohesion: 0.05
Nodes (62): baseDaApi(), CAMPO_TODO, CHAVES_OBRIGATORIAS, CODIGO_DE_ERRO, conferirForma(), conferirOrigem(), consultarApi(), contarRpcNoCodigo() (+54 more)

### Community 126 - "Community 126"
Cohesion: 0.15
Nodes (16): describeUnavailableCommit(), ledgerPath, parseCsv(), root, runGit(), states, validateLedger(), fixtureRepository() (+8 more)

### Community 127 - "Community 127"
Cohesion: 0.15
Nodes (15): findLineDrift(), fixLineDrift(), INVENTORY_PATH, listCodeFiles(), main(), readInventoryFromDisk(), REQUIRED, ROOT (+7 more)

### Community 128 - "Community 128"
Cohesion: 0.18
Nodes (17): BackofficeSuppressionLookup(), BOUNCE_REASON_LABELS, bounceReasonLabel(), CHANNEL_LABELS, channelsLabel(), dateLabel(), LookupResult, SuppressionResult() (+9 more)

### Community 129 - "Community 129"
Cohesion: 0.21
Nodes (14): canonicalImage(), catalogKey(), catalogMinimum(), CatalogRow, CatalogVariant, catalogVariants(), normalizedColorName(), reconcileQuoteItems() (+6 more)

### Community 130 - "Community 130"
Cohesion: 0.13
Nodes (20): ProductFeedItem(), save(), context, item, mocks, mockup, product, renderItem() (+12 more)

### Community 131 - "Community 131"
Cohesion: 0.22
Nodes (16): findUnregisteredRoots(), findUnregisteredVersionedRoots(), listAssetsFromDisk(), listVersionedAssets(), main(), pngDimensions(), readAsset(), readRegistryFromDisk() (+8 more)

### Community 132 - "Community 132"
Cohesion: 0.23
Nodes (17): SessionStartTracker(), ReturnDayBand, SessionReturn, clearReturning(), markSessionActivity(), needsNewSession(), readSession(), returnDayBand() (+9 more)

### Community 133 - "Community 133"
Cohesion: 0.16
Nodes (22): KNOWLEDGE_INDEX_RELATIVE, readKnowledgeIndex(), buildKnowledge(), checkKnowledge(), DIR, OUTPUT, ROOT, buildKnowledgeIndex() (+14 more)

### Community 134 - "Community 134"
Cohesion: 0.14
Nodes (19): saveFirstQuizAnswer(), fnv1a(), quoteBriefingFingerprint(), QuoteBriefingFingerprintInput, readLastSentBriefing(), rememberSentBriefing(), SIMILAR_BRIEFING_WINDOW_MS, similarBriefingNotice() (+11 more)

### Community 135 - "Community 135"
Cohesion: 0.10
Nodes (28): FIELDS_FIXTURE, FIXTURE, normalizerAccepts(), payloadOf(), SHAPE_CASES, buildCaseRequest(), common, configureLeadEnvironment() (+20 more)

### Community 136 - "Community 136"
Cohesion: 0.27
Nodes (13): handler(), hasAllowedOrigin(), hasControlCharacter(), header(), isSafeProposalPath(), proposalPayload(), signedStorageUrl(), userApiKey() (+5 more)

### Community 137 - "Community 137"
Cohesion: 0.23
Nodes (15): ALIASES_PATH, baseDoCatalogo(), chaveDoCatalogo(), coletarFontes(), coletarSkus(), conferirLinks(), conferirSkusNaView(), CURADOS_PATH (+7 more)

### Community 138 - "Community 138"
Cohesion: 0.27
Nodes (13): QuestionFeedItem(), context, item, clean(), JourneyIdentity, loadJourneyIdentity(), saveJourneyIdentity(), gravarNaSessao() (+5 more)

### Community 139 - "Community 139"
Cohesion: 0.15
Nodes (16): brandLogoSource(), cache, carregar(), chave(), clearMockupCache(), Compose, MOCKUP_FALLBACK_AREA, mockupCacheSize() (+8 more)

### Community 140 - "Community 140"
Cohesion: 0.24
Nodes (15): ProductApplications(), CAMPAIGN_AUDIENCE_IDEAS, CAMPAIGN_MOMENT_IDEAS, DURABLE_MATERIALS, formatQuantity(), isDurable(), MATERIAL_LABELS, normalizeMaterial() (+7 more)

### Community 141 - "Community 141"
Cohesion: 0.27
Nodes (8): ProductLimits(), product, ENGRAVING_LABEL, engravingLabel(), formatDays(), ProductLimit, productLimits(), base

### Community 142 - "Community 142"
Cohesion: 0.22
Nodes (13): evaluateSoakGoals(), isQueuedDelivery(), isTerminalDelivery(), main(), maxBackoffBeforeAttemptMs(), parseSoakConfig(), percentile(), psql() (+5 more)

### Community 143 - "Community 143"
Cohesion: 0.33
Nodes (5): cartItems, clearImportedLocalState, localCampaignBrief, peekLocalState, saveMySelection

### Community 144 - "Community 144"
Cohesion: 0.24
Nodes (14): UsageQuickCheck(), fraseDoUso(), Frequencia, FREQUENCIA_FRASE, Onde, ONDE_FRASE, PERGUNTA_FREQUENCIA, PERGUNTA_ONDE (+6 more)

### Community 145 - "Community 145"
Cohesion: 0.23
Nodes (13): ActiveBrand, BrandKitContext, BrandKitValue, SEM_MARCA, useBrandKit(), BrandKitProvider(), fromDraft(), fromKit() (+5 more)

### Community 146 - "Community 146"
Cohesion: 0.17
Nodes (15): SiteQuoteDetail, SiteQuoteProposal, BackofficePage(), detail, HistoryProbe(), listItem, mocks, renderQueue() (+7 more)

### Community 147 - "Community 147"
Cohesion: 0.22
Nodes (19): allowedNumbers(), composeIdeaPaths(), ComposeInput, fallbackPaths(), IDEA_PATHS, IDEA_SKUS_PER_PATH, IdeaModelOutput, ideaModelSchema (+11 more)

### Community 148 - "Community 148"
Cohesion: 0.20
Nodes (16): baseOf(), byCount(), convencoes, flags, git(), gitInfo, gitInfoCommit(), graphify (+8 more)

### Community 149 - "Community 149"
Cohesion: 0.17
Nodes (13): CP1252, desfazer(), EXTENSIONS, FILES, findMojibake(), listarArquivos(), main(), PADRAO (+5 more)

### Community 150 - "Community 150"
Cohesion: 0.28
Nodes (8): ScrollManager(), browserScrollRestorationAdapter(), loadScrollPositions(), restoreScrollPosition(), saveScrollPositions(), ScrollRestorationAdapter, sessionStorageOrNull(), scenario()

### Community 151 - "Community 151"
Cohesion: 0.24
Nodes (14): pickPrimary(), pickSecondary(), swatchOf(), Bucket, bucketAverage(), checkContrast(), contrastRatio(), extractPalette() (+6 more)

### Community 152 - "Community 152"
Cohesion: 0.14
Nodes (12): code, DIRS, head, lines, now, PLANS, planText(), rows (+4 more)

### Community 153 - "Community 153"
Cohesion: 0.14
Nodes (14): appShellFunctions, arquivosJs(), funcNames, functionHtml, functionsDir, porFuncao, quebrados, read() (+6 more)

### Community 154 - "Community 154"
Cohesion: 0.30
Nodes (13): ShareLandingTracker(), ShareLandingOrigin, forgetShareLanding(), ORIGINS, RememberedShareLanding, rememberedShareLanding(), rememberShareOrigin(), safeLandingPath() (+5 more)

### Community 155 - "Community 155"
Cohesion: 0.25
Nodes (13): contrastAgainstPaper(), magazineAccentContrast(), PAPER_LUMINANCE, parseMagazineHex(), readableMagazineAccent(), relativeLuminance(), toHex(), toLinear() (+5 more)

### Community 156 - "Community 156"
Cohesion: 0.43
Nodes (7): FEED_OVERSCAN, FeedPosition, FeedWindow, readSavedPosition(), savePosition(), useFeedPosition(), prefersReducedMotion()

### Community 157 - "Community 157"
Cohesion: 0.24
Nodes (13): CATEGORY_SIGNALS, categoryKey(), MATERIAL_SIGNALS, productSignals(), Signal, SWIPE_STYLES, swipeStyle(), SwipeStyleBasis (+5 more)

### Community 158 - "Community 158"
Cohesion: 0.33
Nodes (13): escapeHtml(), fallbackPageShell(), jsonForScript(), PublicPageMetadata, renderPageShell(), renderServerContent(), replaceTag(), ServerContent (+5 more)

### Community 159 - "Community 159"
Cohesion: 0.32
Nodes (9): SectorDemand(), SectorDemandProps, categoryLabel(), demandSentence(), loadSectorDemand(), SECTOR_DEMAND_ENDPOINT, SECTOR_DEMAND_MIN_ORDERS, SectorDemand (+1 more)

### Community 160 - "Community 160"
Cohesion: 0.26
Nodes (12): COLUMNS, compact(), DEFAULT_OUT, DEFAULT_SHEET, empty(), importSheet(), list(), number() (+4 more)

### Community 161 - "Community 161"
Cohesion: 0.31
Nodes (10): buildAddSql(), buildDeactivateSql(), dollarLiteral(), hasControlChar(), main(), runGuard(), runOperatorCommand(), USAGE (+2 more)

### Community 162 - "Community 162"
Cohesion: 0.29
Nodes (14): CampaignFinder(), beginEditFromSummary(), cancelEdit(), editStep(), exploreCatalogWithoutBriefing(), focusBlock(), openSummary(), removeSelection() (+6 more)

### Community 163 - "Community 163"
Cohesion: 0.29
Nodes (10): BASELINE_PATH, blobsOfRef(), findOrphans(), git(), main(), objectsOf(), readBaseline(), ROOT (+2 more)

### Community 164 - "Community 164"
Cohesion: 0.26
Nodes (12): contentLayers(), fetchCatalogPreview(), fetchPublicProduct(), galleryFirstImage(), imageCandidates(), NETWORK_TIMEOUT_MS, productMetadata(), PublicCatalogPreviewRow (+4 more)

### Community 165 - "Community 165"
Cohesion: 0.27
Nodes (11): feedMediaOf(), loadPoster(), loadVideo(), MAX_PRELOADED_VIDEOS, posters, preloadedFeedMedia(), preloadFeedWindow(), resetFeedPreload() (+3 more)

### Community 166 - "Community 166"
Cohesion: 0.28
Nodes (10): ATTACHMENT_AND_PROPOSAL_MESSAGES, attachmentOrProposalErrorMessage(), isUncertain(), KNOWN_DEFINITIVE_CODES, savedNotice(), uncertaintyMessage(), VisitorErrorContext, VisitorErrorInput (+2 more)

### Community 167 - "Community 167"
Cohesion: 0.17
Nodes (5): compressible(), healthy(), script, scriptSource, workspaces

### Community 168 - "Community 168"
Cohesion: 0.33
Nodes (11): ALLOWED_CAPITALIZED, AllowedNumbers, checkCompanies(), checkNumbers(), checkPromises(), checkText(), GuardFinding, guardIdeaText() (+3 more)

### Community 169 - "Community 169"
Cohesion: 0.06
Nodes (19): configs, { req, dir }, root, temporary, ts, BASE_ROW, acharBinarios(), MIGRATIONS (+11 more)

### Community 170 - "Community 170"
Cohesion: 0.15
Nodes (22): FeedPage, MobileHomeGate(), renderGate(), allFeatureFlagsOff(), FEATURE_FLAG_VALUES, FeatureFlag, featureFlagEnabled(), featureFlagsSnapshot() (+14 more)

### Community 171 - "Community 171"
Cohesion: 0.19
Nodes (12): approvals, campaigns, cardHtml(), cartoes, escapeHtml(), fontFace(), kits, magazines (+4 more)

### Community 172 - "Community 172"
Cohesion: 0.24
Nodes (7): Call, GITHUB_SCRIPT_SHA, Harness, Issue, pinnedActions(), read(), runScript()

### Community 173 - "Community 173"
Cohesion: 0.20
Nodes (6): DecodedPng, decodePng(), openProduct(), product, seedSelection(), selectionItems()

### Community 174 - "Community 174"
Cohesion: 0.18
Nodes (11): aliasesFor(), componentFile(), dirOf(), edges, exists(), isAliasSpec(), isCurrentSql(), migDir (+3 more)

### Community 175 - "Community 175"
Cohesion: 0.23
Nodes (7): handler(), VercelRequest, VercelResponse, MANAGED, ResponseDouble, responseDouble(), VALID_SALT

### Community 176 - "Community 176"
Cohesion: 0.24
Nodes (6): emergencyPageShell(), unavailableProductShell(), handler(), VercelRequest, VercelResponse, description()

### Community 177 - "Community 177"
Cohesion: 0.38
Nodes (10): isCatalogProduct(), loadCatalogComparison(), loadComparisonIds(), MAX_COMPARISON_ITEMS, normalizeComparison(), readSnapshots(), saveCatalogComparison(), StoredComparison (+2 more)

### Community 178 - "Community 178"
Cohesion: 0.38
Nodes (9): applyMagazineOrder(), defaultKeyOf(), MagazineItemKeyOf, MagazineItemTuning, moveMagazineItem(), reconcileMagazineOrder(), items, TuneableMagazineItem (+1 more)

### Community 179 - "Community 179"
Cohesion: 0.36
Nodes (4): handler(), robotsBody(), VercelRequest, VercelResponse

### Community 180 - "Community 180"
Cohesion: 0.33
Nodes (8): lerArquivo(), lerLugar(), montarGoogle(), paraAtendimento(), principal(), procurarLugar(), RAIZ, VALIDO

### Community 181 - "Community 181"
Cohesion: 0.22
Nodes (4): ApprovalPresentation(), item(), items, setup()

### Community 182 - "Community 182"
Cohesion: 0.42
Nodes (9): recognitionCtor(), SpeechCtor, SpeechRecognitionAlternativeLike, SpeechRecognitionEventLike, SpeechRecognitionLike, SpeechRecognitionResultLike, VoiceInput(), VoiceInputProps (+1 more)

### Community 183 - "Community 183"
Cohesion: 0.38
Nodes (5): RouteAnnouncer(), montar(), Navegador(), TITLE_APPLIED_EVENT, TITLE_FALLBACK_MS

### Community 184 - "Community 184"
Cohesion: 0.33
Nodes (8): categories, isCategoryQuery(), isProductQuery(), mockCatalog(), params(), productRow(), products, recordRequests()

### Community 185 - "Community 185"
Cohesion: 0.31
Nodes (8): categories, feedProducts, installVitals(), measure(), pages, product, WebVitals, path()

### Community 186 - "Community 186"
Cohesion: 0.44
Nodes (7): chaveDia(), diasUteisEntre(), diaUtil(), listarPrs(), pendenciasConteudo(), principal(), SLA_DIAS_UTEIS

### Community 187 - "Community 187"
Cohesion: 0.44
Nodes (10): CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables (+2 more)

### Community 188 - "Community 188"
Cohesion: 0.14
Nodes (19): clearKitDraft(), hasKitContent(), KitDraft, KitDraftComponent, kitDraftFromState(), KitTemplateOption, loadKitDraft(), saveKitDraft() (+11 more)

### Community 189 - "Community 189"
Cohesion: 0.22
Nodes (8): token(), item, jsonResponse(), kitItem, logoFetchMock(), request(), responseDouble(), secondKitItem

### Community 190 - "Community 190"
Cohesion: 0.31
Nodes (8): FeedNoveltyItem, NOVELTY_FEED_LIMIT, noveltyFeedItem(), recentNovelties(), NOW, product(), timestampOf(), WEEK_NOVELTY_DAYS

### Community 191 - "Community 191"
Cohesion: 0.43
Nodes (4): PRESENT_QR_ERROR_CORRECTION_LEVEL, PresentQr(), presentQrPath(), PresentQrProps

### Community 192 - "Community 192"
Cohesion: 0.87
Nodes (3): RouteSkeleton(), RouteSkeletonKind, routeSkeletonKind()

### Community 193 - "Community 193"
Cohesion: 0.68
Nodes (6): cohortFor(), ExperimentCohort, experimentCohort(), experimentProperties(), experimentsEnabled(), readVisitorId()

### Community 194 - "Community 194"
Cohesion: 0.29
Nodes (5): COVER, coverToken(), GARRAFA, ITEMS, MOCHILA

### Community 195 - "Community 195"
Cohesion: 0.29
Nodes (9): PASSWORD_STRENGTH_LABELS, passwordRules(), passwordStrength(), providerPasswordError(), SetPasswordPage(), submit(), mocks, renderPage() (+1 more)

### Community 196 - "Community 196"
Cohesion: 0.27
Nodes (7): authValue(), canvas, originalImageBitmap, renderBrand(), usuario, TechniqueGroup, techniqueGroup()

### Community 197 - "Community 197"
Cohesion: 0.62
Nodes (5): auditContract(), declaredEvents(), emittedEvents(), readAnalyticsBaseline(), sourceFiles()

### Community 198 - "Community 198"
Cohesion: 0.29
Nodes (5): deleteMyMoment, listMyMoments, renderComponent(), saveMyMoment, trackFunnelEvent

### Community 199 - "Community 199"
Cohesion: 0.33
Nodes (5): config, handlerPath(), repoRoot, routeSource(), VercelConfig

### Community 200 - "Community 200"
Cohesion: 0.42
Nodes (5): whiteToAlpha(), whiteToAlphaCanvas(), whiteToAlphaFromUrl(), WhiteToAlphaOptions, WhiteToAlphaResult

### Community 201 - "Community 201"
Cohesion: 0.60
Nodes (5): base64url(), looksLikeApiKey(), main(), signHs256(), USAGE

### Community 202 - "Community 202"
Cohesion: 0.44
Nodes (7): isCatalogKit(), isWithinNoveltyWindow(), normalized(), productBadgeConfig, ProductBadgeKind, resolveProductBadge(), USAGE_BADGE_MINIMO

### Community 203 - "Community 203"
Cohesion: 0.62
Nodes (3): FeedJourneyChip(), hasChosenJourney(), journeyName()

### Community 205 - "Community 205"
Cohesion: 0.28
Nodes (5): indexShell, parse(), readableBody(), responseDouble(), sitePage()

### Community 206 - "Community 206"
Cohesion: 0.15
Nodes (17): CustomerRoute(), CustomerAccessReport, customerStatusOptions, downloadMyData(), AccountContent(), apply(), submit(), countLabel() (+9 more)

### Community 207 - "Community 207"
Cohesion: 0.36
Nodes (7): FEED_RENDERERS, feedAnalyticsType(), FeedItemKind, feedRendererFor(), isFeedItemKind(), product, samples

### Community 209 - "Community 209"
Cohesion: 0.39
Nodes (6): defaultQuoteQuantity(), previewItemFromProduct(), previewItemsFromProducts(), product(), quoteItemKey(), openMagazine()

### Community 210 - "Community 210"
Cohesion: 0.71
Nodes (5): dayLabel(), MomentReminderEntry, momentReminderHref(), momentReminderMessage(), upcomingMoments()

### Community 212 - "Community 212"
Cohesion: 0.50
Nodes (3): chunkFailuresReported, reportChunkFailure(), track

### Community 213 - "Community 213"
Cohesion: 0.50
Nodes (4): agents, contexto, pinnedSupabaseCli(), read()

### Community 214 - "Community 214"
Cohesion: 0.50
Nodes (4): arquivosCss(), classesPorContexto(), RAIZ, SO_RESPONSIVAS

### Community 218 - "Community 218"
Cohesion: 0.67
Nodes (3): envUsadas, isSrc(), routeFiles

## Lacunas de conhecimento — filtro do projeto
- **2878 nós de baixa conectividade:** `MemoryStore`, `ResponseDouble`, `CuratedPagePreview`, `VercelRequest`, `VercelRequest` (+2873 outros)
  Possuem no máximo uma relação estrutural depois de excluir dependências externas e arquivos de configuração. A métrica orienta revisão; não comprova código morto.
- **3 comunidades pequenas (menos de 3 nós relevantes) omitidas do relatório principal.** Elas continuam disponíveis no grafo interativo e no JSON.
- **3 nós de dependências/configuração excluídos desta métrica.**
- **82 nós conceituais ou sem arquivo-fonte local excluídos desta métrica.**
## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `trackFunnelEvent()` connect `Community 108` to `Community 1`, `Community 130`, `Community 3`, `Community 132`, `Community 7`, `Community 8`, `Community 12`, `Community 16`, `Community 19`, `Community 20`, `Community 21`, `Community 23`, `Community 154`, `Community 27`, `Community 26`, `Community 162`, `Community 166`, `Community 44`, `Community 46`, `Community 52`, `Community 54`, `Community 56`, `Community 60`, `Community 193`, `Community 66`, `Community 196`, `Community 68`, `Community 70`, `Community 69`, `Community 72`, `Community 71`, `Community 75`, `Community 206`, `Community 79`, `Community 81`, `Community 82`, `Community 83`, `Community 212`, `Community 84`, `Community 89`, `Community 90`, `Community 94`, `Community 95`, `Community 96`, `Community 99`, `Community 100`, `Community 103`, `Community 106`, `Community 107`, `Community 115`, `Community 117`, `Community 118`, `Community 121`, `Community 122`, `Community 123`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `trackFunnelEvent()` (e.g. with `MyKits.test.tsx` and `MyMagazines.test.tsx`) actually correct?**
  _`trackFunnelEvent()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `BackdropEvent`, `ColorFilterOption`, `MaterialFilterOption` to the rest of the system?**
  _18 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.0190865712338105 - nodes in this community are weakly interconnected._
- **Why does `Seo()` connect `Community 70` to `Community 1`, `Community 3`, `Community 7`, `Community 8`, `Community 10`, `Community 12`, `Community 16`, `Community 20`, `Community 26`, `Community 44`, `Community 46`, `Community 52`, `Community 183`, `Community 56`, `Community 57`, `Community 60`, `Community 65`, `Community 67`, `Community 195`, `Community 71`, `Community 72`, `Community 75`, `Community 205`, `Community 206`, `Community 90`, `Community 94`, `Community 96`, `Community 106`, `Community 107`, `Community 108`, `Community 118`, `Community 122`, `Community 123`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.04951923076923077 - nodes in this community are weakly interconnected._
- **Why does `CatalogProduct` connect `Community 54` to `Community 1`, `Community 130`, `Community 3`, `Community 6`, `Community 7`, `Community 140`, `Community 141`, `Community 26`, `Community 27`, `Community 29`, `Community 157`, `Community 32`, `Community 46`, `Community 177`, `Community 56`, `Community 188`, `Community 60`, `Community 190`, `Community 69`, `Community 70`, `Community 75`, `Community 207`, `Community 209`, `Community 82`, `Community 83`, `Community 88`, `Community 89`, `Community 99`, `Community 103`, `Community 106`, `Community 109`, `Community 116`, `Community 122`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._