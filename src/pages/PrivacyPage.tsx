import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { publicPageMeta } from '../../shared/pageMeta';
import { InternalBreadcrumbs } from '../components/InternalBreadcrumbs';
import {
  DATA_PROTECTION_AUTHORITY,
  accountBlockedMessage,
  type AccountBlock,
  DPO_EMAIL,
  describeDataController,
  describeDataProtectionOfficer,
  isControllerIdentityComplete,
} from '../lib/controllerIdentity';
import { CONTACT_EMAIL, contactEmailHref } from '../lib/contactEmail';
import { measurementRefused, navigationRefusesMeasurement, setMeasurementRefused } from '../lib/analyticsConsent';
import { QUOTE_DRAFT_RETENTION_LABEL } from '../lib/quoteDraft';

// N-200/L20: a recusa precisa ser decidível na própria página que a explica.
// Quando o navegador já sinaliza GPC/DNT, o controle informa que a medição está
// bloqueada pelo navegador e não promete um botão que não mudaria nada.
function MeasurementPreference() {
  const [refused, setRefused] = useState(() => measurementRefused());
  const [blockedByBrowser] = useState(() => navigationRefusesMeasurement());
  if (blockedByBrowser) {
    return (
      <div className="customer-data-note" data-testid="measurement-preference">
        <strong>Medição desativada pelo seu navegador.</strong> O navegador enviou um sinal de “não rastrear” (GPC ou Do Not Track) e nenhum evento de uso é enviado.
      </div>
    );
  }
  return (
    <div className="customer-data-note" data-testid="measurement-preference">
      <strong>Você decide.</strong> {refused ? 'A medição de uso está desativada neste navegador.' : 'A medição de uso está ativa neste navegador.'}
      {' '}
      <button
        type="button"
        className="text-button"
        onClick={() => {
          const next = !refused;
          setMeasurementRefused(next);
          setRefused(next);
        }}
      >
        {refused ? 'Voltar a permitir a medição de uso' : 'Recusar a medição de uso'}
      </button>
    </div>
  );
}

