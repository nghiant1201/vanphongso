/* ===== ĐƠN XIN NGHỈ (bản 71, anh yêu cầu 07/12/2026) =====
   Trong Lịch của tôi: chọn ngày → “🌴 Xin nghỉ” → loại (phép năm / việc gia đình / việc cá nhân / ốm / không lương), lý do,
   từ ngày – đến ngày (1 ngày thì chọn cả ngày / sáng / chiều), người duyệt (mặc định cấp trên trực tiếp – quanLyCua).
   Người duyệt nhận thông báo + dòng trong “Chờ tôi xử lý” → Duyệt / Từ chối (ghi lý do).
   Trên lịch: ngày nghỉ tô XÁM cả ô (màu bận việc riêng), ghi “chờ duyệt” khi chưa duyệt.
   Lý do chỉ người xin, người duyệt và quản trị xem; người khác (thư ký, trưởng phòng) chỉ thấy loại nghỉ.
   Đã duyệt / từ chối = khoá; người xin chỉ HUỶ được khi còn chờ duyệt hoặc đã duyệt mà chưa tới ngày nghỉ.
   Dữ liệu: S.nghi=[{id,u,loai,tu,den,buoi,lyDo,banGiao,duyet,tt:'cho'|'duyet'|'tuchoi'|'huy',at,xl:{u,at,ly},log:[]}] */
const LOAI_NGHI = {phep:'Nghỉ phép năm', giadinh:'Việc gia đình', canhan:'Việc cá nhân', om:'Nghỉ ốm', khongluong:'Nghỉ không lương'};
const BUOI_NGHI = {ca:'Cả ngày', sang:'Buổi sáng', chieu:'Buổi chiều'};
const TT_NGHI = {cho:['Chờ duyệt','cam'], duyet:['Đã duyệt','xanh'], tuchoi:['Từ chối','do'], huy:['Đã huỷ','trang']};
const DNg = id => (S.nghi||[]).find(x=>x.id===id);
const nghiCo = (n,d) => d>=n.tu && d<=n.den;
const conHieuLucNghi = n => n.tt==='cho' || n.tt==='duyet';
function soNgayNghi(n){ if(n.tu===n.den) return n.buoi&&n.buoi!=='ca'?0.5:(dNgay(n.tu).getDay()===0?0:1);
  let c=0; for(let d=n.tu; d<=n.den; d=congNgay(d,1)) if(dNgay(d).getDay()!==0) c++; return c; }   /* không tính Chủ nhật */
/* bản 73 (anh chốt 07/12/2026): THƯ KÝ chỉ thấy ngày nghỉ của lãnh đạo (BGĐ) đã uỷ quyền cho mình (quyenLich ở thuky.js) — để nắm và xếp lịch;
   không thấy ngày nghỉ của người khác. Người được xem đơn: người xin, người duyệt, quản trị, thư ký được uỷ quyền, cấp trên quản lý người xin. */
const laThuKyCuaNghi = n => n.u!==S.me && typeof quyenLich==='function' && quyenLich(n.u);
const xemLyDoNghi = n => n.u===S.me || n.duyet===S.me || laQuanTri(toi()) || laThuKyCuaNghi(n);
const xemDuocNghi = n => xemLyDoNghi(n) || phamVi(S.me).includes((U(n.u)||{}).org);
function baoThuKyNghi(n,t){ if(typeof thuKyCua!=='function') return; const tk=thuKyCua(n.u).filter(x=>x!==S.me); if(tk.length) baoTin(tk,'lich',t,{k:'nghi',id:n.id}); }
/* giờ bận của đơn nghỉ cho trungLich (chống trùng khi đặt / xếp lịch, mời họp): sáng 07:30–12:00, chiều 13:00–17:30 */
function nghiTrung(u,ngay){ return nghiNgay(ngay,u).map(n=>{ const b=n.tu===n.den?n.buoi:'ca';
  return {id:'nghi:'+n.id, u, ten:'🌴 '+tenNghi(n)+(n.tt==='cho'?' (đơn chờ duyệt)':' (nghỉ)'), caNgay:b==='ca', gio:b==='chieu'?'13:00':b==='sang'?'07:30':'', den:b==='chieu'?'17:30':b==='sang'?'12:00':'', laNghi:true}; }); }
