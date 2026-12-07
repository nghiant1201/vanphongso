/* ===== THÔNG BÁO =====
   Bản mẫu: chuông trong app + thông báo hệ thống của trình duyệt (khi đổi vai = giả lập người nhận mở máy).
   Bản thật trên VPS: Web Push qua service worker — điện thoại Android, máy tính (Chrome/Edge) nhận cả khi đã đóng app;
   iPhone cần iOS 16.4+ và đã "Thêm vào màn hình chính". */
const LOAI_TB = {cv:['📄','Công văn'], viec:['✅','Việc được giao'], chat:['💬','Chat'], tin:['📰','Bảng tin'], lich:['📅','Lịch nhắc'], tt:['💰','Đề nghị thanh toán'], tr:['📑','Tờ trình'], dx:['📝','Đề nghị, Đề xuất']};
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
  else if(d.k==='tt'||d.k==='tr'){ const h=d.k==='tt'?'#thanhtoan':'#totrinh', mo=()=>d.k==='tt'?moTT(d.id):moTTr(d.id); if(location.hash!==h){ location.hash=h; setTimeout(mo,80); } else { ve(); mo(); } }
  else if(d.k==='ketnoi'){ moLienHe('den'); }
  else if(d.k==='dx'){ if(typeof diToiDX==='function') diToiDX(d.id); }
  else if(d.k==='nghi'){ if(typeof diToiNghi==='function') diToiNghi(d.id); }
  else if(d.k==='viec') moViec(d.id); else if(d.k==='chat') moKenh(d.ch);
  else if(d.k==='lich'){ UI.lichNgay=d.ngay; UI.lichThang=d.ngay.slice(0,7); if(location.hash!=='#lich') location.hash='#lich'; else ve();
    if(d.id&&typeof LH==='function'&&LH(d.id)) setTimeout(()=>moLich(d.id,d.ngay),80); }   /* bản 58: mở thẳng lịch họp để trả lời */
  else if(d.k==='lichld'){ UI.ldTab=d.tab||'dk'; const mo=()=>{ if(d.id&&typeof timDK==='function'&&timDK(d.id)) moDK(d.id); }; if(location.hash!=='#lichld'){ location.hash='#lichld'; setTimeout(mo,80); } else { ve(); mo(); } }
  else if(d.k==='tin'){ const cuon=()=>document.getElementById('tin-'+d.id)?.scrollIntoView({block:'start'}); if(location.hash!=='#bangtin'){ location.hash='#bangtin'; setTimeout(cuon,120); } else { ve(); cuon(); } } }
/* Thông báo – 2 nơi xem chung 1 bộ lọc: hộp chuông (k='h', xem nhanh) và trang #thongbao (k='p', tìm theo tháng / năm / khoảng ngày)
   trạng thái lọc mỗi nơi: {tab:'moi'|'tat'|'cai', loai, tim, so, ky:''|'hn'|'7n'|'30n'|'YYYY'|'YYYY-MM'|'kh', tu, den} */
const TBS = k => { UI.tbS=UI.tbS||{}; return UI.tbS[k]||(UI.tbS[k]={tab:'tat',loai:'',tim:'',so:30,ky:'',tu:'',den:''}); };
function moHopTB(tab){ UI.tbS=UI.tbS||{}; UI.tbS.h={tab:tab||(soTB()?'moi':'tat'),loai:'',tim:'',so:30,ky:'',tu:'',den:''}; veHopTB(); }
const ngayKhoa = iso => { const d=new Date(iso), p=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; };
function tenNgayTB(k){ const hn=homNay(), q=new Date(hn+'T12:00:00'); q.setDate(q.getDate()-1); const hq=q.toISOString().slice(0,10);
  if(k===hn) return 'Hôm nay'; if(k===hq) return 'Hôm qua'; const d=new Date(k+'T12:00:00');
  return `${['Chủ nhật','Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7'][d.getDay()]}, ${k.slice(8,10)}/${k.slice(5,7)}${k.slice(0,4)!==hn.slice(0,4)?'/'+k.slice(0,4):''}`; }
const ngayLui = n => { const d=new Date(homNay()+'T12:00:00'); d.setDate(d.getDate()-n); return d.toISOString().slice(0,10); };
const ddmm = d => d?`${d.slice(8,10)}/${d.slice(5,7)}/${d.slice(0,4)}`:'…';
function tenKyTB(st){ const k=st.ky; if(!k) return 'Mọi thời gian'; if(k==='hn') return 'Hôm nay'; if(k==='7n') return '7 ngày qua'; if(k==='30n') return '30 ngày qua';
  if(k==='kh') return `Từ ${ddmm(st.tu)} đến ${ddmm(st.den)}`; if(k.length===4) return 'Năm '+k; return `Tháng ${+k.slice(5,7)}/${k.slice(0,4)}`; }
