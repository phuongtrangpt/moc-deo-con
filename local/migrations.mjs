// Reads drizzle-kit output so the build can embed it: update bundles accept a fixed file list only.
import {readFileSync} from 'node:fs';import {join} from 'node:path';
export function loadMigrations(dir='drizzle'){
 const journal=JSON.parse(readFileSync(join(dir,'meta/_journal.json'),'utf8'));
 return journal.entries.sort((a,b)=>a.idx-b.idx).map(e=>({name:e.tag,sql:readFileSync(join(dir,e.tag+'.sql'),'utf8').replaceAll('\r\n','\n')}));
}
