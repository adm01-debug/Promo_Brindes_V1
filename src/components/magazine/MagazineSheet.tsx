import type { CSSProperties, ReactNode } from 'react';
import type { MagazineEdition, MagazinePage } from '../../lib/pg4/magazine/types';
import { magazineModelSpec } from '../../lib/pg4/magazine/models';
import { readableMagazineAccent } from '../../lib/magazineAccent';

interface MagazineSheetProps {
  page: MagazinePage;
  edition: Pick<MagazineEdition, 'title' | 'subject' | 'createdAt' | 'model' | 'items' | 'unavailable' | 'expiresAt' | 'brand' | 'deadline' | 'contact' | 'accent'>;
  total: number;
  brand?: string | null;
  /** Z-194: URL assinada do logo autorizado; sem consentimento o valor é nulo. */
  logoSrc?: string | null;
  favorite?: boolean;
  onToggleFavorite?: (index: number) => void;
  /** Z-157: soma estimada na última página. Só o leitor passa; impressão, PDF e miniatura ficam sem preço. */
  priceSum?: ReactNode;
}

const dateFormat = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
const shortDateFormat = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

function portraitDate(value: string): string | null {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : dateFormat.format(date);
}

function shortDate(value: string): string | null {
  // `AAAA-MM-DD` sem hora fica em UTC no fuso de Brasilia; ancorar ao meio-dia
  // evita o dia anterior na pagina de aprovacao.
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value);
  return Number.isNaN(date.getTime()) ? null : shortDateFormat.format(date);
}

function pageLabel(page: MagazinePage, total: number): string {
  if (page.kind === 'capa') return 'Capa da revista';
  if (page.kind === 'fecho') return 'Última página da revista';
  if (page.kind === 'secao') return `Seção ${page.sectionTitle ?? 'da revista'}`;
  return `Página ${page.index + 1} de ${total}`;
}

