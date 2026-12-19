/* ===== TỜ TRÌNH (bản 39, anh chốt 05/12/2026) =====
   2 loại (chọn khi soạn):
     • Trình Tổng giám đốc  – TGĐ ký duyệt quyết định.
     • Trình Chủ tịch HĐQT  – qua TGĐ duyệt trước, Chủ tịch ký duyệt quyết định.
   Đơn vị thành viên: soạn → lãnh đạo đơn vị ký → PHÒNG THAM MƯU (người soạn chọn phòng chủ trì + phòng phối hợp cho ý kiến;
     KHÔNG qua văn thư) → phòng chủ trì đồng ý thì lập dự thảo QĐ trình lên → TGĐ (→ Chủ tịch) → VĂN THƯ Công ty cấp số, ban hành về đơn vị.
   Phòng ban Cơ quan Công ty: soạn → trưởng phòng ký (kèm dự thảo QĐ) → TGĐ (→ Chủ tịch) → văn thư cấp số, ban hành.
   Mọi cấp đều TRẢ LẠI được cấp trước (mặc định cấp ngay trước, chọn được cấp xa hơn); trả về người soạn thì sửa và trình lại.
   Quyền xem: đơn vị chỉ thấy tờ trình của đơn vị mình; VP Công ty (Cơ quan Công ty + Ban TGĐ, Chủ tịch) thấy tất cả. Nháp chỉ người soạn thấy.
   d.luong = [{vai, u, org?, ky}] · d.buoc · d.status: nhap | trinh | tralai | duyet | huy · QĐ ban hành = công văn nội bộ loại QĐ (ttrId). */
const BUOC_TR = {nd:'Người soạn', ld:'Lãnh đạo đơn vị', tp:'Trưởng phòng', tm:'Phòng tham mưu chủ trì', tgd:'Tổng giám đốc', ct:'Chủ tịch HĐQT', vt:'Văn thư Công ty – cấp số, ban hành', th:'Góp ý / thẩm định'};   /* th = bước đơn vị tự cấu hình (luongvb.js, bản 137) */
const LOAI_TR = {tgd:['🏢','Trình Tổng giám đốc'], pt:['🧑‍💼','Trình Phó Tổng giám đốc'], ct:['👔','Trình Chủ tịch HĐQT (qua TGĐ)']};
/* bản 274 (anh 16/12/2026 "cho thêm Phó tổng để tuỳ chọn các phó tổng duyệt"): loại 'pt' – người soạn chọn 1 Phó TGĐ (d.ptgd) ký duyệt quyết định
   thay TGĐ. Bước vẫn là vai 'tgd' (cấp ký cuối) nhưng người là Phó TGĐ đã chọn. Danh sách Phó TGĐ = tài khoản có chức danh "Phó Tổng giám đốc / Phó TGĐ"
   (sửa ở Tài khoản & phân quyền). */
const dsPhoTGD = () => S.users.filter(u=>u.trangThai!=='khoa'&&/^phó (tổng giám đốc|tgđ)/i.test((u.title||'').trim()));
const laPhoTr = b => !!b && b.vai==='tgd' && !!b.u && b.u!==(O('PT')||{}).head;
const vaiTr = b => laPhoTr(b) ? 'Phó Tổng giám đốc' : BUOC_TR[b.vai];
const KQ_YK = {dy:['✅','Đồng ý','xanh'], dk:['⚠️','Đồng ý có điều kiện','lam'], kdy:['⛔','Không đồng ý','do']};
const GOI_Y_PHONG = {'CQ-KH':'kế hoạch, kinh doanh, giá bán, sản lượng', 'CQ-TCKT':'tài chính, vốn vay, giá thành, thanh toán', 'CQ-HCNS':'nhân sự, lương, tổ chức, hành chính',
  'CQ-CNTT':'phần mềm, máy tính, mạng, dữ liệu', 'CQ-DTPT':'đầu tư, máy móc thiết bị, xây dựng, sửa chữa lớn'};
const TR = id => (S.ttr||[]).find(d=>d.id===id);
const laVTCty = (u=S.me) => laVTSo(u,'PT');
/* bản 62: thấy MỌI tờ trình = BGĐ Công ty + ở Cơ quan Công ty chỉ trưởng / phó phòng, văn thư Công ty, thư ký lãnh đạo (nhân viên thường chỉ thấy tờ trình mình soạn / có trong luồng) */
const laVPTr = (u=S.me) => laBGDCty(u) || (laVPCty(u) && (donViDungDau(u).length>0 || truongPho((U(u)||{}).org).includes(u) || laVTSo(u,'PT') || (typeof sepCua==='function'&&sepCua(u).length>0)));
const phongThamMuu = () => con('CQ').filter(o=>o.loai==='Phòng'&&o.head&&U(o.head));
const thieuYK = d => (d.yKien||[]).filter(y=>!y.y);
const chuTich = () => U(S.ttrChuTich) || S.users.find(u=>/chủ tịch/i.test(u.title||'')&&u.trangThai!=='khoa') || U(O('PT').head);
const tenTr = d => d.dv==='PT'?tenNgan(O(d.org)):O(d.dv).name;
const kyTTrDS = (dv,org) => (typeof kyTTrCauHinh==='function'&&kyTTrCauHinh(dv,org)) || (dv==='PT' ? [...new Set([O(org)&&O(org).head].filter(Boolean))].map(U).filter(Boolean) : lanhDaoSo(dv));
const capCuoi = d => d.loai==='ct'?'ct':'tgd';
const buocTr = d => d.status==='trinh' ? d.luong[d.buoc] : null;
const laNguoiBuoc = (b,u=S.me) => !!b && (b.vai==='vt' ? laVTCty(u) : b.u===u);
const tenBuoc = b => b.vai==='vt'?'Văn thư Công ty':(U(b.u)||{}).name||'';
const tenBuocDai = b => b.vai==='tm'?O(b.org).name:tenBuoc(b);
const qdCua = d => d.qdId && (S.cv||[]).find(c=>c.id===d.qdId);

function luongTTr(d){ const r=[]; const them=(vai,u,org)=>{ if(vai==='vt'||U(u)) r.push(org?{vai,u,org,ky:null}:{vai,u,ky:null}); };
  const th=doan=>typeof buocThemTTr==='function'?buocThemTTr(d,doan):[], thDV=th('dv');   /* bản 137: bước đơn vị / Công ty tự cấu hình */
  if(d.nguoiTao!==d.nguoiKy||thDV.length) them('nd',d.nguoiTao);
  r.push(...thDV);
  them(d.dv==='PT'?'tp':'ld', d.nguoiKy);
  if(d.dv!=='PT'&&O(d.chuTri)) them('tm', O(d.chuTri).head, d.chuTri);
  r.push(...th('cty'));
  them('tgd', d.loai==='pt'&&U(d.ptgd)?d.ptgd:O('PT').head); if(d.loai==='ct'){ r.push(...th('ct')); them('ct', (chuTich()||{}).id); }   /* bản 140: bước trước Chủ tịch HĐQT */
  them('vt', null);
  return r.filter((b,i)=>!(b.vai!=='vt'&&r[i+1]&&r[i+1].vai!=='vt'&&r[i+1].u===b.u)); }   // 1 người 2 cấp liền nhau ⇒ ký 1 lần ở cấp sau

/* quyền xem: nháp = người soạn; người trong luồng; VP Công ty thấy hết; đơn vị chỉ thấy của mình */
function thayTTr(d,u=S.me){
  if(d.status==='nhap') return d.nguoiTao===u;
  if(laQuanTri(U(u))||d.nguoiTao===u||d.nguoiKy===u||(d.luong||[]).some(b=>b.u===u)) return true;
  if(laVPTr(u)) return true;
  return soToi(u)===d.dv && d.dv!=='PT'; }

/* bản 176: tệp tờ trình – ngoài người soạn / người ký / quản trị chỉ được THÊM tệp; bản đã ký (tepKy) phải là tệp có trong tờ trình */
function loiTepTTr(v,vc,u){ if(!v||!vc||typeof v!=='object'||typeof vc!=='object') return ''; if(vc.nguoiTao===u||vc.nguoiKy===u||laQuanTri(U(u))||(typeof laQTHT==='function'&&laQTHT(U(u)))) return '';
  const a=vc.files||{}, b=v.files||{};
  for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
    if(!Array.isArray(a[k]||[])||!Array.isArray(b[k]||[])){ if(JSON.stringify(a[k])!==JSON.stringify(b[k])) return 'Không được sửa tệp của tờ trình'; continue; }
    const l=loiChiThemTepCV(a[k],b[k]); if(l) return l; }
  if(v.tepKy&&JSON.stringify(v.tepKy)!==JSON.stringify(vc.tepKy||null)){ const tat=Object.values(b).filter(Array.isArray).flat();
    if(!v.tepKy.kho||!tat.some(f=>f&&f.kho===v.tepKy.kho)) return 'Bản đã ký phải là tệp có trong tờ trình'; }
  return ''; }

function viecTTr(u=S.me){ const r=[];
  (S.ttr||[]).forEach(d=>{ const b=buocTr(d);
    if(b&&laNguoiBuoc(b,u)) r.push({d,ten:{nd:'Trình tờ trình',ld:'Chờ bạn ký tờ trình',tp:'Chờ bạn ký tờ trình',tm:'Phòng bạn chủ trì xem xét',
      tgd:capCuoi(d)==='tgd'?'Chờ bạn ký duyệt quyết định':'Chờ bạn duyệt, chuyển Chủ tịch',ct:'Chờ Chủ tịch ký duyệt quyết định',vt:'Cấp số, ban hành quyết định',th:'Chờ bạn '+(KIEU_VB[b.kieu]||['','góp ý'])[1].toLowerCase()+' tờ trình'}[b.vai]});
    if(b&&b.vai==='tm') (d.yKien||[]).forEach(y=>{ if(!y.y&&O(y.org).head===u) r.push({d,ten:'Cho ý kiến phối hợp'}); });
    if(d.status==='tralai'&&d.nguoiTao===u) r.push({d,ten:'Bị trả lại – sửa và trình lại'}); });
  return r; }

function nhanTTr(d){ const b=buocTr(d);
  if(d.status==='nhap') return '<span class="nhan den">Nháp</span>';
  if(d.status==='tralai') return '<span class="nhan do">Bị trả lại – người soạn sửa</span>';
  if(d.status==='huy') return `<span class="nhan trang">${esc(nhanHuyTTr(d))}</span>`;
  if(d.status==='duyet'){ const q=qdCua(d); return `<span class="nhan xanh">${q?'Đã ban hành QĐ '+esc(q.so):'Đã phê duyệt'}</span>`; }
  const t=b.vai==='tm'?`${O(b.org).name} xem xét`+((d.yKien||[]).length?` · ý kiến ${d.yKien.length-thieuYK(d).length}/${d.yKien.length}`:'')
    :b.vai==='vt'?'Chờ văn thư cấp số, ban hành':`Chờ ${vaiTr(b).toLowerCase()}: ${tenBuoc(b)}`;
  const qh=b.vai==='tm'&&d.hanYK&&d.hanYK<homNay(), tl=d.traLai&&d.traLai.den===d.buoc;
  return `<span class="nhan ${qh||tl?'do':'lam'}">${esc(t)}${qh?' (quá hạn)':''}${tl?' · bị trả lại':''}</span>`; }
function dongTTr(d){ return `<div class="dong-viec" onclick="moTTr('${d.id}')"><span class="cv-ic">${LOAI_TR[d.loai][0]}</span>
  <div class="ten"><div class="t">${esc(d.trich)}</div><div class="phu"><b>${d.so?esc(d.so):'Chưa có số'}</b> · ${esc(tenTr(d))} · ${LOAI_TR[d.loai][1]} ${nhanTTr(d)}</div>${thanhGD(gdTTr(d))}</div>
  ${d.kinhPhi?`<div class="tt-tien">${tien(d.kinhPhi)}</div>`:''}</div>`; }

