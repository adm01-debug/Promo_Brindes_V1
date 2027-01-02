# Diagrama entidade-relacionamento — site_private (Etapa 48)

Gerado por `npm run db:site:schema-doc` a partir de `pg_constraint` no banco local, na versão do schema da migration mais recente (2027-01-01). Complementa `docs/DATABASE_DICTIONARY.md` (colunas e comentários) com as relações entre tabelas.

```mermaid
erDiagram
  admin_audit_log
  admin_ddl_log
  approval_events
  client_errors
  commercial_audit_log
  commercial_operators
  consent_receipts
  contact_requests
  cron_heartbeats
  customer_brand_kits
  customer_briefing_assets
  customer_data_vault
  customer_invites
  customer_kits
  customer_magazines
  customer_mockups
  customer_moments
  customer_occasion_favorites
  customer_profiles
  customer_selections
  erased_customer_identities
  notification_deliveries
  notification_provider_events
  pii_read_audit_log
  privacy_notice_versions
  proposal_documents
  quote_adjustment_requests
  quote_items
  quote_loss_reasons
  quote_request_events
  quote_requests
  rate_limit_buckets
  shared_selection_rate_limits
  shared_selections
  site_rate_limits
  status_transitions
  storage_deletion_queue
  subject_right_requests
  commercial_audit_log }o--|| users : references
  commercial_audit_log }o--|| contact_requests : references
  commercial_audit_log }o--|| quote_requests : references
  commercial_operators }o--|| users : references
  consent_receipts }o--|| contact_requests : references
  consent_receipts }o--|| quote_requests : references
  customer_brand_kits }o--|| users : references
  customer_brand_kits }o--|| customer_briefing_assets : references
  customer_briefing_assets }o--|| users : references
  customer_briefing_assets }o--|| quote_requests : references
  customer_invites }o--|| users : references
  customer_kits }o--|| users : references
  customer_magazines }o--|| users : references
  customer_mockups }o--|| users : references
  customer_mockups }o--|| customer_briefing_assets : references
  customer_mockups }o--|| customer_briefing_assets : references
  customer_moments }o--|| users : references
  customer_occasion_favorites }o--|| users : references
  customer_profiles }o--|| users : references
  customer_selections }o--|| users : references
  notification_deliveries }o--|| notification_provider_events : references
  notification_provider_events }o--|| notification_deliveries : references
  proposal_documents }o--|| quote_requests : references
  quote_adjustment_requests }o--|| users : references
  quote_adjustment_requests }o--|| quote_requests : references
  quote_items }o--|| quote_requests : references
  quote_request_events }o--|| quote_requests : references
  quote_requests }o--|| users : references
  subject_right_requests }o--|| users : references
```

## Verificação de drift

CI (`database.yml`) executa `supabase db reset` para reconstruir o banco **local** a partir das migrations e compara este arquivo gerado, os tipos e o dicionário com o repositório. Isso detecta drift entre artefatos versionados e o schema local reconstruído; **não** executa `db diff` nem comprova paridade com o Supabase remoto. A paridade remota exige `migration list --linked`, `db push --dry-run` e inspeção de catálogo no projeto isolado.