const ghiNghi = (n,t) => (n.log=n.log||[]).push({u:S.me,t,at:new Date().toISOString()});
/* người có thể duyệt: cấp trên trực tiếp trước, rồi trưởng / phó đơn vị, người phụ trách, trưởng đơn vị cấp trên */
function nguoiDuyetNghi(u=S.me){ const nd=U(u), o=O(nd.org), cha=o?O(o.parent):null;
  const ds=[quanLyCua(u), ...(o?truongPho(o.id):[]), ...((o&&o.phuTrach)||[]).map(x=>x.u), cha?cha.head:null];
  return [...new Set(ds)].filter(x=>x&&x!==u&&U(x)&&U(x).trangThai!=='khoa'); }
const tenNghi = n => LOAI_NGHI[n.loai]||'Nghỉ';
const khoangNghi = n => n.tu===n.den?`${thuCua(n.tu)} ${ngayVN(n.tu)}${n.buoi&&n.buoi!=='ca'?' · '+BUOI_NGHI[n.buoi].toLowerCase():''}`:`${ngayVN(n.tu)} → ${ngayVN(n.den)}`;
/* nhãn “🌴 nghỉ hôm nay / sắp nghỉ” của 1 sếp cho thư ký (14 ngày tới) */
function nhanNghiSep(s){ const hn=homNay(), den=congNgay(hn,14), ds=(S.nghi||[]).filter(n=>n.u===s&&conHieuLucNghi(n)&&n.den>=hn&&n.tu<=den).sort((a,b)=>a.tu.localeCompare(b.tu));
  return ds.map(n=>`<a onclick="moNghi('${n.id}')"><span class="nhan den">🌴 ${nghiCo(n,hn)?'Nghỉ hôm nay':'Nghỉ '+khoangNghi(n)}${n.tt==='cho'?' (chờ duyệt)':''}</span></a>`).join(''); }
const nhanTTNghi = n => `<span class="nhan ${TT_NGHI[n.tt][1]}">${TT_NGHI[n.tt][0]}</span>`;

/* mục lịch cho mucNgay (lich.js) */
const nghiNgay = (d,u) => (S.nghi||[]).filter(n=>n.u===u&&conHieuLucNghi(n)&&nghiCo(n,d));
function dongNghi(m){ const n=m.n;
  return `<div class="dong-lich ml-chan" onclick="moNghi('${n.id}')"><span class="ic-l">🌴</span><div class="gio-l">${n.tu===n.den&&n.buoi&&n.buoi!=='ca'?BUOI_NGHI[n.buoi]:'Cả ngày'}</div>
    <div class="ten"><div class="t">${esc(tenNghi(n))}${n.u!==S.me?' – '+esc(tenDayDu(n.u)):''}</div><div class="phu">${nhanTTNghi(n)} ${n.tt==='cho'?'chờ '+esc(U(n.duyet)?.name||'')+' duyệt':n.xl?'duyệt bởi '+esc(tenNg(n.xl.u)):''}</div></div></div>`; }

/* đơn nghỉ đang chờ tôi duyệt (Chờ tôi xử lý ở app.js) */
const nghiChoToi = () => (S.nghi||[]).filter(n=>n.tt==='cho'&&n.duyet===S.me);
function dongNghiCho(n,D=''){ return `<div class="dong-viec" onclick="${D}moNghi('${n.id}')"><span>🌴</span><div class="ten"><div class="t">Duyệt đơn xin nghỉ phép: ${esc(tenNg(n.u))} – ${esc(tenNghi(n))}</div><div class="phu">${khoangNghi(n)} · ${so(soNgayNghi(n),1)} ngày</div></div>
  <button class="nut xanh nho" onclick="event.stopPropagation();duyetNghi('${n.id}');if($('#man-hop'))moChoXuLy()">Duyệt</button></div>`; }

