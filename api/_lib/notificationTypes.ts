/** Tipos da fila de notificações, compartilhados entre api/notifications.ts e
 * o transporte dos provedores (E-176). */
interface NotificationItem {
  name: string;
  sku: string;
  quantity: number;
  colorName?: string | null;
  decisionGroup?: 'primary' | 'alternative';
  kitGroupId?: string | null;
  kitName?: string | null;
  kitQuantity?: number | null;
  unitsPerKit?: number | null;
  kitBoxName?: string | null;
  kitMessage?: string | null;
  kitCustomPackaging?: boolean;
}
interface NotificationCampaign {
  moment?: 'onboarding' | 'evento' | 'relacionamento' | 'reconhecimento' | 'sazonal';
  audience?: 'clientes' | 'colaboradores' | 'lideranca' | 'parceiros' | 'publico-evento';
  scale?: 'ate-50' | '51-200' | '201-500' | '500-mais';
  mood?: 'util' | 'premium' | 'sustentavel' | 'tech' | 'afetivo' | 'divertido';
  occasion?: { name: string; date?: string };
}
interface NotificationBriefing {
  actionName?: string;
  budgetRange?: 'ate-25' | '26-50' | '51-100' | '101-200' | 'acima-200' | 'a-definir';
  budgetScope?: 'por-pessoa' | 'total';
  eventDate?: string;
  deadlineFlexibility?: 'flexivel' | 'data-fixa';
  responseChannel?: 'whatsapp' | 'email' | 'telefone' | 'sem-preferencia';
  brandAssetStatus?: 'logo-pronto' | 'identidade-em-criacao' | 'preciso-de-ajuda';
}
interface NotificationJob {
  id: string;
  leaseToken: string;
  /** Presentes quando uma tentativa anterior obteve aceite do provedor mas não concluiu a finalização (R01, R02). */
  existingProvider: string | null;
  existingProviderMessageId: string | null;
  requestId: string;
  channel: 'email' | 'whatsapp';
  attempt: number;
  protocol: string;
  recipientEmail: string;
  recipientPhone: string;
  contactName: string;
  company: string;
  submittedAt: string;
  items: NotificationItem[];
  desiredDeadline?: string | null;
  campaign?: NotificationCampaign;
  briefing?: NotificationBriefing;
}

export type { NotificationBriefing, NotificationCampaign, NotificationItem, NotificationJob };
