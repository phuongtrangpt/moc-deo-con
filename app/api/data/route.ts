import {normalizePermissions} from '../../../lib/permissions';import {loginName} from '../../../lib/username';
import {STOCK_ACTIONS,applyStock,available,isDay,planItemStock,planSale,productList,type Inventory,type Plan} from '../../../lib/inventory';
import {readInventory,planStatements,stockDocumentList,stockReport} from '../../../db/inventory';
import {tableByToken,tableTokens,tokenStatements} from '../../../db/tables';
import {detailStamp,detailStatement,dismissPending,jobStatements,readDetails,troubledJobs,updateJob} from '../../../db/details';
import {kitchenTickets} from '../../../lib/kitchen';
import {kitchenPrinter} from '../../../local/kitchen-printer';
import {dropImage,storeImage} from '../../../local/item-images';
export {IMAGE_LIMIT,serveImage} from '../../../local/item-images';
import {can,counterUser} from '../../../lib/permissions';
import {VERSION} from '../../../lib/version';import {ICON,isIcon} from '../../../lib/food-icons';import {cleanSizes,type Size} from '../../../lib/sizes';
import {env} from 'cloudflare:workers';
import {initial,defaultTables,apply,orderAt,visible,type State,type User} from '../../../lib/domain';
const json=(x:any,status=200,headers:any={})=>Response.json(x,{status,headers:{'Cache-Control':'no-store',...headers}});
const collections=['tables','items','customers','orders','payments','expenses','users','audit','requests','closings'] as const;
async function read(){
 const result=await env.DB!.prepare('SELECT id,revision,data FROM store ORDER BY rowid').all<any>();const records=new Map<string,string>();let rev=-1,s=initial(),tablesInitialized=false;s.tables=[];
 for(const row of result.results){records.set(row.id,row.data);if(row.id==='shop'){rev=row.revision;const meta=JSON.parse(row.data);s.settings=meta.settings;s.sequence=meta.sequence;tablesInitialized=meta.tablesInitialized===true;if(Array.isArray(meta.orders))s=meta}else{const name=row.id.split(':')[0] as typeof collections[number];if(collections.includes(name))(s[name] as any[]).push(JSON.parse(row.data))}}
 for(const u of s.users)if(!u.permissions)u.permissions=normalizePermissions({editPrice:!!s.settings.allowStaffPrice});
 s.tables??=[];if(!tablesInitialized&&!s.tables.length)s.tables=defaultTables();
 return {rev,s,records};
}
async function save(s:State,rev:number,records:Map<string,string>,plan?:Plan,extra:any[]=[]){
 const token=crypto.randomUUID();const meta=JSON.stringify({settings:s.settings,sequence:s.sequence,tablesInitialized:true,writeToken:token});
 const header=rev<0?env.DB!.prepare('INSERT OR IGNORE INTO store(id,revision,data) VALUES(?,0,?)').bind('shop',meta):env.DB!.prepare('UPDATE store SET data=?,revision=revision+1 WHERE id=? AND revision=?').bind(meta,'shop',rev);
 const queries=[header],keys=new Set(['shop']);
 for(const name of collections)for(const x of s[name] as any[]){if(name==='audit'&&!x.id)x.id=crypto.randomUUID();const key=name+':'+(typeof x==='string'?x:x.id),value=JSON.stringify(x);keys.add(key);if(records.get(key)!==value)queries.push(env.DB!.prepare("INSERT INTO store(id,revision,data) SELECT ?,0,? WHERE EXISTS(SELECT 1 FROM store WHERE id='shop' AND json_extract(data,'$.writeToken')=?) ON CONFLICT(id) DO UPDATE SET data=excluded.data").bind(key,value,token))}
 for(const key of records.keys())if(!keys.has(key))queries.push(env.DB!.prepare("DELETE FROM store WHERE id=? AND EXISTS(SELECT 1 FROM store WHERE id='shop' AND json_extract(data,'$.writeToken')=?)").bind(key,token));
 if(plan)queries.push(...planStatements(env.DB,plan));queries.push(...extra);
 const result=await env.DB!.batch(queries);return !!result[0].meta.changes;
}
/** Reads only what is needed to see whether a screen is out of date. */
const stampOf=(rev:number,req:Request)=>[VERSION,rev,detailStamp(env.DB),atCounter(req)?1:0].join('~');
async function view(s:State,u:User,req:Request){
 const inv=await readInventory(env.DB),details=await readDetails(env.DB);
 return {...visible(s,u),cashier:mayTakeMoney(req,u),atCounter:atCounter(req),kitchen:!!s.settings.kitchen?.on,printJobs:can(u,'sell')?await troubledJobs(env.DB):[],sizes:sizesOf(details),images:Object.fromEntries(details.flatMap(d=>d.image?[[d.itemId,d.image]]:[])),...(can(u,'manageMenu')?{cooks:Object.fromEntries(s.items.map(i=>[i.id,cooksOf(inv,details)(i.id)]))}:{}),available:can(u,'sell')?available(inv):{},barcodes:Object.fromEntries([...inv.products.values()].flatMap(p=>p.barcode?[[p.barcode,p.id]]:[])),retail:[...inv.products.values()].filter(p=>p.kind==='RETAIL').map(p=>p.id),...(can(u,'viewStock')||can(u,'manageMenu')?{inventory:{products:productList(inv,s)}}:{}),...(can(u,'manageTables')?{tableQr:await tableTokens(env.DB)}:{})};
}
async function stockView(url:URL,s:State,u:User){
 if(!can(u,'viewStock'))return json({error:'Bạn chưa được cấp quyền xem kho'},403);
 const from=url.searchParams.get('from'),to=url.searchParams.get('to');if(!isDay(from)||!isDay(to)||from!>to!)return json({error:'Khoảng ngày không hợp lệ'},400);
 const names=new Map(productList(await readInventory(env.DB),s).map(p=>[p.id,p])),label=(id:string)=>({name:names.get(id)?.name||'Hàng cũ',baseUnit:names.get(id)?.baseUnit||''});
 if(url.searchParams.get('view')==='stock-report')return json({rows:(await stockReport(env.DB,from!,to!)).map(r=>({...r,...label(r.productId)})).sort((a,b)=>a.name.localeCompare(b.name,'vi'))});
 const found=await stockDocumentList(env.DB,from!,to!),reversed=new Set(found.reversals),codes=new Map(found.originals.map(o=>[o.id,o.code]));
 return json({documents:found.documents.map(d=>({id:d.id,code:d.code,type:d.type,day:d.day,at:d.at,by:d.by,note:d.note,total:d.total,reversed:reversed.has(d.id),reversesCode:d.reversesId?codes.get(d.reversesId)||null:null,lines:found.lines.filter(l=>l.documentId===d.id).map(l=>({...label(l.productId),qty:l.qty,entered:l.entered,amount:l.amount}))}))});
}
/** Selling without a password is for the shop's own computer; server.mjs sets x-moc-local itself, whatever the client sends.
 * The address must also be a local name: a web page elsewhere may point its own domain at this machine. */
