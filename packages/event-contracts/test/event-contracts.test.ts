import { describe, expect, it } from "vitest";
import {
  type OrderPlaced,
  orderPlacedSchema,
  type PaymentAuthorized,
  type PaymentDeclined,
  paymentAuthorizedSchema,
  paymentDeclinedSchema,
  paymentEventSchema,
  topics,
} from "../src/index.ts";

const base = {
  eventId: "7d8f3c52-8a0e-4b57-9f0d-0a4f5f1f6a11",
  orderId: "2b1c9a34-5e6f-4d78-8a9b-3c4d5e6f7a8b",
  occurredAt: "2026-12-28T10:00:00Z",
};

const orderPlaced: OrderPlaced = {
  ...base,
  type: "OrderPlaced",
  totalCents: 4250,
  testPaymentOutcome: "succeed",
};

const paymentAuthorized: PaymentAuthorized = {
  ...base,
  type: "PaymentAuthorized",
  amountCents: 4250,
};

const paymentDeclined: PaymentDeclined = {
  ...base,
  type: "PaymentDeclined",
  reason: "DECLINED",
};

const contracts = [
  { name: "OrderPlaced", schema: orderPlacedSchema, event: orderPlaced },
  { name: "PaymentAuthorized", schema: paymentAuthorizedSchema, event: paymentAuthorized },
  { name: "PaymentDeclined", schema: paymentDeclinedSchema, event: paymentDeclined },
];

describe("topics", () => {
  it("have the names fixed by the design", () => {
    expect(topics).toEqual({ orders: "orders.events", payments: "payments.events" });
  });
});

describe.each(contracts)("$name", ({ schema, event }) => {
  it("accepts a valid event after a JSON round trip", () => {
    expect(schema.parse(JSON.parse(JSON.stringify(event)))).toEqual(event);
  });

  it.each(Object.keys(event))("rejects an event without %s", (field) => {
    expect(schema.safeParse({ ...event, [field]: undefined }).success).toBe(false);
  });

  it.each([
    ["an eventId that is not a UUID", { eventId: "1" }],
    ["an orderId that is not a UUID", { orderId: "42" }],
    ["an occurredAt that is not a date and time", { occurredAt: "yesterday" }],
    ["another event type", { type: "SomethingElse" }],
  ])("rejects %s", (_case, change) => {
    expect(schema.safeParse({ ...event, ...change }).success).toBe(false);
  });

  it("ignores an unknown field, so a producer can add one without breaking consumers", () => {
    expect(schema.parse({ ...event, addedLater: true })).toEqual(event);
  });
});

describe("money", () => {
  it.each([-1, 42.5, "4250"])("rejects %j as an amount in cents", (amount) => {
    expect(orderPlacedSchema.safeParse({ ...orderPlaced, totalCents: amount }).success).toBe(false);
    expect(
      paymentAuthorizedSchema.safeParse({ ...paymentAuthorized, amountCents: amount }).success,
    ).toBe(false);
  });
});

describe("allowed values", () => {
  it.each(["succeed", "decline"])("accepts the test payment outcome %s", (testPaymentOutcome) => {
    expect(orderPlacedSchema.safeParse({ ...orderPlaced, testPaymentOutcome }).success).toBe(true);
  });

  it("rejects an unknown test payment outcome", () => {
    const event = { ...orderPlaced, testPaymentOutcome: "maybe" };
    expect(orderPlacedSchema.safeParse(event).success).toBe(false);
  });

  it.each(["DECLINED", "PROVIDER_TIMEOUT", "PROVIDER_ERROR"])("accepts the reason %s", (reason) => {
    expect(paymentDeclinedSchema.safeParse({ ...paymentDeclined, reason }).success).toBe(true);
  });

  it("rejects an unknown decline reason", () => {
    const event = { ...paymentDeclined, reason: "NO_IDEA" };
    expect(paymentDeclinedSchema.safeParse(event).success).toBe(false);
  });
});

describe("events on payments.events", () => {
  it.each([paymentAuthorized, paymentDeclined])("accepts $type", (event) => {
    expect(paymentEventSchema.parse(event)).toEqual(event);
  });

  it("rejects an event that belongs to orders.events", () => {
    expect(paymentEventSchema.safeParse(orderPlaced).success).toBe(false);
  });
});
