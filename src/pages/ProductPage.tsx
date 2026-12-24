import {
  ArrowRight,
  Box,
  Check,
  Minus,
  PackageCheck,
  Plus,
  Ruler,
  Share2,
  Sparkles,
  Weight,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { SectorDemand } from '../components/social/SectorDemand';
import { rememberedSector } from '../lib/sectorMemory';
import { CatalogError, ProductDetailSkeleton, ProductGridSkeleton } from '../components/CatalogFeedback';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { ProductApplications } from '../components/ProductApplications';
import { ProductCard } from '../components/ProductCard';
import { ProductDescription } from '../components/ProductDescription';
import { DownloadPackButton } from '../components/product/DownloadPackButton';
import { UsageQuickCheck } from '../components/product/UsageQuickCheck';
import { MOCKUP_FALLBACK_AREA } from '../lib/mockupFeed';
import { SeeWithMyBrand } from '../components/product/SeeWithMyBrand';
import { PairsWith } from '../components/product/PairsWith';
import { LeadTime } from '../components/product/LeadTime';
import { Techniques } from '../components/product/Techniques';
import { RealLife } from '../components/product/RealLife';
<<<<<<< HEAD
import { SizeInHand } from '../components/product/SizeInHand';
import { TextureCloseups } from '../components/product/TextureCloseups';
=======
import { PriceBands } from '../components/product/PriceBands';
>>>>>>> fd666a8a2 (feat(produto): faixas de preco por volume (Z-154) sobre a view do BD Gold)
import { techniqueCards } from '../lib/techniques';
import { ShareProductButton } from '../components/product/ShareProductSheet';
import { ProductLimits } from '../components/ProductLimits';
import { ReturnActions } from '../components/ReturnActions';
import { ProductGallery } from '../components/ProductGallery';
import { ShortVideo } from '../components/media/ShortVideo';
import { ContextualFaq } from '../components/ContextualFaq';
import { Seo } from '../components/Seo';
import { useQuoteCart } from '../context/quoteCart';
import { listReturnLabel, resolveListReturn } from '../lib/catalogReturn';
import { defaultQuoteQuantity } from '../lib/catalog';
import { rankRelatedProducts } from '../lib/catalogRanking';
import { parseCampaignSelectionFromPath, type CampaignSelection } from '../lib/campaignPresets';
import { trackFunnelEvent } from '../lib/analytics';
import { loadProductContent, type ProductContent } from '../lib/productContent';
import { usageIndex, usageIndexLinha } from '../lib/usageIndex';
import { useCatalog, useCategories, useProduct } from '../lib/hooks';
import { useNearViewport } from '../lib/useNearViewport';
import type { CatalogProduct, ProductColor } from '../types';
import { productSeo } from '../lib/productSeo';

// E-117: 12 candidatos bastam para ranquear 4; a consulta só sai quando a seção chega perto da tela.
function RelatedProducts({ product, campaign, enabled }: { product: CatalogProduct; campaign?: CampaignSelection; enabled: boolean }) {
  const related = useCatalog({ pageSize: 12, categoryId: product.mainCategoryId || undefined, sort: 'curated' }, 0, enabled);
  const products = rankRelatedProducts(related.data.products, product, campaign).slice(0, 4);
  if (!enabled || related.loading || related.stale) return <ProductGridSkeleton count={4} />;
  if (related.error || products.length === 0) return null;
  return <div className="product-grid">{products.map((item) => <ProductCard key={item.id} product={item} />)}</div>;
}

function productColorKey(color: ProductColor): string {
  return color.variantId ? `variant:${color.variantId}` : `name:${color.name.toLocaleLowerCase('pt-BR')}`;
}

export default function ProductPage() {
  const { identifier = '' } = useParams();
  const location = useLocation();
  // N-002: volta para a mesma lista (busca, filtros, página) de onde a pessoa veio.
  const listReturn = resolveListReturn(location.state);
  const catalogTarget = listReturn?.startsWith('/catalogo') ? listReturn : '/catalogo';
  const [retryKey, setRetryKey] = useState(0);
  const productState = useProduct(identifier, retryKey);
  const categories = useCategories();
  const cart = useQuoteCart();
  // UX49: os relacionados herdam a campanha já montada no orçamento e, quando
  // ainda não existe nenhuma, a que veio na lista de origem — público, escala e
  // clima escolhidos não são descartados ao abrir a ficha.
  const campaign = useMemo<CampaignSelection | undefined>(
    () => cart.campaign ?? parseCampaignSelectionFromPath(listReturn),
    [cart.campaign, listReturn],
  );
  // N-015: adicionar de novo um item já escolhido só soma quantidade; a pessoa
  // voltou à ficha para incluir, então o painel reabre (ver botão abaixo).
  const product = productState.data;
  const [selectedColor, setSelectedColor] = useState<ProductColor | undefined>();
  const [quantity, setQuantity] = useState(100);
  const [quantityDraft, setQuantityDraft] = useState('100');
  const [requestedQuantity, setRequestedQuantity] = useState<number | null>(null);
  const [shareStatus, setShareStatus] = useState('');
  const trackedProductRef = useRef('');
  const [relatedRef, relatedNearViewport] = useNearViewport<HTMLElement>();

  useLayoutEffect(() => {
    setSelectedColor(undefined);
    setShareStatus('');
    if (product) {
      const initialQuantity = defaultQuoteQuantity(product);
      setQuantity(initialQuantity);
      setQuantityDraft(String(initialQuantity));
      setRequestedQuantity(null);
    }
  }, [product]);

  function commitQuantityDraft() {
    if (!product) return quantity;
    const parsed = Number(quantityDraft);
    const minimum = product.minQuantity;
    const requested = Number.isFinite(parsed) && quantityDraft ? Math.round(parsed) : minimum;
    const nextQuantity = Math.min(999999, Math.max(minimum, requested));
    setRequestedQuantity(requested);
    setQuantity(nextQuantity);
    setQuantityDraft(String(nextQuantity));
    return nextQuantity;
  }

  const quantityAdjustment = product && requestedQuantity !== null && requestedQuantity < product.minQuantity
    ? `Ajustamos para o minimo deste item: ${product.minQuantity}.`
    : '';

  function adjustQuantity(delta: number) {
    if (!product) return;
    const draftValue = Number(quantityDraft);
    const baseQuantity = Number.isFinite(draftValue) && quantityDraft ? draftValue : quantity;
    const normalized = Math.min(999999, Math.max(product.minQuantity, Math.round(baseQuantity + delta)));
    setQuantity(normalized);
    setQuantityDraft(String(normalized));
  }

  useEffect(() => {
    if (!product || trackedProductRef.current === product.id) return;
    trackedProductRef.current = product.id;
    trackFunnelEvent('product_viewed', {
      product_id: product.id,
      category_id: product.mainCategoryId || product.categoryId || 'nao-informada',
    });
  }, [product]);

  // Z-067/Z-123: o conteudo editorial do SKU alimenta o video de uso e a vida do brinde; sem conteudo, nada ocupa a tela.
  const [content, setContent] = useState<ProductContent | null>(null);
  useEffect(() => {
    setContent(null);
    const sku = product?.sku;
    if (!sku) return;
    let active = true;
    void loadProductContent(sku)
      .then((loaded) => { if (active) setContent(loaded ?? null); })
      .catch(() => { if (active) setContent(null); });
    return () => { active = false; };
  }, [product?.sku]);
  const videoUso = content?.videoUso ?? null;
  const vidaBrinde = content?.vidaDoBrinde;
  // Z-121/Z-123: indice de uso 1-5 com a fonte que o sustenta, so quando o SKU declara algo.
  const uso = useMemo(() => usageIndex(content), [content]);
  const degrausVida = useMemo(
    () => ([
      ['umDia', 'No primeiro dia'],
      ['umaSemana', 'Na primeira semana'],
      ['umMes', 'Depois de um mes'],
    ] as const).filter(([chave]) => Boolean(vidaBrinde?.[chave])),
    [vidaBrinde],
  );

  const categoryName = categories.data.find((category) => category.id === product?.mainCategoryId)?.name;
  const productImages = useMemo(() => {
    if (!product) return [];
    return [...new Set([selectedColor?.imageUrl, ...product.images].filter((url): url is string => Boolean(url)))];
  }, [product, selectedColor]);
  // E-131/E-132: mesma descrição e mesmo dado estruturado (com URL, marca e trilha) do shell do servidor.
  const seo = useMemo(() => product ? productSeo(product) : undefined, [product]);

  async function shareProduct() {
    const shareData = { title: product?.name || 'Promo Brindes', url: window.location.href };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        if (product) trackFunnelEvent('product_shared', { product_id: product.id, mode: 'native' });
        setShareStatus('Link de referência compartilhado.');
        return;
      }
      await navigator.clipboard.writeText(shareData.url);
      if (product) trackFunnelEvent('product_shared', { product_id: product.id, mode: 'copy' });
      setShareStatus('Link de referência copiado.');
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setShareStatus('Não foi possível compartilhar agora. Tente copiar o link novamente.');
    }
  }

  if (productState.loading) {
    // N-085/N-086: o esqueleto acompanha as três colunas reais e anuncia o carregamento (aria-busy).
    return <ProductDetailSkeleton />;
  }
  if (productState.error) {
    return <><Seo title="Produto temporariamente indisponível" path={`/produto/${encodeURIComponent(identifier)}`} noIndex /><div className="container standalone-message"><CatalogError message={productState.error} onRetry={() => setRetryKey((key) => key + 1)} /></div></>;
  }
  if (!product) {
    return <><Seo title="Produto não encontrado" path={`/produto/${encodeURIComponent(identifier)}`} noIndex /><div className="container standalone-message"><CatalogError heading="Produto não encontrado." message="Não encontramos este produto. Ele pode ter saído do catálogo ou o endereço está incompleto." /><ReturnActions fallbackTo="/catalogo" fallbackLabel="Voltar ao catálogo" backLabel="Voltar aos resultados" /></div></>;
  }

  return (
    <>
      <Seo title={product.name} description={seo?.description} path={`/produto/${product.slug}`} image={product.imageUrl} jsonLd={seo?.jsonLd} />
      <div className="container product-page">
        {/* N-051: trilha única das páginas públicas, com o nível atual marcado como página corrente.
            N-018: o nível atual é o nome do produto, sem link, também quando a ficha não tem categoria. */}
        <Breadcrumbs
          returnLink={listReturn && listReturn !== '/catalogo' ? { to: listReturn, label: listReturnLabel(listReturn) } : undefined}
          items={[
            { label: 'Catálogo', to: catalogTarget },
            ...(categoryName ? [{ label: categoryName.replaceAll(' | ', ' & '), to: `/catalogo?categorias=${product.mainCategoryId}&nome=${encodeURIComponent(categoryName)}` }] : []),
            { label: product.name },
          ]}
        />

        <div className="product-detail">
          <header className="product-heading">
            <div className="product-info__topline"><span>{categoryName?.replaceAll(' | ', ' & ') || 'Radar Promo'}</span><div className="share-action"><button type="button" className="share-button" onClick={() => void shareProduct()}><Share2 size={17} /> Mandar para o time</button><span role="status" aria-live="polite">{shareStatus}</span></div></div>
            <h1 id="product-title">{product.name}</h1>
            <div className="product-heading__meta"><span className="product-code">Cód. {product.sku}</span>{product.isKit ? <span className="badge badge--paper">{product.isNew ? 'Kit novo' : 'Kit corporativo'}</span> : product.isNew && <span className="badge badge--ink">Novidade</span>}</div>
          </header>

          <ProductGallery key={product.id} images={productImages} name={product.name} />

          <section className="product-info product-panel" aria-labelledby="product-selection-title">
            <div className="quote-explainer">
              <span className="product-panel__eyebrow">Proposta sob medida</span>
              <h2 id="product-selection-title">Sua marca pode morar aqui.</h2>
              <p>Escolha cor e quantidade. Nosso time de especialistas confirma personalização e prazo. Você não paga nada pelo site.</p>
            </div>

            <ProductLimits product={product} />

            {product.colors.length > 0 && (
              <fieldset className="color-picker">
                <legend>Cor preferida <span>opcional</span></legend>
                <div className="color-picker__options">
                  <button type="button" className={!selectedColor ? 'is-active color-none' : 'color-none'} onClick={() => setSelectedColor(undefined)} aria-pressed={!selectedColor}>A definir</button>
                  {product.colors.map((color, index) => (
                    <button key={`${productColorKey(color)}-${index}`} type="button" className={selectedColor && productColorKey(selectedColor) === productColorKey(color) ? 'is-active' : ''} onClick={() => setSelectedColor(color)} aria-pressed={Boolean(selectedColor && productColorKey(selectedColor) === productColorKey(color))} title={color.name}>
                      <span style={{ backgroundColor: color.hex }} /> <em>{color.name}</em>
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            <div className="product-quantity">
              <div><label htmlFor="product-quantity">Quantidade estimada</label><span id="product-minimum-hint">{product.minQuantity > 1 ? `Mínimo deste item: ${product.minQuantity.toLocaleString('pt-BR')}` : 'Quantidade mínima a confirmar com nosso time de especialistas'}</span></div>
              <div className="quantity-control">
                <button type="button" onClick={() => adjustQuantity(-10)} aria-label="Diminuir quantidade"><Minus size={17} /></button>
                <input id="product-quantity" type="number" min={product.minQuantity} max="999999" inputMode="numeric" aria-describedby="product-minimum-hint product-quantity-adjustment" value={quantityDraft} onFocus={(event) => event.currentTarget.select()} onChange={(event) => setQuantityDraft(event.target.value.replace(/\D/g, ''))} onBlur={commitQuantityDraft} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} />
                <button type="button" onClick={() => adjustQuantity(10)} aria-label="Aumentar quantidade"><Plus size={17} /></button>
              </div>
              {quantityAdjustment && <p className="product-quantity__adjustment" id="product-quantity-adjustment" role="status">{quantityAdjustment}</p>}
            </div>

            <button className="button button--green button--wide button--large" type="button" onClick={() => { const alreadySelected = cart.items.some((item) => item.productId === product.id); cart.addProduct(product, commitQuantityDraft(), selectedColor); if (alreadySelected) cart.setDrawerOpen(true, 'product'); }}><Plus size={19} /> Adicionar à minha seleção</button>
            <div className="product-share-actions">
              <SeeWithMyBrand
                photoUrl={selectedColor?.imageUrl ?? product.imageUrl ?? productImages[0] ?? null}
                // Z-244/Z-258: sem `areaLogo` na ficha, a prévia usa a área de peito — o mesmo padrão
                // do card do feed (`MOCKUP_FALLBACK_AREA`) — em vez de sumir com o botão.
                area={content?.areaLogo ?? MOCKUP_FALLBACK_AREA}
                sku={product.sku}
                productName={product.name}
                techniqueId={content?.tecnicas?.[0]?.id ?? null}
              />
              <DownloadPackButton product={product} color={selectedColor} />
              <ShareProductButton
                product={product}
                color={selectedColor}
                selection={cart.items
                  .filter((item) => item.slug !== product.slug)
                  .map((item) => ({ name: item.name, sku: item.sku, photoUrl: item.imageUrl }))}
              />
            </div>
            <ul className="product-reassurance">
              <li><Check /> Sem checkout</li>
              {product.allowsPersonalization && <li><Check /> Pode receber sua marca</li>}
              <li><Check /> Atendimento com especialistas</li>
            </ul>
          </section>

          <section className="product-overview product-panel" aria-labelledby="product-overview-title">
            <div className="product-overview__description">
              <h2 id="product-overview-title">Sobre o produto</h2>
              <ProductDescription key={product.id} text={product.description || product.shortDescription} summary={product.shortDescription} />
              {(uso || vidaBrinde) && (
                <div className="product-life">
                  <h3>Vida do brinde</h3>
                  {uso && (
                    <p className="product-life__index">
                      <span className="product-life__dots" aria-hidden="true">
                        {[1, 2, 3, 4, 5].map((degrau) => <span key={degrau} className={degrau <= uso.valor ? 'is-on' : undefined} />)}
                      </span>
                      <span>{usageIndexLinha(uso)}</span>
                    </p>
                  )}
                  {vidaBrinde?.resumo && <p className="product-life__resumo">{vidaBrinde.resumo}</p>}
                  {uso && <UsageQuickCheck />}
                  {degrausVida.length > 0 && (
                    <dl className="product-life__steps">
                      {degrausVida.map(([chave, rotulo]) => (
                        <div key={chave}><dt>{rotulo}</dt><dd>{vidaBrinde?.[chave]}</dd></div>
                      ))}
                    </dl>
                  )}
                </div>
              )}
            </div>
            <div className="product-overview__specs">
              <h3>Especificações</h3>
              <dl className="product-facts">
                {product.materials.length > 0 && <div className="product-facts__wide"><dt><Sparkles aria-hidden="true" /> Materiais</dt><dd className="product-materials">{product.materials.map((material, index) => <span key={`${material}-${index}`}>{material}</span>)}</dd></div>}
                {([
                  ['Altura', product.dimensions.heightCm],
                  ['Largura', product.dimensions.widthCm],
                  ['Comprimento', product.dimensions.lengthCm],
                ] as const).map(([label, value]) => value ? <div key={label}><dt><Ruler aria-hidden="true" /> {label}</dt><dd>{value.toLocaleString('pt-BR')} cm</dd></div> : null)}
                {product.dimensions.weightG && <div><dt><Weight aria-hidden="true" /> Peso aproximado</dt><dd>{product.dimensions.weightG.toLocaleString('pt-BR')} g</dd></div>}
                {product.dimensions.capacityMl && <div><dt><Box aria-hidden="true" /> Capacidade</dt><dd>{product.dimensions.capacityMl.toLocaleString('pt-BR')} ml</dd></div>}
                {product.hasCommercialPackaging && <div className="product-facts__wide"><dt><PackageCheck aria-hidden="true" /> Apresentação</dt><dd>Embalagem individual</dd></div>}
              </dl>
              {product.materials.length === 0 && !Object.values(product.dimensions).some(Boolean) && !product.hasCommercialPackaging && <p className="product-specs-empty">Medidas, materiais e apresentação a confirmar com nosso time de especialistas.</p>}
            </div>
          </section>
        </div>

        {/* Z-289: só aparece para quem já informou o setor no "Me dá uma ideia". */}
        <SectorDemand sector={rememberedSector()} />

        {videoUso?.mp4 && (
          <section className="product-video section" aria-labelledby="product-video-title">
            <div className="section-heading"><div><span className="section-kicker">Como fica no dia a dia</span><h2 id="product-video-title">O brinde em uso</h2></div></div>
            <ShortVideo
              video={videoUso}
              productId={product.id}
              productName={product.name}
              corMostrada={(selectedColor ?? product.colors[0])?.name}
              temOutrasCores={product.colors.length > 1}
            />
          </section>
        )}

<<<<<<< HEAD
        <SizeInHand content={content} medidas={product.dimensions} />

        <TextureCloseups content={content} />
=======
        <PriceBands sku={product.sku} />
>>>>>>> fd666a8a2 (feat(produto): faixas de preco por volume (Z-154) sobre a view do BD Gold)

        {content?.combinaCom?.length ? <PairsWith skus={content.combinaCom} /> : null}

        <Techniques cards={techniqueCards(content)} />

        <LeadTime leadTimeDays={product.leadTimeDays} />
        <RealLife fotos={content?.naVidaReal} />

        <ProductApplications product={product} campaign={cart.campaign} />

        <ContextualFaq scope="product" />

        <section ref={relatedRef} className="related-section section" aria-labelledby="related-title">
          <div className="section-heading section-heading--split"><div><span className="section-kicker">Continue selecionando</span><h2 id="related-title">Ideias que podem entrar no mesmo conceito.</h2></div><Link className="text-link" to="/catalogo">Abrir catálogo <ArrowRight size={17} /></Link></div>
          <RelatedProducts product={product} campaign={campaign} enabled={relatedNearViewport} />
        </section>
      </div>
    </>
  );
}
