import { z } from "zod";
import { eventBaseSchema } from "./event-base.ts";

// Published by payments on payments.events, consumed by orders.
export const paymentDeclinedSchema = eventBaseSchema.extend({
  type: z.literal("PaymentDeclined"),
  // DECLINED: the provider said no. PROVIDER_TIMEOUT: it did not answer in time.
  // PROVIDER_ERROR: the call to it failed.
  reason: z.enum(["DECLINED", "PROVIDER_TIMEOUT", "PROVIDER_ERROR"]),
});

export type PaymentDeclined = z.infer<typeof paymentDeclinedSchema>;