export default function MagazineSheet({ page, edition, total, brand, logoSrc, favorite = false, onToggleFavorite, priceSum }: MagazineSheetProps) {
  const spec = magazineModelSpec(edition.model);
  const masthead = (brand ?? '').trim() || 'Promo Brindes';
  const portrait = portraitDate(edition.createdAt);
  const expires = edition.expiresAt ? portraitDate(edition.expiresAt) : null;
  const audience = (edition.brand ?? '').trim();
  const deadline = edition.deadline ? shortDate(edition.deadline) : null;
  const contact = (edition.contact ?? '').trim();
  // Z-243/Z-197: o acento do kit de marca entra por variável CSS, escurecido até
  // passar AA contra o papel; sem marca, vale o acento padrão de `magazine.css`.
  const accent = readableMagazineAccent(edition.accent);

  return (
    <section
      className={`magazine-sheet magazine-sheet--${spec.id} magazine-sheet--${page.kind}`}
      aria-label={pageLabel(page, total)}
      aria-roledescription="página de revista"
      data-model={spec.id}
      data-kind={page.kind}
      style={accent ? ({ '--magazine-accent': accent } as CSSProperties) : undefined}
    >
      {page.kind === 'capa' ? (
        <header className="magazine-sheet__masthead">
          {logoSrc ? (
            <img
              className="magazine-sheet__logo"
              src={logoSrc}
              alt={audience ? `Logotipo de ${audience}` : 'Logotipo de quem enviou esta revista'}
              decoding="async"
            />
          ) : null}
          <p className="magazine-sheet__brand">{masthead}</p>
          <h1 className="magazine-sheet__title">{edition.title}</h1>
          {audience ? <p className="magazine-sheet__exclusive">Cat&aacute;logo exclusivo para {audience}</p> : null}
          {edition.subject ? <p className="magazine-sheet__subject">{edition.subject}</p> : null}
          <p className="magazine-sheet__portrait">
            {portrait ? <>Retrato de <time dateTime={edition.createdAt}>{portrait}</time></> : null}
            {portrait ? ' · ' : null}
            {edition.items.length} {edition.items.length === 1 ? 'brinde' : 'brindes'}
          </p>
          {expires ? (
            <p className="magazine-sheet__notice">
              Este link é um retrato do catálogo e vale até <time dateTime={edition.expiresAt ?? ''}>{expires}</time>.
              Depois disso a revista some junto com a seleção. Alterou a seleção? Gere um link novo.
            </p>
          ) : null}
          {edition.unavailable > 0 ? (
            <p className="magazine-sheet__notice">
              {edition.unavailable === 1
                ? '1 brinde desta seleção saiu do catálogo.'
                : `${edition.unavailable} brindes desta seleção saíram do catálogo.`}
            </p>
          ) : null}
        </header>
      ) : null}

      {page.kind === 'secao' ? (
        <header className="magazine-sheet__section">
          <p className="magazine-sheet__brand">{masthead}</p>
          <h2 className="magazine-sheet__section-title">{page.sectionTitle}</h2>
        </header>
      ) : null}

      {page.kind === 'itens' ? (
        <>
          <header className="magazine-sheet__folio">
            <span className="magazine-sheet__brand">{masthead}</span>
            <span className="magazine-sheet__count">
              {page.index + 1} / {total}
            </span>
          </header>
          <ol className="magazine-sheet__grid">
            {page.items.map((item, position) => (
              <li
                key={item.key}
                className={`magazine-card${position === 0 && spec.id === 'editorial' ? ' magazine-card--hero' : ''}`}
              >
                <figure className="magazine-card__media">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} loading="lazy" decoding="async" width="640" height="640" />
                  ) : (
                    <span className="magazine-card__placeholder" aria-hidden="true" />
                  )}
                </figure>
                <div className="magazine-card__body">
                  <h3 className="magazine-card__name">{item.name}</h3>
                  {item.kitName ? (
                    <p className="magazine-card__kit">
                      {item.kitName}
                      {item.kitQuantity ? ` · ${item.kitQuantity} conjuntos` : ''}
                      {item.unitsPerKit ? ` · ${item.unitsPerKit} un. cada` : ''}
                    </p>
                  ) : null}
                  {item.colorName ? <p className="magazine-card__color">Cor: {item.colorName}</p> : null}
                  <p className="magazine-card__meta">
                    {item.quantity ? `${item.quantity} unidades` : 'Quantidade a definir'}
                    {item.sku ? ` · ${item.sku}` : ''}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </>
      ) : null}

      {page.kind === 'fecho' ? (
        <div className="magazine-sheet__closing">
          <p className="magazine-sheet__brand">{masthead}</p>
          <h2 className="magazine-sheet__closing-title">O que voc&ecirc; aprova</h2>
          <dl className="magazine-sheet__approval">
            <div>
              <dt>Brindes</dt>
<dd>{`${edition.items.length} ${edition.items.length === 1 ? 'referência' : 'referências'}`}</dd>
            </div>
            <div>
              <dt>Pe&ccedil;as</dt>
              <dd>{edition.items.reduce((sum, item) => sum + (Number.isFinite(item.quantity) ? item.quantity : 0), 0)} unidades</dd>
            </div>
            {deadline ? (
              <div>
                <dt>Prazo pretendido</dt>
                <dd><time dateTime={edition.deadline ?? ''}>{deadline}</time></dd>
              </div>
            ) : null}
            {contact ? (
              <div>
                <dt>Falar com</dt>
                <dd>{contact}</dd>
              </div>
            ) : null}
          </dl>
          {priceSum}
          <p className="magazine-sheet__closing-text">Quantidades, personaliza&ccedil;&atilde;o e frete s&atilde;o confirmados no briefing. Gostou? Monte a sua revista com os brindes da sua campanha.</p>
          <a className="magazine-sheet__cta" href="/montar-kit">
            Monte a sua
          </a>
          <a className="magazine-sheet__back" href="/catalogo">
            Ver o catálogo completo
          </a>
        </div>
      ) : null}

      {onToggleFavorite ? (
        <button
          type="button"
          className="magazine-sheet__favorite"
          aria-pressed={favorite}
          aria-label={favorite ? `Remover a página ${page.index + 1} dos favoritos` : `Favoritar a página ${page.index + 1}`}
          onClick={() => onToggleFavorite(page.index)}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
            <path
              d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.2L5 21V4a1 1 0 0 1 1-1z"
              fill={favorite ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      ) : null}
    </section>
  );
}