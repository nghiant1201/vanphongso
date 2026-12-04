/* ===== THÔNG BÁO =====
   Bản mẫu: chuông trong app + thông báo hệ thống của trình duyệt (khi đổi vai = giả lập người nhận mở máy).
   Bản thật trên VPS: Web Push qua service worker — điện thoại Android, máy tính (Chrome/Edge) nhận cả khi đã đóng app;
   iPhone cần iOS 16.4+ và đã "Thêm vào màn hình chính". */
const LOAI_TB = {cv:['📄','Công văn'], viec:['✅','Việc được giao'], chat:['💬','Chat'], tin:['📰','Bảng tin'], lich:['📅','Lịch nhắc']};
function caiDatTB(u=S.me){ S.caiTB=S.caiTB||{}; S.caiTB[u]=S.caiTB[u]||{cv:true,viec:true,chat:true}; if(S.caiTB[u].tin===undefined) S.caiTB[u].tin=true; if(S.caiTB[u].lich===undefined) S.caiTB[u].lich=true; return S.caiTB[u]; }
function baoTin(ds,loai,t,di){ S.tb=S.tb||[]; const now=new Date().toISOString();
  [...new Set(ds)].filter(u=>u&&u!==S.me).forEach(u=>S.tb.push({id:uid('tb'),u,loai,t,di,at:now,doc:false,bao:false})); }
function baoTinChat(m){ const ch=m.ch, ten=U(S.me).name, ngan=(m.t||'📎 Tệp').slice(0,70);
  if(ch.startsWith('r:')) baoTin(ch.split(':').slice(1),'chat',`${ten}: ${ngan}`,{k:'chat',ch});
  else if(ch.startsWith('n:')) baoTin(NH(ch.slice(2)).tv.filter(u=>!(m.tag||[]).includes(u)),'chat',`${ten} trong nhóm “${tenKenh(ch)}”: ${ngan}`,{k:'chat',ch});
  if((m.tag||[]).length) baoTin(m.tag,'chat',`${ten} nhắc bạn trong ${tenKenh(ch)}: ${ngan}`,{k:'chat',ch}); }
const tbCuaToi = () => (S.tb||[]).filter(x=>x.u===S.me && caiDatTB()[x.loai]!==false);
const soTB = () => tbCuaToi().filter(x=>!x.doc).length;
function docTBTheo(f){ let doi=false; (S.tb||[]).forEach(x=>{ if(x.u===S.me&&!x.doc&&x.di&&f(x.di)){ x.doc=true; doi=true; } }); if(doi){ luu(); const n=soTB(), b=$('#nut-tb'); if(b) b.innerHTML='🔔'+(n?`<span class="so-tb">${n}</span>`:''); } }
function moTB(id){ const x=S.tb.find(t=>t.id===id); if(!x) return; x.doc=true; luu(); dongHop(); diToi(x.di); }
function diToi(d){ if(!d) return;
  if(d.k==='cv'){ if(location.hash!=='#congvan'){ location.hash='#congvan'; setTimeout(()=>moCV(d.id),80); } else { ve(); moCV(d.id); } }
  else if(d.k==='viec') moViec(d.id); else if(d.k==='chat') moKenh(d.ch);
  else if(d.k==='lich'){ UI.lichNgay=d.ngay; UI.lichThang=d.ngay.slice(0,7); if(location.hash!=='#lich') location.hash='#lich'; else ve(); }
  else if(d.k==='tin'){ const cuon=()=>document.getElementById('tin-'+d.id)?.scrollIntoView({block:'start'}); if(location.hash!=='#bangtin'){ location.hash='#bangtin'; setTimeout(cuon,120); } else { ve(); cuon(); } } }
