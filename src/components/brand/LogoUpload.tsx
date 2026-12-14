import { Image, RotateCcw, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { type ChangeEvent, useId, useRef, useState } from 'react';
import {
  analyzeLogo,
  LOGO_ACCEPTED_TYPES,
  LOGO_MAX_BYTES,
  type BrandKitDraft,
  type BrandKitSwatch,
  type LogoAnalysis,
  logoRejection,
  logoRejectionMessage,
  writeBrandKitDraft,
} from '../../lib/brandKit';
import { trackFunnelEvent } from '../../lib/analytics';
import type { PaletteColor } from '../../lib/image/palette';
import './logo-upload.css';

const DEFAULT_THRESHOLD = 245;
const THRESHOLD_MIN = 200;
const THRESHOLD_MAX = 255;

const contrastLabel: Record<PaletteColor['contrast'], string> = {
  'aa-branco': 'passa em AA sobre branco',
  'aa-preto': 'passa em AA sobre preto',
  nenhum: 'não passa em AA sobre branco nem sobre preto',
};

function swatchOf(color: PaletteColor): BrandKitSwatch {
  return { hex: color.hex, contrast: color.contrast };
}

export interface LogoUploadProps {
  /** Rascunho já guardado; permite ver, trocar e apagar o logo. */
  initial: BrandKitDraft | null;
  onSaved?: (draft: BrandKitDraft) => void;
  onRemoved?: () => void;
}

/**
 * Z-240: upload do logo com consentimento explicito.
 * Z-241: o fundo branco sai com limiar ajustavel e a pessoa pode desfazer.
 * Z-242: a paleta vem do proprio logo, sem IA, com o contraste conferido.
 *
 * O arquivo nunca sai do aparelho: o canvas rasteriza, corrige e reduz antes de
 * qualquer leitura, e o que fica guardado e so o PNG resultante no navegador.
 */
export function LogoUpload({ initial, onSaved, onRemoved }: LogoUploadProps) {
  const fieldId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [consent, setConsent] = useState(false);
  const [rights, setRights] = useState(Boolean(initial?.rightsDeclared));
  const [threshold, setThreshold] = useState(DEFAULT_THRESHOLD);
  const [analysis, setAnalysis] = useState<LogoAnalysis | null>(null);
  const [draft, setDraft] = useState<BrandKitDraft | null>(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const fileRef = useRef<File | null>(null);

  async function runAnalysis(file: File, removeBackground: boolean) {
    setBusy(true);
    setMessage(null);
    setSaved(false);
    try {
      const result = await analyzeLogo(file, {
        threshold: removeBackground ? threshold : null,
        rightsDeclared: rights,
      });
      setAnalysis(result);
      setDraft((current) => ({ ...result.draft, name: current?.name ?? result.draft.name }));
    } catch {
      setMessage('Não foi possível ler esta imagem. Tente outro arquivo PNG, JPG ou SVG.');
    } finally {
      setBusy(false);
    }
  }

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const rejection = logoRejection(file, consent, rights);
    if (rejection) {
      setMessage(logoRejectionMessage[rejection]);
      return;
    }
    fileRef.current = file;
    await runAnalysis(file, true);
  }

  async function toggleBackground() {
    if (!fileRef.current) return;
    await runAnalysis(fileRef.current, !(draft?.backgroundRemoved ?? false));
  }

  async function onThreshold(event: ChangeEvent<HTMLInputElement>) {
    const value = Number(event.target.value);
    setThreshold(value);
    if (!fileRef.current) return;
    await runAnalysis(fileRef.current, true);
  }

  function pickPrimary(color: PaletteColor) {
    setDraft((current) => (current ? { ...current, primary: swatchOf(color) } : current));
    setSaved(false);
  }

  function pickSecondary(color: PaletteColor) {
    setDraft((current) => (current ? { ...current, secondary: swatchOf(color) } : current));
    setSaved(false);
  }

  function onSave() {
    if (!draft?.logoDataUrl) {
      setMessage('Envie o logo antes de guardar.');
      return;
    }
    if (!rights) {
      setMessage(logoRejectionMessage.direitos);
      return;
    }
    const next: BrandKitDraft = { ...draft, name: draft.name.trim().slice(0, 60), rightsDeclared: true, savedAt: new Date().toISOString() };
    const stored = writeBrandKitDraft(next);
    setDraft(next);
    if (!stored) {
      setMessage('O navegador não aceitou guardar o logo. Apague itens antigos do site e tente de novo.');
      return;
    }
    trackFunnelEvent('brandkit_create', { colors: next.palette.length });
    setSaved(true);
    setMessage('Marca guardada neste navegador.');
    onSaved?.(next);
  }

  function onRemove() {
    writeBrandKitDraft(null);
    fileRef.current = null;
    setAnalysis(null);
    setDraft(null);
    setSaved(false);
    setMessage('Logo e cores apagados deste navegador.');
    onRemoved?.();
  }

  const colors = draft?.palette ?? [];
  const primaryIsLowContrast = draft?.primary?.contrast === 'nenhum';

  return (
    <div className="brand-logo-upload">
      <div className="brand-logo-upload__consent">
        <label htmlFor={`${fieldId}-consent`}>
          <input
            id={`${fieldId}-consent`}
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
          />
          <span>Autorizo guardar este logo para aplicar nas minhas campanhas.</span>
        </label>
        <label htmlFor={`${fieldId}-rights`}>
          <input
            id={`${fieldId}-rights`}
            type="checkbox"
            checked={rights}
            onChange={(event) => setRights(event.target.checked)}
          />
          <span>Tenho o direito de usar esta marca.</span>
        </label>
        <p className="brand-logo-upload__note">
          O arquivo é lido aqui no seu navegador: só o PNG resultante fica guardado neste aparelho. Para apagar,
          use "Apagar logo e cores" abaixo.
        </p>
      </div>

      <div className="brand-logo-upload__picker">
        <input
          ref={inputRef}
          id={`${fieldId}-file`}
          type="file"
          accept={LOGO_ACCEPTED_TYPES.join(',')}
          onChange={(event) => void onFile(event)}
          hidden
        />
        <button type="button" className="button button--green" onClick={() => inputRef.current?.click()} disabled={busy}>
          <Upload size={17} /> {draft?.logoDataUrl ? 'Trocar o logo' : 'Enviar o logo'}
        </button>
        <span className="brand-logo-upload__hint">PNG, JPG ou SVG até 2 MB. SVG é convertido em imagem aqui, sem passar cru.</span>
      </div>

      {busy && <p className="brand-logo-upload__status" role="status">Lendo a imagem…</p>}

      {draft?.logoDataUrl && (
        <div className="brand-logo-upload__preview">
          <figure>
            <img src={draft.logoDataUrl} alt="Logo enviado" width={draft.logoWidth} height={draft.logoHeight} />
            <figcaption>
              {draft.backgroundRemoved ? 'Fundo branco removido' : 'Original, com fundo'}
              {draft.logoWidth > 0 && ` · ${draft.logoWidth}×${draft.logoHeight} px`}
            </figcaption>
          </figure>
          <div className="brand-logo-upload__controls">
            {fileRef.current && (
              <button type="button" className="button button--ghost" onClick={() => void toggleBackground()} disabled={busy}>
                <RotateCcw size={16} /> {draft.backgroundRemoved ? 'Desfazer a remoção' : 'Remover o fundo branco'}
              </button>
            )}
            {fileRef.current && draft.backgroundRemoved && (
              <>
                <label htmlFor={`${fieldId}-threshold`}>Limiar do branco: {threshold}</label>
                <input
                  id={`${fieldId}-threshold`}
                  type="range"
                  min={THRESHOLD_MIN}
                  max={THRESHOLD_MAX}
                  value={threshold}
                  onChange={(event) => void onThreshold(event)}
                  disabled={busy}
                />
              </>
            )}
            {analysis && draft.backgroundRemoved && analysis.totalPixels > 0 && (
              <p className="brand-logo-upload__status" role="status">
                {Math.round((analysis.pixelsRemoved / analysis.totalPixels) * 100)}% dos pixels viraram transparentes.
              </p>
            )}
          </div>
        </div>
      )}

      {colors.length > 0 && (
        <div className="brand-logo-upload__palette">
          <h3>
            <Image size={17} /> Cores do logo
          </h3>
          <p className="brand-logo-upload__hint">Escolha a primária e a secundária. O contraste AA é conferido contra branco e preto.</p>
          <ul>
            {colors.map((color) => {
              const isPrimary = draft?.primary?.hex === color.hex;
              const isSecondary = draft?.secondary?.hex === color.hex;
              return (
                <li key={color.hex}>
                  <span className="brand-logo-upload__swatch" style={{ background: color.hex }} aria-hidden="true" />
                  <code>{color.hex}</code>
                  <span className="brand-logo-upload__contrast">{contrastLabel[color.contrast]}</span>
                  <span className="brand-logo-upload__roles">
                    <button type="button" onClick={() => pickPrimary(color)} aria-pressed={isPrimary}>
                      {isPrimary ? 'Primária' : 'Usar como primária'}
                    </button>
                    <button type="button" onClick={() => pickSecondary(color)} aria-pressed={isSecondary}>
                      {isSecondary ? 'Secundária' : 'Usar como secundária'}
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
          {primaryIsLowContrast && (
            <p className="brand-logo-upload__warning" role="alert">
              A cor primária escolhida não passa no contraste AA sobre branco nem sobre preto. Use como destaque,
              não como fundo de texto.
            </p>
          )}
        </div>
      )}

      {draft?.logoDataUrl && (
        <div className="brand-logo-upload__save">
          <label htmlFor={`${fieldId}-name`}>Nome desta marca</label>
          <input
            id={`${fieldId}-name`}
            type="text"
            value={draft.name}
            maxLength={60}
            placeholder="Ex.: Grupo Aurora"
            onChange={(event) => {
              const name = event.target.value;
              setDraft((current) => (current ? { ...current, name } : current));
              setSaved(false);
            }}
          />
          <button type="button" className="button button--dark" onClick={onSave} disabled={busy}>
            <ShieldCheck size={17} /> Guardar a marca
          </button>
          <button type="button" className="button button--ghost" onClick={onRemove}>
            <Trash2 size={16} /> Apagar logo e cores
          </button>
        </div>
      )}

      {message && (
        <p className={saved ? 'brand-logo-upload__status brand-logo-upload__status--ok' : 'brand-logo-upload__error'} role={saved ? 'status' : 'alert'}>
          {message}
        </p>
      )}
      <p className="brand-logo-upload__hint">
        Limite de arquivo: {Math.round(LOGO_MAX_BYTES / (1024 * 1024))} MB. O logo não é enviado para nenhum servidor
        enquanto a conta do estúdio não estiver ligada.
      </p>
    </div>
  );
}
