/** Exact browser origins allowed for the current deployment. Preview never trusts production. */
export function allowedSiteOrigins(): ReadonlySet<string> {
  if (process.env.VERCEL_ENV === 'preview') {
    // E-061: o preview responde tanto pela URL do deploy quanto pela URL da branch;
    // os formulários abertos pela URL da branch recebiam 403. Mesma validação de host.
    const hosts = [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]
      .map((host) => host?.trim() || '')
      .filter((host) => /^[a-z0-9][a-z0-9.-]*\.vercel\.app$/i.test(host));
    return new Set(hosts.map((host) => `https://${host}`));
  }
  const configured = process.env.SITE_PUBLIC_ORIGIN?.trim();
  if (!configured) return new Set();
  try {
    const parsed = new URL(configured);
    if (parsed.protocol !== 'https:' || parsed.origin !== configured) return new Set();
    return new Set([configured]);
  } catch {
    return new Set();
  }
}
