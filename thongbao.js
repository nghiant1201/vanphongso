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
  else if(d.k==='ketnoi'){ moLienHe('den'); }
  else if(d.k==='viec') moViec(d.id); else if(d.k==='chat') moKenh(d.ch);
  else if(d.k==='lich'){ UI.lichNgay=d.ngay; UI.lichThang=d.ngay.slice(0,7); if(location.hash!=='#lich') location.hash='#lich'; else ve(); }
  else if(d.k==='tin'){ const cuon=()=>document.getElementById('tin-'+d.id)?.scrollIntoView({block:'start'}); if(location.hash!=='#bangtin'){ location.hash='#bangtin'; setTimeout(cuon,120); } else { ve(); cuon(); } } }
/* hộp thông báo: Chưa đọc · Lịch sử (tất cả, theo ngày, lọc loại, tìm) · Cài đặt */
function moHopTB(tab){ UI.tbTab=tab||(soTB()?'moi':'tat'); UI.tbLoai=''; UI.tbTim=''; UI.tbSo=30; veHopTB(); }
const ngayKhoa = iso => { const d=new Date(iso), p=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; };
function tenNgayTB(k){ const hn=homNay(), q=new Date(hn+'T12:00:00'); q.setDate(q.getDate()-1); const hq=q.toISOString().slice(0,10);
  if(k===hn) return 'Hôm nay'; if(k===hq) return 'Hôm qua'; const d=new Date(k+'T12:00:00');
  return `${['Chủ nhật','Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7'][d.getDay()]}, ${k.slice(8,10)}/${k.slice(5,7)}${k.slice(0,4)!==hn.slice(0,4)?'/'+k.slice(0,4):''}`; }
function dsTBLoc(){ let ds=tbCuaToi().slice().sort((a,b)=>b.at.localeCompare(a.at));
  if(UI.tbTab==='moi') ds=ds.filter(x=>!x.doc);
  if(UI.tbLoai) ds=ds.filter(x=>x.loai===UI.tbLoai);
  if(UI.tbTim) ds=ds.filter(x=>khopTim(x.t,UI.tbTim));
  return ds; }
function veDsTB(){ const ds=dsTBLoc(), xem=ds.slice(0,UI.tbSo); let ngay='', h='';
  xem.forEach(x=>{ const k=ngayKhoa(x.at); if(k!==ngay){ ngay=k; h+=`<div class="tb-ngay">${tenNgayTB(k)}</div>`; }
    h+=`<div class="dong-viec ${x.doc?'':'tb-moi'}" onclick="moTB('${x.id}')"><span>${LOAI_TB[x.loai][0]}</span><div class="ten"><div class="t">${UI.tbTim&&window.toDam?toDam(x.t,UI.tbTim):esc(x.t)}</div><div class="phu">${LOAI_TB[x.loai][1]} · ${gioVN(x.at)}</div></div>${x.doc?'':'<span class="cham-moi" title="Chưa đọc"></span>'}</div>`; });
  if(!ds.length) h=`<div class="tb-trong">${UI.tbTab==='moi'&&!UI.tbLoai&&!UI.tbTim?'✅ Không còn thông báo chưa đọc. Xem lại các thông báo cũ ở tab <a onclick="UI.tbTab=\'tat\';veHopTB()"><b>Lịch sử</b></a>.':'Không có thông báo nào khớp.'}</div>`;
  if(ds.length>xem.length) h+=`<button class="nut" style="width:100%;margin-top:8px" onclick="UI.tbSo+=30;capNhatTB()">Xem thêm ${Math.min(30,ds.length-xem.length)} thông báo cũ hơn${ds.length-xem.length>30?` (còn ${ds.length-xem.length})`:''}</button>`;
  else if(ds.length>5) h+=`<div class="tb-trong">Đã hiện hết ${ds.length} thông báo.</div>`;
  return h; }
