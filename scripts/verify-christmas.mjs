import assert from "node:assert/strict";
import { createServer } from "vite";

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom" });
try {
  const load = path => server.ssrLoadModule("/src/" + path);
  const { initialState } = await load("data/demo.ts");
  const { christmasProducts, retiredChristmasProducts } = await load("data/christmas-catalog.ts");
  const { integrateChristmasCatalog } = await load("lib/christmas-catalog-update.ts");
  const { stateSchema } = await load("lib/state-schema.ts");
  const { readRositaState, writeRositaState, STATE_KEY } = await load("lib/storage.ts");
  const { currentProducts } = await load("lib/catalog-state.ts");
  const { rositaReducer } = await load("app/state/reducer.ts");
  const { priceCashDraft } = await load("lib/operations.ts");
  const { demoBarcode } = await load("lib/operations-init.ts");
  const currentChristmas = state => currentProducts(state).filter(p => p.category === "navidad" && p.active);
  assert.equal(currentChristmas(initialState).length, christmasProducts.length);
  assert(stateSchema.safeParse(initialState).success);

  let old = structuredClone(initialState);
  old.christmasRevision = "christmas-catalog-v3";
  for (const { id, name, image } of retiredChristmasProducts) {
    old.products.push({
      ...old.products[0], id, code: id, name, brand: "Rosita", category: "navidad",
      subcategory: "navidad-adornos", imageKey: "christmas-" + image,
      barcode: demoBarcode(81000 + Number(id.slice(4))),
    });
    old.inventory[id] = { stock: 3, priceCents: 2000 };
  }
  old.categories.push({ ...old.categories.find(c => c.id === "navidad"), id: "halloween", slug: "halloween", name: "Halloween", tone: "toys" });
  old.subcategories.push({ ...old.subcategories[0], id: "halloween-accesorios", slug: "halloween-accesorios", category: "halloween", name: "Accesorios", aliases: [] });
  for (const [id, image] of [["ROS-076", "pumpkin"], ["ROS-077", "candy"]]) {
    old.products.push({
      ...old.products[0], id, code: id, barcode: demoBarcode(81000 + Number(id.slice(4))),
      name: image, category: "halloween", subcategory: "halloween-accesorios", imageKey: "halloween-" + image,
    });
    old.inventory[id] = { stock: 12, priceCents: 950 };
  }
  old.cart = { "ROS-076": 2, "ROS-080": 1, "ROS-001": 1 };
  const actor = old.users.find(user => user.role === "cashier");
  const at = new Date().toISOString();
  old.sessionUserId = actor.id;
  old = rositaReducer(old, { type: "shift/open", id: "SEASON-SHIFT", initialCents: 0, operationId: "season-shift", at });
  old = rositaReducer(old, { type: "cash/cart", kind: "add", id: "ROS-076", quantity: 2, token: "season-cash" });
  const quote = priceCashDraft(old);
  assert.equal(quote.lines[0].quantity, 2);
  old = rositaReducer(old, { type: "cash/confirm", id: "SEASON-SALE", token: quote.token, fingerprint: quote.fingerprint, payment: "cash", cashTenderCents: 5000, operationId: "season-sale", at });
  assert(old.adminResult.ok, old.adminResult.error);
  old = rositaReducer(old, { type: "cash/cart", kind: "add", id: "ROS-077", quantity: 1, token: "next-sale" });
  old.categories.find(c => c.id === "halloween").active = false;

  const storage = {
    value: JSON.stringify({ version: 9, data: old }),
    getItem(key) { return key === STATE_KEY ? this.value : null; },
    setItem(key, value) { if (key === STATE_KEY) this.value = value; },
  };
  const result = readRositaState(storage);
  const state = result.data;
  assert.equal(result.status, "migrated", result.notice);
  assert(!state.categories.some(c => c.id === "halloween"));
  assert(!state.subcategories.some(c => c.category === "halloween"));
  assert(!state.products.some(p => p.id === "ROS-077"));
  assert(!state.inventory["ROS-077"]);
  const archived = state.products.find(p => p.id === "ROS-076");
  assert.equal(archived.archived, true);
  assert.equal(archived.imageKey, "none");
  assert.equal(currentChristmas(state).length, christmasProducts.length);
  for (const { id } of retiredChristmasProducts) assert.equal(state.products.find(p => p.id === id).archived, true);
  assert.deepEqual(state.sales, old.sales);
  assert.deepEqual(state.movements, old.movements);
  assert.deepEqual(state.inventory["ROS-076"], old.inventory["ROS-076"]);
  assert.deepEqual(state.inventory["ROS-080"], old.inventory["ROS-080"]);
  assert.deepEqual(state.cart, { "ROS-001": 1 });
  assert.deepEqual(state.cashDrafts[actor.id].cart, {});
  assert(stateSchema.safeParse(state).success);
  assert.equal(integrateChristmasCatalog(state), state);
  assert(writeRositaState(state, storage).ok);
  const again = readRositaState(storage);
  assert.equal(again.status, "loaded", again.notice);
  assert.deepEqual(again.data.products, state.products);
  console.log("PASS Christmas products and persisted campaign replacement, clean carts, and preserved sales history.");
} finally {
  await server.close();
}
