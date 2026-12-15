/**
 * Z-270 · cartão de um caminho de campanha.
 *
 * O cartão só mostra o que o servidor compôs: nome, ideia, mecânica, técnica da
 * ficha, mínimo e prazo vindos do conhecimento. Preço não existe aqui (ZD-03).
 * "Combinar" e "renomear" ficam na tela porque o resultado é a seleção do
 * visitante, não a resposta do modelo.
 */
import { Check, Pencil, Sparkles } from 'lucide-react';
import type { IdeaPath } from '../../../shared/ideaResult';

const SKU_LIMIT = 3;

function prazoLabel(path: IdeaPath): string | null {
  if (!path.prazoDiasUteis) return null;
  const { minimo, maximo } = path.prazoDiasUteis;
  return minimo === maximo ? `${minimo} dias úteis de personalização` : `${minimo} a ${maximo} dias úteis de personalização`;
}

export interface IdeaCardProps {
  path: IdeaPath;
  nome: string;
  selecionado: boolean;
  combinando: boolean;
  onCombinar: () => void;
  onRenomear: () => void;
  onLevarParaBriefing: () => void;
  onMandarParaAtendimento: () => void;
}

export default function IdeaCard({ path, nome, selecionado, combinando, onCombinar, onRenomear, onLevarParaBriefing, onMandarParaAtendimento }: IdeaCardProps) {
  const prazo = prazoLabel(path);
  const itens = path.itens ?? [];
  const semTexto = path.semTexto === true || (!path.ideia && !path.mecanica);

  return (
    <li className="idea-ai__path" data-selected={selecionado || combinando}>
      <h3>{nome}</h3>
      {semTexto ? (
        <p>Este caminho voltou só com o conteúdo confirmado do catálogo. A descrição vem no atendimento.</p>
      ) : (
        <>
          <p><strong>{path.ideia}</strong></p>
          {path.mecanica ? <p>{path.mecanica}</p> : null}
        </>
      )}
      <ul className="idea-ai__path-meta">
        {path.tecnica ? <li>Personalização: {path.tecnica.nome}</li> : null}
        {path.minimoUnidades ? <li>Mínimo: {path.minimoUnidades} peças</li> : null}
        {prazo ? <li>{prazo}</li> : null}
      </ul>
      <ul className="idea-ai__path-skus">
        {itens.slice(0, SKU_LIMIT).map((item) => (
          <li key={item.sku}>
            {item.slug ? <a href={`/produto/${item.slug}`}>{item.nome}</a> : item.nome} <span>({item.sku})</span>
          </li>
        ))}
        {!itens.length ? path.skus.slice(0, SKU_LIMIT).map((sku) => <li key={sku}>{sku}</li>) : null}
      </ul>
      <div className="idea-ai__path-actions">
        <button type="button" aria-pressed={combinando} onClick={onCombinar}>
          {combinando ? <><Check size={14} aria-hidden="true" /> Combinado com outro</> : 'Combinar'}
        </button>
        <button type="button" onClick={onRenomear}><Pencil size={14} aria-hidden="true" /> Renomear</button>
        <button type="button" onClick={onLevarParaBriefing}><Sparkles size={14} aria-hidden="true" /> Levar para o briefing</button>
        <button type="button" onClick={onMandarParaAtendimento}>Mandar para quem atende</button>
      </div>
    </li>
  );
}