/* thẻ trong trang Lịch */
function theNghiLich(){ S.nghi=S.nghi||[]; const cho=nghiChoToi(), cua=S.nghi.filter(n=>n.u===S.me).sort((a,b)=>b.tu.localeCompare(a.tu)).slice(0,4);
  const nam=homNay().slice(0,4), daNghi=S.nghi.filter(n=>n.u===S.me&&n.tt==='duyet'&&n.tu.startsWith(nam)).reduce((s,n)=>s+soNgayNghi(n),0);
  return `<div class="the"><div class="dau-the"><h2>🌴 Nghỉ phép</h2><div class="phai"><button class="nut chinh nho" onclick="moXinNghi('${UI.lichNgay||homNay()}')">📝 Đơn xin nghỉ phép</button></div></div>
    <div class="dv-tom">Năm ${nam} đã nghỉ (đã duyệt): <b>${so(daNghi,1)} ngày</b></div>
    ${cho.length?`<div class="nhom-viec">Chờ tôi duyệt (${cho.length})</div>${cho.map(n=>dongNghiCho(n)).join('')}`:''}
    ${cua.length?`<div class="nhom-viec">Đơn xin nghỉ phép của tôi</div>${cua.map(n=>`<div class="dong-viec" onclick="moNghi('${n.id}')"><span>🌴</span><div class="ten"><div class="t">${esc(tenNghi(n))} · ${khoangNghi(n)}</div><div class="phu">${nhanTTNghi(n)} ${so(soNgayNghi(n),1)} ngày · người duyệt ${esc(U(n.duyet)?.name||'—')}</div></div></div>`).join('')}`
      :'<div>Chưa có đơn xin nghỉ. Chọn ngày trên lịch rồi bấm <b>📝 Đơn xin nghỉ phép</b>.</div>'}</div>`; }

/* ---- tạo đơn ---- */
let XN=null;
function moXinNghi(ngay){ const d=ngay&&ngay>=homNay()?ngay:homNay(); const ds=nguoiDuyetNghi();
  XN={loai:'giadinh', tu:d, den:d, buoi:'ca', lyDo:'', banGiao:'', duyet:ds[0]||''}; veXinNghi(); }
