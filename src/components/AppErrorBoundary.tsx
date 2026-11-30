import { Component, type ErrorInfo, type ReactNode } from 'react';
import { reportClientError } from '../lib/clientObservability';

interface Props {
  children: ReactNode;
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
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id = '';
  for (let index = 0; index < 8; index += 1) {
    id += alphabet[Math.floor(random() * alphabet.length)] || 'A';
  }
  return id;
}

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { failed: false, incidentId: '' };

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    const incidentId = this.state.incidentId || createIncidentId();
    if (!this.state.incidentId) this.setState({ incidentId });
    // O stack completo pode conter texto de dados renderizados. No console e
    // no coletor registramos apenas classe e rota; o detalhe fica no ambiente
    // de desenvolvimento, onde o React já o apresenta ao desenvolvedor.
    console.error('site_frontend_error', { incidentId, errorClass: error.name || 'Error', route: window.location.pathname, component: info.componentStack?.split('\n')[1]?.trim() || null });
    reportClientError(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="app-error" role="alert">
        <span className="section-kicker">Pausa técnica</span>
        <h1>Essa página não carregou como deveria.</h1>
        <p>Sua seleção continua salva neste navegador. Recarregue para tentar novamente. Se o problema voltar, é uma <strong>manutenção programada</strong> ou uma falha nossa — avise a equipe com o código abaixo e não é preciso reenviar nada.</p>
        <p className="app-error__incident">Código do incidente: <strong>{this.state.incidentId || '—'}</strong></p>
        <div className="app-error__actions">
          <button className="button button--dark" type="button" onClick={() => window.location.reload()}>
            Recarregar página
          </button>
          <a className="button button--outline" href={`/contato?incidente=${encodeURIComponent(this.state.incidentId)}`}>Falar com a equipe</a>
        </div>
      </main>
    );
  }
}
