import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import { ProductImage } from "@/features/catalogo/product-image";
import { HomeCarousel } from "./product-carousel";
import { useTaxonomy } from "@/hooks/use-taxonomy";
import { useRosita } from "@/hooks/use-rosita";
import { Button } from "@/components/ui/button";
import { cartWithSelection } from "@/lib/cart-pricing";
import { formatPEN } from "@/lib/currency";
import { toast } from "sonner";
import type { Product } from "@/types/catalog";

const collections = [
  {
    id: "pausa",
    category: "consumibles",
    title: "Arma tu pausa",
    description: "Algo salado, algo dulce y una bebida para acompañar.",
    browse: "Ver snacks y bebidas",
    products: [
      { references: ["coca-cola-can", "ROS-001"], subcategory: "bebidas" },
      { references: ["ROS-019", "ROS-100"], subcategory: "galletas" },
      { references: ["ROS-002", "ROS-003"], subcategory: "snacks" },
    ],
  },
  {
    id: "cuidado",
    category: "cuidado-personal",
    title: "Cuida tu rutina",
    description: "Champú, jabón y un extra para tu cuidado personal.",
    browse: "Ver cuidado personal",
    products: [
      { references: ["sunsilk-shampoo", "ROS-017"], subcategory: "cuidado-capilar" },
      { references: ["ROS-016", "ROS-110"], subcategory: "jabones" },
      { references: ["nivea-aftershave", "ROS-057", "ROS-018"], subcategory: "cuidado-facial" },
    ],
  },
  {
    id: "herramientas",
    category: "ferreteria",
    title: "Manos a la obra",
    description: "Herramientas para montar, ajustar y reparar en casa.",
    browse: "Ver ferretería",
    products: [
      { references: ["ROS-004", "ROS-033"], subcategory: "herramientas-manuales" },
      { references: ["ROS-005", "ROS-102"], subcategory: "herramientas-manuales" },
      { references: ["ROS-006", "ROS-020"], subcategory: "herramientas-electricas" },
    ],
  },
];

export function ProductCollections({ products }: { products: Product[] }) {
  const { categoryById, categoryPath } = useTaxonomy();
  const { state, dispatch, setCartOpen } = useRosita();
  const slides = collections.flatMap((collection) => {
    const candidates = products.filter(product => product.active !== false && product.category === collection.category);
    const preferred = collection.products.map(({ references }) => references
      .map(reference => candidates.find(product => product.stock > 0 && (product.id === reference || product.modelKey === reference)))
      .find(Boolean));
    const used = new Set(preferred.filter(product => product !== undefined).map(product => product.id));
    const items = collection.products.flatMap(({ subcategory }, index) => {
      if (preferred[index]) return [preferred[index]];
      const remaining = candidates.filter(product => !used.has(product.id));
      const alternative = remaining.find(product => product.stock > 0 && product.subcategory === subcategory) ??
        remaining.find(product => product.stock > 0) ??
        remaining.find(product => product.subcategory === subcategory) ?? remaining[0];
      if (!alternative) return [];
      used.add(alternative.id);
      return [alternative];
    });
    if (items.length !== collection.products.length) return [];
    const category = categoryById(collection.category);
    const ids = items.map((item) => item.id);
    const canAdd = !!cartWithSelection(state, ids);

    return [{
      id: collection.id,
      content: (
        <article className="home-collection" data-theme={collection.id}>
          <span className="home-collection-brush" aria-hidden="true" />
          <header>
            <div>
              <h3>{collection.title}</h3>
              <p>{collection.description}</p>
            </div>
            {category && <Link className="home-editorial-link" to={categoryPath(category)}>
              {collection.browse} <ArrowUpRight size={16} aria-hidden="true" />
            </Link>}
          </header>
          <ul className="home-collection-products">
            {items.map((product) => (
              <li key={product.id}>
                <Link to={`/producto/${product.publicId || product.id}`}>
                  <div className="home-collection-media" aria-hidden="true">
                    <ProductImage product={product} />
                  </div>
                  <span className="home-collection-product-info">
                    <strong>{product.name}</strong>
                    <span>{formatPEN(product.price)}</span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Button
            className="home-collection-add home-dark-cta"
            disabled={!canAdd}
            onClick={() => {
              dispatch({ type: "cart/add-selection", ids });
              toast.success("3 productos agregados al carrito", {
                description: collection.title,
                action: { label: "Ver carrito", onClick: () => setCartOpen(true) },
              });
            }}
          >
            {canAdd ? "¡Me llevo los 3!" : "Stock insuficiente para los 3"}
          </Button>
        </article>
      ),
    }];
  });

  if (!slides.length) return null;

  return (
    <section className="home-collections" aria-labelledby="collection-heading">
      <h2 id="collection-heading">Compras para cada momento</h2>
      <HomeCarousel
        label="Selecciones de Rosita"
        itemLabel="Selecciones"
        summary="Desliza para ver otra selección"
        autoAdvance
        glide
        intervalMs={5000}
        slides={slides}
      />
    </section>
  );
}