function docXinNghi(){ const v=s=>$(s)?.value; if(!$('#xn-tu')) return; Object.assign(XN,{loai:v('#xn-loai'),tu:v('#xn-tu')||XN.tu,den:v('#xn-den')||XN.den,buoi:v('#xn-buoi')||'ca',lyDo:v('#xn-ly'),banGiao:v('#xn-bg'),duyet:v('#xn-duyet')||''}); if(XN.den<XN.tu) XN.den=XN.tu; }
function veXinNghi(){ const ds=nguoiDuyetNghi(), mot=XN.tu===XN.den, sn=soNgayNghi(XN);
  const trung=[]; for(let d=XN.tu; d<=XN.den&&trung.length<6; d=congNgay(d,1)) (S.lichHen||[]).filter(e=>cuaToiLich(e)&&coNgay(e,d)&&!e.chan).forEach(e=>trung.push({e,d}));
  const daCo=(S.nghi||[]).filter(n=>n.u===S.me&&conHieuLucNghi(n)&&n.tu<=XN.den&&n.den>=XN.tu);
  moHop(`<div class="dau"><h2 style="margin:0">🌴 Đơn xin nghỉ phép</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">✕</button></div>
  <div class="than"><div class="truong">
    <label>Loại nghỉ</label><select id="xn-loai" onchange="docXinNghi()">${Object.entries(LOAI_NGHI).map(([k,t])=>`<option value="${k}" ${XN.loai===k?'selected':''}>${t}</option>`).join('')}</select>
    <label>Từ ngày</label><input type="date" id="xn-tu" value="${XN.tu}" min="${homNay()}" onchange="if(ngayDuHN(this.value)){docXinNghi();veXinNghi()}">
    <label>Đến ngày</label><input type="date" id="xn-den" value="${XN.den}" min="${XN.tu}" onchange="if(ngayDuHN(this.value)){docXinNghi();veXinNghi()}">
    ${mot?`<label>Thời gian</label><select id="xn-buoi" onchange="docXinNghi();veXinNghi()">${Object.entries(BUOI_NGHI).map(([k,t])=>`<option value="${k}" ${XN.buoi===k?'selected':''}>${t}</option>`).join('')}</select>`:''}
    <label>Số ngày</label><div><b>${so(sn,1)} ngày</b>${!mot?' (không tính Chủ nhật)':''}</div>
    <label>Lý do <b class="chu-do">*</b></label><textarea id="xn-ly" rows="3" placeholder="VD: Về quê dự đám cưới em gái" oninput="XN.lyDo=this.value">${esc(XN.lyDo)}</textarea>
    <label>Bàn giao việc</label><input id="xn-bg" value="${esc(XN.banGiao)}" placeholder="Không bắt buộc – VD: Anh Khoa xử lý thay việc gấp" oninput="XN.banGiao=this.value">
    <label>Người duyệt</label>${ds.length?`<select id="xn-duyet" onchange="docXinNghi()">${ds.map((u,i)=>`<option value="${u}" ${XN.duyet===u?'selected':''}>${esc(tenNg(u))} – ${esc((U(u)||{}).title||'')}${i===0?' (cấp trên trực tiếp)':''}</option>`).join('')}</select>`:'<div><b>Không cần duyệt</b> (anh/chị là cấp cao nhất) – đơn tự ghi nhận.</div>'}
  </div>
  ${daCo.length?`<div class="kiem cam">⚠️ Đã có đơn nghỉ trùng ngày: ${daCo.map(n=>`${esc(tenNghi(n))} ${khoangNghi(n)} (${TT_NGHI[n.tt][0].toLowerCase()})`).join('; ')}</div>`:''}
  ${(()=>{ const v=viecTrongNghi({...XN,u:S.me}); return v.length?`<div class="kiem cam">✅ Anh/chị có ${v.length} việc hạn trong những ngày nghỉ – nhớ bàn giao hoặc xin người giao đổi hạn:<div>${v.slice(0,6).map(t=>`· ${ngayVN(t.due)}: <b>${esc(t.title)}</b> (giao bởi ${esc(tenNg(t.creator))})`).join('<br>')}</div></div>`:''; })()}
  ${trung.length?`<div class="kiem cam">📅 Trong những ngày nghỉ anh/chị đang có lịch – nhớ báo hoặc trả lời “Không tham gia”:<div>${trung.map(x=>`· ${thuCua(x.d)} ${ngayVN(x.d)} ${gioLich(x.e)}: <b>${esc(x.e.ten)}</b>`).join('<br>')}</div></div>`:''}
  <div class="hang phai-hang" style="margin-top:12px"><button class="nut to" onclick="dongHop()">Huỷ</button><button class="nut to chinh" onclick="guiXinNghi()">📨 Gửi đơn</button></div></div>`); }
function guiXinNghi(){ docXinNghi(); if(!ngayDuHN(XN.tu)||!ngayDuHN(XN.den)){ toast('Ngày nghỉ chưa đúng – chọn lại ngày'); return; } const ly=(XN.lyDo||'').trim(); if(!ly){ toast('Cần ghi lý do nghỉ'); $('#xn-ly')?.focus(); return; }
  if(XN.tu<homNay()){ toast('Không xin nghỉ cho ngày đã qua'); return; }
  if((S.nghi||[]).some(n=>n.u===S.me&&conHieuLucNghi(n)&&n.tu<=XN.den&&n.den>=XN.tu)){ toast('Đã có đơn nghỉ trùng ngày – huỷ đơn cũ trước'); return; }
  if(soNgayNghi(XN)===0){ toast('Khoảng ngày chỉ có Chủ nhật'); return; }
  const tuDuyet=!nguoiDuyetNghi().length; S.nghi=S.nghi||[];
  const n={id:uid('ng'), u:S.me, loai:XN.loai, tu:XN.tu, den:XN.den, buoi:XN.tu===XN.den?XN.buoi:'ca', lyDo:ly, banGiao:(XN.banGiao||'').trim(), duyet:tuDuyet?null:XN.duyet,
    tt:tuDuyet?'duyet':'cho', at:new Date().toISOString(), xl:tuDuyet?{u:S.me,at:new Date().toISOString(),ly:'Tự ghi nhận'}:null, log:[]};
  ghiNghi(n,'Gửi đơn: '+tenNghi(n)+' '+khoangNghi(n)); S.nghi.push(n);
  if(!tuDuyet) baoTin([n.duyet],'lich',`${tenNg(S.me)} xin nghỉ ${khoangNghi(n)} (${tenNghi(n).toLowerCase()}), chờ bạn duyệt`,{k:'nghi',id:n.id});
  baoThuKyNghi(n,`🌴 ${tenDayDu(n.u)} ${tuDuyet?'nghỉ':'gửi đơn xin nghỉ'} ${khoangNghi(n)} – thư ký lưu ý khi xếp lịch`);
  luu(); dongHop(); toast(tuDuyet?'Đã ghi nhận ngày nghỉ':'Đã gửi đơn tới '+tenNg(n.duyet)); UI.lichNgay=n.tu; UI.lichThang=n.tu.slice(0,7); ve(); }

