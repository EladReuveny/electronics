export const ordersKeys = {
  all: ["orders"],
  details: (orderId: string) => [...ordersKeys.all, orderId],
  count: () => [...ordersKeys.all, "count"],
  byUserId: (userId: string) => [...ordersKeys.all, "users", userId],
  asXML: () => [...ordersKeys.all, "xml-format"],
} as const;
