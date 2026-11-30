import { reversePlace } from "@/lib/geocoding";
import { InternationalPhone } from "./international-phone";
import { phoneCountry } from "@/lib/phone";
import { DestinationSearch } from "@/features/entrega/destination-search";
import "@/styles/order-tracking.css";
import "@/styles/checkout-controls.css";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch, useController } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { deliverySchema } from "@/lib/checkout-validation";
import { useRosita } from "@/hooks/use-rosita";
import { useHeadingFocus } from "@/hooks/use-heading-focus";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RouteMap } from "@/features/entrega/route-map";
import { calculateRoute } from "@/lib/routing";
import {
  storeAddress,
  utpAccess,
  utpAddress,
  withinCoverage,
} from "@/data/geography";
import { money } from "@/lib/currency";
import { deliveryFeeCents } from "@/data/delivery";
import type { Delivery } from "@/types/commerce";
import type { GeoPoint } from "@/types/operations";
export function DeliveryForm() {
  const { state, dispatch } = useRosita(),
    heading = useHeadingFocus(),
    origin = state.storeLocation;
  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    control,
    formState: { errors },
  } = useForm<Delivery>({
    resolver: zodResolver(deliverySchema),
    defaultValues: {
      ...state.checkout.delivery,
      phoneCountry:
        state.checkout.delivery.phoneCountry ||
        phoneCountry(state.checkout.delivery.phone),
      phoneType: state.checkout.delivery.phoneType || "other",
      origin,
    },
  });
  const { field: phoneField } = useController({ control, name: "phone" });
  const values = useWatch({ control }) as Delivery,
    pickup = values.mode === "pickup",
    point = values.point,
    [busy, Busy] = useState(false),
    [message, Message] = useState(""),
    [resolving, setResolving] = useState(false),
    lookup = useRef<AbortController | null>(null),
    request = useRef<AbortController | null>(null),
    generation = useRef(0);
  useEffect(
    () => () => {
      generation.current++;
      request.current?.abort();
      lookup.current?.abort();
    },
    [],
  );
  function sync() {
    dispatch({ type: "checkout/draft-delivery", delivery: getValues() });
  }
  function invalidate() {
    generation.current++;
    request.current?.abort();
    Busy(false);
    setValue("route", undefined);
    setValue("pointConfirmed", false);
    setValue("zone", "");
    Message("El punto cambió. Confírmalo para calcular el recorrido.");
  }
  function pick(p: GeoPoint) {
    invalidate();
    setValue("point", p);
    lookup.current?.abort();
    setResolving(false);
    sync();
  }
  function changeMode(mode: "delivery" | "pickup") {
    lookup.current?.abort();
    setResolving(false);
    invalidate();
    setValue("mode", mode);
    setValue("zone", mode === "pickup" ? "pickup" : "");
    Message("");
    sync();
  }
  async function pickFromMap(p: GeoPoint) {
    if (!withinCoverage(p)) {
      Message("Elige un punto dentro de la zona de entrega de Arequipa.");
      return;
    }
    setValue("address", "");
    pick(p);
    const controller = new AbortController();
    lookup.current = controller;
    setResolving(true);
    Message("Buscando la dirección del punto…");
    try {
      const address = await reversePlace(p, controller.signal);
      if (controller.signal.aborted) return;
      if (address) {
        setValue("address", address.slice(0, 180), { shouldValidate: true });
        setValue("point", { ...p, label: address.slice(0, 180) });
        sync();
      }
      Message(
        address
          ? "Revisa la dirección y confirma el punto."
          : "Escribe la dirección del punto marcado.",
      );
    } catch {
      if (!controller.signal.aborted)
        Message(
          "No se encontró la dirección. Escríbela en el campo de arriba.",
        );
    } finally {
      if (!controller.signal.aborted) {
        lookup.current = null;
        setResolving(false);
      }
    }
  }
  async function confirm() {
    if (!point || !withinCoverage(point)) {
      Message("Selecciona un punto dentro de la zona de entrega de Arequipa.");
      return;
    }
    const id = ++generation.current;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    Busy(true);
    setValue("pointConfirmed", false);
    setValue("route", undefined);
    sync();
    Message("Calculando ruta por calles…");
    try {
      const route = await calculateRoute(origin, point, controller.signal);
      if (id !== generation.current) return;
      setValue("origin", { ...origin });
      setValue("route", route);
      setValue("pointConfirmed", true);
      setValue("zone", route.distance <= 7000 ? "demo-a" : "demo-b");
      sync();
      Message(
        route.fallback
          ? "✓ Punto confirmado. Se usa la ruta Rosita → UTP verificada y guardada; el servicio no respondió."
          : "✓ Punto confirmado y ruta vial calculada.",
      );
    } catch (e) {
      if (id === generation.current)
        Message(e instanceof Error ? e.message : "No se pudo calcular.");
    } finally {
      if (id === generation.current) Busy(false);
    }
  }
  return (
    <section className="customer-panel">
      <span className="eyebrow">PASO 1 DE 3</span>
      <h2 ref={heading} tabIndex={-1}>
        Entrega o recojo
      </h2>
      <form
        className="customer-form"
        noValidate
        onChange={sync}
        onSubmit={handleSubmit((v) => {
          const delivery: Delivery = pickup
            ? {
                mode: "pickup",
                recipient: v.recipient,
                phone: v.phone,
                phoneCountry: v.phoneCountry,
                phoneType: v.phoneType,
                address:
                  origin.label === "Minimarket Rosita"
                    ? storeAddress
                    : origin.label,
                reference: "",
                zone: "pickup",
                origin: { ...origin },
              }
            : v;
          dispatch({ type: "checkout/delivery", delivery });
        })}
      >
        <fieldset className="delivery-options">
          <legend>¿Cómo lo recibirías?</legend>
          {(["delivery", "pickup"] as const).map((mode) => (
            <label key={mode} className="payment-option">
              <input
                type="radio"
                value={mode}
                {...register("mode")}
                onChange={() => changeMode(mode)}
              />
              {mode === "delivery"
                ? "Delivery"
                : "Recojo en tienda · envío S/ 0.00"}
            </label>
          ))}
        </fieldset>
        <div className="location-summary">
          <strong>Dirección del minimarket</strong>
          <p>
            {origin.label === "Minimarket Rosita" ? storeAddress : origin.label}
          </p>
        </div>
        <div className="field">
          <Label htmlFor="delivery-recipient">
            {pickup ? "Nombre de quien recoge" : "Nombre de quien recibe"}
          </Label>
          <Input
            id="delivery-recipient"
            {...register("recipient")}
            autoComplete="name"
            aria-invalid={!!errors.recipient}
            aria-describedby={errors.recipient ? "recipient-error" : undefined}
          />
          {errors.recipient && (
            <p id="recipient-error" className="field-error" role="alert">
              {errors.recipient.message}
            </p>
          )}
        </div>
        <InternationalPhone
          inputRef={phoneField.ref}
          value={phoneField.value || ""}
          country={values.phoneCountry}
          kind={values.phoneType}
          error={errors.phone?.message}
          onChange={(phone, country, kind) => {
            setValue("phoneCountry", country, { shouldDirty: true });
            setValue("phoneType", kind, { shouldDirty: true });
            setValue("phone", phone, {
              shouldDirty: true,
              shouldValidate: !!errors.phone,
            });
            sync();
          }}
          onBlur={() => {
            phoneField.onBlur();
            sync();
          }}
        />
        {!pickup && (
          <div className="delivery-details checkout-slide">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setValue("address", utpAddress);
                pick({ ...utpAccess });
              }}
            >
              Elegir UTP Tacna y Arica
            </Button>
            <p className="hint">
              Destino sugerido: {utpAddress}. Llegada vial sobre la avenida; el
              acceso peatonal exacto no está verificado. Puedes elegir otro
              destino.
            </p>
            <DestinationSearch
              embedded
              origin={origin}
              address={values.address || ""}
              error={errors.address?.message}
              onAddressChange={(address) => {
                if (lookup.current && !lookup.current.signal.aborted) {
                  lookup.current.abort();
                  setResolving(false);
                  Message("Confirma el punto de entrega.");
                }
                setValue("address", address, {
                  shouldValidate: !!errors.address,
                });
                sync();
              }}
              onSelect={(selected) => {
                if (!withinCoverage(selected)) {
                  Message(
                    "La dirección está fuera de la zona de entrega de Arequipa.",
                  );
                  return;
                }
                setValue("address", selected.label.slice(0, 180));
                pick(selected);
              }}
            />
            <div className="field">
              <Label htmlFor="delivery-reference">Referencia (opcional)</Label>
              <Input
                id="delivery-reference"
                {...register("reference")}
                autoComplete="off"
                aria-invalid={!!errors.reference}
                aria-describedby={
                  errors.reference ? "reference-error" : undefined
                }
              />
              {errors.reference && (
                <p id="reference-error" className="field-error" role="alert">
                  {errors.reference.message}
                </p>
              )}
            </div>
            <p className="hint">
              Acerca o aleja con la rueda del ratón o los botones del mapa.
              Toca el mapa o arrastra el pin para ajustar la entrega.
            </p>
            <RouteMap
              theme="dark-night"
              wheelZoom
              origin={origin}
              destination={point || utpAccess}
              route={values.route}
              onSelect={(p) => void pickFromMap(p)}
            />
            <Button
              type="button"
              variant="outline"
              className="delivery-route-confirm"
              disabled={busy || resolving || !point}
              aria-busy={busy}
              onClick={() => void confirm()}
            >
              {busy ? "Calculando…" : "Confirmar punto y calcular ruta"}
            </Button>
            <p role="status">{message}</p>
            {values.route && (
              <p>
                {(values.route.distance / 1000).toFixed(2)} km ·{" "}
                {Math.round(values.route.duration / 60)} min estimados por el
                proveedor. Envío:{" "}
                <strong>
                  {money(deliveryFeeCents(values.route.distance))}
                </strong>
                .
              </p>
            )}
            {(
              ["point", "pointConfirmed", "route", "origin", "zone"] as const
            ).map(
              (key) =>
                errors[key] && (
                  <p role="alert" className="field-error" key={key}>
                    {String(
                      errors[key]?.message || "Confirma el punto de entrega.",
                    )}
                  </p>
                ),
            )}
          </div>
        )}
        {pickup && (
          <>
            <RouteMap theme="dark-night" origin={origin} />
            <p>
              Envío cero. Estados de preparación y recojo; sin repartidor ni
              ruta.
            </p>
          </>
        )}
        <Button type="submit" disabled={busy || resolving}>
          Continuar al pago
        </Button>
      </form>
    </section>
  );
}
