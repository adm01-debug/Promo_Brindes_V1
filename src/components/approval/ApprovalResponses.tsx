/**
 * Z-217: as respostas que este link ja recebeu. Sem conta e sem notificacao: a
 * lista e lida pelo token, entao qualquer pessoa com o link ve o mesmo que quem
 * montou a campanha, e a tela diz isso. Enquanto ninguem respondeu, nao aparece.
 */
import { MessageSquareQuote } from 'lucide-react';
import { useEffect, useState } from 'react';
import { approvalResponseLabel, fetchApprovalResponses, type ApprovalResponseEntry } from '../../lib/approvalResponses';

interface ApprovalResponsesProps {
  token: string;
}

function whenLabel(value: string): string {
  const when = new Date(value);
  if (Number.isNaN(when.getTime())) return '';
  try {
    return when.toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
  } catch {
    return '';
  }
}

export default function ApprovalResponses({ token }: ApprovalResponsesProps) {
  const [responses, setResponses] = useState<ApprovalResponseEntry[] | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;
    void fetchApprovalResponses(token)
      .then((result) => { if (active) setResponses(result.status === 'ok' ? result.entries : []); });
    return () => { active = false; };
  }, [token]);

  if (!responses?.length) return null;

  return (
    <aside className="approval__responses" aria-labelledby="approval-responses-title">
      <h2 id="approval-responses-title"><MessageSquareQuote size={18} /> Quem já respondeu</h2>
      <p>Qualquer pessoa com este link vê esta lista.</p>
      <ul>
        {responses.map((response, index) => (
          <li key={`${response.em}-${index}`}>
            <strong>{approvalResponseLabel(response.acao)}</strong>
            {response.nome ? <span> · {response.nome}</span> : null}
            {response.recado ? <p>{response.recado}</p> : null}
            {response.em ? <small> · {whenLabel(response.em)}</small> : null}
          </li>
        ))}
      </ul>
    </aside>
  );
}
