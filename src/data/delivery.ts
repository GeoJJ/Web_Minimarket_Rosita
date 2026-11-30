export const deliveryZones = [
  {
    id: "pickup",
    name: "Recojo en Minimarket Rosita",
    estimate: "Preparación y recojo, sin reparto",
  },
  {
    id: "demo-a",
    name: "Zona A",
    estimate: "45–60 minutos desde la confirmación",
  },
  {
    id: "demo-b",
    name: "Zona B",
    estimate: "60–90 minutos desde la confirmación",
  },
] as const;
export const deliveryBaseCents = 400;

export function deliveryFeeCents(distanceMeters: number) {
  const extraKm = Math.max(0, distanceMeters - 2000) / 1000;
  return deliveryBaseCents + Math.round((extraKm * 90) / 50) * 50;
}
export const paymentLabels = {
  "card-demo": "Tarjeta de crédito/débito",
  cash: "Efectivo contra entrega",
  "yape-demo": "Yape",
  "plin-demo": "Plin",
} as const;
export const orderStages = [
  "Pedido recibido",
  "En preparación",
  "En camino",
  "Entregado",
] as const;

export const pickupStages = [
  "Pedido recibido",
  "En preparación",
  "Listo para recoger",
  "Recogido",
] as const;
export const stagesFor = (delivery: { mode?: string }) =>
  delivery.mode === "pickup" ? pickupStages : orderStages;

export const combinedOrderStages = [
  "Pedido recibido",
  "En preparación",
  "En camino / Listo para recoger",
  "Entregado / Recogido",
] as const;
