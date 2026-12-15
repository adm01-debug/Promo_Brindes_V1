import { ArrowRight, Clock3, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ConversationForm } from '../components/ConversationForm';
import { WhoAnswers } from '../components/contact/WhoAnswers';
import { Seo } from '../components/Seo';
import { publicPageMeta } from '../../shared/pageMeta';
import { trackFunnelEvent } from '../lib/analytics';
import { buildDefaultWhatsAppHref } from '../lib/whatsappContact';
import { COMMERCIAL_PHONE_DISPLAY, commercialPhoneHref } from '../lib/contactChannels';
import { CONTACT_EMAIL, contactEmailHref } from '../lib/contactEmail';
import { InternalBreadcrumbs } from '../components/InternalBreadcrumbs';
import { navLabelFor } from '../lib/navigation';
import './contact.css';

export default function ContactPage() {
  return (
    <>
      <Seo title={publicPageMeta.contato.title} description={publicPageMeta.contato.description} path="/contato" />
      <div className="container"><InternalBreadcrumbs steps={[{ label: "Contato" }]} /></div>
      <header className="content-hero">
        <div className="container content-hero__grid">
          <div><span className="section-kicker">{navLabelFor('/contato')}</span><h1>Uma boa ideia começa com um bom briefing.</h1></div>
          <p>Se você já sabe o que procura, conte para a gente. Se ainda não sabe, quem atende você ajuda a transformar o contexto da sua ação em possibilidades.</p>
        </div>
      </header>
      <section className="section contact-section">
        <div className="container contact-grid">
          <div className="contact-card contact-card--primary"><span><Phone /></span><small>Telefone</small><a href={commercialPhoneHref()}>{COMMERCIAL_PHONE_DISPLAY}</a><p>Para conversar diretamente com nosso time de especialistas, de segunda a sexta, das 9h às 18h.</p></div>
          <div className="contact-card"><span><Phone /></span><small>WhatsApp</small><a href={buildDefaultWhatsAppHref()} target="_blank" rel="noopener noreferrer" onClick={() => trackFunnelEvent('whatsapp_opened', { placement: 'contact' })}>Chamar no WhatsApp</a><p>Inicie a conversa pelo aplicativo no seu celular.</p></div>
          <div className="contact-card"><span><Mail /></span><small>E-mail</small><a href={contactEmailHref()}>{CONTACT_EMAIL}</a><p>Envie seu briefing ou uma seleção de referências.</p></div>
          <div className="contact-card"><span><MapPin /></span><small>Localização</small><strong>São Paulo · SP</strong><p>Atendimento comercial a partir de São Paulo.</p></div>
          <div className="contact-card"><span><Clock3 /></span><small>Comece quando quiser</small><strong>Catálogo sempre disponível</strong><p>Monte sua seleção no seu tempo e envie tudo junto.</p></div>
        </div>
      </section>
      <WhoAnswers />
      <ConversationForm />
      <section className="contact-prompt"><div className="container contact-prompt__inner"><div><span className="section-kicker section-kicker--light">Prefere começar pelos produtos?</span><h2>Monte uma seleção visual antes de falar com quem atende você.</h2><p>Você envia códigos, cores e quantidades em uma única solicitação.</p></div><Link className="button button--light button--large" to="/catalogo">Abrir catálogo <ArrowRight size={18} /></Link></div></section>
    </>
  );
}
