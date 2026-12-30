'use client';
import {useEffect,useState} from 'react';import {Power,Smartphone} from 'lucide-react';
export default function HostPanel({hasDraft}:any){
 const [info,setInfo]=useState<any>(null),[ask,setAsk]=useState(false),[done,setDone]=useState(false),[error,setError]=useState('');
 useEffect(()=>{fetch('/api/host',{cache:'no-store'}).then(async r=>{if(r.ok)setInfo(await r.json())}).catch(()=>{})},[]);
 async function stop(){setError('');try{const r=await fetch('/api/host',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"action":"stop"}'});if(!r.ok)throw Error((await r.json()).error);setDone(true)}catch(e:any){setError(e.message||'Không tắt được phần mềm')}}
 if(done)return <div className="overlay"><section className="modal"><h2>Đã tắt phần mềm</h2><p>Dữ liệu đã được lưu. Bạn có thể đóng trang này. Muốn bán hàng tiếp, bấm đúp MocDeoCon.exe.</p></section></div>;
 if(!info)return null;
 return <div className="panel host-panel"><h2>Máy chủ của quán</h2><p className="muted"><Smartphone size={15}/> Điện thoại, máy tính bảng cùng Wi-Fi mở địa chỉ dưới đây rồi đăng nhập:</p>{info.urls.length?info.urls.map((u:string)=><b className="host-url" key={u}>{u}</b>):<p>Chưa thấy mạng Wi-Fi hoặc dây mạng.</p>}{error&&<div className="error">{error}</div>}{ask?<div className="info-note">Tắt phần mềm thì mọi thiết bị đều ngừng bán hàng.{hasDraft?' Đơn đang soạn chưa lưu sẽ mất.':''}<div className="modal-actions"><button type="button" className="secondary" onClick={()=>setAsk(false)}>Không</button><button type="button" className="primary" onClick={stop}>Đồng ý tắt</button></div></div>:<button type="button" className="secondary" onClick={()=>setAsk(true)}><Power size={16}/>Tắt phần mềm</button>}</div>;
}
