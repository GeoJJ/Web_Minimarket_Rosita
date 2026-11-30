export const christmasRevision = "christmas-catalog-v4";

interface SeasonalProduct {
  id: string;
  name: string;
  subcategory: string;
  presentation: string;
  image: string;
  priceCents: number;
  stock: number;
  brand: string;
}

export const retiredChristmasProducts = [
  { id: "ROS-080", name: "Panetón navideño", image: "paneton" },
  { id: "ROS-081", name: "Chocolate para taza", image: "chocolate" },
  { id: "ROS-082", name: "Esferas navideñas", image: "esferas" },
  { id: "ROS-083", name: "Bolsas de regalo navideñas", image: "bolsas" },
];

export const christmasProducts: SeasonalProduct[] = [
  { id: "ROS-084", name: "Chocolate para taza 42% cacao", brand: "Sol del Cusco", subcategory: "navidad-chocolates", presentation: "Tableta · 90 g", image: "sol-cusco-42", priceCents: 680, stock: 24 },
  { id: "ROS-085", name: "Chocolate para taza con canela y clavo", brand: "Sol del Cusco", subcategory: "navidad-chocolates", presentation: "Tableta · 90 g", image: "sol-cusco-canela", priceCents: 320, stock: 24 },
  { id: "ROS-086", name: "Chocolate para taza de pasta pura", brand: "Sol del Cusco", subcategory: "navidad-chocolates", presentation: "Tableta · 80 g", image: "sol-cusco-pasta", priceCents: 1390, stock: 12 },
  { id: "ROS-087", name: "Chocolate para taza Winter’s", brand: "Winter’s", subcategory: "navidad-chocolates", presentation: "Tableta · 90 g", image: "winters-taza", priceCents: 690, stock: 18 },
  { id: "ROS-088", name: "Tableta para taza sabor chocolate", brand: "Tottus", subcategory: "navidad-chocolates", presentation: "Tableta · 90 g", image: "tottus-taza", priceCents: 200, stock: 18 },
  { id: "ROS-089", name: "Panetón D’Onofrio clásico en bolsa", brand: "D’Onofrio", subcategory: "navidad-panetones", presentation: "Bolsa · 880 g", image: "donofrio-bolsa", priceCents: 2490, stock: 18 },
  { id: "ROS-090", name: "Panetón D’Onofrio clásico en caja", brand: "D’Onofrio", subcategory: "navidad-panetones", presentation: "Caja individual · 880 g", image: "donofrio-unidad", priceCents: 2790, stock: 12 },
  { id: "ROS-091", name: "Panetones D’Onofrio por caja", brand: "D’Onofrio", subcategory: "navidad-panetones", presentation: "Caja · 6 bolsas de 880 g", image: "donofrio-mayor", priceCents: 14890, stock: 5 },
  { id: "ROS-092", name: "Panetón Blanca Flor clásico", brand: "Blanca Flor", subcategory: "navidad-panetones", presentation: "Bolsa · 900 g", image: "blanca-flor", priceCents: 2230, stock: 16 },
  { id: "ROS-093", name: "Panetón Todinno con Todinnito", brand: "Todinno", subcategory: "navidad-panetones", presentation: "Caja · 900 g + 85 g", image: "todinno", priceCents: 2550, stock: 14 },
  { id: "ROS-094", name: "Árbol navideño verde de 475 ramas", brand: "Casa Joven", subcategory: "navidad-arboles", presentation: "Árbol artificial · 1,80 m", image: "arbol-verde", priceCents: 5990, stock: 6 },
  { id: "ROS-095", name: "Árbol navideño nevado jaspeado", brand: "Casa Joven", subcategory: "navidad-arboles", presentation: "Árbol artificial · 1,80 m", image: "arbol-nevado", priceCents: 15990, stock: 4 },
  { id: "ROS-096", name: "Esferas rojas, doradas y plateadas", brand: "Casa Joven", subcategory: "navidad-adornos", presentation: "Set · 12 esferas de 6 cm", image: "esferas-clasicas", priceCents: 990, stock: 15 },
  { id: "ROS-097", name: "Esferas menta y doradas", brand: "Casa Joven", subcategory: "navidad-adornos", presentation: "Set · 12 esferas de 8 cm", image: "esferas-menta", priceCents: 990, stock: 14 },
  { id: "ROS-098", name: "Guirnalda LED multicolor con funciones", brand: "Casa Joven", subcategory: "navidad-luces", presentation: "Guirnalda · 300 luces", image: "luces-multicolor", priceCents: 2790, stock: 14 },
  { id: "ROS-099", name: "Guirnalda LED cálida con funciones", brand: "Casa Joven", subcategory: "navidad-luces", presentation: "Guirnalda · 100 luces", image: "luces-calidas", priceCents: 1990, stock: 14 },
];
