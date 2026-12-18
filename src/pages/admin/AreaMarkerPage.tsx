// Z-162: ferramenta interna para desenhar a area de gravacao sobre a foto do
// produto. Ela nao escreve no banco nem em arquivo: mostra o JSON pronto para
// colar na ficha em content/produtos/<SKU>.json, que entra por PR revisado.
import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { ArrowLeft, Copy, ScanLine } from 'lucide-react';
import { CustomerRoute } from '../../components/CustomerRoute';
import { Seo } from '../../components/Seo';
import { fetchProduct } from '../../lib/catalog';
import { areaStatus, photoHash } from '../../lib/logoArea';

interface Retangulo {
  x: number;
  y: number;
  w: number;
  h: number;
}

const VAZIO: Retangulo = { x: 30, y: 33, w: 40, h: 20 };

function MarkerContent() {
  const [sku, setSku] = useState('');
  const [foto, setFoto] = useState('');
  const [erro, setErro] = useState('');
  const [retangulo, setRetangulo] = useState<Retangulo | null>(null);
  const [superficie, setSuperficie] = useState<'plana' | 'curva' | 'tecido' | 'irregular'>('plana');
  const [copiado, setCopiado] = useState(false);
  const fotoRef = useRef<HTMLImageElement | null>(null);
  const arrastando = useRef<{ x: number; y: number } | null>(null);

  const buscar = useCallback(async (event: React.FormEvent) => {
    event.preventDefault();
    setErro('');
    setCopiado(false);
    const codigo = sku.trim();
    if (!codigo) return;
    try {
      const produto = await fetchProduct(codigo);
      if (!produto) {
        setErro(`Nao encontrei o SKU ${codigo} no catalogo.`);
        setFoto('');
        setRetangulo(null);
        return;
      }
      setFoto(produto.imageUrl);
      setRetangulo(VAZIO);
      setSku(produto.sku ?? codigo);
    } catch {
      setErro('O catalogo nao respondeu agora. Tente de novo em instantes.');
    }
  }, [sku]);

  function posicao(event: ReactPointerEvent<HTMLDivElement>): { x: number; y: number } {
    const box = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(100, Math.max(0, ((event.clientX - box.left) / box.width) * 100)),
      y: Math.min(100, Math.max(0, ((event.clientY - box.top) / box.height) * 100)),
    };
  }

  function aoPressionar(event: ReactPointerEvent<HTMLDivElement>) {
    if (!foto) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const inicio = posicao(event);
    arrastando.current = inicio;
    setRetangulo({ x: inicio.x, y: inicio.y, w: 0, h: 0 });
  }

  function aoMover(event: ReactPointerEvent<HTMLDivElement>) {
    const inicio = arrastando.current;
    if (!inicio) return;
    const atual = posicao(event);
    setRetangulo({
      x: Math.min(inicio.x, atual.x),
      y: Math.min(inicio.y, atual.y),
      w: Math.abs(atual.x - inicio.x),
      h: Math.abs(atual.y - inicio.y),
    });
  }

  function aoSoltar() {
    arrastando.current = null;
    setRetangulo((atual) => (atual && (atual.w < 1 || atual.h < 1) ? VAZIO : atual));
  }

  const status = foto ? areaStatus(retangulo ? { ...retangulo, fotoHash: photoHash(foto) } : null, foto) : 'sem-area';
  const json = retangulo && foto
    ? JSON.stringify({
        areaLogo: {
          x: Number(retangulo.x.toFixed(1)),
          y: Number(retangulo.y.toFixed(1)),
          w: Number(retangulo.w.toFixed(1)),
          h: Number(retangulo.h.toFixed(1)),
          superficie,
          fotoHash: photoHash(foto),
        },
      }, null, 2)
    : '';

  async function copiar() {
    if (!json) return;
    try {
      await navigator.clipboard.writeText(json);
      setCopiado(true);
    } catch {
      setErro('O navegador nao deixou copiar. Selecione o texto abaixo e copie.');
    }
  }

  return (
    <div className="container area-marker">
      <Seo title="Marcar area do logo" path="/admin/marcar-area" noIndex />
      <Link className="text-link" to="/admin/orcamentos"><ArrowLeft size={16} aria-hidden="true" /> Voltar ao backoffice</Link>
      <span className="section-kicker">Ferramenta interna</span>
      <h1>Marcar a area do logo</h1>
      <p>Busque o SKU, arraste sobre a foto para desenhar o retangulo e copie o JSON para a ficha em <code>content/produtos/&lt;SKU&gt;.json</code>. A ficha entra por PR; nada e gravado aqui.</p>

      <form className="area-marker__search" onSubmit={(event) => void buscar(event)} role="search">
        <label htmlFor="area-sku">SKU do produto</label>
        <div>
          <input id="area-sku" value={sku} onChange={(event) => setSku(event.target.value)} placeholder="03006" inputMode="text" />
          <button type="submit" className="button button--compact">Buscar foto</button>
        </div>
      </form>

      {erro ? <p className="customer-data-error" role="alert">{erro}</p> : null}

      {foto ? (
        <>
          <div className="area-marker__surface">
            <label htmlFor="area-superficie">Superficie</label>
            <select id="area-superficie" value={superficie} onChange={(event) => setSuperficie(event.target.value as typeof superficie)}>
              <option value="plana">Plana</option>
              <option value="curva">Curva (desliga o mockup ate a fase 3)</option>
              <option value="tecido">Tecido</option>
              <option value="irregular">Irregular</option>
            </select>
          </div>

          <div
            className="area-marker__canvas"
            role="img"
            aria-label="Foto do produto com a area do logo"
            onPointerDown={aoPressionar}
            onPointerMove={aoMover}
            onPointerUp={aoSoltar}
            onPointerCancel={aoSoltar}
          >
            <img ref={fotoRef} src={foto} alt="" draggable={false} />
            {retangulo ? (
              <span
                className="area-marker__rect"
                style={{ left: `${retangulo.x}%`, top: `${retangulo.y}%`, width: `${retangulo.w}%`, height: `${retangulo.h}%` }}
              />
            ) : null}
          </div>

          <p className="area-marker__status" role="status">
            <ScanLine size={16} aria-hidden="true" /> Area marcada sobre esta foto: {status === 'foto-trocada' ? 'foto trocada, remarcar' : 'em dia'}.
          </p>

          <details className="area-marker__json">
            <summary>JSON para a ficha</summary>
            <pre>{json}</pre>
            <button type="button" className="button button--compact" onClick={() => void copiar()}>
              <Copy size={16} aria-hidden="true" /> {copiado ? 'Copiado' : 'Copiar JSON'}
            </button>
          </details>
        </>
      ) : null}
    </div>
  );
}

export default function AreaMarkerPage() {
  return (
    <CustomerRoute>
      <MarkerContent />
    </CustomerRoute>
  );
}