export default function PrivacyPage() {
  const location = useLocation();
  const accountClosed = (location.state as { lgpdAccountClosed?: AccountBlock } | null)?.lgpdAccountClosed;
  // E-186: controlador, encarregado e autoridade em um bloco próprio. O dado
  // cadastral vem do ambiente (VITE_SITE_CONTROLLER_*); sem ele, a página
  // mostra o nome do site e a pendência em vez de inventar razão social.
  const controller = describeDataController();
  const identity = isControllerIdentityComplete();
  const missing = [
    !identity.legalName && 'razão social',
    !identity.taxId && 'inscrição fiscal',
    !identity.dpoName && 'nome do encarregado',
  ].filter(Boolean) as string[];
  return (
    <>
      <Seo title={publicPageMeta.privacidade.title} description={publicPageMeta.privacidade.description} path="/privacidade" />
      <div className="container"><InternalBreadcrumbs steps={[{ label: "Privacidade" }]} /></div>
      <header className="legal-hero"><div className="container"><span className="section-kicker">Transparência</span><h1>Aviso de privacidade</h1><p>Última atualização: dezembro de 2026</p></div></header>
      {accountClosed && <div className="container"><div className="customer-data-note" role="status"><strong>Conta encerrada.</strong> {accountBlockedMessage(accountClosed)}</div></div>}
      <article className="container legal-content">
        <section>
          <h2>0. Quem trata os seus dados</h2>
          <p><strong>Controlador:</strong> {controller}. É quem decide sobre o tratamento descrito neste aviso.</p>
          <p><strong>Encarregado de dados:</strong> {describeDataProtectionOfficer()} — <a href={`mailto:${DPO_EMAIL}`}>{DPO_EMAIL}</a>. É o canal direto para pedidos, dúvidas e reclamações sobre privacidade.</p>
          <p><strong>Autoridade:</strong> você pode reclamar à {DATA_PROTECTION_AUTHORITY}, sem prejuízo de falar antes com a gente pelo canal do encarregado.</p>
          {missing.length > 0 && (
            <p className="legal-pending" data-testid="controller-identity-pending">
              Pendente de preenchimento no ambiente de publicação: {missing.join(', ')}. A informação aparece aqui assim que configurada.
            </p>
          )}
        </section>
        <section><h2>1. Dados usados na solicitação</h2><p>Quando você pede um orçamento, podemos receber nome, empresa, e-mail, telefone, cidade, prazo desejado, observações e a lista de produtos selecionados. Solicitamos apenas os dados necessários para entender o pedido e retornar o contato. A base legal é a <strong>execução de procedimentos preliminares ao contrato</strong>, a pedido do titular (LGPD, art. 7º, V), e o <strong>legítimo interesse</strong> em responder ao contato feito por você (art. 7º, IX).</p></section>
        <section><h2>2. Finalidade</h2><p>Usamos essas informações para analisar a solicitação, preparar uma proposta, esclarecer detalhes e manter a comunicação comercial relacionada ao seu pedido.</p></section>
        <section><h2>3. Catálogo e armazenamento local</h2><p>A sua seleção pode ser salva no armazenamento local do navegador para que ela não seja perdida ao fechar ou atualizar a página. Ela não contém preço, mas o nome livre da campanha pode conter informação inserida por você; por isso, evite incluir nomes de pessoas, e-mails ou dados sensíveis. Você pode remover a seleção a qualquer momento em “Minha seleção”.</p><p>O rascunho do formulário de orçamento, incluindo dados de contato, fica salvo por até {QUOTE_DRAFT_RETENTION_LABEL} para evitar perda de trabalho. Você pode apagá-lo no próprio formulário; ele também é apagado após envio confirmado ou ao sair da Área do Cliente.</p><p>As datas que você marca em “Minhas datas” ficam salvas no armazenamento local do navegador, com o identificador de cada data. Quando você entra na Área do Cliente, elas passam a ser guardadas também na sua conta. Ao encerrar a conta, a cópia da conta é bloqueada; a cópia deste navegador sai quando você limpa os dados do site.</p></section>
        <section><h2>4. Área do Cliente</h2><p>Para criar e manter a conta, a base legal é a <strong>execução de contrato</strong> (LGPD, art. 7º, V); para registrar o consentimento e manter prova de auditoria, o <strong>cumprimento de obrigação legal</strong> (art. 7º, II).</p><p>O acesso ao histórico usa uma conta vinculada a um e-mail confirmado. Depois da verificação, solicitações anteriores ainda sem titular podem ser associadas a essa conta quando tiverem o mesmo e-mail. Cada pessoa autenticada visualiza somente os registros vinculados ao seu identificador de usuário. Dados de sessão permanecem no navegador para manter o acesso e podem ser removidos ao sair da conta.</p><p>Se você escolher “Salvar na minha conta”, guardamos o nome da seleção, referências e quantidades de até 50 produtos, variantes e preferências do briefing para retomá-la em outro dispositivo. Não guardamos preço nem estoque nessa seleção. Você pode atualizar, arquivar ou excluir esses rascunhos na Área do Cliente; seleções arquivadas continuam guardadas até você excluí-las. Ao encerrar a conta, as seleções salvas também saem de uso. Solicitações de orçamento já enviadas seguem as regras próprias de conservação.</p><p>Um link de seleção compartilhada funciona por cerca de 30 dias. Depois desse prazo, ou na hora em que você o revogar, ele deixa de abrir, mas o conteúdo continua guardado, com acesso restrito. Para limitar abuso, registramos também um código irreversível derivado da conexão. Quando você responde por esse link (aprovar, pedir ajuste ou aprovar com ressalva), guardamos a sua resposta, o item ressalvado e, se você preencher, o nome que informar. As respostas ficam junto da seleção, com acesso restrito à equipe comercial, para que o atendimento saiba o que foi combinado e não pergunte de novo.</p><p>Contas autenticadas podem enviar logo e referências em PNG, JPG ou WebP. O bucket é privado, cada arquivo tem limite de 10 MB e somente o titular pode selecionar, consultar ou excluir arquivos ainda não enviados. Arquivos sem vínculo deixam de aparecer na sua conta após 30 dias, mas continuam guardados, com acesso restrito; quando fazem parte de um briefing, ficam junto daquela solicitação.</p><p>Quando você usa o estúdio de marca da Área do Cliente, guardamos até 5 identidades visuais (logotipo e cores), até 20 kits de brindes, até 20 revistas digitais, até 50 mockups e até 50 datas da empresa. Para a identidade visual a base legal é o <strong>consentimento</strong> que você registra ao criá-la (LGPD, art. 7º, I); para as demais peças, a <strong>execução de procedimentos preliminares ao contrato</strong> a seu pedido (art. 7º, V). A finalidade é personalizar revistas, mockups e kits com a sua marca. Retirar o consentimento da identidade visual tira de uso as identidades e os mockups vinculados, e encerrar a conta tira de uso todas as peças do estúdio. O logotipo e as imagens usados nas peças seguem a regra dos arquivos descrita acima. Quando uma revista digital é compartilhada por link, guardamos apenas a contagem de aberturas do link, sem identificar quem abriu.</p></section>
        <section><h2>5. Métricas de uso</h2><p>A base legal aqui é o <strong>legítimo interesse</strong> em melhorar o site (LGPD, art. 7º, IX), com dado agregado e sem identificação individual. Usamos o Vercel Web Analytics para entender, de forma agregada e sem cookies, quais páginas e etapas da jornada funcionam melhor. Antes do envio, removemos parâmetros e fragmentos das URLs. Eventos do funil aceitam somente dados operacionais predefinidos, como quantidade de resultados, número de filtros e identificador público do produto; não enviamos nomes, e-mails, telefones, observações, protocolos nem o texto pesquisado. Para não repetir o mesmo aviso a cada visita, o navegador guarda uma marca local com o dia da primeira visita e o dia da última — sem identificador, sem cookie e com validade de 12 meses; ela não sai do seu dispositivo e é apagada junto com os demais dados locais. Consulte a <a href="https://vercel.com/docs/analytics/privacy-policy" target="_blank" rel="noreferrer">documentação de privacidade da Vercel</a>.</p><p>Também usamos o Vercel Speed Insights para medir o tempo de carregamento. Ele recebe as medidas de desempenho, o tipo de dispositivo e de navegador e o endereço da página sem parâmetros, fragmentos nem identificadores de pedido ou de produto.</p><p>Se o seu navegador enviar o sinal Global Privacy Control ou "Do Not Track", não enviamos eventos de uso nem métricas de desempenho desta visita.</p><MeasurementPreference /></section>
        {/* Revisão jurídica pendente desde 27/12/2026: prazo de guarda (LGPD, arts. 15 e 16). */}
        <section><h2>6. Armazenamento, prazo e segurança</h2><p>As solicitações são mantidas em ambiente separado do sistema interno e protegidas por autenticação e controles de acesso no servidor e no banco de dados. Só pessoas autorizadas da nossa equipe têm acesso.</p><p>Guardamos solicitações, contatos, seleções, links e arquivos <strong>por tempo indeterminado</strong>, para manter o histórico do atendimento e do relacionamento com você e com a sua empresa. Nenhum desses dados é apagado automaticamente por prazo.</p><p>Você pode pedir a qualquer momento a <strong>exclusão</strong> ou o <strong>bloqueio</strong> dos seus dados. Com o bloqueio, eles continuam guardados, mas deixamos de usá-los para contato comercial. O pedido é atendido pelo encarregado, por e-mail, como explica a seção 10; quem tem conta também pode bloquear na hora, ao encerrá-la.</p><p>O que você exclui na Área do Cliente, retira de consentimento ou bloqueia ao encerrar a conta sai de uso na hora e deixa de aparecer para você e para o atendimento, mas continua guardado, com acesso restrito à administração do sistema.</p></section>
        <section><h2>7. Fornecedores que operam o site</h2><p>Os dados não são comercializados. Para operar o site usamos a Vercel (hospedagem, funções do servidor e métricas de uso e desempenho) e o Supabase (banco de dados, login da Área do Cliente e armazenamento de arquivos). Quando ativado, o Resend envia os e-mails transacionais e a API do WhatsApp da Meta envia a cópia pelo WhatsApp. Os avisos internos de novo pedido, contato ou ajuste levam nome, empresa, e-mail e telefone à equipe comercial: por e-mail enviado pelo Resend ou pela integração de atendimento configurada pela empresa.</p></section>
        {/* E-187: LGPD art. 33 — a transferência internacional precisa ser declarada. */}
        <section><h2>8. Compartilhamento e transferência internacional</h2><p>Os dados não são comercializados. Eles podem ser processados por fornecedores de infraestrutura estritamente necessários à operação, autenticação, mensuração e atendimento, em três categorias de operadores:</p><ul><li><strong>Hospedagem do site e execução das funções de servidor:</strong> o endereço de IP e os registros técnicos de acesso passam por essa plataforma.</li><li><strong>Banco de dados e autenticação das contas:</strong> guarda os dados de cadastro de solicitação, de conta, as seleções salvas e os arquivos do briefing.</li><li><strong>Mensuração de audiência e atendimento:</strong> recebe apenas os eventos agregados descritos na seção 5 e as mensagens de confirmação descritas na seção 9.</li></ul><p>O banco de dados e a hospedagem ficam em servidores <strong>fora do Brasil</strong>, o que caracteriza transferência internacional de dados. Essa transferência é feita para <strong>prestar o serviço contratado por você</strong> e para <strong>cumprir obrigações legais</strong> — hipóteses do art. 33 da LGPD — e com as salvaguardas: os operadores são contratados por instrumento com cláusulas de proteção de dados, o acesso é restrito por autenticação e controle de permissão, os dados trafegam por conexão criptografada e o prazo de guarda é o descrito na seção 6.</p></section>
        <section><h2>9. Confirmações por e-mail e WhatsApp</h2><p>Mensagens de autenticação da Área do Cliente são enviadas pelo provedor de identidade configurado. Ao registrar um orçamento, geramos uma confirmação transacional por e-mail; o protocolo exibido na tela continua sendo o comprovante imediato de persistência. A cópia pelo WhatsApp somente entra na fila quando você marca a autorização específica no formulário. Essa escolha vale para o atendimento da solicitação e não autoriza campanhas promocionais.</p><p>Se um desses canais não estiver disponível, a tela de confirmação informa a situação de cada um em vez de prometer uma entrega que não vai ocorrer: “Enviada” confirma a saída, “Registrado para envio” indica que a mensagem está na fila para o próximo ciclo, e “Indisponível no momento” significa que aquele canal não tem provedor ativo e a mensagem não será enviada. Em todos os casos, o protocolo exibido na tela é o comprovante de que a solicitação foi recebida e registrada.</p></section>
        <section><h2>10. Seus direitos</h2><p>Você pode solicitar confirmação de tratamento, acesso, correção, bloqueio ou eliminação dos dados, quando aplicável, além de retirar consentimentos relacionados ao contato. Para pedir a exclusão ou o bloqueio, escreva para o encarregado: <a href={`mailto:${DPO_EMAIL}`}>{DPO_EMAIL}</a>. Na <a href="/minha-conta">Área do Cliente</a>, você pode hoje, sem esperar atendimento humano: consultar o resumo do que guardamos sobre a sua conta, baixar seus dados em formato aberto (JSON), corrigir nome e empresa do seu perfil, parar as cópias por WhatsApp em todos os seus pedidos e encerrar a conta com o bloqueio dos registros e arquivos vinculados. Você recebe um protocolo; com ele, pode pedir ao encarregado a exclusão definitiva.</p><p>Você também pode apresentar reclamação à Autoridade Nacional de Proteção de Dados (ANPD).</p></section>
        <section><h2>11. Contato</h2><p>Fale primeiro com o encarregado: <a href={`mailto:${DPO_EMAIL}`}>{DPO_EMAIL}</a>. Para assuntos comerciais, escreva para <a href={contactEmailHref()}>{CONTACT_EMAIL}</a> ou ligue para <a href="tel:+551146375517">(11) 4637-5517</a> (segunda a sexta, das 8h às 18h).</p></section>
      </article>
    </>
  );
}
