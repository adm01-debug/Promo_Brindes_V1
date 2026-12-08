import { matchesDeclaredFileSignature } from './_lib/fileSignatures.js';
import { stripImageMetadata } from './_lib/imageMetadata.js';
import { declaresOversizedBody } from './_lib/httpRequest.js';
import { getSiteDatabaseConfig, responseErrorDetail } from './_lib/siteDatabase.js';
import type { ApiRequest, ApiResponse } from './_lib/apiTypes.js';
import { allowedSiteOrigins } from './_lib/siteOrigin.js';
import { errorClass, logServerError, logServerWarning } from './_lib/observability.js';
import { UUID_PATTERN } from './_lib/identifiers.js';

export const REQUEST_TIMEOUT_MS = 10_000;
const MAX_BODY_BYTES = 4 * 1024;
const MAX_ASSET_BYTES = 10 * 1024 * 1024;
const BUCKET = 'customer-briefing-assets';
// Mantém pdf neste reconhecimento exclusivamente para poder limpar, de modo
// server-side, uma reserva legada que tenha escapado de uma versão anterior.
// A validação abaixo continua recusando PDF antes de qualquer leitura.
const SAFE_PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(?:png|jpg|webp|pdf)$/i;

interface VerificationCandidate {
  id?: unknown;
  bucket?: unknown;
  path?: unknown;
  mimeType?: unknown;
  sizeBytes?: unknown;
  verifiedAt?: unknown;
}

function header(request: ApiRequest, name: string): string {
  const value = request.headers[name] ?? request.headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] || '' : value || '';
}

/** E-009: separa as três falhas de entrada (415, 413, 422) que antes viravam 400 igual. */
function assetIdFrom(request: ApiRequest): { assetId: string } | { status: 413 | 415 | 422; error: string; message: string } {
  if (header(request, 'content-type').split(';', 1)[0]?.trim().toLowerCase() !== 'application/json') {
    return { status: 415, error: 'unsupported_media_type', message: 'Envie o conteúdo como application/json.' };
  }
  try {
    const serialized = JSON.stringify(request.body ?? null);
    if (serialized && Buffer.byteLength(serialized) > MAX_BODY_BYTES) {
      return { status: 413, error: 'payload_too_large', message: 'A solicitação ultrapassa o limite permitido.' };
    }
    const parsed = serialized ? JSON.parse(serialized) as { assetId?: unknown } | null : null;
    const assetId = typeof parsed?.assetId === 'string' ? parsed.assetId : '';
    if (UUID_PATTERN.test(assetId)) return { assetId };
  } catch {
    // corpo que não serializa cai no 422 abaixo
  }
  return { status: 422, error: 'invalid_briefing_asset', message: 'Arquivo inválido.' };
}

function serviceHeaders(credential: string): Record<string, string> {
  return { apikey: credential, Authorization: `Bearer ${credential}`, 'Content-Type': 'application/json', Accept: 'application/json' };
}

function userHeaders(apiKey: string, authorization: string): Record<string, string> {
  return { apikey: apiKey, Authorization: authorization, 'Content-Type': 'application/json', Accept: 'application/json' };
}

// E-060: a chave publicável quando ela está publicada; onde não está (preview e
// ambiente local) recua para a credencial de serviço e avisa, em vez de derrubar
// a Área do Cliente com uma apikey vazia.
function userApiKey(config: { publishableKey: string | null; serviceCredential: string }): string {
  if (config.publishableKey) return config.publishableKey;
  logServerWarning('site_user_call_without_publishable_key', { endpoint: 'briefing-assets' });
  return config.serviceCredential;
}

async function removeRejectedAsset(baseUrl: string, secret: string, path: string, assetId: string, signal: AbortSignal) {
  // A remoção do metadado vem primeiro: o trigger transacional enfileira o blob
  // para retenção caso o DELETE no Storage falhe. Isso também funciona depois
  // que a segunda leitura detecta mudança em um objeto já bloqueado.
  const rejected = await fetch(`${baseUrl}/rest/v1/rpc/reject_site_briefing_asset_verification`, {
    method: 'POST', headers: serviceHeaders(secret), body: JSON.stringify({ p_id: assetId, p_storage_path: path }), signal,
  });
  const removed = await rejected.json().catch(() => false);
  if (!rejected.ok || removed !== true) throw new Error('briefing_asset_rejection_failed');
  await fetch(`${baseUrl}/storage/v1/object/${encodeURIComponent(BUCKET)}`, {
    method: 'DELETE', headers: serviceHeaders(secret), body: JSON.stringify({ prefixes: [path] }), signal,
  }).catch(() => undefined);
}

function storageObjectUrl(baseUrl: string, path: string, authenticated: boolean): string {
  const encodedPath = path.split('/').map(encodeURIComponent).join('/');
  const prefix = authenticated ? 'object/authenticated' : 'object';
  return `${baseUrl}/storage/v1/${prefix}/${encodeURIComponent(BUCKET)}/${encodedPath}`;
}

