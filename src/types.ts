import type { PrivacyNoticeVersion } from '../shared/privacyNotice';

export interface ProductColor {
  variantId?: string;
  name: string;
  hex: string;
  imageUrl?: string;
}

export interface CatalogProduct {
  id: string;
  name: string;
  sku: string;
  slug: string;
  description: string;
  shortDescription: string;
  imageUrl: string;
  /** Z-069 ? placeholder blurhash da foto principal, quando a curadoria publicou o hash. */
  blurhash?: string;
  images: string[];
  categoryId: string | null;
  mainCategoryId: string | null;
  brand: string | null;
  minQuantity: number;
  isNew: boolean;
  /** Z-287 ? quando o produto entrou no catalogo; alimenta o bloco "chegou esta semana". */
  createdAt?: string;
  isFeatured: boolean;
  isBestseller: boolean;
  isKit: boolean;
  allowsPersonalization: boolean;
  hasCommercialPackaging: boolean;
  engravingType: string | null;
  engravingDescription: string | null;
  packagingInfo: string | null;
  leadTimeDays: number | null;
  colors: ProductColor[];
  materials: string[];
  dimensions: {
    widthCm?: number;
    heightCm?: number;
    lengthCm?: number;
    weightG?: number;
    capacityMl?: number;
  };
}

export interface Category {
  id: string;
  name: string;
  parentId: string | null;
}

export interface QuoteItem {
  key: string;
  productId: string;
  slug: string;
  name: string;
  sku: string;
  imageUrl: string;
  quantity: number;
  minQuantity: number;
  /** Categoria real do produto no catálogo: a frase do progresso (Z-108) não inventa frente. */
  categoryId?: string | null;
  /** Identificador publicado da variante, quando a pessoa escolhe uma cor específica. */
  variantId?: string;
  colorName?: string;
  colorHex?: string;
  /** A variante referenciada pelo link não está mais publicada; não deve ser enviada sem revisão. */
  variantUnavailable?: boolean;
  /** O produto de uma solicitação anterior não está mais no catálogo público. */
  productUnavailable?: boolean;
  /** Referência principal ou alternativa para facilitar a decisão comercial. */
  decisionGroup?: 'primary' | 'alternative';
  /** Composição criada pelo cliente; quantity = kitQuantity × unitsPerKit. */
  kitGroupId?: string;
  kitName?: string;
  kitQuantity?: number;
  unitsPerKit?: number;
  /** Z-174: caixa escolhida, no nome comercial que a pessoa viu na tela. */
  kitBoxName?: string;
  /** Z-174: recado que vai dentro da caixa, ate 140 caracteres. */
  kitMessage?: string;
  /** Z-174: a pessoa pediu embalagem personalizada; o time confirma o que da para fazer. */
  kitCustomPackaging?: boolean;
  /** Z-073: por que a pessoa quer este item, até 80 caracteres. Só local: não vai no pedido nem no link compartilhado. */
  motivo?: string;
}

export type CampaignMoment = 'onboarding' | 'evento' | 'relacionamento' | 'reconhecimento' | 'sazonal';
export type CampaignAudience = 'clientes' | 'colaboradores' | 'lideranca' | 'parceiros' | 'publico-evento';
export type CampaignScale = 'ate-50' | '51-200' | '201-500' | '500-mais';
export type CampaignMood = 'util' | 'premium' | 'sustentavel' | 'tech' | 'afetivo' | 'divertido';
/** Z-087: faixa de peças da campanha (distinta da escala, que é quantas pessoas recebem). */
export type CampaignQuantity = 'ate-50' | '50-200' | '200-1000' | '1000-mais';

/** Contexto sem dados pessoais, reaproveitado entre descoberta, seleção e briefing. */
export interface CampaignBrief {
  source: 'finder' | 'commemorative_date' | 'feed';
  moment?: CampaignMoment;
  audience?: CampaignAudience;
  scale?: CampaignScale;
  quantity?: CampaignQuantity;
  mood?: CampaignMood;
  occasion?: {
    id: string;
    name: string;
    date: string;
  };
}

export type QuoteBudgetRange = 'ate-25' | '26-50' | '51-100' | '101-200' | 'acima-200' | 'a-definir';
export type QuoteBudgetScope = 'por-pessoa' | 'total';
export type QuoteResponseChannel = 'whatsapp' | 'email' | 'telefone' | 'sem-preferencia';
export type QuoteBrandAssetStatus = 'logo-pronto' | 'identidade-em-criacao' | 'preciso-de-ajuda';
export type QuoteDeadlineFlexibility = 'flexivel' | 'data-fixa';

/** Informações opcionais que tornam a curadoria mais objetiva, sem criar obrigação comercial. */
export interface QuoteBriefingDetails {
  actionName?: string;
  budgetRange?: QuoteBudgetRange;
  budgetScope?: QuoteBudgetScope;
  eventDate?: string;
  deadlineFlexibility?: QuoteDeadlineFlexibility;
  responseChannel?: QuoteResponseChannel;
  brandAssetStatus?: QuoteBrandAssetStatus;
}

/** Forma de edição local: campos vazios ainda não fazem parte do payload. */
export interface QuoteBriefingForm {
  actionName: string;
  budgetRange: QuoteBudgetRange | '';
  budgetScope: QuoteBudgetScope | '';
  eventDate: string;
  deadlineFlexibility: QuoteDeadlineFlexibility | '';
  responseChannel: QuoteResponseChannel | '';
  brandAssetStatus: QuoteBrandAssetStatus | '';
}

export interface QuoteContact {
  name: string;
  company: string;
  /** Z-251: CNPJ da empresa, só dígitos; opcional — o formulário não exige. */
  cnpj?: string;
  /** Z-251: setor (descrição do CNAE principal), editável; alimenta o briefing. */
  sector?: string;
  email: string;
  phone: string;
  city: string;
  deadline: string;
  notes: string;
  privacyAccepted: boolean;
  whatsappCopyAccepted: boolean;
}

export interface QuoteRequestPayload {
  contact: Omit<QuoteContact, 'privacyAccepted' | 'whatsappCopyAccepted'>;
  items: QuoteItem[];
  campaign?: CampaignBrief;
  briefing?: QuoteBriefingDetails;
  consent: SubmittedPrivacyConsent;
  source: 'site-promo-brindes';
  submittedAt: string;
  pageUrl: string;
  clientRequestId: string;
  notificationPreferences: {
    emailCopy: true;
    whatsappCopy: boolean;
  };
}

export interface ContactLead {
  name: string;
  email: string;
  phone: string;
  message: string;
  responseChannel: QuoteResponseChannel | '';
  privacyAccepted: boolean;
}

export interface ContactRequestPayload {
  contact: Omit<ContactLead, 'privacyAccepted'>;
  consent: SubmittedPrivacyConsent;
  source: 'site-promo-brindes-contact';
  submittedAt: string;
  pageUrl: string;
  clientRequestId: string;
}

export interface PrivacyConsentReceipt {
  accepted: boolean;
  noticeVersion: PrivacyNoticeVersion;
  /** Informativo: o recibo gravado usa a hora do servidor (E-188). */
  acceptedAt: string;
}

/** O que o front envia como recibo de consentimento; o servidor carimba o instante (E-188). */
export type SubmittedPrivacyConsent = Omit<PrivacyConsentReceipt, 'acceptedAt'>;
