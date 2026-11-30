import { money } from "@/lib/currency";
import type {
  Quote,
  Delivery,
  PaymentMethod,
  CardReceipt,
} from "@/types/commerce";
import { paymentLabels } from "@/data/delivery";
export function OrderSummary({
  quote,
  delivery,
  payment,
  cardReceipt,
}: {
  quote: Omit<Quote, "fingerprint">;
  delivery?: Delivery;
  payment?: PaymentMethod;
  cardReceipt?: CardReceipt;
}) {
  return (
    <div className="order-summary">
      <ul className="review-lines">
        {quote.lines.map((line) => (
          <li key={line.productId}>
            <div>
              <strong>{line.name}</strong>
              <span>{line.presentation}</span>
              <small>
                {line.quantity} × {money(line.unitPriceCents)}
              </small>
            </div>
            <strong>{money(line.lineTotalCents)}</strong>
          </li>
        ))}
      </ul>
      <dl className="order-totals">
        {quote.tax && (
          <>
            <div>
              <dt>Base de productos</dt>
              <dd>{money(quote.tax.baseCents)}</dd>
            </div>
            <div>
              <dt>IGV</dt>
              <dd>{money(quote.tax.igvCents)}</dd>
            </div>
          </>
        )}
        <div>
          <dt>Subtotal</dt>
          <dd>{money(quote.subtotalCents)}</dd>
        </div>
        <div>
          <dt>Envío</dt>
          <dd>{money(quote.shippingCents)}</dd>
        </div>
        <div className="order-total">
          <dt>Total</dt>
          <dd>{money(quote.totalCents)}</dd>
        </div>
      </dl>
      {delivery && (
        <div className="order-info">
          <h3>{delivery.mode === "pickup" ? "Recojo en tienda" : "Entrega"}</h3>
          <p>
            <strong>{delivery.recipient}</strong>
            <br />
            {delivery.phone}
            <br />
            {delivery.address}
            <br />
            {quote.zoneLabel}
            {delivery.reference && (
              <>
                <br />
                Referencia: {delivery.reference}
              </>
            )}
          </p>
          <p className="hint">
            Estimación: {quote.estimate}. No representa cobertura ni un reparto
            real.
          </p>
        </div>
      )}
      {payment && (
        <div className="order-info">
          <h3>Pago</h3>
          <p>{paymentLabels[payment]}</p>
          {cardReceipt && (
            <p>
              Registro de tarjeta
              <br />
              Referencia local: {cardReceipt.reference.replace(/^DEMO-/, "")}
            </p>
          )}
          {quote.cashTenderCents !== null && (
            <p>
              Efectivo previsto: {money(quote.cashTenderCents)} · Vuelto :{" "}
              {money(quote.cashTenderCents - quote.totalCents)}
            </p>
          )}
          <p className="hint">No se ha realizado ningún cobro.</p>
        </div>
      )}
    </div>
  );
}