/**
 * D11: o objeto é lido INTEIRO, não só os 1024 bytes da assinatura. O metadado
 * que precisa sair pode estar em qualquer lugar do arquivo — inclusive depois
 * do trecho que a assinatura confere.
 */
async function readStoredObject(baseUrl: string, credential: string, path: string, signal: AbortSignal): Promise<Uint8Array | null | 'too_large'> {
  const object = await fetch(storageObjectUrl(baseUrl, path, true), {
    headers: { apikey: credential, Authorization: `Bearer ${credential}` },
    signal,
  });
  if (!object.ok) return null;
  // Mesma ordem da E-049: o content-length declarado barra antes de
  // materializar os bytes; a medição real decide quando o Storage não declara.
  if (declaresOversizedBody(object.headers, MAX_ASSET_BYTES)) return 'too_large';
  const body = new Uint8Array(await object.arrayBuffer());
  return body.byteLength > MAX_ASSET_BYTES ? 'too_large' : body;
}

type StoredAssetInspection =
  | { status: 'missing' }
  | { status: 'invalid' }
  | { status: 'ok'; bytes: Uint8Array; changed: boolean };

async function inspectStoredAsset(baseUrl: string, credential: string, candidate: { path: string; mimeType: string; sizeBytes: number }, signal: AbortSignal): Promise<StoredAssetInspection> {
  // PDFs ficam em quarentena até existir parser estrutural/CDR isolado. Não
  // aceite uma blacklist textual como prova de que um documento é inerte.
  if (candidate.mimeType === 'application/pdf') {
    return { status: 'invalid' };
  }
  const stored = await readStoredObject(baseUrl, credential, candidate.path, signal);
  if (stored === null) return { status: 'missing' };
  if (stored === 'too_large') return { status: 'invalid' };
  if (!matchesDeclaredFileSignature(candidate.mimeType, stored)) return { status: 'invalid' };
  const { bytes: sanitized, changed } = stripImageMetadata(candidate.mimeType, stored);
  // A limpeza nunca pode produzir arquivo que a própria assinatura recusaria,
  // nem arquivo maior: as duas coisas indicariam defeito no removedor, e o
  // anexo é descartado em vez de ser gravado assim.
  if (changed && (sanitized.byteLength > stored.byteLength || !matchesDeclaredFileSignature(candidate.mimeType, sanitized))) {
    return { status: 'invalid' };
  }
  return { status: 'ok', bytes: sanitized, changed };
}

/** Regrava o objeto limpo com o Content-Type exato do anexo. */
async function rewriteStoredAsset(baseUrl: string, secret: string, path: string, mimeType: string, bytes: Uint8Array, signal: AbortSignal): Promise<boolean> {
  const written = await fetch(storageObjectUrl(baseUrl, path, false), {
    method: 'PUT',
    headers: {
      apikey: secret,
      Authorization: `Bearer ${secret}`,
      'Content-Type': mimeType,
      'Cache-Control': 'no-store',
      'x-upsert': 'true',
    },
    // ArrayBuffer (nao Uint8Array) e o que o tipo BodyInit aceita aqui.
    body: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
    signal,
  });
  return written.ok;
}