/* ---- xem / duyệt / từ chối / huỷ ---- */
function moNghi(id){ const n=DNg(id); if(!n) return; if(!xemDuocNghi(n)){ toast('Anh/chị không có quyền xem đơn nghỉ này'); return; } const laDuyet=n.duyet===S.me&&n.tt==='cho', laToi=n.u===S.me;
  const huyDuoc=laToi&&(n.tt==='cho'||(n.tt==='duyet'&&n.tu>homNay()));
  moHop(`<div class="dau"><h2 style="margin:0">🌴 Đơn xin nghỉ phép – ${esc(tenNghi(n))}</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">✕</button></div>
  <div class="than"><div class="truong">
    <label>Người xin</label><div>${anh(U(n.u),20)} <b>${esc(tenNg(n.u))}</b> · ${esc((U(n.u)||{}).title||'')}</div>
    <label>Thời gian</label><div><b>${khoangNghi(n)}</b> · ${so(soNgayNghi(n),1)} ngày</div>
    <label>Trạng thái</label><div>${nhanTTNghi(n)}${n.xl?` ${esc(tenNg(n.xl.u))} · ${gioVN(n.xl.at)}`:''}</div>
    ${xemLyDoNghi(n)?`<label>Lý do</label><div>${esc(n.lyDo)}</div>`:''}
    ${n.banGiao?`<label>Bàn giao</label><div>${esc(n.banGiao)}</div>`:''}
    <label>Người duyệt</label><div>${n.duyet?esc(tenNg(n.duyet)):'Không cần duyệt'}</div>
    ${n.xl&&n.xl.ly&&n.tt!=='duyet'?`<label>${n.tt==='tuchoi'?'Lý do từ chối':'Ghi chú'}</label><div>${esc(n.xl.ly)}</div>`:''}
  </div>
  ${['duyet','tuchoi'].includes(n.tt)?`<div class="kiem">🔒 Đơn đã ${n.tt==='duyet'?'duyệt':'bị từ chối'} – không sửa được.${huyDuoc?' Chưa tới ngày nghỉ nên anh/chị vẫn huỷ được đơn.':''}</div>`:''}
  <div class="nhom-nut" style="margin:12px 0">${laDuyet?`<button class="nut xanh" onclick="duyetNghi('${id}')">✔ Duyệt</button><button class="nut do-chu" onclick="tuChoiNghi('${id}')">✗ Từ chối</button>`:''}
    ${huyDuoc?`<button class="nut" onclick="huyNghi('${id}')">✖ Huỷ đơn</button>`:''}</div>
  <h3>Nhật ký</h3>${(n.log||[]).slice().reverse().map(l=>`<div class="nhat-ky">${gioVN(l.at)} · <b>${esc(tenNg(l.u))}</b>: ${esc(l.t)}</div>`).join('')}</div>`); }
function duyetNghi(id){ const n=DNg(id); if(!n||n.tt!=='cho'||n.duyet!==S.me){ toast('Chỉ người duyệt được duyệt đơn đang chờ'); return; }
  n.tt='duyet'; n.xl={u:S.me,at:new Date().toISOString()}; ghiNghi(n,'Duyệt đơn nghỉ');
  baoTin([n.u],'lich',`${tenNg(S.me)} đã duyệt đơn nghỉ ${khoangNghi(n)} của bạn`,{k:'nghi',id}); baoThuKyNghi(n,`🌴 Đơn nghỉ ${khoangNghi(n)} của ${tenDayDu(n.u)} đã được duyệt`);
  viecTrongNghi(n).filter(t=>t.creator!==n.u).forEach(t=>{ baoTin([t.creator],'viec',`🌴 ${tenNg(n.u)} nghỉ phép ${khoangNghi(n)} – việc “${t.title}” hạn ${ngayVN(t.due)} rơi vào ngày nghỉ, cân nhắc đổi hạn / giao người khác`,{k:'viec',id:t.id}); ghiNhatKy(t,`Người làm nghỉ phép ${khoangNghi(n)} (đơn đã duyệt)`); }); luu(); toast('Đã duyệt đơn nghỉ'); if($('#hop')&&!$('#hop .dong-viec')) dongHop(); ve(); }
