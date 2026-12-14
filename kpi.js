/* Văn phòng số – bản mẫu: KPI (thẻ, rã chỉ tiêu, ma trận phủ, chấm điểm, từ điển, tham số).
   Căn cứ: PTB.A6.07 Quy trình xây dựng KPI và PTB.A6.05 Quy chế đánh giá hiệu quả công việc. */
const K = code => S.kpi.find(k=>k.code===code) || {code, name:code||'', unit:'', kind:'thuan', bsc:'VH', cach:'giunguyen'};
const C = id => S.cards.find(c=>c.id===id);
const BSC = {TC:'Tài chính', KH:'Khách hàng', VH:'Vận hành', PT:'Phát triển'};
const LOAI = {thuan:'Thuận', nghich:'Nghịch', nhiphan:'Đạt/không', moc:'Theo mốc'};
const CACH = {cong:'Rã cộng', gioihan:'Rã giới hạn', tyle:'Rã tỷ lệ (tử/mẫu)', giunguyen:'Giữ nguyên', chuyenhoa:'Chuyển hoá'};
const CACH_GIAI = {
  cong:'Chia số tuyệt đối (doanh thu, sản lượng, lợi nhuận). Điều 14.1: tổng cấp dưới phải ≥ cấp trên.',
  gioihan:'Chia mức trần (chi phí, tồn kho, sự cố). Điều 14.2: tổng cấp dưới phải ≤ cấp trên.',
  tyle:'KPI tỷ lệ không cộng phần trăm. Điều 14.3: rã tử số và mẫu số, tỷ lệ cấp trên = Σ tử / Σ mẫu.',
  giunguyen:'Cấp dưới nhận đúng chỉ tiêu cấp trên (tuân thủ, an toàn, tỷ lệ chất lượng).',
  chuyenhoa:'Cấp dưới nhận một KPI dẫn dắt khác, ghi là “đóng góp cho” KPI cấp trên — không cộng số.'};
const kyTen = ky => ky.includes('-Q') ? 'Quý '+['I','II','III','IV'][+ky.slice(-1)-1]+'/'+ky.slice(0,4) : 'Năm '+ky;
const theCua = (ot,oid,ky) => S.cards.find(c=>c.ot===ot&&c.oid===oid&&c.ky===ky);
function layThe(ot,oid,ky){ let c=theCua(ot,oid,ky); if(!c){ c={id:`${ot}:${oid}:${ky}`,ot,oid,ky,khoa:false,rows:[]}; if(ky.includes('-Q')){c.khoa=true;c.stage='dangky';c.hanhvi=null;} S.cards.push(c); } return c; }
function dongKpi(ref){ const c=ref&&C(ref.card); return c&&c.rows.find(r=>r.id===ref.row); }
const tenChuThe = c => c.ot==='o' ? O(c.oid).name : tenNg(c.oid);
const tenChuTheDai = c => c.ot==='o' ? tenNgan(O(c.oid)) : `${tenNg(c.oid)} (${tenNgan(O((U(c.oid)||{}).org))})`;
function nguoiNhanRa(card){ if(card.ot!=='o') return []; const o=O(card.oid);
  return con(o.id).map(x=>({ot:'o',oid:x.id})).concat(thanhVien(o.id).filter(u=>u.id!==o.head).map(u=>({ot:'u',oid:u.id}))); }
const tenNoiNhan = n => n.ot==='o' ? O(n.oid).name : tenNg(n.oid);
function conCuaDong(card,row){ return S.cards.filter(c=>c.ky===card.ky).flatMap(c=>c.rows.filter(r=>r.parent&&r.parent.card===card.id&&r.parent.row===row.id).map(r=>({c,r}))); }
function suaQuyen(card){ const me=toi(); if(laQuanTri(me)) return true; if(card.khoa) return false;
  if(card.ot==='o'){ const o=O(card.oid); if(o.head===S.me) return true; const cha=O(o.parent); return !!(cha&&cha.head===S.me); }
  const u=U(card.oid); return quanLyCua(u.id)===S.me; }
function raQuyen(card){ const me=toi(); if(laQuanTri(me)) return true; return card.ot==='o' && O(card.oid).head===S.me; }

/* ---------- kiểm tra cân khi rã (Điều 14) ---------- */
function kiemRa(card,row){ const ds=conCuaDong(card,row); if(!ds.length) return {tt:'chua',txt:'Chưa rã xuống'};
  const nhom=c=>ds.filter(x=>x.r.cach===c); let loi=[], txt=[];
  const cong=nhom('cong'); if(cong.length){ const t=cong.reduce((s,x)=>s+(x.r.kh||0),0); const ok=t>=row.kh-1e-9; txt.push(`Σ cấp dưới ${so(t,2)} / ${so(row.kh,2)}`); if(!ok) loi.push(`thiếu ${so(row.kh-t,2)}`); }
  const gh=nhom('gioihan'); if(gh.length){ const t=gh.reduce((s,x)=>s+(x.r.kh||0),0); const ok=t<=row.kh+1e-9; txt.push(`Σ trần cấp dưới ${so(t,2)} / ${so(row.kh,2)}`); if(!ok) loi.push(`vượt ${so(t-row.kh,2)}`); }
  const ty=nhom('tyle'); if(ty.length){ const tu=ty.reduce((s,x)=>s+(x.r.tu||0),0), mau=ty.reduce((s,x)=>s+(x.r.mau||0),0); const v=mau?tu/mau*100:0; txt.push(`Σ tử/Σ mẫu = ${so(v,2)}% / ${so(row.kh,2)}%`); if(v<row.kh-1e-9) loi.push(`thấp hơn ${so(row.kh-v,2)} điểm %`); }
  const gn=nhom('giunguyen'); if(gn.length){ const lech=gn.filter(x=>Math.abs((x.r.kh||0)-row.kh)>1e-9 && K(row.code).kind!=='nghich'); txt.push(`${gn.length} nơi giữ nguyên`); if(lech.length) loi.push(`${lech.length} nơi nhận khác chỉ tiêu`); }
  const ch=nhom('chuyenhoa'); if(ch.length) txt.push(`${ch.length} nơi chuyển hoá`);
  return {tt:loi.length?'loi':'ok', txt:txt.join(' · ')+(loi.length?' — '+loi.join(', '):''), n:ds.length}; }
function kiemThe(card){ const tw=card.rows.reduce((s,r)=>s+(K(r.code).cong?0:r.w||0),0); const ts=S.thamso;
  const wSai=card.rows.filter(r=>!K(r.code).cong&&r.w>0&&(r.w<ts.wMin||r.w>ts.wMax));
  const raLoi=card.rows.filter(r=>kiemRa(card,r).tt==='loi');
  return {tw, wSai, raLoi, ok:Math.abs(tw-100)<1e-9 && !wSai.length && !raLoi.length}; }

/* ---------- chấm điểm (Điều 17–20) ---------- */
function diem(kind,kh,th){ if(th==null||th==='') return null; const cap=S.thamso.cap; const k=x=>Math.max(0,Math.min(cap,x));
  if(kind==='nhiphan'||kind==='moc') return k(th);
  if(kind==='nghich'){ if(th<=0) return 100; if(!kh) return 0; return k(kh/th*100); }
  if(!kh) return th>0?100:0; return k(th/kh*100); }
function cuoiQuy(ky){ const y=+ky.slice(0,4), q=+ky.slice(-1); const d=new Date(y,q*3,0,12); return d.toISOString().slice(0,10); }
function dauQuy(ky){ const y=ky.slice(0,4), q=+ky.slice(-1); return `${y}-${String((q-1)*3+1).padStart(2,'0')}-01`; }
function tuDongDungHan(card){ if(!card.ky.includes('-Q')) return null; const tu=dauQuy(card.ky), den=cuoiQuy(card.ky);
  const nguoi = card.ot==='u'?[card.oid]:cayDuoi(card.oid).flatMap(o=>thanhVien(o).map(u=>u.id));
  const ds=S.tasks.filter(t=>nguoi.includes(t.assignee)&&t.due&&t.due>=tu&&t.due<=den&&t.status!=='huy'&&(t.status==='xong'||t.due<homNay()));
  if(!ds.length) return null; const dung=ds.filter(t=>t.status==='xong'&&t.doneAt&&t.doneAt<=t.due).length; return Math.round(dung/ds.length*1000)/10; }
const laTuDong = r => r.auto || K(r.code).tudong;
const thucHien = (card,r) => laTuDong(r) ? tuDongDungHan(card) : r.th;
const diemDong = (card,r) => diem(K(r.code).kind, r.kh, thucHien(card,r));
function diemThe(card){ let d=0, sw=0, thieu=[], cong=false;
  card.rows.forEach(r=>{ const k=K(r.code), th=thucHien(card,r); if(k.cong){ if(th!=null&&th>r.kh) cong=true; return; } sw+=r.w||0; const x=diemDong(card,r); if(x==null) thieu.push(r.code); d+=(x||0)*(r.w||0)/100; });
  return {diem:d, sw, thieu, viPhamCong:cong}; }
