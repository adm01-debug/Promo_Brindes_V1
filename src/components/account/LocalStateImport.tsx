import { useEffect, useRef } from 'react';
import { useQuoteCart } from '../../context/quoteCart';
import { useCustomerAuth } from '../../context/customerAuth';
import { saveMySelection } from '../../lib/customerSelections';
import { clearImportedLocalState, localCampaignBrief, peekLocalState } from '../../lib/localStateImport';

/**
 * Z-238: quem montou a seleção sem conta e só então entrou tem o estado do
 * navegador enviado para `customer_selections` uma única vez. Roda invisível,
 * logo depois do login: o servidor confirma primeiro e só então o aparelho é
 * limpo. Falha de rede não perde nada — a próxima carga tenta de novo.
 */
export function LocalStateImport() {
  const { user } = useCustomerAuth();
  const cart = useQuoteCart();
  const tentando = useRef(false);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId || tentando.current) return;
    const { items, title } = peekLocalState();
    if (items === 0) return;
    tentando.current = true;
    void saveMySelection(title ?? 'Minha primeira seleção', cart.items, localCampaignBrief())
      .then(() => clearImportedLocalState())
      // Fila cheia, sessão expirada ou rede: o estado local fica para a próxima.
      .catch(() => { tentando.current = false; });
    // `cart` muda a cada item; a importação só depende da conta entrar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  return null;
}