function locKyTB(ds,st){ const k=st.ky; if(!k) return ds; const hn=homNay();
  return ds.filter(x=>{ const d=ngayKhoa(x.at);
    if(k==='hn') return d===hn; if(k==='7n') return d>=ngayLui(6); if(k==='30n') return d>=ngayLui(29);
    if(k==='kh') return (!st.tu||d>=st.tu)&&(!st.den||d<=st.den);
    return d.startsWith(k); }); }
function dsTBGoc(k){ const st=TBS(k); let ds=tbCuaToi().slice().sort((a,b)=>b.at.localeCompare(a.at));
  if(st.tab==='moi') ds=ds.filter(x=>!x.doc);
  if(st.loai) ds=ds.filter(x=>x.loai===st.loai);
  if(st.tim) ds=ds.filter(x=>khopTim(x.t,st.tim));
  return ds; }
const dsTBLoc = k => locKyTB(dsTBGoc(k),TBS(k));
function veDsTB(k){ const st=TBS(k), ds=dsTBLoc(k), xem=ds.slice(0,st.so); let ngay='', thang='', h='';
  xem.forEach(x=>{ const d=ngayKhoa(x.at);
    if(k==='p'&&d.slice(0,7)!==thang&&d.slice(0,7)!==homNay().slice(0,7)){ thang=d.slice(0,7); h+=`<div class="tb-thang">Tháng ${+thang.slice(5,7)}/${thang.slice(0,4)}</div>`; }
    if(d!==ngay){ ngay=d; h+=`<div class="tb-ngay">${tenNgayTB(d)}</div>`; }
    h+=`<div class="dong-viec ${x.doc?'':'tb-moi'}" onclick="moTB('${x.id}')"><span>${LOAI_TB[x.loai][0]}</span><div class="ten"><div class="t">${st.tim&&window.toDam?toDam(x.t,st.tim):esc(x.t)}</div><div class="phu">${LOAI_TB[x.loai][1]} · ${gioVN(x.at)}</div></div>${x.doc?'':'<span class="cham-moi" title="Chưa đọc"></span>'}</div>`; });
  if(!ds.length) h=`<div class="tb-trong">${st.tab==='moi'&&!st.loai&&!st.tim&&!st.ky?`✅ Không còn thông báo chưa đọc. Xem lại các thông báo cũ ở tab <a onclick="TBS('${k}').tab='tat';${k==='h'?'veHopTB()':'ve()'}"><b>${k==='h'?'Lịch sử':'Tất cả'}</b></a>.`:'Không có thông báo nào khớp.'}</div>`;
  if(ds.length>xem.length) h+=`<button class="nut" style="width:100%;margin-top:8px" onclick="TBS('${k}').so+=30;capNhatTB('${k}')">Xem thêm ${Math.min(30,ds.length-xem.length)} thông báo cũ hơn${ds.length-xem.length>30?` (còn ${ds.length-xem.length})`:''}</button>`;
  else if(ds.length>5) h+=`<div class="tb-trong">Đã hiện hết ${ds.length} thông báo.</div>`;
  return h; }
function capNhatTB(k){ const b=$('#tb-ds-'+k); if(b) b.innerHTML=veDsTB(k); const c=$('#tb-so-'+k); if(c) c.textContent=dsTBLoc(k).length; }
function chipTB(k,veLai){ const st=TBS(k), cd=caiDatTB(), goc=tbCuaToi().filter(x=>st.tab!=='moi'||!x.doc), dem=l=>locKyTB(goc.filter(x=>x.loai===l),st).length;
  return `<div class="tb-chip"><a class="${!st.loai?'on':''}" onclick="TBS('${k}').loai='';TBS('${k}').so=30;${veLai}">Tất cả</a>${Object.entries(LOAI_TB).filter(([l])=>cd[l]!==false&&dem(l)).map(([l,[ic,tt]])=>`<a class="${st.loai===l?'on':''}" onclick="TBS('${k}').loai='${l}';TBS('${k}').so=30;${veLai}">${ic} ${tt} <b>${dem(l)}</b></a>`).join('')}</div>`; }
