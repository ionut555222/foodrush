// Every event is published with its orderId as the Kafka key, so one order's events stay in order.
export const topics = {
  orders: "orders.events",
  payments: "payments.events",
} as const;

export type Topic = (typeof topics)[keyof typeof topics];
