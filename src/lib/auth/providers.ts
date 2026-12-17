/**
 * G21 · Ponto de extensão do provedor de código de acesso
 *
 * Hoje o login por código é feito pelo Supabase (`auth.signInWithOtp` com
 * e-mail). A decisão ZD-14 (código por WhatsApp) entra aqui, sem tocar na
 * tela: basta registrar outro provedor. Nada de SMS e nada de serviço novo
 * enquanto a decisão não existir — o padrão é sempre `supabase`.
 */

export type OtpChannel = 'email' | 'whatsapp';

export interface OtpRequest {
  /** E-mail (sempre) e telefone em E.164 quando o canal é WhatsApp. */
  email: string;
  phone?: string;
  /** Para onde o link/código devolve a pessoa depois de confirmar. */
  redirectTo: string;
  shouldCreateUser?: boolean;
}

export interface OtpSender {
  readonly id: string;
  readonly channel: OtpChannel;
  send(request: OtpRequest): Promise<{ error?: { message: string } | null }>;
}

/** Envia por e-mail usando o Supabase, como a tela já faz. */
export function supabaseEmailOtp(signInWithOtp: (args: { email: string; options: { emailRedirectTo: string; shouldCreateUser: boolean } }) => Promise<{ error: { message: string } | null }>): OtpSender {
  return {
    id: 'supabase-email',
    channel: 'email',
    send: ({ email, redirectTo, shouldCreateUser = true }) =>
      signInWithOtp({ email, options: { emailRedirectTo: redirectTo, shouldCreateUser } }),
  };
}

const registry = new Map<OtpChannel, OtpSender>();

/** Registra um provedor; chamar de novo substitui (troca de provedor = configuração). */
export function registerOtpSender(sender: OtpSender): void {
  registry.set(sender.channel, sender);
}

/** Provedor do canal, ou `null` quando não configurado — a tela esconde o botão. */
export function otpSenderFor(channel: OtpChannel): OtpSender | null {
  return registry.get(channel) ?? null;
}

/** Canais ligados: só e-mail hoje (ZD-06); WhatsApp espera ZD-14. */
export function availableOtpChannels(): OtpChannel[] {
  return [...registry.values()].map((sender) => sender.channel);
}