const xepLoai = (d,loai) => S.thamso[loai==='nam'?'xlNam':'xlQuy'].find(x=>d>=x.tu).ten;
function ketQuaCaNhan(card){ if(card.ot==='o'){ const t=diemThe(card); let tong=t.diem; if(t.viPhamCong) tong=Math.min(tong,79.9); return {laThe:true, phanKpi:t, tong, xepLoai:xepLoai(tong,'quy')}; }
  const u=U(card.oid), laTruong=O(u.org).head===u.id, ts=S.thamso.quy;
  let phanKpi, tyKpi, tyHv, nhan;
  if(laTruong){ const cp=theCua('o',u.org,card.ky); phanKpi=cp?diemThe(cp):{diem:0,thieu:['(chưa có thẻ phòng)'],sw:0}; tyKpi=ts.tp.kpiPhong; tyHv=ts.tp.hanhVi; nhan='KPI phòng / đơn vị'; }
  else { phanKpi=diemThe(card); tyKpi=ts.nv.mucTieu; tyHv=ts.nv.hanhVi; nhan='Mục tiêu công việc'; }
  let tong=phanKpi.diem*tyKpi/100 + (card.hanhvi||0)*tyHv/100; if(phanKpi.viPhamCong) tong=Math.min(tong,79.9);
  return {laTruong, phanKpi, tyKpi, tyHv, nhan, hv:card.hanhvi, tong, xepLoai:xepLoai(tong,'quy')}; }
const mauXL = t => ({'Xuất sắc':'xanh','Tốt':'lam','Hoàn thành':'cam','Chưa hoàn thành':'do'})[t];

/* ---------- luồng đánh giá kỳ ---------- */
const BUOC = ['dangky','khoa','tudanhgia','xacnhan','qldanhgia','raSoat','pheduyet','congbo'];
const BUOC_TEN = {dangky:'Đăng ký',khoa:'Duyệt & khoá',tudanhgia:'Tự đánh giá',xacnhan:'Chủ dữ liệu xác nhận',qldanhgia:'Quản lý đánh giá',raSoat:'Ban KS KPI rà soát',pheduyet:'Ban TGĐ phê duyệt',congbo:'Đã công bố'};
const BUOC_NUT = {dangky:'Gửi đăng ký',khoa:'Duyệt & khoá',tudanhgia:'Gửi tự đánh giá',xacnhan:'Xác nhận số liệu',qldanhgia:'Duyệt đánh giá',raSoat:'Đạt – chuyển Ban TGĐ',pheduyet:'Phê duyệt & công bố'};
function nguoiXuLyBuoc(c){ switch(c.stage){
  case 'dangky': case 'tudanhgia': return c.ot==='u'?[c.oid]:[O(c.oid).head];
  case 'khoa': case 'qldanhgia': return [c.ot==='u'?quanLyCua(c.oid):(O(O(c.oid).parent)||{}).head].filter(Boolean);
  case 'xacnhan': return S.users.filter(u=>coQuyen(u,'kpiChuDL')).map(u=>u.id);
  case 'raSoat': return S.users.filter(u=>coQuyen(u,'kpiBan')).map(u=>u.id);
  case 'pheduyet': return S.users.filter(u=>coQuyen(u,'kpiPheDuyet')).map(u=>u.id);
  default: return []; } }
function chuyenBuoc(id){ const c=C(id); const kq=ketQuaCaNhan(c);
  if(c.stage==='tudanhgia'){ const thieu=c.rows.filter(r=>!laTuDong(r)&&r.th==null); if(thieu.length && !hoi(`Còn ${thieu.length} KPI chưa nhập kết quả. Quy chế (Điều 22.3) không mặc nhiên cho 100% — vẫn gửi?`,()=>chuyenBuoc(id))) return; }
  if(c.stage==='qldanhgia' && c.ot==='u' && c.hanhvi==null){ toast('Cần chấm điểm Thái độ – hành vi trước khi duyệt.'); return; }
  const i=BUOC.indexOf(c.stage); const cu=c.stage; c.stage=BUOC[i+1]; (c.log=c.log||[]).push({u:S.me,t:`${BUOC_NUT[cu]} (điểm lúc đó ${so(kq.tong,1)}%)`,at:new Date().toISOString()});
  luu(); toast(BUOC_NUT[cu]+' – xong'); ve(); }
function traLaiThe(id){ hoiLyDo('Lý do trả lại (bắt buộc)?', ly=>{ const c=C(id); (c.log=c.log||[]).push({u:S.me,t:`Trả lại từ bước “${BUOC_TEN[c.stage]}”: ${ly}`,at:new Date().toISOString()}); c.stage='tudanhgia'; luu(); ve(); } ); }

