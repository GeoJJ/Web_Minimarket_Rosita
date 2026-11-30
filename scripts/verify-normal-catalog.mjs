import { createServer } from 'vite';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});
try{
 const load=p=>server.ssrLoadModule('/src/'+p);
 const {initialState,emptyCheckout}=await load('data/demo.ts');
 const {prepareQuote}=await load('lib/order-transaction.ts');
 const {rositaReducer}=await load('app/state/reducer.ts');
 const {integrateModelCatalog}=await load('lib/model-catalog-update.ts');
 const {integrateCatalogExpansion,integrateCatalogProductPhotos}=await load('lib/catalog-update.ts');
 const {catalogExpansion}=await load('data/catalog-expansion.ts');
 const {catalogProductPhotos}=await load('data/catalog-product-photos.ts');
 const {currentProducts}=await load('lib/catalog-state.ts');
 const {filterProducts}=await load('features/catalogo/catalog-logic.ts');
 const {readRositaState,writeRositaState}=await load('lib/storage.ts');
 const {stateSchema}=await load('lib/state-schema.ts');
 let legacy=structuredClone(initialState);legacy.modelCatalogRevision='rosita-four-glb-v1';
 const legacyId=p=>p.modelKey==='coca-cola-can'?'ROS-3D-COLA':p.modelKey==='nivea-aftershave'?'ROS-3D-NIVEA':p.modelKey==='sunsilk-shampoo'?'ROS-3D-SUNSILK':'ROS-3D-LAYS-'+p.modelKey.slice(5).toUpperCase();
 for(const p of legacy.products.filter(p=>p.modelKey)){
  const oldId=p.id;p.id=legacyId(p);p.code=p.id;delete p.featured;
  legacy.inventory[p.id]=legacy.inventory[oldId];delete legacy.inventory[oldId];
 }
 legacy.inventory['ROS-3D-COLA']={priceCents:987,stock:6};legacy.cart={'ROS-3D-COLA':2};
 legacy.cashDrafts[legacy.users.find(u=>u.role==='cashier').id]={token:'legacy-cash',revision:2,cart:{'ROS-3D-COLA':1}};
 legacy.sessionUserId=legacy.users.find(user=>user.role==='customer').id;
 legacy.checkout={...emptyCheckout(),token:'legacy-order',step:2,delivery:{mode:'pickup',recipient:'Cliente Prueba',phone:'999123456',address:'Tienda Rosita',zone:'pickup',reference:'',origin:structuredClone(legacy.storeLocation)},payment:{method:'cash',cashAmount:'1000'}};
 const quote=prepareQuote(legacy);assert(quote.quote,quote.error);legacy.checkout.quote=quote.quote;
 legacy=rositaReducer(legacy,{type:'order/confirm',id:'ROS-LEGACY-ORDER',token:'legacy-order',createdAt:'2026-11-01T22:00:00.000Z'});
 assert.equal(legacy.orders.length,1);assert.equal(legacy.orders[0].lines[0].productId,'ROS-3D-COLA');assert.equal(legacy.movements.length,1);
 legacy.cart={'ROS-3D-COLA':1};
 const before=structuredClone(legacy);const migrated=integrateModelCatalog(legacy);
 assert(stateSchema.safeParse(migrated).success);
 assert.deepEqual(legacy,before);
 assert.equal(migrated.products.length,initialState.products.length);
 for(const key of ['inventory','cart','orders','movements','checkout','sales','shifts','cashDrafts','tracking'])assert.deepEqual(migrated[key],before[key],key+' must retain canonical references');
 assert.equal(migrated.products.find(p=>p.id==='ROS-3D-COLA').code,'ROS-064');
 assert(migrated.products.every(p=>!p.code?.startsWith('ROS-3D')));
 assert.equal(integrateModelCatalog(migrated),migrated);
 let raw=JSON.stringify({version:9,data:before});const storage={getItem:()=>raw,setItem:(_k,v)=>raw=v};
 const loaded=readRositaState(storage);assert.equal(loaded.status,'migrated');assert(writeRositaState(loaded.data,storage).ok);assert.equal(readRositaState(storage).status,'loaded');assert.deepEqual(readRositaState(storage).data.inventory,before.inventory);
 const all=currentProducts(migrated);
 for(const entry of catalogProductPhotos){
  const product=all.find(record=>record.id===entry.id);
  assert.equal(product.brand,entry.brand);
  assert.match(product.imageSrc,/\/recortes\/.*\.webp$/);
  assert(!product.imageIsIllustration);
 }
 const oldPhotoState=structuredClone(initialState);
 const oldCable=oldPhotoState.products.find(record=>record.id==='ROS-021');
 const cableDetails=catalogProductPhotos.find(entry=>entry.id===oldCable.id);
 Object.assign(oldCable,{name:cableDetails.previousName,brand:cableDetails.previousBrand,presentation:cableDetails.previousPresentation,imageKey:cableDetails.previousImage});
 oldPhotoState.inventory[oldCable.id]={priceCents:1550,stock:4};
 oldPhotoState.cart[oldCable.id]=2;
 const updatedPhotos=integrateCatalogProductPhotos(oldPhotoState);
 assert.equal(updatedPhotos.products.find(record=>record.id===oldCable.id).brand,'Teros');
 assert.deepEqual(updatedPhotos.inventory,oldPhotoState.inventory);
 assert.deepEqual(updatedPhotos.cart,oldPhotoState.cart);
 assert.equal(integrateCatalogProductPhotos(updatedPhotos),updatedPhotos);
 for(const product of all){const routed=all.find(p=>p.id===product.publicId)||all.find(p=>p.code===product.publicId);assert.equal(routed?.id,product.id,'Every ordinary product URL must resolve to itself');}
 const catalog=filterProducts(all,new URLSearchParams());
 for(const key of ['coca-cola-can','nivea-aftershave','sunsilk-shampoo'])assert(catalog.slice(0,12).some(p=>p.modelKey===key),'Ordinary featured assortment includes '+key);
 assert(catalog.slice(0,12).some(p=>p.id==='ROS-002'));
 for(const name of ['Coca-Cola',"Lay's",'Nivea','Sunsilk'])assert(filterProducts(currentProducts(migrated),new URLSearchParams({q:name})).some(p=>p.modelKey||p.id==='ROS-002'));
 assert.equal(filterProducts(currentProducts(migrated),new URLSearchParams({q:'ROS-3D'})).length,0);
 const conflict=structuredClone(before);conflict.products.push({...conflict.products[0],id:'USER-ARTICLE',code:'ROS-064',barcode:'USER-ARTICLE'});conflict.inventory['USER-ARTICLE']={stock:2,priceCents:123};const result=integrateModelCatalog(conflict);assert.equal(result.products.find(p=>p.id==='USER-ARTICLE').code,'ROS-064');assert.notEqual(result.products.find(p=>p.modelKey==='coca-cola-can').code,'ROS-064');assert(stateSchema.safeParse(result).success);
 const preExpansion = structuredClone(initialState);
 delete preExpansion.catalogExpansionRevision;
 for (const item of catalogExpansion) delete preExpansion.inventory[item.code];
 preExpansion.products = preExpansion.products.filter(product => !product.imageKey.startsWith('expansion-'));
 preExpansion.subcategories = preExpansion.subcategories.filter(group => group.id !== 'vehiculos-juguete');
 preExpansion.products[0].code = catalogExpansion[0].code;
 preExpansion.inventory['ROS-001'] = { priceCents: 945, stock: 2 };
 preExpansion.cart = { 'ROS-001': 1 };
 raw = JSON.stringify({ version: 9, data: preExpansion });
 const expanded = readRositaState(storage);
 assert.equal(expanded.status, 'migrated');
 assert.deepEqual(expanded.data.cart, preExpansion.cart);
 assert.deepEqual(expanded.data.inventory['ROS-001'], preExpansion.inventory['ROS-001']);
 assert.equal(expanded.data.products.find(product => product.id === 'ROS-001').code, catalogExpansion[0].code);
 const added = currentProducts(expanded.data).filter(product => catalogExpansion.some(item => item.name === product.name));
 assert.equal(added.length, 12);
 assert.notEqual(added[0].code, catalogExpansion[0].code);
 for (const product of added) {
  const item = catalogExpansion.find(item => item.name === product.name);
  assert.equal(product.subcategory, item.subcategory);
  assert.equal(product.stock, item.stock);
  assert.equal(product.price, item.priceCents / 100);
  assert.match(product.barcode, /^\d{13}$/);
  assert.match(product.imageSrc, /\/recortes\/.*\.webp$/);
  await fs.access('public' + product.imageSrc);
 }
 assert.equal(integrateCatalogExpansion(expanded.data), expanded.data);
 assert(writeRositaState(expanded.data, storage).ok);
 assert.equal(readRositaState(storage).status, 'loaded');

 const shortCatalog = structuredClone(initialState);
 shortCatalog.catalogRevision = 'rosita-39-2026-v1';
 shortCatalog.products = shortCatalog.products.filter(product =>
  !product.imageKey.startsWith('catalog-') || product.imageKey === 'catalog-ROS-042');
 shortCatalog.inventory = Object.fromEntries(shortCatalog.products.map(product => [product.id, shortCatalog.inventory[product.id]]));
 const archived = shortCatalog.products.find(product => product.imageKey === 'catalog-ROS-042');
 Object.assign(archived, { name: 'Auriculares retirados', active: false, archived: true });
 const savedProduct = shortCatalog.products.find(product => product.id === 'ROS-001');
 savedProduct.code = 'ROS-043';
 shortCatalog.inventory[savedProduct.id] = { stock: 7, priceCents: 875 };
 shortCatalog.cart = { [savedProduct.id]: 1 };
 raw = JSON.stringify({ version: 9, data: shortCatalog });
 const repairedCatalog = readRositaState(storage);
 assert.equal(repairedCatalog.status, 'migrated');
 assert.deepEqual(repairedCatalog.data.cart, shortCatalog.cart);
 assert.deepEqual(repairedCatalog.data.inventory[savedProduct.id], shortCatalog.inventory[savedProduct.id]);
 assert.deepEqual(repairedCatalog.data.products.find(product => product.id === savedProduct.id), savedProduct);
 assert.deepEqual(repairedCatalog.data.products.find(product => product.id === archived.id), archived);
 const restoredSku = repairedCatalog.data.products.find(product => product.imageKey === 'catalog-ROS-043');
 assert.notEqual(restoredSku.code, savedProduct.code);
 assert.match(restoredSku.barcode, /^\d{13}$/);
 for (const category of repairedCatalog.data.categories.filter(category => category.active)) {
  assert(currentProducts(repairedCatalog.data).filter(product => product.category === category.id && product.active).length >= 10, category.id);
 }
 assert(writeRositaState(repairedCatalog.data, storage).ok);
 assert.equal(readRositaState(storage).status, 'loaded');
 const report={passed:['One shared 103-product catalog without query parameters','Four ordinary featured references within the first 12 cards','Normal name search; legacy code search unnecessary and no longer matches public codes','Legacy IDs kept as canonical foreign keys; inventory, cart, checkout, orders and cash drafts unchanged','Normal public numeric codes and idempotent persisted migration','Occupied commercial codes preserve the prior record','Twelve products with local images and shared inventory migrate into existing sessions'],first12:catalog.slice(0,12).map(p=>({id:p.id,code:p.code,name:p.name}))};
 await fs.writeFile('docs/normal-catalog-verification/data-results.json',JSON.stringify(report,null,2));console.log(report);
}finally{await server.close()}
