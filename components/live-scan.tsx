'use client';
import {useEffect,useRef,useState} from 'react';import {Camera,Flashlight} from 'lucide-react';import jsQR from 'jsqr';import {securePage} from '../lib/secure-page';
const Detector=()=>(globalThis as any).BarcodeDetector;
/** No UPC-E: a badly seen EAN is easily taken for one. */
const PRODUCT=['ean_13','ean_8','upc_a','code_128'];
/** Safari has no BarcodeDetector, so an iPhone reads QR codes only. */
export async function canReadProducts(){try{return !!Detector()&&(await Detector().getSupportedFormats()).includes('ean_13')}catch{return false}}
let sound:AudioContext|undefined;
/** Must be called from a tap: browsers keep a page silent until then. */
export function armSound(){try{sound??=new AudioContext();sound.resume()}catch{}}
function beep(){try{navigator.vibrate?.(80)}catch{}try{if(sound?.state!=='running')return;const o=sound.createOscillator(),g=sound.createGain(),t=sound.currentTime;o.frequency.value=1500;g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);o.connect(g).connect(sound.destination);o.start(t);o.stop(t+.17)}catch{}}
function readQr(source:CanvasImageSource,x:number,y:number,w:number,h:number,size:number,canvas:HTMLCanvasElement){
 const k=Math.min(1,size/Math.max(w,h));canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);const c=canvas.getContext('2d',{willReadFrequently:true})!;c.drawImage(source,x,y,w,h,0,0,canvas.width,canvas.height);const p=c.getImageData(0,0,canvas.width,canvas.height);return jsQR(p.data,p.width,p.height)?.data||'';
}
async function readPhoto(file:File,formats:string[]){
 const image=await createImageBitmap(file);if(Detector())try{const f=(await new (Detector())({formats}).detect(image))[0];if(f)return f.rawValue as string}catch{}
 const canvas=document.createElement('canvas');for(const size of [900,1600,500]){const text=readQr(image,0,0,image.width,image.height,size,canvas);if(text)return text}return '';
}
const why=(e:any)=>e?.name==='NotAllowedError'?'Điện thoại đang chặn camera. Bấm biểu tượng bên trái địa chỉ trang, mở Quyền và cho phép Camera, rồi thử lại.':e?.name==='NotFoundError'||e?.name==='OverconstrainedError'?'Máy này không có camera.':e?.name==='NotReadableError'?'Camera đang được ứng dụng khác sử dụng.':'Không mở được camera.';
/**
 * Reads codes straight from the camera. `accept` says whether a code is one we want; the first such code closes the
 * camera, beeps and is handed to `onCode`. Any other code only shows `wrong` and scanning goes on.
 * Bars, unlike QR codes, can be misread on curved or shaky goods: only the area inside the frame counts, and `agree`
 * says how many looks in a row must give the same code.
 */
