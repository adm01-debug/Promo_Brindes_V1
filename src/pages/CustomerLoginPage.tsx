import { ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { useCustomerAuth } from '../context/customerAuth';
import { sanitizeCustomerNextPath } from '../lib/customerAccount';
import { customerAuthRedirect } from '../lib/customerAuthRedirect';
import { siteSupabase } from '../lib/siteSupabase';
import { otpSenderFor, supabaseEmailOtp } from '../lib/auth/providers';
import { trackFunnelEvent } from '../lib/analytics';

type AccessMode = 'email' | 'password' | 'create' | 'recover';

/**
 * E-156: o reenvio já funcionava (submeter com o código vazio pede outro
 * e-mail), mas nada dizia isso e nada impedia dez cliques seguidos. Além disso
 * o provedor limita pedidos por e-mail, então insistir só gasta a cota.
 */
// N-144: reenvio visível, com contagem entre tentativas e foco no código.
export const RESEND_COOLDOWN_SECONDS = 30;

function cooldownLabel(seconds: number): string {
  return `Reenviar em ${seconds}s`;
}

function authMessage(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes('invalid login')) return 'E-mail ou senha não conferem.';
  if (normalized.includes('email not confirmed')) return 'Confirme seu e-mail antes de entrar.';
  if (normalized.includes('rate limit')) return 'Muitas tentativas. Aguarde alguns minutos e tente novamente.';
  // R12: o Supabase corta o envio de link mágico por tempo; a pessoa precisa saber
  // que o link anterior vale, e não ler "email rate limit exceeded".
  if (normalized.includes('email rate') || normalized.includes('only request this after')) {
    return 'Já enviamos um link há pouco: procure na caixa de entrada ou no spam. Se não achar em alguns minutos, tente de novo.';
  }
  if (normalized.includes('already registered')) return 'Este e-mail já possui acesso. Entre com sua senha ou use a recuperação.';
  return 'Não conseguimos concluir o acesso agora. Tente novamente.';
}