/* ---------- TRANG ---------- */
function trangToTrinh(){
  if(UI.trSoAi!==S.me){ UI.trSoAi=S.me; UI.trSo=laVPTr()?'PT':soToi(); UI.trLoc=null; UI.trDV=''; }
  const vp=laVPTr()||laQuanTri(toi()); if(!vp) UI.trSo=soToi(); const so=UI.trSo, laCty=so==='PT';
  const vc=viecTTr(), cho=new Set(vc.map(x=>x.d.id));
  const tat=(S.ttr||[]).filter(d=>thayTTr(d)&&(laCty?(!UI.trDV||d.dv===UI.trDV):d.dv===so));
  if(!UI.trLoc) UI.trLoc=tat.some(d=>cho.has(d.id))?'cho':'tatca';
  const LOC={cho:['Cần tôi xử lý',d=>cho.has(d.id)], dangxl:['Đang trình',d=>d.status==='trinh'], ct:['Trình Chủ tịch',d=>d.loai==='ct'&&d.status!=='nhap'],
    tralai:['Bị trả lại',d=>d.status==='tralai'], duyet:['Đã ban hành',d=>d.status==='duyet'], nhap:['Nháp của tôi',d=>d.status==='nhap'], huy:['Đã huỷ',d=>d.status==='huy'], tatca:['Tất cả',d=>d.status!=='nhap']};
  const kGD=(UI.trDV||'')+so; if(UI.trGDk!==kGD){ UI.trGDk=kGD; UI.trGD=null; }
  const ds=(UI.trGD?tat.filter(d=>khoaTr(d)===UI.trGD):tat.filter(LOC[UI.trLoc][1])).filter(d=>khopTim([d.trich,d.so,d.soDen,tenTr(d),tenNg(d.nguoiTao)].join(' '),UI.trTim||'')).sort((a,b)=>(b.capNhat||'').localeCompare(a.capNhat||''));
  const n=f=>tat.filter(f).length;
  return `<div class="hang" style="margin-bottom:10px;flex-wrap:wrap;gap:10px">
      ${vp?`<select class="o-nhap" style="max-width:420px" onchange="const v=this.value;UI.trSo='PT';UI.trDV=v;UI.trLoc=null;ve()"><option value="">📒 Tờ trình – tất cả đơn vị (VP Công ty xem hết)</option>${dsSo().map(o=>`<option value="${o.id}" ${UI.trDV===o.id?'selected':''}>📒 ${o.id==='PT'?'Phòng ban Cơ quan Công ty':esc(o.name)}</option>`).join('')}</select>`
        :`<span>📒 Tờ trình của <b>${esc(O(so).name)}</b> <span style="font-size:13px">(chỉ đơn vị mình)</span></span>`}
      <button class="nut chinh to" style="margin-left:auto" onclick="moLapTTr()">＋ Soạn tờ trình</button></div>
    ${bangNhap((S.ttr||[]).filter(d=>d.status==='nhap'&&d.nguoiTao===S.me),'moLapTTr',"UI.trLoc='nhap';UI.trGD=null;ve()",'tờ trình')}
    <div class="luoi luoi-4" style="margin-bottom:12px">
      <div class="the o-so tim" onclick="UI.trLoc='cho';ve()"><span class="ten">Chờ tôi xử lý</span><span class="so-lon">${n(d=>cho.has(d.id))}</span><span class="mo-ta">Ký · xem xét · ý kiến · cấp số</span></div>
      <div class="the o-so xanh" onclick="UI.trLoc='dangxl';ve()"><span class="ten">Đang trình</span><span class="so-lon">${n(LOC.dangxl[1])}</span><span class="mo-ta">${n(d=>d.status==='trinh'&&buocTr(d).vai==='tm')} ở phòng tham mưu</span></div>
      <div class="the o-so ${n(LOC.tralai[1])?'do':'cam'}" onclick="UI.trLoc='tralai';ve()"><span class="ten">Bị trả lại</span><span class="so-lon">${n(LOC.tralai[1])}</span><span class="mo-ta">Người soạn đang sửa</span></div>
      <div class="the o-so xanh" onclick="UI.trLoc='duyet';ve()"><span class="ten">Đã ban hành</span><span class="so-lon">${n(LOC.duyet[1])}</span><span class="mo-ta">${n(LOC.ct[1])} tờ trình Chủ tịch</span></div></div>
    ${locGD(demGD(tat,khoaTr),[['soan','Soạn / trả lại'],['th','Góp ý / thẩm định'],['ky','Lãnh đạo ĐV / trưởng phòng ký'],['tm','Phòng tham mưu'],['tgd','TGĐ'],['ct','Chủ tịch'],['vt','Văn thư cấp số'],['xong','Đã ban hành']],'trGD')}
    <div class="ghi-chu" style="margin-top:6px">Mọi cấp đều <b>trả lại được cấp trước</b>. Tờ trình đơn vị không qua văn thư – đi thẳng phòng tham mưu người soạn đã chọn. Văn thư Công ty chỉ cấp số, ban hành khi lãnh đạo đã ký duyệt.</div>
    <div class="hang hang-loc" style="margin:10px 0 6px">${Object.entries(LOC).filter(([k])=>(k!=='nhap'&&k!=='huy')||n(LOC[k][1])).map(([k,[t,f]])=>`<button class="nut nho ${UI.trLoc===k&&!UI.trGD?'chinh':''}" onclick="UI.trLoc='${k}';UI.trGD=null;ve()">${t} (${n(f)})</button>`).join('')}
      <input placeholder="Tìm trích yếu, số, đơn vị…" value="${esc(UI.trTim||'')}" data-tim oninput="UI.trTim=this.value;clearTimeout(window._t);window._t=setTimeout(()=>{ve();const i=$('[data-tim]');i.focus();i.setSelectionRange(99,99)},250)" style="border:1px solid var(--vien);border-radius:6px;padding:6px 8px;margin-left:auto;min-width:0;flex:1 1 180px;max-width:320px"></div>
    <div>${ds.map(dongTTr).join('')||`<div class="the">${UI.trLoc==='cho'?'Không có tờ trình nào chờ bạn. <a onclick="UI.trLoc=\'tatca\';ve()">Xem tất cả →</a>':'Không có tờ trình nào. Bấm <b>＋ Soạn tờ trình</b> để lập tờ trình mới.'}</div>`}</div>`; }

/* ---------- CHI TIẾT ---------- */
function ghiTTr(d,t){ d.log.push({u:S.me,t,at:bayGio()}); d.capNhat=bayGio(); }
function lamMoiTTr(id){ luu(); ve(); if(TR(id)&&thayTTr(TR(id))) moTTr(id); }
function moTTr(id){ const d=TR(id); if(!d) return; nhoNgan(()=>moTTr(id)); if(!thayTTr(d)){ toast('Bạn không có quyền xem tờ trình này'); return; } docTBTheo(x=>x.k==='tr'&&x.id===id);
  const f=d.files||{}, r=(k,v)=>v?`<div>${k}</div><div><b>${v}</b></div>`:'', q=qdCua(d), b=buocTr(d);
  moNgan(`<div class="dau"><div style="flex:1;min-width:0"><div class="hang" style="gap:6px"><b>${LOAI_TR[d.loai][0]} Tờ trình · ${d.so?esc(d.so):'chưa có số'}</b>${nhanTTr(d)}</div>
      <h2 style="margin:6px 0 0;font-size:17px">${esc(d.trich)}</h2>${d.kinhPhi?`<div class="tt-tien lon">${tien(d.kinhPhi)}</div>`:''}</div><button class="nut" onclick="dongNgan()">✕</button></div>
    <div class="than">${hopHuyTTr(d)}${d.status!=='huy'?`<div class="lt-luong ct">${chuoiLuongTTr(d,true)}<a class="lb-xem" onclick="document.getElementById('tr-luong-ct')?.scrollIntoView({block:'start',behavior:'smooth'})">Xem ý kiến, chữ ký ▾</a></div>`:''}${hanhDongTTr(d)}
      <div class="cv-tt">${r('Loại',LOAI_TR[d.loai][1])}${r(d.dv==='PT'?'Phòng trình':'Đơn vị trình',esc(tenTr(d)))}${r('Người soạn',esc(tenNg(d.nguoiTao)))}
        ${d.chuTri&&O(d.chuTri)?r('Phòng tham mưu chủ trì',esc(O(d.chuTri).name+' – '+tenDauDV(O(d.chuTri).head))):''}${(d.phoiHop||[]).length?r('Phòng phối hợp',d.phoiHop.map(o=>esc(O(o).name)).join(', ')):''}
        ${r('Số đến Công ty',d.soDen?d.soDen+' – '+gioVN(d.denLuc):'')}${r('Hạn ý kiến tham mưu',d.hanYK&&b&&b.vai==='tm'?ngayVN(d.hanYK):'')}${r('Mức độ',d.khan==='khan'?'<span class="chu-do">KHẨN</span>':'')}
        ${q?r('Quyết định',`<a onclick="dongNgan();location.hash='#congvan';setTimeout(()=>moCV('${q.id}'),80)">${esc(q.so)} – ${ngayVN(q.ngay)}</a>`):''}</div>
      ${d.noiDung?`<h3 style="margin-top:12px">📝 Diễn giải – tóm tắt nội dung</h3><div class="tr-nd">${esc(d.noiDung)}</div>`:''}
      <h3 style="margin-top:14px" id="tr-luong-ct">Luồng xử lý</h3>${luongTrHtml(d)}
      ${(d.yKien||[]).length?`<h3 style="margin-top:14px">Ý kiến phòng phối hợp</h3>${d.yKien.map(yKienHtml).join('')}`:''}
      ${d.qd&&d.qd.trich?`<h3 style="margin-top:14px">Dự thảo quyết định</h3><div class="tr-yk"><b>${esc(d.qd.trich)}</b>${d.qd.u?`<div style="font-size:13px">Lập: ${esc(tenNg(d.qd.u))} – ${gioVN(d.qd.at)}</div>`:''}${(d.qd.files||[]).map(tepHtml).join('')}${d.qd.tepKy?tepHtml(d.qd.tepKy):''}${d.qd.ky?`<div>✓ Đã ký duyệt: <b>${esc(tenNg(d.qd.ky.u))}</b> – ${gioVN(d.qd.ky.at)}</div>`:''}</div>`:''}
      <div class="hang" style="margin-top:10px">${d.tepKy?`<button class="nut" onclick="moTep('${d.tepKy.kho}')">📄 Tờ trình PDF đã ký</button>`:pdfDau(f.toTrinh)?`<button class="nut" onclick="moTep('${pdfDau(f.toTrinh).kho}')">📄 Xem tờ trình (PDF)</button>`:''}</div>${['trinh','tralai'].includes(d.status)&&!pdfTen(f.toTrinh)?'<div class="kiem cam" style="margin-top:6px">⚠️ Tờ trình <b>chưa có file PDF</b> nên không có chỗ ký – trả lại người soạn để tải file PDF lên.</div>':''}
      <h3 style="margin-top:14px">File tờ trình</h3>${(f.toTrinh||[]).map(tepHtml).join('')||'<div>Không có.</div>'}
      ${dsBanKy(daKyTTr(d))}
      <h3 style="margin-top:14px">Hồ sơ kèm</h3>${(f.kem||[]).map(tepHtml).join('')||'<div>Không có.</div>'}
      ${typeof htmlTDVB==='function'?htmlTDVB('ttr',d):''}<h3 style="margin-top:14px">Nhật ký</h3><div class="nhat-ky-cv">${d.log.map(l=>`<div>${gioVN(l.at)} · <b>${esc(tenNg(l.u))}</b>: ${esc(l.t)}</div>`).join('')}</div></div>`); setTimeout(cuonLuongTT,60); }
function luongTrHtml(d){ const ds=d.status==='nhap'||!(d.luong||[]).length?luongTTr(d):d.luong;
  return `<div class="luong-ky">${ds.map((b,i)=>{ const ht=d.status==='trinh'&&i===d.buoc, xong=!!b.ky;
    return `<div class="lk ${xong?'xong':ht?'dang':''}"><span class="lk-ic">${xong?'✓':ht?'⏳':i+1}</span><div style="min-width:0;flex:1"><b>${esc(tenBuocDai(b))}</b> – ${esc(b.vai==='tm'?'chủ trì xem xét ('+tenNg(b.u)+')':b.vai==='th'?(KIEU_VB[b.kieu]||['','Góp ý'])[1]+' – '+b.ten:vaiTr(b))}
      <div>${xong?`${b.vai==='nd'?'Đã trình':b.vai==='vt'?'Đã cấp số, ban hành':b.vai==='tm'||b.vai==='th'?'Đã đồng ý, trình lên':'Đã ký'} ${gioVN(b.ky.at)}${b.ky.yk?` · “${esc(b.ky.yk)}”`:''}`:ht?'Đang xử lý':'Chưa tới'}</div></div>${xong&&urlAnToan(b.ky.anh)?`<img src="${urlAnToan(b.ky.anh)}" alt="">`:''}</div>`; }).join('')}</div>`; }