export default function LiveScan({products=false,agree,busy,accept,onCode,wrong}:{products?:boolean;agree?:(text:string)=>number;busy?:boolean;accept:(text:string)=>boolean;onCode:(text:string)=>unknown;wrong:string}){
 const video=useRef<HTMLVideoElement>(null),file=useRef<HTMLInputElement>(null),track=useRef<MediaStreamTrack|null>(null),latest=useRef({accept,onCode,agree});latest.current={accept,onCode,agree};
 const live=!!navigator.mediaDevices?.getUserMedia,[on,setOn]=useState(live&&matchMedia('(pointer:coarse)').matches),[ready,setReady]=useState(false),[done,setDone]=useState(false),[error,setError]=useState(''),[hint,setHint]=useState(''),[torch,setTorch]=useState<boolean|null>(null),[reading,setReading]=useState(false),[secure,setSecure]=useState('');
 const formats=products?['qr_code',...PRODUCT]:['qr_code'];
 useEffect(()=>{if(!live)securePage('/').then(setSecure)},[]);
 useEffect(()=>{
  if(!on)return;let stopped=false,stream:MediaStream|null=null,timer=0,starting=false;const canvas=document.createElement('canvas');
  const close=()=>{clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop());stream=null;track.current=null;setReady(false);setTorch(null)};
  async function start(){
   if(stream||starting||stopped)return;starting=true;setError('');
   try{
    const got=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:products?1920:1280},height:{ideal:products?1080:720}}});
    if(stopped||document.hidden){got.getTracks().forEach(t=>t.stop());return}
    stream=got;const t=got.getVideoTracks()[0],can:any=t.getCapabilities?.()||{};track.current=t;if(can.focusMode?.includes('continuous'))t.applyConstraints({advanced:[{focusMode:'continuous'} as any]}).catch(()=>{});if(can.torch)setTorch(false);
    // Another app may take the camera away.
    t.addEventListener('ended',()=>{if(!stopped){close();setError(why({name:'NotReadableError'}))}});
    const v=video.current!;v.srcObject=got;await v.play();setReady(true);
    let detector:any=null;try{if(Detector()&&(await Detector().getSupportedFormats()).includes('qr_code'))detector=new (Detector())({formats})}catch{}
    let failures=0,shown=0,last='',same=0,misses=0;
    const look=async()=>{
     if(stopped||stream!==got)return;let texts:string[]=[],bars=false;
     if(v.readyState>=2&&v.videoWidth){
      if(detector)try{const side=Math.min(v.videoWidth,v.videoHeight);let source:any=v;
       if(products){const w=side*.88,h=side*.5;canvas.width=w;canvas.height=h;canvas.getContext('2d')!.drawImage(v,(v.videoWidth-w)/2,(v.videoHeight-h)/2,w,h,0,0,w,h);source=canvas}
       const found=await detector.detect(source);texts=[...new Set<string>(found.map((c:any)=>c.rawValue))];bars=found.some((c:any)=>c.format!=='qr_code');failures=0}catch{if(++failures>4)detector=null}
      else{const side=Math.min(v.videoWidth,v.videoHeight),text=readQr(v,(v.videoWidth-side)/2,(v.videoHeight-side)/2,side,side,560,canvas);if(text)texts=[text]}
     }
     if(stopped||stream!==got)return;const good=texts.filter(x=>latest.current.accept(x));let hit=good[0];
     if(bars){
      if(good.length>1){hit='';last='';same=0;texts=[];setHint('Có nhiều mã trong khung, chỉ để một mã')}
      else if(hit){same=hit===last?same+1:1;last=hit;misses=0;if(same<(latest.current.agree?.(hit)??3)){hit='';texts=[];setHint('Giữ yên…')}}
     }else if(!texts.length&&++misses>4){last='';same=0}
     if(hit){stopped=true;close();setDone(true);beep();Promise.resolve(latest.current.onCode(hit)).finally(()=>{setDone(false);setOn(false)});return}
     if(texts.length){shown=Date.now();setHint(wrong)}else if(good.length)shown=Date.now();else if(shown&&Date.now()-shown>1500){shown=0;setHint('')}
     timer=window.setTimeout(look,detector?60:110);
    };look();
   }catch(e){if(!stopped){close();setError(why(e));setOn(false)}}finally{starting=false}
  }
  // The camera is released while the page is in the background, and comes back with it.
  const seen=()=>{if(document.hidden)close();else start()};document.addEventListener('visibilitychange',seen);start();
  return()=>{stopped=true;document.removeEventListener('visibilitychange',seen);close()};
 },[on]);
 async function read(f?:File){
  if(!f)return;setError('');setReading(true);
  try{const text=await readPhoto(f,formats);if(text&&accept(text)){beep();onCode(text)}else setError(text?wrong:'Chưa đọc được mã trong ảnh. Hãy chụp gần hơn, đủ sáng và thẳng mã.')}catch{setError('Không đọc được ảnh. Hãy chụp lại.')}finally{setReading(false);if(file.current)file.current.value=''}
 }
 return <div className="live-scan">
  <input ref={file} type="file" accept="image/*" capture={live?undefined:'environment'} hidden onChange={e=>read(e.target.files?.[0])}/>
  {(on||done)&&<div className={'live-view'+(products?' wide-code':'')}><video ref={video} playsInline muted autoPlay/><i className="live-frame"/><span role="status">{done?'Đã nhận mã, đang mở…':hint||(ready?products?'Đưa mã vạch gọn trong khung, cách khoảng 15 cm':'Đưa mã vào giữa khung':'Đang mở camera…')}</span>
   {torch!==null&&<button type="button" className={'live-torch'+(torch?' on':'')} aria-label="Bật tắt đèn" aria-pressed={torch} onClick={()=>{track.current?.applyConstraints({advanced:[{torch:!torch} as any]}).then(()=>setTorch(!torch)).catch(()=>{})}}><Flashlight size={22}/></button>}</div>}
  {error&&<div className="error">{error}</div>}
  {live&&!on&&!done&&<button type="button" className="primary wide" onClick={()=>{armSound();setOn(true)}}><Camera size={22}/>{error?'Thử mở lại camera':'Mở camera quét'}</button>}
  {!live&&secure&&<><a className="primary wide" href={secure}><Camera size={22}/>Chuyển sang quét trực tiếp</a><p className="muted">Trang này chưa bảo mật nên điện thoại không cho mở camera. Nếu hiện cảnh báo, chọn Nâng cao rồi Tiếp tục, hoặc <a href="/chung-chi">cài chứng chỉ một lần</a> để không còn cảnh báo.</p></>}
  <button type="button" className="live-photo" disabled={busy||reading} onClick={()=>{armSound();file.current?.click()}}><Camera size={16}/>{reading?'Đang đọc mã…':'Chọn / chụp ảnh'}</button>
 </div>;
}
