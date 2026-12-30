import {eq} from 'drizzle-orm';
import {drizzle} from 'drizzle-orm/sqlite-proxy';
import {tableQr} from './schema';
type Database={values:(sql:string,params:any[])=>any[][];prepare:(sql:string)=>any};
const connect=(db:Database)=>drizzle(async(text,params)=>({rows:db.values(text,params)}));
export async function tableTokens(db:Database):Promise<Record<string,string>>{return Object.fromEntries((await connect(db).select().from(tableQr)).map(r=>[r.tableId,r.token]))}
export async function tableByToken(db:Database,token:string){const [row]=await connect(db).select().from(tableQr).where(eq(tableQr.token,token));return row?.tableId??null}
/** Statements that give each table a new code; its old one stops working. */
export function tokenStatements(db:Database,tableIds:string[],at:string){
 const q=connect(db);return tableIds.map(tableId=>{const token=crypto.randomUUID().replaceAll('-','').slice(0,20),{sql,params}=q.insert(tableQr).values({tableId,token,at}).onConflictDoUpdate({target:tableQr.tableId,set:{token,at}}).toSQL();return db.prepare(sql).bind(...params)});
}
