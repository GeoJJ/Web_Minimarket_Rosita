import type { CardApproval } from "@/types/commerce";
import { prepareQuote } from "@/lib/order-transaction";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { motion } from "motion/react";
import { Check, LoaderCircle, ArrowLeft, ShieldCheck } from "lucide-react";
import { useRosita } from "@/hooks/use-rosita";
import { useCart } from "@/hooks/use-cart";
import { useHeadingFocus } from "@/hooks/use-heading-focus";
import { useMotionPreference } from "@/hooks/use-motion-preference";
import { motionTokens } from "@/lib/motion";
import { CustomerGate } from "@/features/acceso/customer-gate";
import { DeliveryForm } from "@/features/pedidos/delivery-form";
import { PaymentForm } from "@/features/pedidos/payment-form";
import { OrderSummary } from "@/features/pedidos/order-summary";
import { IgvOptions } from "@/features/pedidos/igv-options";
import { money } from "@/lib/currency";
import { deliveryBaseCents } from "@/data/delivery";
import { priceCart, deliveryAmounts, cartTax } from "@/lib/cart-pricing";
import { Button } from "@/components/ui/button";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
export function CheckoutPage() {
  const { state, dispatch } = useRosita(),
    { count } = useCart(),
    heading = useHeadingFocus(),
    reduced = useMotionPreference(),
    navigate = useNavigate(),
    [approval, Approval] = useState<CardApproval | null>(null),
    [busy, Busy] = useState(false),
    [request, Request] = useState(""),
    lock = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    errorRef = useRef<HTMLDivElement>(null),
    draft = state.checkout;
  const created = state.orders.find(
      (o) => o.requestId === request && o.userId === state.sessionUserId,
    ),
    { baseCents, igvCents, subtotalCents } = cartTax(
      priceCart(state).subtotalCents,
      draft.withoutIgv,
    ),
    { zone, shippingCents, totalCents } = deliveryAmounts(subtotalCents, draft.delivery);
  useEffect(() => {
    if (state.sessionUserId && count && !draft.token)
      dispatch({ type: "checkout/start", token: crypto.randomUUID() });
  }, [state.sessionUserId, count, draft.token, dispatch]);
  useEffect(() => {
    if (created)
      navigate("/pedido/" + created.id + "/confirmacion", { replace: true });
  }, [created, navigate]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  useEffect(() => {
    if (draft.error) errorRef.current?.focus();
  }, [draft.error]);
  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
      lock.current = false;
    };
  }, [state.sessionUserId]);
  const cardValid =
    draft.payment.method !== "card-demo" ||
    (!!approval &&
      approval.userId === state.sessionUserId &&
      approval.token === draft.token &&
      approval.fingerprint === prepareQuote(state).quote?.fingerprint);
  if (
    approval &&
    (approval.userId !== state.sessionUserId ||
      approval.token !== draft.token ||
      approval.fingerprint !== prepareQuote(state).quote?.fingerprint)
  )
    Approval(null);
  function confirm() {
    if (lock.current || !draft.quote || !cardValid) return;
    lock.current = true;
    Busy(true);
    Request(draft.token);
    const action = {
      type: "order/confirm" as const,
      token: draft.token,
      cardApproval: approval,
      id: "ROS-" + crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    timer.current = setTimeout(() => {
      dispatch(action);
      lock.current = false;
      Busy(false);
    }, 350);
  }
  if (created)
    return (
      <div role="status" className="container customer-empty">
        Pedido creado. Abriendo confirmación…
      </div>
    );
  if (!count)
    return (
      <section className="container customer-empty">
        <h1 ref={heading} tabIndex={-1}>
          Primero, algo para tu carrito.
        </h1>
        <p>No hay productos para preparar un pedido.</p>
        <Button asChild>
          <Link to="/catalogo">Explorar productos</Link>
        </Button>
      </section>
    );
  if (!state.sessionUserId) return <CustomerGate returnTo="/checkout" />;
  if (
    state.users.find((u) => u.id === state.sessionUserId)?.role !== "customer"
  )
    return (
      <section className="container customer-empty">
        <h1 ref={heading} tabIndex={-1}>
          Compra con un cliente.
        </h1>
        <p>
          El personal gestiona el negocio o registra ventas. Cierra su sesión
          para identificarte como cliente; tu carrito se conserva.
        </p>
        <Button asChild>
          <Link
            to={
              state.users.find((u) => u.id === state.sessionUserId)?.role ===
              "cashier"
                ? "/caja"
                : "/admin"
            }
          >
            Volver al panel de personal
          </Link>
        </Button>
      </section>
    );
  return (
    <div className="container customer-page checkout-page">
      <Link className="back-link" to="/carrito">
        <ArrowLeft size={16} aria-hidden="true" />
        Volver al carrito
      </Link>
      <div className="checkout-title">
        <div>
          <span className="eyebrow">TU COMPRA, PASO A PASO</span>
          <h1 ref={heading} tabIndex={-1}>
            Ya casi lo tienes.
          </h1>
        </div>
        <p>
          <ShieldCheck aria-hidden="true" />
          Pedido en línea
          <br />
          100% seguro
        </p>
      </div>
      <ol className="checkout-steps" aria-label="Pasos del checkout">
        {["Entrega", "Pago", "Revisión"].map((label, i) => (
          <li
            key={label}
            aria-current={draft.step === i ? "step" : undefined}
            className={
              draft.step === i ? "current" : draft.step > i ? "complete" : ""
            }
          >
            <span>
              {draft.step > i ? <Check size={16} aria-hidden="true" /> : i + 1}
            </span>
            {i < draft.step ? (
              <button
                disabled={busy}
                onClick={() => dispatch({ type: "checkout/step", step: i })}
              >
                {label}
              </button>
            ) : (
              <strong>{label}</strong>
            )}
          </li>
        ))}
      </ol>
      <div className="checkout-grid">
        <div>
          {draft.error && (
            <Alert
              variant="destructive"
              className="checkout-error"
              tabIndex={-1}
              ref={errorRef}
            >
              <AlertTitle>Revisa antes de continuar</AlertTitle>
              <AlertDescription>{draft.error}</AlertDescription>
            </Alert>
          )}
          <motion.div
            key={draft.step}
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reduced ? 0 : motionTokens.control,
              ease: motionTokens.ease,
            }}
          >
            {draft.step === 0 ? (
              <DeliveryForm />
            ) : draft.step === 1 ? (
              <PaymentForm totalCents={totalCents} onApproval={Approval} />
            ) : (
              <ReviewStep
                busy={busy}
                onConfirm={confirm}
                cardValid={cardValid}
              />
            )}
          </motion.div>
        </div>
        <aside
          className="customer-panel checkout-aside"
          aria-label="Resumen de importes"
        >
          <span className="eyebrow">EN TU CARRITO</span>
          <h2>
            {count} {count === 1 ? "unidad" : "unidades"}
          </h2>
          <IgvOptions disabled={busy} />
          <dl className="order-totals" aria-live="polite">
            <div>
              <dt>Subtotal</dt>
              <dd>{money(subtotalCents)}</dd>
            </div>
            <div>
              <dt>Base de productos</dt>
              <dd>{money(baseCents)}</dd>
            </div>
            <div>
              <dt>{draft.withoutIgv ? "IGV" : "IGV incluido (18 %)"}</dt>
              <dd>{money(igvCents)}</dd>
            </div>
            <div>
              <dt>Envío</dt>
              <dd>{zone ? money(shippingCents) : "Confirma la entrega"}</dd>
            </div>
            <div className="order-total">
              <dt>{zone ? "Total" : "Subtotal actual"}</dt>
              <dd>{money(totalCents)}</dd>
            </div>
          </dl>
          <p className="hint">
            Delivery desde {money(deliveryBaseCents)}, según la distancia por calles.
            Recojo en tienda gratis.
          </p>
          <Link className="text-link" to="/carrito">
            Editar productos
          </Link>
        </aside>
      </div>
    </div>
  );
}
function ReviewStep({
  busy,
  onConfirm,
  cardValid,
}: {
  busy: boolean;
  onConfirm: () => void;
  cardValid: boolean;
}) {
  const { state, dispatch } = useRosita(),
    heading = useHeadingFocus(),
    draft = state.checkout;
  return (
    <section className="customer-panel">
      <span className="eyebrow">PASO 3 DE 3</span>
      <h2 ref={heading} tabIndex={-1}>
        Todo en su lugar.
      </h2>
      <p>
        Revisa los productos, el envío y los datos antes de crear tu pedido.
      </p>
      {draft.quote ? (
        <OrderSummary
          quote={draft.quote}
          delivery={draft.delivery}
          payment={draft.payment.method}
        />
      ) : (
        <div className="review-refresh">
          <p>
            El resumen necesita una nueva revisión. Si no hay stock suficiente,
            corrige primero tu carrito.
          </p>
          <Button onClick={() => dispatch({ type: "checkout/review" })}>
            Actualizar revisión
          </Button>
          <Link className="text-link" to="/carrito">
            Revisar cantidades del carrito
          </Link>
        </div>
      )}
      <div className="customer-actions review-edit">
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => dispatch({ type: "checkout/step", step: 0 })}
        >
          Editar entrega
        </Button>
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => dispatch({ type: "checkout/step", step: 1 })}
        >
          Editar pago
        </Button>
      </div>
      {!cardValid && (
        <p role="alert" className="field-error">
          La tarjeta necesita una nueva confirmación. Abre Editar pago; la
          aprobación no se conserva al salir o recargar.
        </p>
      )}
      <Button
        className="full-width"
        disabled={busy || !draft.quote || !cardValid}
        aria-busy={busy}
        aria-describedby="confirm-demo-note"
        onClick={onConfirm}
      >
        {busy ? (
          <>
            <LoaderCircle aria-hidden="true" />
            Creando pedido…
          </>
        ) : (
          "Confirmar pedido"
        )}
      </Button>
      <p id="confirm-demo-note" className="hint">
        Este pedido solo existe en tu navegador. No se enviará al negocio ni se
        realizará un pago.
      </p>
      {busy && (
        <p role="status">
          Procesando una única confirmación. Espera un momento.
        </p>
      )}
    </section>
  );
}
