import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../shared/site-database.types';
import { CUSTOMER_SESSION_STORAGE_KEY, resolveSiteSupabaseRuntimeConfig } from './siteSupabaseConfig';

const { url: configuredUrl, publishableKey: configuredKey } = resolveSiteSupabaseRuntimeConfig();

export const siteSupabase: SupabaseClient<Database> | null = configuredUrl && configuredKey
  ? createClient<Database>(configuredUrl, configuredKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: CUSTOMER_SESSION_STORAGE_KEY,
      },
    })
  : null;

export { hasSiteAuthConfiguration, resolveSitePublishableKey, resolveSiteSupabaseUrl } from './siteSupabaseConfig';
