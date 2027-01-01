import { createHash, createHmac, randomUUID } from 'node:crypto';
import { getSiteDatabaseConfig, requestSiteRpc, SiteDatabaseError, type RequestMetadata } from './siteDatabase.js';
import type { SiteRpcArgs, SiteRpcName } from './siteRpcContract.js';
import { UUID_PATTERN } from './identifiers.js';
import { errorClass, logServerError } from './observability.js';

const VARIANT_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,99}$/;
const UNSAFE_DISPLAY_CODE_POINTS = new Set([0x200b, 0x200e, 0x200f, 0x2060, 0xfeff]);
export const TIMEOUT_MS = 10_000;
const MAX_SHARED_SELECTION_ITEMS = 50;

// Alias (não interface) para caber em `Json` no contrato tipado da RPC (E-164).
export type SharedSelectionReference = {
  id: string;
  q: number;
  v?: string;
  c?: string;
  d?: 'alternative';
  k?: string;
  kn?: string;
  kq?: number;
  ku?: number;
  /** Z-174: o recado que vai dentro da caixa. Só anda junto da composição —
   * `km` solto não é kit. O link curto `?s=` já o preservava porque é decodado
   * no navegador; o link persistente o descartava em silêncio. */
  km?: string;
};

// Z-243: marca que a revista leva no link; as mesmas quatro chaves aceitas em
// site_private.magazine_branding_is_valid.
// Z-194: `logo` é o identificador do arquivo do titular e só viaja junto com o
// consentimento explícito de uso da marca.
export type SharedSelectionBranding = {
  marca?: string;
  paleta?: string[];
  principal?: string;
  secundaria?: string;
  logo?: string;
};

const BRANDING_HEX = /^#[0-9a-f]{6}$/i;
const MAX_BRANDING_BYTES = 2048;

/**
 * Z-243: o servidor so repassa o contrato fechado da marca. Valor invalido vira
 * ausencia, para o link continuar valido e a revista cair no padrao.
 */
export function normalizeSharedSelectionBranding(value: unknown): SharedSelectionBranding | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const source = value as Record<string, unknown>;
  const marca = typeof source.marca === 'string' ? source.marca.trim().slice(0, 80) : '';
  if (marca && hasUnsafeDisplayControls(marca)) return null;
  const paleta = Array.isArray(source.paleta)
    ? source.paleta
      .filter((cor): cor is string => typeof cor === 'string' && BRANDING_HEX.test(cor))
      .slice(0, 5)
      .map((cor) => cor.toLowerCase())
    : [];
  const principal = typeof source.principal === 'string' && BRANDING_HEX.test(source.principal) ? source.principal.toLowerCase() : '';
  const secundaria = typeof source.secundaria === 'string' && BRANDING_HEX.test(source.secundaria) ? source.secundaria.toLowerCase() : '';
  const branding: SharedSelectionBranding = {
    ...(marca ? { marca } : {}),
    ...(paleta.length ? { paleta } : {}),
    ...(principal ? { principal } : {}),
    ...(secundaria ? { secundaria } : {}),
    ...(typeof source.logo === 'string' && UUID_PATTERN.test(source.logo.trim())
      ? { logo: source.logo.trim().toLowerCase() }
      : {}),
  };
  if (!Object.keys(branding).length || Buffer.byteLength(JSON.stringify(branding)) > MAX_BRANDING_BYTES) return null;
  return branding;
}

/** Z-194: o validador do banco só aceita o logo como uuid do arquivo do titular. */
export function hasSharedSelectionLogo(branding: SharedSelectionBranding | null | undefined): boolean {
  return Boolean(branding && typeof branding.logo === 'string' && UUID_PATTERN.test(branding.logo));
}

