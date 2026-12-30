import {and,asc,eq,lt,ne,or,sql} from 'drizzle-orm';
import {drizzle} from 'drizzle-orm/sqlite-proxy';
import {itemDetails,printJobs} from './schema';
import type {Ticket} from '../lib/kitchen';import type {Size} from '../lib/sizes';
type Database={values:(sql:string,params:any[])=>any[][];prepare:(sql:string)=>any};
const connect=(db:Database)=>drizzle(async(text,params)=>({rows:db.values(text,params)}));
const statement=(db:Database,query:{toSQL():{sql:string;params:any[]}})=>{const {sql:text,params}=query.toSQL();return db.prepare(text).bind(...params)};
export const readDetails=(db:Database)=>connect(db).select().from(itemDetails);
export function detailStatement(db:Database,itemId:string,patch:{image?:string|null;kitchen?:boolean|null;sizes?:Size[]}){const updated=new Date().toISOString();return statement(db,connect(db).insert(itemDetails).values({itemId,...patch,updated}).onConflictDoUpdate({target:itemDetails.itemId,set:{...patch,updated}}))}
export function jobStatements(db:Database,orderId:string,tickets:Ticket[],at:string){return tickets.map(ticket=>statement(db,connect(db).insert(printJobs).values({id:crypto.randomUUID(),orderId,ticket,status:'PENDING',at,queued:at,updated:at})))}
export const pendingJobs=(db:Database)=>connect(db).select().from(printJobs).where(eq(printJobs.status,'PENDING')).orderBy(asc(printJobs.at),sql`rowid`).limit(50);
export function updateJob(db:Database,id:string,patch:Partial<typeof printJobs.$inferInsert>){return statement(db,connect(db).update(printJobs).set({...patch,updated:new Date().toISOString()}).where(eq(printJobs.id,id)))}
export const dismissPending=(db:Database)=>statement(db,connect(db).update(printJobs).set({status:'DISMISSED',updated:new Date().toISOString()}).where(eq(printJobs.status,'PENDING')));
export const forgetJobs=(db:Database,before:string)=>statement(db,connect(db).delete(printJobs).where(and(ne(printJobs.status,'PENDING'),lt(printJobs.at,before))));
/** Tickets someone has to look at. */
export async function troubledJobs(db:Database){return (await connect(db).select().from(printJobs).where(or(eq(printJobs.status,'FAILED'),and(eq(printJobs.status,'PENDING'),ne(printJobs.error,'')))).orderBy(asc(printJobs.at)).limit(30)).map(({id,ticket,status,error,at})=>({id,table:ticket.table,kind:ticket.kind,items:ticket.lines.map(l=>l.qty+' '+l.name).join(', '),status,error,at}))}
/** Changes whenever tickets or item pictures do, without touching the shop's revision. */
export const detailStamp=(db:Database)=>db.values('SELECT (SELECT max(updated) FROM print_jobs)||(SELECT count(*) FROM print_jobs),(SELECT max(updated) FROM item_details)',[])[0].join('|');