function tuChoiNghi(id){ const n=DNg(id); if(!n||n.tt!=='cho'||n.duyet!==S.me) return;
  hoiLyDo('Lý do không duyệt?', ly=>{ n.tt='tuchoi'; n.xl={u:S.me,at:new Date().toISOString(),ly}; ghiNghi(n,'Từ chối: '+ly);
    baoTin([n.u],'lich',`${tenNg(S.me)} không duyệt đơn nghỉ ${khoangNghi(n)}: ${ly}`,{k:'nghi',id}); baoThuKyNghi(n,`Đơn nghỉ ${khoangNghi(n)} của ${tenDayDu(n.u)} không được duyệt – lịch giữ nguyên`); luu(); dongHop(); toast('Đã từ chối'); ve(); }); }
function huyNghi(id){ const n=DNg(id); if(!n||n.u!==S.me) return; if(!(n.tt==='cho'||(n.tt==='duyet'&&n.tu>homNay()))){ toast('Đơn này không huỷ được nữa'); return; }
  hoi('Huỷ đơn xin nghỉ '+khoangNghi(n)+'?',()=>{ const daDuyet=n.tt==='duyet'; n.tt='huy'; ghiNghi(n,'Huỷ đơn');
    if(n.duyet) baoTin([n.duyet],'lich',`${tenNg(S.me)} đã huỷ đơn nghỉ ${khoangNghi(n)}${daDuyet?' (đơn đã duyệt)':''}`,{k:'nghi',id}); baoThuKyNghi(n,`${tenDayDu(n.u)} đã huỷ đơn nghỉ ${khoangNghi(n)}`); luu(); dongHop(); toast('Đã huỷ đơn'); ve(); }); }
function diToiNghi(id){ const n=DNg(id); if(!n) return; UI.lichCua=laThuKyCuaNghi(n)?n.u:''; UI.lichNgay=n.tu; UI.lichThang=n.tu.slice(0,7);
  if(location.hash!=='#lich'){ location.hash='#lich'; setTimeout(()=>moNghi(id),80); } else { ve(); moNghi(id); } }

/* ===== bản 74 (anh chốt 07/12/2026): NGÀY NGHỈ PHÉP KHÔNG PHÁT SINH CÔNG VIỆC — có gì thì nhắn chat hỏi =====
   CHẶN giao việc (giao mới, việc con, chỉ đạo trong chat, phân công, công văn, thêm phối hợp, đổi hạn) cho người
     · đang nghỉ phép cả ngày (đơn ĐÃ DUYỆT) hôm nay, hoặc · hạn việc rơi đúng ngày nghỉ cả ngày đã duyệt.
   HỎI LẠI: đơn còn chờ duyệt, hoặc nghỉ nửa ngày đúng hôm nay / ngày hạn. Tự giao cho mình không chặn.
   Duyệt đơn: báo người giao các việc có hạn rơi vào ngày nghỉ để đổi hạn / giao người khác. */
