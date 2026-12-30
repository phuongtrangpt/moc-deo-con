'use client';
import {useEffect,useState} from 'react';import {Check,Download,Mountain} from 'lucide-react';import {isTrusted} from '../lib/secure-page';
/** /chung-chi: opened on each phone once, before signing in. */
export default function CertGuide(){
 const [info,setInfo]=useState<any>(null),[ok,setOk]=useState<boolean|null>(null),[apple,setApple]=useState(/iPhone|iPad|Macintosh/.test(navigator.userAgent));
 const page=info?.port?'https://'+location.hostname+':'+info.port:'';
 useEffect(()=>{fetch('/api/https',{cache:'no-store'}).then(r=>r.json()).then(setInfo).catch(()=>setInfo({port:0}))},[]);
 // Opened over https with a warning skipped, the page cannot tell trust apart; only the http address can.
 const check=async()=>setOk(page&&location.protocol==='http:'?await isTrusted(page):null);
 useEffect(()=>{if(!page)return;check();const f=()=>{if(!document.hidden)check()};document.addEventListener('visibilitychange',f);return()=>document.removeEventListener('visibilitychange',f)},[page]);
 return <main className="cert-guide"><header><Mountain size={34}/><div><h1>Cài chứng chỉ cho điện thoại</h1><p>Làm một lần trên mỗi máy, để quét mã bằng camera trực tiếp mà không bị cảnh báo.</p></div></header>
  {info&&!info.port&&<div className="error">Quán đang tắt HTTPS. Chủ quán bật tại Quản trị → Thông tin quán → Máy chủ của quán.</div>}
  {ok&&<div className="cert-ok"><Check size={26}/><b>Điện thoại này đã sẵn sàng.</b></div>}
  {page&&<><div className="segmented"><button type="button" className={apple?'':'active'} onClick={()=>setApple(false)}>Android</button><button type="button" className={apple?'active':''} onClick={()=>setApple(true)}>iPhone / iPad</button></div>
  <a className="primary wide" href="/chung-chi.crt"><Download size={20}/>1. Tải chứng chỉ</a>
  {apple?<ol start={2}><li>Mở trang này bằng <b>Safari</b>, bấm tải rồi chọn <b>Cho phép</b>.</li><li>Vào <b>Cài đặt → Đã tải về hồ sơ</b> → <b>Cài đặt</b>.</li><li>Vào <b>Cài đặt → Cài đặt chung → Giới thiệu → Cài đặt tin cậy chứng nhận</b>, bật <b>{info.name}</b>.</li></ol>
  :<ol start={2}><li>Mở <b>Cài đặt</b> của điện thoại, tìm chữ <b>chứng chỉ</b>.</li><li>Chọn <b>Cài đặt chứng chỉ → Chứng chỉ CA</b> → <b>Vẫn cài đặt</b>. Máy có thể yêu cầu đặt mã khóa màn hình.</li><li>Chọn tệp <b>Moc-Deo-Con.crt</b> trong mục Tệp đã tải xuống.</li></ol>}
  <p className="muted">Chứng chỉ này chỉ có hiệu lực với các địa chỉ trong mạng nội bộ, không dùng được cho trang web khác. Android có thể báo “mạng có thể bị giám sát”: đó là thông báo chung cho mọi chứng chỉ tự cài.</p>
  <a className="primary wide" href={page}>Mở phần mềm bán hàng</a>
  <p className="muted">Không muốn cài? Vẫn dùng được: mở trang trên, khi thấy cảnh báo thì chọn Nâng cao → Tiếp tục.</p></>}</main>;
}
