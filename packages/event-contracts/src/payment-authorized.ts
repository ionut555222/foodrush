import { z } from "zod";
import { centsSchema, eventBaseSchema } from "./event-base.ts";

// Published by payments on payments.events, consumed by orders.
export const paymentAuthorizedSchema = eventBaseSchema.extend({
  type: z.literal("PaymentAuthorized"),
  amountCents: centsSchema,
});

export type PaymentAuthorized = z.infer<typeof paymentAuthorizedSchema>;