function yKienHtml(y){ const o=O(y.org), k=y.y&&KQ_YK[y.y.kq];
  return `<div class="tr-yk ${y.y?'':'cho'}"><div class="hang" style="gap:6px"><b>${esc(o.name)}</b> – ${esc(tenDauDV(o.head))} ${k?`<span class="nhan ${k[2]}">${k[0]} ${k[1]}</span>`:'<span class="nhan lam">Chưa cho ý kiến</span>'}</div>
    ${y.y?`<div>${esc(y.y.nd||'')}</div><div style="font-size:13px">${gioVN(y.y.at)}${y.y.u!==o.head?' · '+esc(tenNg(y.y.u)):''}</div>${(y.y.files||[]).map(tepHtml).join('')}`:''}</div>`; }

/* hộp "Việc của bạn" */
function hanhDongTTr(d){ const h=[], me=S.me, b=buocTr(d), laTao=d.nguoiTao===me;
  if(d.status==='nhap'&&laTao) h.push(`<div>Bản nháp – chưa trình.</div><div class="hang"><button class="nut to" onclick="dongNgan();moLapTTr('${d.id}')">✏️ Sửa</button><button class="nut chinh to" onclick="trinhTTr('${d.id}')">${d.nguoiKy===me?'✍️ Ký & trình':'📨 Trình '+esc(tenNg(d.nguoiKy))+' ký'}</button><button class="nut to" onclick="xoaTTr('${d.id}')">Xoá nháp</button></div>`);
  if(buocKyLaiTTr(d)>=0) h.push(`<div>Bạn đã ký / cho ý kiến – người kế tiếp chưa xử lý. Thấy sai thì huỷ để làm lại.</div><div class="hang"><button class="nut to" onclick="kyLaiTTr('${d.id}')">✍️ Huỷ để ký lại</button></div>`);
  if(duocThuHoiTTr(d)) h.push(`<div>Chọn nhầm người ký / cần sửa nội dung, tệp: thu hồi về nháp, sửa xong trình lại.</div><div class="hang"><button class="nut to" onclick="thuHoiTTr('${d.id}')">↩ Thu hồi để sửa</button></div>`);
  if(d.status==='tralai'&&laTao) h.push(`<div class="kiem do">↩ <b>${esc(tenNg(d.traLai.u))}</b> trả lại: ${esc(d.traLai.ly)}</div><div class="hang"><button class="nut chinh to" onclick="dongNgan();moLapTTr('${d.id}')">✏️ Sửa & trình lại</button><button class="nut to" onclick="huyTTr('${d.id}')">Huỷ tờ trình</button></div>`);
  if(b&&laNguoiBuoc(b)){
    const tl=d.traLai&&d.traLai.den===d.buoc?`<div class="kiem do">↩ <b>${esc(tenNg(d.traLai.u))}</b> trả lại cho bạn: ${esc(d.traLai.ly)}</div>`:'';
    const nutTL=`<button class="nut to" onclick="moTraLaiTTr('${d.id}')">↩ Trả lại cấp trước</button>`, sau=d.luong[d.buoc+1], tenSau=sau?tenBuocDai(sau):'';
    if(b.vai==='th') h.push(hdThTTr(d,b,tl,d.buoc>0?nutTL:'',tenSau));
    if(b.vai==='ld'||b.vai==='tp') h.push(`${tl}<div>Ký tờ trình, chuyển <b>${esc(tenSau)}</b>.${d.dv==='PT'&&!(d.qd&&d.qd.trich)?' <b class="chu-do">Chưa có dự thảo quyết định.</b>':''}</div><div class="hang"><button class="nut chinh to" onclick="kyTTr('${d.id}')">✍️ Ký & gửi ${esc(tenSau)}</button>${d.buoc>0?nutTL:''}</div>`);
    if(b.vai==='tm'){ const t=thieuYK(d);
      h.push(`${tl}<div><b>${esc(O(b.org).name)}</b> chủ trì xem xét tờ trình của ${esc(tenTr(d))}${d.hanYK?`, hạn <b>${ngayVN(d.hanYK)}</b>`:''}.</div>
        ${(d.yKien||[]).length?`<div>Ý kiến phối hợp: <b>${d.yKien.length-t.length}/${d.yKien.length}</b>${t.length?' – còn chờ '+t.map(y=>esc(O(y.org).name)).join(', '):''}</div>`:''}
        <div class="hang"><button class="nut chinh to" onclick="moDongYTTr('${d.id}')">✅ Đồng ý – lập QĐ trình ${d.loai==='pt'?'Phó TGĐ':'TGĐ'}</button>${nutTL}${t.length?`<button class="nut to" onclick="nhacYK('${d.id}')">🔔 Nhắc phối hợp</button>`:''}</div>`); }
    if(b.vai==='tgd'||b.vai==='ct'){ const cuoi=b.vai===capCuoi(d);
      h.push(`${tl}<div>${cuoi?`Ký duyệt <b>quyết định</b>${d.qd&&d.qd.trich?': '+esc(d.qd.trich):''}. Ký xong chuyển văn thư Công ty cấp số, ban hành.`:'Duyệt tờ trình, chuyển <b>Chủ tịch HĐQT</b> ký duyệt quyết định.'}</div>
        <textarea id="tr-yk" class="o-lon" rows="2" placeholder="Ý kiến (không bắt buộc)"></textarea>
        <div class="hang"><button class="nut chinh to" onclick="kyLanhDaoTTr('${d.id}')">✍️ ${cuoi?'Ký duyệt quyết định':'Duyệt & chuyển Chủ tịch'}</button>${nutTL}</div>`); }
    if(b.vai==='vt') h.push(`${tl}<div>Quyết định đã được <b>${esc(tenNg(d.qd&&d.qd.ky?d.qd.ky.u:O('PT').head))}</b> ký duyệt. Cấp số (theo quy tắc ký hiệu Quyết định, ghi số + ngày vào PDF như công văn nội bộ) và ban hành về <b>${esc(tenTr(d))}</b>.${qdCua(d)?` Quyết định đang chờ cấp số trong <a onclick="dongNgan();location.hash='#congvan';setTimeout(()=>moCV('${d.qdId}'),80)">sổ công văn đi</a>.`:''}</div><div class="hang"><button class="nut chinh to" onclick="banHanhTTr('${d.id}')">🔢 Cấp số & ban hành</button>${nutTL}</div>`); }
  if(b&&b.vai==='tm'){ const y=(d.yKien||[]).find(x=>!x.y&&O(x.org).head===me); if(y) h.push(`<div><b>${esc(O(y.org).name)}</b> được mời cho ý kiến phối hợp${d.hanYK?`, hạn <b>${ngayVN(d.hanYK)}</b>`:''}.</div><button class="nut chinh to" onclick="moYKien('${d.id}','${y.org}')">💬 Cho ý kiến</button>`); }
  if(b&&!laNguoiBuoc(b)&&(laTao||d.nguoiKy===me)) h.push(`<div>Đang chờ <b>${esc(tenBuocDai(b))}</b> (${esc(vaiTr(b))}).</div><div class="hang"><button class="nut to" onclick="nhacTTr('${d.id}')">🔔 Nhắc</button><label class="nut to">📎 Bổ sung tài liệu<input type="file" multiple class="an" onchange="themTepTTr('${d.id}',this.files)"></label></div>`);
  if(duocHuyQTTTr(d)) h.push(`<div>${laQTHT(toi())?'Quản trị hệ thống':'Văn thư'}: huỷ tờ trình này${d.so?` (số <b>${esc(d.so)}</b>)`:''} – phải ghi lý do.</div><div class="hang"><button class="nut to" onclick="moHuyQTTTr('${d.id}')">🗑 Huỷ tờ trình</button></div>`);
  return h.length?`<div class="cv-viec"><h3>Việc của bạn</h3>${h.join('<div class="cach"></div>')}</div>`:''; }

/* bản 285 (anh 16/12/2026: "có 2 luồng … huỷ giữ số và ko giữ số, nếu giữ số thì có thể ban hành lại 1 tờ trình khác thay thế số này,
   còn ko giữ số thì đánh dấu đã huỷ"): Quản trị hệ thống huỷ tờ trình chưa ban hành (không xoá – giữ lịch sử).
   d.huy = {u, at, ly, so, giuSo, truoc}. Giữ số ⇒ tờ trình mới cùng sổ chọn "Thay thế số" (d.thaySo = id tờ trình đã huỷ) ⇒ lúc ký cấp số lấy lại đúng số đó.
   Không giữ số ⇒ số đánh dấu đã huỷ, không cấp lại. */
/* anh 16/12/2026 "để admin hoặc văn thư có thể huỷ để nắm, nhưng phải ghi lý do huỷ": Quản trị hệ thống hoặc văn thư của sổ tờ trình đó */
const duocHuyQTTTr = d => !!d && (laQTHT(toi()) || (typeof laVTSo==='function' && laVTSo(toi(), d.dv))) && !['huy','duyet'].includes(d.status);
const soDaDungTTr = (so, tru) => (S.ttr||[]).some(x=>x.so===so && x.id!==tru && x.status!=='huy');
/* tờ trình đã huỷ giữ số, cùng sổ, số chưa có tờ trình khác dùng lại */
const soGiuTTr = (dv, tru) => (S.ttr||[]).filter(x=>x.status==='huy' && x.huy && x.huy.giuSo && x.so && x.dv===dv && !soDaDungTTr(x.so, tru));
function chonHuySoTTr(giu){ UI.huyGiuSo=giu; document.querySelectorAll('[name=huy-so]').forEach(r=>r.parentNode.classList.toggle('chinh',r.checked)); }
function moHuyQTTTr(id){ const d=TR(id); if(!duocHuyQTTTr(d)){ toast('Chỉ Quản trị hệ thống hoặc văn thư huỷ được tờ trình chưa ban hành'); return; }
  UI.huyGiuSo = d.so ? (UI.huyGiuSo!==false) : false;
  moHop(`<h3>🗑 Huỷ tờ trình ${d.so?esc(d.so):'(chưa có số)'}</h3><div style="margin-bottom:8px"><b>${esc(d.trich)}</b> – ${esc(tenTr(d))}</div>
    ${d.so?`<div class="nhan-o">Số tờ trình <b>${esc(d.so)}</b></div><div class="hang" style="flex-wrap:wrap;gap:8px">
      <label class="nut ${UI.huyGiuSo?'chinh':''}" style="white-space:normal;text-align:left;max-width:100%"><input type="radio" name="huy-so" ${UI.huyGiuSo?'checked':''} onchange="chonHuySoTTr(true)"> 📌 Huỷ – giữ số (tờ trình khác thay thế, dùng lại số này)</label>
      <label class="nut ${UI.huyGiuSo?'':'chinh'}" style="white-space:normal;text-align:left;max-width:100%"><input type="radio" name="huy-so" ${UI.huyGiuSo?'':'checked'} onchange="chonHuySoTTr(false)"> ✖ Huỷ – không giữ số (số đánh dấu đã huỷ)</label></div>`
      :'<div>Tờ trình chưa có số – huỷ xong đánh dấu <b>Đã huỷ</b>.</div>'}
    <label class="nhan-o" for="huy-ly">Lý do huỷ <span class="bb">*</span></label><textarea id="huy-ly" class="o-lon" rows="3" style="width:100%"></textarea>
    <div>Tờ trình không bị xoá: vẫn xem được, có nhãn <b>Đã huỷ</b> và lý do. Người soạn, người đã ký nhận thông báo.</div>
    <div class="hang" style="justify-content:flex-end;margin-top:12px"><button class="nut" onclick="dongHop()">Thôi</button><button class="nut chinh" onclick="xongHuyQTTTr('${id}')">🗑 Huỷ tờ trình</button></div>`); }
