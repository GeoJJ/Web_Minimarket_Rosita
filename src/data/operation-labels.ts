export const paymentNames = {
  cash: "Efectivo",
  "card-demo": "Tarjeta",
  "yape-demo": "Yape",
  "plin-demo": "Plin",
} as const;
export const paymentName = (method: string) =>
  paymentNames[method as keyof typeof paymentNames] || "Pago";
export const movementNames = {
  entry: "Entrada",
  "manual-out": "Salida manual",
  count: "Corrección de conteo",
  "sale-out": "Venta presencial",
  "order-out": "Salida por pedido",
} as const;