const LOCAL_HOST=/^(\d{1,3}(\.\d{1,3}){3}|\[[0-9a-f:]+\]|[a-z0-9-]+|[a-z0-9-]+\.(local|lan|home))$/i;
const atCounter=(req:Request)=>req.headers.get('x-moc-local')==='1'&&LOCAL_HOST.test(new URL(req.url).hostname);
/** Money is taken at the shop's own computer; elsewhere only by the owner or whoever the owner allows. */
const mayTakeMoney=(req:Request,u:User)=>can(u,'checkout')&&(u.role==='admin'||atCounter(req)||can(u,'cashier'));
const sizesOf=(details:Awaited<ReturnType<typeof readDetails>>)=>Object.fromEntries(details.flatMap(d=>d.sizes?.length?[[d.itemId,d.sizes]]:[]));
const cooksOf=(inv:Inventory,details:Awaited<ReturnType<typeof readDetails>>)=>{const set=new Map(details.map(d=>[d.itemId,d.kitchen]));return (id:string)=>set.get(id)??inv.products.get(id)?.kind!=='RETAIL'};
async function user(req:Request,s:State):Promise<User|null>{
 const u=await signedIn(req,s);if(u)return u;
 return s.users.length&&!s.settings.salesLogin&&atCounter(req)?counterUser():null;
}
async function signedIn(req:Request,s:State){
// Local QA fixture only; never active in the production build.
if(process.env.NODE_ENV==='development' && s.users[0]?.id==='local-admin')return s.users[0];
const token=req.headers.get('cookie')?.match(/(?:^|;\s*)moc_session=([^;]+)/)?.[1];if(!token)return null;const row=await env.DB!.prepare('SELECT user_id FROM sessions WHERE token=? AND expires>?').bind(token,Date.now()).first<any>();const u=row?s.users.find(u=>u.id===row.user_id&&u.active):null;if(!u)return null;const generation=token.includes('.')?token.split('.')[0]:'0';if(generation!==(u.sessionVersion||'0'))return null;return u}
async function hash(password:string,salt:string){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:100000,hash:'SHA-256'},k,256);return Array.from(new Uint8Array(bits)).map(x=>x.toString(16).padStart(2,'0')).join('')}
async function session(u:User,req:Request){const token=(u.sessionVersion||'0')+'.'+crypto.randomUUID()+crypto.randomUUID();await env.DB!.prepare('INSERT INTO sessions(token,user_id,expires) VALUES(?,?,?)').bind(token,u.id,Date.now()+12*3600_000).run();return {'Set-Cookie':`moc_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=43200${new URL(req.url).protocol==='https:'?'; Secure':''}`}}
export async function GET(req:Request){try{
 const tag=new URL(req.url).searchParams.get('tag');if(tag){const row=await env.DB!.prepare("SELECT revision FROM store WHERE id='shop'").first<any>();if(row&&stampOf(row.revision,req)===tag)return json({same:true})}
 const {s,rev}=await read(),stamp=stampOf(rev,req);if(!s.users.length)return json({setup:true,version:VERSION});const u=await user(req,s);if(!u)return json({login:true,version:VERSION});const url=new URL(req.url);if(['stock-report','stock-documents'].includes(url.searchParams.get('view')||''))return stockView(url,s,u);return json({state:await view(s,u,req),revision:rev,version:VERSION,tag:stamp})}catch{return json({error:'Không kết nối được dữ liệu. Hãy thử lại.'},503)}}
