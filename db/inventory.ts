import {and,asc,desc,eq,gte,inArray,lte,sql} from 'drizzle-orm';
import {drizzle} from 'drizzle-orm/sqlite-proxy';
import {inventoryTransactions as moves,products,productUnits,recipes,stockBalances,stockDocuments} from './schema';
import type {Inventory,Plan,Product} from '../lib/inventory';
/** `values` returns rows as arrays, which is what the Drizzle proxy driver expects. */
type Database={values:(sql:string,params:any[])=>any[][];prepare:(sql:string)=>any};
const connect=(db:Database)=>drizzle(async(text,params)=>({rows:db.values(text,params)}));
export async function readInventory(db:Database,reverseId?:string):Promise<Inventory>{
 const q=connect(db);
 const rows=await q.select().from(products),units=await q.select().from(productUnits).orderBy(asc(productUnits.factor)),lines=await q.select().from(recipes),balances=await q.select().from(stockBalances);
 const counts=await q.select({type:stockDocuments.type,n:sql<number>`count(*)`}).from(stockDocuments).groupBy(stockDocuments.type);
 // A balance row appears with the first movement, so it also means "has history".
 const map=new Map<string,Product>(rows.map(p=>[p.id,{...p,units:[],recipe:[],onHand:0,locked:false}]));
 for(const u of units)map.get(u.productId)!.units.push({name:u.name,factor:u.factor});
 for(const b of balances)Object.assign(map.get(b.productId)!,{onHand:b.qty,locked:true});
 for(const l of lines){map.get(l.dishId)!.recipe.push({ingredientId:l.ingredientId,qty:l.qty});map.get(l.ingredientId)!.locked=true}
 const inventory:Inventory={products:map,documentCounts:Object.fromEntries(counts.map(c=>[c.type,c.n]))};
 if(reverseId!==undefined){
  const [document]=await q.select().from(stockDocuments).where(eq(stockDocuments.id,reverseId));
  inventory.reversing=document?{document,movements:await q.select().from(moves).where(eq(moves.documentId,reverseId)),reversed:(await q.select({id:stockDocuments.id}).from(stockDocuments).where(eq(stockDocuments.reversesId,reverseId))).length>0}:null;
 }
 return inventory;
}
/** Statements for the transaction that also saves the shop data. */
export function planStatements(db:Database,plan:Plan){
 const q=connect(db),out:any[]=[],add=(query:{toSQL():{sql:string;params:any[]}})=>{const {sql:text,params}=query.toSQL();out.push(db.prepare(text).bind(...params))};
 for(const p of plan.products){const {id,...rest}=p;add(q.insert(products).values(p).onConflictDoUpdate({target:products.id,set:rest}))}
 for(const u of plan.units){add(q.delete(productUnits).where(eq(productUnits.productId,u.productId)));if(u.units.length)add(q.insert(productUnits).values(u.units.map(x=>({productId:u.productId,...x}))))}
 for(const r of plan.recipes){add(q.delete(recipes).where(eq(recipes.dishId,r.dishId)));if(r.recipe.length)add(q.insert(recipes).values(r.recipe.map(x=>({dishId:r.dishId,...x}))))}
 for(const d of plan.documents)add(q.insert(stockDocuments).values(d));
 for(const m of plan.movements){add(q.insert(moves).values(m));add(q.insert(stockBalances).values({productId:m.productId,qty:m.qty}).onConflictDoUpdate({target:stockBalances.productId,set:{qty:sql`${stockBalances.qty} + excluded.qty`}}))}
 return out;
}
export async function stockReport(db:Database,from:string,to:string){
 const inside=sql`${moves.day} >= ${from}`,total=(type:string,sign=1)=>sql<number>`coalesce(sum(case when ${inside} and ${moves.type} = ${type} then ${moves.qty} * ${sign} else 0 end), 0)`;
 return connect(db).select({productId:moves.productId,
  opening:sql<number>`coalesce(sum(case when ${moves.day} < ${from} then ${moves.qty} else 0 end), 0)`,
  purchased:total('PURCHASE'),purchaseAmount:sql<number>`coalesce(sum(case when ${inside} and ${moves.type} = 'PURCHASE' then ${moves.amount} else 0 end), 0)`,
  sold:total('SALE',-1),wasted:total('WASTE',-1),counted:total('COUNT'),closing:sql<number>`coalesce(sum(${moves.qty}), 0)`,
 }).from(moves).where(lte(moves.day,to)).groupBy(moves.productId);
}
export async function stockDocumentList(db:Database,from:string,to:string){
 const q=connect(db),documents=await q.select().from(stockDocuments).where(and(gte(stockDocuments.day,from),lte(stockDocuments.day,to))).orderBy(desc(stockDocuments.at)).limit(500);
 if(!documents.length)return {documents,lines:[],reversals:[],originals:[]};
 const ids=documents.map(d=>d.id),sources=documents.flatMap(d=>d.reversesId?[d.reversesId]:[]);
 return {documents,lines:await q.select().from(moves).where(inArray(moves.documentId,ids)),
  reversals:(await q.select({id:stockDocuments.reversesId}).from(stockDocuments).where(inArray(stockDocuments.reversesId,ids))).map(r=>r.id),
  originals:sources.length?await q.select({id:stockDocuments.id,code:stockDocuments.code}).from(stockDocuments).where(inArray(stockDocuments.id,sources)):[]};
}