function xongHuyQTTTr(id){ const d=TR(id); if(!duocHuyQTTTr(d)) return; const ly=(($('#huy-ly')||{}).value||'').trim();
  if(ly.length<5){ toast('Ghi rõ lý do huỷ (ít nhất 5 ký tự)'); $('#huy-ly')?.focus(); return; } const giu=!!(d.so&&UI.huyGiuSo);
  if(d.qd){ const q=qdCua(d); if(q&&q.status!=='phathanh'){ S.cv=S.cv.filter(x=>x.id!==q.id); d.qdId=null; } }
  d.huy={u:(nguoiDN()||{}).id||S.me, at:bayGio(), ly, so:d.so||'', giuSo:giu, truoc:d.status}; d.status='huy';
  ghiTTr(d,`${laQTHT(toi())?'Quản trị':'Văn thư'} huỷ tờ trình${d.so?' – '+(giu?'giữ số '+d.so+' cho tờ trình thay thế':'số '+d.so+' đánh dấu đã huỷ'):''}: ${ly}`);
  const bao=[...new Set([d.nguoiTao,d.nguoiKy,...(d.luong||[]).filter(b=>b.ky).map(b=>b.u)].filter(u=>u&&u!==S.me))];
  if(bao.length) baoTin(bao,'tr',`Tờ trình ${d.so||''} “${d.trich}” đã bị huỷ${d.so?(giu?' (giữ số để thay thế)':' (số đã huỷ)'):''}: ${ly}`,{k:'tr',id});
  dongHop(); lamMoiTTr(id); toast('Đã huỷ tờ trình'); }
const nhanHuyTTr = d => !d.huy||!d.huy.so ? 'Đã huỷ' : d.huy.giuSo ? (soDaDungTTr(d.huy.so,d.id)?'Đã huỷ – số đã dùng lại':'Đã huỷ – giữ số') : 'Đã huỷ – số huỷ';
function hopHuyTTr(d){ if(d.status!=='huy') return ''; const h=d.huy||{}, thay=h.so&&(S.ttr||[]).find(x=>x.id!==d.id&&x.so===h.so&&x.status!=='huy');
  return `<div class="kiem do">🗑 <b>${esc(nhanHuyTTr(d))}</b>${h.u?` – ${esc(tenNg(h.u))}, ${gioVN(h.at)}`:''}${h.ly?`<div>Lý do: ${esc(h.ly)}</div>`:''}
    ${h.so?(h.giuSo?(thay?`<div>Số <b>${esc(h.so)}</b> đã dùng lại cho <a onclick="moTTr('${thay.id}')">${esc(thay.trich)}</a>.</div>`:`<div>Số <b>${esc(h.so)}</b> đang giữ – soạn tờ trình mới, chọn <b>Thay thế số ${esc(h.so)}</b> để dùng lại.</div>`):`<div>Số <b>${esc(h.so)}</b> đã huỷ, không cấp lại.</div>`):''}</div>`; }

/* ---------- CHUYỂN BƯỚC ---------- */
function baoBuoc(d){ const b=buocTr(d); if(!b) return; const ai=b.vai==='vt'?S.users.filter(u=>u.trangThai!=='khoa'&&laVTCty(u.id)).map(u=>u.id):[b.u];
  const v={ld:'ký tờ trình',tp:'ký tờ trình',tm:'chủ trì xem xét tờ trình',tgd:capCuoi(d)==='tgd'?'ký duyệt quyết định theo tờ trình':'duyệt tờ trình (trình Chủ tịch)',ct:'ký duyệt quyết định theo tờ trình',vt:'cấp số, ban hành quyết định theo tờ trình',th:'góp ý / thẩm định tờ trình'}[b.vai]||'xử lý tờ trình';
  baoTin(ai.length?ai:['u1'],'tr',`${tenNg(S.me)} chuyển bạn ${v} ${d.so||''} của ${tenTr(d)}: ${d.trich}`,{k:'tr',id:d.id}); }
function tienTTr(d,ky){ const b=d.luong[d.buoc]; b.ky=ky; d.traLai=null; d.buoc++;
  const sau=d.luong[d.buoc];
  if(!sau){ d.status='duyet'; return; }
  d.status='trinh';
  if(sau.vai==='tm'){ if(!d.soDen){ d.soDen=soMoi('PT','den'); d.denLuc=bayGio(); }
    d.yKien=(d.phoiHop||[]).filter(o=>O(o)&&o!==d.chuTri).map(org=>({org,y:null})); d.hanYK=ngayCong(homNay(),3);
    if(d.yKien.length) baoTin(d.yKien.map(y=>O(y.org).head),'tr',`Cho ý kiến phối hợp tờ trình ${d.so} của ${tenTr(d)} trước ${ngayVN(d.hanYK)}: ${d.trich}`,{k:'tr',id:d.id}); }
  baoBuoc(d); }
function sauKy(id,msg){ UI.trLoc='tatca'; luu(); if(location.hash!=='#totrinh'){ location.hash='#totrinh'; setTimeout(()=>moTTr(id),80); } else lamMoiTTr(id); if(msg) toast(msg); }

function trinhTTr(id){ const d=TR(id); if(!pdfTen(d.files.toTrinh)){ toast('Cần tải file PDF tờ trình'); return; }
  if(d.dv!=='PT'&&!O(d.chuTri)){ toast('Chọn phòng tham mưu chủ trì'); return; }
  d.luong=luongTTr(d); d.buoc=0; d.traLai=null; d.tepKy=null; if(d.dv!=='PT') d.qd=null; else if(d.qd){ d.qd.ky=null; d.qd.tepKy=null; }
  if(d.luong[0].vai==='th'&&d.luong[0].u===S.me){ d.status='trinh'; ghiTTr(d,'Trình – người soạn '+KIEU_VB[d.luong[0].kieu][1].toLowerCase()+' trước'); luu(); kyThTTr(id); return; }   /* bản 261: người soạn ký nháy */
  if(d.luong[0].vai==='nd'){ tienTTr(d,{at:bayGio(),anh:null,yk:''}); const b1=buocTr(d); if(b1&&b1.vai==='th'&&b1.u===S.me&&['kn','ky'].includes(b1.kieu)){ ghiTTr(d,'Trình – người soạn '+KIEU_VB[b1.kieu][1].toLowerCase()+' trước'); luu(); kyThTTr(id); return; }
    ghiTTr(d,'Trình '+tenNg(d.nguoiKy)+' ký'); sauKy(id,'Đã trình '+tenNg(d.nguoiKy)+' ký'); }
  else kyTTr(id); }
/* bản 83: tờ trình chỉ ký trên PDF – không tự tạo phiếu */
async function pdfKyTTr(d){ const p=d.tepKy||pdfDau(d.files.toTrinh)||pdfTen(d.files.toTrinh);
  if(!p){ toast('Tờ trình chưa có file PDF nên không có chỗ ký – bấm ↩ Trả lại để người soạn tải PDF lên'); return null; }
  try{ return await damBaoPdf(p,['Tờ trình', 'Số: '+(d.so||'……'), d.trich||'', 'Kính gửi: '+(d.loai==='ct'?'Chủ tịch Hội đồng quản trị':d.loai==='pt'?'Phó Tổng giám đốc':'Tổng giám đốc')+' Công ty Cổ phần Phú Tài', String(d.noiDung||'').slice(0,600), d.kinhPhi?'Kinh phí đề xuất: '+tien(d.kinhPhi):'']); }
  catch(e){ toast('Không mở được file PDF: '+e.message); return null; } }
async function kyTTr(id){ const d=TR(id), b=d.luong[d.buoc]; if(!b||b.u!==S.me){ toast('Chưa tới lượt bạn'); return; } const p=await pdfKyTTr(d); if(!p) return;
  moKyChung({key:'tr:'+id, vb:{trich:d.trich,dienGiai:d.noiDung}, canPdf:true, mau:MAU_CHO_PDF, nut:'Ký & gửi', pdfKho:p.kho, pdfTen:p.ten, xong:dat=>{
    if(dat.tep){ d.tepKy=dat.tep; d.files.daKy=(d.files.daKy||[]).concat([dat.tep]); }
    if(!d.so){ const cu=d.thaySo&&soGiuTTr(d.dv,d.id).find(x=>x.id===d.thaySo);
      if(cu){ d.so=cu.so; ghiTTr(d,`Dùng lại số ${cu.so} của tờ trình đã huỷ “${cu.trich}”`); }
      else { if(d.thaySo) toast('Số giữ đã có tờ trình khác dùng – cấp số mới'); d.so=`${soMoi(d.dv,'ttr')}/TTr-${d.dv==='PT'?String(d.org||'PT').replace(/^CQ-/,''):d.dv}`; } }
    tienTTr(d,{at:dat.at,anh:dat.anh,yk:'',tep:dat.tep||null}); const sau=buocTr(d);
    ghiTTr(d,`Ký tờ trình số ${d.so}`+(dat.tep?' (trên '+dat.tep.ten+')'+chuTrangKy(dat):'')+(sau?` – chuyển ${tenBuocDai(sau)}`:'')+(sau&&sau.vai==='tm'?` (vào sổ đến Công ty số ${d.soDen})`:''));
    if(d.nguoiTao!==S.me) baoTin([d.nguoiTao],'tr',`${tenNg(S.me)} đã ký tờ trình ${d.so}`,{k:'tr',id});
    sauKy(id,'Đã ký – chuyển '+(sau?tenBuocDai(sau):'')); }}); }

/* phòng chủ trì đồng ý: lập dự thảo QĐ, trình TGĐ */
let DY={};
function moDongYTTr(id){ const d=TR(id); DY={id, trich:(d.qd&&d.qd.trich)||`V/v phê duyệt ${d.trich.replace(/^V\/v\s*/i,'')}`.slice(0,220), files:(d.qd&&d.qd.files||[]).slice(), yk:''}; veDongYTTr(); }
function veDongYTTr(){ const d=TR(DY.id), t=thieuYK(d), gd=U(O('PT').head);
  hopNho(`<div class="hoi-noi"><b>Đồng ý – trình ${d.loai==='ct'?'TGĐ (để chuyển Chủ tịch)':d.loai==='pt'&&U(d.ptgd)?'Phó TGĐ '+esc(tenNg(d.ptgd)):'Tổng giám đốc'}</b><div>${esc(d.trich)}</div></div>
    ${t.length?`<div class="kiem do">Còn chờ ý kiến: ${t.map(y=>esc(O(y.org).name)).join(', ')}. Vẫn trình được.</div>`:''}
    <label class="nhan-o">Ý kiến thẩm định của phòng</label><textarea id="dy-yk" class="o-lon" rows="2" placeholder="Ví dụ: Phương án phù hợp kế hoạch đầu tư 2027, đề nghị phê duyệt">${esc(DY.yk)}</textarea>
    <label class="nhan-o">Trích yếu quyết định</label><input id="dy-trich" class="o-nhap" value="${esc(DY.trich)}">
    <label class="nhan-o">Dự thảo quyết định (Word / PDF – PDF thì lãnh đạo ký thẳng vào file)</label>
    <div class="hang">${DY.files.map((f,i)=>`<span class="nhan den">📎 ${esc(f.ten)} <a onclick="DY.yk=$('#dy-yk').value;DY.trich=$('#dy-trich').value;DY.files.splice(${i},1);veDongYTTr()">✕</a></span>`).join('')}<label class="nut">📎 Chọn tệp<input type="file" multiple class="an" onchange="DY.yk=$('#dy-yk').value;DY.trich=$('#dy-trich').value;DY.files=DY.files.concat([...this.files].map(ganTep));veDongYTTr()"></label></div>
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" onclick="xongDongYTTr()">📤 Trình ${esc(gd?gd.name:'TGĐ')}</button></div>`); }
function xongDongYTTr(){ const d=TR(DY.id), yk=$('#dy-yk').value.trim().slice(0,500), trich=$('#dy-trich').value.trim().slice(0,220); if(trich.replace(/^V\/v\s*/i,'').length<3){ toast('Nhập trích yếu quyết định'); return; } dongHopNho();
  d.qd={trich, files:DY.files, u:S.me, at:bayGio(), ky:null, tepKy:null}; const org=d.luong[d.buoc].org;
  tienTTr(d,{at:bayGio(),anh:null,yk}); ghiTTr(d,`${O(org).name} đồng ý${yk?': '+yk:''} – lập dự thảo QĐ, trình ${tenBuoc(buocTr(d))}`);
  baoTin([d.nguoiTao,d.nguoiKy],'tr',`${O(org).name} đồng ý tờ trình ${d.so}, đã trình ${tenBuoc(buocTr(d))}`,{k:'tr',id:d.id}); sauKy(d.id,'Đã trình '+tenBuoc(buocTr(d))); }