/* ---------- TRANG: Thẻ & rã chỉ tiêu ---------- */
function trangKpiThe(){
  const ky=UI.kpiKy, node=UI.kpiNode; const ot=node.startsWith('u:')?'u':'o', oid=node.replace('u:','');
  const card=theCua(ot,oid,ky);
  const dem=id=>{ const o2=id.startsWith('u:')?'u':'o', i2=id.replace('u:',''); const c=theCua(o2,i2,ky); if(!c||!c.rows.length) return '';
    const kt=kiemThe(c); return `<span class="nhan ${kt.ok?'xanh':'do'}" style="margin-left:auto" title="${kt.ok?'Đã cân':'Chưa cân'}">${c.rows.length}</span>`; };
  let h=`<div class="luoi luoi-ben"><div class="the"><div class="dau-the"><h2>Cây rã KPI</h2></div>
    <select class="vaitro" style="width:100%;margin-bottom:8px" onchange="UI.kpiKy=this.value;ve()"><option value="2027" ${ky==='2027'?'selected':''}>Năm 2027 (đang xây – rã chỉ tiêu)</option><option value="2026-Q4" ${ky==='2026-Q4'?'selected':''}>Quý IV/2026 (đang chấm)</option></select>
    <select class="vaitro chi-dt" style="width:100%;max-width:none;font-size:16px;padding:8px" onchange="UI.kpiNode=this.value;ve()">${S.org.map(o=>`<option value="${o.id}" ${node===o.id?'selected':''}>🏢 ${esc(tenNgan(o))}</option>`).join('')}${S.users.map(u=>`<option value="u:${u.id}" ${node==='u:'+u.id?'selected':''}>👤 ${esc(u.name)}</option>`).join('')}</select>
    <div class="cay an-dt">${cayHtml('PT',id=>`UI.kpiNode='${id}';ve()`,node,true,dem)}</div>
    <div class="ghi-chu an-dt" style="margin-top:10px"><span class="nhan xanh">n</span> = số KPI, đã cân · <span class="nhan do">n</span> = chưa cân (trọng số ≠ 100% hoặc rã thiếu)</div></div><div>`;
  if(!card){ const coThe=(ot==='o'&&raQuyen({ot,oid}))||laQuanTri(toi());
    h+=`<div class="the"><h2>${esc(ot==='o'?O(oid).name:tenNg(oid))} – ${kyTen(ky)}</h2><div>Chưa có thẻ KPI cho kỳ này. Thẻ sẽ tự tạo khi cấp trên rã chỉ tiêu xuống, hoặc tạo thủ công để thêm KPI đặc thù.</div><div class="cach"></div>
      <button class="nut chinh" ${coThe||suaQuyen({ot,oid,khoa:false})?'':'disabled'} onclick="layThe('${ot}','${oid}','${ky}');luu();ve()">Tạo thẻ KPI</button></div></div></div>`; return h; }
  const kt=kiemThe(card), sua=suaQuyen(card), ra=raQuyen(card)&&!card.khoa;
  const nhom=['TC','KH','VH','PT'];
  h+=`<div class="the"><div class="dau-the"><div><h2>Thẻ KPI: ${esc(tenChuTheDai(card))}</h2><div>${kyTen(ky)} · ${card.khoa?'<span class="nhan xanh">Đã khoá phiên bản 1.0</span>':'<span class="nhan cam">Bản nháp – đang xây</span>'}</div></div>
    <div class="phai">${card.ot==='o'?`<button class="nut" onclick="moKenh('k:${card.oid}')">💬 Nhắn</button>`:`<button class="nut" onclick="moChatRieng('${card.oid}')">💬 Nhắn</button>`}
      ${ky.includes('-Q')?`<button class="nut" onclick="UI.chamCard='${card.id}';location.hash='#kpi-cham'">📝 Chấm điểm</button>`:''}
      <button class="nut" ${sua&&!card.khoa?'':'disabled'} onclick="moThemKpi('${card.id}')">+ Thêm KPI</button>
      <button class="nut xanh" ${laQuanTri(toi())&&!card.khoa&&kt.ok?'':'disabled'} title="${kt.ok?'':'Chưa đủ điều kiện khoá: trọng số phải đủ 100% và các KPI đã rã phải cân'}" onclick="khoaThe('${card.id}')">🔒 Khoá phiên bản</button></div></div>
  <table class="bang"><tr><th>Mã</th><th>KPI</th><th>ĐVT</th><th class="so">Trọng số</th><th class="so">Kế hoạch</th><th>Rã xuống cấp dưới</th><th></th></tr>`;
  nhom.forEach(b=>{ const rs=card.rows.filter(r=>K(r.code).bsc===b); if(!rs.length) return;
    h+=`<tr class="nhom-bsc"><td colspan="7">${BSC[b]} — ${so(rs.reduce((s,r)=>s+(K(r.code).cong?0:r.w),0))}%</td></tr>`;
    rs.forEach(r=>{ const k=K(r.code); const kr=kiemRa(card,r); const cha=r.parent?C(r.parent.card):null; const dongCha=r.parent?dongKpi(r.parent):null;
      h+=`<tr><td class="o-ma">${r.code}</td><td><b>${esc(k.name)}</b> <span class="nhan trang">${LOAI[k.kind]}</span>${k.cong?' <span class="nhan do">Cổng điều kiện</span>':''}${laTuDong(r)?' <span class="nhan tim">Tự động</span>':''}
        ${cha?`<div class="lien-ket">← Nhận từ <a onclick="UI.kpiNode='${cha.ot==='u'?'u:':''}${cha.oid}';ve()">${esc(tenChuThe(cha))}</a> ${dongCha&&dongCha.code!==r.code?`(${dongCha.code} ${esc(K(dongCha.code).name)})`:''} · <span class="nhan lam">${CACH[r.cach]}</span> ${r.vaitro?`· ${r.vaitro}`:''}</div>`:'<div class="lien-ket">KPI đặc thù của đơn vị (không nhận từ cấp trên)</div>'}
        ${r.tu!=null?`<div class="lien-ket">Tử ${so(r.tu,2)} / mẫu ${so(r.mau,2)}</div>`:''}${r.quy?`<div class="lien-ket">Theo quý: ${r.quy.map((v,i)=>`Q${i+1} ${so(v,2)}`).join(' · ')}</div>`:''}</td>
        <td class="dvt">${esc(k.unit)}</td>
        <td class="so">${k.cong?'—':`<input class="o" style="width:60px" value="${so(r.w,1)}" ${sua&&!card.khoa?'':'disabled'} onchange="suaDong('${card.id}','${r.id}','w',this.value)">%`}</td>
        <td class="so"><input class="o" value="${so(r.kh,2)}" ${sua&&!card.khoa?'':'disabled'} onchange="suaDong('${card.id}','${r.id}','kh',this.value)"></td>
        <td>${kr.tt==='chua'?'<span class="nhan trang">Chưa rã</span>':`<span class="nhan ${kr.tt==='ok'?'xanh':'do'}">${kr.tt==='ok'?'✓ Cân':'✗ Chưa cân'}</span><div class="lien-ket">${esc(kr.txt)}</div>`}</td>
        <td style="white-space:nowrap">${nguoiNhanRa(card).length?`<button class="nut nho ${kr.tt==='chua'?'chinh':''}" ${ra?'':'disabled'} onclick="moRa('${card.id}','${r.id}')">Rã xuống ↓</button>`:''} ${sua&&!card.khoa&&!r.parent?`<button class="nut-chu" onclick="xoaDong('${card.id}','${r.id}')">Xoá</button>`:''}</td></tr>`; }); });
  h+=`<tr class="tong"><td colspan="3">Tổng trọng số (không tính cổng điều kiện)</td><td class="so">${so(kt.tw,1)}%</td><td colspan="3"></td></tr></table>
  ${Math.abs(kt.tw-100)>1e-9?`<div class="kiem do">Tổng trọng số đang là ${so(kt.tw,1)}% — phải bằng 100% (Điều 13.2).</div>`:''}
  ${kt.wSai.length?`<div class="kiem cam">Trọng số ngoài khung ${S.thamso.wMin}%–${S.thamso.wMax}% (Điều 13.3): ${kt.wSai.map(r=>r.code).join(', ')}.</div>`:''}
  ${kt.raLoi.length?`<div class="kiem do">KPI rã chưa cân với cấp trên: ${kt.raLoi.map(r=>r.code).join(', ')} — xem cột “Rã xuống”.</div>`:''}
  ${kt.ok?'<div class="kiem xanh">Thẻ KPI hợp lệ: đủ 100% trọng số, các KPI đã rã đều cân. Ban KPI có thể khoá phiên bản.</div>':''}
  </div><div class="cach"></div><div class="the ghi-chu"><b>Cách dùng:</b> chọn đơn vị ở cây bên trái → bấm <b>Rã xuống ↓</b> trên từng KPI để chia cho đơn vị / phòng / người bên dưới. Hệ thống tự tạo thẻ ở cấp dưới và tự kiểm cân theo Điều 14. Người đứng đầu đơn vị rã KPI của đơn vị mình; cấp trên hoặc Ban KPI sửa được kế hoạch và trọng số.</div></div></div>`;
  return h; }
function suaDong(cid,rid,f,v){ const c=C(cid), r=c.rows.find(x=>x.id===rid); const n=docSo(v); if(n==null){ toast('Số không hợp lệ'); ve(); return; } r[f]=n; luu(); ve(); }
function xoaDong(cid,rid){ const c=C(cid); const r=c.rows.find(x=>x.id===rid); if(conCuaDong(c,r).length&&!hoi('KPI này đã rã xuống cấp dưới. Xoá sẽ làm các dòng cấp dưới mất liên kết. Tiếp tục?',()=>xoaDong(cid,rid))) return; const tr=boThungRac('kpi',r,r.code+' – '+K(r.code).name+' ('+(c.ten||c.name||c.id)+')',{cid}); c.rows=c.rows.filter(x=>x.id!==rid); luu(); ve(); toastHoanTac('Đã xoá dòng KPI',tr); }
function khoaThe(cid){ if(!hoi('Khoá phiên bản 1.0? Sau khi khoá, thay đổi phải qua phiếu điều chỉnh (Chương VII).',()=>khoaThe(cid))) return; C(cid).khoa=true; luu(); ve(); toast('Đã khoá phiên bản 1.0'); }
function moThemKpi(cid){ const c=C(cid); const co=new Set(c.rows.map(r=>r.code));
  moHop(`<div class="dau"><h2 style="margin:0">Thêm KPI vào thẻ – chọn từ từ điển</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">
    <table class="bang"><tr><th>Mã</th><th>KPI</th><th>Phương diện</th><th>ĐVT</th><th></th></tr>${S.kpi.map(k=>`<tr><td class="o-ma">${k.code}</td><td>${esc(k.name)}</td><td>${BSC[k.bsc]}</td><td>${esc(k.unit)}</td><td>${co.has(k.code)?'<span class="nhan trang">Đã có</span>':`<button class="nut nho chinh" onclick="themKpiVaoThe('${cid}','${k.code}')">Thêm</button>`}</td></tr>`).join('')}</table>
    <div class="ghi-chu" style="margin-top:8px">Không có KPI cần dùng? Đề nghị Ban KPI thêm vào <a href="#kpi-tudien" onclick="dongHop()">Từ điển KPI</a> — mỗi KPI chỉ một định nghĩa dùng chung (Điều 16).</div></div>`); }
function themKpiVaoThe(cid,code){ C(cid).rows.push({id:uid('r'),code,w:10,kh:0,th:null,parent:null,cach:null,vaitro:null,bc:''}); luu(); dongHop(); ve(); toast('Đã thêm '+code+' – nhớ nhập kế hoạch và trọng số'); }

/* ---------- hộp thoại rã xuống ---------- */
let RA=null;
function moRa(cid,rid){ const card=C(cid), row=card.rows.find(r=>r.id===rid), k=K(row.code);
  const daCo=conCuaDong(card,row); const cach=daCo[0]?.r.cach || k.cach || 'giunguyen';
  RA={cid,rid,cach,quy:row.quy?{kieu:'tay',v:row.quy.slice()}:{kieu:'deu',v:null}, ds:nguoiNhanRa(card).map(n=>{ const x=daCo.find(d=>d.c.ot===n.ot&&d.c.oid===n.oid);
    return Object.assign({}, n, {chon:!!x, kh:x?x.r.kh:null, tu:x?x.r.tu:null, mau:x?x.r.mau:null, code:x?x.r.code:'', vaitro:x?x.r.vaitro||'Chủ trì':'Chủ trì', w:x?x.r.w:10}); })};
  veRa(); }
