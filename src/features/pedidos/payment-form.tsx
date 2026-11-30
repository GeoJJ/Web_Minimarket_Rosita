import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { prepareQuote } from "@/lib/order-transaction";
import type { CardApproval } from "@/types/commerce";
import { useForm, useWatch } from "react-hook-form";
import { ArrowLeft, ArrowRight, Banknote, Smartphone } from "lucide-react";
import { useRosita } from "@/hooks/use-rosita";
import { useHeadingFocus } from "@/hooks/use-heading-focus";
import { paymentLabels } from "@/data/delivery";
import { paymentProblem, solesToCents } from "@/lib/checkout-validation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import type { Payment } from "@/types/commerce";
import { money } from "@/lib/currency";
export function PaymentForm({
  totalCents,
  onApproval,
}: {
  totalCents: number;
  onApproval: (a: CardApproval | null) => void;
}) {
  const [confirmation, setConfirmation] = useState<Payment | null>(null);
  const { state, dispatch } = useRosita(),
    heading = useHeadingFocus(),
    {
      register,
      control,
      getValues,
      handleSubmit,
      setError,
      formState: { errors },
    } = useForm<Payment>({ defaultValues: state.checkout.payment }),
    method = useWatch({ control, name: "method" }),
    wallet = method === "yape-demo" || method === "plin-demo",
    qr =
      method === "yape-demo"
        ? import.meta.env.VITE_YAPE_QR
        : import.meta.env.VITE_PLIN_QR,
    cash = solesToCents(useWatch({ control, name: "cashAmount" }));
  return (
    <section className="customer-panel">
      <span className="eyebrow">PASO 2 DE 3</span>
      <h2 ref={heading} tabIndex={-1}>
        Elige cómo pagar
      </h2>
      <form
        className="customer-form"
        noValidate
        onChange={() => {
          onApproval(null);
          dispatch({
            type: "checkout/draft-payment",
            payment: { ...getValues(), confirmed: false },
          });
        }}
        onSubmit={handleSubmit((payment) => {
          const problem = paymentProblem(payment, totalCents);
          if (problem) {
            setError("cashAmount", { message: problem }, { shouldFocus: true });
            return;
          }
          if (payment.method === "cash")
            dispatch({ type: "checkout/payment", payment });
          else setConfirmation({ ...payment, confirmed: true });
        })}
      >
        <fieldset className="payment-options">
          <legend>Método de pago</legend>
          {(Object.keys(paymentLabels) as Payment["method"][]).map((m) => (
            <label
              key={m}
              className={
                method === m ? "payment-option selected" : "payment-option"
              }
            >
              <input type="radio" value={m} {...register("method")} />
              {m === "cash" ? (
                <Banknote aria-hidden="true" />
              ) : (
                <Smartphone aria-hidden="true" />
              )}
              <span>
                {paymentLabels[m]}
                {m === "cash" && (
                  <small>Paga al recibir o recoger tu pedido.</small>
                )}
              </span>
            </label>
          ))}
        </fieldset>
        {method === "cash" && (
          <div className="field">
            <Label htmlFor="cash-amount">Pagaría con (S/)</Label>
            <Input
              id="cash-amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="Ej. 50.00"
              {...register("cashAmount")}
              aria-invalid={!!errors.cashAmount}
              aria-describedby={errors.cashAmount ? "cash-error" : "cash-hint"}
            />
            <p className="hint" id="cash-hint">
              Total con envío: {money(totalCents)}.{" "}
              {cash !== null && cash >= totalCents
                ? "Vuelto: " + money(cash - totalCents)
                : "El monto debe cubrir el total."}
            </p>
            {errors.cashAmount && (
              <p className="field-error" id="cash-error" role="alert">
                ⚠ {errors.cashAmount.message}
              </p>
            )}
          </div>
        )}
        {wallet && (
          <div key={method} className="wallet-payment checkout-slide">
            <strong>{paymentLabels[method]}</strong>
            <img
              src={
                qr ||
                (method === "yape-demo"
                  ? "/images/yape-referencia.png"
                  : "/images/plin-referencia.png")
              }
              alt={
                (qr ? "QR de cobro de " : "QR de referencia de ") +
                paymentLabels[method]
              }
              width={176}
              height={176}
            />
            <span>Ricardo Quispe</span>
            {!qr && (
              <small>QR de referencia. Aún no recibe transferencias.</small>
            )}
          </div>
        )}
        {method !== "cash" && (
          <p className="hint">
            El importe se registra localmente. Esta pantalla no realiza cobros.
          </p>
        )}
        {errors.root && (
          <p role="alert" className="field-error">
            ⚠ {errors.root.message}
          </p>
        )}
        <div className="customer-actions">
          <Button
            type="button"
            variant="outline"
            onClick={() => dispatch({ type: "checkout/step", step: 0 })}
          >
            <ArrowLeft aria-hidden="true" />
            Volver a entrega
          </Button>
          <Button type="submit">
            {method === "cash" ? "Revisar pedido" : "Ya realicé el pago"}
            <ArrowRight aria-hidden="true" />
          </Button>
        </div>
      </form>
      <Dialog
        open={!!confirmation}
        onOpenChange={(open) => {
          if (!open) setConfirmation(null);
        }}
      >
        <DialogContent className="payment-success">
          <svg
            aria-hidden="true"
            viewBox="0 0 48 48"
            className="payment-success-icon"
          >
            <circle cx="24" cy="24" r="23" />
            <path d="m14 24 7 7 13-14" pathLength="1" />
          </svg>
          <DialogHeader>
            <DialogTitle>Pago exitoso</DialogTitle>
            <DialogDescription>
              Tu confirmación quedó registrada. Revisa el pedido para finalizar.
            </DialogDescription>
          </DialogHeader>
          <Button
            onClick={() => {
              if (!confirmation) return;
              if (confirmation.method === "card-demo" && state.sessionUserId) {
                const { quote } = prepareQuote({
                  ...state,
                  checkout: { ...state.checkout, payment: confirmation },
                });
                if (quote)
                  onApproval({
                    reference: "DEMO-" + crypto.randomUUID(),
                    brand: "Demo",
                    last4: "0001",
                    fingerprint: quote.fingerprint,
                    token: state.checkout.token,
                    userId: state.sessionUserId,
                  });
              }
              dispatch({ type: "checkout/payment", payment: confirmation });
              setConfirmation(null);
            }}
          >
            Continuar
          </Button>
        </DialogContent>
      </Dialog>
    </section>
  );
}
