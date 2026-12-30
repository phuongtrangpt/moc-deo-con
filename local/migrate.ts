import {backup,DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,renameSync,rmSync} from 'node:fs';
import {join} from 'node:path';
export type Migration={name:string;sql:string};
type Options={migrations:Migration[];backupDir:string;onStart?:()=>void;now?:()=>Date};
const TRACKING='moc_migrations';
// What versions up to 0.2.2 created from schema.sql, before migrations were tracked.
const LEGACY:Record<string,string[]>={store:['id','revision','data'],sessions:['token','user_id','expires']};
const hash=(sql:string)=>createHash('sha256').update(sql.replaceAll('\r\n','\n')).digest('hex');
const tables=(db:DatabaseSync)=>new Set((db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all() as {name:string}[]).map(t=>t.name));

/** Backs up to a temporary name and renames only after the copy has been opened and checked. */
export async function safeBackup(db:DatabaseSync,backupDir:string,now=new Date()){
 mkdirSync(backupDir,{recursive:true});
 const stamp=now.toISOString().replace(/[:.]/g,'-'),dest=join(backupDir,'moc-deo-con-truoc-migrate-'+stamp+'.sqlite'),temp=dest+'.tmp';
 if(existsSync(dest))throw Error('Bản sao lưu đã tồn tại: '+dest);
 try{
  await backup(db,temp);
  const copy=new DatabaseSync(temp);
  try{
   copy.exec('PRAGMA journal_mode=DELETE');
   if((copy.prepare('PRAGMA integrity_check').get() as any).integrity_check!=='ok')throw Error('Bản sao lưu bị hỏng');
   for(const name of tables(db)){const count=(d:DatabaseSync)=>(d.prepare('SELECT count(*) AS n FROM "'+name.replaceAll('"','""')+'"').get() as any).n;if(count(copy)!==count(db))throw Error('Bản sao lưu thiếu dữ liệu ở bảng '+name)}
  }finally{copy.close()}
  renameSync(temp,dest);
 }catch(e){for(const suffix of ['','-wal','-shm','-journal'])rmSync(temp+suffix,{force:true});throw e}
 return dest;
}

/** The caller must hold the server port, so that no second process touches the database meanwhile. */
export async function migrate(db:DatabaseSync,{migrations,backupDir,onStart=()=>{},now=()=>new Date()}:Options){
 const existing=tables(db),tracked=existing.has(TRACKING),legacy=!tracked&&existing.size>0;
 if(legacy)for(const [table,columns]of Object.entries(LEGACY)){
  const found=new Set((db.prepare('SELECT name FROM pragma_table_info(?)').all(table) as {name:string}[]).map(c=>c.name));
  if(columns.some(c=>!found.has(c)))throw Error('Cấu trúc dữ liệu không đúng ở bảng '+table+'. Dừng lại để giữ nguyên dữ liệu.');
 }
 const applied=new Map(tracked?(db.prepare('SELECT name,hash FROM '+TRACKING).all() as {name:string;hash:string}[]).map(r=>[r.name,r.hash] as const):[]);
 for(const m of migrations)if(applied.has(m.name)&&applied.get(m.name)!==hash(m.sql))throw Error('Migration '+m.name+' đã bị sửa sau khi chạy');
 // A newer version may have run extra migrations before a rollback. They only add tables, so they are left alone.
 const baseline=legacy?migrations.slice(0,1):[],pending=migrations.filter(m=>!applied.has(m.name)&&!baseline.includes(m));
 if(!baseline.length&&!pending.length)return {baseline:[],applied:[],backup:null};
 onStart();
 const saved=existing.size?await safeBackup(db,backupDir,now()):null;
 db.exec('PRAGMA foreign_keys=OFF');
 try{
  db.exec('BEGIN IMMEDIATE');
  try{
   db.exec('CREATE TABLE IF NOT EXISTS '+TRACKING+' (name TEXT PRIMARY KEY NOT NULL, hash TEXT NOT NULL, applied_at TEXT NOT NULL)');
   const record=db.prepare('INSERT INTO '+TRACKING+'(name,hash,applied_at) VALUES(?,?,?)');
   for(const m of baseline)record.run(m.name,hash(m.sql),now().toISOString());
   for(const m of pending){db.exec(m.sql);record.run(m.name,hash(m.sql),now().toISOString())}
   if(db.prepare('PRAGMA foreign_key_check').all().length)throw Error('Dữ liệu sai liên kết sau khi nâng cấp');
   db.exec('COMMIT');
  }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
 }finally{db.exec('PRAGMA foreign_keys=ON')}
 return {baseline:baseline.map(m=>m.name),applied:pending.map(m=>m.name),backup:saved};
}
