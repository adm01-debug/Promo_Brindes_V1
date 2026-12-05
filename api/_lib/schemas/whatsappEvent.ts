import { z } from 'zod';

/**
 * E-012: formato do evento da Meta (WhatsApp Cloud). O envelope precisa ter a
 * forma abaixo; os campos de cada status são opcionais no schema e continuam
 * conferidos em `applyStatus`, porque status com tipo inesperado é ignorado
 * sem derrubar o lote (`errors[0].title` não-string vira ausência de motivo).
 */
const whatsappStatusSchema = z.looseObject({
  id: z.unknown().optional(),
  status: z.unknown().optional(),
  timestamp: z.unknown().optional(),
  errors: z.unknown().optional(),
});

export const whatsappEventSchema = z.looseObject({
  entry: z
    .array(
      z.looseObject({
        changes: z
          .array(
            z.looseObject({
              value: z.looseObject({ statuses: z.array(whatsappStatusSchema).optional() }).optional(),
            }),
          )
          .optional(),
      }),
    )
    .optional(),
});

export type WhatsAppEvent = z.infer<typeof whatsappEventSchema>;

/**
 * E-012: `errors[0].title` já foi a origem de um `TypeError` → 500 → reentrega
 * infinita da Meta. O schema aceita qualquer forma aqui; quem lê o motivo só
 * usa texto (`bounceReason`). Estes dois helpers ficam no schema para os testes
 * conferirem a regra num lugar só.
 */
export function whatsappBounceTitle(errors: unknown): string | undefined {
  const parsed = z.array(z.looseObject({ title: z.unknown().optional(), code: z.unknown().optional() })).safeParse(errors);
  const title = parsed.success ? parsed.data[0]?.title : undefined;
  return typeof title === 'string' && title ? title.slice(0, 200) : undefined;
}

export function whatsappStatuses(event: WhatsAppEvent): Array<z.infer<typeof whatsappStatusSchema>> {
  return (event.entry ?? []).flatMap((entry) => (entry.changes ?? []).flatMap((change) => change.value?.statuses ?? []));
}
