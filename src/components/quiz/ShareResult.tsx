import { BookOpen, Download, Share2 } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { useBrandKit } from '../../context/brandKit';
import { brandLogoSource } from '../../lib/brandKit';
import { trackFunnelEvent } from '../../lib/analytics';
import { CAMPAIGN_NAME_LIMIT, cleanCampaignName } from '../../lib/campaignResult';
import { withShareOrigin } from '../../lib/shareLanding';
import { buildCampaignCard, campaignCardFileName } from '../../lib/campaignShareCard';
import { publicSiteOrigin } from '../../lib/siteOrigin';
import { campaignStoriesSocialImage } from '../../../shared/socialImages';

/**
 * Z-094 (parte 2): o resultado do quiz tambem vai para o time.
 *
 * O link e o mesmo destino do Modo escolha (`/campanha/:token`): o servidor
 * assina nome, rotulos e ate tres SKUs em `api/campaign-token`, sem gravar nada
 * e sem dado pessoal. Trocar o nome invalida o link anterior, porque o nome
 * viaja dentro do token.
 */
interface ShareResultProps {
  /** Nome editado na tela; vazio cai na sugestao calculada. */
  name: string;
  suggestedName: string;
  /** Rotulos ja legiveis: momento, publico, escala, clima, data. */
  labels: readonly string[];
  skus: readonly string[];
  /** As mecânicas mostradas na tela; vão impressas no cartão baixado. */
  mechanics: readonly string[];
  deadline: string;
  onNameChange: (value: string) => void;
}

type ShareStatus = 'idle' | 'busy' | 'ready' | 'error';

