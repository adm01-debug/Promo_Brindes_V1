import { CheckCircle2, FileImage, LoaderCircle, LockKeyhole, Paperclip, Trash2, Upload } from 'lucide-react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCustomerAuth } from '../context/customerAuth';
import { briefingAssetSizeBand, trackFunnelEvent } from '../lib/analytics';
import {
  briefingAssetValidationError,
  deleteMyBriefingAsset,
  listMyBriefingAssets,
  MAX_BRIEFING_ASSETS,
  uploadMyBriefingAsset,
  type BriefingAsset,
  type BriefingAssetKind,
} from '../lib/briefingAssets';

/** Tempo mínimo do aviso de conclusão, para o visitante ver que o arquivo entrou. */
const CONFIRMATION_MS = 2_000;

function fileSize(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`
    : `${Math.max(1, Math.round(bytes / 1024)).toLocaleString('pt-BR')} KB`;
}

export function BriefingAssetUploader({ value, onChange, contactEmail, onBusyChange }: {
  value: string[];
  onChange: (ids: string[]) => void;
  contactEmail: string;
  /** Informa o formulário que há arquivo sendo enviado ou removido, para segurar o envio. */
  onBusyChange?: (busy: boolean) => void;
}) {
  const auth = useCustomerAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const sessionGeneration = useRef(0);
  const identityKeyRef = useRef<string | undefined>(undefined);
  const selectedAssetIdsRef = useRef(value);
  const [assets, setAssets] = useState<BriefingAsset[]>([]);
  const [kind, setKind] = useState<BriefingAssetKind>('logo');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // N-151: progresso nomeado por arquivo e envio bloqueado enquanto o anexo sobe.
  const [progress, setProgress] = useState<{ name: string; percent: number } | null>(null);
  const [removendo, setRemovendo] = useState('');
  const accountEmail = auth.user?.email?.trim().toLowerCase() || '';
  const normalizedContactEmail = contactEmail.trim().toLowerCase();
  const emailMismatch = Boolean(accountEmail && normalizedContactEmail && accountEmail !== normalizedContactEmail);
  selectedAssetIdsRef.current = value;

  useEffect(() => {
    const identityKey = auth.user ? `${auth.user.id}:${auth.identityEpoch}` : `anonymous:${auth.identityEpoch}`;
    const identityChanged = identityKeyRef.current !== undefined && identityKeyRef.current !== identityKey;
    identityKeyRef.current = identityKey;
    const selectedForThisSession = identityChanged ? [] : [...selectedAssetIdsRef.current];
    sessionGeneration.current += 1;
    setAssets([]);
    setError('');
    if (identityChanged || !auth.user) {
      selectedAssetIdsRef.current = [];
      onChange([]);
    }
    if (!auth.user) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    void listMyBriefingAssets()
      .then((items) => {
        if (!active) return;
        setAssets(items);
        const available = new Set(items.filter((item) => !item.quoteRequestId && item.verifiedAt).map((item) => item.id));
        const availableSelection = selectedForThisSession.filter((id) => available.has(id));
        selectedAssetIdsRef.current = availableSelection;
        onChange(availableSelection);
      })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Não foi possível carregar seus arquivos.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; sessionGeneration.current += 1; };
    // A troca de identidade é a fronteira de privacidade; mudanças de seleção não
    // devem refazer a consulta nem disputar com o upload em andamento.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.user?.id, auth.identityEpoch]);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const generation = sessionGeneration.current;
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const validationError = briefingAssetValidationError(file);
    if (validationError) { setError(validationError); return; }
    setLoading(true);
    setError('');
    // O envio da RPC é uma operação única: o avanço abaixo é o que mostramos;
    // dizer "100%" antes da resposta seria mentira.
    setProgress({ name: file.name, percent: 40 });
    const avanco = window.setInterval(() => setProgress((current) => (current ? { ...current, percent: Math.min(90, current.percent + 10) } : current)), 400);
    try {
      const asset = await uploadMyBriefingAsset(file, kind);
      trackFunnelEvent('briefing_asset_uploaded', { kind, mime: file.type, size_band: briefingAssetSizeBand(file.size) });
      if (generation !== sessionGeneration.current) return;
      setAssets((current) => [asset, ...current]);
      onChange([...new Set([...selectedAssetIdsRef.current, asset.id])]);
      setProgress({ name: file.name, percent: 100 });
      await new Promise((resolve) => setTimeout(resolve, CONFIRMATION_MS));
    } catch (reason) {
      if (generation === sessionGeneration.current) setError(reason instanceof Error ? reason.message : 'Não foi possível enviar o arquivo.');
    } finally {
      window.clearInterval(avanco);
      if (generation === sessionGeneration.current) {
        setLoading(false);
        setProgress(null);
      }
    }
  }

  async function remove(asset: BriefingAsset) {
    const generation = sessionGeneration.current;
    setRemovendo(asset.name);
    setLoading(true);
    setError('');
    try {
      await deleteMyBriefingAsset(asset);
      if (generation !== sessionGeneration.current) return;
      setAssets((current) => current.filter((item) => item.id !== asset.id));
      onChange(selectedAssetIdsRef.current.filter((id) => id !== asset.id));
    } catch (reason) {
      if (generation === sessionGeneration.current) setError(reason instanceof Error ? reason.message : 'Não foi possível remover o arquivo.');
    } finally {
      if (generation === sessionGeneration.current) { setLoading(false); setRemovendo(''); }
    }
  }

  useEffect(() => {
    onBusyChange?.(loading);
  }, [loading, onBusyChange]);

  if (!auth.user) {
    return <aside className="briefing-assets briefing-assets--locked"><LockKeyhole aria-hidden="true" /><div><strong>Quer anexar logo ou referências?</strong><p>Entre na sua conta para usar o envio privado. Sua seleção e este rascunho continuam aqui.</p><Link to="/entrar?next=/orcamento">Entrar para anexar</Link></div></aside>;
  }

  // E-103: durante o envio o conjunto fica ocupado, não desabilitado, para o foco não cair.
  return (
    <fieldset className="briefing-assets" disabled={emailMismatch} aria-busy={loading || undefined}>
      <legend><Paperclip aria-hidden="true" /> Logo e referências <span>opcional</span></legend>
      <p>Arquivos privados, disponíveis apenas para você e para o atendimento deste briefing. PNG, JPG ou WebP, até 10 MB.</p>
      {emailMismatch && <div className="briefing-assets__warning" role="alert">Use no formulário o mesmo e-mail da conta ({accountEmail}) para vincular estes arquivos com segurança.</div>}
      <div className="briefing-assets__toolbar">
        <label><span>Tipo do arquivo</span><select value={kind} disabled={loading} onChange={(event) => setKind(event.target.value as BriefingAssetKind)}><option value="logo">Logo da marca</option><option value="reference">Referência visual</option></select></label>
        <input ref={inputRef} aria-label="Enviar logo ou referência" className="sr-only" tabIndex={-1} aria-hidden="true" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => void upload(event)} />
        <button type="button" className="button button--outline" onClick={() => { if (!loading) inputRef.current?.click(); }} disabled={assets.length >= MAX_BRIEFING_ASSETS || emailMismatch} aria-disabled={loading || undefined}>{loading ? <LoaderCircle className="is-spinning" /> : <Upload />} {loading ? 'Processando…' : 'Escolher arquivo'}</button>
      </div>
      {progress && <div className="briefing-assets__progress" role="status" aria-live="polite">
        <div><LoaderCircle className="is-spinning" aria-hidden="true" /><span className="briefing-assets__progress-name">{progress.name}</span><strong>{progress.percent}%</strong></div>
        <progress value={progress.percent} max={100} aria-label={`Enviando ${progress.name}`} />
        {progress.percent === 100 && <small><CheckCircle2 aria-hidden="true" /> Arquivo anexado. O envio já pode continuar.</small>}
      </div>}
      {removendo && <p className="briefing-assets__removing" role="status">Removendo {removendo}…</p>}
      {error && <div className="field-error" role="alert">{error}</div>}
      {assets.length > 0 && <ul className="briefing-assets__list">
        {assets.map((asset) => {
          const selectable = !asset.quoteRequestId && Boolean(asset.verifiedAt);
          const removable = !asset.quoteRequestId;
          const selected = value.includes(asset.id);
          return <li key={asset.id} className={selected ? 'is-selected' : ''}>
            <label>
              <input type="checkbox" checked={selected} disabled={!selectable || emailMismatch || loading} onChange={(event) => onChange(event.target.checked ? [...new Set([...value, asset.id])] : value.filter((id) => id !== asset.id))} />
              <FileImage aria-hidden="true" />
              <span><strong>{asset.name}</strong><small>{fileSize(asset.sizeBytes)} · {asset.kind === 'logo' ? 'Logo' : 'Referência'}{asset.quoteRequestId ? ' · já enviado' : !asset.verifiedAt ? ' · reenvie para validar' : ''}</small></span>
            </label>
            {removable && <button type="button" aria-label={`Remover ${asset.name}`} onClick={() => void remove(asset)} disabled={loading}><Trash2 /></button>}
          </li>;
        })}
      </ul>}
      <small>{value.length} selecionado{value.length === 1 ? '' : 's'} para este briefing · {assets.length}/{MAX_BRIEFING_ASSETS} arquivos na biblioteca</small>
    </fieldset>
  );
}
