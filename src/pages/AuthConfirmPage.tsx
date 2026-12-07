import { CheckCircle2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { useCustomerAuth } from '../context/customerAuth';
import { sanitizeCustomerNextPath } from '../lib/customerAccount';

// N-145: diagnóstico do link expirado separado do usado e do inválido.
type LinkProblem = 'expirado' | 'usado' | 'invalido';

/**
 * O Supabase devolve o motivo na URL (hash ou query). Sem código conhecido o
 * link é tratado como inválido, que é o caso mais comum de link copiado errado.
 */
function linkProblem(params: URLSearchParams, hash: string): LinkProblem | null {
  const fromHash = new URLSearchParams(hash.replace(/^#/, ''));
  const code = (params.get('error_code') || params.get('error') || fromHash.get('error_code') || fromHash.get('error') || '').toLowerCase();
  const description = (params.get('error_description') || fromHash.get('error_description') || '').toLowerCase();
  if (!code && !description) return null;
  if (code === 'otp_expired' || description.includes('expired')) return 'expirado';
  if (code === 'access_denied' || description.includes('used') || description.includes('usado')) return 'usado';
  return 'invalido';
}

const LINK_PROBLEM_COPY: Record<LinkProblem, { kicker: string; title: string; text: string }> = {
  expirado: {
    kicker: 'LINK EXPIRADO',
    title: 'Este link de acesso venceu.',
    text: 'Links de confirmação valem por pouco tempo. Peça um novo e ele chega no seu e-mail de imediato.',
  },
  usado: {
    kicker: 'LINK JÁ USADO',
    title: 'Este link já foi usado.',
    text: 'Se foi você, basta entrar com a senha. Se não foi, peça um link novo para o seu e-mail.',
  },
  invalido: {
    kicker: 'LINK INVÁLIDO',
    title: 'Não reconhecemos este link.',
    text: 'O endereço pode ter sido copiado pela metade. Peça um link novo para continuar com segurança.',
  },
};

export default function AuthConfirmPage() {
  const auth = useCustomerAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [failed, setFailed] = useState(false);
  const attemptedClaim = useRef(false);
  const nextPath = sanitizeCustomerNextPath(params.get('next'));
  // O hash não vai para o useSearchParams do router; lemos direto da barra.
  const [problem] = useState(() => linkProblem(params, typeof window === 'undefined' ? '' : window.location.hash));

  useEffect(() => {
    if (auth.loading || auth.initializationFailed) return;
    if (!auth.user) {
      setFailed(true);
      return;
    }
    if (attemptedClaim.current) return;
    attemptedClaim.current = true;
    void auth.claimHistory()
      .then(() => navigate(nextPath, { replace: true }))
      .catch(() => setFailed(true));
  }, [auth, navigate, nextPath]);
  if (auth.loading) {
    return <div className="customer-state container" role="status"><Seo title="Confirmando acesso" path="/auth/confirm" noIndex /><span>VERIFICAÇÃO SEGURA</span><h1>Validando seu acesso…</h1><p>Aguarde enquanto confirmamos sua identidade.</p></div>;
  }
  if (auth.initializationFailed) {
    return <div className="customer-state container" role="alert"><Seo title="Confirmando acesso" path="/auth/confirm" noIndex /><span>CONEXÃO INTERROMPIDA</span><h1>Não conseguimos validar sua identidade.</h1><p>Seus dados continuam protegidos. Verifique a conexão e tente novamente.</p><button className="button button--dark" type="button" onClick={auth.retryInitialization}>Tentar novamente</button></div>;
  }
  if (problem) {
    const copy = LINK_PROBLEM_COPY[problem];
    return <div className="customer-state container" role="alert"><Seo title="Confirmando acesso" path="/auth/confirm" noIndex /><span>{copy.kicker}</span><h1>{copy.title}</h1><p>{copy.text}</p><div className="customer-state__actions"><Link className="button button--dark" to="/entrar">{problem === 'usado' ? 'Entrar com a senha' : 'Pedir um link novo'}</Link><Link className="button button--outline" to="/contato">Falar com o time</Link></div></div>;
  }
  if (failed || !auth.user) {
    return <div className="customer-state container" role="alert"><Seo title="Confirmando acesso" path="/auth/confirm" noIndex /><span>ACESSO NÃO CONCLUÍDO</span><h1>Não conseguimos vincular seu histórico.</h1><p>Entre novamente para repetir a verificação com segurança.</p><Link className="button button--dark" to="/entrar">Voltar ao acesso</Link></div>;
  }
  return <div className="customer-state container" role="status"><Seo title="Confirmando acesso" path="/auth/confirm" noIndex /><CheckCircle2 size={42} aria-hidden="true" /><span>IDENTIDADE VERIFICADA</span><h1>Preparando seus orçamentos…</h1></div>;
}
