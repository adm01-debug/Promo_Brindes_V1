import { Component, type ReactNode } from "react";
import { reportClientError } from "../lib/clientObservability";

interface Props {
  children: ReactNode;
  /** N-096: a barreira avisa quem a montou antes de registrar a falha. */
  onError?: (error: unknown) => void;
}

interface State {
  failed: boolean;
  incidentId: string;
}

/**
 * CA 089: identificador curto e estável para a falha. A pessoa informa esse
 * código no contato e o time cruza com o log do servidor sem precisar pedir
 * print de tela nem dados do navegador.
 */
export function createIncidentId(random = Math.random): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let id = "";
  for (let index = 0; index < 8; index += 1) {
    id += alphabet[Math.floor(random() * alphabet.length)] || "A";
  }
  return id;
}

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { failed: false, incidentId: "" };

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    // N-096: classificar a falha (pedaço de código versus erro de página) é
    // responsabilidade de quem envolveu a barreira, não dela.
    this.props.onError?.(error);
    const incidentId = this.state.incidentId || createIncidentId();
    if (!this.state.incidentId) this.setState({ incidentId });
    // O stack completo pode conter texto de dados renderizados: o coletor
    // recebe apenas classe e rota. Sem registro próprio no console (E-174): o
    // React já registra o erro capturado, e o detalhe fica com ele.
    reportClientError(error, incidentId);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    // N-084: o erro acontece dentro do layout, que segue de pé. O bloco ocupa o
    // lugar do conteúdo e não se declara `main`: substituir o conteúdo
    // principal inteiro deixava a pessoa sem menu, sem rodapé e sem saída.
    return (
      <section className="app-error" aria-labelledby="app-error-title" role="alert">
        <span className="section-kicker">Pausa técnica</span>
        <h1 id="app-error-title">Essa página não carregou como deveria.</h1>
        <p>
          Sua seleção continua salva neste navegador. Recarregue para tentar novamente. Se o
          problema voltar, é uma <strong>manutenção programada</strong> ou uma falha nossa — avise a
          equipe com o código abaixo e não é preciso reenviar nada.
        </p>
        <p className="app-error__incident">
          Código do incidente: <strong>{this.state.incidentId || "—"}</strong>
        </p>
        <div className="app-error__actions">
          <button
            className="button button--dark"
            type="button"
            onClick={() => window.location.reload()}
          >
            Recarregar página
          </button>
          <a
            className="button button--outline"
            href={`/contato?incidente=${encodeURIComponent(this.state.incidentId)}`}
          >
            Falar com a equipe
          </a>
          {/* N-084: recarregar pode devolver o mesmo erro; a volta é a saída. */}
          <a className="button button--outline" href="/">
            Voltar ao início
          </a>
        </div>
      </section>
    );
  }
}