/* TGĐ / Chủ tịch: cấp cuối ký QĐ; TGĐ của tờ trình Chủ tịch ký trên tờ trình */
function cvQD(d){ const tu=d.dv==='PT'?d.org:(d.chuTri||'CQ'), qd=(d.qd&&d.qd.trich)?d.qd:{trich:`V/v phê duyệt ${d.trich.replace(/^V\/v\s*/i,'')}`,files:[]};
  return {id:uid('cv'), kind:'noibo', loai:'QĐ', trich:qd.trich, khan:d.khan||'thuong', tuOrg:tu, nhan:[d.dv==='PT'?d.org:d.dv], canPH:false, hanPH:null, chuTri:qd.u||d.nguoiTao,
    nguoiKy:(qd.ky&&qd.ky.u)||S.me, files:(qd.files||[]).slice(), noiNhan:'', traLoi:null, status:'trinh', so:'', ngay:null, nguoiSoan:qd.u||d.nguoiTao, xl:{}, log:[], ttrId:d.id}; }
async function kyLanhDaoTTr(id){ const d=TR(id), b=buocTr(d); if(!b||b.u!==S.me){ toast('Chưa tới lượt bạn'); return; }
  const yk=($('#tr-yk')?.value||'').trim().slice(0,300), cuoi=b.vai===capCuoi(d);
  if(!cuoi){ const p=await pdfKyTTr(d); if(!p) return;
    moKyChung({key:'tr:'+id, vb:{trich:d.trich,dienGiai:d.noiDung}, canPdf:true, mau:MAU_CHO_PDF, nut:'Duyệt & chuyển Chủ tịch', pdfKho:p.kho, pdfTen:p.ten, xong:dat=>{
      if(dat.tep){ d.tepKy=dat.tep; d.files.daKy=(d.files.daKy||[]).concat([dat.tep]); }
      tienTTr(d,{at:dat.at,anh:dat.anh,yk,tep:dat.tep||null}); ghiTTr(d,'TGĐ duyệt, chuyển Chủ tịch'+(yk?': '+yk:'')); sauKy(id,'Đã chuyển Chủ tịch'); }}); return; }
  if(!d.qd||!d.qd.trich) d.qd={trich:`V/v phê duyệt ${d.trich.replace(/^V\/v\s*/i,'')}`.slice(0,220), files:(d.qd&&d.qd.files)||[], u:d.nguoiTao, at:bayGio()};
  const tam=cvQD(d); tam.nguoiKy=S.me; const p=d.qd.tepKy||pdfDau(d.qd.files);
  moKyChung({key:'qd:'+id, vb:{trich:d.qd.trich}, canPdf:true, mau:MAU_CHO_PDF, nut:'Ký duyệt quyết định', pdfKho:p&&p.kho, pdfTen:p&&p.ten, xong:dat=>{
    const ky=Object.assign({},dat,{u:S.me}); delete ky.tep; d.qd.ky=ky; if(dat.tep) d.qd.tepKy=dat.tep;
    tienTTr(d,{at:dat.at,anh:dat.anh,yk}); ghiTTr(d,`Ký duyệt quyết định “${d.qd.trich}”`+(yk?': '+yk:'')+' – chuyển văn thư cấp số');
    baoTin([...new Set([d.nguoiTao,d.nguoiKy,d.qd.u].filter(Boolean))],'tr',`${tenNg(S.me)} đã ký duyệt quyết định theo tờ trình ${d.so} – chờ văn thư cấp số, ban hành`,{k:'tr',id});
    qdChoCapSo(d); sauKy(id,'Đã ký – chuyển văn thư cấp số'); }}); }
/* bản 43: văn thư cấp số QĐ theo tờ trình = ĐÚNG luồng văn thư công văn nội bộ (anh: "có văn thư lấy số thì link với văn thư nội bộ").
   Cấp cuối ký QĐ ⇒ QĐ vào sổ công văn đi PT, trạng thái chocapso (qdChoCapSo) ⇒ văn thư capSoCV: nhập số theo quy tắc QĐ, ghi số + ngày vào PDF
   ⇒ phatHanhCV phát hành về đơn vị và gọi xongQDTTr để tờ trình sang "Đã ban hành". */
function qdChoCapSo(d){ const cu=qdCua(d); if(cu) return cu.id; if(!d.qd||!d.qd.ky) return null;
  const c=cvQD(d); if(d.qd.tepKy) c.files.push(d.qd.tepKy); c.chuKyDat=Object.assign({},d.qd.ky,d.qd.tepKy?{pdf:d.qd.tepKy.ten,pdfKy:d.qd.tepKy.ten}:{});
  c.nguoiKy=d.qd.ky.u; c.status='chocapso'; c.ngayKy=String(d.qd.ky.at||bayGio()).slice(0,10);
  c.log.push({u:d.qd.ky.u,t:`Ký duyệt quyết định theo tờ trình ${d.so} – chuyển văn thư cấp số`,at:d.qd.ky.at||bayGio()});
  S.cv.push(c); d.qdId=c.id; return c.id; }
function banHanhTTr(id){ const d=TR(id), b=buocTr(d); if(!b||b.vai!=='vt'||!laVTCty()){ toast('Chỉ văn thư Công ty cấp số'); return; } if(!d.qd||!d.qd.ky){ toast('Quyết định chưa được ký duyệt'); return; }
  const cid=qdChoCapSo(d); luu(); capSoCV(cid); }
/* gọi từ phatHanhCV khi QĐ có ttrId đã được văn thư cấp số */
function xongQDTTr(c){ const d=TR(c.ttrId); if(!d) return; d.qdId=c.id; const b=buocTr(d); if(!b||b.vai!=='vt') return;
  tienTTr(d,{at:bayGio(),anh:null,yk:'QĐ số '+c.so,u:S.me}); ghiTTr(d,`Văn thư cấp số ${c.so}, ban hành về ${tenTr(d)}`);
  baoTin([...new Set([d.nguoiTao,d.nguoiKy,d.qd&&d.qd.u,d.qd&&d.qd.ky&&d.qd.ky.u].filter(u=>u&&u!==S.me))],'tr',`Đã ban hành quyết định ${c.so} theo tờ trình ${d.so}: ${c.trich}`,{k:'tr',id:d.id}); }
/* văn thư trả lại QĐ (ở sổ công văn) ⇒ tờ trình về cấp ký cuối, ký lại */
function traQDTTr(c,ly){ const d=TR(c.ttrId); if(!d) return; const j=d.luong.findIndex(x=>x.vai===capCuoi(d)); S.cv=S.cv.filter(x=>x.id!==c.id); d.qdId=null; if(j<0) return;
  for(let k=j;k<d.luong.length;k++) d.luong[k].ky=null; if(d.qd){ d.qd.ky=null; d.qd.tepKy=null; }
  d.traLai={u:S.me,ly,at:bayGio(),den:j}; d.buoc=j; d.status='trinh'; ghiTTr(d,`Văn thư trả lại quyết định – ${tenBuocDai(d.luong[j])} ký lại: ${ly}`);
  baoTin([d.luong[j].u].filter(Boolean),'tr',`Văn thư trả lại quyết định theo tờ trình ${d.so||''}: ${ly}`,{k:'tr',id:d.id}); }

/* trả lại: mặc định cấp ngay trước, chọn được cấp xa hơn; về người soạn = sửa và trình lại */
function moTraLaiTTr(id){ const d=TR(id), i=d.buoc;
  hopNho(`<div class="hoi-noi"><b>Trả lại tờ trình</b><div>${esc(d.trich)}</div></div>
    <label class="nhan-o">Trả về</label><select id="tl-den" class="o-nhap">${d.luong.slice(0,i).map((b,j)=>({b,j})).reverse().map(({b,j},k)=>`<option value="${j}">${k===0?'Cấp trước: ':''}${esc(tenBuocDai(b))} – ${esc(j===0?'người soạn sửa lại':vaiTr(b))}</option>`).join('')}</select>
    <label class="nhan-o">Lý do / cần sửa gì (bắt buộc)</label><textarea id="tl-ly" class="o-lon" rows="3"></textarea>
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" onclick="xongTraLaiTTr('${id}')">↩ Trả lại</button></div>`); }
function xongTraLaiTTr(id){ const ly=$('#tl-ly').value.trim().slice(0,500), j=+$('#tl-den').value; if(!ly){ toast('Ghi lý do trả lại'); return; } dongHopNho();
  const d=TR(id), b=d.luong[j], iTM=d.luong.findIndex(x=>x.vai==='tm'), iCuoi=d.luong.findIndex(x=>x.vai===capCuoi(d));
  for(let k=j;k<=d.buoc&&k<d.luong.length;k++) d.luong[k].ky=null;
  if(d.qd&&j<=iCuoi){ d.qd.ky=null; d.qd.tepKy=null; const q=qdCua(d); if(q&&q.status==='chocapso'){ S.cv=S.cv.filter(x=>x.id!==q.id); d.qdId=null; } } if(iTM>=0&&j<iTM) d.yKien=[];
  d.traLai={u:S.me,ly,at:bayGio(),den:j}; d.buoc=j; const ve0=j===0;
  { const con=ve0?null:(d.luong.slice(0,j).reverse().find(x=>x.ky&&x.ky.tep)||{ky:{}}).ky.tep||null; d.tepKy=con; huyBanKy(d,con,ly); }   /* bản 84: bản đã ký sau mốc trả về ⇒ Đã huỷ */
  if(ve0){ d.status='tralai'; d.tepKy=null; }
  const ai=ve0?[d.nguoiTao,d.nguoiKy]:[b.vai==='tm'?O(b.org).head:b.u];
  baoTin([...new Set(ai.filter(Boolean))],'tr',`${tenNg(S.me)} trả lại tờ trình ${d.so||''}: ${ly}`,{k:'tr',id});
  ghiTTr(d,`Trả lại ${ve0?'người soạn':tenBuocDai(b)}: ${ly}`); lamMoiTTr(id); toast('Đã trả lại'); }
function nhacTTr(id){ const d=TR(id); baoBuoc(d); ghiTTr(d,'Nhắc '+tenBuocDai(buocTr(d))); lamMoiTTr(id); toast('Đã nhắc'); }
function xoaTTr(id){ hoi('Xoá bản nháp này?',()=>{ const tr=boThungRac('ttr',S.ttr.find(d=>d.id===id)); S.ttr=S.ttr.filter(d=>d.id!==id); luu(); dongNgan(); ve(); toastHoanTac('Đã xoá bản nháp',tr); }); }
/* bản 249 (anh 15/12/2026 "thêm cả ba" – sau thu hồi công văn bản 247): người lập THU HỒI về nháp khi chưa ai khác ký / duyệt ⇒ sửa (người ký, nội dung, tệp) rồi trình lại.
   Chữ ký của chính người lập bị bỏ (bản đã ký đánh dấu Đã huỷ), báo người đang được chờ. Máy chủ: chỉ kiểm chữ ký MỚI (kiemKy) – bỏ chữ ký không cần quyền thêm.
   Tờ trình: chỉ khi còn chờ ở đơn vị (lãnh đạo / trưởng phòng / góp ý) – đã tới Công ty (tham mưu, TGĐ…) thì phải xin trả lại. */
/* bản 260 (anh 15/12/2026: "kiểm tra xem mọi văn bản đều có thể thu hồi nếu chưa được duyệt"): thu hồi được tới khi DUYỆT CUỐI – chữ ký / ý kiến
   của người đã duyệt giữa chừng bị huỷ (hỏi xác nhận, báo cả họ lẫn người đang được chờ). */
/* bản 266 (anh 15/12/2026: "mặc định ai ký rồi xem lại nếu sai có thể huỷ để ký lại"): người vừa ký / đồng ý ở bước trước, khi người kế tiếp
   CHƯA xử lý, tự huỷ chữ ký của mình để ký lại – luồng lùi về đúng bước đó, báo người kế tiếp. */