function hash(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

function identifierHash(ip: string, salt: string) {
  return createHmac('sha256', salt).update(ip || 'unknown').digest('hex');
}

function hasUnsafeDisplayControls(value: string): boolean {
  return Array.from(value).some((character) => {
    const point = character.codePointAt(0) || 0;
    return point <= 0x1f || (point >= 0x7f && point <= 0x9f)
      || (point >= 0x202a && point <= 0x202e) || (point >= 0x2066 && point <= 0x2069)
      || UNSAFE_DISPLAY_CODE_POINTS.has(point);
  });
}

export function normalizeSharedSelectionReferences(value: unknown): SharedSelectionReference[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_SHARED_SELECTION_ITEMS) {
    throw new SiteDatabaseError(`Escolha entre 1 e ${MAX_SHARED_SELECTION_ITEMS} referências para compartilhar.`, 'invalid_shared_selection', 422);
  }
  const unique = new Map<string, SharedSelectionReference>();
  value.forEach((candidate) => {
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
      throw new SiteDatabaseError('Uma referência da seleção é inválida.', 'invalid_shared_selection', 422);
    }
    const record = candidate as Record<string, unknown>;
    // E-008: sem coerção. `q: true` ou `q: '5'` eram aceitos como 1 e 5.
    const wrongType = typeof record.id !== 'string' || typeof record.q !== 'number'
      || (record.v != null && typeof record.v !== 'string') || (record.c != null && typeof record.c !== 'string')
      || (record.k != null && typeof record.k !== 'string') || (record.kn != null && typeof record.kn !== 'string')
      || (record.kq !== undefined && typeof record.kq !== 'number') || (record.ku !== undefined && typeof record.ku !== 'number')
      || (record.km != null && typeof record.km !== 'string');
    if (wrongType) throw new SiteDatabaseError('Uma referência da seleção é inválida.', 'invalid_shared_selection', 422);
    const id = String(record.id || '');
    const quantity = Number(record.q);
    const variant = record.v == null ? undefined : String(record.v);
    const hasKit = ['k', 'kn', 'kq', 'ku'].some((field) => record[field] !== undefined);
    const kitMessage = record.km == null ? undefined : String(record.km).trim().normalize('NFC');
    const kitGroupId = record.k == null ? undefined : String(record.k);
    const colorName = record.c == null ? undefined : String(record.c).trim().normalize('NFC');
    const kitName = record.kn == null ? undefined : String(record.kn).trim().normalize('NFC');
    const kitQuantity = Number(record.kq);
    const unitsPerKit = Number(record.ku);
    if (!UUID_PATTERN.test(id) || !Number.isInteger(quantity) || quantity < 1 || quantity > 999_999 || (variant && !VARIANT_PATTERN.test(variant))
      || (colorName !== undefined && (!colorName || colorName.length > 100 || hasUnsafeDisplayControls(colorName)))
      || (variant !== undefined && colorName !== undefined)
      || (record.d !== undefined && record.d !== 'alternative')) {
      throw new SiteDatabaseError('Uma referência da seleção é inválida.', 'invalid_shared_selection', 422);
    }
    if (hasKit && (!kitGroupId || !UUID_PATTERN.test(kitGroupId) || !kitName || kitName.length > 100 || hasUnsafeDisplayControls(kitName)
      || !Number.isInteger(kitQuantity) || kitQuantity < 1 || kitQuantity > 999_999
      || !Number.isInteger(unitsPerKit) || unitsPerKit < 1 || unitsPerKit > 100
      || quantity !== kitQuantity * unitsPerKit)) {
      throw new SiteDatabaseError('A composição de kit da seleção é inválida.', 'invalid_shared_selection', 422);
    }
    // Z-174: mesmo teto de 140 da função de orçamento; recado sem composição
    // não é kit, e o banco recusaria depois (normalize_selection_references).
    if (kitMessage !== undefined && (!hasKit || !kitMessage || kitMessage.length > 140 || hasUnsafeDisplayControls(kitMessage))) {
      throw new SiteDatabaseError('A composição de kit da seleção é inválida.', 'invalid_shared_selection', 422);
    }
    const normalized: SharedSelectionReference = { id: id.toLowerCase(), q: quantity, ...(variant ? { v: variant } : colorName ? { c: colorName } : {}), ...(record.d === 'alternative' ? { d: 'alternative' as const } : {}), ...(hasKit ? { k: kitGroupId!.toLowerCase(), kn: kitName!, kq: kitQuantity, ku: unitsPerKit } : {}), ...(hasKit && kitMessage ? { km: kitMessage } : {}) };
    const key = `${normalized.id}:${normalized.v || normalized.c || ''}`;
    if (unique.has(key)) throw new SiteDatabaseError('A seleção contém referências repetidas.', 'invalid_shared_selection', 422);
    unique.set(key, normalized);
  });
  const references = Array.from(unique.values());
  const kits = new Map<string, SharedSelectionReference[]>();
  for (const reference of references) {
    if (reference.k) kits.set(reference.k, [...(kits.get(reference.k) || []), reference]);
  }
  for (const components of Array.from(kits.values())) {
    if (components.length < 2 || components.some((component) => component.kn !== components[0]!.kn || component.kq !== components[0]!.kq)) {
      throw new SiteDatabaseError('Revise os componentes e as quantidades do kit antes de compartilhar.', 'invalid_shared_selection', 422);
    }
  }
  return references;
}

