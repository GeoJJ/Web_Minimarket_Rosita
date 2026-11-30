import type { CSSProperties } from "react";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Plus, Search, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useHeadingFocus } from "@/hooks/use-heading-focus";
import { useDesignTheme } from "@/design/use-design-theme";
import { resolvedValues, tokens } from "@/design/theme";
import "@/styles/visual-identity.css";

const variants = [
  ["default", "Acción principal"],
  ["secondary", "Secundario"],
  ["outline", "Contorno"],
  ["ghost", "Discreto"],
  ["destructive", "Destructivo"],
  ["link", "Enlace de acción"],
] as const;

export function DesignSystemPage() {
  const heading = useHeadingFocus();
  const { values } = useDesignTheme();
  const published = resolvedValues(values);
  const groups = [...new Set(tokens.map((token) => token.group))];

  return (
    <div className="admin-page visual-identity">
      <h1 ref={heading} tabIndex={-1}>Identidad visual</h1>
      <section aria-labelledby="identity-buttons">
        <h2 id="identity-buttons">Botones y estados</h2>
        <div className="identity-actions">
          {variants.map(([variant, label]) => <Button key={variant} type="button" variant={variant}>{label}</Button>)}
          <Button type="button" disabled>Deshabilitado</Button>
          <Button type="button" size="icon" variant="outline" aria-label="Anterior"><ChevronLeft /></Button>
          <Button type="button" size="icon" variant="outline" aria-label="Siguiente"><ChevronRight /></Button>
          <Button type="button"><Plus />Agregar al carrito</Button>
          <Button type="button" className="identity-pink-action">Continuar con mi pedido <ArrowRight /></Button>
          <Button type="button" className="identity-black-action identity-pill">¡Me llevo los 3!</Button>
          <Button type="button" className="identity-pink-action">Explorar productos <ArrowRight /></Button>
          <Button type="button" variant="ghost"><Trash2 />Quitar</Button>
        </div>
      </section>
      <section aria-labelledby="identity-forms">
        <h2 id="identity-forms">Controles, iconos y etiquetas</h2>
        <div className="identity-actions">
          <label>Campo de texto<Input placeholder="Buscar productos" /></label>
          <span className="identity-selected"><Check aria-hidden="true" />Opción activa</span>
          <Badge>Disponible</Badge><span className="identity-special">Precio especial</span>
          <span className="identity-icons" aria-label="Iconos de buscar, carrito y confirmar"><Search /><ShoppingBag /><Check /></span>
        </div>
      </section>
      <section aria-labelledby="identity-type">
        <h2 id="identity-type">Familias tipográficas</h2>
        <dl className="identity-type">
          <div><dt style={{ fontFamily: "Manrope, sans-serif", fontWeight: 800 }}>Manrope</dt><dd>Títulos en negrita</dd></div>
          <div><dt style={{ fontFamily: '"DM Sans", sans-serif' }}>DM Sans</dt><dd>Administración, carrito lateral y texto de los videos</dd></div>
          <div><dt style={{ fontFamily: '"Courier New", monospace' }}>Courier New</dt><dd>Texto y controles de la tienda</dd></div>
        </dl>
      </section>
      {groups.map((group) => {
        const label = group === "Identidad visual" ? "Estilos de la interfaz" : group;
        return <section key={group} aria-label={label}>
          <h2>{label}</h2>
          <dl className="identity-tokens">
            {tokens.filter((token) => token.group === group).map((token) => {
              const value = published[token.key] + token.unit;
              return <div key={token.key}>
                <dt>{token.label}</dt>
                <dd>{token.kind === "color" && <span className="identity-swatch" style={{ "--swatch": value } as CSSProperties} aria-hidden="true" />}<code>{value}</code></dd>
              </div>;
            })}
          </dl>
        </section>;
      })}
    </div>
  );
}
