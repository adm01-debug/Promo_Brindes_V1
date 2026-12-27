import { type CSSProperties, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { decodeCampaignToken } from '../../shared/campaignToken';
import { campaignCardImage } from '../../shared/socialImages';
import { fetchCatalog } from '../lib/catalog';
import { featureFlagEnabled } from '../lib/featureFlags';
import type { CatalogProduct } from '../types';
import './campaign.css';

/**
 * Z-093: resultado da campanha compartilhado por link.
 *
 * O token carrega so o que a pessoa viu na tela (nome, rotulos, frase do estilo
 * e ate tres SKUs), entao a pagina desenha na hora e busca no catalogo apenas
 * os produtos citados. Nada aqui e pessoal e nada e indexavel.
 */
export default function CampaignResultPage() {
  const { token = '' } = useParams<{ token: string }>();
  // Z-243: o cartao social acompanha a marca do link; `/api/og-card` cai no padrao sem token.
  const socialImage = campaignCardImage(token);
  const payload = useMemo(() => decodeCampaignToken(token), [token]);
  const skus = useMemo(() => payload?.k ?? [], [payload]);
  const skuKey = skus.join('|');
  const [products, setProducts] = useState<CatalogProduct[] | null>(null);
  // /quiz e /escolher só existem com a flag ligada (App.tsx); sem elas, o caminho é o montador de kit.
  const escolhaLigada = featureFlagEnabled('swipe');
  const montarHref = featureFlagEnabled('quizV2') ? '/quiz' : escolhaLigada ? '/escolher' : '/montar-kit';

  useEffect(() => {
    const list = skuKey ? skuKey.split('|') : [];
    if (!list.length) {
      setProducts([]);
      return;
    }
    const controller = new AbortController();
    setProducts(null);
    fetchCatalog({ skus: list, pageSize: list.length }, controller.signal)
      .then((result) => setProducts(result.products))
      // Catalogo fora do ar nao derruba a pagina: o link continua contando a campanha.
      .catch(() => setProducts([]));
    return () => controller.abort();
  }, [skuKey]);

  if (!payload) {
    return (
      <main className="campaign-page">
        <Seo
          title="Campanha compartilhada"
          description="Link de campanha da Promo Brindes."
          path={`/campanha/${token}`}
          image={socialImage}
          noIndex
        />
        <div className="campaign-empty">
          <p className="campaign-kicker">Campanha compartilhada</p>
          <h1>Este link não abre mais</h1>
          <p>O link pode ter expirado (ele vale 30 dias) ou vindo incompleto. Monte a sua campanha em poucos minutos.</p>
          <div className="campaign-actions">
            <Link className="campaign-button" to={montarHref}>Montar a minha campanha</Link>
            {escolhaLigada
              ? <Link className="campaign-link" to="/escolher">Ver produtos no Modo escolha</Link>
              : <Link className="campaign-link" to="/catalogo">Ver tudo no catálogo</Link>}
          </div>
        </div>
      </main>
    );
  }

  const labels = payload.r ?? [];
  // Z-243: com marca no link, a cor de destaque e o nome sao os da conta; sem
  // marca, a classe nem entra e a pagina fica exatamente como estava.
  const marca = typeof payload.m === 'string' ? payload.m : '';
  const acento = /^#[0-9a-f]{6}$/i.test(payload.c ?? '') ? (payload.c as string) : '';
  return (
    <main className="campaign-page" style={acento ? ({ '--campaign-accent': acento } as CSSProperties) : undefined}>
      <Seo
        title={payload.n}
        description={payload.s ? `${payload.n}: ${payload.s}` : `Campanha ${payload.n} montada no Modo escolha da Promo Brindes.`}
        path={`/campanha/${token}`}
        image={socialImage}
        noIndex
      />
      <header className="campaign-head">
        <p className="campaign-kicker">{marca ? `Campanha de ${marca}` : 'Campanha compartilhada'}</p>
        <h1>{payload.n}</h1>
        {payload.s ? <p className="campaign-style">“{payload.s}”</p> : null}
        {labels.length ? (
          <ul className="campaign-labels">
            {labels.map((label) => <li key={label}>{label}</li>)}
          </ul>
        ) : null}
      </header>

      {skus.length ? (
        <section className="campaign-picks" aria-labelledby="campaign-picks-title">
          <h2 id="campaign-picks-title">Produtos escolhidos</h2>
          <ul className="campaign-grid">
            {skus.map((sku) => {
              const product = products?.find((item) => item.sku?.toUpperCase() === sku);
              return (
                <li key={sku} className="campaign-card">
                  {product ? (
                    <>
                      {product.imageUrl ? (
                        <img src={product.imageUrl} alt="" loading="lazy" width={320} height={320} />
                      ) : null}
                      <p className="campaign-card__name">{product.name}</p>
                      <Link className="campaign-link" to={`/produto/${product.slug}`}>Ver a ficha</Link>
                    </>
                  ) : (
                    <>
                      <p className="campaign-card__name">{sku}</p>
                      <Link className="campaign-link" to={`/catalogo?sku=${encodeURIComponent(sku)}`}>Procurar no catálogo</Link>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
          {products === null ? <p className="campaign-hint">Carregando as fotos do catálogo…</p> : null}
        </section>
      ) : null}

      <section className="campaign-next" aria-labelledby="campaign-next-title">
        <h2 id="campaign-next-title">Continue a partir daqui</h2>
        <p>Monte a sua versão, ajuste quantidades e envie o briefing — a gente responde com proposta.</p>
        <div className="campaign-actions">
          <Link className="campaign-button" to={montarHref}>Montar a minha campanha</Link>
          <Link className="campaign-link" to="/catalogo">Ver tudo no catálogo</Link>
        </div>
      </section>
    </main>
  );
}
