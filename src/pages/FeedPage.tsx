import { FeedBar } from '../components/feed/FeedBar';
import { FeedShell } from '../components/feed/FeedShell';
import { useFeedSource } from '../components/feed/useFeedSource';
import { useQuoteCart } from '../context/quoteCart';
import { saveFirstQuizAnswer } from '../lib/quizProgress';
import { Seo } from '../components/Seo';
import { publicPageMeta } from '../../shared/pageMeta';

/**
 * Z-051/Z-055: feed de tela cheia (brinde por tela). A rota `/feed` é o destino
 * que a home mobile passa a abrir quando `VITE_FEED_MOBILE` está ligada (Z-055).
 * Z-058: a resposta do item pergunta grava a jornada no carrinho (sem login) e o
 * feed se reordena na hora; "Trocar" apaga a resposta e devolve a pergunta.
 */
export function FeedPage({ asHome = false }: { asHome?: boolean }) {
  const source = useFeedSource();
  const cart = useQuoteCart();

  return (
    <>
      {asHome ? (
        <Seo path="/" />
      ) : (
        <Seo
          title={publicPageMeta.feed.title}
          description={publicPageMeta.feed.description}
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
        campaign={cart.campaign}
        onAnswer={(audience) => {
          saveFirstQuizAnswer(audience);
          cart.setCampaign({ ...cart.campaign, source: 'feed', audience });
        }}
        onChangeJourney={() => cart.setCampaign(undefined)}
      />
      <FeedBar />
    </>
  );
}

export default FeedPage;