function veRa(){ const card=C(RA.cid), row=card.rows.find(r=>r.id===RA.rid), k=K(row.code);
  const opt=Object.keys(CACH).filter(c=> c==='tyle'?k.tyle : (c==='cong'||c==='gioihan') ? !k.tyle && k.kind!=='nhiphan' && k.kind!=='moc' : true);
  const coQuy=!card.ky.includes('-Q') && !k.tyle;
  moHop(`<div class="dau"><div><h2 style="margin:0">Rã xuống: ${row.code} ${esc(k.name)}</h2><div>${esc(tenChuThe(card))} · ${kyTen(card.ky)} · Kế hoạch <b>${so(row.kh,2)} ${esc(k.unit)}</b> ${row.tu!=null?`(tử ${so(row.tu,2)} / mẫu ${so(row.mau,2)})`:''}</div></div><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div>
  <div class="than">
    <div class="hang" style="margin-bottom:6px"><b>Cách rã:</b>${opt.map(c=>`<button class="nut nho ${RA.cach===c?'chinh':''}" onclick="RA.cach='${c}';veRa()">${CACH[c]}</button>`).join('')}</div>
    <div class="ghi-chu" style="margin-bottom:10px">${CACH_GIAI[RA.cach]}</div>
    <table class="bang"><tr><th></th><th>Nơi nhận</th>${RA.cach==='tyle'?`<th class="so">Tử: ${esc(k.tu||'')}</th><th class="so">Mẫu: ${esc(k.mau||'')}</th><th class="so">Tỷ lệ</th>`:RA.cach==='chuyenhoa'?'<th>KPI nhận (dẫn dắt)</th><th class="so">Kế hoạch</th>':'<th class="so">Kế hoạch nhận</th>'}<th>Vai trò</th><th class="so">Trọng số ở thẻ nhận</th></tr>
    ${RA.ds.map((n,i)=>`<tr><td><input type="checkbox" ${n.chon?'checked':''} onchange="RA.ds[${i}].chon=this.checked;${RA.cach==='giunguyen'?`RA.ds[${i}].kh=${row.kh};`:''}veRa()"></td><td>${n.ot==='o'?'🏢':'👤'} <b>${esc(tenNoiNhan(n))}</b></td>
      ${RA.cach==='tyle'?`<td class="so"><input class="o" value="${n.tu==null?'':so(n.tu,2)}" ${n.chon?'':'disabled'} oninput="RA.ds[${i}].tu=docSo(this.value);capNhatRa()"></td><td class="so"><input class="o" value="${n.mau==null?'':so(n.mau,2)}" ${n.chon?'':'disabled'} oninput="RA.ds[${i}].mau=docSo(this.value);capNhatRa()"></td><td class="so" id="ra-ty-${i}"></td>`
        :RA.cach==='chuyenhoa'?`<td><select ${n.chon?'':'disabled'} onchange="RA.ds[${i}].code=this.value"><option value="">— chọn KPI —</option>${S.kpi.filter(x=>x.code!==row.code).map(x=>`<option value="${x.code}" ${n.code===x.code?'selected':''}>${x.code} ${esc(x.name)}</option>`).join('')}</select></td><td class="so"><input class="o" value="${n.kh==null?'':so(n.kh,2)}" ${n.chon?'':'disabled'} oninput="RA.ds[${i}].kh=docSo(this.value)"></td>`
        :`<td class="so"><input class="o" value="${n.kh==null?'':so(n.kh,2)}" ${n.chon&&RA.cach!=='giunguyen'?'':'disabled'} oninput="RA.ds[${i}].kh=docSo(this.value);capNhatRa()"></td>`}
      <td><select ${n.chon?'':'disabled'} onchange="RA.ds[${i}].vaitro=this.value">${['Chủ trì','Đồng trách nhiệm','Hỗ trợ'].map(v=>`<option ${n.vaitro===v?'selected':''}>${v}</option>`).join('')}</select></td>
      <td class="so"><input class="o" style="width:60px" value="${so(n.w,1)}" ${n.chon?'':'disabled'} oninput="RA.ds[${i}].w=docSo(this.value)">%</td></tr>`).join('')}</table>
    ${RA.cach==='cong'||RA.cach==='gioihan'?`<div style="margin-top:6px"><button class="nut nho" onclick="chiaDeu()">Chia đều cho nơi đã chọn</button></div>`:''}
    <div id="ra-kiem"></div>
    ${coQuy?`<div class="the" style="margin-top:10px"><h3>Rã theo thời gian (năm → quý) cho chính KPI này</h3><div class="hang">
      ${[['deu','Chia đều 4 quý'],['mua','Theo hệ số mùa vụ'],['giu','Mỗi quý giữ nguyên (tỷ lệ, cuối kỳ)'],['tay','Nhập tay']].map(([v,l])=>`<label><input type="radio" name="quy" ${RA.quy.kieu===v?'checked':''} onchange="RA.quy.kieu='${v}';RA.quy.v=null;veRa()"> ${l}</label>`).join('')}</div>
      <div class="hang" style="margin-top:8px" id="ra-quy"></div></div>`:''}
  </div><div class="chan"><span style="margin-right:auto" class="ghi-chu">Lưu xong, thẻ KPI của từng nơi nhận được tạo / cập nhật tự động.</span><button class="nut" onclick="dongHop()">Huỷ</button><button class="nut chinh" onclick="luuRa()">Lưu rã chỉ tiêu</button></div>`,'min(980px,96vw)');
  capNhatRa(); }
function quyRa(row,k){ const v=row.kh; if(RA.quy.kieu==='giu') return [v,v,v,v]; if(RA.quy.kieu==='deu') return [v/4,v/4,v/4,v/4].map(x=>Math.round(x*100)/100);
  if(RA.quy.kieu==='mua'){ const hs=RA.quy.hs||[20,25,25,30]; return hs.map(h=>Math.round(v*h)/100); } return RA.quy.v||[v/4,v/4,v/4,v/4]; }
function capNhatRa(){ const card=C(RA.cid), row=card.rows.find(r=>r.id===RA.rid), k=K(row.code); const chon=RA.ds.filter(n=>n.chon);
  RA.ds.forEach((n,i)=>{ const el=$('#ra-ty-'+i); if(el) el.textContent = n.chon&&n.mau ? so(n.tu/n.mau*100,2)+'%' : ''; });
  let cls='cam', txt='Chưa chọn nơi nhận.';
  if(chon.length){ if(RA.cach==='cong'){ const t=chon.reduce((s,n)=>s+(n.kh||0),0); cls=t>=row.kh?'xanh':'do'; txt=`Tổng cấp dưới ${so(t,2)} / cấp trên ${so(row.kh,2)} ${esc(k.unit)} — ${t>=row.kh?'ĐỦ (Điều 14.1)':'THIẾU '+so(row.kh-t,2)+' (Điều 14.1: tổng phải ≥ cấp trên)'}`; }
    else if(RA.cach==='gioihan'){ const t=chon.reduce((s,n)=>s+(n.kh||0),0); cls=t<=row.kh?'xanh':'do'; txt=`Tổng trần cấp dưới ${so(t,2)} / trần cấp trên ${so(row.kh,2)} ${esc(k.unit)} — ${t<=row.kh?'TRONG GIỚI HẠN (Điều 14.2)':'VƯỢT '+so(t-row.kh,2)+' (Điều 14.2: tổng phải ≤ cấp trên)'}`; }
    else if(RA.cach==='tyle'){ const tu=chon.reduce((s,n)=>s+(n.tu||0),0), mau=chon.reduce((s,n)=>s+(n.mau||0),0); const v=mau?tu/mau*100:0; cls=v>=row.kh?'xanh':'do'; txt=`Σ tử ${so(tu,2)} / Σ mẫu ${so(mau,2)} = ${so(v,2)}% so với ${so(row.kh,2)}% — ${v>=row.kh?'ĐẠT (Điều 14.3)':'THẤP HƠN cấp trên'}`; }
    else if(RA.cach==='giunguyen'){ cls='xanh'; txt=`${chon.length} nơi nhận đúng chỉ tiêu ${so(row.kh,2)} ${esc(k.unit)}.`; }
    else { cls='xanh'; txt=`${chon.length} nơi nhận KPI dẫn dắt, ghi “đóng góp cho” ${row.code}. Không cộng số.`; } }
  $('#ra-kiem').innerHTML=`<div class="kiem ${cls}">${txt}</div>`;
  const q=$('#ra-quy'); if(q){ const v=quyRa(row,k);
    q.innerHTML = RA.quy.kieu==='mua' ? (RA.quy.hs||[20,25,25,30]).map((h,i)=>`Q${i+1}: <input class="o" style="width:56px;border:1px solid var(--vien);border-radius:5px;padding:3px" value="${h}" oninput="RA.quy.hs=RA.quy.hs||[20,25,25,30];RA.quy.hs[${i}]=docSo(this.value)||0;capNhatRa()">% = <b>${so(v[i],2)}</b>`).join(' &nbsp; ')+` &nbsp; (tổng hệ số ${so((RA.quy.hs||[20,25,25,30]).reduce((a,b)=>a+b,0))}%)`
      : RA.quy.kieu==='tay' ? v.map((x,i)=>`Q${i+1}: <input class="o" style="width:80px;border:1px solid var(--vien);border-radius:5px;padding:3px" value="${so(x,2)}" onchange="RA.quy.v=RA.quy.v||${JSON.stringify(v)};RA.quy.v[${i}]=docSo(this.value)||0;capNhatRa()">`).join(' &nbsp; ')
      : v.map((x,i)=>`Q${i+1}: <b>${so(x,2)}</b>`).join(' &nbsp; '); } }
