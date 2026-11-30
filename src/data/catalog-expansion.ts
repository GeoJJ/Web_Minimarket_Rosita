type ExpansionProduct = {
  code: string;
  name: string;
  brand: string;
  category: string;
  subcategory: string;
  presentation: string;
  description: string;
  image: string;
  priceCents: number;
  stock: number;
};

export const catalogExpansionRevision = "rosita-surtido-2026-v1";

export const catalogExpansion: ExpansionProduct[] = [
  {
    code: "ROS-100", name: "Galletas de soda Field", brand: "Field",
    category: "consumibles", subcategory: "galletas", presentation: "Paquete · 6 bolsas de 32 g",
    description: "Galletas saladas en seis porciones individuales para acompañar sopas, quesos o una merienda.",
    image: "field-soda", priceCents: 400, stock: 24,
  },
  {
    code: "ROS-101", name: "Gaseosa Inca Kola Original sixpack", brand: "Inca Kola",
    category: "consumibles", subcategory: "bebidas", presentation: "Paquete · 6 botellas de 600 ml",
    description: "Gaseosa Inca Kola sabor original en seis botellas individuales con tapa rosca.",
    image: "inca-kola-sixpack", priceCents: 1590, stock: 14,
  },
  {
    code: "ROS-102", name: "Alicate universal Stanley 84-056", brand: "Stanley",
    category: "ferreteria", subcategory: "herramientas-manuales", presentation: "Alicate · 8 pulgadas",
    description: "Alicate universal con mordazas para sujetar, doblar y cortar alambre en trabajos manuales.",
    image: "stanley-alicate-8", priceCents: 4290, stock: 9,
  },
  {
    code: "ROS-103", name: "Cinta de teflón Magnum", brand: "Magnum",
    category: "ferreteria", subcategory: "accesorios-ferreteria", presentation: "Rollo · ½ pulgada",
    description: "Cinta de PTFE estándar para sellar uniones roscadas en instalaciones de agua compatibles.",
    image: "magnum-teflon", priceCents: 350, stock: 22,
  },
  {
    code: "ROS-104", name: "Mouse inalámbrico Logitech M185 gris", brand: "Logitech",
    category: "tecnologia", subcategory: "perifericos", presentation: "Mouse · receptor USB",
    description: "Mouse compacto con rueda de desplazamiento y receptor USB inalámbrico de 2,4 GHz.",
    image: "logitech-m185", priceCents: 6490, stock: 10,
  },
  {
    code: "ROS-105", name: "Tarjeta microSD Kingston de 64 GB", brand: "Kingston",
    category: "tecnologia", subcategory: "almacenamiento", presentation: "Tarjeta microSD · 64 GB",
    description: "Memoria microSD de 64 GB para ampliar el almacenamiento de equipos compatibles.",
    image: "kingston-microsd-64", priceCents: 2990, stock: 12,
  },
  {
    code: "ROS-106", name: "Juego de cartas UNO Flip", brand: "Mattel Games",
    category: "jugueteria", subcategory: "juegos-mesa", presentation: "Caja · 1 baraja de doble cara",
    description: "Juego de cartas con dos lados y una carta Flip que cambia la cara con la que se juega.",
    image: "mattel-uno-flip", priceCents: 4990, stock: 11,
  },
  {
    code: "ROS-107", name: "Autos metálicos Hot Wheels", brand: "Hot Wheels",
    category: "jugueteria", subcategory: "vehiculos-juguete", presentation: "Paquete · 5 autos",
    description: "Cinco autos metálicos de juguete. El surtido de diseños puede variar entre paquetes.",
    image: "hot-wheels-cinco", priceCents: 4990, stock: 8,
  },
  {
    code: "ROS-108", name: "Lápices de grafito Faber-Castell Titan 2B", brand: "Faber-Castell",
    category: "educacion-oficina", subcategory: "escritura", presentation: "Blíster · 6 lápices",
    description: "Lápices Titan de grafito 2B para dibujo, sombreado y apuntes.",
    image: "faber-titan-2b", priceCents: 790, stock: 20,
  },
  {
    code: "ROS-109", name: "Lapiceros Artesco CR31 azules", brand: "Artesco",
    category: "educacion-oficina", subcategory: "escritura", presentation: "Blíster · 6 lapiceros",
    description: "Bolígrafos CR31 de tinta azul para escritura de uso cotidiano.",
    image: "artesco-lapiceros", priceCents: 490, stock: 22,
  },
  {
    code: "ROS-110", name: "Barra Dove Karité y Vainilla", brand: "Dove",
    category: "cuidado-personal", subcategory: "jabones", presentation: "Barra · 90 g",
    description: "Barra de tocador Dove con karité y aroma a vainilla para el aseo diario.",
    image: "dove-karite", priceCents: 490, stock: 18,
  },
  {
    code: "ROS-111", name: "Acondicionador Pantene Restauración", brand: "Pantene",
    category: "cuidado-personal", subcategory: "cuidado-capilar", presentation: "Botella · 400 ml",
    description: "Acondicionador Pantene Pro-V Restauración para aplicar después del champú y enjuagar.",
    image: "pantene-restauracion", priceCents: 2290, stock: 12,
  },
];