export function ShareResult({ name, suggestedName, labels, skus, mechanics, deadline, onNameChange }: ShareResultProps) {
  // Z-243: com conta e kit, a campanha sai assinada com o nome e a cor da marca.
  const { active: marca } = useBrandKit();
  const [status, setStatus] = useState<ShareStatus>('idle');
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [savingCard, setSavingCard] = useState(false);
  const cachedUrl = useRef<string | null>(null);

  const displayName = cleanCampaignName(name) || suggestedName;

  const requestLink = useCallback(async (): Promise<string | null> => {
    if (url) return url;
    if (cachedUrl.current) return cachedUrl.current;
    setStatus('busy');
    try {
      const response = await fetch('/api/campaign-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          n: displayName,
          r: labels.slice(0, 4),
          k: skus.slice(0, 3).map((sku) => sku.toUpperCase()).filter(Boolean),
          t: Math.floor(Date.now() / 1000),
          ...(deadline ? { d: deadline } : {}),
          ...(marca?.nome ? { m: marca.nome } : {}),
          ...(marca?.acento ? { c: marca.acento } : {}),
        }),
      });
      if (!response.ok) throw new Error(`campaign_token_${response.status}`);
      const result = (await response.json()) as { token?: string };
      if (!result.token) throw new Error('campaign_token_empty');
      const link = `${publicSiteOrigin()}/campanha/${result.token}`;
      cachedUrl.current = link;
      setUrl(link);
      setStatus('ready');
      return link;
    } catch {
      setStatus('error');
      return null;
    }
  }, [deadline, displayName, labels, marca?.acento, marca?.nome, skus, url]);

  const copyLink = useCallback(async (known?: string, mode: 'copy' | 'native' = 'copy') => {
    const link = known ?? (await requestLink());
    if (!link) {
      setAnnouncement('Não consegui gerar o link agora. Tente de novo em instantes.');
      return;
    }
    try {
      await navigator.clipboard.writeText(withShareOrigin(link, 'quiz'));
      setCopied(true);
      trackFunnelEvent('quiz_share', { mode });
      setAnnouncement('Link copiado — cole no WhatsApp ou no e-mail do time.');
    } catch {
      setAnnouncement('Não consegui copiar. O link está no botão "Abrir o link".');
    }
  }, [requestLink]);

  // Z-094: cartao do resultado em 1080x1920 (story), sem preco (D16).
  const downloadCard = useCallback(async () => {
    if (savingCard) return;
    setSavingCard(true);
    setAnnouncement('Preparando o cartão.');
    try {
      // Z-243: o cartão baixado no aparelho leva nome, cor e logo da marca ativa.
      let logo: string | null = null;
      if (marca) {
        try {
          logo = await brandLogoSource(marca);
        } catch {
          logo = null;
        }
      }
      const blob = await buildCampaignCard({
        name: displayName,
        chips: labels,
        mechanics: [...mechanics],
        url,
        siteOrigin: publicSiteOrigin(),
        brand: marca ? { name: marca.nome, accent: marca.acento, logo } : null,
      }, 'story');
      const href = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = href;
      link.download = campaignCardFileName(displayName, 'story');
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(href);
      setAnnouncement('Cartão salvo — pronto para o story.');
    } catch {
      // Z-092: sem canvas (WebView antigo, memoria curta) abre a capa vertical
      // publicada em vez de deixar a pessoa sem cartao.
      setAnnouncement('Abrindo a capa em tamanho de story.');
      window.open(campaignStoriesSocialImage, '_blank', 'noopener');
    } finally {
      setSavingCard(false);
    }
  }, [displayName, labels, marca, mechanics, savingCard, url]);

  const shareResult = useCallback(async () => {
    const url = await requestLink();
    if (!url) {
      setAnnouncement('Não consegui gerar o link agora. Tente de novo em instantes.');
      return;
    }
    const title = displayName;
    const text = `Montei "${title}" no quiz de campanha da Promo Brindes. Dá uma olhada:`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url });
        trackFunnelEvent('quiz_share', { mode: 'native' });
        setAnnouncement('Link enviado.');
        return;
      } catch (error) {
        // Cancelou: nada aconteceu, e o link ja existe para copiar depois.
        if ((error as { name?: string }).name === 'AbortError') return;
      }
    }
    await copyLink(url, 'native');
  }, [copyLink, displayName, requestLink]);

  return (
    <section className="quiz-share" aria-labelledby="quiz-share-title">
      <h2 id="quiz-share-title" className="quiz-share__title">
        <BookOpen size={18} aria-hidden /> Levar a campanha para o time
      </h2>
      <p className="quiz-share__help" id="quiz-share-help">
        O link leva o nome da campanha, o resumo das respostas e até três peças. Não vai nome, e-mail nem telefone.
      </p>
      <label className="quiz-share__label" htmlFor="quiz-share-name">Nome da campanha</label>
      <input
        id="quiz-share-name"
        className="quiz-share__input"
        type="text"
        maxLength={CAMPAIGN_NAME_LIMIT}
        placeholder={suggestedName}
        value={name}
        onChange={(event) => {
          onNameChange(event.target.value);
          // Nome novo pede link novo: o anterior guarda o nome antigo.
          cachedUrl.current = null;
          setStatus('idle');
          setUrl(null);
          setCopied(false);
        }}
        aria-describedby="quiz-share-help"
      />
      <div className="quiz-share__actions">
        {/* Z-094: o cartão sai sempre, mesmo sem seleção persistente; sem canvas
            (WebView antigo) abre a capa publicada em vez de deixar sem cartão. */}
        <button type="button" className="quiz-share__card" onClick={() => { void downloadCard(); }} disabled={savingCard}>
          <Download size={16} aria-hidden /> {savingCard ? 'Gerando o cartão…' : 'Baixar cartão'}
        </button>
        <button type="button" className="quiz-actions__primary" onClick={() => { void shareResult(); }} disabled={status === 'busy'}>
          <Share2 size={16} aria-hidden /> {status === 'busy' ? 'Preparando o link…' : 'Mandar para o time'}
        </button>
        <button type="button" className="quiz-actions__secondary" onClick={() => { void copyLink(); }} disabled={status === 'busy'}>
          {copied ? 'Link copiado' : 'Copiar link'}
        </button>
        {status === 'ready' && url && (
          <a className="quiz-actions__secondary" href={withShareOrigin(url, 'quiz')} target="_blank" rel="noreferrer">
            Abrir o link
          </a>
        )}
      </div>
      {status === 'error' && (
        <p className="quiz-share__error" role="alert">
          O link não saiu agora. O resultado continua aqui nesta tela.
        </p>
      )}
      <span className="sr-only" role="status" aria-live="polite">{announcement}</span>
    </section>
  );
}