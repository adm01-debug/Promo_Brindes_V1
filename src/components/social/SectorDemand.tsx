/**
 * Z-289 · Prova social: "empresas do seu setor pedem..."
 *
 * Recebe o setor que a própria pessoa digitou. Sem setor, não renderiza nada
 * (nem pede a rede). Com setor, mostra a frase aprovada e as categorias mais
 * pedidas — sempre com "fonte: pedidos da Promo" e sem nome de cliente, que a
 * view (Z-288) sequer guarda.
 */

import { useEffect, useState } from 'react';
import { categoryLabel, loadSectorDemand, type SectorDemand as SectorDemandData } from '../../lib/sectorDemand';
import './sectorDemand.css';

interface SectorDemandProps {
  sector?: string;
  /** Título opcional; por padrão a frase pronta da Z-289. */
  heading?: string;
}

export function SectorDemand({ sector, heading }: SectorDemandProps) {
  const [data, setData] = useState<SectorDemandData | null>(null);
  const setor = sector?.trim() ?? '';

  useEffect(() => {
    if (setor.length < 2) {
      setData(null);
      return;
    }
    const controller = new AbortController();
    let active = true;
    void loadSectorDemand(setor, controller.signal).then((result) => {
      if (active) setData(result);
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [setor]);

  if (setor.length < 2 || !data?.sentence) return null;

  return (
    <section className="sector-demand" aria-labelledby="sector-demand-heading">
      <h2 id="sector-demand-heading" className="sector-demand__title">{heading ?? data.sentence}</h2>
      {heading ? <p className="sector-demand__lead">{data.sentence}</p> : null}
      <ul className="sector-demand__list">
        {data.rows.slice(0, 3).map((row) => (
          <li key={row.category} className="sector-demand__item">
            <span className="sector-demand__category">{categoryLabel(row.category)}</span>
            <span className="sector-demand__count">{row.orders} pedidos</span>
          </li>
        ))}
      </ul>
      <p className="sector-demand__note">Contagem anônima dos pedidos da Promo no período; nenhum cliente aparece por aqui.</p>
    </section>
  );
}

export default SectorDemand;