export default function CustomerLoginPage() {
  const auth = useCustomerAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = sanitizeCustomerNextPath(params.get('next'));
  // N-012: motivo nomeado na URL (ex.: link de acesso vencido) abre o modo certo já
  // com a explicação, em vez de deixar o visitante no beco sem saída.
  const reason = params.get('motivo');
  const [mode, setMode] = useState<AccessMode>(reason === 'link-expirado' ? 'recover' : 'email');
  const [email, setEmail] = useState('');
  const [emailInvalid, setEmailInvalid] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [message, setMessage] = useState(() => reason === 'link-expirado'
    ? 'Seu link de acesso venceu ou já foi usado. Informe seu e-mail acima e enviaremos um novo.'
    : '');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  // E-156: contagem entre reenvios, o destino mostrado e o foco no código.
  const [cooldown, setCooldown] = useState(0);
  const [deliveredTo, setDeliveredTo] = useState('');
  const [sends, setSends] = useState(0);
  const [sendFailed, setSendFailed] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setInterval(() => setCooldown((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  // O aviso de espera mostra o número do clique; sai quando a contagem acaba.
  useEffect(() => {
    if (cooldown === 0) setMessage((atual) => (atual.startsWith('Reenvio disponível') ? '' : atual));
  }, [cooldown]);

  // A cada envio, inclusive reenvio: o botão fica desabilitado e o foco cairia no body.
  useEffect(() => {
    if (sends > 0) codeRef.current?.focus();
  }, [sends]);

  if (auth.user) return <Navigate to={next} replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!siteSupabase || sending) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      // E-101: campo marcado como inválido, ligado à mensagem e com o foco.
      setEmailInvalid(true);
      setError('Informe um e-mail válido para continuar.');
      emailRef.current?.focus();
      return;
    }
    // E-156: com o código vazio o submit é um reenvio e respeita o mesmo intervalo do botão.
    // Só para o mesmo e-mail: quem corrigiu o endereço não espera.
    if (mode === 'email' && codeSent && !code.trim() && !sendFailed && cooldown > 0 && email.trim().toLowerCase() === deliveredTo) {
      setError('');
      setMessage(`Reenvio disponível em ${cooldown}s. Confira a caixa de entrada e o spam.`);
      return;
    }
    setSending(true);
    setError('');
    setMessage('');
    try {
      trackFunnelEvent('customer_access_requested', { method: mode });
      if (mode === 'email' && codeSent && code.trim()) {
        const result = await siteSupabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: 'email' });
        if (result.error) throw result.error;
        await auth.claimHistory();
        void navigate(next, { replace: true });
        return;
      }
      if (mode === 'email') {
        // G21: o envio passa pelo provedor registrado; hoje é o Supabase por e-mail.
        const client = siteSupabase;
        const sender = otpSenderFor('email') ?? supabaseEmailOtp((args) => client.auth.signInWithOtp(args));
        const result = await sender.send({ email: email.trim().toLowerCase(), redirectTo: customerAuthRedirect(next) });
        if (result.error) throw new Error(result.error.message);
        const destination = email.trim().toLowerCase();
        setCodeSent(true);
        setDeliveredTo(destination);
        setCooldown(RESEND_COOLDOWN_SECONDS);
        setSends((total) => total + 1);
        setSendFailed(false);
        setMessage('Enviamos um link e, quando disponível, um código para o seu e-mail.');
        return;
      }
      if (mode === 'password') {
        const result = await siteSupabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
        if (result.error) throw result.error;
        await auth.claimHistory();
        void navigate(next, { replace: true });
        return;
      }
      if (mode === 'create') {
        const result = await siteSupabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: { emailRedirectTo: customerAuthRedirect(next) },
        });
        if (result.error) throw result.error;
        setMessage(result.data.session ? 'Acesso criado. Abrindo seus orçamentos…' : 'Conta criada. Confirme o link enviado ao seu e-mail.');
        if (result.data.session) {
          await auth.claimHistory();
          void navigate(next, { replace: true });
        }
        return;
      }
      const result = await siteSupabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: customerAuthRedirect('/definir-senha'),
      });
      if (result.error) throw result.error;
      setMessage('Se houver uma conta com este e-mail, enviaremos as instruções de recuperação.');
    } catch (caught) {
      // Reenvio que não saiu não conta: a pessoa pode tentar de novo pelo botão principal.
      if (mode === 'email' && !code.trim()) setSendFailed(true);
      setError(authMessage(caught instanceof Error ? caught.message : ''));
    } finally {
      setSending(false);
    }
  }

  if (!auth.configured) return <div className="customer-state container"><Seo title="Acessar meus orçamentos" path="/entrar" noIndex /><span>ÁREA DO CLIENTE</span><h1>Acesso em configuração.</h1><p>Seus briefings continuam chegando normalmente enquanto finalizamos esta conexão.</p><Link className="button button--dark" to="/catalogo">Explorar produtos</Link></div>;
  if (auth.loading) return <div className="customer-state container" role="status"><Seo title="Acessar meus orçamentos" path="/entrar" noIndex /><span>ÁREA DO CLIENTE</span><h1>Validando seu acesso…</h1><p>Aguarde enquanto verificamos se este navegador já possui uma sessão segura.</p></div>;
  if (auth.initializationFailed) return <div className="customer-state container" role="alert"><Seo title="Acessar meus orçamentos" path="/entrar" noIndex /><span>CONEXÃO INTERROMPIDA</span><h1>Não conseguimos abrir o acesso.</h1><p>Verifique sua conexão e tente novamente. Seus orçamentos continuam protegidos.</p><div className="customer-state__actions"><button className="button button--dark" type="button" onClick={auth.retryInitialization}>Tentar novamente</button><Link className="button button--outline" to="/catalogo">Explorar produtos</Link></div></div>;

  return (
    <div className="customer-auth-page">
      <Seo title="Acessar meus orçamentos" description="Entre na Área do Cliente para consultar e repetir solicitações de orçamento." path="/entrar" noIndex />
      <section className="customer-auth-intro">
        <span className="section-kicker">Sua memória de campanhas</span>
        <h1>Seus briefings.<br /><em>Sempre por perto.</em></h1>
        <p>Acompanhe solicitações, recupere produtos escolhidos e comece a próxima ação com o contexto que você já construiu.</p>
        <ul><li><CheckCircle2 /> Primeiro orçamento sem cadastro obrigatório</li><li><ShieldCheck /> Histórico liberado após verificar o e-mail</li><li><KeyRound /> Acesso por senha, link ou código</li></ul>
      </section>
      <section className="customer-auth-card" aria-labelledby="customer-access-title">
        <div className="customer-auth-card__mark"><LockKeyhole aria-hidden="true" /><span>ACESSO SEGURO</span></div>
        <h2 id="customer-access-title">{mode === 'create' ? 'Criar meu acesso' : mode === 'recover' ? 'Recuperar minha senha' : 'Acessar meus orçamentos'}</h2>
        <p>{mode === 'email' ? 'Use o mesmo e-mail informado nas solicitações.' : mode === 'create' ? 'Você precisará confirmar o e-mail antes de ver o histórico.' : mode === 'recover' ? 'Enviaremos um link seguro para definir uma nova senha.' : 'Entre com o e-mail e a senha cadastrados.'}</p>
        {(mode === 'email' || mode === 'password') && <div className="customer-auth-tabs" role="group" aria-label="Forma de acesso"><button type="button" disabled={sending} aria-pressed={mode === 'email'} onClick={() => { setMode('email'); setError(''); }}>Link ou código</button><button type="button" disabled={sending} aria-pressed={mode === 'password'} onClick={() => { setMode('password'); setError(''); }}>Senha</button></div>}
        <form onSubmit={(event) => void submit(event)} noValidate aria-busy={sending}>
          <fieldset className="submission-lock" disabled={sending}>
          <div className="form-field"><label htmlFor="customer-email">E-mail</label><input ref={emailRef} id="customer-email" name="email" type="email" inputMode="email" autoComplete="email" required aria-invalid={emailInvalid || undefined} aria-describedby={emailInvalid ? 'customer-login-error' : undefined} value={email} onChange={(event) => { setEmail(event.target.value); setEmailInvalid(false); }} /><small>Use o e-mail da empresa para a equipe encontrar depois — pode ser pessoal também.</small></div>
          {(mode === 'password' || mode === 'create') && <div className="form-field"><label htmlFor="customer-password">Senha</label><div className="password-field"><input id="customer-password" name="password" type={passwordVisible ? 'text' : 'password'} autoComplete={mode === 'create' ? 'new-password' : 'current-password'} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} /><button type="button" onClick={() => setPasswordVisible((visible) => !visible)} aria-label={passwordVisible ? 'Ocultar senha' : 'Mostrar senha'}>{passwordVisible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div><small>Mínimo de 8 caracteres.</small></div>}
          {mode === 'email' && codeSent && <div className="form-field"><label htmlFor="customer-code">Código recebido <span>opcional se usar o link</span></label><input ref={codeRef} id="customer-code" name="one-time-code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))} /></div>}
          {error && <div id="customer-login-error" className="submit-error" role="alert">{error}</div>}
          {message && <div className="customer-auth-message" role="status"><Mail aria-hidden="true" /> {message}</div>}
          <button className="button button--green button--large button--wide" type="submit" disabled={!email.trim() || ((mode === 'password' || mode === 'create') && password.length < 8)}>{sending ? 'Aguarde…' : mode === 'email' && codeSent && code ? 'Validar código' : mode === 'email' ? 'Enviar acesso por e-mail' : mode === 'password' ? 'Entrar com senha' : mode === 'create' ? 'Criar acesso' : 'Enviar recuperação'} <ArrowRight size={18} /></button>
          </fieldset>
        </form>
        {mode === 'email' && codeSent && (
          <div className="customer-auth-resend" data-testid="customer-auth-resend">
            <p>Não recebeu? Confira a caixa de spam de <strong>{deliveredTo}</strong>. O link e o código chegam pelo mesmo endereço de remetente.</p>
            <button
              className="button button--outline"
              type="button"
              disabled={sending || cooldown > 0 || !email.trim()}
              aria-live="polite"
              onClick={(event) => {
                setCooldown(RESEND_COOLDOWN_SECONDS);
                void submit(event as unknown as FormEvent);
              }}
            >
              {cooldown > 0 ? cooldownLabel(cooldown) : 'Reenviar link e código'}
            </button>
          </div>
        )}
        {/* E-189: quem cria acesso está entregando o e-mail — o aviso fica aqui,
            e a linha explica o que passa a aparecer no histórico. */}
        <p className="customer-auth-privacy">
          Ao criar o acesso, solicitações enviadas com este mesmo e-mail passam a aparecer no histórico da conta. Veja o{' '}
          <Link to="/privacidade">aviso de privacidade</Link>.
        </p>
        <div className="customer-auth-links">
          {mode !== 'create' && <button type="button" disabled={sending} onClick={() => { setMode('create'); setCodeSent(false); setError(''); setMessage(''); }}>Prefiro criar uma senha</button>}
          {mode !== 'recover' && <button type="button" disabled={sending} onClick={() => { setMode('recover'); setCodeSent(false); setError(''); setMessage(''); }}>Esqueci minha senha</button>}
          {(mode === 'create' || mode === 'recover') && <button type="button" disabled={sending} onClick={() => { setMode('email'); setError(''); setMessage(''); }}>Voltar ao acesso por e-mail</button>}
        </div>
      </section>
    </div>
  );
}
