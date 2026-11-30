import {
  catalogAdditions,
  additionGroups,
  catalogRevision,
} from "@/data/catalog-additions";
import type { RositaState } from "@/types/state";
import type { CatalogRecord } from "@/types/catalog";
import { catalogProductPhotos } from "@/data/catalog-product-photos";
import { catalogExpansion, catalogExpansionRevision } from "@/data/catalog-expansion";
import { demoBarcode } from "./operations-init";
const normalized = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
export const articleIdentity = (
  p: Pick<CatalogRecord, "name" | "brand" | "category" | "presentation">,
) => [p.name, p.brand, p.category, p.presentation].map(normalized).join("|");

export function integrateCatalogProductPhotos(input: RositaState): RositaState {
  let changed = false;
  const products = input.products.map(product => {
    const photo = catalogProductPhotos.find(candidate => candidate.id === product.id);
    if (!photo || product.origin !== "seed" || product.imageKey !== photo.previousImage ||
        product.brand !== photo.previousBrand || product.name !== photo.previousName ||
        product.presentation !== photo.previousPresentation) return product;
    changed = true;
    return {
      ...product,
      name: photo.name,
      brand: photo.brand,
      presentation: photo.presentation,
      description: product.description.endsWith("Fotografía pendiente.") ? photo.description : product.description,
      imageKey: "photo-" + photo.image,
      imageNote: "Fotografía referencial del producto.",
    };
  });
  return changed ? { ...input, products } : input;
}

export function integrateCatalogExpansion(input: RositaState): RositaState {
  if (input.catalogExpansionRevision === catalogExpansionRevision) return input;

  const products = [...input.products];
  const subcategories = [...input.subcategories];
  const inventory = { ...input.inventory };
  const usedCodes = new Set(products.flatMap(product => [product.id, product.code]));
  const barcodes = new Set(products.map(product => product.barcode));
  const reservedCodes = new Set(catalogExpansion.map(product => product.code));
  let fallbackCode = 112;
  let barcodeNumber = 92100;

  for (const item of catalogExpansion) {
    if (!input.categories.some(category => category.id === item.category)) continue;
    const imageKey = "expansion-" + item.image;
    if (products.some(product => product.imageKey === imageKey || articleIdentity(product) === articleIdentity(item))) continue;

    let group = subcategories.find(group => group.category === item.category && group.id === item.subcategory);
    if (!group && item.subcategory === "vehiculos-juguete") {
      group = subcategories.find(group => group.category === item.category && normalized(group.name) === "vehiculosdejuguete");
      if (!group) {
        const used = new Set(subcategories.flatMap(group => [group.id, group.slug, ...group.aliases]));
        let id = item.subcategory;
        let suffix = 2;
        while (used.has(id)) id = `${item.subcategory}-${suffix++}`;
        group = {
          id, slug: id, aliases: [], category: item.category,
          name: "Vehículos de juguete", description: "Autos y otros vehículos de juguete.",
          active: true, order: subcategories.length,
        };
        subcategories.push(group);
      }
    }
    group ??= subcategories.find(group => group.category === item.category && group.active && group.pending);
    if (!group) continue;

    let code = item.code;
    if (usedCodes.has(code) || Object.hasOwn(inventory, code)) {
      do {
        code = `ROS-${fallbackCode++}`;
      } while (usedCodes.has(code) || reservedCodes.has(code) || Object.hasOwn(inventory, code));
    }
    usedCodes.add(code);
    let barcode = demoBarcode(barcodeNumber++);
    while (barcodes.has(barcode)) barcode = demoBarcode(barcodeNumber++);
    barcodes.add(barcode);
    products.push({
      id: code, code, barcode, name: item.name, brand: item.brand,
      category: item.category, subcategory: group.id, presentation: item.presentation,
      description: item.description, imageKey, imageNote: "Fotografía referencial del producto.",
      active: true, lowStockThreshold: 5, origin: "seed", createdAt: null, updatedAt: null,
    });
    inventory[code] = { priceCents: item.priceCents, stock: item.stock };
  }

  return { ...input, products, subcategories, inventory, catalogExpansionRevision };
}