function veHopTB(){ const st=TBS('h'), n=soTB(), tat=tbCuaToi().length, t=st.tab, cd=caiDatTB();
  moHop(`<div class="dau"><h2 style="margin:0">🔔 Thông báo</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">
    <div class="tab tab-tb"><a class="${t==='moi'?'on':''}" onclick="TBS('h').tab='moi';TBS('h').so=30;veHopTB()">Chưa đọc${n?` <span class="so-tab">${n}</span>`:''}</a><a class="${t==='tat'?'on':''}" onclick="TBS('h').tab='tat';TBS('h').so=30;veHopTB()">🕘 Lịch sử <span class="so-tab xam">${tat}</span></a><a class="${t==='cai'?'on':''}" onclick="TBS('h').tab='cai';veHopTB()">⚙️ Cài đặt</a></div>
    ${t==='cai'?`<h3 style="margin-top:4px">Nhận thông báo về</h3>
    <div class="hang">${Object.entries(LOAI_TB).map(([k,[ic,tt]])=>`<button class="nut ${cd[k]?'chinh':''}" onclick="caiDatTB()['${k}']=!caiDatTB()['${k}'];luu();ve();veHopTB()">${cd[k]?'✓':'✕'} ${ic} ${tt}</button>`).join('')}</div>
    <div style="margin-top:12px">${quyenTB()}</div>
    <div class="ghi-chu" style="margin-top:10px">Chat chỉ báo khi có <b>tin riêng, tin trong nhóm, hoặc có người @nhắc tên bạn</b>. Tin chung của kênh phòng / đơn vị chỉ hiện số chưa đọc, để đỡ phiền.</div>
    <div class="ghi-chu" style="margin-top:6px">Tắt một loại thì thông báo loại đó cũng ẩn khỏi Lịch sử; bật lại là thấy lại.</div>`
    :`<div class="hang tb-loc"><input id="tb-tim-h" class="o-nhap" placeholder="🔍 Tìm trong thông báo…" value="${esc(st.tim||'')}" oninput="TBS('h').tim=this.value.trim();TBS('h').so=30;capNhatTB('h')">
      ${t==='moi'&&n?'<button class="nut nho" onclick="docHetTB()">✓ Đã đọc hết</button>':''}</div>
    ${chipTB('h','veHopTB()')}
    <div id="tb-ds-h">${veDsTB('h')}</div>
    <a class="nut tb-den-trang" href="#thongbao" onclick="dongHop()">📂 Tìm thông báo cũ theo tháng, năm, khoảng ngày →</a>`}</div>`,'min(560px,96vw)'); }
