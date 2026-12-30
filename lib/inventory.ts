import {can} from './permissions.ts';
import {canonicalBarcode,isEan13,nextInternalBarcode} from './barcode.ts';
import {money,str,type Order,type State,type User} from './domain.ts';
export type Kind='RETAIL'|'RAW_MATERIAL'|'DISH';
export type Unit={name:string;factor:number};
export type RecipeLine={ingredientId:string;qty:number};
export type ProductRow={id:string;kind:Kind;name:string|null;baseUnit:string;barcode:string|null;minStock:number;active:boolean};
export type Product=ProductRow&{units:Unit[];recipe:RecipeLine[];onHand:number;locked:boolean};
export type Movement={id:string;productId:string;type:'PURCHASE'|'SALE'|'WASTE'|'COUNT';qty:number;amount:number|null;entered:string;documentId:string|null;orderId:string|null;day:string;at:string;byUserId:string};
export type StockDocument={id:string;code:string;type:'PURCHASE'|'WASTE'|'COUNT'|'REVERSAL';day:string;note:string;total:number;expenseId:string|null;reversesId:string|null;at:string;by:string;byUserId:string};
export type Inventory={products:Map<string,Product>;documentCounts:Record<string,number>;reversing?:{document:StockDocument;movements:Movement[];reversed:boolean}|null};
/** Everything one action changes in the inventory tables; saved in the same transaction as the shop data. */
export type Plan={products:ProductRow[];units:{productId:string;units:Unit[]}[];recipes:{dishId:string;recipe:RecipeLine[]}[];documents:StockDocument[];movements:Movement[]};
export const emptyPlan=():Plan=>({products:[],units:[],recipes:[],documents:[],movements:[]});
export const STOCK_ACTIONS=['product','barcode','stockPurchase','stockWaste','stockCount','stockReverse'];
export const vnDay=(at:string)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(at));
const MAX=1_000_000_000,PREFIX={PURCHASE:'PN',WASTE:'XH',COUNT:'KK',REVERSAL:'DP'};
const whole=(n:any,min=0)=>{if(!Number.isSafeInteger(n)||n<min||n>MAX)throw Error('Số lượng không hợp lệ');return n as number};
export const isDay=(day:any)=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&!Number.isNaN(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day;
function unitsOf(input:any,baseUnit:string):Unit[]{
 if(input===undefined)return [];if(!Array.isArray(input)||input.length>10)throw Error('Đơn vị quy đổi không hợp lệ');
 const seen=new Set([baseUnit.toLowerCase()]);
 return input.map(u=>{const name=str(u.name,20),factor=whole(u.factor,1);if(!name)throw Error('Nhập tên đơn vị quy đổi');if(seen.has(name.toLowerCase()))throw Error('Đơn vị '+name+' bị trùng');seen.add(name.toLowerCase());return {name,factor}});
}
function baseUnitOf(input:any){const unit=str(input,20);if(!unit)throw Error('Chọn đơn vị gốc');return unit}
const same=(a:string,b:string)=>a.trim().toLocaleLowerCase('vi')===b.trim().toLocaleLowerCase('vi');
/** Converts what the user typed (1.5 kg) to whole base units (1500 g). */
export function toBase(product:Product,unitName:any,qty:any,min=0){
 const factor=unitName===product.baseUnit?1:product.units.find(u=>u.name===unitName)?.factor;if(!factor)throw Error('Đơn vị không hợp lệ');
 if(typeof qty!=='number'||!Number.isFinite(qty))throw Error('Số lượng không hợp lệ');
 const base=qty*factor,rounded=Math.round(base);if(Math.abs(base-rounded)>1e-6)throw Error('Số lượng lẻ hơn 1 '+product.baseUnit);
 return whole(rounded,min);
}
function stockLines(inv:Inventory,input:any,min:number){
 if(!Array.isArray(input)||!input.length||input.length>200)throw Error('Phiếu chưa có hàng');
 return input.map(line=>{const product=inv.products.get(line.productId);if(!product||product.kind==='DISH')throw Error('Hàng không có trong kho');return {line,product,qty:toBase(product,line.unit,line.qty,min),entered:String(line.qty).replace('.',',')+' '+line.unit}});
}

/** undefined keeps the current code, 'auto' makes an in-store one, '' removes it. */
function barcodeOf(inv:Inventory,id:string,input:any){
 const current=inv.products.get(id)?.barcode??null;if(input===undefined||input===null)return current;
 if(input==='auto')return current??nextInternalBarcode([...inv.products.values()].map(p=>p.barcode));
 const code=canonicalBarcode(str(input,40));if(!code)return null;
 if(!/^[0-9A-Za-z-]{4,32}$/.test(code))throw Error('Mã vạch chỉ gồm chữ và số, từ 4 đến 32 ký tự');
 if(/^\d{13}$/.test(code)&&!isEan13(code))throw Error('Mã vạch '+code+' sai số kiểm tra. Hãy quét lại');
 if([...inv.products.values()].some(p=>p.id!==id&&p.barcode===code))throw Error('Mã vạch này đã gán cho mặt hàng khác');
 return code;
}
/** Stock settings sent together with a menu item. */
function planMenuItem(plan:Plan,inv:Inventory,itemId:string,input:any){
 const old=inv.products.get(itemId);if(old?.kind==='RAW_MATERIAL')throw Error('Mã món trùng với nguyên liệu');
 const kind=input.kind;if(kind!=='DISH'&&kind!=='RETAIL')throw Error('Chọn loại món');
 const baseUnit=kind==='DISH'?'phần':baseUnitOf(input.baseUnit);
 if(old?.locked&&(old.kind!==kind||old.baseUnit!==baseUnit))throw Error('Hàng đã có nhập, bán hoặc nằm trong công thức nên không đổi được loại và đơn vị gốc');
 plan.products.push({id:itemId,kind,name:null,baseUnit,barcode:kind==='DISH'?null:barcodeOf(inv,itemId,input.barcode),minStock:kind==='DISH'?0:whole(input.minStock??0),active:true});
 plan.units.push({productId:itemId,units:kind==='DISH'?[]:unitsOf(input.units,baseUnit)});
 const recipe=kind==='DISH'?input.recipe??[]:[];if(!Array.isArray(recipe)||recipe.length>50)throw Error('Công thức không hợp lệ');
 const seen=new Set<string>();
 plan.recipes.push({dishId:itemId,recipe:recipe.map((r:any)=>{const p=inv.products.get(r.ingredientId);if(!p||p.kind==='DISH'||p.id===itemId)throw Error('Nguyên liệu trong công thức không hợp lệ');if(seen.has(p.id))throw Error('Nguyên liệu bị trùng trong công thức');seen.add(p.id);return {ingredientId:p.id,qty:whole(r.qty,1)}})});
}
export function planItemStock(inv:Inventory,itemId:string,input:any){const plan=emptyPlan();planMenuItem(plan,inv,itemId,input);return plan}

/** Goods leaving stock for an order. Topping recipes count once per portion. */
export function orderUsage(inv:Inventory,order:Order){
 const used=new Map<string,number>(),take=(id:string,qty:number)=>used.set(id,(used.get(id)||0)+qty);
 const consume=(itemId:string,portions:number,share=100)=>{const p=inv.products.get(itemId);if(!p)return;if(p.kind==='RETAIL')take(p.id,portions);else if(p.kind==='DISH')for(const r of p.recipe)take(r.ingredientId,Math.round(r.qty*portions*share/100))};
 for(const l of order.lines){consume(l.itemId,l.qty,l.portion);for(const t of l.toppings)consume(t.id,l.qty)}
 return used;
}
export function planSale(inv:Inventory,order:Order,u:User,now:string){
 const plan=emptyPlan();for(const [productId,qty]of orderUsage(inv,order))plan.movements.push({id:crypto.randomUUID(),productId,type:'SALE',qty:-qty,amount:null,entered:'',documentId:null,orderId:order.id,day:vnDay(now),at:now,byUserId:u.id});
 return plan;
}
/** Portions that can still be made; items without stock settings are not listed. */
export function available(inv:Inventory){
 const result:Record<string,number>={};
 for(const p of inv.products.values()){
  if(p.kind==='RETAIL')result[p.id]=Math.max(0,p.onHand);
  else if(p.kind==='DISH'&&p.recipe.length)result[p.id]=Math.max(0,Math.min(...p.recipe.map(r=>Math.floor((inv.products.get(r.ingredientId)?.onHand||0)/r.qty))));
 }
 return result;
}

/** Handles STOCK_ACTIONS. Also adds the cash-book entry, audit record and request id to the shop state. */
export function applyStock(s:State,inv:Inventory,a:any,u:User,now=new Date().toISOString()):Plan{
 const plan=emptyPlan(),need=(...keys:any[])=>{if(!keys.some(k=>can(u,k)))throw Error('Bạn chưa được cấp quyền thực hiện thao tác này')},requestId=str(a.id),today=vnDay(now);
 const day=()=>{if(!isDay(a.day)||a.day>today)throw Error('Ngày ghi phiếu không hợp lệ');return a.day as string};
 const document=(type:StockDocument['type'],on:string,note:string,extra:Partial<StockDocument>={})=>{const d:StockDocument={id:crypto.randomUUID(),code:PREFIX[type]+String((inv.documentCounts[type]||0)+1).padStart(6,'0'),type,day:on,note,total:0,expenseId:null,reversesId:null,at:now,by:u.name,byUserId:u.id,...extra};plan.documents.push(d);return d};
 const move=(d:StockDocument,productId:string,type:Movement['type'],qty:number,entered:string,amount:number|null=null)=>plan.movements.push({id:crypto.randomUUID(),productId,type,qty,amount,entered,documentId:d.id,orderId:null,day:d.day,at:now,byUserId:u.id});
 const cash=(direction:'in'|'out',amount:number,category:string,note:string,method:string,on:string)=>{const id=crypto.randomUUID();s.expenses.push({id,amount,direction,category,note:note.slice(0,200),method,at:on===today?now:new Date(on+'T12:00:00+07:00').toISOString(),by:u.name});return id};
 switch(a.type){
 case 'product':{
  need('receiveStock','manageMenu');const x=a.product||{},id=str(x.id||crypto.randomUUID()),old=inv.products.get(id),name=str(x.name),baseUnit=baseUnitOf(x.baseUnit);
  if(!name)throw Error('Nhập tên nguyên liệu');if(old?old.kind!=='RAW_MATERIAL':s.items.some(i=>i.id===id))throw Error('Đây là món trên thực đơn, hãy sửa tại Thực đơn');
  if([...inv.products.values()].some(p=>p.kind==='RAW_MATERIAL'&&p.id!==id&&same(p.name||'',name)))throw Error('Nguyên liệu này đã có');
  if(old?.locked&&old.baseUnit!==baseUnit)throw Error('Nguyên liệu đã có nhập, bán hoặc nằm trong công thức nên không đổi được đơn vị gốc');
  plan.products.push({id,kind:'RAW_MATERIAL',name,baseUnit,barcode:old?.barcode??null,minStock:whole(x.minStock??0),active:x.active!==false});plan.units.push({productId:id,units:unitsOf(x.units,baseUnit)});break}
 case 'barcode':{
  need('manageMenu');const p=inv.products.get(a.itemId);if(!p||p.kind!=='RETAIL')throw Error('Chỉ hàng bán lẻ mới gán được mã vạch');
  plan.products.push({id:p.id,kind:p.kind,name:null,baseUnit:p.baseUnit,barcode:barcodeOf(inv,p.id,a.barcode),minStock:p.minStock,active:p.active});break}
 case 'stockPurchase':{
  need('receiveStock');const lines=stockLines(inv,a.lines,1).map(l=>({...l,amount:money(l.line.amount??0)})),total=money(lines.reduce((v,l)=>v+l.amount,0)),on=day(),note=str(a.note||''),d=document('PURCHASE',on,note,{total});
  if(a.recordExpense&&total){need('recordExpense');if(!['cash','bank'].includes(a.method))throw Error('Hình thức không hợp lệ');d.expenseId=cash('out',total,'Đi chợ / Thực phẩm','Nhập hàng '+d.code+(note?' · '+note:''),a.method,on)}
  for(const l of lines)move(d,l.product.id,'PURCHASE',l.qty,l.entered,l.amount);break}
 case 'stockWaste':{
  need('adjustStock');const note=str(a.note||'');if(!note)throw Error('Nhập lý do xuất hủy');const lines=stockLines(inv,a.lines,1),d=document('WASTE',day(),note);for(const l of lines)move(d,l.product.id,'WASTE',-l.qty,l.entered);break}
 case 'stockCount':{
  need('adjustStock');const lines=stockLines(inv,a.lines,0),d=document('COUNT',today,str(a.note||'')),seen=new Set<string>();
  for(const l of lines){if(seen.has(l.product.id))throw Error('Một mặt hàng bị đếm hai lần');seen.add(l.product.id);if(l.line.expected!==l.product.onHand)throw Error('Tồn kho vừa thay đổi trong lúc đếm. Hãy kiểm tra lại số tồn rồi lưu lại');move(d,l.product.id,'COUNT',l.qty-l.product.onHand,l.entered)}break}
 case 'stockReverse':{
  const target=inv.reversing;if(!target||target.document.type==='REVERSAL')throw Error('Không tìm thấy phiếu cần đảo');const o=target.document;need(o.type==='PURCHASE'?'receiveStock':'adjustStock');if(target.reversed)throw Error('Phiếu '+o.code+' đã được đảo');
  const d=document('REVERSAL',today,'Đảo phiếu '+o.code,{total:-o.total,reversesId:o.id}),expense=o.expenseId?s.expenses.find(e=>e.id===o.expenseId):null;
  if(expense)d.expenseId=cash('in',expense.amount,'Khoản khác','Đảo phiếu nhập '+o.code,expense.method,today);
  for(const m of target.movements)move(d,m.productId,m.type,-m.qty,m.entered,m.amount===null?null:-m.amount);break}
 default:throw Error('Thao tác không hỗ trợ');
 }
 s.audit.push({id:requestId,at:now,by:u.name,type:a.type});s.requests.push(requestId);return plan;
}
/** What the browser receives: every menu item and raw material, with names filled in. */
export function productList(inv:Inventory,s:State){
 const view=(p:Product,name:string,category:string,active:boolean)=>({id:p.id,name,kind:p.kind,category,baseUnit:p.baseUnit,minStock:p.minStock,active,units:p.units,recipe:p.recipe,onHand:p.onHand,locked:p.locked,barcode:p.barcode});
 return [...s.items.map(i=>view(inv.products.get(i.id)||{id:i.id,kind:'DISH',name:null,baseUnit:'phần',barcode:null,minStock:0,active:true,units:[],recipe:[],onHand:0,locked:false},i.name,i.category,i.active)),...[...inv.products.values()].filter(p=>p.kind==='RAW_MATERIAL').map(p=>view(p,p.name||'','Nguyên liệu',p.active))];
}
