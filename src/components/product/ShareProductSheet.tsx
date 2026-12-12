// Z-027: "compartilhar" sai com o MESMO pack de Z-020 pronto para mandar — PDF
// no WhatsApp, imagem 1080x1350/1080x1920 no Instagram e o link com a cor
// escolhida. Tudo gerado no aparelho: sem funcao serverless e sem custo.
import { useRef, useState } from 'react';
import { Camera, Link2, MessageCircle, Share2 } from 'lucide-react';
import type { CatalogProduct, ProductColor } from '../../types';
import { trackFunnelEvent } from '../../lib/analytics';
import { useDialogLayer } from '../../lib/dialogLayer';
import { backdropDismissProps } from '../../lib/overlayDismiss';
import { publicSiteOrigin } from '../../lib/siteOrigin';
import { loadProductContent } from '../../lib/productContent';
import { loadPhoto, saveBlob } from '../../lib/productPackMedia';
import { OverlayCloseButton } from '../OverlayCloseButton';
import type { CarouselItemSource } from '../../lib/productShareCard';

type ShareOptionId = 'whatsapp_pdf' | 'whatsapp_link' | 'instagram_feed' | 'instagram_story' | 'instagram_carrossel' | 'copiar_link';

const OPTIONS: Array<{ id: ShareOptionId; label: string; hint: string }> = [
  { id: 'whatsapp_pdf', label: 'WhatsApp com o pack', hint: 'Anexa o PDF com foto, ficha, gravação e prazo.' },
  { id: 'whatsapp_link', label: 'WhatsApp com o link', hint: 'Só o endereço: a página abre com esta cor.' },
  { id: 'instagram_feed', label: 'Imagem para o feed', hint: '1080×1350, pronta para postar.' },
  { id: 'instagram_story', label: 'Imagem para o story', hint: '1080×1920, com o QR no rodapé.' },
  { id: 'instagram_carrossel', label: 'Carrossel para o Instagram', hint: 'Até 10 imagens 1080×1350: o produto e os itens da seleção.' },
  { id: 'copiar_link', label: 'Copiar o link', hint: 'Para colar onde quiser.' },
];

function colorSlug(color?: ProductColor | null): string {
  if (!color?.name) return 'a-definir';
  return (
    color.name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'a-definir'
  );
}

function shareLink(productSlug: string, color?: ProductColor | null): string {
  return `${publicSiteOrigin()}/produto/${productSlug}?cor=${colorSlug(color)}`;
}

function shareText(productName: string, link: string): string {
  return `${productName} — ficha, foto, gravação e prazo: ${link}`;
}

/** Manda pelo menu do sistema quando o aparelho aceita arquivo; senão baixa. */
async function shareOrDownload(blob: Blob, fileName: string, title: string, text: string): Promise<'share' | 'download' | 'cancel'> {
  const file = new File([blob], fileName, { type: blob.type });
  const nav = navigator as Navigator & { canShare?: (data?: ShareData) => boolean };
  if (typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ files: [file] })) {
    try {
      await nav.share({ files: [file], title, text });
      return 'share';
    } catch (error) {
      // AbortError = quem desistiu no menu do sistema; não é falha nem download.
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancel';
      // Outro erro no menu nativo (comum no Android antigo): ainda dá para baixar.
    }
  }
  saveBlob(blob, fileName);
  return 'download';
}

/** Mesma regra do arquivo único, agora para o carrossel: tudo de uma vez ou um a um. */
async function shareManyOrDownload(blobs: Blob[], fileNames: string[], title: string, text: string): Promise<'share' | 'download' | 'cancel'> {
  if (blobs.length === 0) throw new Error('carrossel vazio');
  const files = blobs.map((blob, index) => new File([blob], fileNames[index] ?? `promo-brindes-${index + 1}.png`, { type: blob.type }));
  const nav = navigator as Navigator & { canShare?: (data?: ShareData) => boolean };
  if (typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ files })) {
    try {
      await nav.share({ files, title, text });
      return 'share';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancel';
    }
  }
  files.forEach((file, index) => {
    saveBlob(blobs[index] ?? file, file.name);
  });
  return 'download';
}

export interface ShareProductSheetProps {
  product: CatalogProduct;
  color?: ProductColor | null;
  /** Itens da seleção que entram no carrossel (depois da capa). */
  selection?: CarouselItemSource[];
  open: boolean;
  onClose: () => void;
}

