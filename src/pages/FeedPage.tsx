import { FeedBar } from '../components/feed/FeedBar';
import { FeedShell } from '../components/feed/FeedShell';
import { useFeedSource } from '../components/feed/useFeedSource';
import { Seo } from '../components/Seo';

/**
 * Z-051/Z-055: feed de tela cheia (brinde por tela). A rota `/feed` é o destino
 * que a home mobile passa a abrir quando `VITE_FEED_MOBILE` está ligada (Z-055).
 */
export function FeedPage({ asHome = false }: { asHome?: boolean }) {
  const source = useFeedSource();

  return (
    <>
      {asHome ? (
        <Seo path="/" />
      ) : (
        <Seo
          title="Feed de brindes — Promo Brindes"
          description="Um brinde por tela: descubra produtos, ideias e tendências e salve o que combina com a sua campanha."
          path="/feed"
          noIndex
        />
      )}
      <FeedShell
        items={source.items}
        label="Feed de brindes"
        loading={source.loading}
        failed={Boolean(source.error)}
        onRetry={source.retry}
      />
      <FeedBar />
    </>
  );
}

export default FeedPage;