/* ===== THÔNG BÁO =====
   Bản mẫu: chuông trong app + thông báo hệ thống của trình duyệt (khi đổi vai = giả lập người nhận mở máy).
   Bản thật trên VPS: Web Push qua service worker — điện thoại Android, máy tính (Chrome/Edge) nhận cả khi đã đóng app;
   iPhone cần iOS 16.4+ và đã "Thêm vào màn hình chính". */
const LOAI_TB = {cv:['📄','Công văn'], viec:['✅','Việc được giao'], chat:['💬','Chat'], tin:['📰','Bảng tin'], lich:['📅','Lịch nhắc'], tt:['💰','Đề nghị thanh toán'], tr:['📑','Tờ trình'], dx:['📝','Đề nghị, Đề xuất']};
function caiDatTB(u=S.me){ S.caiTB=S.caiTB||{}; const c=S.caiTB[u]=S.caiTB[u]||{}; Object.keys(LOAI_TB).forEach(k=>{ if(c[k]===undefined) c[k]=true; }); return c; }   /* bản 104: loại chưa chọn = BẬT (trước đây nút hiện ✕ cho thanh toán / tờ trình / đề xuất dù vẫn báo) */
function baoTin(ds,loai,t,di,them){ S.tb=S.tb||[]; const now=new Date().toISOString();
  [...new Set(ds)].filter(u=>u&&u!==S.me).forEach(u=>S.tb.push(Object.assign({id:uid('tb'),u,loai,t,di,at:now,doc:false,bao:false},them||{}))); }
/* bản 114 (anh chốt 08/12/2026 "báo như Zalo"): tin thường trong KÊNH PHÒNG / ĐƠN VỊ cũng báo mọi thành viên kênh (thanhVienDV – không báo cấp trên chỉ xem qua phạm vi).
   Gộp: 1 người gửi liên tục trong 1 kênh chỉ báo 1 lần / 20 giây – điện thoại vẫn gộp chung 1 thông báo theo hội thoại (đỡ dội + đỡ phình dữ liệu). Mỗi người tự TẮT BÁO từng kênh / nhóm / chat riêng (caiTB[u].tatKenh[ch]);
   tin @nhắc tên (nhac:1) vẫn báo dù đã tắt – như Zalo. Máy chủ đọc caiTB[u].tatKenh để không đẩy. */
const TB_KENH_GOP = 20000;
const kenhTatTB = (ch,u) => { const c=caiDatTB(u||S.me); return !!(c.tatKenh&&c.tatKenh[ch]); };
function tatKenhTB(ch){ const c=caiDatTB(S.me); c.tatKenh=c.tatKenh||{}; if(c.tatKenh[ch]) delete c.tatKenh[ch]; else c.tatKenh[ch]=1; luu();
  toast(c.tatKenh[ch]?'🔕 Đã tắt thông báo hội thoại này – vẫn báo khi có người @nhắc tên bạn hoặc @Tất cả':'🔔 Đã bật lại thông báo hội thoại này'); ve(); }
function baoTinChat(m){ const ch=m.ch, ten=tenNg(S.me), ngan=(m.t||'📎 Tệp').slice(0,70);
  /* bản 117: @Tất cả ⇒ mọi thành viên nhận báo dạng nhắc (nhac:1) – vượt cả tắt báo hội thoại, máy chủ vẫn đẩy */
  if(m.tatCa&&typeof nguoiTatCaCT==='function'){ baoTin(nguoiTatCaCT(ch),'chat',`📢 ${ten} nhắc tất cả trong ${tenKenh(ch)}: ${ngan}`,{k:'chat',ch},{nhac:1,tatCa:1}); return; }
  if(ch.startsWith('r:')) baoTin(ch.split(':').slice(1),'chat',`${ten}: ${ngan}`,{k:'chat',ch});
  else if(ch.startsWith('n:')) baoTin(NH(ch.slice(2)).tv.filter(u=>!(m.tag||[]).includes(u)),'chat',`${ten} trong nhóm “${tenKenh(ch)}”: ${ngan}`,{k:'chat',ch});
  else if(ch.startsWith('k:')&&!kenhKhoa(ch)&&typeof thanhVienDV==='function'){ UI.tbKenhLuc=UI.tbKenhLuc||{}; const l=UI.tbKenhLuc[ch]||0, bay=Date.now();
    if(bay-l>=TB_KENH_GOP){ UI.tbKenhLuc[ch]=bay; baoTin(thanhVienDV(ch.slice(2)).filter(u=>!(m.tag||[]).includes(u)),'chat',`${ten} trong “${tenKenh(ch)}”: ${ngan}`,{k:'chat',ch},{kenh:1}); } }
  if((m.tag||[]).length) baoTin(m.tag,'chat',`${ten} nhắc bạn trong ${tenKenh(ch)}: ${ngan}`,{k:'chat',ch},{nhac:1}); }