const uidsNhan = ds => [...new Set((ds||[]).flatMap(n=>n.t==='u'?[n.id,...(n.ph||[])]:[]))];
const nghiCaNgay = n => !(n.tu===n.den && n.buoi && n.buoi!=='ca');
function kiemNghiGiao(us, han){ const hn=homNay(), chan=[], hoiL=[];
  [...new Set(us)].filter(u=>u&&u!==S.me&&U(u)).forEach(u=>{ const ds=(S.nghi||[]).filter(n=>n.u===u&&conHieuLucNghi(n));
    const nay=ds.find(n=>n.tt==='duyet'&&nghiCaNgay(n)&&nghiCo(n,hn)), ngHan=han?ds.find(n=>n.tt==='duyet'&&nghiCaNgay(n)&&nghiCo(n,han)):null;
    if(nay) chan.push({u,n:nay,ly:'đang nghỉ phép hôm nay'+(nay.den>hn?` (đến hết ${ngayVN(nay.den)})`:'')});
    else if(ngHan) chan.push({u,n:ngHan,ly:'nghỉ phép đúng ngày hạn '+ngayVN(han)});
    else { const m=ds.find(n=>nghiCo(n,hn)||(han&&nghiCo(n,han))); if(m) hoiL.push({u,n:m}); } });
  return {chan, hoi:hoiL}; }
let NGHI_BO=0;
/* true = giao tiếp được ngay. tiep=null ⇒ chế độ gọn (đang trong hộp nhỏ): chặn bằng thông báo, ca hỏi lại chỉ nhắc rồi cho qua */
function choGiaoNghi(us, han, tiep){ if(NGHI_BO) return true; const k=kiemNghiGiao(us,han);
  const moTa=x=>`${tenNg(x.u)} ${tenNghi(x.n).toLowerCase()} ${khoangNghi(x.n)}${x.n.tt==='cho'?' (đơn chờ duyệt)':''}`;
  if(!tiep){ if(k.chan.length){ toast(`🌴 ${k.chan.map(x=>tenNg(x.u)+' '+x.ly).join('; ')} – không giao việc ngày nghỉ phép, có gì nhắn chat`); return false; }
    if(k.hoi.length) toast('🌴 Lưu ý: '+k.hoi.map(moTa).join('; ')); return true; }
  if(k.chan.length){ hopChanNghi(k.chan); return false; }
  if(k.hoi.length){ hoi(`🌴 ${k.hoi.map(moTa).join('; ')}. Ngày nghỉ phép không nên phát sinh việc – vẫn giao?`, ()=>{ NGHI_BO=1; try{ tiep(); } finally{ NGHI_BO=0; } }); return false; }
  return true; }
function hopChanNghi(ds){ hopNho(`<div class="hoi-noi"><b>🌴 Không giao việc vào ngày nghỉ phép</b></div>
  ${ds.map(x=>`<div class="dong-viec">${anh(U(x.u),26)}<div class="ten"><div class="t">${esc(tenNg(x.u))}</div><div class="phu">${esc(x.ly)} · ${esc(tenNghi(x.n))} ${khoangNghi(x.n)}</div></div><button class="nut nho" onclick="dongHopNho();dongHop();dongNgan();moChatRieng('${x.u}')">💬 Nhắn</button></div>`).join('')}
  <div style="margin:8px 0">Ngày nghỉ phép không phát sinh công việc – có gì cần thì <b>nhắn chat</b> hỏi. Hoặc đổi hạn sang ngày người đó đi làm lại, hay giao người khác.</div>
  <div class="hang phai-hang"><button class="nut to chinh" onclick="dongHopNho()">Đã hiểu</button></div>`); }
/* dòng nhắc trong hộp giao việc: người được chọn có ngày nghỉ từ hôm nay tới hạn */
function htmlNghiGiao(us, han){ const hn=homNay(), ds=[]; [...new Set(us)].filter(u=>u!==S.me).forEach(u=>(S.nghi||[]).filter(n=>n.u===u&&conHieuLucNghi(n)&&n.den>=hn&&n.tu<=(han&&han>hn?han:hn)).forEach(n=>ds.push(n)));
  return ds.length?`<div class="kiem cam">🌴 ${ds.map(n=>`<b>${esc(tenNg(n.u))}</b> ${esc(tenNghi(n).toLowerCase())} ${khoangNghi(n)}${n.tt==='cho'?' (chờ duyệt)':''}`).join('; ')} – ngày nghỉ phép không giao việc, có gì nhắn chat.</div>`:''; }
/* việc của u có hạn rơi vào khoảng nghỉ */
const viecTrongNghi = n => S.tasks.filter(t=>laNguoiLam(t,n.u)&&!khoaViec(t)&&t.due&&nghiCo(n,t.due));
