import { CheckCircle2, LoaderCircle, LockKeyhole, Palette, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCustomerAuth } from '../../context/customerAuth';
import type { BrandKitDraft } from '../../lib/brandKit';
import {
  brandKitNameError,
  deleteMyBrandKit,
  listMyBrandKits,
  MAX_BRAND_KITS,
  saveMyBrandKit,
  type SavedBrandKit,
} from '../../lib/brandKits';
import './brand-kit-account.css';

function savedLabel(iso: string): string {
  if (!iso) return '';
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '';
  return data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/**
 * Z-243: liga o estúdio da marca à conta do titular.
 * O rascunho continua local (Z-240); daqui em diante ele pode ser guardado na
 * Área do Cliente, listado e apagado como as demais marcas da conta.
 */
export function BrandKitAccount({ draft }: { draft: BrandKitDraft | null }) {
  const auth = useCustomerAuth();
  const [kits, setKits] = useState<SavedBrandKit[]>([]);
  const [nome, setNome] = useState('');
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removendo, setRemovendo] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const identityRef = useRef('');
  const generation = useRef(0);

  const temLogo = Boolean(draft?.logoDataUrl);
  const podeSalvar = temLogo && consent && !saving;

  useEffect(() => {
    const identidade = auth.user ? `${auth.user.id}:${auth.identityEpoch}` : '';
    if (identityRef.current === identidade) return;
    identityRef.current = identidade;
    generation.current += 1;
    const atual = generation.current;
    setKits([]);
    setError('');
    setAviso('');
    if (!auth.user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    void listMyBrandKits()
      .then((lista) => {
        if (generation.current === atual) setKits(lista);
      })
      .catch((falha: unknown) => {
        if (generation.current === atual) {
          setError(falha instanceof Error ? falha.message : 'Não foi possível carregar suas marcas.');
        }
      })
      .finally(() => {
        if (generation.current === atual) setLoading(false);
      });
  }, [auth.user, auth.identityEpoch]);

  useEffect(() => {
    if (draft?.name && !nome) setNome(draft.name.slice(0, 80));
  }, [draft?.name, nome]);

  async function guardar() {
    if (!draft) return;
    const nomeError = brandKitNameError(nome);
    if (nomeError) {
      setError(nomeError);
      return;
    }
    if (!consent) {
      setError('Marque a autorização para guardar o logo na conta.');
      return;
    }
    setSaving(true);
    setError('');
    setAviso('');
    try {
      const kit = await saveMyBrandKit({ nome, draft });
      setKits((atuais) => [kit, ...atuais.filter((item) => item.id !== kit.id)]);
      setAviso(`Marca "${kit.nome}" guardada na sua conta.`);
    } catch (falha) {
      setError(falha instanceof Error ? falha.message : 'Não foi possível guardar a marca agora.');
    } finally {
      setSaving(false);
    }
  }

  async function remover(kit: SavedBrandKit) {
    setRemovendo(kit.id);
    setError('');
    setAviso('');
    try {
      const apagou = await deleteMyBrandKit(kit.id);
      if (!apagou) {
        setError('Esta marca não está mais na sua conta.');
      } else {
        setAviso(`Marca "${kit.nome}" excluída da conta.`);
      }
      setKits((atuais) => atuais.filter((item) => item.id !== kit.id));
    } catch (falha) {
      setError(falha instanceof Error ? falha.message : 'Não foi possível apagar a marca agora.');
    } finally {
      setRemovendo('');
    }
  }

  if (auth.loading) return null;

  if (!auth.user) {
    return (
      <div className="brand-account">
        <div className="brand-account__gate">
          <LockKeyhole size={22} aria-hidden="true" />
          <div>
            <strong>Guarde a marca na sua conta</strong>
            <p>
              Entre na Área do Cliente para guardar o logo e as cores e usar em qualquer aparelho. Sua conta
              guarda até {MAX_BRAND_KITS} marcas.
            </p>
          </div>
          <Link className="button button--dark" to="/entrar">
            Entrar na conta
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="brand-account">
      <form
        className="brand-account__save"
        onSubmit={(evento) => {
          evento.preventDefault();
          void guardar();
        }}
      >
        <label htmlFor="brand-account-name">
          Nome desta marca na conta
          <input
            id="brand-account-name"
            type="text"
            value={nome}
            maxLength={80}
            placeholder="Ex.: ACME Brindes"
            onChange={(evento) => setNome(evento.target.value)}
            disabled={saving}
          />
        </label>
        <label className="brand-account__consent" htmlFor="brand-account-consent">
          <input
            id="brand-account-consent"
            type="checkbox"
            checked={consent}
            onChange={(evento) => setConsent(evento.target.checked)}
            disabled={saving}
          />
          Autorizo guardar este logo e estas cores na minha conta.
        </label>
        <div className="brand-account__actions">
          <button type="submit" className="button button--green" disabled={!podeSalvar}>
            {saving ? <LoaderCircle size={16} className="brand-account__spin" /> : <CheckCircle2 size={16} />}
            {saving ? 'Guardando…' : temLogo ? 'Guardar marca na conta' : 'Envie o logo primeiro'}
          </button>
          <p className="brand-account__hint">
            Guardadas: {kits.length} de {MAX_BRAND_KITS}
            {temLogo ? '' : ' · sem logo no estúdio, não há o que guardar'}
          </p>
        </div>
      </form>

      {error && (
        <p className="brand-account__error" role="alert">
          {error}
        </p>
      )}
      {aviso && (
        <p className="brand-account__status" role="status">
          {aviso}
        </p>
      )}

      {loading ? (
        <p className="brand-account__status" role="status">
          <LoaderCircle size={16} className="brand-account__spin" /> Carregando suas marcas…
        </p>
      ) : kits.length === 0 ? (
        <p className="brand-account__empty">
          <Palette size={18} aria-hidden="true" /> Nenhuma marca guardada na conta ainda.
        </p>
      ) : (
        <ul className="brand-account__list" aria-label="Marcas guardadas na conta">
          {kits.map((kit) => (
            <li key={kit.id} className="brand-account__item">
              <div className="brand-account__identity">
                <strong>{kit.nome}</strong>
                <span>
                  {kit.logoAssetId ? 'Com logo' : 'Sem logo'}
                  {kit.consentAt ? ' · consentimento registrado' : ''}
                  {savedLabel(kit.updatedAt) ? ` · ${savedLabel(kit.updatedAt)}` : ''}
                </span>
              </div>
              <ul className="brand-account__swatches">
                {kit.cores.paleta.map((cor) => (
                  <li key={cor}>
                    <span style={{ background: cor }} aria-hidden="true" />
                    <code>{cor}</code>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="button button--ghost"
                onClick={() => void remover(kit)}
                disabled={removendo === kit.id}
              >
                {removendo === kit.id ? <LoaderCircle size={16} className="brand-account__spin" /> : <Trash2 size={16} />}
                Apagar
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default BrandKitAccount;
