import { useTaxonomy } from "@/hooks/use-taxonomy";
import { useRef } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";
import { useCatalog } from "@/hooks/use-catalog";

import { Button } from "@/components/ui/button";
import { CinematicStory } from "@/features/inicio/cinematic-story";


import { ProductCarousel } from "@/features/inicio/product-carousel";
import { ProductCollections } from "@/features/inicio/product-collections";

import { useHomeReveals } from "@/features/inicio/use-home-reveals";
import "@/styles/home.css";
export function HomePage() {
  const { activeCategories: categories, categoryPath } = useTaxonomy();
  const christmas = categories.find(category => category.tone === "christmas");
  const products = useCatalog(),
    root = useRef<HTMLDivElement>(null),
    active = products.filter((p) => p.active !== false),
    featured = [...active]
      .sort((a, b) => Number(!!b.featured) - Number(!!a.featured))
      .slice(0, 8);
  useHomeReveals(root);
  return (
    <div className="home-experience" ref={root}>
      <CinematicStory />
      <section
        className="home-featured-section"
        id="productos-destacados"
        aria-labelledby="featured-heading"
      >
        <div className="home-section-heading home-featured-heading" data-home-reveal>
          <h2 id="featured-heading" tabIndex={-1}>
            Tus próximos favoritos.
          </h2>
          <div className="home-catalog-invite">
            <p>
              Productos para resolver tu día.
              <br />
              Precios claros y todo a tu ritmo.
            </p>
            <Link className="home-catalog-invite-link" to="/catalogo">
              Todo el catálogo <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
        {featured.length ? (
          <ProductCarousel products={featured} />
        ) : (
          <div className="customer-empty">
            <h3>Pronto habrá más por elegir.</h3>
            <Button asChild>
              <Link to="/catalogo">Explorar el catálogo</Link>
            </Button>
          </div>
        )}
      </section>
      <ProductCollections products={active} />
      {christmas && (
        <section className="home-christmas-banner" aria-labelledby="home-christmas-title">
          <div>
            <h2 id="home-christmas-title">Celebra Navidad con Rosita</h2>
            <p>Panetón y chocolate para la mesa. Adornos y bolsas para tus regalos.</p>
            <Link to={categoryPath(christmas)}>Ver productos de Navidad <ArrowUpRight size={18} aria-hidden="true" /></Link>
          </div>
        </section>
      )}
      <section className="home-last-word">

        <h2 data-home-reveal>
          Rosita, más cerca.
        </h2>
        <p>
          La cercanía de tu minimarket peruano.
          <br />
          {categories.length} categorías para acompañar tus planes.
        </p>
        <Link
          className="home-dark-cta home-last-cta"
          to="/catalogo"

        >
          ¡Quiero ver más! <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