/* ---------- TRANG Thông báo: cột thời gian (năm → tháng) + bộ lọc ---------- */
function datKyTB(ky){ const st=TBS('p'); st.ky=ky; st.so=30; if(ky&&ky.length===4) (UI.tbNamMo=UI.tbNamMo||{})[ky]=true; ve(); window.scrollTo&&window.scrollTo(0,0); }
function locKhoangTB(){ const st=TBS('p'); st.tu=$('#tb-tu')?.value||''; st.den=$('#tb-den')?.value||''; if(st.tu&&st.den&&st.tu>st.den){ toast('Ngày bắt đầu phải trước ngày kết thúc'); return; } st.ky='kh'; st.so=30; ve(); }
function trangThongBao(){ const st=TBS('p'); if(st.tab==='cai') st.tab='tat'; const goc=dsTBGoc('p'), n=soTB(), hn=homNay();
  const nam={}; goc.forEach(x=>{ const d=ngayKhoa(x.at), y=d.slice(0,4), m=d.slice(0,7); nam[y]=nam[y]||{n:0,thang:{}}; nam[y].n++; nam[y].thang[m]=(nam[y].thang[m]||0)+1; });
  const dsNam=Object.keys(nam).sort().reverse(); UI.tbNamMo=UI.tbNamMo||{}; if(!Object.keys(UI.tbNamMo).length&&dsNam[0]) UI.tbNamMo[dsNam[0]]=true;
  const dem=ky=>locKyTB(goc,{...st,ky}).length;
  const muc=(ky,ten,so)=>`<a class="tb-moc-muc ${st.ky===ky?'on':''}" onclick="datKyTB('${ky}')"><span>${ten}</span><b>${so}</b></a>`;
  const moc=`<aside class="the tb-moc"><div class="tb-moc-dau">🗓️ Theo thời gian</div>
      ${muc('','Mọi thời gian',goc.length)}${muc('hn','Hôm nay',dem('hn'))}${muc('7n','7 ngày qua',dem('7n'))}${muc('30n','30 ngày qua',dem('30n'))}
      ${dsNam.map(y=>{ const mo=!!UI.tbNamMo[y]; return `<div class="tb-nam"><a class="tb-moc-muc nam ${st.ky===y?'on':''}" onclick="datKyTB('${y}')"><span><i onclick="event.stopPropagation();UI.tbNamMo['${y}']=${!mo};ve()">${mo?'▾':'▸'}</i> Năm ${y}</span><b>${nam[y].n}</b></a>
        ${mo?Object.keys(nam[y].thang).sort().reverse().map(m=>muc(m,'Tháng '+(+m.slice(5,7)),nam[y].thang[m])).join(''):''}</div>`; }).join('')}
      <div class="tb-moc-dau" style="margin-top:12px">Khoảng ngày</div>
      <label class="nhan-o">Từ ngày</label><input type="date" id="tb-tu" class="o-nhap" value="${st.tu||''}" max="${hn}">
      <label class="nhan-o">Đến ngày</label><input type="date" id="tb-den" class="o-nhap" value="${st.den||''}" max="${hn}">
      <button class="nut chinh" style="width:100%;margin-top:8px" onclick="locKhoangTB()">Lọc khoảng ngày</button></aside>`;
  /* điện thoại: không có cột trái → 1 ô chọn thời gian */
  const chonKy=`<div class="tb-chon-ky"><select class="o-nhap" onchange="if(this.value==='kh'){TBS('p').ky='kh';ve()}else datKyTB(this.value)">
      <option value="" ${!st.ky?'selected':''}>🗓️ Mọi thời gian (${goc.length})</option><option value="hn" ${st.ky==='hn'?'selected':''}>Hôm nay (${dem('hn')})</option><option value="7n" ${st.ky==='7n'?'selected':''}>7 ngày qua (${dem('7n')})</option><option value="30n" ${st.ky==='30n'?'selected':''}>30 ngày qua (${dem('30n')})</option>
      ${dsNam.map(y=>`<optgroup label="Năm ${y}"><option value="${y}" ${st.ky===y?'selected':''}>Cả năm ${y} (${nam[y].n})</option>${Object.keys(nam[y].thang).sort().reverse().map(m=>`<option value="${m}" ${st.ky===m?'selected':''}>Tháng ${+m.slice(5,7)}/${y} (${nam[y].thang[m]})</option>`).join('')}</optgroup>`).join('')}
      <option value="kh" ${st.ky==='kh'?'selected':''}>Chọn khoảng ngày…</option></select>
      ${st.ky==='kh'?`<div class="luoi-lich hai" style="margin-top:6px"><div><label class="nhan-o">Từ ngày</label><input type="date" id="tb-tu" class="o-nhap" value="${st.tu||''}" max="${hn}"></div><div><label class="nhan-o">Đến ngày</label><input type="date" id="tb-den" class="o-nhap" value="${st.den||''}" max="${hn}"></div></div><button class="nut chinh" style="width:100%;margin-top:6px" onclick="locKhoangTB()">Lọc</button>`:''}</div>`;
  return `<div class="tb-trang">${moc}<div class="the">
    <div class="tab tab-tb"><a class="${st.tab==='moi'?'on':''}" onclick="TBS('p').tab='moi';TBS('p').so=30;ve()">Chưa đọc${n?` <span class="so-tab">${n}</span>`:''}</a><a class="${st.tab==='tat'?'on':''}" onclick="TBS('p').tab='tat';TBS('p').so=30;ve()">Tất cả <span class="so-tab xam">${tbCuaToi().length}</span></a></div>
    ${chonKy}
    <div class="hang tb-loc"><input id="tb-tim-p" class="o-nhap" placeholder="🔍 Tìm trong thông báo…" value="${esc(st.tim||'')}" oninput="TBS('p').tim=this.value.trim();TBS('p').so=30;capNhatTB('p')">${n?'<button class="nut nho" onclick="docHetTB(1)" title="Đánh dấu đã đọc hết">✓ Đọc hết</button>':''}<button class="nut nho" onclick="moHopTB('cai')" title="Cài đặt nhận thông báo">⚙️</button></div>
    ${chipTB('p','ve()')}
    <div class="tb-dang-xem">Đang xem: <b>${tenKyTB(st)}</b> · <b id="tb-so-p">${dsTBLoc('p').length}</b> thông báo ${st.ky||st.loai||st.tim?`<a onclick="Object.assign(TBS('p'),{ky:'',loai:'',tim:'',so:30});ve()">✕ Bỏ lọc</a>`:''}</div>
    <div id="tb-ds-p">${veDsTB('p')}</div></div></div>`; }
function docHetTB(trang){ tbCuaToi().forEach(x=>x.doc=true); luu(); ve(); if(!trang) veHopTB(); toast(trang?'Đã đánh dấu đọc hết':'Đã đánh dấu đọc hết – xem lại ở tab Lịch sử'); }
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
