import { z } from "zod";

// Fields shared by every event. The correlation id is not here: it travels in the event headers.
export const eventBaseSchema = z.object({
  // Identifies the message, so a consumer can recognise a duplicate.
  eventId: z.uuid(),
  orderId: z.uuid(),
  // UTC time in ISO 8601 format, for example 2026-12-28T10:00:00Z.
  occurredAt: z.iso.datetime(),
});

// Money is a whole number of cents, so there are no rounding errors: 4250 means 42.50.
export const centsSchema = z.int().nonnegative();