const buocKyLaiTTr = d => { if(!d||d.status!=='trinh'||d.buoc<1||d.traLai) return -1; const i=d.buoc-1, b=d.luong[i], sau=d.luong[d.buoc];
  if(!b||!b.ky||['nd','vt'].includes(b.vai)||!sau||sau.ky||aiBuocTr(b)!==S.me) return -1; if(sau.vai==='tm'&&(d.yKien||[]).some(y=>y.y)) return -1; return i; };
/* bản 270: tờ trình huỷ ký trước bản 270 chưa đánh dấu ⇒ bản ký không còn bước nào / d.tepKy / QĐ dùng tới thì hiện Đã huỷ (chỉ hiển thị) */
function daKyTTr(d){ const ds=(d.files&&d.files.daKy)||[], dung=new Set([d.tepKy,d.qd&&d.qd.tepKy,...(d.luong||[]).map(b=>b.ky&&b.ky.tep)].filter(Boolean).map(f=>f.kho));
  return ds.map(f=>f.huy||dung.has(f.kho)?f:Object.assign({},f,{huy:{at:null,ly:'Chữ ký đã huỷ để ký lại'}})); }
function kyLaiTTr(id){ hoi('Huỷ chữ ký / ý kiến của bạn để làm lại? Người kế tiếp chưa xử lý nên chưa ảnh hưởng ai.',()=>{ const d=TR(id), i=buocKyLaiTTr(d); if(i<0) return; const sau=d.luong[d.buoc], cho=aiBuocTr(sau);
  d.luong[i].ky=null; d.buoc=i; const truoc=d.luong.slice(0,i).reverse().find(b=>b.ky&&b.ky.tep); d.tepKy=truoc?truoc.ky.tep:null; if(sau.vai==='tm') d.yKien=[];
  huyBanKy(d,d.tepKy,'Người ký huỷ để ký lại');   /* bản 270 (anh 16/12/2026 "file ký trước ko bị gạch xoá"): bản ký của bước bị huỷ ⇒ Đã huỷ, không ký tiếp trên đó */
  if(cho&&cho!==S.me) baoTin([cho],'tr',`${tenNg(S.me)} huỷ chữ ký để ký lại – tạm chưa tới lượt bạn: ${d.trich}`,{k:'tr',id}); ghiTTr(d,'Huỷ chữ ký / ý kiến để làm lại'); lamMoiTTr(id); toast('Đã huỷ – làm lại ở bước của bạn'); }); }
const duocThuHoiTTr = d => { const b=d&&buocTr(d); return !!b && d.nguoiTao===S.me && b.vai!=='vt' && (!laNguoiBuoc(b)||b.vai==='th') && !(d.qd&&d.qd.ky); };
const aiBuocTr = b => b ? (b.vai==='tm' ? O(b.org)&&O(b.org).head : b.u) : null;
function thuHoiTTr(id){ const d0=TR(id); if(!duocThuHoiTTr(d0)) return; const da=(d0.luong||[]).filter(x=>x.ky&&aiBuocTr(x)!==S.me).map(aiBuocTr).filter(Boolean);
  hoi(`Thu hồi tờ trình về nháp để sửa?${da.length?` Chữ ký / ý kiến đã có của ${da.map(tenNg).join(', ')} sẽ bị huỷ,`:''} sửa xong trình lại từ đầu.`, ()=>{ const d=TR(id); if(!duocThuHoiTTr(d)) return;
  const bao=[...new Set([aiBuocTr(buocTr(d)), ...(d.luong||[]).filter(x=>x.ky).map(aiBuocTr), ...(d.yKien||[]).map(y=>O(y.org)&&O(y.org).head)])].filter(u=>u&&u!==S.me);
  (d.luong||[]).forEach(x=>x.ky=null); d.buoc=0; d.tepKy=null; d.traLai=null; d.yKien=[]; huyBanKy(d,null,'Người soạn thu hồi để sửa');
  if(d.qd){ d.qd.ky=null; d.qd.tepKy=null; const q=qdCua(d); if(q&&q.status!=='phathanh'){ S.cv=S.cv.filter(x=>x.id!==q.id); d.qdId=null; } }
  d.status='nhap';
  baoTin(bao,'tr',`${tenNg(S.me)} đã thu hồi tờ trình ${d.so||''} để sửa – không cần xử lý: ${d.trich}`,{k:'tr',id}); ghiTTr(d,'Thu hồi về nháp để sửa'+(da.length?' – huỷ chữ ký / ý kiến của '+da.map(tenNg).join(', '):'')); lamMoiTTr(id); toast('Đã thu hồi về nháp – bấm ✏️ Sửa, xong trình lại'); }); }
function huyTTr(id){ hoiLyDo('Lý do huỷ tờ trình?', ly=>{ const d=TR(id); d.status='huy'; ghiTTr(d,'Huỷ: '+ly); lamMoiTTr(id); }); }
function themTepTTr(id,files){ const d=TR(id); if(!files.length) return; d.files.kem=(d.files.kem||[]).concat([...files].map(ganTep)); ghiTTr(d,`Bổ sung ${files.length} tài liệu`);
  const b=buocTr(d); if(b&&b.u) baoTin([b.u],'tr',`${tenTr(d)} bổ sung tài liệu cho tờ trình ${d.so}`,{k:'tr',id}); lamMoiTTr(id); }

/* ý kiến phòng phối hợp */
let YK={};
function moYKien(id,org){ YK={id,org,kq:'dy',files:[]}; veYKien(); }
function veYKien(){ const nd=$('#yk-nd')?.value||'';
  hopNho(`<div class="hoi-noi"><b>Ý kiến phối hợp – ${esc(O(YK.org).name)}</b><div>${esc(TR(YK.id).trich)}</div></div>
    <div class="hang">${Object.entries(KQ_YK).map(([k,[ic,t]])=>`<button class="nut ${YK.kq===k?'chinh':''}" onclick="YK.nd=$('#yk-nd').value;YK.kq='${k}';veYKien()">${ic} ${t}</button>`).join('')}</div>
    <label class="nhan-o">Nội dung ý kiến ${YK.kq==='dy'?'(không bắt buộc)':'(bắt buộc)'}</label><textarea id="yk-nd" class="o-lon" rows="3">${esc(YK.nd||nd)}</textarea>
    <div class="hang">${YK.files.map((f,i)=>`<span class="nhan den">📎 ${esc(f.ten)} <a onclick="YK.nd=$('#yk-nd').value;YK.files.splice(${i},1);veYKien()">✕</a></span>`).join('')}<label class="nut">📎 Đính kèm<input type="file" multiple class="an" onchange="YK.nd=$('#yk-nd').value;YK.files=YK.files.concat([...this.files].map(ganTep));veYKien()"></label></div>
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" onclick="guiYKien()">📤 Gửi ý kiến</button></div>`); }
function guiYKien(){ const nd=$('#yk-nd').value.trim().slice(0,1000); if(YK.kq!=='dy'&&!nd){ toast('Nhập nội dung ý kiến'); return; }
  const d=TR(YK.id), y=d.yKien.find(x=>x.org===YK.org); dongHopNho(); y.y={kq:YK.kq,nd,files:YK.files,u:S.me,at:bayGio()};
  ghiTTr(d,`${O(YK.org).name}: ${KQ_YK[YK.kq][1]}${nd?' – '+nd:''}`);
  const b=buocTr(d); if(b&&b.u) baoTin([b.u],'tr',`${O(YK.org).name} ${KQ_YK[YK.kq][1].toLowerCase()} tờ trình ${d.so}`+(thieuYK(d).length?'':' – đã đủ ý kiến phối hợp'),{k:'tr',id:d.id});
  lamMoiTTr(d.id); toast('Đã gửi ý kiến'); }
function nhacYK(id){ const d=TR(id); baoTin(thieuYK(d).map(y=>O(y.org).head),'tr',`${tenNg(S.me)} nhắc cho ý kiến tờ trình ${d.so}${d.hanYK?' – hạn '+ngayVN(d.hanYK):''}`,{k:'tr',id}); ghiTTr(d,'Nhắc phòng phối hợp'); lamMoiTTr(id); toast('Đã nhắc'); }

/* ---------- SOẠN ---------- */
let LR={};
function moLapTTr(id){ const cu=id?TR(id):null, me=toi(), dv=soToi();
  LR=cu?JSON.parse(JSON.stringify(cu)):{id:null,loai:'tgd',trich:'V/v ',noiDung:'',kinhPhi:null,khan:'thuong',org:me.org,dv,nguoiTao:S.me,nguoiKy:(kyTTrDS(dv,me.org)[0]||{}).id||O(dv).head,
    chuTri:null,phoiHop:[],qd:null,files:{toTrinh:[],kem:[]}};
  LR.phoiHop=LR.phoiHop||[]; if(LR.dv==='PT'&&!LR.qd) LR.qd={trich:'',files:[]}; veLapTTr(); }
function docLapTTr(){ const g=k=>$('#lr-'+k); if(g('trich')) LR.trich=g('trich').value; if(g('nd')) LR.noiDung=g('nd').value; if(g('kp')) LR.kinhPhi=docSo(g('kp').value); if(g('ky')) LR.nguoiKy=g('ky').value; if(g('ptgd')) LR.ptgd=g('ptgd').value; if(g('thayso')) LR.thaySo=g('thayso').value||null; if(g('qd')&&LR.qd) LR.qd.trich=g('qd').value; }
/* bản 119: chuỗi luồng tờ trình – hộp soạn (xem=false, chưa chọn phòng chủ trì thì hiện ô chờ) và đầu ngăn chi tiết (xem=true) */
const VAI_NGAN_TTR = {nd:'Người soạn', ld:'LĐ đơn vị ký', tp:'Trưởng phòng ký', tm:'Chủ trì xem xét', tgd:'TGĐ duyệt', ct:'Chủ tịch duyệt', vt:'Cấp số, ban hành'};
/* bản 304 (anh 19/12/2026 "sao ra chữ này"): bước tự thêm trong luồng (vai 'th') hiện đúng việc đã chọn – Góp ý / Ký nháy / Ký / Thẩm định / Duyệt, không hiện mã 'th' */
const nhanNganTTr = b => laPhoTr(b)?'Phó TGĐ duyệt':b.vai==='th'?(KIEU_VB[b.kieu]||KIEU_VB.gy)[1]:VAI_NGAN_TTR[b.vai]||'Xử lý';
function chuoiLuongTTr(d,xem){ const st=d.status, l=xem&&st!=='nhap'&&(d.luong||[]).length?d.luong:luongTTr(d);
  const ds=l.map((b,i)=>{ const xong=xem&&!!b.ky, dang=xem&&st==='trinh'&&i===d.buoc;
    return {c:xong?'xong':dang?'dang':'', so:xong?'✓':dang?'⏳':i+1, ten:b.vai==='vt'?'Văn thư Cty':b.vai==='tm'?tenNgan(O(b.org)).replace(/^Phòng /,'P. '):tenLB(b.u), vai:nhanNganTTr(b),
      title:tenBuocDai(b)+' – '+(b.vai==='tm'?'chủ trì xem xét ('+((U(b.u)||{}).name||'')+')':b.vai==='th'?nhanNganTTr(b)+(b.ten?' – '+b.ten:''):vaiTr(b))+(xong?' · xong '+gioVN(b.ky.at):dang?' · đang xử lý':'')}; });
  if(!xem&&d.dv!=='PT'&&!O(d.chuTri)){ const k=ds.findIndex((x,i)=>l[i].vai==='ld'); ds.splice(k+1,0,{c:'thieu', so:'?', ten:'Phòng chủ trì', vai:'chọn bên dưới', title:'Chọn phòng tham mưu chủ trì xem xét'}); ds.forEach((x,i)=>{ if(!x.c) x.so=i+1; }); }
  return chuoiLB(ds, xem ? (st==='tralai'&&d.traLai?`đang trả lại – <b>${esc(tenNg(d.traLai.u))}</b>`:'') : 'cấp nào cũng trả lại được'); }