export async function POST(req:Request){try{
 const origin=req.headers.get('origin');if(origin&&origin!==new URL(req.url).origin)return json({error:'Nguồn yêu cầu không hợp lệ'},403);
 if(Number(req.headers.get('content-length')||0)>200000)return json({error:'Yêu cầu quá lớn'},413);
 const a:any=await req.json();let {s,rev,records}=await read();
 if(a.type==='setup'){
  if(s.users.length)return json({error:'Quán đã được thiết lập'},409);
  if(typeof a.password!=='string'||a.password.length<8||a.password.length>100)return json({error:'Mật khẩu cần từ 8 đến 100 ký tự'},400);
  const salt=crypto.randomUUID();const u:User={id:crypto.randomUUID(),name:'Chủ quán',username:'admin',role:'admin',hash:await hash(a.password,salt),salt,active:true};s.users.push(u);
  if(!await save(s,rev,records))return json({error:'Đã có người thiết lập. Hãy đăng nhập.'},409);
  return json({ok:true},200,await session(u,req));
 }
 if(a.type==='login'){
  const u=s.users.find(u=>u.active&&u.username===loginName(a.username));if(!u||typeof a.password!=='string'||a.password.length>100||await hash(a.password,u.salt)!==u.hash)return json({error:'Tên đăng nhập hoặc mật khẩu không đúng'},401);
  return json({ok:true},200,await session(u,req));
 }
 const u=await user(req,s);if(!u)return json({error:'Phiên đăng nhập đã hết. Hãy đăng nhập lại.'},401);
 if(a.type==='logout'){const token=req.headers.get('cookie')?.match(/(?:^|;\s*)moc_session=([^;]+)/)?.[1];await env.DB!.prepare('DELETE FROM sessions WHERE token=?').bind(token||'').run();return json({ok:true},200,{'Set-Cookie':'moc_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'})}
 if(a.type==='password'){
  if(!u.hash)return json({error:'Hãy đăng nhập trước'},401);
  if(typeof a.currentPassword!=='string'||a.currentPassword.length>100||await hash(a.currentPassword,u.salt)!==u.hash)return json({error:'Mật khẩu hiện tại chưa đúng'},400);
  if(typeof a.newPassword!=='string'||a.newPassword.length<8||a.newPassword.length>100)return json({error:'Mật khẩu mới cần từ 8 đến 100 ký tự'},400);
  if(a.newPassword!==a.confirmPassword)return json({error:'Hai lần nhập mật khẩu mới chưa khớp'},400);
  if(a.newPassword===a.currentPassword)return json({error:'Mật khẩu mới cần khác mật khẩu hiện tại'},400);
  const salt=crypto.randomUUID();u.salt=salt;u.hash=await hash(a.newPassword,salt);u.sessionVersion=crypto.randomUUID();s.audit.push({id:crypto.randomUUID(),at:new Date().toISOString(),by:u.name,type:'password'});
  if(!await save(s,rev,records))return json({error:'Dữ liệu vừa thay đổi. Hãy thử lại.'},409);
  return json({state:await view(s,u,req),revision:rev+1,passwordChanged:true},200,await session(u,req));
 }
 let plan:Plan|undefined,extra:any[]=[],scanned='';
 if(a.type==='user'){
  if(u.role!=='admin')return json({error:'Chỉ chủ quán được quản lý tài khoản'},403);
  const x=a.user;if(!x||!String(x.name??'').trim())throw Error('Nhập tên người dùng');x.username=loginName(x.username);if(x.username.length<3)throw Error('Tên đăng nhập cần ít nhất 3 chữ hoặc số');
  const old=s.users.find(z=>z.id===x.id);if(old?.id===u.id&&x.password)throw Error('Đổi mật khẩu của mình tại mục Đổi mật khẩu, cần xác nhận mật khẩu hiện tại');if(s.users.some(z=>z.username===x.username&&z.id!==x.id))throw Error('Tên đăng nhập đã có');
  if(old?.id===u.id&&(!x.active||x.role!=='admin'))throw Error('Không thể vô hiệu hóa tài khoản đang dùng');
  let salt=old?.salt||crypto.randomUUID(),h=old?.hash||'';if(x.password){if(x.password.length<8||x.password.length>100)throw Error('Mật khẩu cần 8–100 ký tự');h=await hash(x.password,salt)}if(!h)throw Error('Nhập mật khẩu');
  s.users=[...s.users.filter(z=>z.id!==x.id),{permissions:normalizePermissions(x.permissions??old?.permissions),sessionVersion:x.password||old?.active!==!!x.active?crypto.randomUUID():old?.sessionVersion,id:old?.id||crypto.randomUUID(),name:String(x.name).slice(0,100),username:x.username,role:x.role==='admin'?'admin':'staff',active:!!x.active,salt,hash:h}];s.audit.push({at:new Date().toISOString(),by:u.name,type:'user'});
 }else{if(a.type==='close'&&(!Number.isSafeInteger(a.expected)))throw Error('Số dư không hợp lệ');
  delete a.viaQr;delete a.approvedBy;a.atCounter=atCounter(req);
  if(['checkout','printBill','debt'].includes(a.type)&&can(u,'checkout')&&!mayTakeMoney(req,u))return json({error:'Tiền được thu tại máy tính ở quầy. Hãy bấm Báo thanh toán để quầy xử lý'},403);
  a.id=typeof a.id==='string'&&a.id?a.id:crypto.randomUUID();const now=new Date().toISOString();
  if(a.type==='scanTable'){
   // The code on a table is in plain sight, so it only works for someone who signed in.
   if(!u.hash)return json({error:'Hãy đăng nhập bằng tài khoản nhân viên để dùng mã QR bàn'},401);
   const tableId=/^[a-z0-9]{16,40}$/i.test(String(a.token))?await tableByToken(env.DB,a.token):null;if(!tableId)throw Error('Mã QR này không phải của bàn nào trong quán, hoặc đã được đổi');
   scanned=tableId;a.viaQr=true;if(a.orderId)a.type='joinTable';else if(orderAt(s.orders,tableId))return json({state:await view(s,u,req),revision:rev,tableId});else a.type='openTable';a.tableId=tableId;
  }
  // A repeated request must not move stock twice.
  if(!s.requests.includes(a.id)){
   if(a.type==='tableQr'){
    if(!can(u,'manageTables'))throw Error('Bạn chưa được cấp quyền quản lý bàn');const have=await tableTokens(env.DB),ids=s.tables.filter(t=>a.tableId?t.id===a.tableId:t.active&&!have[t.id]).map(t=>t.id);
    extra=tokenStatements(env.DB,ids,now);s.requests.push(a.id);if(a.tableId)s.audit.push({id:a.id,at:now,by:u.name,type:'tableQr'});
   }else if(['printRetry','printDismiss','printTest'].includes(a.type)){
    if(a.type==='printTest'?u.role!=='admin':!can(u,'sell'))throw Error('Bạn chưa được cấp quyền thực hiện thao tác này');
    if(a.type==='printTest'){if(!s.settings.kitchen?.on)throw Error('Hãy bật và lưu máy in bếp trước');extra=jobStatements(env.DB,'',[{kind:'TEST',table:'Máy in bếp',code:s.settings.name,at:now,by:u.name,lines:[{qty:1,name:'Phở bò tái, đặc biệt',toppings:['Trứng chần'],note:'ít hành, không ớt'},{qty:12,name:'Nước sấu đá',toppings:[],note:''}]}],now)}
    else extra=[updateJob(env.DB,String(a.jobId),a.type==='printRetry'?{status:'PENDING',error:'',queued:now}:{status:'DISMISSED'})];
    s.requests.push(a.id);s.audit.push({id:a.id,at:now,by:u.name,type:a.type});
   }else if(STOCK_ACTIONS.includes(a.type))plan=applyStock(s,await readInventory(env.DB,a.type==='stockReverse'?String(a.documentId):undefined),a,u,now);
   else{
    if(a.type==='item'&&a.stock)a.item={...a.item,id:a.item?.id||crypto.randomUUID()};
    let who=u;
    if(a.type==='checkout'&&a.approval){
     // Selling on credit at the counter: someone with that right enters their password for this one bill.
     const {username,password}=a.approval,by=s.users.find(x=>x.active&&x.username===loginName(username));if(!by||typeof password!=='string'||password.length>100||await hash(password,by.salt)!==by.hash)throw Error('Tên đăng nhập hoặc mật khẩu không đúng');
     if(!can(by,'allowDebt'))throw Error(by.name+' chưa được cấp quyền cho khách nợ');who={...u,name:u.name+' ('+by.name+' duyệt nợ)',permissions:{...normalizePermissions(u.permissions),allowDebt:true}};
    }
    const before=s.settings.kitchen?.on&&['order','cancel'].includes(a.type)?structuredClone(s.orders.find(o=>o.id===(a.orderId??a.order?.id))):undefined;
    const details:{kitchen?:boolean;sizes?:Size[]}={};
    if(a.type==='item'){
     if(typeof a.kitchen==='boolean')details.kitchen=a.kitchen;
     if(a.sizes!==undefined){details.sizes=a.item?.category==='Topping'||a.stock?.kind==='RETAIL'?[]:cleanSizes(a.sizes);if(details.sizes.length)a.item={...a.item,price:details.sizes[0].price}}
     if(Object.keys(details).length)a.item={...a.item,id:a.item?.id||crypto.randomUUID()};
    }
    s=apply(s,a,who,now,a.type==='order'?sizesOf(await readDetails(env.DB)):{});
    if(Object.keys(details).length)extra=[detailStatement(env.DB,a.item.id,details)];
    if(a.type==='printers'&&!s.settings.kitchen.on)extra=[dismissPending(env.DB)];
    if(s.settings.kitchen?.on&&['order','cancel'].includes(a.type)){
     const o=s.orders.find(o=>o.id===(a.orderId??a.order.id))||s.orders.at(-1)!,cooks=cooksOf(await readInventory(env.DB),await readDetails(env.DB));
     extra=jobStatements(env.DB,o.id,kitchenTickets(before,o,cooks,u.name,now),now);
    }
    if(a.type==='item'&&a.stock)plan=planItemStock(await readInventory(env.DB),a.item.id,a.stock);
    if(a.type==='checkout')plan=planSale(await readInventory(env.DB),s.orders.find(o=>o.id===a.orderId)!,u,now);
   }
  }
 }
 if(!await save(s,rev,records,plan,extra))return json({error:'Dữ liệu vừa thay đổi trên thiết bị khác. Hãy tải lại và thử lại.'},409);
 kitchenNow();const tag=stampOf(rev+1,req);
 return json({state:await view(s,u,req),revision:rev+1,tag,...(scanned?{tableId:scanned}:{})});
 }catch(e:any){return json({error:e.message||'Không thể thực hiện thao tác'},400)}}