function chiaDeu(){ const card=C(RA.cid), row=card.rows.find(r=>r.id===RA.rid); const chon=RA.ds.filter(n=>n.chon); if(!chon.length){ toast('Chọn nơi nhận trước'); return; }
  const v=Math.round(row.kh/chon.length*100)/100; chon.forEach(n=>n.kh=v); veRa(); }
function luuRa(){ const card=C(RA.cid), row=card.rows.find(r=>r.id===RA.rid), k=K(row.code);
  const chon=RA.ds.filter(n=>n.chon);
  if(RA.cach==='chuyenhoa' && chon.some(n=>!n.code)){ toast('Chọn KPI nhận cho từng nơi khi chuyển hoá.'); return; }
  if(RA.cach==='tyle' && chon.some(n=>!n.mau)){ toast('Nhập mẫu số cho từng nơi nhận.'); return; }
  if((RA.cach==='cong'||RA.cach==='gioihan') && chon.some(n=>n.kh==null)){ toast('Nhập kế hoạch cho từng nơi nhận.'); return; }
  const boChon=RA.ds.filter(n=>!n.chon && conCuaDong(card,row).some(d=>d.c.ot===n.ot&&d.c.oid===n.oid));
  if(boChon.length && !hoi(`Bỏ chọn ${boChon.length} nơi đã nhận trước đây — KPI ở thẻ của họ sẽ bị gỡ. Tiếp tục?`,()=>luuRa())) return;
  boChon.forEach(n=>{ const c=theCua(n.ot,n.oid,card.ky); c.rows=c.rows.filter(r=>!(r.parent&&r.parent.card===card.id&&r.parent.row===row.id)); });
  chon.forEach(n=>{ const c=layThe(n.ot,n.oid,card.ky); let r=c.rows.find(x=>x.parent&&x.parent.card===card.id&&x.parent.row===row.id);
    const kh = RA.cach==='tyle' ? Math.round(n.tu/n.mau*10000)/100 : RA.cach==='giunguyen' ? row.kh : n.kh;
    if(!r){ r={id:uid('r'),th:null,bc:''}; c.rows.push(r); }
    Object.assign(r,{code:RA.cach==='chuyenhoa'?n.code:row.code, w:n.w||10, kh, parent:{card:card.id,row:row.id}, cach:RA.cach, vaitro:n.vaitro, tu:RA.cach==='tyle'?n.tu:undefined, mau:RA.cach==='tyle'?n.mau:undefined}); });
  if(!card.ky.includes('-Q') && !k.tyle) row.quy=quyRa(row,k);
  luu(); dongHop(); ve(); toast(`Đã rã ${row.code} cho ${chon.length} nơi`); }

/* ---------- TRANG: Ma trận phủ mục tiêu (Điều 26.3) ---------- */
function trangKpiPhu(){ const node=UI.phuNode||'PT', ky=UI.kpiKy==='2026-Q4'?'2027':UI.kpiKy; const card=theCua('o',node,ky);
  const chon=S.org.filter(o=>con(o.id).length||thanhVien(o.id).length>1).map(o=>`<option value="${o.id}" ${o.id===node?'selected':''}>${esc(o.name)}</option>`).join('');
  let h=`<div class="the"><div class="dau-the"><h2>Ma trận phủ mục tiêu – ${kyTen(ky)}</h2><div class="phai">Cấp trên: <select class="vaitro" onchange="UI.phuNode=this.value;ve()">${chon}</select></div></div>
  <div class="ghi-chu" style="margin-bottom:10px">Điều 26.3: phải bảo đảm <b>100% mục tiêu</b> của cấp trên đã có nơi chịu trách nhiệm. Mỗi ô là chỉ tiêu nơi nhận đã nhận; đỏ = chưa có ai nhận hoặc rã chưa cân.</div>`;
  if(!card||!card.rows.length) return h+'<div>Đơn vị này chưa có thẻ KPI kỳ này.</div></div>';
  const noiNhan=nguoiNhanRa(card); let phu=0;
  h+=`<div style="overflow:auto"><table class="bang ma-tran"><tr><th>Mã</th><th>KPI cấp trên</th><th class="so">Kế hoạch</th>${noiNhan.map(n=>`<th>${esc(tenNoiNhan(n))}</th>`).join('')}<th>Tình trạng</th></tr>`;
  card.rows.forEach(r=>{ const k=K(r.code), kr=kiemRa(card,r); const ds=conCuaDong(card,r); if(ds.length) phu++;
    h+=`<tr><td class="o-ma">${r.code}</td><td><b>${esc(k.name)}</b></td><td class="so">${so(r.kh,2)}</td>${noiNhan.map(n=>{ const x=ds.find(d=>d.c.ot===n.ot&&d.c.oid===n.oid); return `<td>${x?`<b>${so(x.r.kh,2)}</b>${x.r.code!==r.code?`<div class="lien-ket">${x.r.code}</div>`:''}<div class="lien-ket">${x.r.vaitro||''}</div>`:'—'}</td>`; }).join('')}
      <td>${kr.tt==='chua'?'<span class="nhan do">✗ Chưa có nơi nhận</span>':kr.tt==='ok'?'<span class="nhan xanh">✓ Đã phủ, cân</span>':'<span class="nhan cam">⚠ Đã phủ, chưa cân</span>'}</td></tr>`; });
  h+=`</table></div><div class="kiem ${phu===card.rows.length?'xanh':'do'}">${phu}/${card.rows.length} KPI của ${esc(O(node).name)} đã có nơi chịu trách nhiệm${phu===card.rows.length?'.':' — còn '+(card.rows.length-phu)+' KPI chưa giao cho ai.'}</div></div>`;
  return h; }