/** One-time enrichment. Never changes canonical IDs, inventory of existing records or history. */
export function integrateCatalog(input: RositaState, { preserveExisting = false } = {}) {
  if (input.catalogRevision === catalogRevision) return input;
  const state = {
    ...input,
    products: preserveExisting ? [...input.products] : input.products.map((p) => ({ ...p, code: p.code || p.id })),
    inventory: { ...input.inventory },
    subcategories: input.subcategories.map((s) => ({ ...s })),
    catalogRevision,
  };
  const groups = new Map<string, string>();
  for (const g of additionGroups) {
    if (!state.categories.some(category => category.id === g.category)) continue;
    const existing = state.subcategories.find(
      (s) =>
        s.category === g.category &&
        (s.id === g.id || normalized(s.name) === normalized(g.name)),
    );
    if (existing) {
      groups.set(g.id, existing.id);
      continue;
    }
    const used = new Set(
      state.subcategories.flatMap((s) => [s.id, s.slug, ...s.aliases]),
    );
    let id = g.id,
      n = 1;
    while (used.has(id)) id = g.id + "-" + n++;
    state.subcategories.push({
      ...g,
      id,
      slug: id,
      aliases: [],
      active: true,
      order: state.subcategories.length,
      description: "Productos de " + g.name.toLowerCase() + ".",
    });
    groups.set(g.id, id);
  }
  const reserved = new Set(catalogAdditions.map((p) => p.code));
  const usedBarcodes = new Set(state.products.map(product => product.barcode));
  let barcodeNumber = 93000;
  function freeCode() {
    let n = preserveExisting ? 200 : 63;
    let code = `ROS-${String(n).padStart(3, "0")}`;
    while (state.products.some(product => product.code === code || product.id === code) ||
      reserved.has(code) || Object.hasOwn(state.inventory, code)) code = `ROS-${String(++n).padStart(3, "0")}`;
    return code;
  }
  // Only byte-equivalent commercial duplicates are archived; inventory is not summed speculatively.
  const canonical = new Map<string, (typeof state.products)[number]>();
  for (const p of preserveExisting ? [] : state.products) {
    if (p.archived) continue;
    const key = articleIdentity(p),
      old = canonical.get(key);
    if (
      old &&
      JSON.stringify(state.inventory[old.id]) ===
        JSON.stringify(state.inventory[p.id]) &&
      old.imageKey === p.imageKey
    ) {
      p.archived = true;
      p.active = false;
    } else if (!old) canonical.set(key, p);
  }
  for (const item of catalogAdditions) {
    if (!state.categories.some(category => category.id === item.category)) continue;
    const imageKey = "catalog-" + item.code;
    const subcategory = groups.get(item.subcategory) || item.subcategory;
    const group = state.subcategories.find(group => group.id === subcategory && group.category === item.category) ||
      state.subcategories.find(group => group.category === item.category && group.pending);
    if (!group) continue;

    const exact = state.products.find(product => preserveExisting
      ? product.imageKey === imageKey || articleIdentity(product) === articleIdentity(item) ||
        (product.origin === "seed" && product.id === item.code && product.category === item.category)
      : !product.archived && articleIdentity(product) === articleIdentity(item));
    let code = item.code;
    let barcode: string | undefined;
    if (preserveExisting) {
      if (exact) continue;
      if (state.products.some(product => product.code === code || product.id === code) || Object.hasOwn(state.inventory, code)) code = freeCode();
      barcode = demoBarcode(barcodeNumber++);
      while (usedBarcodes.has(barcode)) barcode = demoBarcode(barcodeNumber++);
      usedBarcodes.add(barcode);
    } else {
      for (const other of state.products.filter(product => product.code === item.code && product.id !== exact?.id)) {
        other.code = freeCode();
      }
      if (exact) {
        exact.code = item.code;
        if (!exact.imageKey.startsWith("upload:")) {
          exact.imageKey = imageKey;
          exact.imageNote = item.imageNote;
        }
        continue;
      }
    }
    let id = code,
      n = 1;
    while (state.products.some((p) => p.id === id))
      id = item.code + "-IMPORT" + (n++ === 1 ? "" : "-" + (n - 1));
    state.products.push({
      id,
      code,
      ...(barcode ? { barcode } : {}),
      name: item.name,
      brand: item.brand,
      category: item.category,
      subcategory: group.id,
      presentation: item.presentation,
      description:
        item.name +
        " · " +
        item.brand +
        ". Datos y precio inicial de referencia para Rosita.",
      imageKey,
      active: true,
      lowStockThreshold: 5,
      origin: "seed",
      createdAt: null,
      updatedAt: null,
      ...(item.imageNote ? { imageNote: item.imageNote } : {}),
    });
    state.inventory[id] = { priceCents: item.priceCents, stock: item.stock };
  }
  return state;
}
