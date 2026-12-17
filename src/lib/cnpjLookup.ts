/**
 * Z-251 · Consulta de CNPJ no formulário de orçamento
 *
 * Puro de propósito: máscara, validação local dos dígitos e a chamada a
 * `api/cnpj` ficam aqui para o formulário só ligar o resultado aos campos.
 * Todo erro vira `{ ok: false, message }` — a tela avisa e a pessoa segue
 * digitando à mão, nunca fica travada.
 */

export interface CnpjCompany {
  cnpj: string;
  company: string;
  tradeName: string;
  cnae: string;
  sector: string;
  city: string;
  state: string;
}

export type CnpjResult =
  | { ok: true; company: CnpjCompany }
  | { ok: false; message: string };

/** Máscara progressiva `00.000.000/0000-00`. */
export function formatCnpj(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  if (digits.length <= 12) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
}

/** Mesma regra do servidor: 14 dígitos e verificadores válidos. */
export function isValidCnpj(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 14 || /^(\d)\1{13}$/.test(digits)) return false;
  const check = (slice: string): number => {
    let weight = slice.length - 7;
    let sum = 0;
    for (const char of slice) {
      sum += Number(char) * weight;
      weight -= 1;
      if (weight === 1) weight = 9;
    }
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  return check(digits.slice(0, 12)) === Number(digits[12]) && check(digits.slice(0, 13)) === Number(digits[13]);
}

/** Lê a resposta do handler; qualquer falha vira mensagem para a tela. */
export async function lookupCnpj(raw: string, signal?: AbortSignal): Promise<CnpjResult> {
  const cnpj = raw.replace(/\D/g, '');
  if (!isValidCnpj(cnpj)) return { ok: false, message: 'Esse CNPJ não confere; confira os números.' };
  try {
    const response = await fetch('/api/cnpj', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cnpj }),
      signal,
    });
    const body = await response.json().catch(() => null) as { company?: CnpjCompany; message?: string } | null;
    if (response.ok && body?.company) return { ok: true, company: body.company };
    if (response.status === 404) return { ok: false, message: 'Não encontramos esse CNPJ; preencha à mão.' };
    if (response.status === 429) return { ok: false, message: 'Muitas consultas hoje; preencha à mão.' };
    return { ok: false, message: body?.message || 'A consulta não respondeu; preencha à mão.' };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return { ok: false, message: 'A consulta demorou; preencha à mão.' };
    return { ok: false, message: 'Sem conexão com a consulta; preencha à mão.' };
  }
}
