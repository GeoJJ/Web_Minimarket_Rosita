import type { Product } from "@/types/catalog";
import { ProductCard } from "./product-card";

export function CatalogProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="product-grid catalog-products">
      {products.map(product => <ProductCard key={product.id} product={product} />)}
    </div>
  );
}
