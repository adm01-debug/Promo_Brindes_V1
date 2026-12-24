import type { FeedItem, FeedRenderContext } from '../feedItems';

/**
 * G09: bastidores — vídeo do processo e uma linha de "como fazemos". O vídeo não
 * toca sozinho: `preload="none"` com poster, e o controle de som/play é da Z-067.
 */
export function BehindTheScenesFeedItem({ item }: { item: FeedItem; context: FeedRenderContext }) {
  if (item.kind !== 'bastidores') return null;
  return (
    <section className="feed-card" aria-label={item.title}>
      {item.videoUrl && (
        <div className="feed-card__video">
          <video
            src={item.videoUrl}
            poster={item.posterUrl}
            muted
            loop
            playsInline
            preload="none"
            controls
            aria-label={item.title}
          />
        </div>
      )}
      <div className="feed-card__body">
        <p className="feed-card__eyebrow"><span>Bastidores</span></p>
        <h2 className="feed-card__title"><span>{item.title}</span></h2>
        <p className="feed-card__summary"><span>{item.line}</span></p>
      </div>
    </section>
  );
}
