import { useId } from "react";
import { useRosita } from "@/hooks/use-rosita";
import "@/styles/checkout-controls.css";

export function IgvOptions({ disabled = false }: { disabled?: boolean }) {
  const group = useId();
  const { state, dispatch } = useRosita();

  return (
    <fieldset className="cart-tax-options" disabled={disabled}>
      <legend>IGV del pedido</legend>
      {[false, true].map((withoutIgv) => (
        <label key={String(withoutIgv)}>
          <input
            type="radio"
            name={group}
            checked={!!state.checkout.withoutIgv === withoutIgv}
            onChange={() => dispatch({ type: "checkout/tax", withoutIgv })}
          />
          {withoutIgv ? "Sin IGV" : "Con IGV"}
        </label>
      ))}
    </fieldset>
  );
}
