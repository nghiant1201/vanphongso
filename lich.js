/* LỊCH CỦA TÔI – đặt lịch họp / hẹn / việc cần nhớ, ghi chú, nhắc (cảnh báo) trước.
   S.lichHen = [{id,u(người tạo),ten,ngay,caNgay,gio,den,noi,ghiChu,nhac(phút trước | null),lap('',ngay,ngayLV,tuan,thang),quanTrong,moi:[uid],xong:[ngày],daBao:['uid|ngày']}]
   Một ngày trên lịch gồm: lịch tự đặt + lịch được mời + hạn việc của tôi + hạn KPI (S.lich).
   Nhắc trước: kiểm mỗi 30 giây; đến giờ báo → thông báo 🔔 (và thông báo hệ thống nếu đã cho phép). Bản thật: máy chủ đẩy về điện thoại. */
const NHAC_LICH = [[null,'Không nhắc'],[0,'Đúng giờ bắt đầu'],[5,'Trước 5 phút'],[15,'Trước 15 phút'],[30,'Trước 30 phút'],[60,'Trước 1 giờ'],[120,'Trước 2 giờ'],[1440,'Trước 1 ngày'],[2880,'Trước 2 ngày'],[10080,'Trước 1 tuần']];
const LAP_LICH = {'':'Không lặp', ngay:'Hằng ngày', ngayLV:'Ngày làm việc (T2–T6)', tuan:'Hằng tuần', thang:'Hằng tháng'};
const THU = ['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
const dNgay = d => new Date(d+'T12:00:00');
const congNgay = (d,n) => { const x=dNgay(d); x.setDate(x.getDate()+n); return x.toISOString().slice(0,10); };
const thuCua = d => THU[dNgay(d).getDay()];
const tenNhac = n => (NHAC_LICH.find(x=>x[0]===n)||[0,''])[1];
const nhacNgan = n => n==null?'':n===0?'đúng giờ':n<60?n+' phút':n<1440?(n/60)+' giờ':n<10080?(n/1440)+' ngày':'1 tuần';
/* loại lịch: họp (mời người, trực tiếp / trực tuyến) hay cá nhân. Lịch cũ chưa có loại: có mời người = họp */
const loaiLich = e => e.loai || ((e.moi||[]).length?'hop':'canhan');
/* bản 60: MÀU THEO LOẠI LỊCH (anh yêu cầu nhiều màu để dễ nhận biết) — thứ tự ưu tiên: quan trọng/bắt buộc → chờ tôi trả lời →
   cá nhân → trực tuyến → định kỳ (giao ban) → họp trực tiếp; việc / KPI riêng. Chữ vẫn đen, màu nằm ở nền nhạt + vạch trái + chấm. */
/* bản 65 (anh chốt 07/12/2026): CHỈ 4 MÀU — đỏ quan trọng / bắt buộc · cam cá nhân · xám bận việc riêng (giờ chặn, lịch riêng tư) ·
   xanh mọi lịch còn lại (họp trực tiếp / trực tuyến, giao ban, chờ trả lời, hạn việc, hạn KPI). Ô lịch tháng tô nền cả ô mục. */
const MAU_LICH = {qt:'Quan trọng / bắt buộc', canhan:'Cá nhân', chan:'Bận việc riêng (tô xám cả ngày)', hop:'Họp & công việc khác'};
function mauMuc(m){ if(m.k==='nghi') return 'chan'; if(m.k!=='hen') return 'hop'; const e=m.e; if(e.chan||laAn(e)) return 'chan';
  if(e.quanTrong||e.batBuoc) return 'qt'; if(loaiLich(e)!=='hop') return 'canhan'; return 'hop'; }
const chuGiaiLich = () => `<div class="lich-chu">${Object.entries(MAU_LICH).map(([k,t])=>`<span class="ml-${k}"><i></i> ${t}</span>`).join('')}</div>`;
const nhanLoai = e => e.tuChat ? '<span class="nhan lam">⏰ Nhắc hẹn từ chat</span>' : loaiLich(e)==='hop' ? `<span class="nhan lam">👥 Họp · ${e.hinhThuc==='on'?'💻 trực tuyến':'🏢 trực tiếp'}</span>` : '<span class="nhan trang">🧑 Cá nhân</span>';
const nutVaoHop = e => loaiLich(e)==='hop'&&e.hinhThuc==='on'&&e.link ? `<a class="nut nho chinh" href="${esc(linkAnToan(e.link))}" target="_blank" rel="noopener" onclick="event.stopPropagation()">💻 Vào họp</a>` : '';
const LH = id => (S.lichHen||[]).find(e=>e.id===id);
const cuaToiLich = (e,u=S.me) => e.u===u || (e.moi||[]).includes(u);
function coNgay(e,d){ if(d<e.ngay) return false; const a=dNgay(e.ngay), b=dNgay(d);
  switch(e.lap){ case 'ngay': return true; case 'ngayLV': return b.getDay()>=1&&b.getDay()<=5; case 'tuan': return a.getDay()===b.getDay(); case 'thang': return a.getDate()===b.getDate(); default: return d===e.ngay; } }
const batDau = (e,d) => new Date(d+'T'+(e.caNgay||!e.gio?'08:00':e.gio)+':00');
const ketThuc = (e,d) => e.caNgay?new Date(d+'T23:59:00'):e.den?new Date(d+'T'+e.den+':00'):new Date(batDau(e,d).getTime()+3600000);
const gioLich = e => e.caNgay||!e.gio?'Cả ngày':e.gio+(e.den?'–'+e.den:'');
const xongNgay = (e,d) => (e.xong||[]).includes(d);

/* mọi mục của 1 ngày cho người u */
/* bản 64: giờ chặn LẶP LẠI (VD Nghỉ trưa mỗi ngày làm việc) không hiện từng ô trên lịch / Hôm nay cho đỡ rối —
   vẫn chặn xếp lịch trùng (trungLich đọc thẳng S.lichHen); xem / sửa ở dòng “⛔ Giờ chặn định kỳ” của ngày đang chọn. */
const chanDinhKy = e => !!(e.chan && e.lap);
function mucNgay(d,u=S.me){ const r=[];
  (S.lichHen||[]).filter(e=>cuaToiLich(e,u)&&coNgay(e,d)&&!chanDinhKy(e)).forEach(e=>r.push({k:'hen',e,d,gio:e.caNgay||!e.gio?'':e.gio}));
  S.tasks.filter(t=>t.due===d&&laNguoiLam(t,u)&&!['xong','huy'].includes(t.status)).forEach(t=>r.push({k:'viec',t,d,gio:''}));
  if(!(typeof KPI_AN!=='undefined'&&KPI_AN)) (S.lich||[]).filter(l=>l.ngay===d).forEach(l=>r.push({k:'kpi',l,d,gio:''}));   // bản 126: KPI tạm ẩn ⇒ không hiện hạn KPI trên lịch
  if(typeof nghiNgay==='function') nghiNgay(d,u).forEach(n=>r.push({k:'nghi',n,d,gio:''}));   /* bản 71: ngày nghỉ (đơn chờ duyệt / đã duyệt) */
  return r.sort((a,b)=>((a.k==='nghi'?0:1)-(b.k==='nghi'?0:1))||(a.gio||'').localeCompare(b.gio||'')||({hen:0,kpi:1,viec:2}[a.k]-{hen:0,kpi:1,viec:2}[b.k])); }
function veChanDK(d){ if(UI.lichCua==='*') return ''; const u=chuLich0(), ds=(S.lichHen||[]).filter(e=>chanDinhKy(e)&&e.u===u&&coNgay(e,d)&&(!e.riengTu||u===S.me||quyenLich(u,'dat')));
  return ds.length?`<div class="chan-dk">⛔ <b>Giờ chặn định kỳ</b> (không hiện trên lịch cho đỡ rối, vẫn chặn xếp lịch trùng): ${ds.map(e=>`<a onclick="UI.lichCuaMo='${e.u}';moLich('${e.id}','${d}')">${esc(e.ten)} ${gioLich(e)} · ${esc(LAP_LICH[e.lap]||'')}</a>`).join(' · ')}</div>`:''; }
/* "còn 25 phút" / "đang diễn ra" / "đã qua" cho lịch hôm nay */
function conLai(e,d){ if(d!==homNay()||e.caNgay||!e.gio) return ''; const now=Date.now(), a=batDau(e,d).getTime(), b=ketThuc(e,d).getTime();
  if(now>=b) return '<span class="nhan trang">đã qua</span>'; if(now>=a) return '<span class="nhan xanh">đang diễn ra</span>';
  const p=Math.round((a-now)/60000); return `<span class="nhan ${p<=30?'do':'cam'}">còn ${p<60?p+' phút':Math.floor(p/60)+' giờ'+(p%60?' '+p%60+' phút':'')}</span>`; }

function dongMuc(m,gon){ return quaChu(m,()=>dongMuc0(m,gon)); }   /* bản 61: m.chu = lịch của sếp (thư ký xem) */
function dongMuc0(m, gon){ const d=m.d;
  if(m.k==='nghi') return dongNghi(m);
  if(m.k==='hen'&&laAn(m.e)) return dongAn(m);
  if(m.k==='hen'){ const e=m.e, xong=xongNgay(e,d), moi=(e.moi||[]).length;
    return `<div class="dong-lich ml-${mauMuc(m)} ${xong?'xong':''}" onclick="UI.lichCuaMo='${m.chu||''}';moLich('${e.id}','${d}')">
      <span class="hop ${xong?'on':''}" title="Đánh dấu đã xong" onclick="event.stopPropagation();xongLich('${e.id}','${d}')">${xong?'✓':''}</span>
      <div class="gio-l">${gioLich(e)}</div>
      <div class="ten"><div class="t">${e.quanTrong?'<span class="nhan do">Quan trọng</span> ':''}${esc(e.ten)}</div>
        <div class="phu">${nhanLoai(e)} ${e.noi?`<span class="noi-l">📍 ${esc(e.noi)}</span> `:''}${e.nhac!=null?`<span class="nhan trang an-gon">⏰ nhắc ${nhacNgan(e.nhac)}</span> `:''}${e.lap?`<span class="nhan trang an-gon">🔁 ${LAP_LICH[e.lap].toLowerCase()}</span> `:''}${moi?`<span class="nhan trang an-gon">👥 ${moi+1} người</span> `:''}${e.u!==chuLich()?`<span class="nhan lam">mời bởi ${esc(U(e.u).name)}</span> `:''}${nhanPhanHoi(e)}${nhanThuKy(e,m)}${conLai(e,d)}</div>
        ${nutTraLoiNhanh(e,d)}${e.ghiChu&&!gon?`<div class="ghi-l">📝 ${esc(e.ghiChu)}</div>`:''}${nutVaoHop(e)?`<div class="vao-hop">${nutVaoHop(e)}</div>`:''}</div></div>`; }
  if(m.k==='viec'){ const t=m.t; return `<div class="dong-lich ml-hop" onclick="moViec('${t.id}')"><span class="ic-l">✅</span><div class="gio-l">Hạn việc</div><div class="ten"><div class="t">${esc(t.title)}</div><div class="phu">${t.creator!==S.me?'giao bởi '+esc(U(t.creator).name)+' · ':''}<span class="nhan ${TT_MAU[t.status]}">${TT[t.status]}</span></div></div></div>`; }
  const l=m.l; return `<div class="dong-lich ml-hop"><span class="ic-l">🎯</span><div class="gio-l">Hạn KPI</div><div class="ten"><div class="t">${esc(l.ten)}</div><div class="phu">${esc(l.ai||'')}</div></div></div>`; }

/* ---------- TRANG LỊCH ---------- */
function trangLich(){ S.lichHen=S.lichHen||[]; const hn=homNay(); const chon=UI.lichNgay||hn; const th=UI.lichThang||chon.slice(0,7);
  const [y,mo]=th.split('-').map(Number); const dau=th+'-01'; let bd=dau; while(dNgay(bd).getDay()!==1) bd=congNgay(bd,-1);
  const o=[]; for(let i=0;i<42;i++){ const d=congNgay(bd,i); if(i>=35&&d.slice(0,7)!==th) break; o.push(d); }
  const dsChon=mucLich(chon), gop=UI.lichCua==='*'&&sepCua().length>0, datDuoc=!gop&&quyenLich(chuLich0(),'dat');
  const sap=[]; for(let i=1;i<=7;i++){ const d=congNgay(chon,i); mucLich(d).forEach(m=>sap.push(m)); }
  const thangTruoc=congNgay(dau,-1).slice(0,7), thangSau=congNgay(congNgay(dau,27),7).slice(0,7);
  return `<div class="lich-khung"><div class="the lich-thang">
    ${thanhLichCua()}<div class="lich-dau"><button class="nut" onclick="UI.lichThang='${thangTruoc}';ve()" title="Tháng trước">‹</button><b>Tháng ${mo}/${y}</b><button class="nut" onclick="UI.lichThang='${thangSau}';ve()" title="Tháng sau">›</button>
      <button class="nut" onclick="UI.lichNgay='${hn}';UI.lichThang='${hn.slice(0,7)}';ve()">Hôm nay</button>${gop?`<button class="nut chinh" style="margin-left:auto" onclick="chonSepDat('${chon}')">＋ Đặt lịch cho…</button>`:datDuoc?`<button class="nut chinh" style="margin-left:auto" onclick="UI.lichCuaMo='';moLich(null,'${chon}')">＋ Đặt lịch</button>`:''}</div>
    <div class="lich-luoi">${['T2','T3','T4','T5','T6','T7','CN'].map(t=>`<div class="lich-thu">${t}</div>`).join('')}
      ${o.map(d=>{ const ms=mucLich(d); const khac=d.slice(0,7)!==th, ban=ms.some(m=>quaChu(m,()=>mauMuc(m))==='chan');   /* bản 66: có bận việc riêng ⇒ tô xám cả ô ngày */
        return `<div class="lich-o ${d===hn?'hn':''} ${d===chon?'chon':''} ${khac?'khac':''} ${ban?'ban-rieng':''}" onclick="UI.lichNgay='${d}';${khac?`UI.lichThang='${d.slice(0,7)}';`:''}ve()">
          <span class="so-ngay">${+d.slice(8)}</span>
          <div class="ten-o">${ms.slice(0,2).map(m=>quaChu(m,()=>`<span class="ml-${mauMuc(m)}">${m.k==='hen'?(m.e.gio&&!m.e.caNgay?m.e.gio+' ':'')+(laAn(m.e)?'🔒 Bận':(gop?esc(tenNganU(m.chu))+': ':'')+esc(m.e.ten)):m.k==='viec'?'✅ '+esc(m.t.title):m.k==='nghi'?'🌴 '+(gop?esc(tenNganU(m.chu))+': ':'')+esc(tenNghi(m.n))+(m.n.tt==='cho'?' (chờ duyệt)':''):'🎯 '+esc(m.l.ten)}</span>`)).join('')}${ms.length>2?`<span class="them">+${ms.length-2}</span>`:''}</div>
          <div class="cham-o">${ms.slice(0,4).map(m=>quaChu(m,()=>`<i class="ml-${mauMuc(m)}"></i>`)).join('')}</div></div>`; }).join('')}</div>
    ${chuGiaiLich()}
  </div>
  <div class="lich-phai">
    <div class="the"><div class="dau-the"><h2>${chon===hn?'Hôm nay – ':''}${thuCua(chon)}, ${ngayVN(chon)}</h2><div class="phai">${datDuoc&&chuLich0()===S.me&&chon>=hn?`<button class="nut nho" onclick="moXinNghi('${chon}')">📝 Đơn xin nghỉ phép</button>`:''}<span class="nhan trang">${dsChon.length} mục</span></div></div>
      ${datDuoc?`<div class="ghi-nhanh"><input id="ghi-nhanh" placeholder="📝 Ghi chú nhanh cho ngày này rồi Enter…" onkeydown="if(event.key==='Enter')ghiNhanh('${chon}')"><button class="nut" onclick="UI.lichCuaMo='';ghiNhanh('${chon}')">Thêm</button></div>`:''}
      ${dsChon.map(m=>dongMuc(m)).join('')||`<div class="lich-trong">Chưa có lịch ngày này. ${datDuoc?`<a onclick="UI.lichCuaMo='';moLich(null,'${chon}')">＋ Đặt lịch</a>`:''}</div>`}${veChanDK(chon)}</div>
    ${!gop&&chuLich0()===S.me&&typeof theNghiLich==='function'?theNghiLich():''}${!gop&&chuLich0()===S.me&&typeof theDKLich==='function'?theDKLich():''}
    <div class="the"><div class="dau-the"><h2>7 ngày tới</h2></div>
      ${sap.length?sap.map((m,i)=>`${i===0||sap[i-1].d!==m.d?`<div class="nhom-viec">${thuCua(m.d)}, ${ngayVN(m.d)}</div>`:''}${dongMuc(m,true)}`).join(''):'<div>Không có lịch trong 7 ngày tới.</div>'}</div>
  </div></div>`; }

/* thẻ “Lịch hôm nay” trên trang Hôm nay */
function theLichHomNay(){ const hn=homNay(), ms=mucNgay(hn), hen=ms.filter(m=>m.k!=='viec'), nViec=ms.filter(m=>m.k==='viec').length;
  const conLaiHen=hen.filter(m=>m.k==='hen'&&!xongNgay(m.e,hn)&&ketThuc(m.e,hn)>new Date()).length;
  return `<div class="the the-lich"><div class="dau-the"><h2>📅 Lịch hôm nay <span class="phu-h">${thuCua(hn)}, ${ngayVN(hn)}</span></h2><div class="phai">${conLaiHen?`<span class="nhan cam">${conLaiHen} lịch còn lại</span>`:''}<a onclick="UI.lichNgay='${hn}';UI.lichThang='${hn.slice(0,7)}';location.hash='#lich'">Mở lịch →</a></div></div>
    ${hen.map(m=>dongMuc(m,true)).join('')||'<div class="lich-trong">Hôm nay chưa có lịch nào.</div>'}
    ${nViec?`<div class="dong-lich" onclick="UI.viecTab='cuatoi';UI.viecLoc='homnay';location.hash='#viec'"><span class="ic-l">✅</span><div class="ten"><div class="t">${nViec} việc hạn hôm nay</div></div><span class="mui-phai">›</span></div>`:''}
    <div class="hang" style="margin-top:8px"><button class="nut" onclick="moLich(null,'${hn}')" title="Đặt lịch">＋<span class="chu-nut"> Đặt lịch</span></button><button class="nut" onclick="UI.lichNgay='${hn}';UI.lichThang='${hn.slice(0,7)}';location.hash='#lich'" title="Xem lịch tháng">📅<span class="chu-nut"> Xem lịch tháng</span></button></div></div>`; }

/* Hôm nay: khung Lịch tuần này (dưới Lịch hôm nay) – dải T2…CN có số mục, bên dưới liệt kê ngày còn lại / ngày đang chọn; thay khung "Việc cần làm" bị trùng các ô số */
const dauTuan = d => congNgay(d,-((dNgay(d).getDay()+6)%7));
function theLichTuan(){ const hn=homNay(), lech=UI.tuanLech||0, dau=congNgay(dauTuan(hn),7*lech), ngay=[...Array(7)].map((_,i)=>congNgay(dau,i));
  const chon=ngay.includes(UI.tuanChon)?UI.tuanChon:null;
  const ten=lech===0?'Lịch tuần này':lech===1?'Lịch tuần sau':lech===-1?'Lịch tuần trước':(lech>0?`Lịch ${lech} tuần tới`:`Lịch ${-lech} tuần trước`);
  const dai=ngay.map((d,i)=>{ const n=mucNgay(d).length; return `<a class="tuan-o ${d===hn?'hn':''} ${d<hn?'qua':''} ${chon===d?'on':''}" onclick="UI.tuanChon=UI.tuanChon==='${d}'?null:'${d}';ve()" title="${thuCua(d)}, ${ngayVN(d)}"><span class="thu">${['T2','T3','T4','T5','T6','T7','CN'][i]}</span><b>${+d.slice(8,10)}</b><span class="dem ${n?'':'trong'}">${n||'·'}</span><span class="cham-t">${mucNgay(d).slice(0,4).map(m=>`<i class="ml-${mauMuc(m)}"></i>`).join('')}</span></a>`; }).join('');
  const hien=chon?[chon]:ngay.filter(d=>lech!==0||d>hn);
  const ds=hien.map(d=>({d,ms:mucNgay(d)})).filter(x=>x.ms.length||chon);
  const than=ds.length?ds.map(x=>`<div class="nhom-viec">${thuCua(x.d)}, ${ngayVN(x.d)}${x.d===hn?' · hôm nay':''}</div>${x.ms.map(m=>dongMuc(m,true)).join('')||'<div class="lich-trong">Ngày này chưa có lịch.</div>'}`).join('')
    :`<div class="lich-trong">${lech===0&&!hien.length?'Hôm nay là ngày cuối tuần – bấm <b>›</b> để xem tuần sau.':lech===0?'Những ngày còn lại trong tuần chưa có lịch.':'Tuần này chưa có lịch.'}</div>`;
  return `<div class="the the-tuan"><div class="dau-the"><h2>📆 ${ten} <span class="phu-h">${ngayVN(dau).slice(0,5)} – ${ngayVN(ngay[6])}</span></h2><div class="phai"><button class="nut nho" title="Tuần trước" onclick="UI.tuanLech=(UI.tuanLech||0)-1;UI.tuanChon=null;ve()">‹</button>${lech?`<button class="nut nho" onclick="UI.tuanLech=0;UI.tuanChon=null;ve()">Tuần này</button>`:''}<button class="nut nho" title="Tuần sau" onclick="UI.tuanLech=(UI.tuanLech||0)+1;UI.tuanChon=null;ve()">›</button></div></div>
    <div class="tuan-dai">${dai}</div>
    ${chon?`<div class="hang" style="margin-bottom:4px"><span>Đang xem <b>${thuCua(chon)}, ${ngayVN(chon)}</b></span><a onclick="UI.tuanChon=null;ve()">✕ Xem cả tuần</a><a style="margin-left:auto" onclick="UI.lichNgay='${chon}';UI.lichThang='${chon.slice(0,7)}';location.hash='#lich'">Mở trang lịch →</a></div>`:''}
    ${than}</div>`; }

/* ---------- đặt / sửa lịch ---------- */
let LD=null;
function moLich(id, ngay){ const e=id?LH(id):null;
  const chu=chuLich(); if(e&&(e.u!==chu||!quyenLich(chu,'dat'))){ xemLich(e, ngay); return; } if(!e&&!quyenLich(chu,'dat')){ toast('Bạn chỉ có quyền xem lịch này'); return; }
  LD=e?JSON.parse(JSON.stringify(e)):{id:null,ten:'',ngay:ngay||UI.lichNgay||homNay(),caNgay:false,gio:goiYGio(ngay),den:'',noi:'',ghiChu:'',nhac:15,lap:'',quanTrong:false,batBuoc:false,moi:[],loai:'hop',hinhThuc:'off',link:''};
  if(e){ LD.loai=loaiLich(e); LD.hinhThuc=e.hinhThuc||'off'; LD.link=e.link||''; }
  if(e) LD.ngayMo=ngay; veLich(); }
function goiYGio(d){ if(d&&d!==homNay()) return '08:00'; const x=new Date(Date.now()+3600000); return String(x.getHours()).padStart(2,'0')+':00'; }
function docLich(){ const v=s=>$(s)?.value; if(!$('#ld-ten')) return; Object.assign(LD,{ten:v('#ld-ten'),ngay:v('#ld-ngay')||LD.ngay,gio:v('#ld-gio')||'',den:v('#ld-den')||'',noi:v('#ld-noi')??LD.noi,link:v('#ld-link')??LD.link,ghiChu:v('#ld-ghi'),
  nhac:v('#ld-nhac')===''?null:+v('#ld-nhac'),lap:v('#ld-lap'),caNgay:$('#ld-cangay').checked,quanTrong:$('#ld-qt').checked,batBuoc:!!$('#ld-bb')?.checked,riengTu:!!$('#ld-rt')?.checked,chan:!!$('#ld-chan')?.checked}); }
function veLich(){ const L=LD;
  moHop(`<div class="dau"><h2 style="margin:0">${L.id?'✏️ Sửa lịch':'📅 Đặt lịch'}${laThay()?' cho '+esc(tenDayDu(chuLich())):''}</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">
    <label class="nhan-o">Nội dung</label><input id="ld-ten" class="o-nhap" value="${esc(L.ten)}" placeholder="Ví dụ: Họp giao ban, gặp khách hàng, nộp báo cáo…">
    <div class="luoi-lich hai loai-l">
      <div><label class="nhan-o">Loại lịch</label><div class="chon-doi"><button class="${L.loai==='hop'?'on':''}" onclick="docLich();LD.loai='hop';veLich()">👥 Họp</button><button class="${L.loai==='canhan'?'on':''}" onclick="docLich();LD.loai='canhan';veLich()">🧑 Cá nhân</button></div></div>
      ${L.loai==='hop'?`<div><label class="nhan-o">Hình thức</label><div class="chon-doi"><button class="${L.hinhThuc!=='on'?'on':''}" onclick="docLich();LD.hinhThuc='off';veLich()">🏢 Trực tiếp</button><button class="${L.hinhThuc==='on'?'on':''}" onclick="docLich();LD.hinhThuc='on';veLich()">💻 Trực tuyến</button></div></div>`:'<div></div>'}
    </div>
    <div class="luoi-lich">
      <div><label class="nhan-o">Ngày</label><input id="ld-ngay" type="date" class="o-nhap" value="${L.ngay}"></div>
      <div><label class="nhan-o">Bắt đầu</label><input id="ld-gio" type="time" class="o-nhap" value="${L.gio}" ${L.caNgay?'disabled':''}></div>
      <div><label class="nhan-o">Kết thúc</label><input id="ld-den" type="time" class="o-nhap" value="${L.den}" ${L.caNgay?'disabled':''}></div>
    </div>
    <label style="display:block;margin-top:8px"><input type="checkbox" id="ld-cangay" ${L.caNgay?'checked':''} onchange="docLich();veLich()"> Cả ngày (ghi chú, việc cần nhớ trong ngày)</label>
    <div class="luoi-lich hai">
      <div><label class="nhan-o">⏰ Nhắc trước</label><select id="ld-nhac" class="o-nhap">${NHAC_LICH.map(([k,t])=>`<option value="${k==null?'':k}" ${L.nhac===k?'selected':''}>${t}</option>`).join('')}</select></div>
      <div><label class="nhan-o">🔁 Lặp lại</label><select id="ld-lap" class="o-nhap">${Object.entries(LAP_LICH).map(([k,t])=>`<option value="${k}" ${L.lap===k?'selected':''}>${t}</option>`).join('')}</select></div>
    </div>
    ${L.loai==='hop'&&L.hinhThuc==='on'?`<label class="nhan-o">💻 Link họp trực tuyến</label><input id="ld-link" class="o-nhap" value="${esc(L.link)}" placeholder="Dán link Teams / Zoom / Google Meet…">`:''}
    <label class="nhan-o">📍 ${L.loai==='hop'&&L.hinhThuc==='on'?'Nơi ngồi họp (không bắt buộc)':'Địa điểm'}</label><input id="ld-noi" class="o-nhap" value="${esc(L.noi)}" placeholder="${L.loai==='hop'?'Phòng họp, nhà máy…':'Ở đâu (nếu có)'}">
    <label class="nhan-o">📝 Ghi chú</label><textarea id="ld-ghi" class="o-nhap" rows="3" placeholder="Chuẩn bị gì, mang tài liệu nào, cần lưu ý…">${esc(L.ghiChu)}</textarea>
    ${L.loai==='hop'?`<label class="nhan-o">👥 Mời người cùng dự <small>(lịch hiện bên họ, họ cũng được nhắc)</small></label>
    <div class="moi-o" onclick="$('#ld-moi')?.focus()">${L.moi.map(u=>`<span class="nhan den">${esc(U(u).name)} <a onclick="event.stopPropagation();docLich();LD.moi=LD.moi.filter(x=>x!=='${u}');veLich()">✕</a></span>`).join('')}
      <input id="ld-moi" autocomplete="off" placeholder="${L.moi.length?'Thêm…':'Gõ tên hoặc @tên để tìm người · gõ tên phòng để mời cả đơn vị'}" oninput="goiYMoi(this.value)" onkeydown="phimMoi(event,this)"></div>
    <div id="moi-goi-y" class="moi-goi-y an"></div>
    <div class="hang" style="margin-top:6px;flex-wrap:wrap">${L.moi.length?`<span>Đã mời <b>${L.moi.length}</b> người</span><a onclick="docLich();LD.moi=[];veLich()">Bỏ hết</a>`:''}
      ${toi().org!=='PT'?`<button class="nut nho" onclick="themDVMoi('${toi().org}')">＋ Cả ${esc(tenNgan(O(toi().org)))}</button>`:''}
      <select class="o-nhap" style="width:auto;flex:1;min-width:170px" onchange="if(this.value)themDVMoi(this.value)"><option value="">🏢 Mời cả đơn vị / phòng…</option>${S.org.filter(o=>o.id!=='PT').map(o=>`<option value="${o.id}">${esc(tenNgan(o))} (${cayDuoi(o.id).flatMap(x=>thanhVien(x)).filter(u=>u.trangThai!=='khoa').length} người)</option>`).join('')}</select></div>`:''}
    ${L.loai==='hop'?`<label class="ld-bb"><input type="checkbox" id="ld-bb" ${L.batBuoc?'checked':''}> <span>📌 <b>Bắt buộc tham gia</b> — họp quan trọng: người được mời chỉ xác nhận <b>đã nhận</b>, không từ chối. Để trống: người được mời trả lời <b>tham gia / không tham gia</b> kèm lý do.</span></label>`:''}
    ${L.id&&L.loai==='hop'&&L.moi.length?bangPhanHoi(LH(L.id)):''}
    <label style="display:block;margin-top:10px"><input type="checkbox" id="ld-qt" ${L.quanTrong?'checked':''}> ❗ Quan trọng (tô đỏ trên lịch)</label>
    ${L.loai==='canhan'?`<label style="display:block;margin-top:8px"><input type="checkbox" id="ld-rt" ${L.riengTu?'checked':''}> 🔒 Riêng tư – thư ký chỉ thấy “Bận”, không thấy nội dung</label><label style="display:block;margin-top:8px"><input type="checkbox" id="ld-chan" ${L.chan?'checked':''}> ⛔ Giờ chặn – không xếp lịch khác vào giờ này (nghỉ trưa, làm việc riêng…)</label>`:''}
    ${L.id?hopChuanBi(LH(L.id),L.ngayMo||L.ngay)+hopKetLuan(LH(L.id),L.ngayMo||L.ngay):''}
  </div><div class="chan">${L.id?`<button class="nut" style="margin-right:auto" onclick="xoaLich('${L.id}')">🗑 Xoá</button>`:''}<button class="nut to" onclick="dongHop()">Huỷ</button><button class="nut chinh to" onclick="luuLich()">Lưu lịch</button></div>`,'min(620px,96vw)'); }
function luuLich(){ docLich(); LD.ten=(LD.ten||'').trim(); if(!LD.ten){ toast('Nhập nội dung lịch'); return; } if(!LD.ngay){ toast('Chọn ngày'); return; }
  if(!LD.caNgay&&!LD.gio){ toast('Chọn giờ bắt đầu hoặc đánh dấu “Cả ngày”'); return; }
  if(!LD.caNgay&&LD.den&&LD.den<=LD.gio){ toast('Giờ kết thúc phải sau giờ bắt đầu'); return; }
  if(LD.loai==='canhan'){ LD.moi=[]; LD.hinhThuc='off'; LD.link=''; LD.batBuoc=false; } else { LD.riengTu=false; LD.chan=false; }
  if(LD.loai==='hop'&&LD.hinhThuc==='on'&&!/^https?:\/\//.test((LD.link||'').trim())){ toast('Dán link họp trực tuyến (bắt đầu bằng https://)'); $('#ld-link')?.focus(); return; }
  if(!kiemTrungKhiLuu()) return;   /* bản 61: báo trùng giờ (cả giờ chặn) + gợi ý giờ trống */
  S.lichHen=S.lichHen||[]; let e=LD.id?LH(LD.id):null; const moiCu=e?(e.moi||[]):[];
  const gt={ten:LD.ten,ngay:LD.ngay,caNgay:LD.caNgay,gio:LD.caNgay?'':LD.gio,den:LD.caNgay?'':LD.den,noi:(LD.noi||'').trim(),ghiChu:(LD.ghiChu||'').trim(),nhac:LD.nhac,lap:LD.lap,quanTrong:LD.quanTrong,batBuoc:!!LD.batBuoc,moi:LD.moi,loai:LD.loai,hinhThuc:LD.hinhThuc,link:(LD.link||'').trim(),riengTu:!!LD.riengTu,chan:!!LD.chan};
  let doiTG=false;
  if(e){ const doiGio=e.ngay!==gt.ngay||e.gio!==gt.gio||e.nhac!==gt.nhac||e.lap!==gt.lap; doiTG=e.ngay!==gt.ngay||e.gio!==gt.gio||e.den!==gt.den||e.caNgay!==gt.caNgay||!!e.batBuoc!==gt.batBuoc;
    Object.assign(e,gt); if(doiGio) e.daBao=[]; if(doiTG) e.phanHoi={}; else if(e.phanHoi) Object.keys(e.phanHoi).forEach(u=>{ if(!gt.moi.includes(u)) delete e.phanHoi[u]; }); }
  else { e={id:uid('lh'),u:chuLich(),...gt,xong:[],daBao:[]}; S.lichHen.push(e); }
  if(laThay()){ e.datBoi=S.me; e.sepXem=false; delete e.sepKhong; baoTin([e.u],'lich',`🗂️ Thư ký ${U(S.me).name} đã ${LD.id?'sửa':'xếp'} lịch cho bạn: ${e.ten} · ${khiNao(e,e.ngay)}`,{k:'lich',ngay:e.ngay,id:e.id}); ghiNKTK(e.u,`${LD.id?'Sửa':'Đặt'} lịch “${e.ten}” · ${khiNao(e,e.ngay)}`); }
  const moiMoi=gt.moi.filter(u=>!moiCu.includes(u));
  const boMoi=moiCu.filter(u=>!gt.moi.includes(u));
  if(boMoi.length) baoTin(boMoi,'lich',`📅 ${tenDat()} đã bỏ bạn khỏi lịch: ${e.ten} · ${khiNao(e,e.ngay)}`,{k:'lich',ngay:e.ngay});
  const chuMoi=e.batBuoc?' · 📌 BẮT BUỘC tham gia – bấm xác nhận đã nhận':' · bấm để trả lời tham gia hay không';
  if(moiMoi.length) baoTin(moiMoi,'lich',`📅 ${tenDat()} mời bạn: ${e.ten} · ${khiNao(e,e.ngay)}${e.noi?' · '+e.noi:''}${chuMoi}`,{k:'lich',ngay:e.ngay,id:e.id});
  const conLaiMoi=gt.moi.filter(u=>moiCu.includes(u));
  if(doiTG&&conLaiMoi.length) baoTin(conLaiMoi,'lich',`📅 ${tenDat()} đã đổi lịch: ${e.ten} · ${khiNao(e,e.ngay)}${e.batBuoc?' · 📌 BẮT BUỘC tham gia':''} – vui lòng ${e.batBuoc?'xác nhận lại':'trả lời lại tham gia hay không'}`,{k:'lich',ngay:e.ngay,id:e.id});
  if(!luu()) return; dongHop(); UI.lichNgay=e.ngay; UI.lichThang=e.ngay.slice(0,7); kiemNhacLich();
  toast(moiMoi.length?`Đã lưu lịch, đã mời ${moiMoi.length} người`:'Đã lưu lịch'); ve(); }
function xoaLich(id){ const e=LH(id); if(!e) return; if(!confirm(`Xoá lịch “${e.ten}”${e.lap?' (xoá cả các lần lặp)':''}?`)) return;
  const tr=boThungRac('lich',e); S.lichHen=S.lichHen.filter(x=>x.id!==id); if(laThay()){ ghiNKTK(e.u,`Xoá lịch “${e.ten}”`); baoTin([e.u],'lich',`🗂️ Thư ký ${U(S.me).name} đã huỷ lịch của bạn: ${e.ten} · ${khiNao(e,e.ngay)}`,{k:'lich',ngay:e.ngay}); }
  if((e.moi||[]).length) baoTin(e.moi,'lich',`📅 ${tenDat()} đã huỷ lịch: ${e.ten} · ${khiNao(e,e.ngay)}`,{k:'lich',ngay:e.ngay});
  luu(); dongHop(); ve(); toastHoanTac('Đã xoá lịch',tr); }
function xongLich(id,d){ const e=LH(id); e.xong=e.xong||[]; const i=e.xong.indexOf(d); if(i>=0) e.xong.splice(i,1); else e.xong.push(d); luu(); ve(); }
function ghiNhanh(d){ const i=$('#ghi-nhanh'), t=(i?.value||'').trim(); if(!t){ i?.focus(); return; }
  S.lichHen=S.lichHen||[]; S.lichHen.push({id:uid('lh'),u:chuLich(),ten:t,ngay:d,caNgay:true,gio:'',den:'',noi:'',ghiChu:'',nhac:null,lap:'',quanTrong:false,moi:[],xong:[],daBao:[]});
  luu(); ve(); toast('Đã thêm ghi chú'); setTimeout(()=>$('#ghi-nhanh')?.focus(),50); }
function xemLich(e,d){ moHop(`<div class="dau"><h2 style="margin:0">📅 ${esc(e.ten)}</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">
    <p><b>${thuCua(d||e.ngay)}, ${ngayVN(d||e.ngay)}</b> · ${gioLich(e)}${e.lap?' · 🔁 '+LAP_LICH[e.lap].toLowerCase():''}</p>
    <p>${nhanLoai(e)} ${nutVaoHop(e)}</p>${e.link?`<p class="mot-dong">💻 <a href="${esc(linkAnToan(e.link))}" target="_blank" rel="noopener">${esc(e.link)}</a></p>`:''}
    ${e.noi?`<p>📍 ${esc(e.noi)}</p>`:''}${e.ghiChu?`<p>📝 ${esc(e.ghiChu)}</p>`:''}
    <p>Người mời: <b>${esc(U(e.u).name)}</b><br>Cùng dự: ${(e.moi||[]).map(u=>esc(U(u).name)).join(', ')}</p>
    <p>⏰ ${e.nhac==null?'Không nhắc':tenNhac(e.nhac)}</p>${hopPhanHoi(e,d)}${hopChuanBi(e,d||e.ngay)}${hopKetLuan(e,d||e.ngay)}</div>
    <div class="chan"><button class="nut to" onclick="dongHop();moChatRieng('${e.u}')">💬 Nhắn người mời</button><button class="nut chinh to" onclick="dongHop()">Đóng</button></div>`,'min(520px,96vw)'); }
/* ---------- bản 58: PHẢN HỒI LỜI MỜI HỌP ----------
   e.batBuoc = họp bắt buộc: người được mời chỉ "✓ Đã nhận, sẽ tham gia" (vướng việc thì nhắn người mời).
   Không bắt buộc: "✓ Tham gia" / "✗ Không tham gia" + lý do (bắt buộc ghi). e.phanHoi[uid] = {tl:'co'|'khong', lyDo, at}.
   Áp cho cả chuỗi lịch lặp. Đổi ngày / giờ / bắt buộc ⇒ xoá phản hồi, báo mọi người trả lời lại. Người mời nhận thông báo mỗi lần có phản hồi. */
const phCua = (e,u=chuLich()) => ((e.phanHoi||{})[u])||null;
const TL_LICH = { co:['✓ Tham gia','xanh'], khong:['✗ Không tham gia','do'] };
function nhanPhanHoi(e){ if(loaiLich(e)!=='hop'||!(e.moi||[]).length) return '';
  const bb=e.batBuoc?'<span class="nhan do">📌 Bắt buộc</span> ':'';
  const me=chuLich(); if(e.u===me){ const n=e.moi.length, co=e.moi.filter(u=>(phCua(e,u)||{}).tl==='co').length, kh=e.moi.filter(u=>(phCua(e,u)||{}).tl==='khong').length;
    return bb+`<span class="nhan trang">✓ ${co}/${n} tham gia${kh?` · ✗ ${kh} vắng`:''}</span> `; }
  if(!(e.moi||[]).includes(me)) return bb; const p=phCua(e,me);
  return bb+(p?`<span class="nhan ${TL_LICH[p.tl][1]}">${e.batBuoc&&p.tl==='co'?'✓ Đã nhận':TL_LICH[p.tl][0]}</span> `:`<span class="nhan cam">Chưa ${e.batBuoc?'xác nhận':'trả lời'}</span> `)+(p&&p.thay?'<span class="nhan trang">✍️ thư ký trả lời thay</span> ':''); }
function hopPhanHoi(e,d){ const me=chuLich(); if(loaiLich(e)!=='hop'||!(e.moi||[]).includes(me)) return ''; const p=phCua(e,me); if(me!==S.me){ const k=khongTraThay(e,me); if(k) return k; }
  if(e.batBuoc) return `<div class="ph-hop bb"><b>📌 Cuộc họp BẮT BUỘC tham gia.</b>${p&&p.tl==='co'?`<div>✓ Bạn đã xác nhận lúc ${gioVN(p.at)}.</div>`
      :`<div>Bấm xác nhận để người mời biết bạn đã nhận lịch.</div><div class="hang" style="margin-top:6px"><button class="nut chinh" onclick="traLoiLich('${e.id}','co','${d||''}')">✓ Đã nhận, sẽ tham gia</button></div>`}
    <div style="margin-top:6px">Vướng việc đột xuất: bấm <b>💬 Nhắn người mời</b> để báo trực tiếp.</div></div>`;
  if(UI.lhTuChoi===e.id) return `<div class="ph-hop"><b>Lý do không tham gia</b> <span>(người mời sẽ thấy)</span>
      <textarea id="ph-ly" class="o-nhap" rows="2" placeholder="Ví dụ: trùng lịch đi công tác nhà máy; cử anh Tùng dự thay">${esc(p&&p.lyDo||'')}</textarea>
      <div class="hang" style="margin-top:6px"><button class="nut" onclick="UI.lhTuChoi=null;xemLich(LH('${e.id}'),'${d||''}')">Huỷ</button><button class="nut chinh" onclick="traLoiLich('${e.id}','khong','${d||''}')">Gửi: không tham gia</button></div></div>`;
  return `<div class="ph-hop"><b>${me===S.me?'Bạn':esc(tenDayDu(me))} sẽ tham gia?</b>${p?` <span class="nhan ${TL_LICH[p.tl][1]}">${TL_LICH[p.tl][0]}</span>${p.lyDo?`<div>Lý do: ${esc(p.lyDo)}</div>`:''}`:' <span class="nhan cam">Chưa trả lời</span>'}
    <div class="hang" style="margin-top:6px"><button class="nut ${p&&p.tl==='co'?'chinh':''}" onclick="traLoiLich('${e.id}','co','${d||''}')">✓ Tham gia</button><button class="nut ${p&&p.tl==='khong'?'chinh':''}" onclick="UI.lhTuChoi='${e.id}';xemLich(LH('${e.id}'),'${d||''}');setTimeout(()=>$('#ph-ly')?.focus(),40)">✗ Không tham gia</button></div></div>`; }
function traLoiLich(id,tl,d,nhanh){ const e=LH(id), me=chuLich(); if(!e||!(e.moi||[]).includes(me)) return;
  if(me!==S.me&&(!quyenLich(me,'toan')||e.batBuoc)){ toast(e.batBuoc?'Họp bắt buộc – sếp tự xác nhận':'Cần quyền thư ký toàn quyền để trả lời thay'); return; } let lyDo='';
  if(tl==='khong'){ if(e.batBuoc){ toast('Họp bắt buộc – nhắn người mời nếu vướng việc'); return; } lyDo=($('#ph-ly')?.value||'').trim().slice(0,300); if(lyDo.length<3){ toast('Ghi lý do không tham gia'); $('#ph-ly')?.focus(); return; } }
  const cu=phCua(e,me); if(cu&&cu.tl===tl&&(cu.lyDo||'')===lyDo){ UI.lhTuChoi=null; xemLich(e,d||e.ngay); return; }
  e.phanHoi=e.phanHoi||{}; e.phanHoi[me]={tl,lyDo,at:new Date().toISOString(),...(me!==S.me?{thay:S.me}:{})}; UI.lhTuChoi=null;
  if(me!==S.me){ ghiNKTK(me,`Trả lời thay “${e.ten}”: ${tl==='co'?'tham gia':'không tham gia – '+lyDo}`); baoTin([me],'lich',`🗂️ Thư ký ${U(S.me).name} đã trả lời thay bạn: ${tl==='co'?'tham gia':'không tham gia – '+lyDo} · ${e.ten}`,{k:'lich',ngay:e.ngay,id:e.id}); }
  baoTin([e.u],'lich',`📅 ${tenDat()} ${tl==='co'?(e.batBuoc?'đã nhận lịch, sẽ tham gia':'sẽ tham gia'):'KHÔNG tham gia – '+lyDo}: ${e.ten} · ${khiNao(e,e.ngay)}`,{k:'lich',ngay:e.ngay,id:e.id});
  if(!luu()) return; toast(tl==='co'?(e.batBuoc?'Đã xác nhận với người mời':'Đã báo người mời: bạn tham gia'):'Đã báo người mời: bạn không tham gia'); if(nhanh) ve(); else xemLich(e,d||e.ngay); }
/* bản 59: nút trả lời ĐƯA RA NGOÀI — anh thử không thấy nút (nằm trong hộp chi tiết).
   Dòng lịch (Hôm nay, Lịch tuần, trang Lịch) + khung "📩 Lời mời họp chờ bạn trả lời" trên Hôm nay. Không tham gia ⇒ mở hộp ghi lý do. */
const choTraLoi = (e,u=chuLich()) => loaiLich(e)==='hop'&&e.u!==u&&(e.moi||[]).includes(u)&&!phCua(e,u);
function nutTraLoiNhanh(e,d){ if(!choTraLoi(e)||(laThay()&&(!quyenLich(chuLich(),'toan')||e.batBuoc))) return '';
  return `<div class="ph-nhanh" onclick="event.stopPropagation()">${e.batBuoc?`<button class="nut nho chinh" onclick="traLoiLich('${e.id}','co','${d}',1)">✓ Đã nhận, sẽ tham gia</button>`
    :`<button class="nut nho chinh" onclick="traLoiLich('${e.id}','co','${d}',1)">✓ Tham gia</button><button class="nut nho" onclick="UI.lhTuChoi='${e.id}';xemLich(LH('${e.id}'),'${d}');setTimeout(()=>$('#ph-ly')?.focus(),40)">✗ Không tham gia</button>`}</div>`; }
function theLoiMoiHop(){ const hn=homNay(), ds=(S.lichHen||[]).filter(e=>choTraLoi(e)).map(e=>{ let d=null; for(let i=0;i<=60&&!d;i++){ const x=congNgay(hn,i); if(coNgay(e,x)) d=x; } return d?{e,d}:null; })
    .filter(Boolean).sort((a,b)=>(a.d+(a.e.gio||'')).localeCompare(b.d+(b.e.gio||'')));
  if(!ds.length) return '';
  return `<div class="the the-moi-hop"><div class="dau-the"><h2>📩 Lời mời họp chờ bạn trả lời <span class="nhan do">${ds.length}</span></h2></div>
    ${ds.map(({e,d})=>`<div class="moi-hop-dong" onclick="moLich('${e.id}','${d}')"><div class="ten"><div class="t">${e.batBuoc?'<span class="nhan do">📌 Bắt buộc</span> ':''}<b>${esc(e.ten)}</b></div>
      <div class="phu">${khiNao(e,d)}${e.noi?' · 📍 '+esc(e.noi):''} · mời bởi <b>${esc(U(e.u).name)}</b></div></div>${nutTraLoiNhanh(e,d)}</div>`).join('')}</div>`; }
/* người mời: bảng phản hồi trong hộp sửa lịch */
function bangPhanHoi(e){ if(!e||!(e.moi||[]).length) return ''; const ds=e.moi.map(u=>({u,p:phCua(e,u)}));
  const co=ds.filter(x=>x.p&&x.p.tl==='co'), kh=ds.filter(x=>x.p&&x.p.tl==='khong'), chua=ds.filter(x=>!x.p);
  return `<div class="ph-bang"><div class="hang" style="flex-wrap:wrap"><b>📊 Phản hồi lời mời</b><span class="nhan xanh">✓ ${co.length} ${e.batBuoc?'đã nhận':'tham gia'}</span>${e.batBuoc?'':`<span class="nhan do">✗ ${kh.length} không tham gia</span>`}<span class="nhan cam">${chua.length} chưa ${e.batBuoc?'xác nhận':'trả lời'}</span>
      ${chua.length?`<button class="nut nho" style="margin-left:auto" onclick="nhacPhanHoi('${e.id}')">🔔 Nhắc ${chua.length} người chưa ${e.batBuoc?'xác nhận':'trả lời'}</button>`:''}</div>
    ${[...kh,...chua,...co].map(({u,p})=>`<div class="ph-dong"><span class="mot-dong"><b>${esc((U(u)||{}).name||u)}</b> · ${esc(tenNgan(O((U(u)||{}).org))||'')}</span>
      <span>${p?`<span class="nhan ${TL_LICH[p.tl][1]}">${e.batBuoc&&p.tl==='co'?'✓ Đã nhận':TL_LICH[p.tl][0]}</span>`:`<span class="nhan cam">Chưa ${e.batBuoc?'xác nhận':'trả lời'}</span>`}</span>
      ${p&&p.lyDo?`<div class="ph-ly">Lý do: ${esc(p.lyDo)}</div>`:''}</div>`).join('')}
    <div class="ghi-chu" style="margin-top:4px">Đổi ngày / giờ hoặc ô “Bắt buộc” thì mọi người phải trả lời lại.</div></div>`; }
function nhacPhanHoi(id){ const e=LH(id); if(!e) return; const chua=(e.moi||[]).filter(u=>!phCua(e,u)); if(!chua.length) return;
  baoTin(chua,'lich',`🔔 ${U(S.me).name} nhắc: ${e.batBuoc?'xác nhận đã nhận lịch họp BẮT BUỘC':'trả lời tham gia hay không'} – ${e.ten} · ${khiNao(e,e.ngay)}`,{k:'lich',ngay:e.ngay,id:e.id});
  luu(); toast(`Đã nhắc ${chua.length} người`); }
function khiNao(e,d){ const hn=homNay(); const n=d===hn?'hôm nay':d===congNgay(hn,1)?'ngày mai':thuCua(d)+' '+ngayVN(d); return n+(e.caNgay||!e.gio?'':' lúc '+e.gio); }

/* ---------- nhắc trước: kiểm định kỳ, tạo thông báo cho người tạo + người được mời ---------- */
function kiemNhacLich(){ if(!S||!S.lichHen) return; const now=Date.now(), hn=homNay(); let moiToi=0, doi=false;
  S.lichHen.forEach(e=>{ if(e.nhac==null) return; e.daBao=e.daBao||[];
    for(let i=0;i<=8;i++){ const d=congNgay(hn,i); if(!coNgay(e,d)||xongNgay(e,d)) continue;
      const a=batDau(e,d).getTime(), bao=a-e.nhac*60000; if(now<bao||now>=ketThuc(e,d).getTime()) continue;
      [e.u,...(e.moi||[]).filter(u=>(phCua(e,u)||{}).tl!=='khong')].forEach(u=>{ const k=u+'|'+d;   /* bản 58: không nhắc người đã báo vắng */ if(e.daBao.includes(k)) return; e.daBao.push(k); doi=true;
        S.tb=S.tb||[]; S.tb.push({id:uid('tb'),u,loai:'lich',t:`⏰ ${e.ten} · ${khiNao(e,d)}${e.noi?' · '+e.noi:''}`,di:{k:'lich',ngay:d},at:new Date().toISOString(),doc:false,bao:false});
        if(u===S.me){ moiToi++; toast(`⏰ Nhắc lịch: ${e.ten} – ${khiNao(e,d)}`); } }); } });
  if(!doi) return; luu();
  if(moiToi){ const n=soTB(); const c=$('#nut-tb'); if(c) c.innerHTML='🔔'+(n?`<span class="so-tb">${n}</span>`:''); if(typeof baoHeThong==='function') setTimeout(baoHeThong,300);
    if(['homnay','lich'].includes(trangHienTai())&&!$('#hop')) ve(); } }
setInterval(()=>{ try{ kiemNhacLich(); }catch(e){} }, 30000);

/* ---------- mời người: gõ tên / @tên tìm người, gõ tên phòng mời cả đơn vị ---------- */
function goiYMoi(q){ const box=$('#moi-goi-y'); if(!box) return; q=(q||'').replace(/^@/,'').trim(); if(!q){ box.classList.add('an'); box.innerHTML=''; return; }
  const nguoi=S.users.filter(u=>u.id!==S.me&&u.id!==chuLich()&&u.trangThai!=='khoa'&&!laTKHT(u)&&!LD.moi.includes(u.id)&&khopTim(u.name+' '+u.title+' '+u.tk,q)).slice(0,8);
  const dv=S.org.filter(o=>o.id!=='PT'&&khopTim(o.name+' '+tenNgan(o),q)).slice(0,5);
  const soDV=id=>cayDuoi(id).flatMap(x=>thanhVien(x)).filter(u=>u.trangThai!=='khoa'&&u.id!==S.me&&!LD.moi.includes(u.id)).length;
  box.innerHTML=(nguoi.map((u,i)=>`<div class="gy ${i===0?'dau':''}" onmousedown="event.preventDefault();themMoi('${u.id}')">${anh(u,26)}<div class="ten"><b>${esc(u.name)}</b><div class="phu">${esc(u.title)} · ${esc(tenNgan(O(u.org)))}</div></div></div>`).join('')
    +dv.map(o=>`<div class="gy" onmousedown="event.preventDefault();themDVMoi('${o.id}')"><span class="ic-gy">🏢</span><div class="ten"><b>Cả ${esc(tenNgan(o))}</b><div class="phu">mời ${soDV(o.id)} người</div></div></div>`).join(''))||'<div class="gy-trong">Không tìm thấy người / đơn vị.</div>';
  box.classList.remove('an'); }
function phimMoi(ev,o){ if(ev.key==='Enter'){ ev.preventDefault(); $('#moi-goi-y .gy')?.dispatchEvent(new Event('mousedown')); }
  else if(ev.key==='Backspace'&&!o.value&&LD.moi.length){ docLich(); LD.moi.pop(); veLich(); setTimeout(()=>$('#ld-moi')?.focus(),20); }
  else if(ev.key==='Escape'){ $('#moi-goi-y')?.classList.add('an'); } }
function themMoi(u){ docLich(); if(!LD.moi.includes(u)) LD.moi.push(u); veLich(); setTimeout(()=>$('#ld-moi')?.focus(),20); }
function themDVMoi(id){ docLich(); const ds=cayDuoi(id).flatMap(x=>thanhVien(x)).filter(u=>u.trangThai!=='khoa'&&u.id!==S.me).map(u=>u.id); let n=0; ds.forEach(u=>{ if(!LD.moi.includes(u)){ LD.moi.push(u); n++; } });
  veLich(); toast(n?`Đã thêm ${n} người của ${tenNgan(O(id))}`:'Mọi người của đơn vị này đã có trong danh sách'); setTimeout(()=>$('#ld-moi')?.focus(),20); }
