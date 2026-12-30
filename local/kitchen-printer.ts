import {connect} from 'node:net';
import {drawTicket} from '../lib/escpos';
import type {Kitchen} from '../lib/kitchen';
import {forgetJobs,pendingJobs,updateJob} from '../db/details';
const MINUTE=60_000,GIVE_UP=30*MINUTE;
class Unsure extends Error{}
/** Asks for its state first: paper and cover problems are only reported by printers that answer. */
export function sendToPrinter({host,port}:Kitchen,bytes:Uint8Array){
 return new Promise<void>((done,fail)=>{
  const s=connect({host,port});let sent=false,over=false,reply:number[]=[],timer:any;
  const end=(e?:Error)=>{if(over)return;over=true;clearTimeout(timer);s.destroy();e?fail(sent?new Unsure(e.message):e):done()};
  const wait=(ms:number,then:()=>void)=>{clearTimeout(timer);timer=setTimeout(then,ms)};
  const print=()=>{
   if(over||sent)return;
   const answers=reply.filter(b=>(b&0x93)===0x12),[state=0,paper=0]=answers;
   if(answers.length===2){if(paper&0x60||state&0x20)return end(Error('Máy in bếp hết giấy'));if(state&0x04)return end(Error('Nắp máy in bếp đang mở'));if(state&0x40)return end(Error('Máy in bếp báo lỗi'))}
   sent=true;s.end(bytes,()=>wait(3000,()=>end()));wait(20000,()=>end(Error('Máy in bếp nhận chậm, chưa chắc đã in xong')));
  };
  wait(4000,()=>end(Error('Không kết nối được máy in bếp '+host)));
  s.once('connect',()=>{s.setNoDelay(true);s.write(Uint8Array.of(0x10,4,2,0x10,4,4));wait(600,print)});
  s.on('data',d=>{if(!sent){reply.push(...d);if(reply.length>=2)print()}});
  s.on('error',()=>end(Error(sent?'Mất kết nối khi đang in':'Không kết nối được máy in bếp '+host)));
  s.on('close',()=>end(sent&&s.writableFinished?undefined:Error('Máy in bếp ngắt kết nối')));
 });
}
/** Prints saved tickets one by one, oldest first, and keeps trying while the printer is off. */
export function kitchenPrinter(db:any,settings:()=>Kitchen|undefined){
 let working=false,again=false;
 async function run(){
  if(working){again=true;return}working=true;
  try{do{again=false;
   for(const job of await pendingJobs(db)){
    const k=settings();if(!k?.on)return;
    if(Date.now()-Date.parse(job.queued)>GIVE_UP){updateJob(db,job.id,{status:'FAILED',error:job.error||'Phiếu để quá 30 phút chưa in được'}).run();continue}
    try{await sendToPrinter(k,drawTicket(job.ticket,k.paper,job.doubt).commands());updateJob(db,job.id,{status:'PRINTED',error:''}).run()}
    catch(e:any){const doubt=job.doubt||e instanceof Unsure;if(e.message!==job.error||doubt!==job.doubt)updateJob(db,job.id,{error:e.message,doubt}).run();return}
   }
  }while(again)}
  catch(e){console.error('In bếp:',e)}finally{working=false}
 }
 const tidy=()=>{try{forgetJobs(db,new Date(Date.now()-7*24*60*MINUTE).toISOString()).run()}catch(e){console.error(e)}};
 tidy();setInterval(tidy,6*60*MINUTE).unref();setInterval(run,5000).unref();run();return run;
}
