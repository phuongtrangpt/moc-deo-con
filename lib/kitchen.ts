import type {Line,Order} from './domain';
export type TicketLine={qty:number;name:string;toppings:string[];note:string;table?:string};
export type Ticket={kind:'ORDER'|'CANCEL'|'CHANGE'|'TEST';/** The table has ordered before. */more?:boolean;table:string;code:string;at:string;by:string;lines:TicketLine[]};
export type Kitchen={on:boolean;host:string;port:number;paper:58|80};
const names=(l:Line)=>l.toppings.map(t=>t.name);
export const sentNow=(l:Line)=>({qty:l.qty,note:l.note,toppings:names(l)});
/**
 * What the kitchen must be told after an order changed. Each line remembers what was sent, so only the difference
 * prints, even when two devices take turns on one order. Marks the lines of `after` as sent.
 */
export function kitchenTickets(before:Order|undefined,after:Order,cooks:(itemId:string)=>boolean,by:string,at:string):Ticket[]{
 const add:TicketLine[]=[],cancel:TicketLine[]=[],change:TicketLine[]=[];
 const shared=(after.tables?.length||0)>0,tables=new Map(shared?[...(after.tables||[]).map(t=>[t.id,t.name] as const)]:[]);
 const where=(l:Line)=>l.tableId&&tables.has(l.tableId)?{table:tables.get(l.tableId)}:{};
 const was=(l:Line,qty=l.sent!.qty)=>({qty,name:l.name,toppings:l.sent!.toppings,note:l.sent!.note,...where(l)});
 if(after.status==='cancelled'){for(const l of after.lines)if(l.sent?.qty&&cooks(l.itemId))cancel.push(was(l))}
 else if(after.status==='open'){
  for(const l of after.lines){
   if(cooks(l.itemId)){
    const sent=l.sent,line=(qty:number)=>({qty,name:l.name,toppings:names(l),note:l.note,...where(l)});
    if(!sent)add.push(line(l.qty));
    else{
     if(l.qty>sent.qty)add.push(line(l.qty-sent.qty));
     if(l.qty<sent.qty)cancel.push(was(l,sent.qty-l.qty));
     const kept=Math.min(l.qty,sent.qty);if(kept&&(sent.note!==l.note||sent.toppings.join('\n')!==names(l).join('\n')))change.push(line(kept));
    }
   }
   l.sent=sentNow(l);
  }
  const ids=new Set(after.lines.map(l=>l.id));for(const l of before?.lines||[])if(l.sent?.qty&&!ids.has(l.id)&&cooks(l.itemId))cancel.push(was(l));
 }
 const head={table:after.tableName||after.type,code:after.code,at,by},more=!!before?.lines.some(l=>l.sent&&cooks(l.itemId)),out:Ticket[]=[];
 if(cancel.length)out.push({kind:'CANCEL',...head,lines:cancel});
 if(change.length)out.push({kind:'CHANGE',...head,lines:change});
 if(add.length)out.push({kind:'ORDER',more,...head,lines:add});
 return out;
}
/** Printers live on the shop's own network; nothing else may be contacted. */
export function kitchenSettings(input:any):Kitchen{
 const host=String(input?.host||'').trim(),port=Number(input?.port||9100),on=input?.on===true;
 if(host&&!/^(10(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2}|127\.0\.0\.1)$/.test(host)||host.split('.').some(n=>Number(n)>255))throw Error('Địa chỉ máy in phải là IP trong mạng của quán, ví dụ 192.168.1.200');
 if(on&&!host)throw Error('Nhập địa chỉ IP của máy in bếp');
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('Cổng máy in không hợp lệ');
 return {on,host,port,paper:Number(input?.paper)===58?58:80};
}
