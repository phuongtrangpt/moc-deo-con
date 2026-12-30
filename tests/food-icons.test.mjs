import assert from 'node:assert/strict';import {existsSync,mkdtempSync,readdirSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {findIcons,ICON_GROUPS,iconUrl,isIcon} from '../lib/food-icons.ts';import {VERSION} from '../lib/version.ts';import {launch,legacyData,PASSWORD} from './helpers.mjs';
const all=ICON_GROUPS.flatMap(g=>g.icons);assert.equal(ICON_GROUPS.length,5);assert(all.length>=60);assert.equal(new Set(all.map(i=>i.key)).size,all.length);assert(all.reduce((n,i)=>n+i.svg.length,0)<90_000,'Stays light');
for(const i of all){assert.match(i.key,/^[a-z-]+$/);assert(!/undefined|NaN|href|script|url\(/.test(i.svg),i.key);const open=[...i.svg.matchAll(/<(\/?)(\w+)[^>]*?(\/?)>/g)].reduce((n,m)=>n+(m[1]?-1:m[3]?0:1),0);assert.equal(open,0,i.key+' is not well formed');assert(iconUrl('icon:'+i.key).startsWith('data:image/svg+xml,'))}
const first=q=>findIcons(q)[0]?.key;for(const [q,key] of [['bò','beef'],['cá','fish'],['cà','tomato'],['bia','beer-can'],['rau','greens'],['tôm','shrimp'],['tom','shrimp'],['VỊT','duck'],['mì tôm','instant-noodles'],['heo','pork'],['lạc','peanut'],['cà phê','coffee']])assert.equal(first(q),key,q);assert.deepEqual(findIcons('xyz'),[]);assert.deepEqual(findIcons(' '),[]);
assert(isIcon('icon:beef')&&!isIcon('icon:nope')&&!isIcon('beef')&&!isIcon(null));
const dir=mkdtempSync(join(tmpdir(),'moc-icons-')),data=join(dir,'data'),base='http://127.0.0.1:18494';legacyData(data);const p=launch(process.execPath,['outputs/Moc_Deo_Con_v'+VERSION+'/server.mjs'],{PORT:'18494',MOC_DATA_DIR:data});
try{
 await p.until(/SO QUAN v/);const r=await fetch(base+'/api/data',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'login',username:'admin',password:PASSWORD})}),Cookie=r.headers.get('set-cookie').split(';')[0];
 const send=(query,body,headers={Cookie})=>fetch(base+'/api/image?item=pho'+query,{method:'POST',headers,body}),images=async()=>(await(await fetch(base+'/api/data',{headers:{Cookie}})).json()).state.images,folder=join(data,'uploads','items'),files=()=>existsSync(folder)?readdirSync(folder).length:0;
 const photo=Buffer.concat([Buffer.from([0xff,0xd8,0xff,0xe0]),Buffer.alloc(60)]);
 assert.equal((await send('',photo)).status,200);assert.equal(files(),1);assert.equal((await send('&icon=pho')).status,200);assert.equal((await images()).pho,'icon:pho');assert.equal(files(),0,'The replaced photo is not left behind');
 assert.equal((await send('&icon=../x')).status,400);assert.equal((await send('&icon=')).status,400);assert.equal((await send('&icon=beef',undefined,{})).status,403);assert.equal((await images()).pho,'icon:pho');
 assert.equal((await send('',photo)).status,200);assert.match((await images()).pho,/\.jpg$/);assert.equal((await send('&icon=beef')).status,200);assert.equal((await send('')).status,200);assert.equal((await images()).pho,undefined);
 console.log('PASS: '+all.length+' offline icons, search by name, chosen and replaced like a photo');
}finally{await p.stop();rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
