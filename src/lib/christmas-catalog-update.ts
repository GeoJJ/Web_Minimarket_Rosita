import { christmasProducts, christmasRevision, retiredChristmasProducts } from "@/data/christmas-catalog";
import { articleIdentity } from "./catalog-update";
import { demoBarcode } from "./operations-init";
import type { RositaState } from "@/types/state";

const normalize = (value: string) => value.trim().toLocaleLowerCase("es");
const retiredSeason = /^(?:halloween|haloween)(?:-\d+)?$/;
const retiredImage = (key: string) => key.startsWith("halloween-") ? "none" : key;

function availableId(records: { id: string; slug: string; aliases: string[] }[], preferred: string) {
  let id = preferred;
  let suffix = 1;
  while (records.some(record => [record.id, record.slug, ...record.aliases].includes(id))) {
    id = preferred + "-" + suffix++;
  }
  return id;
}

export function integrateChristmasCatalog(input: RositaState): RositaState {
  if (input.christmasRevision === christmasRevision) return input;

  const previousCategories = input.categories.filter(category =>
    [category.id, category.slug, normalize(category.name)].some(value => retiredSeason.test(value)),
  );
  const previousIds = new Set(previousCategories.map(category => category.id));
  const previousProducts = input.products.filter(product => previousIds.has(product.category));
  const previousProductIds = new Set(previousProducts.map(product => product.id));
  const history = new Set([
    ...input.orders.flatMap(order => order.lines.map(line => line.productId)),
    ...input.sales.flatMap(sale => sale.lines.map(line => line.productId)),
    ...input.movements.map(movement => movement.productId),
  ]);
  const archived = previousProducts.filter(product => product.origin !== "seed" || history.has(product.id));
  const state: RositaState = {
    ...input,
    christmasRevision,
    categories: input.categories.filter(category => !previousIds.has(category.id)).map(category => ({
      ...category,
      aliases: category.aliases.filter(alias => !retiredSeason.test(alias)),
      imageKey: retiredImage(category.imageKey),
      imageProductId: previousProductIds.has(category.imageProductId) ? "" : category.imageProductId,
    })),
    subcategories: input.subcategories.filter(group => !previousIds.has(group.category)),
    products: input.products.filter(product => !previousProductIds.has(product.id)).map(product => ({
      ...product, imageKey: retiredImage(product.imageKey),
      description: product.id === "ROS-019" && product.imageKey === "illustration-cookies"
        ? product.description.replace(/ Fotografía pendiente\.$/, "")
        : product.description,
    })),
    inventory: { ...input.inventory },
  };
  for (const product of previousProducts) delete state.inventory[product.id];

  const existingCategory = state.categories.find(item => normalize(item.name) === "navidad");
  const category = existingCategory ?? {
    id: availableId(state.categories, "navidad"),
    slug: "navidad",
    aliases: [],
    name: "Navidad",
    description: "Panetón, chocolate, adornos y detalles para compartir en Navidad.",
    imageProductId: "",
    tone: "christmas",
    imageKey: "none",
    active: true,
    order: previousCategories[0]?.order ?? Math.max(-1, ...state.categories.map(item => item.order)) + 1,
  };
  if (!existingCategory) {
    category.slug = category.id;
    state.categories.push(category);
  }
  category.tone = "christmas";
  const unavailableProductIds = new Set(previousProductIds);
  state.products = state.products.map(product => {
    const retired = product.origin === "seed" && product.category === category.id &&
      normalize(product.brand) === "rosita" &&
      retiredChristmasProducts.some(item => item.id === product.id || "christmas-" + item.image === product.imageKey);
    if (!retired) return product;
    unavailableProductIds.add(product.id);
    return { ...product, active: false, archived: true };
  });
  if (unavailableProductIds.has(category.imageProductId)) category.imageProductId = "";

  function groupId(preferred: string, name: string, active = true) {
    const existing = state.subcategories.find(group =>
      group.category === category.id && normalize(group.name) === normalize(name),
    );
    if (existing) return existing.id;
    const id = availableId(state.subcategories, preferred);
    state.subcategories.push({
      id, slug: id, aliases: [], category: category.id, name,
      description: active ? name + " de Navidad." : "Productos retirados con registros históricos.",
      active, order: state.subcategories.length,
    });
    return id;
  }

  const groups = new Map([
    ["navidad-adornos", groupId("navidad-adornos", "Adornos")],
    ["navidad-chocolates", groupId("navidad-chocolates", "Chocolates para taza")],
    ["navidad-panetones", groupId("navidad-panetones", "Panetones")],
    ["navidad-arboles", groupId("navidad-arboles", "Árboles")],
    ["navidad-luces", groupId("navidad-luces", "Luces")],
  ]);
  if (archived.length) {
    const subcategory = groupId("temporadas-anteriores", "Temporadas anteriores", false);
    for (const product of archived) {
      state.products.push({
        ...product, category: category.id, subcategory, active: false, archived: true,
        imageKey: retiredImage(product.imageKey), imageNote: "",
      });
      state.inventory[product.id] = input.inventory[product.id];
    }
  }
  for (const seed of christmasProducts) {
    const brand = seed.brand;
    const imageKey = "christmas-" + seed.image;
    const identity = { ...seed, brand, category: category.id };
    if (state.products.some(item =>
      articleIdentity(item) === articleIdentity(identity) ||
      (item.origin === "seed" && item.category === category.id && (item.id === seed.id || item.imageKey === imageKey)),
    )) continue;
    let number = Number(seed.id.slice(4));
    let id = seed.id;
    while (state.products.some(item => item.id === id || item.code === id)) {
      id = "ROS-" + String(++number).padStart(3, "0");
    }
    let barcodeNumber = 81000 + number;
    while (state.products.some(item => item.barcode === demoBarcode(barcodeNumber))) barcodeNumber++;
    state.products.push({
      id, code: id, barcode: demoBarcode(barcodeNumber), category: category.id,
      subcategory: groups.get(seed.subcategory)!, name: seed.name, brand,
      presentation: seed.presentation,
      description: `${seed.name}. Imagen referencial del producto.`,
      imageKey, imageNote: "Imagen referencial de campaña.",
      active: true, lowStockThreshold: 3, origin: "seed", createdAt: null, updatedAt: null,
    });
    state.inventory[id] = { priceCents: seed.priceCents, stock: seed.stock };
  }
  if (unavailableProductIds.size) {
    const includesPrevious = (cart: RositaState["cart"]) => Object.keys(cart).some(id => unavailableProductIds.has(id));
    const keepCurrent = (cart: RositaState["cart"]) =>
      Object.fromEntries(Object.entries(cart).filter(([id]) => !unavailableProductIds.has(id)));
    if (includesPrevious(input.cart)) {
      state.cart = keepCurrent(input.cart);
      state.checkout = {
        ...input.checkout,
        step: Math.min(input.checkout.step, 1),
        quote: null,
        payment: { ...input.checkout.payment, confirmed: false },
        error: "Retiramos artículos que ya no están en el catálogo. Revisa el carrito.",
      };
    }
    state.cashDrafts = Object.fromEntries(Object.entries(input.cashDrafts).map(([id, draft]) => [
      id, includesPrevious(draft.cart) ? { ...draft, cart: keepCurrent(draft.cart), revision: draft.revision + 1 } : draft,
    ]));
  }
  return state;
}