/* ---------- TRANG: Chấm điểm kỳ ---------- */
function trangKpiCham(){ const ky='2026-Q4'; const pv=phamVi(S.me);
  const thay=c=> c.ky===ky && (laQuanTri(toi()) || (c.ot==='u'&&(c.oid===S.me||pv.includes((U(c.oid)||{}).org))) || (c.ot==='o'&&(pv.includes(c.oid)||O(c.oid).head===S.me)) || nguoiXuLyBuoc(c).includes(S.me));
  const ds=S.cards.filter(thay);
  if(!UI.chamCard || !ds.find(c=>c.id===UI.chamCard)) UI.chamCard = (ds.find(c=>c.id===`u:${S.me}:${ky}`)||ds[0]||{}).id;
  let h=`<div class="the"><div class="dau-the"><h2>Bảng tổng hợp đánh giá ${kyTen(ky)}</h2><div class="phai"><span>Hạn tự đánh giá <b>${ngayVN(S.thamso.hanBuoc.tudanhgia)}</b></span></div></div>
  <table class="bang"><tr><th>Thẻ KPI</th><th>Bước hiện tại</th><th>Người đang xử lý</th><th class="so">Điểm dự kiến</th><th>Xếp loại</th><th></th></tr>
  ${ds.map(c=>{ const kq=ketQuaCaNhan(c); const ai=nguoiXuLyBuoc(c); return `<tr style="${c.id===UI.chamCard?'background:#eaf4f8':''}"><td>${c.ot==='o'?'🏢':'👤'} <b>${esc(tenChuTheDai(c))}</b></td><td><span class="nhan ${c.stage==='congbo'?'xanh':'lam'}">${BUOC_TEN[c.stage]}</span></td>
    <td>${ai.length?(ai.includes(S.me)?'<span class="nhan cam">Tôi</span>':esc(ai.map(x=>U(x)?.name).join(', '))):'—'}</td><td class="so">${so(kq.tong,1)}%</td><td><span class="nhan ${mauXL(kq.xepLoai)}">${kq.xepLoai}</span></td><td><button class="nut nho" onclick="UI.chamCard='${c.id}';ve()">Mở</button></td></tr>`; }).join('')||'<tr><td colspan="6">Không có thẻ nào trong phạm vi.</td></tr>'}</table></div><div class="cach"></div>`;
  const c=C(UI.chamCard); if(!c) return h;
  const kq=ketQuaCaNhan(c), ai=nguoiXuLyBuoc(c), laToi=ai.includes(S.me);
  const nhapTH=(c.stage==='tudanhgia'&&laToi)||(c.stage==='xacnhan'&&laToi);
  const i=BUOC.indexOf(c.stage), hn=homNay();
  h+=`<div class="the"><div class="dau-the"><div><h2>${esc(tenChuTheDai(c))} – ${kyTen(ky)}</h2><div>${c.ot==='u'?esc((U(c.oid)||{}).title):'Thẻ KPI phòng / đơn vị'}</div></div>
    <div class="phai">${laToi&&BUOC_NUT[c.stage]?`<button class="nut chinh" onclick="chuyenBuoc('${c.id}')">${BUOC_NUT[c.stage]}</button>`:''}${laToi&&['xacnhan','qldanhgia','raSoat','pheduyet'].includes(c.stage)?`<button class="nut" onclick="traLaiThe('${c.id}')">↩ Trả lại</button>`:''}</div></div>
  <div class="buoc">${BUOC.filter(b=>b!=='dangky'&&b!=='khoa').map(b=>{ const j=BUOC.indexOf(b); const han=S.thamso.hanBuoc[b]; const tre=j===i&&han&&han<hn;
    return `<div class="${j<i?'xong':j===i?(tre?'tre':'dang'):''}">${BUOC_TEN[b]}${han?`<small>hạn ${ngayVN(han)}</small>`:''}${tre?`<small><b>Trễ ${soNgay(han,hn)} ngày – khấu trừ ${soNgay(han,hn)>1?20:10}% thưởng</b></small>`:''}</div>`; }).join('')}</div>
  ${laToi?`<div class="kiem cam">Đến lượt anh/chị: <b>${BUOC_TEN[c.stage]}</b>.</div>`:`<div class="kiem xanh">Đang chờ: <b>${esc(ai.map(x=>U(x)?.name).join(', ')||'—')}</b> (${BUOC_TEN[c.stage]}).</div>`}`;
  if(c.ot==='u' && kq.laTruong){ const cp=theCua('o',(U(c.oid)||{}).org,ky);
    h+=`<div class="ghi-chu" style="margin-bottom:8px"><b>Trưởng phòng / người đứng đầu:</b> KPI = ${kq.tyKpi}% × KPI phòng + ${kq.tyHv}% × Thái độ hành vi (Điều 22, PTB.A6.05). Thẻ phòng: ${cp?`<a onclick="UI.chamCard='${cp.id}';ve()">${esc(tenNgan(O(cp.oid)))} – ${so(diemThe(cp).diem,1)}%</a>`:'chưa có'}.</div>`; }
  else { h+=`<table class="bang"><tr><th>Mã</th><th>KPI</th><th>Loại</th><th class="so">Trọng số</th><th class="so">Kế hoạch</th><th class="so">Thực hiện</th><th class="so">Điểm</th><th class="so">× Trọng số</th><th>Bằng chứng</th></tr>`;
    c.rows.forEach(r=>{ const k=K(r.code), th=thucHien(c,r), d=diemDong(c,r);
      h+=`<tr><td class="o-ma">${r.code}</td><td><b>${esc(k.name)}</b>${k.cong?' <span class="nhan do">Cổng</span>':''}<div class="lien-ket">${esc(k.unit)} · nguồn: ${esc(k.nguon)}</div></td><td>${LOAI[k.kind]}</td><td class="so">${k.cong?'—':so(r.w,1)+'%'}</td><td class="so">${so(r.kh,2)}</td>
        <td class="so">${laTuDong(r)?`<b>${th==null?'—':so(th,1)}</b><div class="lien-ket"><span class="nhan tim">tự tính từ Giao việc</span></div>`:`<input class="o" value="${th==null?'':so(th,2)}" ${nhapTH?'':'disabled'} onchange="nhapThucHien('${c.id}','${r.id}',this.value)">`}</td>
        <td class="so">${d==null?'<span class="nhan cam">thiếu</span>':`<b>${so(d,1)}%</b>`}</td><td class="so">${k.cong?'—':so((d||0)*r.w/100,2)}</td>
        <td><input class="o rong" value="${esc(r.bc||'')}" ${nhapTH?'':'disabled'} placeholder="Tệp / số liệu nguồn" onchange="nhapBangChung('${c.id}','${r.id}',this.value)"></td></tr>`; });
    h+=`<tr class="tong"><td colspan="7">Điểm ${c.ot==='o'?'KPI phòng / đơn vị':'mục tiêu công việc'} (cap ${S.thamso.cap}%)</td><td class="so">${so(kq.phanKpi.diem,2)}</td><td></td></tr></table>`; }
  const qlHv=c.stage==='qldanhgia'&&laToi;
  h+=`<div class="luoi luoi-2" style="margin-top:12px"><div class="the">
    ${c.ot==='u'?`<table class="bang"><tr><td>${kq.nhan}</td><td class="so">${so(kq.phanKpi.diem,1)}% × ${kq.tyKpi}%</td><td class="so"><b>${so(kq.phanKpi.diem*kq.tyKpi/100,2)}</b></td></tr>
      <tr><td>Thái độ – hành vi (quản lý chấm)</td><td class="so"><input class="o" style="width:60px" value="${c.hanhvi==null?'':c.hanhvi}" ${qlHv?'':'disabled'} onchange="nhapHanhVi('${c.id}',this.value)"> × ${kq.tyHv}%</td><td class="so"><b>${so((c.hanhvi||0)*kq.tyHv/100,2)}</b></td></tr>
      <tr class="tong"><td colspan="2">Tổng điểm KPI quý</td><td class="so">${so(kq.tong,2)}%</td></tr></table>`:`<table class="bang"><tr class="tong"><td>Điểm KPI phòng / đơn vị</td><td class="so">${so(kq.tong,2)}%</td></tr></table>`}
    ${kq.phanKpi.viPhamCong?'<div class="kiem do">Vi phạm cổng điều kiện — trần xếp loại “Chưa hoàn thành” (Điều 15).</div>':''}
    ${kq.phanKpi.thieu&&kq.phanKpi.thieu.length?`<div class="kiem cam">Thiếu kết quả: ${kq.phanKpi.thieu.join(', ')} — tính 0 điểm, không mặc nhiên 100% (Điều 22.3).</div>`:''}
    ${c.ot==='u'&&c.hanhvi==null?'<div class="kiem cam">Chưa có điểm thái độ – hành vi (quản lý chấm ở bước Quản lý đánh giá).</div>':''}
  </div><div class="the" style="text-align:center"><div>Xếp loại quý (dự kiến)</div><div class="xeploai"><span class="nhan ${mauXL(kq.xepLoai)}" style="font-size:22px;padding:6px 16px">${kq.xepLoai}</span></div>
    <div class="ghi-chu" style="margin-top:8px">${S.thamso.xlQuy.map(x=>`${esc(x.ten)}: ${x.tu?'≥ '+x.tu+'%':'dưới '+S.thamso.xlQuy[2].tu+'%'}`).join(' · ')}<br>Từ 80% trở lên được xét thưởng KPI quý (Điều 25).</div></div></div>
  <h3 style="margin-top:14px">Nhật ký</h3>${(c.log||[]).slice().reverse().map(l=>`<div class="nhat-ky">${gioVN(l.at)} · <b>${esc(tenNg(l.u))}</b>: ${esc(l.t)}</div>`).join('')||'<div class="nhat-ky">—</div>'}</div>`;
  return h; }
function nhapThucHien(cid,rid,v){ const c=C(cid), r=c.rows.find(x=>x.id===rid); const cu=r.th; r.th=docSo(v); if(c.stage==='xacnhan') (c.log=c.log||[]).push({u:S.me,t:`Chủ dữ liệu sửa ${r.code}: ${so(cu,2)} → ${so(r.th,2)}`,at:new Date().toISOString()}); luu(); ve(); }
function nhapBangChung(cid,rid,v){ C(cid).rows.find(x=>x.id===rid).bc=v; luu(); }
function nhapHanhVi(cid,v){ const n=docSo(v); if(n==null||n<0||n>100){ toast('Nhập 0–100'); ve(); return; } C(cid).hanhvi=n; luu(); ve(); }

/* ---------- TRANG: Từ điển KPI ---------- */
function trangKpiTuDien(){ const q=UI.tdTim||'', b=UI.tdBsc||'';
  const ds=S.kpi.filter(k=>(!b||k.bsc===b)&&khopTim(k.code+' '+k.name+' '+k.nguon,q));
  return `<div class="the"><div class="dau-the"><h2>Từ điển KPI dùng chung (${S.kpi.length})</h2><div class="phai">
    <select class="vaitro" onchange="UI.tdBsc=this.value;ve()"><option value="">Mọi phương diện</option>${Object.entries(BSC).map(([k,v])=>`<option value="${k}" ${b===k?'selected':''}>${v}</option>`).join('')}</select>
    <input placeholder="Tìm…" value="${esc(q)}" onchange="UI.tdTim=this.value;ve()" style="border:1px solid var(--vien);border-radius:6px;padding:5px 8px">
    <button class="nut chinh" ${laQuanTri(toi())?'':'disabled'} onclick="moThemTuDien()">+ Thêm KPI</button></div></div>
  <div class="ghi-chu" style="margin-bottom:8px">Một KPI – một định nghĩa – một nguồn dữ liệu – một chủ dữ liệu (Điều 4.3, Điều 16). Chỉ Ban KPI thêm / sửa; KPI hết dùng thì ngừng, không xoá lịch sử.</div>
  <table class="bang"><tr><th>Mã</th><th>Tên KPI</th><th>Phương diện</th><th>ĐVT</th><th>Loại</th><th>Cách rã mặc định</th><th>Cộng dồn kỳ</th><th>Nguồn dữ liệu</th><th>Chủ dữ liệu</th></tr>
  ${ds.map(k=>`<tr><td class="o-ma">${k.code}</td><td><b>${esc(k.name)}</b>${k.cong?' <span class="nhan do">Cổng</span>':''}${k.tudong?' <span class="nhan tim">Tự động</span>':''}</td><td>${BSC[k.bsc]}</td><td>${esc(k.unit)}</td><td>${LOAI[k.kind]}</td><td>${CACH[k.cach]}</td><td>${esc(k.agg)}</td><td>${esc(k.nguon)}</td><td>${esc(k.chu)}</td></tr>`).join('')}</table></div>`; }
