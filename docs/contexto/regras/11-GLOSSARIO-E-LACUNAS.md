# 11 · GLOSSÁRIO, DADOS DE REFERÊNCIA E LACUNAS

> Gerado automaticamente por AI Context Sync v1.3.2 · commit `84cd82e27c` · branch `main` · 2026-12-31 19:33 UTC
> Não edite à mão — regras humanas vão em `manual/`.

## Glossário do domínio (entidades do sistema)

| Termo | Significado / valores | Tamanho | Origem |
|---|---|---|---|
| `contratos_produzidos` | _(sem COMMENT ON TABLE — significado não documentado)_ | 5 colunas | migration |
| `evento_destinos` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `evento_inbox` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `evento_inbox_erros` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `evento_publicacao_falha` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `outbox` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `outbox_entregas` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `site_private.admin_audit_log` | Etapa 36: audita escritas em tabelas de negócio feitas por qualquer role além de site_api/service_role — ou seja, fora do caminho normal da API (Studio, SQL manual). Não registra o conteúdo da linha, só que uma escrita aconteceu, quem e quando. | 7 colunas | migration |
| `site_private.admin_ddl_log` | Etapa 36: DDL (create/alter/drop) fora do fluxo de migrations do CLI. Toda migration legítima também aparece aqui — não é um sinal de problema por si só, é o registro bruto para cruzar com o histórico de migrations quando precisar auditar. | 6 colunas | migration |
| `site_private.approval_events` | Z-216: reacoes de quem abriu o link de aprovacao (aprovo, quero-mudar, aprovo-com-ressalva). Sem dado pessoal obrigatorio. O token nao tem chave estrangeira de proposito: a resposta fica mesmo depois que o link vence. | 7 colunas | migration |
| `site_private.client_errors` | Erros do cliente sem dado pessoal (só classe, rota redigida, motivo técnico e código do incidente). Alimenta o aviso de falha do E140. | 10 colunas | migration |
| `site_private.commercial_audit_log` | Trilha append-only das escritas feitas pelo back-office (F-03): quem mudou o quê e quando. Não é permanente: a FK (on delete cascade, em quote_request_id e em contact_request_id) apaga a linha junto com o pedido a que pertence, ao vencer a retenção dele. Sem policy para anon/authenticated; leitura só por service_role. | 8 colunas | migration |
| `site_private.commercial_operators` | Allowlist do back-office comercial (F-03). Só service_role escreve; as RPCs de escrita comercial recusam chamador fora daqui, mesmo com JWT válido. | 5 colunas | migration |
| `site_private.consent_receipts` | Recibo do aceite do aviso de privacidade no envio do pedido. Sem prazo próprio: a FK (on delete cascade) apaga o recibo junto com o pedido de orçamento ou de contato a que pertence. | 9 colunas | migration |
| `site_private.contact_requests` | Pedido de contato rápido (LGPD art. 7º V/IX). Guardado por 24 meses a partir do envio (coluna retention_until), no mesmo prazo e pelo mesmo cron do pedido de orçamento. | 16 colunas | migration |
| `site_private.cron_heartbeats` | Heartbeat dos crons do site (F-87). Uma linha por cron agendado em vercel.json; escrita so pela RPC record_cron_heartbeat. | 7 colunas | migration |
| `site_private.customer_brand_kits` | Identidade visual da empresa do titular: logotipo e cores. Limite 5/conta.  | 8 colunas | migration |
| `site_private.customer_briefing_assets` | Logos e referências privadas em PNG, JPEG ou WebP. PDFs ficam bloqueados até existir análise estrutural/CDR isolada e antimalware. | 12 colunas | migration |
| `site_private.customer_data_vault` | Cofre: copia integral de cada linha mudada por pedido de apagamento (com protocolo) ou excluida pela pessoa na conta (sem protocolo). Sem acesso por API, painel ou service_role; so o administrador do banco. | 7 colunas | migration |
| `site_private.customer_kits` | Kit de brindes montado pelo titular. Limite 20/conta.  | 10 colunas | migration |
| `site_private.customer_magazines` | Revista digital gerada pelo titular. Limite 20/conta.  | 13 colunas | migration |
| `site_private.customer_mockups` | Mockup "ver com minha marca" salvo. Limite 50/conta.  | 7 colunas | migration |
| `site_private.customer_moments` | Datas da empresa salvas pelo titular. Limite 50/conta.  | 8 colunas | migration |
| `site_private.customer_occasion_favorites` | IDs de datas comemorativas escolhidas pelo titular. A lista editorial fica no frontend; a conta guarda somente o ID e o vínculo é apagado com auth.users. | 4 colunas | migration |
| `site_private.customer_profiles` | Perfil do titular na Área do Cliente (nome e empresa). Sem purga automática por inatividade hoje; sai quando a conta é excluída (FK on delete cascade de auth.users) ou quando o titular pede o apagamento dos seus dados (public.erase_customer_data). | 6 colunas | migration |
| `site_private.customer_selections` | Rascunhos privados do titular, sem preço nem estoque. A FK apaga ao excluir a conta; pedido de apagamento do titular remove via trigger do perfil; arquivados são purgados após 90 dias. | 9 colunas | migration |
| `site_private.erased_customer_identities` | Túmulos SHA-256 irreversíveis de identidades apagadas por solicitação LGPD; impedem a reapropriação posterior do histórico sem preservar o e-mail. | 4 colunas | migration |
| `site_private.notification_deliveries` | Auditoria de entregas futuras. WhatsApp exige consentimento específico antes da criação do registro. Etapa 40: fillfactor 80 deixa espaço para HOT updates nos vários updates por linha (claim, aceite, finalização, webhook); autovacuum mais agressivo que o padrão (20%) evita acúmulo de tuplas mortas. | 23 colunas | migration |
| `site_private.notification_provider_events` | Deduplicação de eventos de webhook de entrega/devolução (Etapa 30). Sem conteúdo pessoal — apenas ids de correlação do provedor. | 8 colunas | migration |
| `site_private.pii_read_audit_log` | PF-34: audita leituras (SELECT) de colunas de contato do titular em tabelas de PII. Não armazena o valor lido, só que uma leitura aconteceu, para quem, quando, quantas linhas e com qual filtro. | 10 colunas | migration |
| `site_private.privacy_notice_versions` | Versões do aviso de privacidade aceitas em create_site_quote_request/create_site_contact_request (D8). accepted_until nulo = vigente, sem prazo; preenchido = aceita só até essa data. | 3 colunas | migration |
| `site_private.proposal_documents` | Proposta publicada para o titular baixar. Sem prazo próprio: a FK (on delete cascade) apaga o registro junto com o pedido de orçamento; o arquivo no Storage segue a mesma rotina do cron de retenção. | 10 colunas | migration |
| `site_private.quote_adjustment_requests` | Pedido de ajuste feito pelo titular autenticado sobre um orçamento. Sem prazo próprio: a FK (on delete cascade) apaga o registro junto com o pedido de orçamento. | 8 colunas | migration |
| `site_private.quote_items` | Snapshot do produto no instante do briefing; sem FK entre projetos Supabase. | 23 colunas | migration |
| `site_private.quote_loss_reasons` | _(sem COMMENT ON TABLE — significado não documentado)_ | 5 colunas | migration |
| `site_private.quote_request_events` | Linha do tempo do pedido (recebido, mudança de status, mensagem, proposta publicada). Sem prazo próprio: a FK (on delete cascade) apaga os eventos junto com o pedido de orçamento. | 9 colunas | migration |
| `site_private.quote_requests` | Pedido de orçamento (LGPD art. 7º V/IX). Guardado por 24 meses a partir do envio (coluna retention_until); depois é apagado pelo cron de retenção (public.finalize_site_data_retention). | 20 colunas | migration |
| `site_private.rate_limit_buckets` | Etapa 30: UNLOGGED de propósito — só hash + contador efêmero, purgado pela retenção diária. Perda em crash reseta uma janela de rate limit, não é um problema de integridade. | 5 colunas | migration |
| `site_private.shared_selection_rate_limits` | Etapa 30: UNLOGGED de propósito — mesmo racional de rate_limit_buckets. | 4 colunas | migration |
| `site_private.shared_selections` | Link de seleção compartilhada, opaco e revogável. Expira sozinho em até 30 dias (coluna expires_at) ou antes, se revogado. | 10 colunas | migration |
| `site_private.site_rate_limits` | Contadores de uso por chave e janela deslizante.  | 4 colunas | migration |
| `site_private.status_transitions` | Transições administrativas válidas por entidade (Etapa 8). Fonte única de verdade para os triggers enforce_status_transition; qualquer update de status fora desta tabela é rejeitado com 22023. | 3 colunas | migration |
| `site_private.storage_deletion_queue` | Fila mínima de objetos privados para remoção pela Storage API; não contém conteúdo do arquivo. | 3 colunas | migration |
| `site_private.subject_right_requests` | Trilha do exercicio dos direitos do titular (LGPD art. 18) na Area do Cliente: access, export, correct, delete e revoke_consent. Vinculada a conta e removida pelo cascade de auth.users; o registo persistente do apagamento e o tombstone irreversivel em erased_customer_identities. | 4 colunas | migration |
| `AiAgentKey` (TS) | ideias \| kit \| copy |  | `api/_lib/aiProvider.ts` |
| `FieldIssueCode` (TS) | required \| invalid_type \| invalid_format \| invalid_value \| out_of_range \| below_minimum \| duplicate \| empty \| consent_required |  | `api/_lib/apiError.ts` |
| `CommercialAlertChannel` (TS) | webhook \| email |  | `api/_lib/commercialTeamAlerts.ts` |
| `CommercialAlertResult` (TS) | sent \| pending |  | `api/_lib/commercialTeamAlerts.ts` |
| `ContractVersion` (TS) | v1 \| v2 |  | `api/_lib/contractVersion.ts` |
| `LeadKind` (TS) | quote \| contact |  | `api/_lib/contracts.ts` |
| `CronName` (TS) | retention \| notifications \| commercial-alerts |  | `api/_lib/cronHeartbeats.ts` |
| `ProviderEventApplyReason` (TS) | duplicate \| delivery_not_found \| delivery_state_already_set |  | `api/_lib/siteDatabase.ts` |
| `MotivoDaEspera` (TS) | aguardando_assumir \| titular_retirou_consentimento \| marcado_como_spam \| sem_desfecho |  | `api/_lib/vigiaDoComercial.ts` |
| `WebhookEventVersion` (TS) | v1 \| v2 |  | `api/_lib/webhookVersion.ts` |
| `SHARED_SELECTION_ACTIONS` (TS) | 'create', 'read', 'revoke', 'approval-response', 'approval-responses', 'link-request', 'present' |  | `api/_lib/schemas/sharedSelection.ts` |
| `CatalogEditorialStatus` (TS) | published \| draft \| retired |  | `shared/catalogEditorial.ts` |
| `IDEA_BUDGET_BANDS` (TS) | { value: 'ate-2-mil', label: 'Até R$ 2 mil' }, { value: '2-a-10-mil', label: 'R$ 2 mil a 10 mil' }, { value: '10-a-30-mil', label: 'R$ 10 mil a 30 mil' }, { value: 'acima-30-mil', label: 'Acima de R$ 30 mil' }, { value: 'a-definir', label: 'Ainda não sei' }, |  | `shared/ideaBands.ts` |
| `IDEA_QUANTITY_BANDS` (TS) | { value: 'ate-50', label: 'Até 50 peças' }, { value: '51-200', label: '51 a 200 peças' }, { value: '201-500', label: '201 a 500 peças' }, { value: '501-2-mil', label: '501 a 2 mil peças' }, { value: 'acima-2-mil', label: 'Mais de 2 mil peças' }, { value: 'a-definir', label: 'Ainda não sei' }, |  | `shared/ideaBands.ts` |
| `IDEA_AUDIENCES` (TS) | { value: 'colaboradores', label: 'Colaboradores' }, { value: 'clientes', label: 'Clientes' }, { value: 'lideranca', label: 'Liderança' }, { value: 'parceiros', label: 'Parceiros' }, { value: 'publico-evento', label: 'Público de evento' }, { value: 'a-definir', label: 'Ainda não sei' }, |  | `shared/ideaBands.ts` |
| `IDEA_DEADLINE_BANDS` (TS) | { value: 'ate-15-dias', label: 'Até 15 dias' }, { value: 'ate-1-mes', label: 'Até 1 mês' }, { value: '1-a-3-meses', label: '1 a 3 meses' }, { value: 'acima-3-meses', label: 'Mais de 3 meses' }, { value: 'a-definir', label: 'Sem data definida' }, |  | `shared/ideaBands.ts` |
| `IDEA_ORIGINS` (TS) | 'pagina', 'quiz', 'swipe', 'dica' |  | `shared/ideaBands.ts` |
| `IdeaLandingId` (TS) | onboarding \| eventos \| clientes-vip \| sustentaveis |  | `shared/ideaLandingPages.ts` |
| `KitAiMode` (TS) | kit \| identity |  | `shared/kitAi.ts` |
| `KIT_IDENTITY_ICONS` (TS) | 'Gift', 'Package', 'Heart', 'Star', 'Sparkles', 'Coffee', 'Briefcase', 'Award', 'Leaf', 'Sun', 'Home', 'Users', 'Rocket', 'BookOpen', 'Smile', 'Zap', |  | `shared/kitAi.ts` |
| `KIT_IDENTITY_COLORS` (TS) | 'amarelo', 'azul', 'verde', 'laranja', 'rosa', 'roxo', 'turquesa', 'grafite', |  | `shared/kitAi.ts` |
| `KnowledgeKind` (TS) | tecnica \| material \| caixa \| prazo \| minimo |  | `shared/knowledge.ts` |
| `EXPERIENCE_EXIT_VALUES` (TS) | 'catalogo', 'contato' |  | `shared/persuasionLimits.ts` |
| `CampaignMoment` (TS) | onboarding \| evento \| relacionamento \| reconhecimento \| sazonal |  | `src/types.ts` |
| `CampaignAudience` (TS) | clientes \| colaboradores \| lideranca \| parceiros \| publico-evento |  | `src/types.ts` |
| `CampaignScale` (TS) | ate-50 \| 51-200 \| 201-500 \| 500-mais |  | `src/types.ts` |
| `CampaignMood` (TS) | util \| premium \| sustentavel \| tech \| afetivo \| divertido |  | `src/types.ts` |
| `CampaignQuantity` (TS) | ate-50 \| 50-200 \| 200-1000 \| 1000-mais |  | `src/types.ts` |
| `QuoteBudgetRange` (TS) | ate-25 \| 26-50 \| 51-100 \| 101-200 \| acima-200 \| a-definir |  | `src/types.ts` |
| `QuoteBudgetScope` (TS) | por-pessoa \| total |  | `src/types.ts` |
| `QuoteResponseChannel` (TS) | whatsapp \| email \| telefone \| sem-preferencia |  | `src/types.ts` |
| `QuoteBrandAssetStatus` (TS) | logo-pronto \| identidade-em-criacao \| preciso-de-ajuda |  | `src/types.ts` |
| `QuoteDeadlineFlexibility` (TS) | flexivel \| data-fixa |  | `src/types.ts` |
| `FeedItemKind` (TS) | produto \| ideia \| kit \| tendencia \| pergunta \| bastidores \| conta \| fecho \| prazo \| novidade |  | `src/components/feed/feedItems.ts` |
| `SwipeDirection` (TS) | save \| discard \| open |  | `src/components/gesture/useSwipeCard.ts` |
| `SwipeCardLayer` (TS) | top \| middle \| bottom |  | `src/components/swipe/SwipeCard.tsx` |
| `NavigationSurface` (TS) | header \| mobile_menu \| footer \| floating \| breadcrumb \| back \| back_to_results |  | `src/lib/analytics.ts` |
| `OverlayName` (TS) | selection \| mobile_menu \| filters \| comparison \| dialog |  | `src/lib/analytics.ts` |
| `OverlayTrigger` (TS) | header \| floating \| card \| product \| kit \| auto \| button |  | `src/lib/analytics.ts` |
| `OverlayCloseVia` (TS) | close_button \| backdrop \| escape \| navigation \| action |  | `src/lib/analytics.ts` |
| `LoadSurface` (TS) | catalog \| featured \| categories \| product \| related \| idea \| chunk |  | `src/lib/analytics.ts` |
| `LoadFailureReason` (TS) | network \| timeout \| server \| not_found \| unknown |  | `src/lib/analytics.ts` |
| `DraftAgeBand` (TS) | ate-1h \| ate-1d \| ate-7d \| acima-7d |  | `src/lib/analytics.ts` |
| `FirstSelectionBand` (TS) | ate-30s \| ate-2min \| ate-10min \| acima-10min |  | `src/lib/analytics.ts` |
| `EditorialSource` (TS) | idea \| occasion \| catalog_library \| campaign_finder |  | `src/lib/analytics.ts` |
| `CatalogFilterDimension` (TS) | categoria \| cor \| material \| campanha \| destaque \| personalizavel \| embalagem \| ocasiao \| ordem |  | `src/lib/analytics.ts` |
| `FeedItemType` (TS) | produto \| tendencia \| combinacao |  | `src/lib/analytics.ts` |
| `PositionBand` (TS) | 1-5 \| 6-20 \| 21+ |  | `src/lib/analytics.ts` |
| `ExperienceOrigin` (TS) | feed \| catalogo \| quiz \| swipe \| duelo \| kit \| revista \| ideias \| tendencias \| produto |  | `src/lib/analytics.ts` |
| `VideoWatchedBand` (TS) | 0-25 \| 25-50 \| 50-75 \| 75+ |  | `src/lib/analytics.ts` |
| `ShareLandingOrigin` (TS) | feed \| quiz \| swipe \| revista \| aprovacao \| presente \| reels \| tiktok |  | `src/lib/analytics.ts` |
| `MockupSurface` (TS) | produto \| feed \| catalogo |  | `src/lib/analytics.ts` |
| `ExperienceSurface` (TS) | feed \| quiz \| kit \| revista \| ideias \| tendencias \| combinacao |  | `src/lib/analytics.ts` |
| `ShareMode` (TS) | native \| copy |  | `src/lib/analytics.ts` |
| `SwipeCardDirection` (TS) | guardar \| descartar |  | `src/lib/analytics.ts` |
| `MagazineOpenOrigin` (TS) | link \| propria |  | `src/lib/analytics.ts` |
| `TechniqueGroup` (TS) | impressao \| gravacao \| bordado \| outra |  | `src/lib/analytics.ts` |
| `IdeaErrorReason` (TS) | network \| timeout \| rate_limited \| server \| validation \| unknown |  | `src/lib/analytics.ts` |
| `ProductShareFormat` (TS) | whatsapp_pdf \| whatsapp_link \| instagram_feed \| instagram_story \| instagram_carrossel \| copiar_link |  | `src/lib/analytics.ts` |
| `SessionReturn` (TS) | sim \| nao |  | `src/lib/analytics.ts` |
| `ReturnDayBand` (TS) | 1-7 \| 8-30 \| 31+ |  | `src/lib/analytics.ts` |
| `ApprovalMarkAction` (TS) | aprovo \| ajuste |  | `src/lib/approvalMark.ts` |
| `ApprovalResponseAction` (TS) | aprovo \| quero-mudar \| aprovo-com-ressalva |  | `src/lib/approvalResponses.ts` |
| `LogoRejection` (TS) | tipo \| tamanho \| consentimento \| direitos |  | `src/lib/brandKit.ts` |
| `LOGO_ACCEPTED_TYPES` (TS) | 'image/png', 'image/jpeg', 'image/svg+xml' |  | `src/lib/brandKit.ts` |
| `BriefingAssetKind` (TS) | logo \| reference |  | `src/lib/briefingAssets.ts` |
| `BRIEFING_ASSET_MIME_TYPES` (TS) | 'image/png', 'image/jpeg', 'image/webp' |  | `src/lib/briefingAssets.ts` |
| `RESULT_NAMES` (TS) | 'Rotina que fica', 'Evento que rende conversa', 'Boas-vindas com a cara da cultura', 'Reconhecimento com acabamento', 'Data especial sem clichê', 'Relação que continua', 'Presença que representa', 'Kit que abre assunto', |  | `src/lib/campaignResult.ts` |
| `CampaignCardFormat` (TS) | story \| feed |  | `src/lib/campaignShareCard.ts` |
| `ProfileParam` (TS) | todos \| destaques \| novos \| kits |  | `src/lib/catalogFilters.ts` |
| `CatalogCollectionFormat` (TS) | online \| pdf \| digital |  | `src/lib/catalogLibrary.ts` |
| `CatalogCollectionTheme` (TS) | people \| events \| impact \| products |  | `src/lib/catalogLibrary.ts` |
| `OccasionAudience` (TS) | clientes \| colaboradores \| eventos \| comunidade |  | `src/lib/commemorativeDates.ts` |
| `OccasionKind` (TS) | relacionamento \| cultura \| impacto \| sazonal |  | `src/lib/commemorativeDates.ts` |
| `SiteQuoteOutcome` (TS) | won \| lost |  | `src/lib/commercialBackofficeContract.ts` |
| `SITE_QUOTE_STATUSES` (TS) | 'new', 'triaged', 'in_progress', 'quoted', 'closed', 'spam' |  | `src/lib/commercialBackofficeContract.ts` |
| `SITE_NOTIFICATION_SKIP_REASONS` (TS) | 'locked', 'not_exhausted', 'erased', 'out_of_window', 'ineligible', |  | `src/lib/commercialBackofficeContract.ts` |
| `SITE_LOSS_REASONS` (TS) | { slug: 'preco', label: 'Preço acima do esperado' }, { slug: 'prazo', label: 'Prazo de entrega' }, { slug: 'atendimento', label: 'Atendimento' }, { slug: 'desistiu', label: 'Cliente desistiu da compra' }, { slug: 'concorrente', label: 'Fechou com concorrente' }, { slug: 'sem_resposta', label: 'Clien … |  | `src/lib/commercialBackofficeContract.ts` |
| `QueueWaitTone` (TS) | ok \| warning \| late |  | `src/lib/commercialSla.ts` |
| `SITE_CONTACT_STATUSES` (TS) | 'new', 'triaged', 'in_progress', 'closed', 'spam' |  | `src/lib/contactBackofficeContract.ts` |
| `SITE_CONTACT_CHANNELS` (TS) | 'email', 'telefone', 'whatsapp' |  | `src/lib/contactBackofficeContract.ts` |
| `CustomerQuoteStatus` (TS) | new \| triaged \| in_progress \| quoted \| closed |  | `src/lib/customerQuoteContract.ts` |
| `DuelCriterionId` (TS) | usage \| minimum \| customization \| engraving \| bestseller \| colors \| materials \| novelty |  | `src/lib/duel.ts` |
| `ExperimentCohort` (TS) | a \| b |  | `src/lib/experiments.ts` |
| `FeatureFlag` (TS) | feedMobile \| quizV2 \| swipe \| ideasAi \| magazine \| brandStudio \| trendsFeed \| catalogoContinuo |  | `src/lib/featureFlags.ts` |
| `KitBoxFit` (TS) | cabe \| apertado \| nao-cabe \| sem-medida |  | `src/lib/kitBuilder.ts` |
| `AreaStatus` (TS) | marcada \| sem-area \| foto-trocada |  | `src/lib/logoArea.ts` |
| `MAGAZINE_MODELS` (TS) | { id: 'editorial', label: 'Editorial', template: 0 }, { id: 'grade', label: 'Grade de catálogo', template: 1 }, { id: 'conjunto', label: 'Conjunto de presentes', template: 2 }, { id: 'corporativo', label: 'Corporativo', template: 3 }, |  | `src/lib/magazines.ts` |
| `NavTask` (TS) | encontrar \| montar \| apresentar \| falar |  | `src/lib/navigation.ts` |
| `ProductBadgeKind` (TS) | new \| usage \| kit \| personalizable |  | `src/lib/productBadges.ts` |
| `PhotoMime` (TS) | image/png \| image/jpeg |  | `src/lib/productPackMedia.ts` |
| `ShareFormat` (TS) | feed \| story |  | `src/lib/productShareCard.ts` |
| `TrailStage` (TS) | ideia \| selecao \| kit \| briefing |  | `src/lib/progressTrail.ts` |
| `BUDGET_SCOPE_OPTIONS` (TS) | { value: 'por-pessoa', label: 'Por pessoa' }, { value: 'total', label: 'Total da ação' }, |  | `src/lib/quoteBriefing.ts` |
| `ConfirmationDeliveryStatus` (TS) | sent \| pending \| not_requested \| unavailable |  | `src/lib/quoteConfirmation.ts` |
| `QUOTE_REASON_CHOICES` (TS) | { id: 'util', label: 'Útil no dia a dia' }, { id: 'bonito', label: 'Bonito de dar' }, { id: 'verba', label: 'Cabe na verba' }, |  | `src/lib/quoteItems.ts` |
| `RouteSkeletonKind` (TS) | grid \| detail \| form \| list |  | `src/lib/routeSkeletonKind.ts` |
| `SwipeStyleKey` (TS) | util \| premium \| origem \| tech \| afetivo \| divertido \| rotina \| abertura |  | `src/lib/swipeStyle.ts` |
| `SwipeStyleBasis` (TS) | estilo \| uso |  | `src/lib/swipeStyle.ts` |
| `UsageIndexFonte` (TS) | asi \| cliente \| interno \| propria |  | `src/lib/usageIndex.ts` |
| `Onde` (TS) | mesa \| bolso \| casa \| evento |  | `src/lib/usageQuickCheck.ts` |
| `Frequencia` (TS) | todo-dia \| toda-semana \| as-vezes |  | `src/lib/usageQuickCheck.ts` |
| `Visivel` (TS) | sim \| so-quem-usa |  | `src/lib/usageQuickCheck.ts` |
| `PERGUNTAS_USO` (TS) | PERGUNTA_ONDE, PERGUNTA_FREQUENCIA, PERGUNTA_VISIVEL |  | `src/lib/usageQuickCheck.ts` |
| `CatalogHistoryPolicy` (TS) | push \| replace |  | `src/lib/useCatalogPageState.ts` |
| `VisitorErrorContext` (TS) | quote \| contact |  | `src/lib/visitorErrors.ts` |
| `OtpChannel` (TS) | email \| whatsapp |  | `src/lib/auth/providers.ts` |
| `LogoDirection` (TS) | left \| right \| up \| down |  | `src/lib/mockup/logoPlacement.ts` |
| `MagazinePageKind` (TS) | capa \| secao \| itens \| fecho |  | `src/lib/pg4/magazine/types.ts` |
| `PRICE_BAND_QUANTITIES` (TS) | 100, 300, 500 |  | `src/lib/pg4/pricing/priceBands.ts` |

## Dados de referência (seed — planos, categorias, perfis fixos)

_nenhum item encontrado_

## Auditoria de consistência (código × schema) — trate como NÃO VERIFICADO

> `status`: inclui estados só de UI/realtime (ex.: `uploading`, `SUBSCRIBED`) que nunca vão ao banco — confira o arquivo antes de concluir que falta valor no enum.

| Tipo | Problema | Onde |
|---|---|---|
| status | valor `missing` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:api/briefing-assets.ts`<br>`escreve:api/briefing-assets.ts` |
| status | valor `invalid` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:api/briefing-assets.ts`<br>`escreve:api/briefing-assets.ts` |
| status | valor `failing` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:api/cron-watchdog.ts` |
| status | valor `busy` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/quiz/ShareResult.tsx`<br>`compara:src/pages/SwipePage.tsx`<br>`escreve:src/pages/SwipePage.tsx` |
| status | valor `ready` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/quiz/ShareResult.tsx`<br>`compara:src/pages/SwipePage.tsx`<br>`escreve:src/pages/SwipePage.tsx` |
| status | valor `error` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/quiz/ShareResult.tsx`<br>`compara:src/pages/SwipePage.tsx`<br>`escreve:src/pages/SwipePage.tsx` |
| status | valor `attached` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/lib/quoteReceipt.ts`<br>`compara:src/pages/QuoteSentPage.tsx`<br>`escreve:src/lib/quoteReceipt.ts`<br>`escreve:src/pages/QuotePage.tsx` |
| status | valor `past` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/CommemorativeDatesPage.tsx` |
| status | valor `loading` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/IdeaAiPage.tsx` |
| status | valor `done` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/IdeaAiPage.tsx` |
| status | valor `idle` para `status` usado no código não existe em nenhum enum do banco/TS | `escreve:src/pages/SwipePage.tsx` |
| status | valor `loading` para `phase` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/BackofficeApprovalActivity.tsx`<br>`compara:src/components/BackofficeQuoteApproval.tsx` |
| status | valor `invalid` para `phase` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/BackofficeApprovalActivity.tsx` |
| status | valor `denied` para `phase` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/BackofficeQuoteApproval.tsx` |
| status | valor `unreadable` para `phase` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/BackofficeQuoteApproval.tsx` |
| status | valor `pronto` para `phase` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/ApprovalPage.tsx`<br>`compara:src/pages/ApprovalPrintPage.tsx`<br>`compara:src/pages/MagazinePage.tsx`<br>`compara:src/pages/MagazinePrintPage.tsx` |
| status | valor `carregando` para `phase` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/ApprovalPage.tsx`<br>`compara:src/pages/ApprovalPrintPage.tsx`<br>`compara:src/pages/MagazinePage.tsx`<br>`compara:src/pages/MagazinePrintPage.tsx` |
| status | valor `indisponivel` para `phase` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/ApprovalPage.tsx`<br>`compara:src/pages/ApprovalPrintPage.tsx`<br>`compara:src/pages/MagazinePage.tsx`<br>`compara:src/pages/MagazinePrintPage.tsx` |
| status | valor `copied` para `state` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/QuoteDrawer.tsx` |
| status | valor `shared` para `state` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/QuoteDrawer.tsx` |
| status | valor `limited` para `state` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/QuoteDrawer.tsx` |
| status | valor `working` para `state` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/product/DownloadPackButton.tsx`<br>`compara:src/components/product/DownloadPackLink.tsx` |
| status | valor `error` para `state` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/product/DownloadPackButton.tsx`<br>`compara:src/components/product/DownloadPackLink.tsx` |
| status | valor `idle` para `estado` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/product/SeeWithMyBrand.tsx` |
| status | valor `gerando` para `estado` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/product/SeeWithMyBrand.tsx` |

## Lacunas — o que este contexto NÃO consegue responder (perguntas para o dono do negócio)

- `site_private.status_transitions.from_status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `site_private.status_transitions.to_status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- 8/44 tabelas sem `COMMENT ON TABLE` — o significado de negócio não está no schema: `evento_destinos`, `outbox`, `outbox_entregas`, `evento_inbox`, `evento_publicacao_falha`, `evento_inbox_erros`, `contratos_produzidos`, `site_private.quote_loss_reasons`

## Regras manuais presentes

- `manual/confirmacoes.md`
- `manual/encerramento-planos-20261201.md`
- `manual/recusas-infra-20261201.md`
- `manual/roadmap-produto-20261201.md`
