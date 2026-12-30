import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {migrations} from 'moc:migrations';
import {migrate} from './migrate';
const root=resolve(process.env.MOC_DATA_DIR||'data');mkdirSync(root,{recursive:true});
export const database=new DatabaseSync(join(root,'moc-deo-con.sqlite'));
database.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;');
// server.mjs imports this only after it holds the port, and answers requests only once it has finished.
const migrated=await migrate(database,{migrations,backupDir:join(root,'backups'),onStart:()=>process.send?.({type:'migrating'})});
if(migrated.backup)console.log('Đã sao lưu dữ liệu trước khi nâng cấp: '+migrated.backup);
class Statement{sql:string;args:any[]=[];constructor(sql:string){this.sql=sql}bind(...args:any[]){this.args=args;return this}first(){return database.prepare(this.sql).get(...this.args)||null}all(){return {results:database.prepare(this.sql).all(...this.args)}}run(){const r=database.prepare(this.sql).run(...this.args);return {success:true,meta:{changes:Number(r.changes)}}}}
const values=(sql:string,args:any[])=>{const s=database.prepare(sql);s.setReturnArrays(true);return s.all(...args) as unknown as any[][]};
/** The first statement decides: if it changes nothing (someone else saved first), nothing else runs. */
export const env={DB:{values,prepare:(sql:string)=>new Statement(sql),batch:(qs:Statement[])=>{database.exec('BEGIN IMMEDIATE');try{const first=qs[0].run();if(!first.meta.changes){database.exec('ROLLBACK');return [first]}const results=[first,...qs.slice(1).map(q=>q.run())];database.exec('COMMIT');return results}catch(e){database.exec('ROLLBACK');throw e}}}};