function moThemTuDien(){ moHop(`<div class="dau"><h2 style="margin:0">Thêm KPI vào từ điển</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">
  <div class="truong"><label>Phương diện</label><select id="td-bsc">${Object.entries(BSC).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
  <label>Tên KPI</label><input id="td-ten" placeholder="Tên ngắn, nêu kết quả cần đạt (≤ 15 từ)" oninput="kiemTrung()">
  <label>Đơn vị đo</label><input id="td-dvt" placeholder="%, tỷ đồng, vụ, giờ…">
  <label>Loại</label><select id="td-loai">${Object.entries(LOAI).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
  <label>Cách rã mặc định</label><select id="td-cach">${Object.entries(CACH).filter(([k])=>k!=='tyle').map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
  <label>Nguồn dữ liệu</label><input id="td-nguon" placeholder="Ưu tiên hệ thống: SAP, HRM…">
  <label>Chủ dữ liệu</label><input id="td-chu" placeholder="Phòng chịu trách nhiệm xác nhận số liệu"></div><div id="td-trung"></div></div>
  <div class="chan"><button class="nut" onclick="dongHop()">Huỷ</button><button class="nut chinh" onclick="luuTuDien()">Cấp mã & lưu</button></div>`); }
function boDau(s){ return s.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').toLowerCase(); }
function kiemTrung(){ const t=boDau($('#td-ten').value).split(/\s+/).filter(w=>w.length>1); if(t.length<2){ $('#td-trung').innerHTML=''; return; }
  const giong=S.kpi.map(k=>{ const w=boDau(k.name).split(/\s+/); const chung=t.filter(x=>w.includes(x)).length; return {k,ty:chung/Math.max(t.length,w.length)}; }).filter(x=>x.ty>=0.5).sort((a,b)=>b.ty-a.ty);
  $('#td-trung').innerHTML=giong.length?`<div class="kiem cam">Có KPI tương tự đã có (Điều 16.1 – kiểm trùng trước khi cấp mã): ${giong.map(x=>`<b>${x.k.code}</b> ${esc(x.k.name)}`).join('; ')}. Nên dùng lại thay vì tạo mới.</div>`:''; }
function luuTuDien(){ const ten=$('#td-ten').value.trim(); if(!ten){ toast('Nhập tên KPI'); return; } const b=$('#td-bsc').value;
  const n=Math.max(0,...S.kpi.filter(k=>k.bsc===b).map(k=>+k.code.slice(2)))+1; const code=b+String(n).padStart(2,'0');
  S.kpi.push({code,name:ten,bsc:b,unit:$('#td-dvt').value,kind:$('#td-loai').value,cach:$('#td-cach').value,agg:'Tổng',nguon:$('#td-nguon').value,chu:$('#td-chu').value}); luu(); dongHop(); ve(); toast('Đã cấp mã '+code); }

/* ---------- TRANG: Tham số KPI ---------- */
function trangThamSo(){ const t=S.thamso, sua=laQuanTri(toi());
  const o=(path,v)=>`<input class="o" style="width:70px" value="${v}" ${sua?'':'disabled'} onchange="datThamSo('${path}',this.value)">`;
  return `<div class="luoi luoi-2"><div class="the"><h2>Tỷ trọng điểm cá nhân</h2>
  <table class="bang"><tr><th>Kỳ quý / tháng</th><th class="so">Trưởng phòng</th><th class="so">Nhân viên</th></tr>
   <tr><td>KPI phòng ban</td><td class="so">${o('quy.tp.kpiPhong',t.quy.tp.kpiPhong)}%</td><td class="so">—</td></tr>
   <tr><td>Mục tiêu công việc</td><td class="so">—</td><td class="so">${o('quy.nv.mucTieu',t.quy.nv.mucTieu)}%</td></tr>
   <tr><td>Thái độ – hành vi</td><td class="so">${o('quy.tp.hanhVi',t.quy.tp.hanhVi)}%</td><td class="so">${o('quy.nv.hanhVi',t.quy.nv.hanhVi)}%</td></tr>
   <tr><th>Kỳ năm</th><th></th><th></th></tr>
   <tr><td>KPI Công ty & phòng ban</td><td class="so">${o('nam.tp.kpiCtyPhong',t.nam.tp.kpiCtyPhong)}%</td><td class="so">${o('nam.nv.kpiCtyPhong',t.nam.nv.kpiCtyPhong)}%</td></tr>
   <tr><td>KPI cá nhân trong năm</td><td class="so">—</td><td class="so">${o('nam.nv.caNhan',t.nam.nv.caNhan)}%</td></tr>
   <tr><td>Mức độ phù hợp văn hoá</td><td class="so">${o('nam.tp.vanHoa',t.nam.tp.vanHoa)}%</td><td class="so">${o('nam.nv.vanHoa',t.nam.nv.vanHoa)}%</td></tr></table>
  <div class="ghi-chu" style="margin-top:8px">Theo Điều 22, PTB.A6.05. Chủ tịch HĐQT / TGĐ điều chỉnh hằng năm — sửa ở đây, không cần sửa phần mềm.</div></div>
  <div class="luoi"><div class="the"><h2>Thang xếp loại</h2><table class="bang"><tr><th>Xếp loại</th><th class="so">Quý từ</th><th class="so">Năm từ</th></tr>
   ${t.xlQuy.map((x,i)=>`<tr><td><span class="nhan ${mauXL(x.ten)}">${esc(x.ten)}</span></td><td class="so">${i<3?o('xlQuy.'+i+'.tu',x.tu)+'%':'còn lại'}</td><td class="so">${i<3?o('xlNam.'+i+'.tu',t.xlNam[i].tu)+'%':'còn lại'}</td></tr>`).join('')}</table></div>
  <div class="the"><h2>Quy tắc chấm</h2><table class="bang"><tr><td>Điểm tối đa (cap)</td><td class="so">${o('cap',t.cap)}%</td></tr><tr><td>Trọng số tối thiểu mỗi KPI</td><td class="so">${o('wMin',t.wMin)}%</td></tr><tr><td>Trọng số tối đa mỗi KPI</td><td class="so">${o('wMax',t.wMax)}%</td></tr></table>
   <div class="ghi-chu" style="margin-top:8px">KPI thuận = TH/KH; nghịch = KH/TH (không phát sinh = 100%); đạt/không = 0/50/100%; theo mốc = tỷ trọng mốc đạt nghiệm thu (Điều 17–19).<br>Chủ dữ liệu (vai trò “Chủ dữ liệu KPI”, gán ở Tài khoản & phân quyền): ${S.users.filter(u=>coQuyen(u,'kpiChuDL')).map(x=>esc(x.name)).join(', ')}.</div></div></div></div>`; }
function datThamSo(path,v){ const n=docSo(v); if(n==null){ toast('Số không hợp lệ'); ve(); return; } const p=path.split('.'); let o=S.thamso; for(let i=0;i<p.length-1;i++) o=o[p[i]]; o[p[p.length-1]]=n; luu(); ve(); toast('Đã lưu tham số – điểm tính lại ngay'); }

/* ---------- giải thích KPI bằng lời thường (hộp gập/mở đầu mỗi trang KPI) ---------- */
function giaiThich(k){ const t=S.thamso, q=t.quy, xl=t.xlQuy.map(x=>x.tu?`≥ ${x.tu}: <b>${esc(x.ten)}</b>`:`dưới ${t.xlQuy[t.xlQuy.length-2].tu}: <b>${esc(x.ten)}</b>`).join(' · ');
  const xlN=t.xlNam.map(x=>x.tu?`≥ ${x.tu}: <b>${esc(x.ten)}</b>`:`dưới ${t.xlNam[t.xlNam.length-2].tu}: <b>${esc(x.ten)}</b>`).join(' · ');
  const H={
  the:['Thẻ KPI & rã chỉ tiêu là gì?',`
   <p><b>Thẻ KPI</b> = bảng mục tiêu của một cấp trong một kỳ: mỗi dòng là 1 chỉ tiêu, có <b>kế hoạch</b> (con số phải đạt) và <b>tỷ trọng</b> (chỉ tiêu đó chiếm bao nhiêu % điểm). Tổng tỷ trọng của thẻ phải đúng <b>100%</b>; mỗi dòng từ <b>${t.wMin}%</b> đến <b>${t.wMax}%</b> để không dồn hết điểm vào 1 chỉ tiêu.</p>
   <p><b>Rã chỉ tiêu</b> = chia chỉ tiêu cấp trên xuống cấp dưới theo cây: Công ty → công ty con / đơn vị → phòng ban → cá nhân. Bấm vào một ô trong cây bên trái để xem thẻ của cấp đó.</p>
   <p><b>5 cách rã</b> (theo Điều 14 Quy trình xây dựng KPI PTB.A6.07):</p>
   <ul><li><b>Cộng dồn</b> – doanh thu, sản lượng: tổng cấp dưới phải <b>≥</b> cấp trên. VD Công ty 1.000 tỷ ⇒ 3 đơn vị 400 + 350 + 260 = 1.010 tỷ là đạt.</li>
   <li><b>Giới hạn trần</b> – chi phí, tồn kho, sự cố: tổng cấp dưới phải <b>≤</b> cấp trên.</li>
   <li><b>Tỷ lệ</b> – % không được cộng: rã <b>tử số và mẫu số</b> riêng, % cấp trên = tổng tử ÷ tổng mẫu. VD tỷ suất LN/DT: cộng lợi nhuận các đơn vị chia cho tổng doanh thu, <b>không</b> lấy trung bình các %.</li>
   <li><b>Giữ nguyên</b> – an toàn, tuân thủ, tỷ lệ lỗi: cấp dưới nhận đúng con số cấp trên.</li>
   <li><b>Chuyển hoá</b> – cấp dưới nhận một chỉ tiêu khác “đóng góp cho” chỉ tiêu cấp trên (VD phòng IT: “hệ thống chạy ≥ 99%” đóng góp cho “doanh thu”), không cộng số.</li></ul>
   <p>Cột tình trạng rã: <b>✓ Cân</b> = cấp dưới đã nhận đủ · <b>✗ Chưa cân</b> = cộng lại chưa đủ (cộng dồn) hoặc vượt trần (giới hạn) · <b>Chưa rã</b> = chưa chia cho ai. Bấm <b>Rã xuống ↓</b> để chia cho cấp dưới; chỉ tiêu năm có thể chia tiếp ra 4 quý (chia đều, theo mùa vụ, giữ nguyên, hoặc nhập tay).</p>
   <p>Thẻ hợp lệ (đủ 100%, các dòng đã rã đều cân) thì Ban KPI mới <b>khoá</b> được; đã khoá thì không sửa số.</p>`],
  cham:['Điểm KPI được tính thế nào?',`
   <p><b>1. Điểm từng chỉ tiêu</b> (tối đa <b>${t.cap}</b> điểm, vượt nhiều cũng chỉ tính ${t.cap}):</p>
   <ul><li><b>Càng cao càng tốt</b> (doanh thu, sản lượng): điểm = thực hiện ÷ kế hoạch × 100. VD KH 100 tỷ, đạt 95 tỷ ⇒ <b>95 điểm</b>.</li>
   <li><b>Càng thấp càng tốt</b> (chi phí, số sự cố, ngày tồn): điểm = kế hoạch ÷ thực hiện × 100. VD trần 10 sự cố, xảy ra 8 ⇒ 10 ÷ 8 × 100 = <b>120 điểm</b>; xảy ra 0 ⇒ 100 điểm.</li>
   <li><b>Có / không</b> và <b>theo mốc</b>: nhập thẳng điểm 0–100 theo mức đạt (VD xong đúng hạn 100, trễ 50, không làm 0).</li>
   <li>Chỉ tiêu có nhãn <b>“tự động”</b> (VD tỷ lệ việc xong đúng hạn) app tự đếm từ phần <b>Giao việc</b>, không cần nhập.</li></ul>
   <p><b>2. Điểm thẻ</b> = Σ (điểm chỉ tiêu × tỷ trọng). VD 2 chỉ tiêu: 95 điểm × 60% + 120 điểm × 40% = 57 + 48 = <b>105</b>.</p>
   <p><b>3. Chỉ tiêu “cổng”</b> (an toàn, tuân thủ – cột tỷ trọng hiện “—”): không cộng điểm, nhưng <b>vi phạm thì tổng điểm bị chặn tối đa 79,9</b> ⇒ không thể xếp loại Hoàn thành trở lên dù các chỉ tiêu khác rất cao.</p>
   <p><b>4. Điểm cá nhân kỳ quý</b> (Quy chế PTB.A6.05):</p>
   <ul><li><b>Trưởng phòng / trưởng đơn vị</b> = ${q.tp.kpiPhong}% điểm thẻ <b>của phòng mình</b> + ${q.tp.hanhVi}% điểm thái độ – hành vi.</li>
   <li><b>Nhân viên</b> = ${q.nv.mucTieu}% điểm mục tiêu công việc cá nhân + ${q.nv.hanhVi}% điểm thái độ – hành vi.</li></ul>
   <p><b>5. Xếp loại quý:</b> ${xl}. <b>Năm:</b> ${xlN}.</p>
   <p><b>6. Các bước chấm</b>: tự đánh giá → chủ dữ liệu xác nhận số (VD P. Kế toán xác nhận doanh thu từ SAP) → quản lý trực tiếp đánh giá → Ban kiểm soát KPI rà soát → Ban TGĐ phê duyệt & công bố. Mỗi bước có hạn; <b>trễ 1 ngày trừ 10% thưởng, trễ trên 1 ngày trừ 20%</b> (người chịu là người đang giữ bước).</p>`],
  phu:['Ma trận phủ mục tiêu dùng để làm gì?',`
   <p>Chọn <b>cấp trên</b> ở góc phải (Công ty, một đơn vị hay một phòng). Mỗi <b>dòng</b> là một chỉ tiêu của cấp trên, mỗi <b>cột</b> là một nơi nhận ngay bên dưới (đơn vị / phòng / người). Ô ghi con số nơi đó đã nhận; “—” là chưa nhận.</p>
   <ul><li><b>✗ Chưa có nơi nhận</b> = chỉ tiêu cấp trên <b>chưa ai gánh</b> ⇒ phải rã bổ sung.</li>
   <li><b>⚠ Đã phủ, chưa cân</b> = đã giao nhưng cộng lại chưa đủ / vượt trần.</li>
   <li><b>✓ Đã phủ, cân</b> = đạt.</li></ul>
   <p>Mục tiêu (Điều 26.3): <b>100% chỉ tiêu cấp trên đều có nơi chịu trách nhiệm</b>. Một cột toàn “—” nghĩa là nơi đó không góp vào chỉ tiêu nào của cấp trên ⇒ xem lại thẻ của nơi đó.</p>`],
  tudien:['Từ điển KPI là gì?',`
   <p>Danh mục <b>dùng chung toàn hệ thống</b>: mỗi chỉ tiêu có <b>mã</b>, tên, đơn vị tính, cách tính điểm, cách rã, <b>nguồn số liệu</b> (VD SAP – TK 511) và <b>chủ dữ liệu</b> (phòng chịu trách nhiệm xác nhận số).</p>
   <p>Thẻ KPI chỉ được chọn chỉ tiêu có trong từ điển ⇒ cùng một tên gọi thì mọi đơn vị tính <b>giống nhau</b>, cộng dồn lên Công ty mới đúng.</p>
   <p><b>4 góc nhìn BSC</b> (thẻ điểm cân bằng): <b>TC</b> – Tài chính · <b>KH</b> – Khách hàng · <b>VH</b> – Vận hành (quy trình nội bộ) · <b>PT</b> – Phát triển (con người, học hỏi). Thẻ tốt có chỉ tiêu ở cả 4 góc, không chỉ tài chính.</p>`],
  thamso:['Tham số KPI ảnh hưởng gì?',`
   <p>Các con số ở đây <b>áp cho toàn hệ thống</b>, lấy theo Quy chế đánh giá PTB.A6.05. Chỉ <b>quản trị hệ thống</b> được sửa; sửa xong mọi điểm và xếp loại tính lại ngay.</p>
   <ul><li><b>Tỷ trọng điểm cá nhân</b>: phần KPI và phần thái độ – hành vi cộng lại phải 100%.</li>
   <li><b>Trần điểm</b> (${t.cap}): điểm một chỉ tiêu không vượt quá mức này dù làm vượt kế hoạch rất nhiều.</li>
   <li><b>Tỷ trọng mỗi chỉ tiêu</b>: từ ${t.wMin}% đến ${t.wMax}%.</li>
   <li><b>Ngưỡng xếp loại</b> quý và năm; <b>hạn từng bước</b> chấm điểm (quá hạn bị trừ thưởng).</li></ul>`] };
  const h=H[k]; if(!h) return '';
  return `<details class="giai-thich"${UI['gt_'+k]?' open':''} ontoggle="UI['gt_${k}']=this.open"><summary>💡 ${h[0]} <span>(bấm để ${UI['gt_'+k]?'thu gọn':'xem'})</span></summary><div>${h[1]}</div></details>`; }