export default async function handler(request: ApiRequest, response: ApiResponse) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    response.status(405).json({ error: 'method_not_allowed', message: 'Método não permitido.' });
    return;
  }
  if (!allowedSiteOrigins().has(header(request, 'origin'))) {
    response.status(403).json({ error: 'origin_not_allowed', message: 'Origem não autorizada.' });
    return;
  }
  const authorization = header(request, 'authorization');
  if (!/^Bearer [A-Za-z0-9._-]{20,4000}$/.test(authorization)) {
    response.status(401).json({ error: 'authentication_required', message: 'Sua sessão expirou. Entre novamente.' });
    return;
  }
  const parsedAsset = assetIdFrom(request);
  if (!('assetId' in parsedAsset)) {
    response.status(parsedAsset.status).json({ error: parsedAsset.error, message: parsedAsset.message });
    return;
  }
  const { assetId } = parsedAsset;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const config = getSiteDatabaseConfig();
    if (!config.storageDeleteCredential) throw new Error('storage_credential_missing');
    const lookup = await fetch(`${config.url}/rest/v1/rpc/get_my_briefing_asset_verification`, {
      // E-060: a leitura é do próprio titular (get_my_briefing_asset_verification
      // é `grant ... to authenticated`), então o papel vem do JWT dele e a
      // `apikey` não precisa ser a credencial de serviço.
      method: 'POST', headers: userHeaders(userApiKey(config), authorization), body: JSON.stringify({ p_id: assetId }), signal: controller.signal,
    });
    const candidate = await lookup.json().catch(() => null) as VerificationCandidate | null;
    if (lookup.status === 401 || lookup.status === 403) {
      response.status(401).json({ error: 'authentication_required', message: 'Sua sessão expirou. Entre novamente.' });
      return;
    }
    // Mesmo motivo do download de proposta: o limite de 20 verificacoes por 15
    // minutos em get_my_briefing_asset_verification chegava como "Arquivo nao
    // encontrado" e fazia o cliente reenviar o anexo que ja estava la.
    if (!lookup.ok && responseErrorDetail(candidate).includes('rate_limit_exceeded')) {
      response.status(429).json({ error: 'briefing_asset_rate_limited', message: 'Muitas tentativas em pouco tempo. Aguarde alguns minutos.' });
      return;
    }
    if (!lookup.ok || candidate?.id !== assetId || candidate.bucket !== BUCKET
      || typeof candidate.path !== 'string' || !SAFE_PATH.test(candidate.path)
      || typeof candidate.mimeType !== 'string' || typeof candidate.sizeBytes !== 'number' || !Number.isInteger(candidate.sizeBytes)
      || candidate.sizeBytes < 1 || candidate.sizeBytes > MAX_ASSET_BYTES) {
      response.status(404).json({ error: 'briefing_asset_not_found', message: 'Arquivo não encontrado.' });
      return;
    }
    if (typeof candidate.verifiedAt === 'string' && !Number.isNaN(Date.parse(candidate.verifiedAt))) {
      response.status(200).json({ verifiedAt: candidate.verifiedAt });
      return;
    }

    const beforeLock = await inspectStoredAsset(config.url, config.storageDeleteCredential, {
      path: candidate.path, mimeType: candidate.mimeType, sizeBytes: candidate.sizeBytes,
    }, controller.signal);
    if (beforeLock.status === 'missing') {
      response.status(409).json({ error: 'briefing_asset_upload_incomplete', message: 'A transferência ainda não foi confirmada. Tente enviar novamente.' });
      return;
    }
    if (beforeLock.status === 'invalid') {
      await removeRejectedAsset(config.url, config.storageDeleteCredential, candidate.path, assetId, controller.signal);
      response.status(422).json({ error: 'briefing_asset_signature_mismatch', message: 'O conteúdo do arquivo não corresponde ao formato informado.' });
      return;
    }

    // D11: a regravação vem ANTES da confirmação. Confirmar primeiro e limpar
    // depois deixaria uma janela em que o anexo está marcado como verificado
    // com GPS e autor ainda no bucket.
    if (beforeLock.changed && !await rewriteStoredAsset(config.url, config.storageDeleteCredential, candidate.path, candidate.mimeType, beforeLock.bytes, controller.signal)) {
      throw new Error('briefing_asset_sanitize_write_failed');
    }
    const sanitizedSize = beforeLock.bytes.byteLength;

    const confirmed = await fetch(`${config.url}/rest/v1/rpc/confirm_site_briefing_asset_sanitized`, {
      method: 'POST', headers: serviceHeaders(config.serviceCredential), body: JSON.stringify({
        p_id: assetId,
        p_storage_path: candidate.path,
        p_mime_type: candidate.mimeType,
        p_sanitized_size_bytes: sanitizedSize,
      }), signal: controller.signal,
    });
    const verifiedAt = await confirmed.json().catch(() => null) as string | null;
    if (!confirmed.ok || typeof verifiedAt !== 'string' || Number.isNaN(Date.parse(verifiedAt))) throw new Error('verification_confirmation_failed');

    // A confirmação torna o objeto imutável para o titular. Uma segunda leitura
    // fecha a janela entre a primeira inspeção e esse bloqueio (TOCTOU).
    const locked = await inspectStoredAsset(config.url, config.storageDeleteCredential, {
      path: candidate.path, mimeType: candidate.mimeType, sizeBytes: sanitizedSize,
    }, controller.signal);
    // D11: além da assinatura, a limpeza roda de novo e TEM de responder "nada
    // mudou". Se ainda houver metadado a remover, o objeto no bucket não é o
    // que acabou de ser gravado — alguém escreveu nele durante a verificação.
    if (locked.status !== 'ok' || locked.changed || locked.bytes.byteLength !== sanitizedSize) {
      await removeRejectedAsset(config.url, config.storageDeleteCredential, candidate.path, assetId, controller.signal);
      response.status(422).json({ error: 'briefing_asset_signature_mismatch', message: 'O arquivo mudou durante a verificação e foi descartado.' });
      return;
    }
    response.status(200).json({ verifiedAt });
  } catch (error) {
    // Sem este registro, anexo recusado por falha de infraestrutura ficava
    // indistinguivel de anexo recusado por assinatura invalida do arquivo.
    logServerError('briefing_asset_verification_failed', { errorClass: errorClass(error) });
    response.status(503).json({ error: 'briefing_asset_verification_unavailable', message: 'Não conseguimos verificar o arquivo agora. Ele não foi anexado.' });
  } finally {
    clearTimeout(timeout);
  }
}
