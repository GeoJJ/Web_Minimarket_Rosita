import { christmasProducts, retiredChristmasProducts } from "./christmas-catalog";
import { modelCatalogProducts } from "./model-catalog";
import { catalogAdditions } from "./catalog-additions";
import { products } from "./catalog";
import { catalogProductPhotos } from "./catalog-product-photos";
import { catalogExpansion } from "./catalog-expansion";

const atlasCutouts: Record<number, string> = {
  0: "coca-cola-botella",
  1: "lays",
  2: "doritos-queso",
  3: "stanley",
  4: "husky",
  5: "taladro",
  6: "adaptador-enchufe",
  7: "duracell-aa",
  8: "hp-usb-32",
  9: "monopoly-clasico",
  10: "ajedrez-magnetico",
  11: "torre-bloques",
  12: "juego-escuadras",
  13: "sobres-grafi",
  14: "perforador-artesco",
  15: "protex",
  16: "sedal-ceramidas",
  17: "nutribela-biokeratina",
};
const cutout = (name: string) => "/images/productos/recortes/" + name + ".webp";

export const productImages = [
  ...catalogExpansion.map(product => ({
    key: "expansion-" + product.image,
    label: product.name,
    src: cutout(product.image),
    index: undefined as number | undefined,
    illustration: false,
  })),
  ...catalogProductPhotos.map(product => ({
    key: "photo-" + product.image,
    label: product.name,
    src: cutout(product.image),
    index: undefined as number | undefined,
    illustration: false,
  })),
  ...[...christmasProducts, ...retiredChristmasProducts].map(product => ({ key: "christmas-" + product.image, label: product.name, src: "/images/navidad/" + product.image + ".webp", index: undefined as number | undefined, illustration: false })),
  ...modelCatalogProducts.map(product => ({ key: "model-" + product.modelKey, label: product.name + " · render 3D", src: product.imageSrc, index: undefined as number | undefined, illustration: false })),
  {
    key: "none",
    label: "Marcador · fotografía pendiente",
    src: "",
    index: undefined as number | undefined,
    illustration: false,
  },
  ...catalogAdditions.map((p) => ({
    key: "catalog-" + p.code,
    label: p.code + " · " + p.name,
    src: p.imageSrc,
    index: undefined as number | undefined,
    illustration: false,
  })),
  ...products
    .filter((p) => p.imageIndex !== undefined)
    .map((p) => {
      const photo = atlasCutouts[p.imageIndex!];
      return {
        key: "atlas-" + p.imageIndex,
        label: p.name + " · foto de Rosita",
        src: photo ? cutout(photo) : "",
        index: photo ? undefined : p.imageIndex,
        illustration: false,
      };
    }),
  { key: "illustration-cookies", label: "Galletas Oreo · fotografía", src: cutout("oreo"), index: undefined, illustration: false },
  ...[
    ["measure", "Cinta métrica · ilustración"],
    ["cable", "Cable USB · ilustración"],
    ["ball", "Pelota · ilustración"],
    ["notebook", "Cuaderno · ilustración"],
    ["paste", "Pasta dental · ilustración"],
  ].map(([key, label]) => ({
    key: "illustration-" + key,
    label,
    src: "/images/illustrations/" + key + ".svg",
    index: undefined,
    illustration: true,
  })),
];
export const defaultImageKey = (id: string, index?: number) =>
  index !== undefined
    ? "atlas-" + index
    : {
          "ROS-019": "cookies",
          "ROS-020": "measure",
          "ROS-021": "cable",
          "ROS-022": "ball",
          "ROS-023": "notebook",
          "ROS-024": "paste",
        }[id]
      ? "illustration-" +
        (
          {
            "ROS-019": "cookies",
            "ROS-020": "measure",
            "ROS-021": "cable",
            "ROS-022": "ball",
            "ROS-023": "notebook",
            "ROS-024": "paste",
          } as Record<string, string>
        )[id]
      : "none";