async function rpc<Name extends SiteRpcName, T>(name: Name, payload: SiteRpcArgs<Name>, signal?: AbortSignal, timeoutMs = TIMEOUT_MS): Promise<T> {
  const config = getSiteDatabaseConfig();
  try {
    return await requestSiteRpc(name, payload, async (response) => {
      const result = await response.json().catch(() => null) as T | { message?: string } | null;
      if (!response.ok) {
        const message = (result as { message?: string } | null)?.message ?? '';
        if (message.includes('rate_limit_exceeded')) {
          throw new SiteDatabaseError('Muitas tentativas em pouco tempo. Aguarde alguns minutos.', 'shared_selection_rate_limited', 429);
        }
        if (message === 'unknown_selection') {
          throw new SiteDatabaseError('Este link já foi revogado ou expirou.', 'shared_selection_not_found', 404);
        }
        throw new SiteDatabaseError('Não conseguimos preparar este link agora.', 'shared_selection_unavailable');
      }
      return result as T;
    }, { config, signal, timeoutMs });
  } catch (error) {
    if (error instanceof SiteDatabaseError) throw error;
    throw new SiteDatabaseError('Não conseguimos preparar este link agora.', 'shared_selection_unavailable');
  }
}

export async function createSharedSelection(
  items: unknown,
  metadata: RequestMetadata,
  branding?: unknown,
  logoConsent = false,
  createdWithAccount = false,
) {
  const references = normalizeSharedSelectionReferences(items);
  const managementToken = randomUUID();
  const config = getSiteDatabaseConfig();
  const result = await rpc<'create_site_shared_selection', { token?: string; expiresAt?: string; criadoPelaConta?: boolean }>('create_site_shared_selection', {
    p_items: references,
    p_management_token_hash: hash(managementToken),
    p_identifier_hash: identifierHash(metadata.ip, config.requestHashSalt),
    p_branding: normalizeSharedSelectionBranding(branding),
    p_logo_consent: Boolean(logoConsent),
    // Z-196: o banco precisa saber se a conta do cliente assinava o pedido ao montar o link.
    p_created_with_account: Boolean(createdWithAccount),
  });
  if (!result.token || !UUID_PATTERN.test(result.token) || !result.expiresAt || Number.isNaN(Date.parse(result.expiresAt))) {
    throw new SiteDatabaseError('O serviço não confirmou um link válido.', 'invalid_shared_selection_response');
  }
  const criadoPelaConta = result.criadoPelaConta === true;
  return { token: result.token, managementToken, expiresAt: result.expiresAt, criadoPelaConta };
}

// Z-194: o blob do logo mora no bucket privado de anexos do titular. O link
// público nunca recebe o arquivo: recebe uma URL assinada e curta, emitida só
// depois que o banco confirma consentimento, dono e retenção do arquivo.
const LOGO_BUCKET = 'customer-briefing-assets';
const LOGO_SIGNED_URL_SECONDS = 600;
const LOGO_PATH_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*(\/[A-Za-z0-9][A-Za-z0-9._-]*)+$/;

function isSafeLogoPath(path: string): boolean {
  return path.length >= 40 && path.length <= 160 && LOGO_PATH_PATTERN.test(path) && !path.includes('..');
}