function capNhatTB(){ const b=$('#tb-ds'); if(b) b.innerHTML=veDsTB(); }
function veHopTB(){ const cd=caiDatTB(), n=soTB(), tat=tbCuaToi().length, t=UI.tbTab;
  const dem=k=>tbCuaToi().filter(x=>x.loai===k&&(t!=='moi'||!x.doc)).length;
  moHop(`<div class="dau"><h2 style="margin:0">🔔 Thông báo</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">
    <div class="tab tab-tb"><a class="${t==='moi'?'on':''}" onclick="UI.tbTab='moi';UI.tbSo=30;veHopTB()">Chưa đọc${n?` <span class="so-tab">${n}</span>`:''}</a><a class="${t==='tat'?'on':''}" onclick="UI.tbTab='tat';UI.tbSo=30;veHopTB()">🕘 Lịch sử <span class="so-tab xam">${tat}</span></a><a class="${t==='cai'?'on':''}" onclick="UI.tbTab='cai';veHopTB()">⚙️ Cài đặt</a></div>
    ${t==='cai'?`<h3 style="margin-top:4px">Nhận thông báo về</h3>
    <div class="hang">${Object.entries(LOAI_TB).map(([k,[ic,tt]])=>`<button class="nut ${cd[k]?'chinh':''}" onclick="caiDatTB()['${k}']=!caiDatTB()['${k}'];luu();ve();veHopTB()">${cd[k]?'✓':'✕'} ${ic} ${tt}</button>`).join('')}</div>
    <div style="margin-top:12px">${quyenTB()}</div>
    <div class="ghi-chu" style="margin-top:10px">Chat chỉ báo khi có <b>tin riêng, tin trong nhóm, hoặc có người @nhắc tên bạn</b>. Tin chung của kênh phòng / đơn vị chỉ hiện số chưa đọc, để đỡ phiền.</div>
    <div class="ghi-chu" style="margin-top:6px">Tắt một loại thì thông báo loại đó cũng ẩn khỏi Lịch sử; bật lại là thấy lại.</div>`
    :`<div class="hang tb-loc"><input id="tb-tim" class="o-nhap" placeholder="🔍 Tìm trong thông báo…" value="${esc(UI.tbTim||'')}" oninput="UI.tbTim=this.value.trim();UI.tbSo=30;capNhatTB()">
      ${t==='moi'&&n?'<button class="nut nho" onclick="docHetTB()">✓ Đã đọc hết</button>':''}</div>
    <div class="tb-chip"><a class="${!UI.tbLoai?'on':''}" onclick="UI.tbLoai='';UI.tbSo=30;veHopTB()">Tất cả</a>${Object.entries(LOAI_TB).filter(([k])=>cd[k]!==false&&dem(k)).map(([k,[ic,tt]])=>`<a class="${UI.tbLoai===k?'on':''}" onclick="UI.tbLoai='${k}';UI.tbSo=30;veHopTB()">${ic} ${tt} <b>${dem(k)}</b></a>`).join('')}</div>
    <div id="tb-ds">${veDsTB()}</div>`}</div>`,'min(560px,96vw)'); }
function docHetTB(){ tbCuaToi().forEach(x=>x.doc=true); luu(); ve(); veHopTB(); toast('Đã đánh dấu đọc hết – xem lại ở tab Lịch sử'); }
function quyenTB(){ if(!('Notification' in window)) return '<div class="ghi-chu">Trình duyệt này chưa cho hiện thông báo ra màn hình. Bản thật: cài app lên màn hình chính điện thoại để nhận.</div>';
  if(Notification.permission==='granted') return '✅ <b>Đã bật thông báo ra màn hình trên máy này.</b>';
  if(Notification.permission==='denied') return '<b>Máy này đang chặn thông báo.</b> Vào cài đặt trình duyệt → Thông báo → cho phép trang này.';
  return '<button class="nut chinh to" onclick="xinQuyenTB()">🔔 Bật thông báo ra màn hình trên máy này</button>'; }
function xinQuyenTB(){ try{ Promise.resolve(Notification.requestPermission()).then(()=>moHopTB('cai')).catch(()=>toast('Không bật được thông báo ở đây')); }catch(e){ toast('Không bật được thông báo ở đây'); } }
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
