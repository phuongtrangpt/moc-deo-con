import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {mkdtempSync,readdirSync,rmSync,writeFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {migrate} from '../local/migrate.ts';import {loadMigrations} from '../local/migrations.mjs';import {legacyData} from './helpers.mjs';
const root=mkdtempSync(join(tmpdir(),'moc-migrate-')),real=loadMigrations(),open=[];const db=name=>{const d=new DatabaseSync(join(root,name,'moc-deo-con.sqlite'));open.push(d);return d};
const names=d=>d.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(t=>t.name);const next={name:'0001_test',sql:'CREATE TABLE `stock` (`id` text PRIMARY KEY NOT NULL);\n--> statement-breakpoint\nCREATE INDEX `stock_i` ON `stock` (`id`);'};
try{
 legacyData(join(root,'old'));const backups=join(root,'old/backups'),d=db('old'),before=d.prepare('SELECT * FROM store').all();
 let r=await migrate(d,{migrations:real,backupDir:backups});assert.deepEqual(r.baseline,[real[0].name]);assert.deepEqual(r.applied,real.slice(1).map(m=>m.name));assert.deepEqual(d.prepare('SELECT * FROM store').all(),before);assert.equal(readdirSync(backups).length,1);
 const copy=new DatabaseSync(r.backup);assert.deepEqual(copy.prepare('SELECT * FROM store').all(),before);assert(!names(copy).includes('moc_migrations'),'Backup must be the state before migrating');copy.close();
 r=await migrate(d,{migrations:real,backupDir:backups});assert.equal(r.backup,null);assert.equal(readdirSync(backups).length,1,'No new backup when nothing changes');
 // One bad statement undoes every migration of the run.
 await assert.rejects(migrate(d,{migrations:[...real,next,{name:'0002_bad',sql:'CREATE TABLE broken('}],backupDir:backups}));assert(!names(d).includes('stock'));assert(!d.isTransaction);assert.deepEqual(d.prepare('SELECT * FROM store').all(),before);
 await assert.rejects(migrate(d,{migrations:[...real,{name:'0002_fk',sql:"CREATE TABLE a(id text primary key);CREATE TABLE b(a text references a(id));INSERT INTO b VALUES('none')"}],backupDir:backups}),/liên kết/);assert(!names(d).includes('b'));
 // Without a good backup nothing is migrated.
 writeFileSync(join(root,'blocked'),'');await assert.rejects(migrate(d,{migrations:[...real,next],backupDir:join(root,'blocked')}));assert(!names(d).includes('stock'));
 r=await migrate(d,{migrations:[...real,next],backupDir:backups});assert.deepEqual(r.applied,['0001_test']);assert(names(d).includes('stock'));assert.equal(d.prepare('PRAGMA foreign_keys').get().foreign_keys,1);
 assert.deepEqual((await migrate(d,{migrations:real,backupDir:backups})).applied,[],'An older version accepts a newer database');
 await assert.rejects(migrate(d,{migrations:[...real,{...next,sql:next.sql+' '}],backupDir:backups}),/đã bị sửa/);assert.deepEqual((await migrate(d,{migrations:[...real,{...next,sql:next.sql.replaceAll('\n','\r\n')}],backupDir:backups})).applied,[],'Line endings do not matter');
 assert(!readdirSync(backups).some(f=>/tmp|wal|shm/.test(f)));
 const fresh=new DatabaseSync(':memory:');open.push(fresh);r=await migrate(fresh,{migrations:real,backupDir:join(root,'none')});assert.equal(r.backup,null);assert(names(fresh).includes('store')&&names(fresh).includes('sessions'));
 const odd=new DatabaseSync(':memory:');open.push(odd);odd.exec('CREATE TABLE store(id text)');await assert.rejects(migrate(odd,{migrations:real,backupDir:join(root,'none')}),/Cấu trúc/);assert.deepEqual(names(odd),['store']);
 console.log('PASS: 0.2.2 baseline, verified backup before migrating, all-or-nothing rollback, no backup means no migration, reruns, edited migration rejected');
}finally{open.forEach(d=>d.close());rmSync(root,{recursive:true,force:true})}