function veLapTTr(){ const pt=LR.dv==='PT', pdf=pdfTen(LR.files.toTrinh), phCo=(LR.phoiHop||[]).length;
  const chip=(ds,i,xoa)=>`<span class="nhan den">📎 ${esc(ds[i].ten)} <a onclick="docLapTTr();${xoa}.splice(${i},1);veLapTTr()" title="Bỏ tệp">✕</a></span>`;
  moHop(`<div class="dau"><h2 style="margin:0">${LR.id?'Sửa':'Soạn'} tờ trình – ${esc(tenTr(LR))}</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than lt-gon">
    <div class="lt-luong">${chuoiLuongTTr(LR)}</div>
    <div class="lt-khoi"><div class="lt-dau">Thông tin tờ trình</div>
    <div class="hang">${Object.entries(LOAI_TR).filter(([k])=>k!=='pt'||dsPhoTGD().length).map(([k,[ic,t]])=>`<button class="nut ${LR.loai===k?'chinh':''}" onclick="docLapTTr();LR.loai='${k}';${k==='pt'?`if(!dsPhoTGD().some(u=>u.id===LR.ptgd)) LR.ptgd=(dsPhoTGD()[0]||{}).id||null;`:''}veLapTTr()">${ic} ${t}</button>`).join('')}</div>
    ${LR.loai==='pt'?`<label class="nhan-o" for="lr-ptgd">Phó Tổng giám đốc duyệt <span class="bb">*</span></label><select id="lr-ptgd" class="o-nhap" onchange="docLapTTr();veLapTTr()">${dsPhoTGD().map(u=>`<option value="${u.id}" ${LR.ptgd===u.id?'selected':''}>${esc(u.name)} – ${esc(u.title)}</option>`).join('')}</select>`:''}
    ${(()=>{ const g=soGiuTTr(LR.dv,LR.id); if(!g.length) return ''; return `<label class="nhan-o" for="lr-thayso">Thay thế số của tờ trình đã huỷ (giữ số)</label><select id="lr-thayso" class="o-nhap" onchange="docLapTTr()"><option value="">Không – cấp số mới</option>${g.map(x=>`<option value="${x.id}" ${LR.thaySo===x.id?'selected':''}>Thay thế số ${esc(x.so)} – ${esc(x.trich)}</option>`).join('')}</select>`; })()}
    <label class="nhan-o" for="lr-trich">Trích yếu <span class="bb">*</span></label><input id="lr-trich" class="o-nhap" value="${esc(LR.trich)}" placeholder="V/v đầu tư máy CNC 5 trục cho phân xưởng tinh chế">
    <div class="luoi luoi-2 lt-2"><div><label class="nhan-o" for="lr-kp">Kinh phí (đ, nếu có)</label><input id="lr-kp" class="o-nhap" inputmode="decimal" value="${LR.kinhPhi?so(LR.kinhPhi):''}" placeholder="VD: 1.250.000.000"></div>
      <div><label class="nhan-o">Mức độ</label><div class="hang">${[['thuong','Thường'],['khan','Khẩn']].map(([k,t])=>`<button class="nut ${LR.khan===k?'chinh':''}" onclick="docLapTTr();LR.khan='${k}';veLapTTr()">${t}</button>`).join('')}</div></div></div>
    <label class="nhan-o" for="lr-ky">${pt?'Trưởng phòng ký':'Lãnh đạo đơn vị ký'}</label><select id="lr-ky" class="o-nhap" onchange="docLapTTr();veLapTTr()">${kyTTrDS(LR.dv,LR.org).map(u=>`<option value="${u.id}" ${LR.nguoiKy===u.id?'selected':''}>${esc(u.name)} – ${esc(u.title)}</option>`).join('')}</select>
    ${pt?'':`<label class="nhan-o">Phòng tham mưu chủ trì <span class="bb">*</span></label>
      <div class="tk-vai-chon">${phongThamMuu().map(o=>`<label class="${LR.chuTri===o.id?'':'mo'}"><input type="radio" name="lr-ct" ${LR.chuTri===o.id?'checked':''} onchange="docLapTTr();LR.chuTri='${o.id}';LR.phoiHop=LR.phoiHop.filter(x=>x!=='${o.id}');veLapTTr()"> <b>${esc(o.name)}</b><span>${esc(tenDauDV(o.head))}${GOI_Y_PHONG[o.id]?' · '+esc(GOI_Y_PHONG[o.id]):''}</span></label>`).join('')}</div>
      <details class="lt-them" ${phCo?'open':''}><summary>＋ Phòng phối hợp cho ý kiến <span class="lb-ghi">(${phCo?phCo+' phòng':'nếu cần'})</span></summary>
      <div class="hang">${phongThamMuu().filter(o=>o.id!==LR.chuTri).map(o=>`<label class="nut"><input type="checkbox" ${LR.phoiHop.includes(o.id)?'checked':''} onchange="docLapTTr();LR.phoiHop=this.checked?LR.phoiHop.concat(['${o.id}']):LR.phoiHop.filter(x=>x!=='${o.id}');veLapTTr()"> ${esc(o.name.replace(/^Phòng /,''))}</label>`).join('')}</div></details>`}
    <details class="lt-them" ${(LR.noiDung||'').trim()?'open':''}><summary>＋ Diễn giải cho người duyệt <span class="lb-ghi">(không bắt buộc)</span></summary><textarea id="lr-nd" class="o-nhap" rows="4" placeholder="Lý do, phương án, đề xuất – tóm tắt để người duyệt đọc nhanh">${esc(LR.noiDung)}</textarea></details>
    </div>
    <div class="lt-khoi"><div class="lt-dau">Hồ sơ đính kèm</div>
    <div class="lt-dong"><div class="lt-ten"><b>File tờ trình (PDF) <span class="bb">*</span></b><span>${pdf?'✅ Mọi người ký thẳng lên file này':'Tải mẫu → hoàn chỉnh trong Word → Lưu thành PDF → tải lên'}</span></div>
      <div class="hang">${(LR.files.toTrinh||[]).map((f,i)=>chip(LR.files.toTrinh,i,'LR.files.toTrinh')).join('')}<button class="nut" onclick="docLapTTr();taiMauTTr()" title="Tải mẫu tờ trình (Word, đã điền sẵn)">⬇ Mẫu tờ trình</button><label class="nut ${pdf?'':'chinh'}">📎 Chọn PDF<input type="file" multiple accept="application/pdf,.pdf" class="an" onchange="docLapTTr();LR.files.toTrinh=LR.files.toTrinh.concat(locPdf(this.files));veLapTTr()"></label></div></div>
    ${pt?`<div class="lt-dong"><div class="lt-ten"><b>Dự thảo quyết định</b><span>Trích yếu QĐ – để trống thì lấy “V/v phê duyệt …”</span></div>
      <input id="lr-qd" class="o-nhap" value="${esc(LR.qd.trich)}" placeholder="V/v phê duyệt …" style="margin-bottom:6px">
      <div class="hang">${(LR.qd.files||[]).map((f,i)=>chip(LR.qd.files,i,'LR.qd.files')).join('')}<label class="nut">📎 File dự thảo QĐ<input type="file" multiple class="an" onchange="docLapTTr();LR.qd.files=(LR.qd.files||[]).concat([...this.files].map(ganTep));veLapTTr()"></label></div></div>`:''}
    <div class="lt-dong"><div class="lt-ten"><b>Hồ sơ kèm</b><span>Phương án, báo giá, biên bản…</span></div>
      <div class="hang">${(LR.files.kem||[]).map((f,i)=>chip(LR.files.kem,i,'LR.files.kem')).join('')}<label class="nut">📎 Chọn tệp<input type="file" multiple class="an" onchange="docLapTTr();LR.files.kem=LR.files.kem.concat([...this.files].map(ganTep));veLapTTr()"></label></div></div>
    </div></div>
    <div class="chan"><button class="nut to" onclick="luuLapTTr(false)">Lưu nháp</button><button class="nut chinh to" onclick="luuLapTTr(true)">${LR.nguoiKy===S.me?'✍️ Ký & trình':'📨 Trình ký'}</button></div>`); UI.tuLuu=tuLuuTTr; setTimeout(cuonLuongTT,60); }
function luuLapTTr(trinh){ docLapTTr(); LR.trich=(LR.trich||'').trim().slice(0,220); LR.noiDung=(LR.noiDung||'').trim().slice(0,2000);
  if(LR.trich.replace(/^V\/v\s*/i,'').length<3){ toast('Nhập trích yếu'); return; }
  if(trinh&&!pdfTen(LR.files.toTrinh)){ toast('Tải file PDF tờ trình (Word: Lưu thành PDF)'); return; } if(trinh&&LR.dv!=='PT'&&!LR.chuTri){ toast('Chọn phòng tham mưu chủ trì'); return; }
  if(LR.loai==='pt'&&!dsPhoTGD().some(u=>u.id===LR.ptgd)){ toast('Chọn Phó Tổng giám đốc duyệt'); return; } if(LR.loai!=='pt') LR.ptgd=null;
  if(LR.qd){ LR.qd.trich=(LR.qd.trich||'').trim().slice(0,220)||`V/v phê duyệt ${LR.trich.replace(/^V\/v\s*/i,'')}`.slice(0,220); LR.qd.u=LR.qd.u||S.me; LR.qd.at=bayGio(); }
  UI.tuLuu=null; let d=LR.id?TR(LR.id):null;
  if(!d){ d=Object.assign({},LR,{id:uid('tr'),so:'',status:'nhap',luong:[],buoc:0,log:[],taoLuc:bayGio()}); d.files.daKy=[]; S.ttr=S.ttr||[]; S.ttr.push(d); ghiTTr(d,'Soạn tờ trình'); }
  else { Object.assign(d,LR,{log:d.log}); if(d.status==='tralai') d.status='nhap'; ghiTTr(d,'Sửa tờ trình'); }
  dongHop(); UI.trSo=laVPTr()?'PT':d.dv; luu(); if(location.hash!=='#totrinh') location.hash='#totrinh'; else ve();
  if(trinh){ setTimeout(()=>trinhTTr(d.id),60); return; } UI.trLoc='nhap'; toast('Đã lưu nháp'); setTimeout(()=>moTTr(d.id),60); }
/* bản 82: tự lưu nháp tờ trình đang soạn */
function tuLuuTTr(){ if(!$('#lr-trich')||!LR) return false; docLapTTr(); const f=LR.files||{};
  if(!(((LR.trich||'').replace(/^V\/v\s*/i,'').trim())||(LR.noiDung||'').trim()||LR.kinhPhi||(f.toTrinh||[]).length||(f.kem||[]).length)) return false;
  let d=LR.id?TR(LR.id):null; if(d&&!['nhap','tralai'].includes(d.status)) return false;
  const ban=JSON.parse(JSON.stringify(LR));
  if(!d){ d=Object.assign(ban,{id:uid('tr'),so:'',status:'nhap',luong:[],buoc:0,log:[],taoLuc:bayGio()}); d.files.daKy=d.files.daKy||[]; S.ttr=S.ttr||[]; S.ttr.push(d); LR.id=d.id; ghiTTr(d,'Tự lưu nháp'); }
  else { const log=d.log, st=d.status, so=d.so; Object.assign(d,ban,{log,status:st,so}); d.capNhat=bayGio(); }
  d.tuLuu=bayGio(); luu(); return true; }

/* ---------- di trú ---------- */
/* phòng tham mưu đủ 5 phòng + Chủ tịch HĐQT (chỉ thêm cái chưa có) */
function chuanBiTCTTr(){ const t=bayGio();
  const kh=O('CQ-KH'); if(kh&&kh.name==='Phòng Kế hoạch – Đầu tư (Ban KPI)') kh.name='Phòng Kế hoạch – Kinh doanh (Ban KPI)';
  const themU=(id,name,title,org,role,ma,tk)=>{ if(!U(id)) S.users.push({id,name,title,org,role,ma,tk,dt:'',email:tk+'@mau.vanphongso.test',trangThai:'hoatdong',vai:[],taoLuc:t,mkMacDinh:true}); };
  if(O('CQ')){
    if(!O('CQ-HCNS')){ S.org.push({id:'CQ-HCNS',name:'Phòng Hành chính – Nhân sự',loai:'Phòng',parent:'CQ',head:'u22'}); themU('u22','Đặng Thị Hồng Nhung','Trưởng phòng HC-NS','CQ-HCNS','tp','PT1022','nhung.dth'); }
    if(!O('CQ-DTPT')){ S.org.push({id:'CQ-DTPT',name:'Phòng Đầu tư – Phát triển',loai:'Phòng',parent:'CQ',head:'u23'}); themU('u23','Vũ Minh Quân','Trưởng phòng ĐT-PT','CQ-DTPT','tp','PT1023','quan.vm'); } }
  if(!S.ttrChuTich&&O('PT')){ themU('u24','Trương Minh Đức','Chủ tịch HĐQT','PT','gd','PT1024','duc.tm'); S.ttrChuTich='u24'; } }