const tbCuaToi = () => (S.tb||[]).filter(x=>x.u===S.me && caiDatTB()[x.loai]!==false && !(x.loai==='chat'&&!x.nhac&&x.di&&x.di.ch&&kenhTatTB(x.di.ch)));
const soTB = () => tbCuaToi().filter(x=>!x.doc).length;
function docTBTheo(f){ let doi=false; (S.tb||[]).forEach(x=>{ if(x.u===S.me&&!x.doc&&x.di&&f(x.di)){ x.doc=true; doi=true; } }); if(doi){ luu(); capHuyHieuTB(); const n=soTB(), b=$('#nut-tb'); if(b) b.innerHTML='🔔'+(n?`<span class="so-tb">${n}</span>`:''); } }
function moTB(id){ const x=S.tb.find(t=>t.id===id); if(!x) return; x.doc=true; luu(); dongHop(); diToi(x.di); }
function diToi(d){ if(!d) return;
  if(d.k==='cv'){ if(location.hash!=='#congvan'){ location.hash='#congvan'; setTimeout(()=>moCV(d.id),80); } else { ve(); moCV(d.id); } }
  else if(d.k==='tt'||d.k==='tr'){ const h=d.k==='tt'?'#thanhtoan':'#totrinh', mo=()=>d.k==='tt'?moTT(d.id):moTTr(d.id); if(location.hash!==h){ location.hash=h; setTimeout(mo,80); } else { ve(); mo(); } }
  else if(d.k==='ketnoi'){ moLienHe('den'); }
  else if(d.k==='dx'){ if(typeof diToiDX==='function') diToiDX(d.id); }
  else if(d.k==='nghi'){ if(typeof diToiNghi==='function') diToiNghi(d.id); }
  else if(d.k==='tep'){ if(typeof moTepTB==='function') moTepTB(d); }   /* bản 153: tệp bảo mật được chia sẻ – mở thẳng tệp */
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
/* người gửi thông báo: tb cũ không lưu người gửi ⇒ dò tên ở đầu nội dung (bỏ biểu tượng, "Thư ký") – tên dài nhất khớp */
function nguoiGuiTB(x){ if(x.tu) return U(x.tu); UI.tbTenC=UI.tbTenC||{}; if(x.id in UI.tbTenC) return UI.tbTenC[x.id]?U(UI.tbTenC[x.id]):null;
  const t=(x.t||'').replace(/^[^\p{L}]+/u,'').replace(/^Thư ký\s+/,''); let r=null;
  (S.users||[]).forEach(u=>{ if(u&&u.name&&t.startsWith(u.name)&&(!r||u.name.length>r.name.length)) r=u; }); UI.tbTenC[x.id]=r?r.id:null; return r; }
const khoaGomTB = x => x.loai==='chat'&&x.di&&x.di.ch ? 'c:'+x.di.ch : 'u:'+((nguoiGuiTB(x)||{}).id||('l:'+x.loai));
const dsTBLoc = k => locKyTB(dsTBGoc(k),TBS(k));
function veDsTB(k){ const st=TBS(k), ds=dsTBLoc(k), xem=ds.slice(0,st.so); let ngay='', thang='', h='';
  const dong=(x,con)=>`<div class="dong-viec ${x.doc?'':'tb-moi'} ${con?'tb-con':''}" onclick="moTB('${x.id}')"><span>${LOAI_TB[x.loai][0]}</span><div class="ten"><div class="t">${st.tim&&window.toDam?toDam(x.t,st.tim):esc(x.t)}</div><div class="phu">${LOAI_TB[x.loai][1]} · ${gioVN(x.at)}</div></div>${x.doc?'':'<span class="cham-moi" title="Chưa đọc"></span>'}</div>`;
  /* bản 212: GOM theo người gửi (chat: theo cuộc trò chuyện) trong từng ngày – dòng gộp bấm xổ xuống */
  const nhom=[]; xem.forEach(x=>{ const d=ngayKhoa(x.at); let g=nhom.find(n=>n.d===d&&n.key===khoaGomTB(x)); if(!g){ g={d,key:khoaGomTB(x),ds:[]}; nhom.push(g); } g.ds.push(x); });
  UI.tbMo=UI.tbMo||{};
  nhom.forEach(g=>{ const d=g.d, x=g.ds[0];
    if(k==='p'&&d.slice(0,7)!==thang&&d.slice(0,7)!==homNay().slice(0,7)){ thang=d.slice(0,7); h+=`<div class="tb-thang">Tháng ${+thang.slice(5,7)}/${thang.slice(0,4)}</div>`; }
    if(d!==ngay){ ngay=d; h+=`<div class="tb-ngay">${tenNgayTB(d)}</div>`; }
    if(g.ds.length===1){ h+=dong(x); return; }
    const mk=k+'|'+d+'|'+g.key, mo=!!UI.tbMo[mk]||(!!st.tim), chua=g.ds.filter(y=>!y.doc).length, u=nguoiGuiTB(x);
    const ten=x.loai==='chat'&&x.di&&x.di.ch&&!x.di.ch.startsWith('r:')?tenKenh(x.di.ch):(u?u.name:LOAI_TB[x.loai][1]);
    h+=`<div class="dong-viec tb-gom ${chua?'tb-moi':''}" onclick="UI.tbMo['${mk}']=${!mo};capNhatTB('${k}')">${u&&!(x.loai==='chat'&&x.di&&x.di.ch&&!x.di.ch.startsWith('r:'))&&typeof anh==='function'?anh(u,28):`<span>${LOAI_TB[x.loai][0]}</span>`}<div class="ten"><div class="t"><b>${esc(ten)}</b> · <b>${g.ds.length} thông báo</b>${chua?` · <b>${chua} chưa đọc</b>`:''}</div><div class="phu">${esc(x.t.slice(0,90))}${x.t.length>90?'…':''} · ${gioVN(x.at)}</div></div><span class="tb-xo">${mo?'▾':'▸'}</span>${chua?'<span class="cham-moi" title="Chưa đọc"></span>':''}</div>`;
    if(mo) h+=`<div class="tb-gom-ds">${g.ds.map(y=>dong(y,1)).join('')}</div>`; });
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
    <div style="margin-top:12px">${veDayTB()}</div>
    <div class="ghi-chu" style="margin-top:10px">Chat chỉ báo khi có <b>tin riêng, tin trong nhóm, hoặc có người @nhắc tên bạn</b>. Tin chung của kênh phòng / đơn vị chỉ hiện số chưa đọc, để đỡ phiền.</div>
    <div class="ghi-chu" style="margin-top:6px">Tắt một loại thì thông báo loại đó cũng ẩn khỏi Lịch sử; bật lại là thấy lại.</div>`
    :`<div class="hang tb-loc"><input id="tb-tim-h" class="o-nhap" placeholder="🔍 Tìm trong thông báo…" value="${esc(st.tim||'')}" oninput="TBS('h').tim=this.value.trim();TBS('h').so=30;capNhatTB('h')">
      ${t!=='cai'?nutDocHetTB(n):''}</div>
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
    <div class="hang tb-loc"><input id="tb-tim-p" class="o-nhap" placeholder="🔍 Tìm trong thông báo…" value="${esc(st.tim||'')}" oninput="TBS('p').tim=this.value.trim();TBS('p').so=30;capNhatTB('p')">${nutDocHetTB(n,1)}<button class="nut nho" onclick="moHopTB('cai')" title="Cài đặt nhận thông báo">⚙️</button></div>
    ${chipTB('p','ve()')}
    <div class="tb-dang-xem">Đang xem: <b>${tenKyTB(st)}</b> · <b id="tb-so-p">${dsTBLoc('p').length}</b> thông báo ${st.ky||st.loai||st.tim?`<a onclick="Object.assign(TBS('p'),{ky:'',loai:'',tim:'',so:30});ve()">✕ Bỏ lọc</a>`:''}</div>
    <div id="tb-ds-p">${veDsTB('p')}</div></div></div>`; }
/* bản 275 (anh 16/12/2026: "vẫn còn báo ảo phần này, làm sao vô thông báo để có nút xem hết … để ko còn hiển thị nữa"):
   số trên biểu tượng còn tính cả thông báo chưa đọc của LOẠI ĐÃ TẮT / HỘI THOẠI ĐÃ TẮT TIẾNG (app ẩn, không bao giờ đọc được) ⇒
   "Đọc hết" đánh dấu đã đọc MỌI thông báo của người đăng nhập (kể cả loại ẩn), xoá số trên biểu tượng + đóng thông báo hệ thống còn treo. */
const tbConChuaDocTB = () => { const dn=typeof nguoiDN==='function'&&nguoiDN(), u=dn?dn.id:S.me; return (S.tb||[]).filter(x=>(x.u===S.me||x.u===u)&&!x.doc); };
function xoaSoBieuTuongTB(){ try{ if(navigator.clearAppBadge) navigator.clearAppBadge().catch(()=>{});
  if(navigator.serviceWorker&&navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(r=>r&&r.getNotifications?r.getNotifications():[]).then(ds=>(ds||[]).forEach(x=>{ try{ x.close(); }catch(e){} })).catch(()=>{}); }catch(e){} }
function docHetTB(trang){ const ds=tbConChuaDocTB(); ds.forEach(x=>x.doc=true); if(ds.length) luu(); xoaSoBieuTuongTB(); ve(); if(!trang) veHopTB();
  toast(ds.length?(trang?'Đã đánh dấu đọc hết – đã xoá số trên biểu tượng app':'Đã đánh dấu đọc hết, xoá số trên biểu tượng app – xem lại ở tab Lịch sử'):'Đã xoá số trên biểu tượng app'); }
const nutDocHetTB = (n,trang) => { const an=tbConChuaDocTB().length-n;
  return n?`<button class="nut nho" onclick="docHetTB(${trang?1:''})" title="Đánh dấu đã đọc hết, xoá số trên biểu tượng app">✓ Đọc hết</button>`
    :`<button class="nut nho" onclick="docHetTB(${trang?1:''})" title="Xoá số đỏ còn hiện trên biểu tượng app ở thanh tác vụ / màn hình chính${an>0?` (còn ${an} thông báo chưa đọc thuộc loại / hội thoại đã tắt)`:''}">🧹 Xoá số đỏ</button>`; };
function quyenTB(){ if(!('Notification' in window)) return '<div class="ghi-chu">Trình duyệt này chưa cho hiện thông báo ra màn hình. Bản thật: cài app lên màn hình chính điện thoại để nhận.</div>';
  if(Notification.permission==='granted') return '✅ <b>Đã bật thông báo ra màn hình trên máy này.</b>';
  if(Notification.permission==='denied') return '<b>Máy này đang chặn thông báo.</b> Vào cài đặt trình duyệt → Thông báo → cho phép trang này.';
  return '<button class="nut chinh to" onclick="xinQuyenTB()">🔔 Bật thông báo ra màn hình trên máy này</button>'; }
function xinQuyenTB(){ try{ Promise.resolve(Notification.requestPermission()).then(()=>moHopTB('cai')).catch(()=>toast('Không bật được thông báo ở đây')); }catch(e){ toast('Không bật được thông báo ở đây'); } }
/* thông báo mới (chưa báo) → hiện khung nổi trong app + thông báo hệ thống */
/* bản 252 (anh 15/12/2026: "ko có thông báo nào sao trên này cứ hiện"): số đỏ trên biểu tượng app luôn theo đúng số trên quả chuông –
   cập nhật mỗi lần vẽ lại chuông / đọc thông báo; đang dùng app (cửa sổ được chọn) thì đóng luôn thông báo hệ thống cũ còn treo
   trong trung tâm thông báo Windows / điện thoại (chúng cũng làm hiện số trên thanh tác vụ). */
/* bản 269 (anh 16/12/2026 "thông báo app ghim ở taskbar cứ lên số ảo"): máy chủ ghi anh đã đọc hết nhưng biểu tượng vẫn có số –
   (1) số đếm theo NGƯỜI ĐĂNG NHẬP, không theo vai đang "Xem với vai"; (2) thông báo hệ thống cũ còn nằm trong trung tâm thông báo Windows /
   điện thoại cũng làm hiện số ⇒ mỗi lần đếm lại, đóng bớt thông báo hệ thống cũ chỉ giữ đúng n cái mới nhất (n = số chưa đọc; đang dùng app thì đóng hết). */
const soTBDN = () => { const dn=typeof nguoiDN==='function'&&nguoiDN(); if(!dn||dn.id===S.me) return soTB(); return (S.tb||[]).filter(x=>x.u===dn.id&&!x.doc).length; };
/* bản 272: MỘT CHỦ giữ số trên biểu tượng – mở app ở nhiều nơi (app cài + tab trình duyệt, tab đăng nhập tài khoản khác) mỗi nơi tự đặt số
   theo dữ liệu của nó ⇒ đè nhau, số chập chờn. Cửa sổ được chọn gần nhất ghi mã của mình vào localStorage; chỉ nó đặt / xoá số và dọn thông báo
   hệ thống (kể cả lúc thu nhỏ – để đọc ở điện thoại xong thì số trên máy tính vẫn tự về đúng). */
const MA_TAB_TB = Math.random().toString(36).slice(2,10), KHOA_HH_TB = 'vanphongso_huyhieu';
function nhanChuHHTB(){ try{ localStorage.setItem(KHOA_HH_TB, MA_TAB_TB); }catch(e){} }
const chuHHTB = () => { try{ const c=localStorage.getItem(KHOA_HH_TB); if(!c){ nhanChuHHTB(); return true; } return c===MA_TAB_TB; }catch(e){ return true; } };
if(typeof window!=='undefined'&&window.addEventListener){ window.addEventListener('focus',()=>{ nhanChuHHTB(); capHuyHieuTB(); });
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible'&&(typeof document.hasFocus!=='function'||document.hasFocus())){ nhanChuHHTB(); capHuyHieuTB(); } });
  window.addEventListener('pagehide',()=>{ try{ if(localStorage.getItem(KHOA_HH_TB)===MA_TAB_TB) localStorage.removeItem(KHOA_HH_TB); }catch(e){} });   /* chủ đóng ⇒ nơi còn mở nhận thay ở lần đếm kế */
  if(typeof document.hasFocus!=='function'||document.hasFocus()) nhanChuHHTB(); }
function capHuyHieuTB(){ try{ if(typeof navigator==='undefined'||typeof nguoiDN!=='function'||!nguoiDN()) return;
  if(!chuHHTB()) return;
  const n=soTBDN();
  if(navigator.setAppBadge) (n?navigator.setAppBadge(n):navigator.clearAppBadge?navigator.clearAppBadge():Promise.resolve()).catch(()=>{});
  const dangDung=document.visibilityState==='visible'&&(typeof document.hasFocus!=='function'||document.hasFocus()), giu=dangDung?0:Math.min(n,1);   /* bản 290: chỉ giữ 1 thông báo hệ thống (tag 'vps') */
  if(navigator.serviceWorker&&navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(r=>r&&r.getNotifications?r.getNotifications():[])
    .then(ds=>(ds||[]).slice().sort((a,b)=>(b.timestamp||0)-(a.timestamp||0)).slice(giu).forEach(x=>{ try{ x.close(); }catch(e){} })).catch(()=>{}); }catch(e){} }
function baoHeThong(){ capHuyHieuTB(); if(document.getElementById("ky-man")) return; const moi=tbCuaToi().filter(x=>!x.doc&&!x.bao); if(!moi.length) return; moi.forEach(x=>x.bao=true); luu(); hienPopTB(moi);
  if(DAY.bat) return;   /* bản 104: máy này đã nhận thông báo đẩy từ máy chủ ⇒ chỉ hiện khung nổi trong app, không báo đôi */
  try{ if('Notification' in window && Notification.permission==='granted'){
    const tieu=moi.length===1?'Văn phòng số – '+LOAI_TB[moi[0].loai][1]:`Văn phòng số – ${moi.length} thông báo mới`, noi=moi.slice(-3).map(x=>x.t).join('\n');
    const thuong=()=>{ try{ const n=new Notification(tieu,{body:noi,icon:'icon-192.png',tag:'vps',renotify:true}); n.onclick=()=>{ window.focus(); moHopTB(); }; }catch(e){} };
    if(navigator.serviceWorker&&navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(r=>r?r.showNotification(tieu,{body:noi,icon:'icon-192.png',tag:'vps',renotify:true}):thuong()).catch(thuong); else thuong(); } }catch(e){} }
function hienPopTB(moi){ $('#pop-tb')?.remove(); const d=document.createElement('div'); d.id='pop-tb'; d.className='pop-tb';
  d.innerHTML=`<b>🔔 ${moi.length} thông báo mới</b>${moi.slice(-3).reverse().map(x=>`<div class="pop-dong">${LOAI_TB[x.loai][0]} ${esc(x.t)}</div>`).join('')}<div class="hang" style="margin-top:8px;justify-content:flex-end"><button class="nut nho">Để sau</button><button class="nut nho chinh">Xem</button></div>`;
  const [sau,xem]=d.querySelectorAll('button'); sau.onclick=()=>d.remove(); xem.onclick=()=>{ d.remove(); moHopTB(); };
  document.body.appendChild(d); setTimeout(()=>d.remove(),10000); }

/* ===== bản 104: THÔNG BÁO ĐẨY NHƯ ZALO (Web Push, chỉ chế độ máy chủ) — anh chốt 08/12/2026: MẶC ĐỊNH BẬT, ai không muốn vào Cài đặt tắt =====
   - Đăng nhập trên máy chủ ⇒ lần chạm đầu tiên app xin quyền thông báo (iOS bắt buộc xin trong lúc chạm) ⇒ đăng ký máy với máy chủ (/api/push/*).
   - Máy chủ đẩy khi có thông báo mới cho mình (tin riêng / nhóm / @nhắc, công văn, việc, đề xuất…) kể cả khi app đã tắt; đang mở app thì không đẩy.
   - Tắt: Thông báo → ⚙️ Cài đặt → "Nhận thông báo đẩy" (caiTB.tatDay, theo tài khoản) · tắt từng loại · "Ẩn nội dung trên màn hình khoá" (caiTB.anNoiDung).
   - iPhone / iPad: phải "Thêm vào MH chính" (iOS 16.4+) mới nhận được. Máy chủ chưa có chức năng đẩy ⇒ app im lặng bỏ qua. */
const DAY = { bat:false, daHoi:false, daDK:false, khongCo:false, ep:'', dsMay:null };
const coMayChuTB = () => typeof DB!=='undefined' && DB.bat && !!DB.token;
const hoTroDayTB = () => typeof navigator!=='undefined' && 'serviceWorker' in navigator && typeof window!=='undefined' && 'PushManager' in window && 'Notification' in window;
const coDayTB = () => coMayChuTB() && hoTroDayTB();
const laIOSTB = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const caiDNTB = () => { const dn=typeof nguoiDN==='function'&&nguoiDN(); return dn ? caiDatTB(dn.id) : {}; };
/* bản 109: nhận diện trình duyệt – mỗi trình duyệt chỗ cho phép thông báo khác nhau */
function trinhDuyetTB(){ const a=navigator.userAgent||'', ios=laIOSTB(), adr=/Android/.test(a);
  const k = /Zalo/i.test(a)?['trongapp','Zalo'] : /FBAN|FBAV|FB_IAB|FBIOS|Messenger/.test(a)?['trongapp','Facebook'] : /Instagram/.test(a)?['trongapp','Instagram'] : /\bLine\//.test(a)?['trongapp','Line'] : /TikTok|musical_ly|BytedanceWebview/i.test(a)?['trongapp','TikTok']
    : /coc_coc_browser|CocCoc/i.test(a)?['coccoc','Cốc Cốc'] : /SamsungBrowser/.test(a)?['samsung','Samsung Internet'] : /EdgA|EdgiOS|Edg\//.test(a)?['edge','Edge'] : /OPR\/|OPiOS|Opera/.test(a)?['opera','Opera']
    : /Firefox\/|FxiOS/.test(a)?['firefox','Firefox'] : /CriOS/.test(a)?['chrome','Chrome'] : (adr&&/; wv\)/.test(a))?['trongapp','ứng dụng'] : /Chrome\//.test(a)?['chrome','Chrome'] : /Safari\//.test(a)?['safari','Safari'] : ['khac','Trình duyệt'];
  return {loai:k[0], ten:k[1], ios, adr, cai: typeof laAppCai==='function'&&laAppCai()}; }
function tenMayTB(){ const a=navigator.userAgent, t=trinhDuyetTB(), tb=t.cai&&t.ios?'app':t.ten; if(t.ios) return (/iPad/.test(a)||!/iPhone/.test(a)?'iPad':'iPhone')+' · '+tb;
  if(t.adr) return (/Mobile/.test(a)?'Điện thoại Android':'Máy tính bảng Android')+' · '+(t.cai?'app':t.ten); return t.ten+' trên máy tính'; }
function b64uTB(s){ const b=atob((s+'='.repeat((4-s.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/')); return Uint8Array.from(b,c=>c.charCodeAt(0)); }
async function dangKyDayTB(){ if(!coDayTB()||DAY.khongCo||Notification.permission!=='granted'||caiDNTB().tatDay) return false;
  try{ const r=await apiDB('/api/push/khoa'); if(!r.ok||!r.khoa){ if(r._ma===404) DAY.khongCo=true; return false; }
    const reg=await navigator.serviceWorker.ready, khoa=b64uTB(r.khoa); let sub=await reg.pushManager.getSubscription();
    if(sub&&sub.options&&sub.options.applicationServerKey){ const cu=new Uint8Array(sub.options.applicationServerKey); if(cu.length!==khoa.length||cu.some((x,i)=>x!==khoa[i])){ await sub.unsubscribe(); sub=null; } }   /* máy chủ đổi khoá ⇒ đăng ký lại */
    if(!sub) sub=await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:khoa});
    const k=await apiDB('/api/push/dangky',{json:{sub:sub.toJSON(), may:tenMayTB()}}); DAY.bat=!!k.ok; DAY.loiDK=k.ok?'':('máy chủ không nhận máy này'+(k.loi?' – '+k.loi:'')); DAY.daDK=true; DAY.ep=sub.endpoint||''; if(DAY.bat) taiMayTB(); return DAY.bat; }
  catch(e){ console.warn('dangKyDayTB',e); DAY.loiDK='trình duyệt từ chối đăng ký ('+String(e&&e.message||e).slice(0,80)+')'; return false; } }
async function huyDayTB(){ try{ const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration(), sub=reg&&reg.pushManager&&await reg.pushManager.getSubscription();
    if(sub){ if(typeof DB!=='undefined'&&DB.token) await apiDB('/api/push/huy',{json:{endpoint:sub.endpoint}}).catch(()=>{}); await sub.unsubscribe(); } }catch(e){}
  DAY.bat=false; DAY.daDK=false; DAY.ep=''; DAY.dsMay=null; }
/* bản 107: danh sách máy đang nhận thông báo của tài khoản (tối đa 10 máy, máy chủ chỉ trả 12 ký tự cuối của địa chỉ) – gỡ máy cũ / máy đã mất */
async function taiMayTB(){ if(!coDayTB()||DAY.khongCo) return; const r=await apiDB('/api/push/may').catch(()=>null); if(!r||!r.ok) return;
  DAY.dsMay=Array.isArray(r.may)?r.may:[]; try{ if(typeof ve==='function'&&document.querySelector('.day-may')) { ve(); if(typeof veHopTB==='function') veHopTB(); } }catch(e){} }
const laMayNayTB = m => !!(DAY.ep&&m&&m.endpoint_cuoi&&DAY.ep.endsWith(String(m.endpoint_cuoi).replace(/^…/,'')));
function goMayTB(i){ const m=DAY.dsMay&&DAY.dsMay[i]; if(!m) return; if(laMayNayTB(m)){ batTatDayTB(); return; }
  if(!confirm('Gỡ "'+(m.may||'máy')+'" khỏi danh sách nhận thông báo?')) return;
  apiDB('/api/push/huy',{json:{endpoint_cuoi:m.endpoint_cuoi}}).then(r=>{ toast(r&&r.ok?'Đã gỡ máy':'Chưa gỡ được'+(r&&r.loi?': '+r.loi:'')); taiMayTB(); }).catch(()=>toast('Chưa gỡ được')); }
function veMayTB(){ const ds=DAY.dsMay; if(!ds||!ds.length) return '';
  return '<div class="day-may" style="margin-top:10px"><b>Máy đang nhận thông báo ('+ds.length+'/10)</b>'+ds.map((m,i)=>{ const nay=laMayNayTB(m);
    return '<div class="hang" style="margin-top:6px;gap:8px;flex-wrap:wrap;align-items:center"><div style="flex:1;min-width:0"><div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+(nay?'📱 <b>'+esc(m.may||'Máy này')+' – máy này</b>':'💻 '+esc(m.may||'Máy khác'))+'</div>'
      +'<div>'+(m.at?'Đăng ký '+esc(String(m.at).slice(0,10).split('-').reverse().join('/')):'')+(m.loi?' · <b class="chu-do">gửi lỗi – nên gỡ</b>':'')+'</div></div><button class="nut" onclick="goMayTB('+i+')">🗑 Gỡ</button></div>'; }).join('')+'</div>'; }
/* lần chạm đầu sau khi đăng nhập: xin quyền (mặc định bật) rồi đăng ký; đã cho phép thì chỉ đăng ký lại 1 lần mỗi phiên */
function chamDauTB(){ if(!coDayTB()||DAY.khongCo||caiDNTB().tatDay) return; if(laIOSTB()&&typeof laAppCai==='function'&&!laAppCai()) return;
  if(Notification.permission==='granted'){ if(!DAY.daDK){ DAY.daDK=true; dangKyDayTB(); } return; }
  if(Notification.permission==='default'&&!DAY.daHoi){ DAY.daHoi=true; try{ DAY.hoi=Promise.resolve(Notification.requestPermission()); DAY.hoi.finally(()=>{ DAY.hoi=null; }).catch(()=>{}); DAY.hoi.then(q=>q==='granted'?dangKyDayTB():0).then(()=>{ try{ ve(); }catch(e){} }).catch(()=>{}); }catch(e){} } }
/* bản 108: nghe 'click' (không phải pointerdown) – điện thoại chỉ tính là người dùng bấm khi nhấc tay, xin quyền lúc chạm xuống bị trình duyệt bỏ qua */
if(typeof document!=='undefined'&&document.addEventListener) document.addEventListener('click', chamDauTB, true);   /* máy chủ nạp mã app trong Node: không có document ⇒ bỏ qua */
/* báo máy chủ mình đang mở app (để không đẩy trùng) + cập nhật số đỏ trên biểu tượng app */
/* bản 224 (anh 14/12/2026: "thông báo hiện tại chậm hơn so với chat nhiều … để có thông báo tức thì"): máy chủ không đẩy tới máy đang mở app
   ⇒ "đang mở" chỉ khi trang hiện VÀ cửa sổ đang được chọn; rời cửa sổ / ẩn / thoát ⇒ báo ngay bằng fetch keepalive (không bị huỷ khi trang treo);
   15 giây / lần thay 30 giây. */
function guiHienTB(hien){ if(!coDayTB()||DAY.khongCo||!DAY.bat||typeof DB==='undefined'||!DB.token) return;
  try{ fetch('/api/push/hien',{method:'POST',keepalive:true,cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+DB.token},body:JSON.stringify({hien})})
    .then(r=>{ if(r&&r.status===404) DAY.khongCo=true; }).catch(()=>{}); }catch(e){} }
function hienAppTB(){ const hien=document.visibilityState==='visible'&&(typeof document.hasFocus!=='function'||document.hasFocus());
  if(hien) capHuyHieuTB();
  guiHienTB(hien); }
if(typeof document!=='undefined'&&document.addEventListener){ document.addEventListener('visibilitychange', hienAppTB); setInterval(()=>{ if(document.visibilityState==='visible') hienAppTB(); }, 15000);
  /* blur cũng bắn khi bấm vào khung PDF (iframe) trong app ⇒ đợi 1 nhịp, document.hasFocus() còn true thì vẫn đang ở app */
  window.addEventListener('blur', ()=>setTimeout(hienAppTB, 0)); window.addEventListener('focus', hienAppTB); window.addEventListener('pagehide', ()=>guiHienTB(false)); }
/* máy chủ chưa có chức năng đẩy (404) ⇒ 5 phút thử lại 1 lần: máy chủ cập nhật xong thì máy đang mở app tự đăng ký ở lần chạm kế tiếp */
if(typeof setInterval!=='undefined'&&typeof document!=='undefined') setInterval(()=>{ if(DAY.khongCo&&!DAY.bat){ DAY.khongCo=false; DAY.daDK=false; } }, 300000);
/* bấm thông báo ⇒ mở đúng mục: app đang mở nhận tin từ sw; app đang tắt thì sw mở ./?mo=… */
if(typeof navigator!=='undefined'&&navigator.serviceWorker&&navigator.serviceWorker.addEventListener) navigator.serviceWorker.addEventListener('message', e=>{ if(e.data&&e.data.demTB){ [800,3000,8000].forEach(t=>setTimeout(capHuyHieuTB,t)); return; }   /* bản 264: sw nhờ đếm lại số đỏ */
  const d=e.data&&e.data.mo; if(d&&typeof nguoiDN==='function'&&nguoiDN()) try{ diToi(d); }catch(x){} });
(function moTuThongBaoTB(){ if(typeof location==='undefined'||typeof history==='undefined') return; let d=null; try{ const q=new URLSearchParams(location.search).get('mo'); if(q) d=JSON.parse(q); }catch(e){} if(!d) return;
  history.replaceState(null,'',location.pathname+location.hash); let lan=0; const t=setInterval(()=>{ lan++; if(typeof nguoiDN==='function'&&nguoiDN()&&typeof diToi==='function'){ clearInterval(t); setTimeout(()=>{ try{ diToi(d); }catch(e){} },300); } else if(lan>60) clearInterval(t); },500); })();
/* khối trong ⚙️ Cài đặt thông báo */
function batTatDayTB(){ const c=caiDNTB(); c.tatDay=!c.tatDay; luu();
  if(c.tatDay){ huyDayTB().then(()=>{ toast('Đã tắt thông báo đẩy – vẫn thấy trong chuông khi mở app'); ve(); veHopTB(); }); return; }
  if('Notification' in window&&Notification.permission==='default'){ choPhepTB(); ve(); veHopTB(); return; }
  else dangKyDayTB().then(()=>{ toast('Đã bật thông báo đẩy'); ve(); veHopTB(); }); ve(); veHopTB(); }
/* bản 109: bấm Bật phải thấy phản hồi ngay; trình duyệt không hiện câu hỏi (Samsung Internet, đã bỏ qua 1 lần, tắt quyền hỏi…) ⇒ mở hướng dẫn từng bước */
function choPhepTB(){ DAY.daHoi=true; toast('Đang hỏi quyền thông báo…'); const t0=Date.now();
  let p; try{ p=DAY.hoi||Promise.resolve(Notification.requestPermission()); }catch(e){ p=Promise.resolve(Notification.permission); }
  p.then(q=>{ q=q||Notification.permission; if(q==='granted') return dangKyDayTB().then(ok=>{ toast(ok?'✅ Đã bật – điện thoại sẽ báo khi có tin':'Đã cho phép nhưng chưa đăng ký được với máy chủ – thử lại sau ít phút'); });
    huongDanQuyenTB(q, Date.now()-t0<600); }).catch(()=>huongDanQuyenTB(Notification.permission,true)).then(()=>{ try{ ve(); veHopTB(); }catch(e){} }); }
const laSamsungTB = () => typeof navigator!=='undefined' && /SamsungBrowser/.test(navigator.userAgent);
/* trình duyệt / chế độ không nhận được thông báo đẩy ⇒ lý do + cách khắc phục (null = nhận được) */
function lyDoKhongDayTB(){ if(!coMayChuTB()||hoTroDayTB()) return null; const t=trinhDuyetTB();
  if(t.loai==='trongapp') return `<b>Đang mở trong ${esc(t.ten)} – ở đây không nhận được thông báo.</b> Bấm <b>⋯</b> (góc trên) → <b>Mở bằng trình duyệt</b>${t.ios?' (Safari)':' (Chrome)'}, đăng nhập lại.`;
  if(t.ios&&!t.cai) return `<b>iPhone / iPad: phải cài app ra màn hình chính mới nhận được thông báo.</b> Mở trang bằng <b>Safari</b> → nút <b>Chia sẻ</b> → <b>Thêm vào MH chính</b>, rồi mở app từ biểu tượng đó.`;
  if(t.ios) return `<b>Máy cần iOS 16.4 trở lên</b> mới nhận được thông báo. Vào <b>Cài đặt → Cài đặt chung → Cập nhật phần mềm</b>.`;
  return `<b>${esc(t.ten)} không hỗ trợ thông báo đẩy.</b> Mở trang bằng <b>Chrome</b>${t.adr?'':' / Edge'} để nhận thông báo.`; }
function huongDanQuyenTB(q, khongHien){ const t=trinhDuyetTB(), app = t.adr ? '<b>Cài đặt điện thoại → Ứng dụng → '+esc(t.ten)+' → Thông báo</b> phải đang bật.' : '';
  const kieuChrome = ['Bấm <b>biểu tượng bên trái ô địa chỉ</b> (ổ khoá / ⓘ / ☰) → <b>Quyền</b> (hoặc <b>Cài đặt trang</b>) → <b>Thông báo</b> → <b>Cho phép</b>.'];
  let buoc;
  if(t.ios) buoc = ['Vào <b>Cài đặt iPhone → Thông báo → Văn phòng số</b> → bật <b>Cho phép thông báo</b>.','Không thấy mục đó: xoá biểu tượng app ngoài màn hình chính, mở lại bằng Safari → Chia sẻ → <b>Thêm vào MH chính</b>, mở app rồi bấm Bật.'];
  else if(t.loai==='samsung') buoc = ['Bấm <b>≡ Menu</b> (góc dưới phải) → <b>Cài đặt</b> → <b>Trang web và tải xuống</b> → <b>Thông báo</b>: bật <b>cho phép trang web hỏi</b>; nếu thấy <b>14-225-106-41.sslip.io</b> trong danh sách chặn thì chuyển sang <b>Cho phép</b>.', app, 'Cách chắc nhất: mở trang bằng <b>Chrome</b>, đăng nhập, bấm <b>Bật</b> lại.'];
  else if(t.loai==='firefox') buoc = ['Bấm <b>ổ khoá</b> bên trái ô địa chỉ → <b>Thông báo</b> → <b>Cho phép</b> (máy tính: bỏ chặn rồi tải lại trang).', app];
  else if(t.loai==='safari') buoc = ['Trên Mac: menu <b>Safari → Cài đặt → Trang web → Thông báo</b> → tìm trang này → <b>Cho phép</b>.'];
  else if(t.loai==='coccoc'||t.loai==='edge'||t.loai==='opera'||t.loai==='chrome') buoc = kieuChrome.concat(app?[app]:[], t.loai==='chrome'?[]:['Nếu vẫn không được: mở trang bằng <b>Chrome</b>.']);
  else buoc = kieuChrome.concat(app?[app]:[], ['Nếu vẫn không được: mở trang bằng <b>Chrome</b>.']);
  buoc = buoc.filter(Boolean);
  const dau = q==='denied' ? `<b class="chu-do">${esc(t.ten)} đang chặn thông báo của trang này.</b>` : khongHien ? `<b>${esc(t.ten)} không hiện câu hỏi cho phép.</b> Thường do đã bỏ qua 1 lần hoặc trình duyệt đang tắt quyền hỏi.` : '<b>Chưa được cho phép.</b>';
  hopNho(`<div class="hoi-noi"><b>🔔 Bật thông báo trên máy này</b></div><div>${dau}</div><ol style="margin:8px 0 0 18px;padding:0">${buoc.map(x=>'<li style="margin-bottom:6px">'+x+'</li>').join('')}</ol>
    <div>Làm xong quay lại app, vào <b>Thông báo → Cài đặt</b>: thấy “✅ Máy này đang nhận thông báo đẩy” là được.</div>
    <div class="hang phai-hang" style="margin-top:10px"><button class="nut to chinh" onclick="dongHopNho();choPhepTB()">Thử lại</button><button class="nut to" onclick="dongHopNho()">Đóng</button></div>`); }
/* bản 108–109: băng nhắc bật thông báo ở Hôm nay + Chat (như Zalo) – máy chưa nhận thông báo đẩy thì nhắc, bấm ✕ ẩn tới lần mở app sau */
function bangDayTB(){ if(!coMayChuTB()||DAY.khongCo||DAY.bat||DAY.anBang) return ''; const c=caiDNTB(); if(c.tatDay) return '';
  const dong = '<button class="nut" title="Để sau" onclick="DAY.anBang=true;ve()">✕</button>';
  const ly = lyDoKhongDayTB(); if(ly) return `<div class="kiem cam bang-add"><span>🔔 ${ly}</span><span class="hang" style="gap:6px;flex-wrap:nowrap">${dong}</span></div>`;
  if(!hoTroDayTB()) return ''; const q=Notification.permission, t=trinhDuyetTB();
  const nd = q==='denied' ? `🔔 <b>${esc(t.ten)} đang chặn thông báo</b> – điện thoại sẽ không báo khi có tin.`
    : q==='default' ? '🔔 <b>Bật thông báo</b> để có tin nhắn, công văn, đề xuất là điện thoại báo ngay, kể cả khi đã tắt app.'+(t.loai==='samsung'?' Trình duyệt Samsung hay không hỏi – nên dùng <b>Chrome</b>.':'') : '';
  if(!nd) return '';
  return `<div class="kiem cam bang-add"><span>${nd}</span><span class="hang" style="gap:6px;flex-wrap:nowrap">${q==='default'?'<button class="nut chinh" onclick="choPhepTB()">Bật</button>':'<button class="nut" onclick="huongDanQuyenTB(&quot;denied&quot;)">Cách mở</button>'}${dong}</span></div>`; }
function thuLaiDKTB(){ DAY.loiDK=''; toast('Đang đăng ký lại…'); dangKyDayTB().then(ok=>{ toast(ok?'✅ Đã đăng ký máy này':'Chưa đăng ký được'); ve(); veHopTB(); }); }
function anNoiDungTB(){ const c=caiDNTB(); c.anNoiDung=!c.anNoiDung; luu(); ve(); veHopTB(); }
async function guiThuDayTB(){ const r=await apiDB('/api/push/thu',{json:{}}).catch(()=>({ok:false})); toast(r.ok?'Đã gửi thông báo thử – khoá màn hình để xem':'Máy chủ chưa gửi thử được'+(r.loi?': '+r.loi:'')); }
function veDayTB(){ const ly=lyDoKhongDayTB(); if(ly) return '<h3 style="margin-top:4px">📲 Thông báo đẩy (như Zalo)</h3><div>'+ly+'</div>';
  if(!coDayTB()) return quyenTB()+'<div class="ghi-chu" style="margin-top:6px">Thông báo đẩy kiểu Zalo (báo cả khi đã tắt app) chỉ có ở bản chạy trên máy chủ.</div>';
  const c=caiDNTB(), q=Notification.permission, iosChuaCai=laIOSTB()&&typeof laAppCai==='function'&&!laAppCai();
  const tt = c.tatDay ? '<b>Đang tắt</b> – chỉ thấy thông báo trong chuông khi mở app.'
    : iosChuaCai ? '<b>iPhone / iPad chưa cài app.</b> Mở bằng Safari → nút Chia sẻ → <b>Thêm vào MH chính</b>, rồi mở app từ biểu tượng ngoài màn hình chính để nhận thông báo (iOS 16.4 trở lên).'
    : q==='denied' ? '<b class="chu-do">Máy này đang chặn thông báo.</b> <button class="nut" onclick="huongDanQuyenTB(&quot;denied&quot;)">Cách mở</button>'
    : DAY.khongCo ? 'Máy chủ chưa bật chức năng đẩy – sẽ tự dùng khi máy chủ được cập nhật.'
    : DAY.bat ? '✅ <b>Máy này đang nhận thông báo đẩy</b> ('+esc(tenMayTB())+'), kể cả khi đã tắt app.'
    : q==='default' ? '<button class="nut chinh to" onclick="choPhepTB()">🔔 Cho phép thông báo trên máy này</button>'
    : DAY.loiDK ? '<b class="chu-do">Chưa đăng ký được:</b> '+esc(DAY.loiDK)+'. Mở trang bằng <b>Chrome</b> (máy tính: Chrome / Edge), hoặc bấm <button class="nut" onclick="thuLaiDKTB()">Thử lại</button>' : '⏳ Đang đăng ký máy này với máy chủ…';
  return `<h3 style="margin-top:4px">📲 Thông báo đẩy (như Zalo)</h3><div>${tt}</div>
    <div class="hang" style="margin-top:8px;flex-wrap:wrap"><button class="nut ${c.tatDay?'':'chinh'}" onclick="batTatDayTB()">${c.tatDay?'✕ Đang tắt – bấm để bật':'✓ Nhận thông báo đẩy'}</button>
      <button class="nut ${c.anNoiDung?'chinh':''}" onclick="anNoiDungTB()">${c.anNoiDung?'✓':'✕'} Ẩn nội dung trên màn hình khoá</button>
      ${DAY.bat&&!c.tatDay?'<button class="nut" onclick="guiThuDayTB()">📨 Gửi thử</button>':''}</div>
    ${veMayTB()}
    <div class="ghi-chu" style="margin-top:6px">Tắt / bật từng loại ở hàng nút phía trên. Đang mở app thì không đẩy, chỉ hiện khung nổi trong app.</div>`; }
