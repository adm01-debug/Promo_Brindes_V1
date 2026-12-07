/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  readonly VITE_PRODUCT_CATALOG_RESOURCE?: string;
  readonly VITE_QUOTE_REQUEST_ENDPOINT?: string;
  readonly VITE_CONTACT_REQUEST_ENDPOINT?: string;
  readonly VITE_PUBLIC_URL?: string;
  readonly VITE_CONTACT_EMAIL?: string;
  readonly VITE_QUOTE_DECISION_GROUPS_ENABLED?: string;
  readonly VITE_CUSTOMER_ADJUSTMENTS_ENABLED?: string;
  readonly VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED?: string;
  // N-199: liga a faixa de experimento nos eventos de funil; desligado por padrão.
  readonly VITE_EXPERIMENTS_ENABLED?: string;
  readonly VITE_SITE_SUPABASE_URL?: string;
  readonly VITE_SITE_SUPABASE_PUBLISHABLE_KEY?: string;
  readonly VITE_SITE_PREVIEW_PROJECT_REF?: string;
  readonly VITE_SITE_DEPLOYMENT_ENV?: 'preview' | 'production';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
