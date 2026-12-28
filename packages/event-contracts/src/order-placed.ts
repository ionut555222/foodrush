import { z } from "zod";
import { centsSchema, eventBaseSchema } from "./event-base.ts";

// Published by orders on orders.events, consumed by payments.
export const orderPlacedSchema = eventBaseSchema.extend({
  type: z.literal("OrderPlaced"),
  totalCents: centsSchema,
  // The test payment the customer chose at checkout; the payment stub follows it.
  testPaymentOutcome: z.enum(["succeed", "decline"]),
});

export type OrderPlaced = z.infer<typeof orderPlacedSchema>;
