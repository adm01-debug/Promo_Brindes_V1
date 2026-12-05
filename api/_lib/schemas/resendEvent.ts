import { z } from 'zod';

/**
 * E-011: formato do evento do Resend. Todos os campos são opcionais — o
 * provedor manda tipos que não acompanhamos e o handler decide o que fazer
 * com cada um; o schema só garante os tipos que a leitura abaixo assume.
 */
export const resendEventSchema = z.looseObject({
  type: z.string().optional(),
  created_at: z.string().optional(),
  data: z
    .looseObject({
      email_id: z.string().optional(),
      bounce: z.looseObject({ type: z.string().optional() }).optional(),
    })
    .optional(),
});

export type ResendEvent = z.infer<typeof resendEventSchema>;