function moHopTB(){ const ds=tbCuaToi().slice().sort((a,b)=>b.at.localeCompare(a.at)), cd=caiDatTB(), n=soTB();
  moHop(`<div class="dau"><h2 style="margin:0">🔔 Thông báo${n?` (${n} mới)`:''}</h2>${n?'<button class="nut nho" style="margin-left:auto" onclick="docHetTB()">Đã đọc hết</button>':''}<button class="nut" style="${n?'':'margin-left:auto'}" onclick="dongHop()">Đóng</button></div><div class="than">
    ${ds.slice(0,40).map(x=>`<div class="dong-viec ${x.doc?'':'tb-moi'}" onclick="moTB('${x.id}')"><span>${LOAI_TB[x.loai][0]}</span><div class="ten"><div class="t">${esc(x.t)}</div><div class="phu">${LOAI_TB[x.loai][1]} · ${gioVN(x.at)}</div></div>${x.doc?'':'<span class="cham-moi" title="Chưa đọc"></span>'}</div>`).join('')||'<div>Chưa có thông báo.</div>'}
    <h3 style="margin-top:16px">Nhận thông báo về</h3>
    <div class="hang">${Object.entries(LOAI_TB).map(([k,[ic,t]])=>`<button class="nut ${cd[k]?'chinh':''}" onclick="caiDatTB()['${k}']=!caiDatTB()['${k}'];luu();ve();moHopTB()">${cd[k]?'✓':'✕'} ${ic} ${t}</button>`).join('')}</div>
    <div style="margin-top:12px">${quyenTB()}</div>
    <div class="ghi-chu" style="margin-top:10px">Chat chỉ báo khi có <b>tin riêng, tin trong nhóm, hoặc có người @nhắc tên bạn</b>. Tin chung của kênh phòng / đơn vị chỉ hiện số chưa đọc, để đỡ phiền.</div></div>`,'min(560px,96vw)'); }
function docHetTB(){ tbCuaToi().forEach(x=>x.doc=true); luu(); ve(); moHopTB(); }
function quyenTB(){ if(!('Notification' in window)) return '<div class="ghi-chu">Trình duyệt này chưa cho hiện thông báo ra màn hình. Bản thật: cài app lên màn hình chính điện thoại để nhận.</div>';
  if(Notification.permission==='granted') return '✅ <b>Đã bật thông báo ra màn hình trên máy này.</b>';
  if(Notification.permission==='denied') return '<b>Máy này đang chặn thông báo.</b> Vào cài đặt trình duyệt → Thông báo → cho phép trang này.';
  return '<button class="nut chinh to" onclick="xinQuyenTB()">🔔 Bật thông báo ra màn hình trên máy này</button>'; }
function xinQuyenTB(){ try{ Promise.resolve(Notification.requestPermission()).then(()=>moHopTB()).catch(()=>toast('Không bật được thông báo ở đây')); }catch(e){ toast('Không bật được thông báo ở đây'); } }
/* thông báo mới (chưa báo) → hiện khung nổi trong app + thông báo hệ thống */
function baoHeThong(){ if(document.getElementById("ky-man")) return; const moi=tbCuaToi().filter(x=>!x.doc&&!x.bao); if(!moi.length) return; moi.forEach(x=>x.bao=true); luu(); hienPopTB(moi);
  try{ if('Notification' in window && Notification.permission==='granted'){
    const tieu=moi.length===1?'Văn phòng số – '+LOAI_TB[moi[0].loai][1]:`Văn phòng số – ${moi.length} thông báo mới`, noi=moi.slice(-3).map(x=>x.t).join('\n');
    const thuong=()=>{ try{ const n=new Notification(tieu,{body:noi,icon:'icon-192.png'}); n.onclick=()=>{ window.focus(); moHopTB(); }; }catch(e){} };
    if(navigator.serviceWorker&&navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(r=>r?r.showNotification(tieu,{body:noi,icon:'icon-192.png',tag:'vps'}):thuong()).catch(thuong); else thuong(); } }catch(e){} }
function hienPopTB(moi){ $('#pop-tb')?.remove(); const d=document.createElement('div'); d.id='pop-tb'; d.className='pop-tb';
  d.innerHTML=`<b>🔔 ${moi.length} thông báo mới</b>${moi.slice(-3).reverse().map(x=>`<div class="pop-dong">${LOAI_TB[x.loai][0]} ${esc(x.t)}</div>`).join('')}<div class="hang" style="margin-top:8px;justify-content:flex-end"><button class="nut nho">Để sau</button><button class="nut nho chinh">Xem</button></div>`;
  const [sau,xem]=d.querySelectorAll('button'); sau.onclick=()=>d.remove(); xem.onclick=()=>{ d.remove(); moHopTB(); };
  document.body.appendChild(d); setTimeout(()=>d.remove(),10000); }
