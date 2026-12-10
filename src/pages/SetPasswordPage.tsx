import { Eye, EyeOff } from 'lucide-react';
import { type FormEvent, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { useCustomerAuth } from '../context/customerAuth';
import { siteSupabase } from '../lib/siteSupabase';

const PASSWORD_MIN_LENGTH = 8;

/** N-148: cada regra com o seu próprio recado, em vez de um erro só para tudo. */
function passwordRules(password: string, confirmation: string) {
  const length = password.length >= PASSWORD_MIN_LENGTH ? null : `Use pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  const match = confirmation.length > 0 && password !== confirmation ? 'Repita a mesma senha nos dois campos.' : null;
  return { length, match };
}

const LINK_ERROR = 'link';

/** E-157: o erro do provedor vira causa nomeada; só o link vencido manda pedir novo acesso. */
function providerPasswordError(error: { code?: string; message?: string } | null | undefined): string {
  const code = error?.code || '';
  if (code === 'same_password') return 'Esta já é a sua senha atual. Escolha uma senha diferente.';
  if (code === 'weak_password') return 'Esta senha é fácil de adivinhar. Misture letras, números e símbolos.';
  return LINK_ERROR;
}

const PASSWORD_STRENGTH_LABELS = ['Muito fraca', 'Fraca', 'Razoável', 'Boa', 'Forte'] as const;

/** Força é só orientação local; a regra efetiva continua sendo a do provedor. */
function passwordStrength(password: string) {
  if (!password) return { score: 0, label: '' };
  let score = 0;
  if (password.length >= PASSWORD_MIN_LENGTH) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  const capped = Math.min(score, PASSWORD_STRENGTH_LABELS.length - 1);
  return { score: capped, label: PASSWORD_STRENGTH_LABELS[capped] };
}

export default function SetPasswordPage() {
  const auth = useCustomerAuth();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [touched, setTouched] = useState<{ password: boolean; confirmation: boolean }>({ password: false, confirmation: false });
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);
  const currentUserIdRef = useRef(auth.user?.id);
  currentUserIdRef.current = auth.user?.id;
  const [passwordVisible, setPasswordVisible] = useState(false);
  const rules = passwordRules(password, confirmation);
  const strength = passwordStrength(password);
  const passwordError = touched.password ? rules.length : null;
  const confirmationError = touched.confirmation ? rules.match : null;
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submittingRef.current || pending || auth.loading) return;
    setTouched({ password: true, confirmation: true });
    if (rules.length || rules.match) {
      setError(rules.length || rules.match || '');
      return;
    }
    if (!siteSupabase) { setError(LINK_ERROR); return; }
    const ownerAtStart = auth.user?.id;
    submittingRef.current = true;
    setPending(true);
    setError('');
    try {
      const result = await siteSupabase.auth.updateUser({ password });
      if (result.error) setError(providerPasswordError(result.error));
      else if (ownerAtStart && currentUserIdRef.current === ownerAtStart) setDone(true);
    } catch {
      setError(LINK_ERROR);
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  }
  // N-012: o link vencido chega ao acesso com o motivo, que abre o reenvio.
  if (!auth.loading && !auth.user) return <Navigate to="/entrar?motivo=link-expirado" replace />;
  // N-149: a Área do Cliente exibe o recibo da troca de senha.
  if (done) return <Navigate to="/minha-conta?senha=alterada" replace />;
  return (
    <div className="customer-state customer-password container">
      <Seo title="Definir nova senha" path="/definir-senha" noIndex />
      <span>ÁREA DO CLIENTE</span>
      <h1>Defina sua nova senha.</h1>
      <p>Use pelo menos {PASSWORD_MIN_LENGTH} caracteres e guarde esta senha em um lugar seguro.</p>
      <form onSubmit={(event) => void submit(event)} aria-busy={pending} noValidate>
        <div className="form-field">
          <label htmlFor="new-password">Nova senha</label>
          <div className="password-field">
            <input
              id="new-password"
              type={passwordVisible ? 'text' : 'password'}
              autoComplete="new-password"
              minLength={PASSWORD_MIN_LENGTH}
              value={password}
              disabled={pending}
              aria-invalid={Boolean(passwordError)}
              aria-describedby="password-rules"
              onChange={(event) => setPassword(event.target.value)}
              onBlur={() => setTouched((current) => ({ ...current, password: true }))}
            />
            <button type="button" disabled={pending} onClick={() => setPasswordVisible((visible) => !visible)} aria-label={passwordVisible ? 'Ocultar senha' : 'Mostrar senha'}>{passwordVisible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          {password ? (
            <div className="password-strength" data-score={strength.score} role="status" aria-live="polite">
              <span className="password-strength__bar" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((step) => <i key={step} className={step <= strength.score ? 'is-filled' : undefined} />)}
              </span>
              <small id="password-rules">{passwordError ? passwordError : `Força: ${strength.label}`}</small>
            </div>
          ) : (
            passwordError ? <span id="password-rules" className="field-error">{passwordError}</span> : <small id="password-rules">Mínimo de {PASSWORD_MIN_LENGTH} caracteres.</small>
          )}
        </div>
        <div className="form-field">
          <label htmlFor="confirm-password">Repita a senha</label>
          <div className="password-field">
            <input
              id="confirm-password"
              type={passwordVisible ? 'text' : 'password'}
              autoComplete="new-password"
              minLength={PASSWORD_MIN_LENGTH}
              value={confirmation}
              disabled={pending}
              aria-invalid={Boolean(confirmationError)}
              aria-describedby={confirmationError ? 'confirmation-error' : undefined}
              onChange={(event) => setConfirmation(event.target.value)}
              onBlur={() => setTouched((current) => ({ ...current, confirmation: true }))}
            />
            <button type="button" disabled={pending} onClick={() => setPasswordVisible((visible) => !visible)} aria-label={passwordVisible ? 'Ocultar senha' : 'Mostrar senha'}>{passwordVisible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          {confirmationError && <span id="confirmation-error" className="field-error">{confirmationError}</span>}
        </div>
        {error && <div className="submit-error" role="alert">{error === LINK_ERROR
          ? <>Seu link de acesso venceu ou já foi usado. <Link to="/entrar">Peça um novo link de acesso</Link>.</>
          : error}</div>}
        <button className="button button--green" type="submit" disabled={pending || auth.loading}>{pending ? 'Salvando nova senha…' : 'Salvar nova senha'}</button>
      </form>
    </div>
  );
}