async function signedSelectionLogoUrl(token: string, metadata: RequestMetadata): Promise<string | null> {
  const config = getSiteDatabaseConfig();
  const locator = await rpc<'get_site_shared_selection_logo', { bucket?: string; path?: string } | null>(
    'get_site_shared_selection_logo',
    {
      p_token: token,
      p_identifier_hash: identifierHash(`${metadata.ip}:logo`, config.requestHashSalt),
    },
  ).catch((error: unknown) => {
    logServerError('shared_selection_logo_lookup_failed', { errorClass: errorClass(error) });
    return null;
  });
  if (locator?.bucket !== LOGO_BUCKET || !locator.path || !isSafeLogoPath(locator.path)) return null;
  // O JWT site_api só alcança RPCs; Storage exige credencial própria.
  if (!config.storageDeleteCredential) {
    logServerError('shared_selection_logo_credential_missing', {});
    return null;
  }
  const encodedPath = locator.path.split('/').map(encodeURIComponent).join('/');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const signed = await fetch(`${config.url}/storage/v1/object/sign/${encodeURIComponent(LOGO_BUCKET)}/${encodedPath}`, {
      method: 'POST',
      headers: {
        apikey: config.storageDeleteCredential,
        Authorization: `Bearer ${config.storageDeleteCredential}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ expiresIn: LOGO_SIGNED_URL_SECONDS }),
      signal: controller.signal,
    });
    const payload = await signed.json().catch(() => null) as { signedURL?: string } | null;
    if (!signed.ok || !payload?.signedURL) return null;
    const relative = payload.signedURL.startsWith('/storage/v1/')
      ? payload.signedURL
      : `/storage/v1${payload.signedURL.startsWith('/') ? '' : '/'}${payload.signedURL}`;
    const url = new URL(relative, config.url);
    if (url.origin !== config.url || !url.pathname.startsWith(`/storage/v1/object/sign/${LOGO_BUCKET}/`)) return null;
    return url.toString();
  } catch (error) {
    logServerError('shared_selection_logo_sign_failed', { errorClass: errorClass(error) });
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function readSharedSelection(token: string, metadata: RequestMetadata) {
  if (!UUID_PATTERN.test(token)) throw new SiteDatabaseError('Este link não é válido.', 'invalid_shared_selection', 400);
  const config = getSiteDatabaseConfig();
  const result = await rpc<'get_site_shared_selection', { items?: unknown; expiresAt?: string; createdAt?: string; branding?: unknown; criadoPelaConta?: boolean } | null>('get_site_shared_selection', {
    p_token: token,
    p_identifier_hash: identifierHash(`${metadata.ip}:read`, config.requestHashSalt),
  });
  if (!result) return null;
  // E-058: referência inválida vinda do banco é falha do serviço (503), não erro de quem pediu (4xx).
  let items: SharedSelectionReference[];
  try {
    items = normalizeSharedSelectionReferences(result.items);
  } catch {
    throw new SiteDatabaseError('Este link não está disponível agora.', 'invalid_shared_selection_response');
  }
  if (!result.expiresAt || Number.isNaN(Date.parse(result.expiresAt))) throw new SiteDatabaseError('Este link não está disponível.', 'invalid_shared_selection_response');
  const branding = normalizeSharedSelectionBranding(result.branding);
  // Z-176b: o instantaneo tem data; quem abriu o link precisa saber de quando ele e.
  const createdAt = typeof result.createdAt === 'string' && !Number.isNaN(Date.parse(result.createdAt)) ? result.createdAt : null;
  const logoUrl = hasSharedSelectionLogo(branding) ? await signedSelectionLogoUrl(token, metadata) : null;
  return {
    items,
    expiresAt: result.expiresAt,
    ...(createdAt ? { createdAt } : {}),
    ...(branding ? { branding } : {}),
    ...(logoUrl ? { logoUrl } : {}),
    // Z-196: o vinculo mora no banco; o navegador limpo ainda sabe quem montou.
    ...(result.criadoPelaConta === true ? { criadoPelaConta: true } : {}),
  };
}

// Contador de aberturas da revista (Z-249). O analytics nao identifica o token,
// entao o numero vem desta RPC. A estatistica nao pode derrubar a leitura do
// link: falha aqui vira log e o visitante segue recebendo a selecao.
const MAGAZINE_OPEN_TIMEOUT_MS = 2_000;

export async function recordMagazineOpen(token: string): Promise<void> {
  try {
    await rpc<'increment_magazine_open', null>(
      'increment_magazine_open',
      { p_token: token },
      undefined,
      MAGAZINE_OPEN_TIMEOUT_MS,
    );
  } catch (error) {
    logServerError('shared_selection_magazine_open_failed', { errorClass: errorClass(error) });
  }
}

// Z-217: a reacao de quem abriu o link. O token e publico, entao o unico
// guarda-corpo e o limite por token (20 por hora) aplicado na propria RPC.
const APPROVAL_ACTIONS = ['aprovo', 'quero-mudar', 'aprovo-com-ressalva'] as const;
export type ApprovalResponseAction = (typeof APPROVAL_ACTIONS)[number];

function approvalAction(value: unknown): ApprovalResponseAction {
  const action = String(value || '');
  if (!(APPROVAL_ACTIONS as readonly string[]).includes(action)) {
    throw new SiteDatabaseError('Resposta de aprovação inválida.', 'invalid_approval_action', 422);
  }
  return action as ApprovalResponseAction;
}

export async function recordApprovalResponse(token: string, acao: unknown, nome?: unknown, recado?: unknown) {
  if (!UUID_PATTERN.test(token)) throw new SiteDatabaseError('Este link não é válido.', 'invalid_shared_selection', 400);
  const action = approvalAction(acao);
  // O nome e opcional e nao pede cadastro: 60 caracteres no maximo, sem
  // caractere de controle (o banco repete a limpeza, esta e a primeira barreira).
  const name = typeof nome === 'string' && nome.trim()
    ? Array.from(nome, (char) => (char.codePointAt(0) ?? 0) < 32 || char === '\u007f' ? ' ' : char).join('').trim().slice(0, 60)
    : null;
  // Z-210: o que a pessoa escreveu ao pedir ajuste. Mesma limpeza do nome, 280
  // caracteres (o banco repete a regra). Sem isso o texto existia so na conversa
  // do WhatsApp e sumia do sistema.
  const note = typeof recado === 'string' && recado.trim()
    ? Array.from(recado, (char) => (char.codePointAt(0) ?? 0) < 32 || char === '\u007f' ? ' ' : char).join('').trim().slice(0, 280)
    : null;
  const result = await rpc<'record_approval_event', { savedAt?: string } | null>('record_approval_event', {
    p_token: token,
    p_acao: action,
    ...(name ? { p_nome_opcional: name } : {}),
    ...(note ? { p_recado: note } : {}),
  });
  return { savedAt: result?.savedAt ?? null };
}

export async function readApprovalResponses(token: string) {
  if (!UUID_PATTERN.test(token)) throw new SiteDatabaseError('Este link não é válido.', 'invalid_shared_selection', 400);
  const result = await rpc<'approval_events_for_token', { eventos?: unknown } | null>('approval_events_for_token', { p_token: token });
  return { eventos: Array.isArray(result?.eventos) ? result.eventos : [] };
}

/**
 * Liga ao pedido ou contato recém-enviado os links que o mesmo navegador prova ter criado, para
 * o apagamento da pessoa alcançar o recado e o nome do kit. O banco confere o par id + código do
 * envio e o hash da chave de gestão; a chave em claro não sai daqui.
 */
export async function linkSharedSelectionsToRequest(payload: Record<string, unknown>, metadata: RequestMetadata): Promise<void> {
  const { requestId, clientRequestId, links } = payload;
  const valid = typeof requestId === 'string' && UUID_PATTERN.test(requestId)
    && typeof clientRequestId === 'string' && clientRequestId.length >= 8 && clientRequestId.length <= 100
    && Array.isArray(links) && links.length >= 1 && links.length <= MAX_SHARED_SELECTION_ITEMS;
  const proofs = valid ? links.map((link) => {
    const { token, managementToken } = (link ?? {}) as Record<string, unknown>;
    return typeof token === 'string' && UUID_PATTERN.test(token) && typeof managementToken === 'string' && UUID_PATTERN.test(managementToken)
      ? { token: token.toLowerCase(), managementTokenHash: hash(managementToken) } : null;
  }) : [];
  if (!valid || proofs.includes(null)) {
    throw new SiteDatabaseError('Não foi possível confirmar os links informados.', 'invalid_shared_selection', 422);
  }
  const config = getSiteDatabaseConfig();
  await rpc<'link_site_shared_selections', number>('link_site_shared_selections', {
    p_request_id: requestId,
    p_client_request_id: clientRequestId,
    p_identifier_hash: identifierHash(`${metadata.ip}:link`, config.requestHashSalt),
    p_links: proofs,
  });
}

export async function revokeSharedSelection(token: string, managementToken: string, metadata: RequestMetadata) {
  if (!UUID_PATTERN.test(token) || !UUID_PATTERN.test(managementToken)) {
    throw new SiteDatabaseError('Não foi possível confirmar a propriedade deste link.', 'invalid_shared_selection_management_token', 400);
  }
  const config = getSiteDatabaseConfig();
  const result = await rpc<'revoke_site_shared_selection', { revoked?: boolean }>('revoke_site_shared_selection', {
    p_token: token,
    p_management_token_hash: hash(managementToken),
    p_identifier_hash: identifierHash(`${metadata.ip}:revoke`, config.requestHashSalt),
  });
  return Boolean(result.revoked);
}