export {isThisMachine} from '../../../lib/local';export {serverCertificate} from '../../../local/certificates';
export async function authorizeAdmin(req:Request){const {s}=await read();const u=await user(req,s);return !!u&&u.role==='admin'}
export async function hasOpenOrders(){const {s}=await read();return s.orders.some(o=>o.status==='open')}

let kitchenNow:()=>unknown=()=>{};
/** Called once by server.mjs. */
export function startKitchen(){
 kitchenNow=kitchenPrinter(env.DB,()=>{const row=env.DB.prepare("SELECT data FROM store WHERE id='shop'").first() as any;return row?JSON.parse(row.data).settings?.kitchen:undefined});
}
export async function itemImage(req:Request,data:string){
 const origin=req.headers.get('origin');if(origin&&origin!==new URL(req.url).origin)return json({error:'Nguồn yêu cầu không hợp lệ'},403);
 const {s}=await read(),u=await user(req,s);if(!u)return json({error:'Phiên đăng nhập đã hết. Hãy đăng nhập lại.'},401);if(!can(u,'manageMenu'))return json({error:'Bạn chưa được cấp quyền quản lý món'},403);
 const itemId=new URL(req.url).searchParams.get('item')||'';if(!s.items.some(i=>i.id===itemId))return json({error:'Không tìm thấy món'},404);
 try{
  const icon=new URL(req.url).searchParams.get('icon');if(icon!==null&&!isIcon(ICON+icon))throw Error('Không có hình này trong thư viện');
  const bytes=new Uint8Array(await req.arrayBuffer()),old=(await readDetails(env.DB)).find(d=>d.itemId===itemId)?.image,image=icon!==null?ICON+icon:bytes.length?await storeImage(data,bytes):null;
  try{detailStatement(env.DB,itemId,{image}).run()}catch(e){await dropImage(data,image);throw e}
  await dropImage(data,old);return json({image});
 }catch(e:any){return json({error:e.message||'Không lưu được ảnh'},400)}
}