export function ShareProductSheet({ product, color, selection = [], open, onClose }: ShareProductSheetProps) {
  const [busy, setBusy] = useState<ShareOptionId | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useDialogLayer({
    open,
    layerRef,
    onEscape: onClose,
    focusOnOpen: () => closeRef.current?.focus(),
    focusable: 'button:not([disabled])',
  });

  if (!open) return null;

  async function run(id: ShareOptionId): Promise<void> {
    setBusy(id);
    setNotice(null);
    setError(null);
    const link = shareLink(product.slug, color);
    try {
      if (id === 'copiar_link') {
        await navigator.clipboard.writeText(link);
        trackFunnelEvent('product_share', { formato: 'copiar_link', sku: product.sku });
        setNotice('Link copiado. É só colar na conversa.');
        return;
      }
      if (id === 'whatsapp_link') {
        trackFunnelEvent('product_share', { formato: 'whatsapp_link', sku: product.sku });
        window.open(`https://wa.me/?text=${encodeURIComponent(shareText(product.name, link))}`, '_blank', 'noopener');
        setNotice('Abrimos o WhatsApp com o link. A página mostra esta cor.');
        return;
      }

      const [{ buildPackPdf, packFileName }, { buildPackData }] = await Promise.all([
        import('../../lib/productPack'),
        import('../../lib/productPackData'),
      ]);
      const content = await loadProductContent(product.sku);
      const photo = await loadPhoto(color?.imageUrl || product.imageUrl);
      const data = buildPackData({ product, color, content });

      if (id === 'whatsapp_pdf') {
        const bytes = await buildPackPdf({ ...data, photo });
        const blob = new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' });
        const outcome = await shareOrDownload(blob, packFileName(product.slug, data.colorName), product.name, shareText(product.name, link));
        if (outcome === 'cancel') return;
        trackFunnelEvent('product_share', { formato: 'whatsapp_pdf', sku: product.sku });
        if (outcome === 'download') setNotice('Este navegador não compartilha arquivo direto: baixamos o PDF, é só anexar.');
        return;
      }

      const { buildShareCard, shareFileName, buildShareCarousel, carouselFileNames } = await import('../../lib/productShareCard');
      const format = id === 'instagram_feed' ? 'feed' : 'story';
      const cardData = {
        name: data.name,
        sku: data.sku,
        colorName: data.colorName,
        photo,
        photoNote: data.photoNote,
        fields: data.fields,
        techniques: data.techniques,
        leadTime: data.leadTime,
        minQuantity: data.minQuantity,
        url: link,
        siteOrigin: data.siteOrigin,
        contact: { phoneDisplay: data.contact.phoneDisplay, hours: data.contact.hours },
        noPriceNote: data.noPriceNote,
      };

      if (id === 'instagram_carrossel') {
        // As fotos dos itens vêm do mesmo proxy com CORS; item sem foto entra com
        // o aviso em vez de travar o carrossel inteiro.
        const slides = await Promise.all(
          selection.slice(0, 8).map(async (item) => ({
            name: item.name,
            detail: [item.sku, item.colorName].filter(Boolean).join(' · ') || null,
            photo: await loadPhoto(item.photoUrl || undefined),
          })),
        );
        const blobs = await buildShareCarousel(cardData, slides);
        const names = carouselFileNames(product.slug, blobs.length);
        const outcome = await shareManyOrDownload(blobs, names, product.name, shareText(product.name, link));
        if (outcome === 'cancel') return;
        trackFunnelEvent('product_share', { formato: 'instagram_carrossel', sku: product.sku });
        if (outcome === 'download') {
          setNotice('Este navegador não compartilha vários arquivos: baixamos as imagens, é só postar na ordem.');
        }
        return;
      }

      const blob = await buildShareCard(cardData, format);
      const outcome = await shareOrDownload(blob, shareFileName(product.slug, data.colorName, format), product.name, shareText(product.name, link));
      if (outcome === 'cancel') return;
      trackFunnelEvent('product_share', { formato: id, sku: product.sku });
      if (outcome === 'download') setNotice('Este navegador não compartilha arquivo direto: baixamos a imagem, é só postar.');
    } catch {
      setError('Não conseguimos preparar o arquivo agora. Tente de novo ou use "Copiar o link".');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="product-share__backdrop" role="presentation" {...backdropDismissProps(onClose)}>
      <div ref={layerRef} className="product-share" role="dialog" aria-modal="true" aria-labelledby="product-share-title">
        <header className="product-share__header">
          <div>
            <p className="product-share__eyebrow">Pack do produto</p>
            <h2 id="product-share-title">Compartilhar {product.name}</h2>
          </div>
          <OverlayCloseButton ref={closeRef} onClick={onClose} aria-label="Fechar o compartilhamento" />
        </header>

        <ul className="product-share__options">
          {OPTIONS.map((option) => (
            <li key={option.id}>
              <button type="button" className="product-share__option" onClick={() => { void run(option.id); }} disabled={busy !== null} aria-busy={busy === option.id}>
                <span className="product-share__icon" aria-hidden="true">
                  {option.id.startsWith('whatsapp') ? <MessageCircle size={18} /> : option.id.startsWith('instagram') ? <Camera size={18} /> : <Link2 size={18} />}
                </span>
                <span>
                  <strong>{busy === option.id ? 'Preparando…' : option.label}</strong>
                  <em>{option.hint}</em>
                </span>
              </button>
            </li>
          ))}
        </ul>

        {notice && <p className="product-share__notice" role="status">{notice}</p>}
        {error && <p className="product-share__error" role="alert">{error}</p>}
        <p className="product-share__note">A imagem sai com a foto desta cor, gravação, prazo e QR da página. Sem preço: a faixa fica na página.</p>
      </div>
    </div>
  );
}

/** Abre a folha do pack; fica ao lado de "Baixar o pack" e não muda a altura da ficha. */
export function ShareProductButton({
  product,
  color,
  selection = [],
}: {
  product: CatalogProduct;
  color?: ProductColor | null;
  selection?: CarouselItemSource[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="button button--paper product-share-trigger" onClick={() => setOpen(true)}>
        <Share2 size={16} aria-hidden="true" /> Compartilhar o pack
      </button>
      <ShareProductSheet product={product} color={color} selection={selection} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
