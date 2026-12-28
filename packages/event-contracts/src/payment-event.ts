import { z } from "zod";
import { paymentAuthorizedSchema } from "./payment-authorized.ts";
import { paymentDeclinedSchema } from "./payment-declined.ts";

// Any event on payments.events. The type field decides which schema applies.
export const paymentEventSchema = z.discriminatedUnion("type", [
  paymentAuthorizedSchema,
  paymentDeclinedSchema,
]);

export type PaymentEvent = z.infer<typeof paymentEventSchema>;