const MAU_TR = ten=>({ten,co:61240,loai:'application/pdf',url:null});
const MAU_DOCX = ten=>({ten,co:28400,loai:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',url:null});
function taoTrMau(x,buoc){ if(TR(x.id)||![x.nguoiTao,x.nguoiKy].every(U)) return; const at=n=>new Date(Date.now()-n*3600e3).toISOString();
  x.files=Object.assign({toTrinh:[],kem:[],daKy:[]},x.files); x.luong=luongTTr(x); x.buoc=Math.min(buoc,x.luong.length);
  x.luong.forEach((b,i)=>{ if(i<x.buoc) b.ky={at:at(40-i*6),anh:null,yk:b.vai==='tm'?'Phương án phù hợp, đề nghị phê duyệt':''}; });
  x.status=x.buoc>=x.luong.length?'duyet':'trinh'; x.capNhat=at(Math.max(1,40-x.buoc*6)); S.ttr.push(x); }
function diTruTTr(){ S.ttr=S.ttr||[]; chuanBiTCTTr(); const at=n=>new Date(Date.now()-n*3600e3).toISOString(), ng=n=>ngayCong(homNay(),n);
  if(O('XNTL')&&U('u7')&&O('CQ-DTPT')) taoTrMau({id:'tr1',loai:'tgd',dv:'XNTL',org:'XNTL-KD',nguoiTao:'u7',nguoiKy:'u6',so:`${soMoi('XNTL','ttr')}/TTr-XNTL`,soDen:soMoi('PT','den'),denLuc:at(28),
    trich:'V/v đầu tư máy CNC 5 trục cho phân xưởng tinh chế',noiDung:'Năng lực máy CNC hiện có đáp ứng 70% đơn hàng ghế xuất khẩu 2027.\nĐề xuất đầu tư 01 máy CNC 5 trục, hoàn vốn dự kiến 3,2 năm.\nNguồn vốn: vay trung hạn 70%, vốn tự có 30%.',kinhPhi:4200000000,khan:'thuong',
    chuTri:'CQ-DTPT',phoiHop:['CQ-KH','CQ-TCKT'],hanYK:ng(1),yKien:[{org:'CQ-KH',y:{kq:'dk',nd:'Đồng ý về chủ trương. Đề nghị bổ sung so sánh 2 nhà cung cấp và phương án công suất khi đơn hàng giảm 20%.',files:[],u:'u2',at:at(10)}},{org:'CQ-TCKT',y:null}],
    files:{toTrinh:[MAU_TR('ToTrinh_DauTu_CNC5truc.pdf')],kem:[MAU_TR('PhuongAn_HieuQua_CNC.pdf'),MAU_TR('BaoGia_NCC_A.pdf')]},
    log:[{u:'u7',t:'Soạn tờ trình',at:at(34)},{u:'u7',t:'Trình Hồ Văn Nam ký',at:at(33)},{u:'u6',t:'Ký tờ trình – chuyển Phòng Đầu tư – Phát triển',at:at(28)},{u:'u2',t:'Phòng Kế hoạch – Kinh doanh (Ban KPI): Đồng ý có điều kiện',at:at(10)}]},2);
  if(O('DBD')&&U('u14')&&O('CQ-DTPT')) taoTrMau({id:'tr2',loai:'tgd',dv:'DBD',org:'DBD-KT',nguoiTao:'u14',nguoiKy:'u13',so:`${soMoi('DBD','ttr')}/TTr-DBD`,soDen:soMoi('PT','den'),denLuc:at(30),
    trich:'V/v sửa chữa lớn lò sấy đá số 1',noiDung:'Lò sấy số 1 xuống cấp, tiêu hao điện tăng 18%.\nĐề xuất sửa chữa lớn trong tháng 01/2027.',kinhPhi:860000000,khan:'khan',chuTri:'CQ-DTPT',phoiHop:['CQ-TCKT'],
    yKien:[{org:'CQ-TCKT',y:{kq:'dy',nd:'Đồng ý, bố trí từ nguồn sửa chữa lớn 2027.',files:[],u:'u15',at:at(12)}}],qd:{trich:'V/v phê duyệt sửa chữa lớn lò sấy đá số 1 – NM Đá Bình Định',files:[MAU_DOCX('DuThao_QD_SuaLoSay1.docx')],u:'u23',at:at(6)},
    files:{toTrinh:[MAU_TR('ToTrinh_SuaLoSay1.pdf')],kem:[MAU_TR('BienBan_KiemTra_LoSay.pdf')]},
    log:[{u:'u14',t:'Soạn tờ trình',at:at(36)},{u:'u13',t:'Ký tờ trình – chuyển Phòng Đầu tư – Phát triển',at:at(30)},{u:'u15',t:'Phòng Tài chính – Kế toán: Đồng ý',at:at(12)},{u:'u23',t:'Phòng Đầu tư – Phát triển đồng ý – lập dự thảo QĐ, trình Lê Quang Huy',at:at(6)}]},3);
  if(O('CQ-DTPT')&&U('u23')&&chuTich()) taoTrMau({id:'tr4',loai:'ct',dv:'PT',org:'CQ-DTPT',nguoiTao:'u23',nguoiKy:'u23',so:`${soMoi('PT','ttr')}/TTr-DTPT`,
    trich:'V/v chủ trương đầu tư nhà máy chế biến gỗ mới tại Kon Tum (mẫu)',noiDung:'Mở rộng công suất ngành gỗ thêm 30% cho giai đoạn 2027–2030.\nĐề xuất chủ trương đầu tư, giao Phòng ĐT-PT lập dự án khả thi.',kinhPhi:120000000000,khan:'thuong',
    qd:{trich:'V/v phê duyệt chủ trương đầu tư nhà máy chế biến gỗ Kon Tum',files:[MAU_DOCX('DuThao_QD_ChuTruong_KonTum.docx')],u:'u23',at:at(5)},
    files:{toTrinh:[MAU_TR('ToTrinh_ChuTruong_KonTum.pdf')],kem:[MAU_TR('BaoCao_NghienCuu_SoBo.pdf')]},log:[{u:'u23',t:'Soạn và ký tờ trình – chuyển Lê Quang Huy',at:at(5)}]},1);
  [['tr1','u23','Phòng bạn chủ trì xem xét tờ trình đầu tư máy CNC 5 trục (XNTL)'],['tr2','u1','Ký duyệt quyết định sửa chữa lớn lò sấy đá số 1 (NM Đá Bình Định)'],['tr4','u1','Duyệt tờ trình chủ trương đầu tư nhà máy Kon Tum, chuyển Chủ tịch']]
    .forEach(([id,u,t])=>{ if(TR(id)&&U(u)&&!S.tb.some(x=>x.id==='tb-'+id+'-39')) S.tb.push({id:'tb-'+id+'-39',u,loai:'tr',t,di:{k:'tr',id},at:TR(id).capNhat,doc:false,bao:true}); }); }
/* cờ S.ttV2: tờ trình bản 37–38 (văn thư chuyển) → luồng bản 39; thêm mẫu chưa có */
function diTruTTr2(){ S.ttr=S.ttr||[]; chuanBiTCTTr();
  S.ttr.forEach(d=>{ if(d.luong&&d.luong.length) return; try{
    d.loai=d.loai||'tgd'; const pt=d.dv==='PT';
    if(!pt){ d.chuTri=d.chuTri||(['tr1','tr2'].includes(d.id)&&O('CQ-DTPT')?'CQ-DTPT':'CQ-KH'); if(!O(d.chuTri)) d.chuTri=(phongThamMuu()[0]||{}).id; d.phoiHop=(d.yKien||[]).map(y=>y.org).filter(o=>o!==d.chuTri&&O(o)); if(d.id==='tr2'&&!d.phoiHop.length) d.phoiHop=['CQ-TCKT']; }
    d.luong=luongTTr(d); const idx=v=>d.luong.findIndex(b=>b.vai===v), kyDV=d.kyDV||{};
    const kyTruoc=n=>d.luong.forEach((b,i)=>{ if(i<n&&!b.ky) b.ky={at:kyDV.at||d.capNhat||bayGio(),anh:['ld','tp'].includes(b.vai)?kyDV.anh||null:null,yk:''}; });
    const st=d.status; d.buoc=0;
    if(st==='choky'){ d.status='trinh'; d.buoc=Math.max(0,idx(pt?'tp':'ld')); }
    else if(['dagui','thamdinh','chopheduyet','bosung'].includes(st)){ d.status='trinh'; d.buoc=Math.max(0,pt?idx('tgd'):idx('tm'));
      if(!pt){ const cu=d.yKien||[]; d.yKien=d.phoiHop.map(org=>cu.find(y=>y.org===org)||{org,y:null}); d.hanYK=d.hanYK||ngayCong(homNay(),3); } }
    else if(st==='duyet') d.buoc=d.luong.length;
    else if(st==='khongduyet'){ d.status='tralai'; d.traLai={u:(d.pheDuyet||{}).u||d.nguoiKy,ly:(d.pheDuyet||{}).nd||'Không phê duyệt',at:bayGio(),den:0}; }
    else if(!['nhap','tralai','huy'].includes(st)) d.status='nhap';
    kyTruoc(d.buoc); delete d.nguoiDuyet;
    (d.log=d.log||[]).push({u:d.nguoiTao,t:'Chuyển sang luồng tờ trình mới (bản 39): không qua văn thư, phòng tham mưu chủ trì xem xét',at:bayGio()});
  }catch(e){ console.warn('diTruTTr2',d.id,e); } });
  diTruTTr(); }

/* bản 41: tờ trình đang ở bước nào */
const NHAN_GD_TR = {th:'Góp ý', ld:'Lãnh đạo ĐV ký', tp:'Trưởng phòng ký', tm:'Phòng tham mưu', tgd:'TGĐ', ct:'Chủ tịch', vt:'Văn thư cấp số'};
function gdTTr(d){ if(d.status==='huy') return null; const L=(d.luong&&d.luong.length?d.luong:luongTTr(d)).filter(b=>b.vai!=='nd');
  const buoc=['Soạn',...L.map(b=>b.vai==='tm'&&O(b.org)?O(b.org).name.replace(/^Phòng /,'P. ').replace(/ \(Ban KPI\)/,''):b.vai==='th'&&typeof KIEU_VB!=='undefined'?(KIEU_VB[b.kieu]||[,'Góp ý'])[1]:laPhoTr(b)?'Phó TGĐ':NHAN_GD_TR[b.vai]||b.vai)];
  if(d.status==='duyet') return {buoc,i:buoc.length};
  if(d.status!=='trinh') return {buoc,i:0,ghi:d.status==='tralai'?'bị trả lại – người soạn sửa':'bản nháp',do:d.status==='tralai'};
  const b=d.luong[d.buoc]; if(!b||b.vai==='nd') return {buoc,i:0,ghi:'chờ người soạn trình'};
  const qh=b.vai==='tm'&&d.hanYK&&d.hanYK<homNay(), tl=d.traLai&&d.traLai.den===d.buoc;
  return {buoc,i:1+L.indexOf(b),ghi:(b.vai==='vt'?'chờ văn thư cấp số, ban hành':'chờ '+tenBuocDai(b))+(b.vai==='tm'&&(d.yKien||[]).length?` · ý kiến ${d.yKien.length-thieuYK(d).length}/${d.yKien.length}`:'')+(tl?' · bị trả lại':'')+(qh?' · quá hạn ý kiến':''),do:!!(qh||tl)}; }
function khoaTr(d){ if(d.status==='duyet') return 'xong'; if(d.status==='huy') return null; if(d.status!=='trinh') return 'soan';
  const v=(d.luong[d.buoc]||{}).vai; return v==='nd'?'soan':v==='ld'||v==='tp'?'ky':v; }
