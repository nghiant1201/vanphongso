/* ===== CÔNG VĂN =====
   Nội bộ: Soạn → Trình ký → Lãnh đạo ký → Văn thư nhập số, đóng số vào PDF, phát hành (bản 41) → Đơn vị nhận đọc → Lãnh đạo đơn vị giao xử lý
           → Người xử lý soạn phản hồi → Lãnh đạo đơn vị duyệt → Phản hồi về Công ty → Công ty theo dõi / yêu cầu bổ sung.
   Bên ngoài – Đến: Văn thư vào sổ → Lãnh đạo bút phê (chủ trì + hạn) → Chủ trì xử lý (có thể soạn CV trả lời) → Xong.
   Bên ngoài – Đi: Soạn → Trình ký → Lãnh đạo ký → Văn thư cấp số (đóng số vào PDF) → Văn thư gửi.
   Sổ chưa có văn thư ⇒ người ký tự cấp số (khỏi kẹt).
   SỔ (04/12/2026): mỗi đơn vị phát hành (Tổng công ty PT + từng đơn vị thành viên) có sổ đi / sổ đến riêng (S.soDV).
   Nội bộ cũng chia Đến / Đi theo sổ đang xem: 1 bản lưu duy nhất – CV đi của Tổng công ty là CV đến của đơn vị nhận,
   tự vào sổ đến của đơn vị nhận (c.soDen = {sổ: số đến}). Văn thư chỉ quản sổ đơn vị mình; BGĐ / quản trị chọn xem sổ đơn vị khác.
   Đơn vị trả lời bằng công văn chính thức (c.traLoi) → CV đi của đơn vị, CV đến của Tổng công ty, liên kết 2 chiều. */
const LOAI_CV = {CV:'Công văn', TB:'Thông báo', 'QĐ':'Quyết định', KH:'Kế hoạch', BC:'Báo cáo', TTr:'Tờ trình', GM:'Giấy mời'};
const KHAN = {thuong:'Thường', khan:'Khẩn', hoatoc:'Hoả tốc'};
const BUOC_CV = {chuadoc:'Chưa đọc', dadoc:'Đã đọc', dangxl:'Đang xử lý', choduyet:'Chờ duyệt phản hồi', daphanhoi:'Đã phản hồi'};
const CVv = id => S.cv.find(c=>c.id===id);
const bayGio = () => new Date().toISOString();
const ngayCong = (d,n) => { const x=new Date((d||homNay())+'T12:00:00'); x.setDate(x.getDate()+n); return x.toISOString().slice(0,10); };
const laVT = u => coQuyen(u,'cvVanThu');
const lanhDaoDS = () => S.users.filter(u=>['tgd','gd'].includes(u.role));
function donViPhatHanh(id){ let o=O(id); while(o && !['Công ty mẹ','Đơn vị'].includes(o.loai)) o=O(o.parent); return o||O('PT'); }
const soCua = id => donViPhatHanh(id).id;                    /* sổ (đơn vị phát hành) của 1 tổ chức */
const soToi = (u=S.me) => soCua((U(u)||{}).org);
const dsSo = () => S.org.filter(o=>['Công ty mẹ','Đơn vị'].includes(o.loai));
const xemMoiSo = (u=S.me) => laQuanTri(U(u)) || (typeof laBGDCty==='function' && laBGDCty(u));
const laVTSo = (u,so) => laVT(u) && soToi(u)===so;              /* văn thư của đúng sổ đó */
/* bản 41: sổ đi đánh số lại từ 1 mỗi năm (NĐ30, tắt được ở ⚙️ Quy tắc số) */
const soLaiNam = () => S.soLaiNam!==false;
function chotNamSo(x,k){ if(k!=='di'||!soLaiNam()) return; const y=new Date().getFullYear(); if(x.namDi&&x.namDi!==y) x.di=0; x.namDi=y; }
function soMoi(so,k){ S.soDV=S.soDV||{}; const x=S.soDV[so]=S.soDV[so]||{di:0,den:0}; chotNamSo(x,k); x[k]=(x[k]||0)+1; if(so==='PT'&&S.soCV) S.soCV[k]=x[k]; return x[k]; }
const soKe = (so,k) => { const x=((S.soDV||{})[so]||{}); return (k==='di'&&soLaiNam()&&x.namDi&&x.namDi!==new Date().getFullYear()?0:(x[k]||0))+1; };
const soNhanCV = c => [...new Set((c.nhan||[]).map(soCua))];
const laDiCua = (c,so) => c.kind!=='den' && soCua(c.tuOrg)===so;
function laDenCua(c,so){ if(c.kind==='den') return (c.soDV||'PT')===so;
  if(c.kind!=='noibo'||c.status!=='phathanh'||!c.nhan.some(o=>soCua(o)===so)) return false;
  if(soCua(c.tuOrg)!==so) return true;
  return c.nhan.some(o=>soCua(o)===so&&cayDuoi(o).includes((U(S.me)||{}).org)); }   /* gửi trong cùng 1 đơn vị: phòng nhận thấy ở Đến */
function lanhDaoSo(so){ const ds=S.users.filter(u=>u.trangThai!=='khoa'&&((['tgd','gd'].includes(u.role)&&soCua(u.org)===so)||kiemNhiem(u.id).some(k=>k.vai!=='phutrach'&&soCua(k.o.id)===so&&k.o.id===so))); return ds.length?ds:[U(O(so).head)].filter(Boolean); }
/* bản 41: ký hiệu số theo quy tắc từng loại văn bản (S.kyHieuCV, sửa ở ⚙️ Quy tắc số). Mặc định {so}/{loai}{dv} ⇒ 534/CVPT, 12/TBPT */
const KH_MAC_DINH = '{so}/{loai}{dv}';
const mauSo = loai => ((S.kyHieuCV||{})[loai]) || KH_MAC_DINH;
function apMauSo(mau,n,loai,dvId,phong){ return String(mau).replace(/\{so\}/g,n).replace(/\{loai\}/g,loai||'CV').replace(/\{dv\}/g,dvId).replace(/\{phong\}/g,phong).replace(/\{nam\}/g,new Date().getFullYear()); }
function maSo(c,n){ const dv=donViPhatHanh(c.tuOrg), tu=O(c.tuOrg)||dv; const phong=tu.id===dv.id?'VP':tu.id.split('-').pop(); return apMauSo(mauSo(c.loai),n,c.loai,dv.id,phong); }
function capSo(c){ return maSo(c, soMoi(soCua(c.tuOrg),'di')); }
const coVTSo = so => S.users.some(u=>u.trangThai!=='khoa'&&laVTSo(u.id,so));
/* bản 142 (UAT CV 04): chỉ VĂN THƯ của sổ cấp số; sổ chưa có văn thư thì người ký tự cấp. Bỏ laQuanTri – quyền 'xem tất cả' có cả Ban Giám đốc nên TGĐ thấy nút Cấp số */
const nguoiCapSo = (c,u=S.me) => { const so=soCua(c.tuOrg); return laVTSo(u,so)||(!coVTSo(so)&&u===c.nguoiKy); };
/* bản 143: LUẬT MÁY CHỦ (gọi qua loiTaoMuc) – ẩn nút chưa phải bảo mật.
   1) văn bản đang chờ cấp số: chỉ người cấp số (văn thư sổ / người ký khi sổ chưa có văn thư) được cấp số – phát hành hay trả lại;
   2) chuyển từ nháp sang trình ký / ký: phải có tệp PDF (trừ văn bản đến vào sổ, quyết định sinh từ tờ trình). */
/* bản 176 (anh duyệt 11/12/2026): tệp đính kèm – người không phải người soạn / người ký / văn thư / quản trị chỉ được THÊM tệp,
   không xoá, đổi tên hay thay tệp đã có (người ký nháy thêm *_nhay.pdf, người thẩm tra tờ trình thêm bản đã ký…). Máy chủ gọi qua loiTaoMuc. */
const khoaTepCV = f => f&&typeof f==='object' ? JSON.stringify([f.kho||null,f.ten||null,f.co||null,f.loai||null]) : JSON.stringify(f);
function loiChiThemTepCV(cu,moi){ cu=Array.isArray(cu)?cu:[]; moi=Array.isArray(moi)?moi:[]; const con=moi.slice();
  for(const f of cu){ const i=con.findIndex(g=>khoaTepCV(g)===khoaTepCV(f)); if(i<0) return `Bạn chỉ được thêm tệp – không xoá / thay tệp đã có (${(f&&f.ten)||'tệp'})`;
    if(f&&f.huy&&!con[i].huy) return 'Không được bỏ dấu huỷ của bản đã ký'; con.splice(i,1); }
  const cuKho=new Set(cu.map(f=>f&&f.kho).filter(Boolean));
  if(con.some(g=>!g||typeof g!=='object'||!g.kho||cuKho.has(g.kho))) return 'Tệp thêm vào không hợp lệ';
  return ''; }
const duocSuaTepCV = (c,u) => c.nguoiSoan===u||c.nguoiKy===u||(typeof nguoiCapSo==='function'&&nguoiCapSo(c,u))||laVTSo(u,soCua(c.tuOrg))||(c.kind==='den'&&laVT(u)&&thayCV(c,u))||laQuanTri(U(u))||(typeof laQTHT==='function'&&laQTHT(U(u)));
function loiGhiCV(v,vc,u){ if(!v||typeof v!=='object') return ''; const cu=vc&&typeof vc==='object'?vc:null;
  if(cu&&JSON.stringify(cu.files||[])!==JSON.stringify(v.files||[])&&!duocSuaTepCV(cu,u)){ const l=loiChiThemTepCV(cu.files,v.files); if(l) return l; }
  if(cu&&cu.status==='chocapso'&&v.status==='nhap'&&!cu.ttrId&&[cu.nguoiKy,cu.nguoiSoan].includes(u)) return '';
  if(cu&&cu.status==='chocapso'&&v.status==='trinh'&&!cu.ttrId&&cu.nguoiKy===u) return '';   /* bản 266: người ký huỷ chữ ký để ký lại */   /* bản 265: người ký / người soạn huỷ ký để sửa */
  if(cu&&cu.status==='chocapso'&&v.status!=='chocapso'&&!nguoiCapSo(cu,u)) return v.status==='nhap'?'Chỉ văn thư của sổ được trả lại văn bản đang chờ cấp số':'Chỉ văn thư của sổ được cấp số & phát hành';
  if(['trinh','chocapso'].includes(v.status)&&(!cu||cu.status==='nhap')&&v.kind!=='den'&&!v.ttrId&&!(v.files||[]).some(laPdf)) return 'Cần đính kèm bản dự thảo PDF trước khi trình ký';
  return ''; }
const coPdfKy = c => { const k=c.chuKyDat; return k&&k.pdfKy&&(c.files||[]).find(f=>f.ten===k.pdfKy&&f.kho); };
const thuTuCay = id => [id, ...con(id).flatMap(c=>thuTuCay(c.id))];
function capOrg(id){ let n=0,o=O(id); while(o&&o.parent){ n++; o=O(o.parent); } return n; }
function ghiCV(c,t){ c.log.push({u:S.me,t,at:bayGio()}); }
function lamMoiCV(id){ luu(); ve(); if(CVv(id)) moCV(id); }
const quaHanXL = (c,x) => x.noiBo ? (x.buoc==='dangxl'||x.buoc==='choduyet') && !!x.han && x.han<homNay() : c.canPH && x.buoc!=='daphanhoi' && c.hanPH && c.hanPH<homNay();
/* bản 173 (anh chốt 11/12/2026): công văn nội bộ đến KHÔNG yêu cầu phản hồi – lãnh đạo đơn vị vẫn giao được người xử lý + báo cáo NỘI BỘ (x.noiBo), không gửi về Công ty */
const NHAN_NB = {dangxl:'Đang xử lý', choduyet:'Chờ duyệt báo cáo', daphanhoi:'Đã xử lý xong'};
function benGui(c){ return laQuanTri(toi())||laVTSo(S.me,soCua(c.tuOrg))||[c.nguoiSoan,c.nguoiKy,c.chuTri].includes(S.me)||phamVi(S.me).includes(c.tuOrg); }
function dvLienQuan(c){ const pv=phamVi(S.me); return c.nhan.filter(o=>O(o).head===S.me||pv.includes(o)||((c.xl[o]||{}).giao||[]).includes(S.me)); }

/* ai được xem */
function thayCV(c,u=S.me){ const nd=U(u);
  if(c.status==='nhap') return c.nguoiSoan===u;
  if(laQuanTri(nd)) return true;
  if(laVT(nd.id)){ const so=soToi(u); if(laDiCua(c,so)&&c.status!=='nhap'||laDenCua(c,so)||c.kind==='noibo'&&c.status==='phathanh'&&soNhanCV(c).includes(so)) return true; }
  if([c.nguoiSoan,c.nguoiKy,c.chuTri,c.lanhDao].includes(u)) return true;
  if((c.luongTr||[]).some(b=>(b.ds||[]).includes(u))) return true;   /* bản 137: người trong luồng trước ký */
  const pv=phamVi(u);
  if(c.kind==='noibo'){ if(c.status!=='phathanh') return false; if(pv.includes(c.tuOrg)) return true;
    return c.nhan.some(o=>O(o).head===u||pv.includes(o)||((c.xl[o]||{}).giao||[]).includes(u)); }
  return !!(c.chuTri && pv.includes((U(c.chuTri)||{}).org)); }

/* việc công văn đang chờ một người */
function viecCV(u=S.me){ const r=[]; const nd=U(u);
  S.cv.forEach(c=>{
    const bLVB=typeof buocCV==='function'?buocCV(c):null;   /* bản 137: bước góp ý / ký nháy / thẩm định / biểu quyết trước ký */
    if(bLVB&&bLVB.ds.includes(u)&&!(bLVB.phieu||{})[u]) r.push({c,ten:'Chờ bạn '+KIEU_VB[bLVB.kieu][1].toLowerCase()});
    if(c.status==='trinh' && c.nguoiKy===u && c.kind!=='den' && !bLVB) r.push({c,ten:'Chờ bạn ký'});
    if(c.status==='chocapso' && (laVTSo(u,soCua(c.tuOrg))||(!coVTSo(soCua(c.tuOrg))&&c.nguoiKy===u))) r.push({c,ten:'Chờ cấp số'});
    if(c.kind==='noibo' && c.status==='phathanh') c.nhan.forEach(o=>{ const x=c.xl[o]||{buoc:'chuadoc'}, head=O(o).head===u;
      if(head && x.buoc==='chuadoc') r.push({c,o,ten:'Công văn mới đến'});
      else if(head && x.buoc==='dadoc' && c.canPH) r.push({c,o,ten:'Cần giao người phản hồi'});
      else if(head && x.buoc==='choduyet') r.push({c,o,ten:x.noiBo?'Duyệt báo cáo xử lý':'Duyệt phản hồi'});
      else if(x.buoc==='dangxl' && (x.giao||[]).includes(u)) r.push({c,o,ten:x.noiBo?'Xử lý công văn':x.traLai?'Bổ sung phản hồi':'Soạn phản hồi'}); });
    if(c.kind==='den' && c.status==='trinh' && c.lanhDao===u) r.push({c,ten:'Chờ bạn bút phê'});
    if(c.kind==='den' && c.status==='dagiao' && c.chuTri===u) r.push({c,ten:'Xử lý công văn đến'});
    if(c.kind==='di' && c.status==='phathanh' && !c.guiLuc && laVTSo(nd.id,soCua(c.tuOrg))) r.push({c,ten:'Chờ gửi đi'});
  }); return r; }

/* nhãn trạng thái: mỗi công văn 1 nhãn */
function nhanBuoc(c,o){ const x=c.xl[o]||{buoc:'chuadoc'};
  if(quaHanXL(c,x)) return `<span class="nhan do">Quá hạn ${soNgay(x.noiBo?x.han:c.hanPH,homNay())} ngày</span>`;
  if(x.noiBo&&NHAN_NB[x.buoc]) return `<span class="nhan ${x.buoc==='daphanhoi'?'xanh':'lam'}">${NHAN_NB[x.buoc]}</span>`;
  if(x.buoc==='dadoc') return c.canPH?'<span class="nhan den">Đã đọc, chưa giao</span>':'<span class="nhan xanh">Đã đọc</span>';
  return `<span class="nhan ${({chuadoc:'den',dangxl:'lam',choduyet:'lam',daphanhoi:'xanh'})[x.buoc]}">${BUOC_CV[x.buoc]}</span>`; }
function tomTatDV(c){ const n=c.nhan.length, xs=c.nhan.map(o=>c.xl[o]||{buoc:'chuadoc'});
  const doc=xs.filter(x=>x.buoc!=='chuadoc').length, ph=xs.filter(x=>x.buoc==='daphanhoi').length, qh=xs.filter(x=>quaHanXL(c,x)).length; return {n,doc,ph,qh}; }
function nhanCV(c){
  if(c.status==='nhap') return '<span class="nhan den">Nháp</span>';
  if(c.status==='trinh') return c.kind==='den'?'<span class="nhan lam">Chờ bút phê</span>':'<span class="nhan lam">Chờ ký</span>';
  if(c.status==='chocapso') return '<span class="nhan lam">Đã ký – chờ văn thư cấp số</span>';
  if(c.kind==='noibo'){ if(!benGui(c)){ const o=dvLienQuan(c)[0]; if(o) return nhanBuoc(c,o); }
    const t=tomTatDV(c); if(t.qh) return `<span class="nhan do">${t.qh} đơn vị quá hạn</span>`;
    const xong=c.canPH?t.ph:t.doc; return `<span class="nhan ${xong===t.n?'xanh':'lam'}">${c.canPH?'Phản hồi':'Đã đọc'} ${xong}/${t.n}</span>`; }
  if(c.kind==='den'){ if(c.status==='xong') return '<span class="nhan xanh">Xong</span>';
    return c.han&&c.han<homNay()?`<span class="nhan do">Quá hạn ${soNgay(c.han,homNay())} ngày</span>`:'<span class="nhan lam">Đang xử lý</span>'; }
  return c.guiLuc?'<span class="nhan xanh">Đã gửi</span>':'<span class="nhan lam">Chờ gửi</span>'; }
const laMoi = c => c.kind==='noibo' && c.status==='phathanh' && c.nhan.some(o=>O(o).head===S.me&&(c.xl[o]||{}).buoc==='chuadoc');
const soDangXem = () => UI.cvSo||soToi();
function soCV(c,so=soDangXem()){ if(c.kind==='den') return `Đến số ${c.soDen} · ${esc(c.soGoc)}`;
  const den=c.kind==='noibo'&&c.soDen&&c.soDen[so]; return (c.so?esc(c.so):'Chưa có số')+(den&&soCua(c.tuOrg)!==so?` · Đến số ${den}`:''); }
function dongCV(c){ const khan=c.khan!=='thuong'?`<span class="nhan do">${KHAN[c.khan]}</span> `:'';
  const so=soDangXem(), denNB=c.kind==='noibo'&&laDenCua(c,so)&&!(laDiCua(c,so)&&(UI.cvTimCa||UI.cvChieu!=='den'));
  const ben=c.kind==='den'?esc(c.noiGui):c.kind==='di'?'Gửi '+esc(c.noiNhan||''):denNB?`Từ ${esc(tenNgan(O(c.tuOrg)))}${O(c.tuOrg).loai==='Phòng'?' – '+esc(donViPhatHanh(c.tuOrg).name):''}`:`${esc(tenNgan(O(c.tuOrg)))} → ${c.nhan.length===1?esc(tenNgan(O(c.nhan[0]))):c.nhan.length+' nơi'}`;
  const ng=c.kind==='den'?ngayVN(c.ngayDen):(c.ngay?ngayVN(c.ngay):'');
  return `<div class="dong-viec dong-cv ${laMoi(c)?'moi':''}" onclick="moCV('${c.id}')"><span class="cv-ic">${c.kind==='den'||denNB?'📥':c.kind==='di'||c.kind==='noibo'?'📤':'📄'}</span>
    <div class="ten"><div class="t">${khan}${esc(c.trich)}</div><div class="phu">${UI.cvTimCa?`<span class="nhan">📒 ${mucCV(c,so)}</span> `:''}<b>${soCV(c)}</b>${ng?' · '+ng:''} · ${ben} ${nhanCV(c)} ${nhanHL(c)}${UI.cvTimCa&&(c.luu||{})[so]&&c.luu[so].noi?` · 📦 ${esc(c.luu[so].noi)}`:''}</div>${thanhGD(gdCV(c,so))}</div></div>`; }
/* bản 44: công văn thuộc mục nào của sổ + chuỗi để tìm (tên/trích yếu, số, nơi gửi/nhận, người soạn/ký, tên tệp, nơi lưu) */
function mucCV(c,so=soDangXem()){ const nb=c.kind==='noibo', den=c.kind==='den'||(nb&&laDenCua(c,so)&&!laDiCua(c,so)); return (nb?'Nội bộ':'Bên ngoài')+' – '+(den?'đến':'đi'); }
function chuTimCV(c,so){ const t=u=>(U(u)||{}).name||'', o=id=>id&&O(id)?O(id).name+' '+tenNgan(O(id)):'';
  return [c.trich,c.dienGiai,c.so,c.soGoc,c.kind==='den'&&c.soDen?'số đến '+c.soDen:'',c.soDen&&typeof c.soDen==='object'?Object.values(c.soDen).join(' '):'',c.noiGui,c.noiNhan,o(c.tuOrg),(c.nhan||[]).map(o).join(' '),
    t(c.nguoiSoan),t(c.nguoiKy),t(c.lanhDao),LOAI_CV[c.loai]||'',(c.files||[]).map(f=>f.ten).join(' '),Object.values(c.luu||{}).map(x=>x.noi).join(' ')].filter(Boolean).join(' '); }
/* bản 41: công văn đang ở giai đoạn nào (thanh trên từng dòng + lọc theo bước) */
function gdCV(c, so=soDangXem()){ const ten=u=>(U(u)||{}).name||'';
  if(c.kind==='den'){ const B=['Văn thư vào sổ','Lãnh đạo bút phê','Chủ trì xử lý','Trả lời / xong'];
    if(c.status==='xong') return {buoc:B,i:4};
    if(c.status==='trinh') return {buoc:B,i:1,ghi:'chờ '+ten(c.lanhDao)+' bút phê'};
    if(S.cv.some(x=>x.traLoi===c.id&&x.status!=='phathanh')) return {buoc:B,i:3,ghi:'đang soạn công văn trả lời'};
    return {buoc:B,i:2,ghi:'chờ '+ten(c.chuTri)+' xử lý'+(c.han?' – hạn '+ngayVN(c.han):''),do:!!(c.han&&c.han<homNay())}; }
  const dau=s=>s==='nhap'?0:s==='trinh'?1:2;
  if(c.kind==='di'){ const B=['Soạn','Trình ký','Văn thư cấp số','Văn thư gửi'];
    if(c.status==='phathanh') return c.guiLuc?{buoc:B,i:4}:{buoc:B,i:3,ghi:'chờ văn thư gửi tới '+(c.noiNhan||'')};
    const i=dau(c.status); return {buoc:B,i,ghi:['bản nháp','chờ '+ten(c.nguoiKy)+' ký','đã ký – chờ văn thư cấp số'][i]}; }
  if(laDenCua(c,so)&&!(laDiCua(c,so)&&UI.cvChieu!=='den')){ const o=dvLienQuan(c).find(x=>soCua(x)===so)||c.nhan.find(x=>soCua(x)===so)||c.nhan[0], x=(c.xl||{})[o]||{buoc:'chuadoc'}, ld=ten(O(o).head);
    if(!c.canPH&&x.noiBo){ const B=['Vào sổ đến','Lãnh đạo giao','Xử lý & báo cáo','Lãnh đạo duyệt'], qh=quaHanXL(c,x), han=x.han?' – hạn '+ngayVN(x.han):'';
      if(x.buoc==='dangxl') return {buoc:B,i:2,ghi:'chờ '+((x.giao||[]).map(ten).join(', ')||'người được giao')+' xử lý, báo cáo'+han,do:qh};
      if(x.buoc==='choduyet') return {buoc:B,i:3,ghi:'chờ '+ld+' duyệt báo cáo'+han,do:qh};
      return {buoc:B,i:4}; }
    if(!c.canPH){ const B=['Vào sổ đến','Lãnh đạo đọc']; return x.buoc==='chuadoc'?{buoc:B,i:1,ghi:'chờ '+ld+' đọc'}:{buoc:B,i:2}; }
    const B=['Vào sổ đến','Lãnh đạo đọc / giao','Xử lý & phản hồi','Lãnh đạo duyệt gửi lại'], qh=quaHanXL(c,x), han=c.hanPH?' – hạn '+ngayVN(c.hanPH):'';
    if(x.buoc==='chuadoc') return {buoc:B,i:1,ghi:'chờ '+ld+' đọc, giao người'+han,do:qh};
    if(x.buoc==='dadoc') return {buoc:B,i:1,ghi:'đã đọc, chờ '+ld+' giao người'+han,do:qh};
    if(x.buoc==='dangxl') return {buoc:B,i:2,ghi:(x.traLai?'↩ '+(x.traLai.u===O(o).head?'bị trả lại':'Công ty yêu cầu bổ sung')+': '+x.traLai.ly+' – ':'')+'chờ '+((x.giao||[]).map(ten).join(', ')||'người được giao')+' soạn phản hồi'+han,do:qh};
    if(x.buoc==='choduyet') return {buoc:B,i:3,ghi:'chờ '+ld+' duyệt phản hồi'+han,do:qh};
    return {buoc:B,i:4}; }
  const B=['Soạn','Trình ký','Văn thư cấp số','Đơn vị đọc / phản hồi'];
  if(c.status!=='phathanh'){ const i=dau(c.status); return {buoc:B,i,ghi:['bản nháp','chờ '+ten(c.nguoiKy)+' ký','đã ký – chờ văn thư cấp số, phát hành'][i]}; }
  const t=tomTatDV(c), xong=c.canPH?t.ph:t.doc;
  return xong>=t.n?{buoc:B,i:4}:{buoc:B,i:3,ghi:`${c.canPH?'đã phản hồi':'đã đọc'} ${xong}/${t.n}${t.qh?` · ${t.qh} đơn vị quá hạn`:''}`,do:t.qh>0}; }

/* ---------- TRANG ---------- */
function trangCongVan(){
  if(UI.cvSoAi!==S.me){ UI.cvSoAi=S.me; UI.cvSo=soToi(); } const coChon=xemMoiSo(); if(!coChon||!UI.cvSo) UI.cvSo=soToi(); const so=UI.cvSo;
  const vs=S.cv.filter(c=>thayCV(c)), vc=viecCV(), choIds=new Set(vc.map(x=>x.c.id));
  UI.cvTab=UI.cvTab||'noibo'; UI.cvChieu=UI.cvChieu||'den'; if(!UI.cvLoc) UI.cvLoc=vc.length?'cho':'tatca';
  const theo=(tab,chieu)=>vs.filter(c=>(tab==='noibo')===(c.kind==='noibo') && (chieu==='di'?laDiCua(c,so):laDenCua(c,so)));
  const demCho=(tab,chieu)=>(chieu?theo(tab,chieu):[...new Set([...theo(tab,'den'),...theo(tab,'di')])]).filter(c=>choIds.has(c.id)).length;
  let ds=theo(UI.cvTab,UI.cvChieu);
  const nhapToi=ds.filter(c=>c.status==='nhap').length;
  const loc={cho:c=>choIds.has(c.id), tatca:c=>c.status!=='nhap', nhap:c=>c.status==='nhap'};
  const kGD=UI.cvTab+UI.cvChieu+so; if(UI.cvGDk!==kGD){ UI.cvGDk=kGD; UI.cvGD=null; }
  const goc=ds, tim=(UI.cvTim||'').trim(); UI.cvTimCa=!!tim;
  /* bản 44: gõ tìm = tìm trong CẢ SỔ (nội bộ + bên ngoài, đến + đi), bỏ qua tab / bộ lọc; mỗi dòng ghi thuộc mục nào */
  ds = tim ? vs.filter(c=>laDiCua(c,so)||laDenCua(c,so)).filter(c=>khopTim(chuTimCV(c,so),tim))
           : (UI.cvGD?ds.filter(c=>khoaGD(gdCV(c,so))===UI.cvGD):ds.filter(loc[UI.cvLoc]||loc.tatca)).filter(quaLocCV);
  const khoa=c=>['trinh','nhap','chocapso'].includes(c.status)?'9999':(c.ngayDen||c.ngay||''); ds.sort((a,b)=>khoa(b).localeCompare(khoa(a)));
  const vaoSo=laVTSo(S.me,so)||laQuanTri(toi());
  const tab=(k,ic,ten)=>{ const n=demCho(k); return `<button class="${UI.cvTab===k?'on':''}" onclick="UI.cvTab='${k}';UI.cvLoc=null;ve()">${ic} ${ten}${n?`<span class="dem">${n}</span>`:''}</button>`; };
  const nb=UI.cvTab==='noibo', den=UI.cvChieu==='den';
  const luong=nb?(den?['Vào sổ đến','Lãnh đạo đọc / giao','Xử lý & phản hồi','Lãnh đạo duyệt gửi lại']:['Soạn','Trình ký','Văn thư cấp số','Đơn vị đọc / phản hồi'])
    :den?['Văn thư vào sổ','Lãnh đạo bút phê','Chủ trì xử lý','Trả lời / xong']:['Soạn','Trình ký','Văn thư cấp số','Văn thư gửi'];
  const tenSo=O(so).name;
  return `<div class="hang" style="margin-bottom:10px;flex-wrap:wrap;gap:10px"><div class="tab-lon">${tab('noibo','🏢','Nội bộ')}${tab('ngoai','🌐','Bên ngoài')}</div>
    <div class="hang" style="margin-left:auto">${den?'':`<button class="nut chinh to" onclick="moSoanCV('${nb?'noibo':'di'}')">＋ Soạn văn bản</button>`}${laQuanTri(toi())||laVT(S.me)?'<button class="nut to" onclick="moQuyTacSo()">⚙️ Quy tắc số</button>':''}${vaoSo&&!nb&&den?'<button class="nut to" onclick="moVaoSo()">📥 Vào sổ văn bản đến</button>':''}</div></div>
  <div class="cv-so">${coChon?`<select class="o-nhap" onchange="UI.cvSo=this.value;UI.cvLoc=null;ve()">${dsSo().map(o=>`<option value="${o.id}" ${o.id===so?'selected':''}>📒 Sổ văn bản của ${esc(o.name)}</option>`).join('')}</select>`:`<span>📒 Sổ văn bản của <b>${esc(tenSo)}</b></span>`}
    <span class="cv-so-ghi">${nb?(den?'Công văn các đơn vị trong hệ thống gửi tới '+esc(tenSo):'Công văn '+esc(tenSo)+' gửi các đơn vị trong hệ thống'):(den?'Công văn cơ quan, tổ chức bên ngoài gửi tới':'Công văn gửi cơ quan, tổ chức bên ngoài')}</span></div>
  <div class="tab">${[['den','📥 Văn bản đến'],['di','📤 Văn bản đi']].map(([k,t])=>{ const n=demCho(UI.cvTab,k); return `<a class="${UI.cvChieu===k?'on':''}" onclick="UI.cvChieu='${k}';UI.cvLoc=null;ve()">${t}${n?`<span class="dem do">${n}</span>`:''}</a>`; }).join('')}</div>
  ${tim?'':locGD(demGD(goc,c=>khoaGD(gdCV(c,so))),[...luong.map((t,i)=>[String(i),t]),['xong','Hoàn tất']],'cvGD')}
  <div class="hang hang-loc" style="margin:10px 0 6px">${[['cho',`Cần tôi xử lý (${goc.filter(c=>choIds.has(c.id)).length})`],['tatca','Tất cả']].concat(nhapToi?[['nhap',`Nháp của tôi (${nhapToi})`]]:[]).map(([k,t])=>`<button class="nut nho ${UI.cvLoc===k&&!UI.cvGD?'chinh':''}" onclick="UI.cvLoc='${k}';UI.cvGD=null;ve()">${t}</button>`).join('')}
    <input type="search" placeholder="🔍 Tìm cả sổ: tên / trích yếu, số, nơi gửi, tệp…" value="${esc(UI.cvTim||'')}" data-tim oninput="UI.cvTim=this.value;clearTimeout(window._t);window._t=setTimeout(()=>{ve();const i=$('[data-tim]');i.focus();i.setSelectionRange(99,99)},250)" style="border:1px solid var(--vien);border-radius:6px;padding:6px 8px;margin-left:auto;min-width:0;flex:1 1 220px;max-width:380px"></div>
  ${tim?`<div class="kiem" style="margin:4px 0 8px">🔍 Tìm “<b>${esc(tim)}</b>” trong <b>cả sổ ${esc(tenSo)}</b> (nội bộ + bên ngoài, đến + đi): <b>${ds.length}</b> công văn · <a onclick="UI.cvTim='';ve()">✕ Xoá tìm</a></div>`:locCV(goc.filter(c=>c.status!=='nhap'))}
  <div>${dsTheoThang(ds)||`<div class="the">${tim?'Không tìm thấy công văn nào khớp “'+esc(tim)+'” trong sổ này.':(UI.cvNam||UI.cvThang||UI.cvHL||UI.cvLoai)?'Không có văn bản khớp bộ lọc loại / năm / tháng / hiệu lực.':UI.cvLoc==='cho'?'Không có công văn nào chờ bạn xử lý. <a onclick="UI.cvLoc=\'tatca\';ve()">Xem tất cả →</a>':'Sổ này chưa có công văn '+(den?'đến':'đi')+'.'}</div>`}</div>`; }

/* ---------- XEM CHI TIẾT ---------- */
function moCV(id){ const c=CVv(id); if(!c) return; nhoNgan(()=>moCV(id)); docTBTheo(x=>x.k==='cv'&&x.id===id);
  if(c.kind==='noibo'&&c.status==='phathanh'){ let doi=false; c.nhan.forEach(o=>{ const x=c.xl[o]=c.xl[o]||{buoc:'chuadoc'};
    if(O(o).head===S.me&&x.buoc==='chuadoc'){ x.buoc='dadoc'; x.doc={u:S.me,at:bayGio()}; ghiCV(c,`${tenNgan(O(o))}: đã đọc`); doi=true; } }); if(doi){ luu(); ve(); } }
  moNgan(`<div class="dau"><div style="flex:1;min-width:0"><div class="hang" style="gap:6px">${c.khan!=='thuong'?`<span class="nhan do">${KHAN[c.khan]}</span>`:''}<b>${c.kind==='den'?'Công văn đến':c.kind==='di'?'Công văn đi':laDenCua(c,soDangXem())&&soCua(c.tuOrg)!==soDangXem()?'Nội bộ – đến':'Nội bộ – đi'} · ${soCV(c)}</b>${nhanCV(c)}</div>
      <h2 style="margin:6px 0 0;font-size:17px">${esc(c.trich)}</h2></div><button class="nut" onclick="dongNgan()">✕</button></div>
    <div class="than">${hanhDongCV(c)}${dongDaKy(c)}${hopDG(c,'cv')}${thongTinCV(c)}${c.kind==='den'?xuLyDen(c):''}${c.kind==='noibo'&&c.status==='phathanh'?bangDonVi(c)+traLoiNB(c):''}
      <h3 style="margin-top:14px">Tệp đính kèm</h3>${(c.files||[]).map(f=>(c.boTep||[]).includes(f.kho)?tepHuyCV(f):tepHtml(f)).join('')||'<div>Không có tệp.</div>'}
      ${typeof htmlTDVB==='function'?htmlTDVB('cv',c):''}<h3 style="margin-top:14px">Luồng xử lý</h3><div class="nhat-ky-cv">${c.log.map(l=>`<div>${gioVN(l.at)} · <b>${esc(tenNg(l.u))}</b>: ${esc(l.t)}</div>`).join('')}</div></div>`); }
function thongTinCV(c){ return thongTinCV0(c).replace(/<\/div>$/, `<div>Hiệu lực</div><div>${moTaHL(c)}${suaDuocHL(c)?` <a onclick="moHL('${c.id}')">⚙️ Cập nhật</a>`:''}</div>${dongLuuTru(c)}</div>`); }
/* bản 44: LƯU TRỮ BẢN GỐC (giấy) — mỗi sổ ghi nơi để bản gốc của mình (kho · tủ · kệ · hộp / cặp) + thời hạn bảo quản.
   c.luu = {<sổ>:{noi,han,u,at}}. Văn thư của sổ / quản trị ghi lúc vào sổ hoặc cập nhật sau; tìm công văn tìm được theo nơi lưu. */
const HAN_LUU = ['Vĩnh viễn','70 năm','50 năm','20 năm','10 năm','5 năm','2 năm'];
const optHanLuu = v => `<option value="">— Chưa xác định —</option>${HAN_LUU.map(h=>`<option ${v===h?'selected':''}>${h}</option>`).join('')}`;
function noiLuuDaDung(so){ return [...new Set(S.cv.slice().reverse().map(c=>((c.luu||{})[so]||{}).noi).filter(Boolean))].slice(0,30); }
const dlLuu = (id,so) => `<datalist id="${id}">${noiLuuDaDung(so).map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`;
function soLuuCV(c){ const so=soDangXem(); return (c.kind==='den'?c.soDV===so:(laDiCua(c,so)||laDenCua(c,so))) ? so : null; }
function dongLuuTru(c){ const so=soLuuCV(c); if(!so||c.status==='nhap') return ''; const x=(c.luu||{})[so], sua=laVTSo(S.me,so)||laQuanTri(toi());
  return `<div>Lưu bản gốc</div><div>${x?`<b>📦 ${esc(x.noi||'—')}</b>${x.han?' · bảo quản <b>'+esc(x.han)+'</b>':''}`:'Chưa ghi nơi lưu'}${sua?` <a onclick="moLuuTru('${c.id}')">📦 ${x?'Cập nhật':'Ghi nơi lưu'}</a>`:''}</div>`; }
function moLuuTru(id){ const c=CVv(id), so=soLuuCV(c); if(!so) return; const x=(c.luu||{})[so]||{};
  hopNho(`<div class="hoi-noi"><b>📦 Lưu bản gốc – sổ ${esc(O(so).name)}</b><div style="margin-top:4px">${esc(c.trich)}</div></div>
    <label class="nhan-o">Nơi lưu (kho · tủ · kệ · hộp / cặp hồ sơ)</label><input id="lt-noi" class="o-nhap" list="dl-luu2" value="${esc(x.noi||'')}" placeholder="Ví dụ: Kho VP · Tủ 2 · Kệ 3 · Hộp 05/2026">${dlLuu('dl-luu2',so)}
    <label class="nhan-o">Thời hạn bảo quản</label><select id="lt-han" class="o-nhap">${optHanLuu(x.han)}</select>
    <div class="hang phai-hang" style="margin-top:10px"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" onclick="luuLuuTru('${id}')">💾 Lưu</button></div>`);
  setTimeout(()=>$('#lt-noi')?.focus(),30); }
function luuLuuTru(id){ const c=CVv(id), so=soLuuCV(c), noi=$('#lt-noi').value.trim(), han=$('#lt-han').value; c.luu=c.luu||{};
  if(noi||han) c.luu[so]={noi,han,u:S.me,at:bayGio()}; else delete c.luu[so];
  ghiCV(c,`Lưu bản gốc (${tenNgan(O(so))}): ${noi||'—'}${han?' · bảo quản '+han:''}`); dongHopNho(); luu(); lamMoiCV(id); toast('Đã ghi nơi lưu bản gốc'); }
function thongTinCV0(c){ const r=(k,v)=>v?`<div>${k}</div><div><b>${v}</b></div>`:'';
  if(c.kind==='den') return `<div class="cv-tt">${r('Nơi gửi',esc(c.noiGui))}${r('Số, ký hiệu',esc(c.soGoc))}${r('Ngày văn bản',ngayVN(c.ngayGoc))}${r('Vào sổ',`Số đến ${c.soDen} – ${ngayVN(c.ngayDen)}`)}${r('Hạn trả lời',c.hanTL?ngayVN(c.hanTL):'')}${r('Trình',esc(tenNg(c.lanhDao)))}</div>`;
  return `<div class="cv-tt">${r('Loại',LOAI_CV[c.loai])}${r('Ngày ký',c.ngay?ngayVN(c.ngay):'')}${r('Đơn vị soạn',esc(tenNgan(O(c.tuOrg))))}${r('Người soạn',esc(tenNg(c.nguoiSoan)))}${r('Người ký',esc(tenNg(c.nguoiKy)))}${c.ttrId&&typeof TR==='function'&&TR(c.ttrId)?r('Theo tờ trình',`<a onclick="dongNgan();location.hash='#totrinh';setTimeout(()=>moTTr('${c.ttrId}'),80)">${esc(TR(c.ttrId).so||'')}</a>`):''}
    ${r('Nơi nhận',c.kind==='noibo'?c.nhan.map(o=>esc(tenNgan(O(o)))).join('; '):esc(c.noiNhan))}${c.kind==='noibo'?r('Yêu cầu phản hồi',c.canPH?`Có – hạn ${ngayVN(c.hanPH)} · theo dõi: ${esc(tenNg(c.chuTri))}`:'Không, chỉ để biết'):''}
    ${c.kind==='noibo'&&c.soDen&&Object.keys(c.soDen).length?r('Vào sổ đến',Object.entries(c.soDen).map(([so,n])=>`${esc(O(so)?O(so).name:so)}: số ${n}`).join('; ')):''}
    ${c.kind==='di'&&c.guiLuc?r('Đã gửi',`${gioVN(c.guiLuc)} – ${esc(c.guiCach)}`):''}${c.traLoi&&CVv(c.traLoi)?r('Trả lời cho',`<a onclick="moCV('${c.traLoi}')">${CVv(c.traLoi).kind==='den'?'CV đến '+esc(CVv(c.traLoi).soGoc):'CV '+esc(CVv(c.traLoi).so)+' – '+esc(tenNgan(O(CVv(c.traLoi).tuOrg)))}</a>`):''}</div>`; }
/* nội bộ: các công văn trả lời chính thức */
function traLoiNB(c){ const tl=S.cv.filter(x=>x.traLoi===c.id&&x.status!=='nhap'&&thayCV(x)); if(!tl.length) return '';
  return `<h3 style="margin-top:14px">Công văn trả lời</h3>${tl.map(x=>`<div class="dong-viec" onclick="moCV('${x.id}')"><span>📥</span><div class="ten"><div class="t">${esc(x.trich)}</div><div class="phu"><b>${x.so?esc(x.so):'Chờ ký'}</b> · ${esc(tenNgan(O(x.tuOrg)))}${x.ngay?' · '+ngayVN(x.ngay):''}</div></div></div>`).join('')}`; }
function traLoiNoiBo(id,o){ const c=CVv(id); dongNgan(); const tu=cayDuoi(o).includes((U(S.me)||{}).org)?(U(S.me)||{}).org:o;
  moSoanCV('noibo',null,{traLoi:id,tuOrg:tu,nhan:[c.tuOrg],canPH:false,loai:'CV',nguoiKy:O(soCua(o)).head,trich:`V/v trả lời ${(LOAI_CV[c.loai]||'công văn').toLowerCase()} số ${c.so} – ${c.trich.replace(/^V\/v\s*/i,'')}`.slice(0,220)}); }
function xuLyDen(c){ let h='';
  if(c.butPhe) h+=`<div class="but-phe">✍️ <b>Bút phê của ${esc(tenNg(c.butPhe.u))}</b> (${gioVN(c.butPhe.at)}): “${esc(c.butPhe.y)}”<div>Chủ trì: <b>${esc(tenNg(c.chuTri))}</b> · hạn <b>${ngayVN(c.han)}</b>${c.task?` · <a onclick="dongNgan();moViec('${c.task}')">Xem việc</a>`:''}</div></div>`;
  if(c.ketQua) h+=`<div class="cv-ph"><b>Kết quả xử lý</b> – ${esc(tenNg(c.ketQua.u))}, ${gioVN(c.ketQua.at)}<div>${esc(c.ketQua.noi)}</div></div>`;
  const tl=S.cv.filter(x=>x.traLoi===c.id); if(tl.length) h+=`<div>Công văn trả lời: ${tl.map(x=>`<a onclick="moCV('${x.id}')">${x.so?esc(x.so):'dự thảo'}</a>`).join(', ')}</div>`;
  return h; }
function bangDonVi(c){ const gui=benGui(c), ds=gui?c.nhan:dvLienQuan(c); if(!ds.length) return ''; const t=tomTatDV(c);
  return `<h3 style="margin-top:14px">Tình hình các đơn vị</h3><div class="cd-dau">Đã đọc ${t.doc}/${t.n}${c.canPH?` · Đã phản hồi ${t.ph}/${t.n}`:''}${t.qh?` <span class="nhan do">${t.qh} quá hạn</span>`:''}</div>
  ${ds.map(o=>{ const x=c.xl[o]||{buoc:'chuadoc'}; const laHead=O(o).head===S.me, laXL=(x.giao||[]).includes(S.me);
    const xemPH=x.phanHoi&&(x.buoc==='daphanhoi'||laHead||laXL);
    const nut=gui&&c.chuTri===S.me||gui&&laQuanTri(toi()) ? (x.buoc==='daphanhoi'?`<a onclick="yeuCauBoSung('${c.id}','${o}')">Yêu cầu bổ sung</a>`:`<a onclick="nhacDV('${c.id}','${o}')">🔔 Nhắc</a>`) : '';
    const tlDV=S.cv.filter(y=>y.traLoi===c.id&&y.status==='phathanh'&&soCua(y.tuOrg)===soCua(o));
    return `<div class="cv-dv"><div class="cd-ten">🏢 <span class="t">${esc(tenNgan(O(o)))}</span></div>${nhanBuoc(c,o)}${nut}</div>${tlDV.length?`<div class="cv-phu">📥 Trả lời bằng công văn: ${tlDV.map(y=>`<a onclick="moCV('${y.id}')"><b>${esc(y.so)}</b></a>`).join(', ')}</div>`:''}
      <div class="cv-phu">${x.doc?`Đọc: ${esc(tenNg(x.doc.u))} ${gioVN(x.doc.at)}`:`Lãnh đạo: ${esc(tenDauDV(O(o).head))}`}${x.giao?` · Xử lý: <b>${x.giao.map(u=>esc(tenNg(u))).join(', ')}</b>${x.han?' · hạn '+ngayVN(x.han):''}`:''}</div>
      ${x.butPhe?`<div class="but-phe">✍️ ${esc(tenNg(x.butPhe.u))}: “${esc(x.butPhe.y)}”</div>`:''}
      ${x.traLai?`<div class="kiem do">↩ ${esc(tenNg(x.traLai.u))} trả lại: ${esc(x.traLai.ly)}</div>`:''}
      ${xemPH?`<div class="cv-ph"><b>Phản hồi</b> – ${esc(tenNg(x.phanHoi.u))}, ${gioVN(x.phanHoi.at)}${x.phanHoi.duyet?` · <span class="nhan xanh">${esc(tenNg(x.phanHoi.duyet.u))} duyệt gửi</span>`:' · <b>chưa duyệt</b>'}<div style="white-space:pre-wrap">${esc(x.phanHoi.noi)}</div>${x.phanHoi.files.map(tepHtml).join('')}</div>`:''}`; }).join('')}`; }

/* hộp "Việc của bạn" — chỉ hiện nút đúng vai */
function hanhDongCV(c){ const h=[], me=S.me;
  if(c.status==='nhap'&&c.nguoiSoan===me) h.push(`<div>Bản nháp – chưa gửi đi.</div><div class="hang"><button class="nut to" onclick="dongNgan();moSoanCV('${c.kind}','${c.id}')">✏️ Sửa</button><button class="nut chinh to" onclick="trinhKy('${c.id}')">📨 Trình ${esc(tenNg(c.nguoiKy))} ký</button><button class="nut to" onclick="xoaNhap('${c.id}')">Xoá nháp</button></div>`);
  const bLVB=typeof buocCV==='function'?buocCV(c):null; if(bLVB){ const x=hdBuocCV(c); if(x) h.push(x); }
  if(c.status==='trinh'&&c.kind!=='den'&&c.nguoiKy===me&&!bLVB) h.push(`${typeof ykTruocKyCV==='function'?ykTruocKyCV(c):''}<div><b>${esc(tenNg(c.nguoiSoan))}</b> trình bạn ký.</div><div class="hang"><button class="nut chinh to" onclick="moKySo('${c.id}')">✍️ Ký duyệt</button><button class="nut to" onclick="traLaiCV('${c.id}')">↩ Trả lại</button></div>`);
  else if(c.status==='trinh'&&c.kind!=='den'&&c.nguoiSoan===me&&!bLVB) h.push(`<div>Đang chờ <b>${esc(tenNg(c.nguoiKy))}</b> ký.</div>`);
  if(duocThuHoiCV(c)) h.push(`<div class="hang"><button class="nut to" onclick="thuHoiCV('${c.id}')">↩ Thu hồi để sửa</button></div><div>Chọn nhầm người ký / cần sửa nội dung, tệp: thu hồi về nháp, sửa xong trình lại.</div>`);
  if(c.status==='chocapso'){ const so=soCua(c.tuOrg);
    if(nguoiCapSo(c,me)) h.push(`<div><b>${esc(tenNg(c.nguoiKy))}</b> đã ký ngày <b>${ngayVN(c.ngayKy||homNay())}</b>${coVTSo(so)?'':' – sổ chưa có văn thư nên người ký tự cấp số'}. Nhập số, ${coPdfKy(c)?'đóng số vào tệp PDF đã ký':'ghi số'} rồi ${c.kind==='noibo'?'phát hành tới nơi nhận':'chuyển gửi đi'}.</div><div class="hang"><button class="nut chinh to" onclick="capSoCV('${c.id}')">🔢 Cấp số & ${c.kind==='noibo'?'phát hành':'chờ gửi'}</button>${c.nguoiKy!==me?`<button class="nut to" onclick="traLaiVT('${c.id}')">↩ Trả lại</button>`:''}</div>`);
    else if([c.nguoiSoan,c.nguoiKy].includes(me)) h.push(`<div>Đã ký – chờ văn thư <b>${esc(O(so).name)}</b> cấp số và ${c.kind==='noibo'?'phát hành':'gửi đi'}.</div>`);
    if(duocHuyKyCV(c)) h.push(`<div>Phát hiện sai trước khi cấp số: ${duocKyLaiCV(c)?'<b>ký sai chỗ / sai trang</b> ⇒ huỷ chữ ký để ký lại; <b>nội dung sai</b> ⇒ ':''}huỷ ký để sửa (văn bản về nháp, sửa rồi trình ký lại).</div><div class="hang">${duocKyLaiCV(c)?`<button class="nut to" onclick="kyLaiCV('${c.id}')">✍️ Huỷ chữ ký để ký lại</button>`:''}<button class="nut to" onclick="huyKyCV('${c.id}')">↩ Huỷ ký để sửa</button></div>`); }
  if(typeof buocKyLaiCV==='function'&&buocKyLaiCV(c)>=0) h.push(`<div>Bạn vừa ${KIEU_VB[c.luongTr[buocKyLaiCV(c)].kieu][1].toLowerCase()} – người kế tiếp chưa xử lý. Thấy sai thì huỷ để làm lại.</div><div class="hang"><button class="nut to" onclick="kyLaiBuocCV('${c.id}')">✍️ Huỷ để ký lại</button></div>`);
  if(c.kind==='di'&&c.status==='phathanh'&&!c.guiLuc&&(laVTSo(me,soCua(c.tuOrg))||laQuanTri(toi())||c.nguoiSoan===me)) h.push(`<div>Đã ký số <b>${esc(c.so)}</b>, chờ gửi tới <b>${esc(c.noiNhan)}</b>.</div><button class="nut chinh to" onclick="daGui('${c.id}')">📤 Đánh dấu đã gửi</button>`);
  if(c.kind==='den'&&c.status==='trinh'&&c.lanhDao===me) h.push(`<div>Văn thư trình. Bút phê để giao người chủ trì xử lý.</div><button class="nut chinh to" onclick="moButPhe('${c.id}')">✍️ Bút phê & giao xử lý</button>`);
  if(c.kind==='den'&&c.status==='dagiao'&&c.chuTri===me) h.push(`<div>Bạn chủ trì xử lý, hạn <b>${ngayVN(c.han)}</b>.</div><div class="hang"><button class="nut to" onclick="traLoiDen('${c.id}')">📤 Soạn CV trả lời</button><button class="nut chinh to" onclick="baoXongDen('${c.id}')">✅ Báo đã xử lý xong</button></div>`);
  if(c.kind==='noibo'&&c.status==='phathanh') c.nhan.forEach(o=>{ const x=c.xl[o]||{buoc:'chuadoc'}, ten=esc(tenNgan(O(o))), laHead=O(o).head===me;
    if(laHead&&['chuadoc','dadoc'].includes(x.buoc)) h.push(c.canPH?`<div>Gửi <b>${ten}</b> – Công ty yêu cầu phản hồi trước <b>${ngayVN(c.hanPH)}</b>.</div><div class="hang"><button class="nut chinh to" onclick="moGiaoXL('${c.id}','${o}')">👤 Giao người phản hồi</button><button class="nut to" onclick="traLoiNoiBo('${c.id}','${o}')">📝 Trả lời bằng công văn</button><button class="nut to" onclick="phoBien('${c.id}','${o}')">📣 Phổ biến vào chat đơn vị</button></div>`
      :`<div>Gửi <b>${ten}</b> để biết, không cần phản hồi về Công ty. Cần người làm thì giao xử lý – báo cáo về bạn.</div><div class="hang"><button class="nut chinh to" onclick="moGiaoXL('${c.id}','${o}')">👤 Giao người xử lý</button><button class="nut to" onclick="phoBien('${c.id}','${o}')">📣 Phổ biến vào chat đơn vị</button><button class="nut to" onclick="traLoiNoiBo('${c.id}','${o}')">📝 Trả lời bằng công văn</button></div>`);
    if(laHead&&x.buoc==='choduyet') h.push(`<div><b>${esc(tenNg(x.phanHoi.u))}</b> ${x.noiBo?'báo cáo kết quả xử lý':'trình phản hồi của <b>'+ten+'</b>'}:</div><div class="cv-ph" style="white-space:pre-wrap">${esc(x.phanHoi.noi)}</div>${x.phanHoi.files.map(tepHtml).join('')}
      <div class="hang"><button class="nut chinh to" onclick="duyetPH('${c.id}','${o}')">${x.noiBo?'✅ Duyệt – hoàn thành':'✅ Duyệt & gửi về Công ty'}</button><button class="nut to" onclick="traLaiPH('${c.id}','${o}')">↩ Trả lại</button></div>`);
    if(x.buoc==='dangxl'&&(x.giao||[]).includes(me)) h.push(`<div>${x.noiBo?`Xử lý công văn, báo cáo <b>${esc(tenDauDV(O(o).head))}</b>${x.chuTri&&x.giao.length>1?` (chủ trì: <b>${esc(tenNg(x.chuTri))}</b>)`:''}`:`Soạn phản hồi của <b>${ten}</b>`}${x.han?` – hạn <b>${ngayVN(x.han)}</b>`:''}.${x.traLai?` <b>${x.traLai.u===O(o).head?'Bị trả lại':'Công ty yêu cầu bổ sung'}:</b> ${esc(x.traLai.ly)}`:''}</div>
      <textarea id="ph-noi" class="o-lon" rows="4" placeholder="${x.noiBo?'Kết quả xử lý, báo cáo lãnh đạo…':'Nội dung phản hồi…'}" oninput="CVv('${c.id}').xl['${o}'].nhap=this.value">${esc(x.nhap||(x.phanHoi?x.phanHoi.noi:''))}</textarea>
      <div class="tep-cho" style="margin-top:6px">${(x.tepCho||[]).map(f=>`<span class="nhan den">📎 ${esc(f.ten)}</span>`).join('')}</div>
      <div class="hang"><label class="nut to">📎 Đính kèm<input type="file" multiple class="an" onchange="themTepPH('${c.id}','${o}',this.files)"></label><button class="nut chinh to" onclick="guiPH('${c.id}','${o}')">${x.noiBo?(laHead?'✅ Hoàn thành':'📨 Báo cáo lãnh đạo'):(laHead?'📤 Gửi phản hồi về Công ty':'📨 Trình lãnh đạo duyệt')}</button>${x.noiBo?'':`<button class="nut to" onclick="traLoiNoiBo('${c.id}','${o}')">📝 Soạn công văn trả lời</button>`}</div>`); });
  return h.length?`<div class="cv-viec"><h3>Việc của bạn</h3>${h.join('<div class="cach"></div>')}</div>`:''; }

/* ---------- THAO TÁC ---------- */
function trinhKy(id){ const c=CVv(id); if(c&&c.kind!=='den'&&!c.ttrId&&!(c.files||[]).some(laPdf)){ toast('Đính kèm bản dự thảo PDF trước khi trình ký – lãnh đạo ký trực tiếp trên tệp PDF'); return; }   /* bản 143 */
  if(typeof batDauTrinhCV==='function'&&batDauTrinhCV(c)){ lamMoiCV(id); const b=buocCV(c); if(b&&b.ds.includes(S.me)&&['kn','ky'].includes(b.kieu)) setTimeout(()=>kyBuocCV(id),80); return; }   /* bản 261: bước người soạn ký nháy ⇒ mở ngay */ c.status='trinh'; baoTin([c.nguoiKy],'cv',`${tenNg(S.me)} trình bạn ký: ${c.trich}`,{k:'cv',id}); ghiCV(c,'Trình ký – '+tenNg(c.nguoiKy)); lamMoiCV(id); toast('Đã trình '+tenNg(c.nguoiKy)+' ký'); }
/* bản 41: lãnh đạo ký → văn thư sổ đó nhập số, đóng số (chữ thật) vào PDF đã ký → phát hành */
function kyCV(id){ const c=CVv(id); c.status='chocapso'; c.ngayKy=homNay(); const so=soCua(c.tuOrg);
  ghiCV(c,'Ký duyệt – chuyển văn thư cấp số');
  const vt=S.users.filter(u=>u.trangThai!=='khoa'&&laVTSo(u.id,so)).map(u=>u.id);
  if(vt.length) baoTin(vt,'cv',`Chờ cấp số: ${c.trich} (${tenNg(S.me)} đã ký)`,{k:'cv',id});
  if(c.nguoiSoan!==S.me) baoTin([c.nguoiSoan],'cv',`${tenNg(S.me)} đã ký: ${c.trich} – chờ văn thư cấp số`,{k:'cv',id});
  lamMoiCV(id); toast(vt.length?'Đã ký – chuyển văn thư cấp số':'Đã ký – sổ chưa có văn thư, bạn cấp số luôn'); }
/* bản 266 (anh 15/12/2026: "văn thư đang mở màn hình để cấp số, nhưng TGĐ thấy ký sai muốn huỷ thì ntn"): người ký huỷ trước khi văn thư bấm xong ⇒
   văn bản không còn 'chờ cấp số' ⇒ báo rõ cho văn thư, KHÔNG cấp số (máy chủ cũng từ chối bản ghi cũ – chống ghi đè). */
function baoHuyCapSoCV(c){ dongNgan(); if(typeof dongKy==='function'&&KY) dongKy(); toast(`⚠ ${c&&c.status==='nhap'?'Người ký / người soạn vừa huỷ ký để sửa':'Người ký vừa huỷ chữ ký để ký lại'} – văn bản không cấp số nữa, chờ trình lại`); ve(); }
function capSoCV(id){ const c=CVv(id); if(c&&c.status!=='chocapso'&&nguoiCapSo(Object.assign({},c,{status:'chocapso'}))){ baoHuyCapSoCV(c); return; } if(!c||c.status!=='chocapso'||!nguoiCapSo(c)) return; const so=soCua(c.tuOrg), ke=soKe(so,'di');
  hopNho(`<div class="hoi-noi"><b>🔢 Cấp số – sổ công văn đi ${esc(O(so).name)}</b></div><div>${esc(c.trich)}</div>
    <label class="nhan-o">Số thứ tự</label><div class="hang"><input id="cs-n" class="o-nhap" type="number" inputmode="numeric" min="1" step="1" value="${ke}" style="max-width:120px" oninput="$('#cs-xem').textContent=maSo(CVv('${id}'),this.value||'…')"><span>Số văn bản: <b id="cs-xem">${esc(maSo(c,ke))}</b></span></div>
    <div class="ghi-chu" style="margin-top:6px">Số kế tiếp của sổ là <b>${ke}</b>${soLaiNam()?' (đánh lại từ 1 mỗi năm)':''}. Chỉ sửa khi cần (ví dụ đã lấy số trên sổ giấy); không được trùng số đã cấp. Ký hiệu <b>${esc(LOAI_CV[c.loai]||c.loai)}</b> theo quy tắc <b>${esc(mauSo(c.loai))}</b>${laQuanTri(toi())||laVTSo(S.me,'PT')?' – đổi ở ⚙️ Quy tắc số':''}.</div>
    <div class="hang" style="justify-content:flex-end;margin-top:10px"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut chinh to" onclick="xongNhapSo('${id}')">${coPdfKy(c)?'Tiếp: đóng số vào PDF ›':'✅ Cấp số & '+(c.kind==='noibo'?'phát hành':'chờ gửi')}</button></div>`);
  setTimeout(()=>{ const i=$('#cs-n'); if(i) i.select(); },30); }
function xongNhapSo(id){ if(CVv(id)&&CVv(id).status!=='chocapso'){ baoHuyCapSoCV(CVv(id)); return; } const c=CVv(id), so=soCua(c.tuOrg), n=parseInt(($('#cs-n')||{}).value,10);
  if(!(n>=1)){ toast('Nhập số thứ tự là số nguyên dương'); return; }
  const nam=String(new Date().getFullYear()), cungNam=x=>!soLaiNam()||String(x.ngay||'').slice(0,4)===nam;
  const trung=S.cv.find(x=>x.id!==id&&x.kind!=='den'&&x.so&&soCua(x.tuOrg)===so&&(x.soTT||parseInt(x.so,10))===n&&cungNam(x));
  if(trung){ toast(`Số ${n} đã cấp cho ${trung.so} – ${trung.trich}`); return; }
  dongHopNho(); const f=coPdfKy(c); if(f) moDongSo(id,n,f); else phatHanhCV(id,n); }
function moDongSo(id,n,f){ const c=CVv(id); UI.dsKieu=UI.dsKieu||'du'; const chu=()=>UI.dsKieu==='so'?String(n):UI.dsKieu==='coso'?'Số: '+maSo(c,n):maSo(c,n);
  moKyChung(Object.assign({key:'so-'+id, vb:{trich:c.trich}, tieuDe:'Bước 1/2 – Ghi số '+maSo(c,n)+' vào văn bản', chu, trangDau:true, mau:()=>'<div class="the" style="margin:24px;text-align:center">Đang mở tệp PDF đã ký…</div>',
    goi:'Kéo số tới chỗ <b>“Số: …”</b> trên văn bản (thường dưới tên đơn vị, góc trên bên trái). Số ghi vào PDF bằng <b>chữ thật</b>, không phải ảnh. Kéo góc ◢ để to / nhỏ.',
    thanh:()=>`<select class="o-nhap" style="width:auto;max-width:100%" onchange="doiKieuSo(this.value)"><option value="du" ${UI.dsKieu==='du'?'selected':''}>Ghi: ${esc(maSo(c,n))}</option><option value="coso" ${UI.dsKieu==='coso'?'selected':''}>Ghi: Số: ${esc(maSo(c,n))}</option><option value="so" ${UI.dsKieu==='so'?'selected':''}>Chỉ ghi số ${n} (đã in sẵn ký hiệu)</option></select>`,
    nutDat:'↖ Về chỗ số', viTri:{x:.09,y:.115}, nut:'Tiếp: ghi ngày ban hành ›', duoi:'_coso', pdfKho:f.kho, pdfTen:f.ten,
    xong:dat=>moDongNgay(id,n,dat)}, anhChu(chu()))); }
/* bản 42: bước 2 – ghi "<địa danh>, ngày … tháng … năm …" (chữ nghiêng, NĐ30: ngày < 10 và tháng 1, 2 thêm số 0) */
/* bản 239 (anh 15/12/2026): Bình Định đã sáp nhập vào tỉnh Gia Lai – địa danh mặc định trên văn bản = Gia Lai, đổi được ở ⚙️ Quy tắc số (S.diaDanh) */
const diaDanhVB = () => S.diaDanh || 'Gia Lai';
function chuNgayBH(d=new Date()){ const ng=d.getDate(), th=d.getMonth()+1; return `${diaDanhVB()}, ngày ${ng<10?'0'+ng:ng} tháng ${th<3?'0'+th:th} năm ${d.getFullYear()}`; }
/* bản 47: dò dòng ngày trong trang 1 của PDF (chữ thật, pdf.js) —
   đã có "ngày dd tháng mm năm yyyy" ⇒ đề nghị giữ ngày có sẵn; có dòng ngày còn trống ⇒ đặt vào đó;
   chưa có ⇒ tự đặt dưới "Độc lập – Tự do – Hạnh phúc". PDF quét (ảnh) không đọc được ⇒ để người dùng tự xem. */
async function timNgayPdf(doc){ try{ const p=await doc.getPage(1), vp=p.getViewport({scale:1}), W=vp.width, H=vp.height, tc=await p.getTextContent();
  const it=tc.items.filter(i=>i.str&&i.str.trim()).map(i=>{ const [a,b,c,d,e,f]=i.transform; return {s:i.str,x:e,y:f,w:i.width||0,h:Math.hypot(c,d)||10}; }).filter(i=>H-i.y<H*.45);
  if(!it.length) return {doc:false};
  it.sort((a,b)=>b.y-a.y||a.x-b.x); const dong=[];
  it.forEach(i=>{ const l=dong.find(l=>Math.abs(l.y-i.y)<3&&i.x-Math.max(...l.it.map(j=>j.x+j.w))<30); if(l) l.it.push(i); else dong.push({y:i.y,it:[i]}); });   /* cách xa > 30pt = cột khác ("Số: …" cùng hàng quốc hiệu) */
  dong.forEach(l=>{ l.it.sort((a,b)=>a.x-b.x); l.chu=l.it.map(i=>i.s).join(' ').normalize('NFC').replace(/\s+/g,' ').trim();
    l.lien=l.chu.toLowerCase().replace(/\s+/g,''); l.x0=Math.min(...l.it.map(i=>i.x)); l.x1=Math.max(...l.it.map(i=>i.x+i.w)); l.h=Math.max(...l.it.map(i=>i.h)); });
  const co=dong.find(l=>/ngày\d{1,2}tháng\d{1,2}năm\d{4}/.test(l.lien)||/ngày\d{1,2}\/\d{1,2}\/\d{4}/.test(l.lien));
  if(co) return {doc:true,co:true,chu:co.chu};
  const trong=dong.find(l=>/ngày[\.…_]*tháng[\.…_]*năm/.test(l.lien));
  if(trong) return {doc:true,trong:true,chu:trong.chu,x:trong.x0/W,y:Math.max(0,(H-trong.y-trong.h)/H)};
  const dl=dong.find(l=>/độclập/.test(l.lien)&&/hạnhphúc/.test(l.lien));
  if(dl) return {doc:true,cx:(dl.x0+dl.x1)/2/W,y:(H-dl.y)/H+.012};
  return {doc:true}; }catch(e){ console.warn('timNgayPdf',e); return {doc:false}; } }
function chuNgayDong(){ return UI.dnKieu==='tu'?(UI.dnTu||chuNgayBH()):UI.dnKieu==='ngay'?chuNgayBH().replace(/^.*?, /,''):chuNgayBH(); }
function moDongNgay(id,n,datSo){ const c=CVv(id); if(!['du','ngay','tu'].includes(UI.dnKieu)||UI.dnKieu==='tu') UI.dnKieu='du'; UI.dnTu=null; UI.dnDo=null; UI.dsCho={id,n,datSo};
  const nutGhi='Cấp số '+maSo(c,n)+' & '+(c.kind==='noibo'?'phát hành':'chờ gửi');
  moKyChung(Object.assign({key:'ngay-'+id, vb:{trich:c.trich}, tieuDe:'Bước 2/2 – Ghi ngày ban hành', chu:chuNgayDong, nghieng:true, trangDau:true, mau:()=>'<div class="the" style="margin:24px;text-align:center">Đang mở tệp PDF…</div>',
    goi:'Đang đọc văn bản để xem đã có ngày chưa…',
    doPdf:async doc=>{ const k=await timNgayPdf(doc); UI.dnDo=k; const cf=KY.cfg;
      if(k.co){ cf.goi=`✅ <b>Văn bản đã có ngày:</b> “${esc(k.chu)}”. Bấm <b>Giữ ngày có sẵn</b> để cấp số & phát hành, không ghi thêm. Muốn ghi ngày khác thì kéo dòng ngày rồi bấm “Vẫn ghi ngày mới”.`; cf.nut='Vẫn ghi ngày mới & cấp số'; cf.nutPhu=true; }
      else if(k.trong){ cf.viTri={x:k.x,y:k.y}; cf.goi=`📝 Văn bản có dòng ngày <b>còn trống</b>: “${esc(k.chu)}” — dòng ngày đã đặt vào đó, kéo chỉnh nếu lệch. Đã in sẵn địa danh thì chọn “Chỉ ghi ngày … tháng … năm …”, hoặc <b>Tự nhập</b>.`; }
      else if(k.cx!=null){ cf.viTri={x:Math.max(.02,Math.min(.98-KY.w,k.cx-KY.w/2)),y:k.y}; cf.goi=`📝 Văn bản <b>chưa có ngày</b> — đã tự đặt dòng ngày dưới “Độc lập – Tự do – Hạnh phúc”. Bấm <b>${esc(nutGhi)}</b> là ghi luôn (chữ thật, nghiêng theo NĐ30); kéo nếu cần chỉnh.`; }
      else cf.goi=k.doc?'Không thấy dòng ngày trên trang 1. Kéo dòng ngày tới chỗ <b>“…, ngày … tháng … năm …”</b> (góc trên bên phải, dưới quốc hiệu).'
        :'⚠️ Không đọc được chữ trong PDF (bản quét). <b>Xem văn bản đã có ngày chưa:</b> có rồi thì bấm “Bỏ qua”, chưa có thì kéo dòng ngày tới chỗ ghi ngày.'; },
    thanh:()=>{ const d=UI.dnDo||{};
      return `<select class="o-nhap" style="width:auto;max-width:100%" onchange="doiKieuSo(this.value,'dnKieu')"><option value="du" ${UI.dnKieu==='du'?'selected':''}>Ghi: ${esc(chuNgayBH())}</option><option value="ngay" ${UI.dnKieu==='ngay'?'selected':''}>Chỉ ghi "ngày … tháng … năm …" (đã in sẵn địa danh)</option><option value="tu" ${UI.dnKieu==='tu'?'selected':''}>✏️ Tự nhập dòng ngày…</option></select>`
      +(UI.dnKieu==='tu'?`<input id="dn-tu" class="o-nhap" style="width:auto;min-width:min(300px,100%);max-width:100%;font-style:italic" value="${esc(UI.dnTu||chuNgayBH())}" title="Gõ xong bấm Enter" onchange="UI.dnTu=this.value.trim()||null;doiKieuSo('tu','dnKieu')" onkeydown="if(event.key==='Enter')this.blur()">`:'')
      +(d.co?`<button class="nut chinh to" onclick="boQuaNgay()">✅ Giữ ngày có sẵn – cấp số & phát hành</button>`:`<button class="nut" onclick="boQuaNgay()">Bỏ qua – văn bản đã có ngày</button>`); },
    nutDat:'↗ Về chỗ ngày', viTri:{x:.5,y:.105}, nut:nutGhi, duoi:'_coso', pdfKho:datSo.tep.kho, pdfTen:datSo.tep.ten,
    xong:dat=>{ dat.coNgay=true; dat.chuNgay=chuNgayDong(); phatHanhCV(id,n,dat); }}, anhChu(chuNgayDong(),13,true))); }
function boQuaNgay(){ const x=UI.dsCho; if(!x) return; dongKy(); phatHanhCV(x.id,x.n,x.datSo); }
function doiKieuSo(k,khoa='dsKieu'){ if(!KY||!KY.cfg||!KY.cfg.chu) return; UI[khoa]=k; const pt=(typeof ptChuKy==='function'&&ptChuKy())||13, a=anhChu(KY.cfg.chu(),13,KY.cfg.nghieng); KY.anh=a.anh; KY.w=a.w*pt/13; veManKy(); }   /* bản 171: đổi kiểu ghi giữ nguyên cỡ chữ đang chọn */
function phatHanhCV(id,n,dat){ const c=CVv(id); if(c&&c.status!=='chocapso'&&!c.capSo){ baoHuyCapSoCV(c); return; } if(!c||c.status!=='chocapso') return; const so=soCua(c.tuOrg);
  S.soDV=S.soDV||{}; const x=S.soDV[so]=S.soDV[so]||{di:0,den:0}; chotNamSo(x,'di'); x.di=Math.max(x.di||0,n); if(so==='PT'&&S.soCV) S.soCV.di=x.di;
  c.so=maSo(c,n); c.soTT=n; c.ngay=homNay(); c.status='phathanh'; c.capSo={u:S.me,at:bayGio()};
  if(dat&&dat.tep){ c.files=(c.files||[]).filter(f=>f.ten!==dat.tep.ten).concat([dat.tep]); if(c.chuKyDat) c.chuKyDat.pdfKy=dat.tep.ten; if(typeof PDF_DA_KY!=='undefined') delete PDF_DA_KY[id]; Object.assign(c.capSo,{pdf:dat.tep.ten,trang:dat.trang,x:dat.x,y:dat.y,w:dat.w}); }
  ghiCV(c,`Cấp số ${c.so}${c.kind==='noibo'?' & phát hành':''}${dat&&dat.tep?' – đã ghi số'+(dat.coNgay?' và ngày ban hành':'')+' vào tệp '+dat.tep.ten:''}`);
  if(c.hieuLuc&&!c.hieuLuc.tu) c.hieuLuc.tu=c.ngay; if((c.thayThe||[]).length) datThayThe(c,c.thayThe[0]);
  if(c.kind==='noibo'){ c.xl={}; c.nhan.forEach(o=>c.xl[o]={buoc:'chuadoc'}); baoTin(c.nhan.map(o=>O(o).head),'cv',`Công văn mới ${c.so}${c.khan!=='thuong'?' ('+KHAN[c.khan]+')':''}: ${c.trich}`,{k:'cv',id});
    c.soDen={}; soNhanCV(c).filter(s=>s!==so).forEach(s=>{ c.soDen[s]=soMoi(s,'den'); ghiCV(c,`Tự vào sổ đến ${O(s).name}: số ${c.soDen[s]}`); });
    noiTraLoi(c); }
  if(c.ttrId&&typeof xongQDTTr==='function') xongQDTTr(c);
  const bao=[...new Set([c.nguoiSoan,c.nguoiKy])].filter(u=>u&&u!==S.me); if(bao.length) baoTin(bao,'cv',`Văn thư đã cấp số ${c.so}${c.kind==='noibo'?' và phát hành':''}: ${c.trich}`,{k:'cv',id});
  lamMoiCV(id); toast('Đã cấp số '+c.so+(c.kind==='noibo'?' – đã phát hành tới nơi nhận':' – chờ gửi đi')); }
/* bản 265 (anh 15/12/2026 "bổ sung luôn huỷ ký để sửa"): TGĐ / người ký hoặc người soạn tự rút văn bản đã ký khi văn thư CHƯA cấp số –
   về nháp, huỷ chữ ký, báo văn thư sổ + người liên quan. Đã cấp số / ban hành thì phải ban hành văn bản thay thế. Quyết định của tờ trình: văn thư trả lại. */
const duocKyLaiCV = c => !!c && c.status==='chocapso' && c.kind!=='den' && !c.ttrId && c.nguoiKy===S.me;   /* bản 266: người ký huỷ chữ ký để ký lại (văn thư chưa cấp số) */
function kyLaiCV(id){ hoi('Huỷ chữ ký của bạn để ký lại? Văn bản quay về bước chờ bạn ký – văn thư chưa cấp số nên chưa ảnh hưởng ai.',()=>{ const c=CVv(id); if(!duocKyLaiCV(c)) return;
  const k=c.chuKyDat; if(k&&k.pdfKy){ const f=(c.files||[]).find(x=>x.ten===k.pdfKy&&x.kho); if(f) c.boTep=[...new Set([...(c.boTep||[]),f.kho])]; }
  const so=soCua(c.tuOrg), vt=S.users.filter(u=>laVTSo(u.id,so)).map(u=>u.id); c.status='trinh'; c.chuKyDat=null; c.ngayKy=null;
  if(vt.some(u=>u!==S.me)) baoTin(vt.filter(u=>u!==S.me),'cv',`${tenNg(S.me)} huỷ chữ ký để ký lại – chưa cấp số: ${c.trich}`,{k:'cv',id});
  ghiCV(c,'Huỷ chữ ký để ký lại'); lamMoiCV(id); toast('Đã huỷ chữ ký – bấm ký lại'); }); }
const duocHuyKyCV = c => !!c && c.status==='chocapso' && c.kind!=='den' && !c.ttrId && [c.nguoiKy,c.nguoiSoan].includes(S.me);
function huyKyCV(id){ if(!duocHuyKyCV(CVv(id))) return;
  hoiLyDo('Lý do huỷ ký (sai nội dung, sai người ký…)? Văn bản về nháp, chữ ký bị huỷ – sửa xong trình ký lại.', ly=>{ const c=CVv(id); if(!duocHuyKyCV(c)) return;
    const so=soCua(c.tuOrg), vt=S.users.filter(u=>laVTSo(u.id,so)).map(u=>u.id);
    c.status='nhap'; c.chuKyDat=null; c.ngayKy=null; c.luongTr=null;
    baoTin([...new Set([c.nguoiSoan,c.nguoiKy,...vt])].filter(u=>u&&u!==S.me),'cv',`${tenNg(S.me)} huỷ ký để sửa – không cấp số: ${c.trich} – ${ly}`,{k:'cv',id});
    ghiCV(c,'Huỷ ký để sửa – văn bản về nháp: '+ly); dongNgan(); lamMoiCV(id); toast('Đã huỷ ký – văn bản về nháp, bấm ✏️ Sửa rồi trình ký lại'); }); }
function traLaiVT(id){ const c0=CVv(id); hoiLyDo(c0&&c0.ttrId?'Lý do trả lại? Quyết định về lại người ký duyệt của tờ trình để ký lại.':'Lý do trả lại (sai thể thức, thiếu nội dung…)? Văn bản về nháp, phải ký lại.', ly=>{ const c=CVv(id);
  if(c.ttrId&&typeof traQDTTr==='function'){ traQDTTr(c,ly); luu(); dongNgan(); ve(); toast('Đã trả lại người ký duyệt tờ trình'); return; }
  c.status='nhap'; c.chuKyDat=null; c.ngayKy=null; c.luongTr=null;
  baoTin([...new Set([c.nguoiSoan,c.nguoiKy])],'cv',`Văn thư trả lại: ${c.trich} – ${ly}`,{k:'cv',id}); ghiCV(c,'Văn thư trả lại – phải ký lại: '+ly); luu(); dongNgan(); ve(); toast('Đã trả lại người soạn'); }); }
/* CV trả lời chính thức đã ký → ghi vào CV gốc; nếu CV gốc cần phản hồi thì tính là đơn vị đã phản hồi (đã có người ký duyệt) */
function noiTraLoi(c){ const g=c.traLoi&&CVv(c.traLoi); if(!g||g.kind!=='noibo') return; const dv=soCua(c.tuOrg);
  ghiCV(g,`${O(dv).name} trả lời bằng công văn số ${c.so}`); if(g.chuTri) baoTin([g.chuTri],'cv',`${O(dv).name} trả lời CV ${g.so} bằng công văn số ${c.so}`,{k:'cv',id:c.id});
  const o=g.nhan.find(x=>soCua(x)===dv), x=o&&g.xl[o]; if(!x||!g.canPH||x.buoc==='daphanhoi') return;
  x.phanHoi={noi:`Trả lời bằng công văn số ${c.so}: ${c.trich}`,files:tepGuiCV(c),u:c.nguoiSoan,at:bayGio(),duyet:{u:S.me,at:bayGio()},cv:c.id}; x.buoc='daphanhoi'; x.traLai=null; if(x.task) datViec(x.task,'xong'); }
/* bản 247 (anh 15/12/2026: "người tạo chọn sai người ký thì ntn, hiện tại ko cho sửa khi đã chuyển tới người ký"): người soạn THU HỒI văn bản
   đang chờ ký (chưa ký) về nháp ⇒ sửa người ký / nội dung / tệp rồi trình lại. Ý kiến các bước luồng đã có bị huỷ (trình lại đi lại từ đầu).
   Quyết định của tờ trình (ttrId) không thu hồi ở đây. Máy chủ: về nháp do người soạn – đã cho phép (traLaiCv, loiLuongCV). */
const duocThuHoiCV = c => !!c && c.status==='trinh' && c.kind!=='den' && !c.ttrId && c.nguoiSoan===S.me && c.nguoiKy!==S.me;
function thuHoiCV(id){ const c0=CVv(id); if(!duocThuHoiCV(c0)) return; const coYK=(c0.luongTr||[]).some(b=>b.xong||Object.keys(b.phieu||{}).length);
  hoi(`Thu hồi văn bản về nháp để sửa?${coYK?' Các ý kiến / chữ ký nháy đã có trong luồng sẽ bị huỷ, trình lại phải đi lại từ đầu.':''}`, ()=>{ const c=CVv(id); if(!duocThuHoiCV(c)) return;
    const b=buocCV(c), cho=[...new Set([...(b?b.ds:[c.nguoiKy]), ...(c.luongTr||[]).flatMap(x=>[x.xong&&x.xong.u, ...Object.keys(x.phieu||{})])])]; c.status='nhap'; c.luongTr=null; c.chuKyDat=null;
    baoTin(cho.filter(u=>u&&u!==S.me),'cv',`${tenNg(S.me)} đã thu hồi văn bản để sửa – không cần xử lý: ${c.trich}`,{k:'cv',id});
    ghiCV(c,'Thu hồi về nháp để sửa'); lamMoiCV(id); toast('Đã thu hồi về nháp – bấm ✏️ Sửa, xong trình lại'); }); }
function traLaiCV(id){ hoiLyDo('Lý do trả lại dự thảo?', ly=>{ const c=CVv(id); c.status='nhap'; c.luongTr=null; baoTin([c.nguoiSoan],'cv',`${tenNg(S.me)} trả lại dự thảo: ${ly}`,{k:'cv',id}); ghiCV(c,'Trả lại dự thảo: '+ly); lamMoiCV(id); }); }
function xoaNhap(id){ hoi('Xoá bản nháp này?', ()=>{ const tr=boThungRac('cv',S.cv.find(c=>c.id===id)); S.cv=S.cv.filter(c=>c.id!==id); luu(); dongNgan(); ve(); toastHoanTac('Đã xoá bản nháp',tr); }); }
function daGui(id){ hopNho(`<div class="hoi-noi"><b>Đã gửi bằng cách nào?</b></div><div class="hang">${['Email','Bưu điện','Trực tiếp','Email + bưu điện'].map(k=>`<button class="nut to" onclick="xongGui('${id}','${k}')">${k}</button>`).join('')}</div>`); }
function xongGui(id,k){ dongHopNho(); const c=CVv(id); c.guiLuc=bayGio(); c.guiCach=k; ghiCV(c,'Đã gửi ('+k+')'); lamMoiCV(id); }
function datViec(tid,st){ const t=S.tasks.find(x=>x.id===tid); if(!t) return; t.status=st; t.doneAt=st==='xong'?homNay():null; ghiNhatKy(t,'Cập nhật từ công văn: '+TT[st]); }
function tinKenh2(ch,t,tag,files){ if(typeof kenhKhoa==='function'&&kenhKhoa(ch)) return; S.msgs.push({id:uid('m'),ch,u:S.me,t,at:bayGio(),reply:null,pin:false,chidao:null,seen:[],tag:tag||[],files:files||[]}); }
/* bản 162 (anh 11/12/2026: "gửi file cuối cùng đã ký duyệt thôi, không gửi 3 file"): công văn đưa ra ngoài (chat, phản hồi) chỉ kèm
   BẢN CUỐI đã ký / đã cấp số (coPdfKy) – bỏ dự thảo + bản _daky trung gian cùng gốc tên; phụ lục / tệp khác vẫn giữ. Hồ sơ công văn vẫn lưu đủ các bản. */
const gocTenCV = t => String(t||'').replace(/\.pdf$/i,'').replace(/(_daky|_coso)+$/i,'');
/* bản 267 (anh 16/12/2026: "khi gửi lên thì chỉ đưa file ký thôi"): đã có bản ký / cấp số ⇒ CHỈ gửi đúng tệp đó,
   không kèm bản dự thảo / bản nháy / tệp khác. Chưa có bản ký (văn bản không ký PDF) ⇒ gửi tệp chưa bị bỏ. */
/* bản 270: bản ký đã huỷ (c.boTep – huỷ để ký lại / bỏ ký nháy) hiện gạch xoá, không mở */
const tepHuyCV = f => `<div class="the-tep huy"><span class="tt">🚫</span><div style="min-width:0"><b class="mot-dong"><s>${esc(f.ten)}</s></b><div><span class="nhan do">Đã huỷ</span> chữ ký trên bản này đã huỷ để ký lại, không dùng nữa</div></div></div>`;
function tepGuiCV(c){ const bo=c.boTep||[], ds=(c.files||[]).filter(f=>!bo.includes(f.kho)), cuoi=coPdfKy(c); return cuoi?[cuoi]:ds; }
function phoBien(id,o){ const c=CVv(id); tinKenh2('k:'+o,`📄 Công văn ${c.so} – ${c.trich}`,[],tepGuiCV(c)); ghiCV(c,`Phổ biến vào kênh chat ${tenNgan(O(o))}`); lamMoiCV(id); toast('Đã đưa vào kênh chat '+tenNgan(O(o))); }
function nhacDV(id,o){ const c=CVv(id), head=O(o).head; baoTin([head],'cv',`${tenNg(S.me)} nhắc phản hồi CV ${c.so} – hạn ${ngayVN(c.hanPH)}`,{k:'cv',id}); tinKenh2('k:'+o,`@${tenDauDV(head)} nhắc phản hồi công văn ${c.so} (${c.trich}) – hạn ${ngayVN(c.hanPH)}.`,[head]); ghiCV(c,`Nhắc ${tenNgan(O(o))}`); lamMoiCV(id); toast('Đã nhắc trong kênh chat '+tenNgan(O(o))); }

/* giao người phản hồi (lãnh đạo đơn vị nhận) */
let GX={};
function moGiaoXL(id,o){ const c=CVv(id); const h=c.hanPH&&soNgay(homNay(),c.hanPH)>1?ngayCong(c.hanPH,-1):(c.hanPH||ngayCong(homNay(),3));
  GX={id,o,nguoi:null,ph:[],han:c.canPH?h:ngayCong(homNay(),3),y:'',nb:!c.canPH}; veGiaoXL(); }
function chonGX(u){ GX.y=$('#gx-y').value; if(!GX.nb||!GX.nguoi||GX.nguoi===u){ GX.nguoi=GX.nguoi===u&&GX.nb?null:u; GX.ph=GX.ph.filter(x=>x!==u); }
  else GX.ph=GX.ph.includes(u)?GX.ph.filter(x=>x!==u):GX.ph.concat(u); veGiaoXL(); }
function veGiaoXL(){ const c=CVv(GX.id); const ds=S.users.filter(u=>cayDuoi(GX.o).includes(u.org)&&!laTKHT(u)).sort((a,b)=>(b.id===S.me)-(a.id===S.me));
  const chip=(n,l)=>{ const v=ngayCong(homNay(),n); return `<button class="nut ${GX.han===v?'chinh':''}" onclick="GX.y=$('#gx-y').value;GX.han='${v}';veGiaoXL()">${l}</button>`; };
  hopNho(`<div class="hoi-noi"><b>${GX.nb?'Giao người xử lý':'Giao người phản hồi'} công văn ${esc(c.so)}</b><div>${esc(c.trich)}</div></div>
    <label class="nhan-o">1. ${GX.nb?'Ai xử lý? Bấm người đầu = chủ trì, bấm thêm = phối hợp':'Ai soạn phản hồi?'}</label><div class="chon-nhanh">${ds.map(u=>`<button class="nut ${GX.nguoi===u.id||GX.ph.includes(u.id)?'chinh':''}" onclick="chonGX('${u.id}')">${anh(u,20)} ${u.id===S.me?'Tôi tự làm':esc(u.name)}${GX.nb&&GX.nguoi===u.id?' · chủ trì':GX.ph.includes(u.id)?' · phối hợp':''}</button>`).join('')}</div>
    <label class="nhan-o">2. ${GX.nb?'Hạn báo cáo bạn':'Hạn gửi lại cho bạn duyệt'}</label><div class="hang">${chip(0,'Hôm nay')}${chip(1,'Ngày mai')}${chip(3,'3 ngày')}<input type="date" value="${GX.han}" onchange="GX.han=this.value" style="border:1px solid var(--vien);border-radius:6px;padding:6px"></div>
    ${GX.nb?'<div style="margin-top:4px">Công văn để biết – kết quả chỉ báo cáo bạn, <b>không gửi về Công ty</b>.</div>':`<div style="margin-top:4px">Công ty cần phản hồi trước <b>${ngayVN(c.hanPH)}</b>.</div>`}
    <label class="nhan-o">3. Ý kiến chỉ đạo (không bắt buộc)</label><textarea id="gx-y" class="o-lon" rows="2" style="font-size:15px">${esc(GX.y)}</textarea>
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" onclick="xongGiaoXL()">Giao</button></div>`); }
function xongGiaoXL(){ if(!GX.nguoi){ toast(GX.nb?'Chọn người chủ trì xử lý':'Chọn người soạn phản hồi'); return; } const ph=GX.nb?GX.ph.filter(u=>u!==GX.nguoi):[];
  if(typeof choGiaoNghi==='function'&&!choGiaoNghi([GX.nguoi,...ph],GX.han,null)) return; GX.y=$('#gx-y').value.trim(); const c=CVv(GX.id), x=c.xl[GX.o]=c.xl[GX.o]||{buoc:'chuadoc'}; dongHopNho();
  if(x.buoc==='chuadoc') x.doc={u:S.me,at:bayGio()};
  x.buoc='dangxl'; x.giao=[GX.nguoi,...ph]; x.han=GX.han; x.traLai=null; if(GX.y) x.butPhe={u:S.me,y:GX.y,at:bayGio()};
  if(GX.nb){ x.noiBo=true; x.chuTri=GX.nguoi; } else { delete x.noiBo; delete x.chuTri; }
  const [tid]=taoViec(`${GX.nb?'Xử lý':'Phản hồi'} CV ${c.so}: ${c.trich}`.slice(0,140),[{t:'u',id:GX.nguoi,ph}],GX.han,c.khan!=='thuong'?'cao':'tb',{desc:(GX.y?'Ý kiến: '+GX.y+'\n':'')+(GX.nb?'Mở công văn, xử lý và báo cáo kết quả cho lãnh đạo đơn vị.':'Mở công văn để soạn phản hồi.')});
  S.tasks.find(t=>t.id===tid).cv=c.id; x.task=tid;
  const ai=tenNg(GX.nguoi)+(ph.length?' (chủ trì), phối hợp: '+ph.map(u=>tenNg(u)).join(', '):'');
  ghiCV(c,`${tenNgan(O(GX.o))}: giao ${ai} ${GX.nb?'xử lý, báo cáo nội bộ':'soạn phản hồi'}, hạn ${ngayVN(GX.han)}`); lamMoiCV(c.id); toast(GX.nguoi===S.me&&!ph.length?(GX.nb?'Bạn tự xử lý':'Bạn tự soạn phản hồi'):'Đã giao '+ai+' – có việc ở mục Giao việc'); }
function themTepPH(id,o,files){ const x=CVv(id).xl[o]; x.nhap=$('#ph-noi').value; x.tepCho=(x.tepCho||[]).concat([...files].map(ganTep)); lamMoiCV(id); }
function guiPH(id,o){ const c=CVv(id), x=c.xl[o]; const noi=$('#ph-noi').value.trim(); if(!noi){ toast(x.noiBo?'Nhập kết quả xử lý':'Nhập nội dung phản hồi'); return; }
  x.phanHoi={noi,files:x.tepCho||[],u:S.me,at:bayGio(),duyet:null}; x.tepCho=[]; x.nhap='';
  if(O(o).head===S.me){ duyetPH(id,o); return; }
  const v=x.noiBo?'báo cáo kết quả xử lý':'trình duyệt phản hồi';
  x.buoc='choduyet'; if(x.task) datViec(x.task,'duyet'); baoTin([O(o).head],'cv',`${tenNg(S.me)} ${v} CV ${c.so}`,{k:'cv',id}); ghiCV(c,`${tenNgan(O(o))}: ${tenNg(S.me)} ${v}`); lamMoiCV(id); toast(x.noiBo?'Đã báo cáo '+tenDauDV(O(o).head):'Đã trình '+tenDauDV(O(o).head)+' duyệt'); }
function duyetPH(id,o){ const c=CVv(id), x=c.xl[o]; x.phanHoi.duyet={u:S.me,at:bayGio()}; x.buoc='daphanhoi'; x.traLai=null; if(x.task) datViec(x.task,'xong');
  if(x.noiBo){ baoTin((x.giao||[]).filter(u=>u!==S.me),'cv',`${tenNg(S.me)} đã duyệt kết quả xử lý CV ${c.so}`,{k:'cv',id}); ghiCV(c,`${tenNgan(O(o))}: lãnh đạo duyệt kết quả xử lý – hoàn thành (nội bộ đơn vị)`); lamMoiCV(id); toast('Đã hoàn thành xử lý công văn'); return; }
  baoTin([c.chuTri],'cv',`${tenNgan(O(o))} đã phản hồi CV ${c.so}`,{k:'cv',id});
  ghiCV(c,`${tenNgan(O(o))}: gửi phản hồi về Công ty`); lamMoiCV(id); toast('Đã gửi phản hồi về Công ty'); }
function traLaiPH(id,o){ hoiLyDo(CVv(id).xl[o].noiBo?'Lý do trả lại báo cáo?':'Lý do trả lại phản hồi?', ly=>{ const c=CVv(id), x=c.xl[o]; x.buoc='dangxl'; x.traLai={u:S.me,ly,at:bayGio()}; if(x.task) datViec(x.task,'dang'); baoTin(x.giao||[],'cv',`${tenNg(S.me)} trả lại phản hồi CV ${c.so}: ${ly}`,{k:'cv',id});
  ghiCV(c,`${tenNgan(O(o))}: trả lại phản hồi – ${ly}`); lamMoiCV(id); }); }
function yeuCauBoSung(id,o){ hoiLyDo('Cần đơn vị bổ sung gì?', ly=>{ const c=CVv(id), x=c.xl[o]; x.buoc='dangxl'; x.traLai={u:S.me,ly,at:bayGio()}; if(x.phanHoi) x.phanHoi.duyet=null; if(x.task) datViec(x.task,'dang');
  const ai=[...new Set([O(o).head,...(x.giao||[])])].filter(Boolean);   /* bản 174: báo cả người được giao soạn phản hồi, không chỉ lãnh đạo đơn vị */
  baoTin(ai,'cv',`Công ty yêu cầu bổ sung phản hồi CV ${c.so}: ${ly}`,{k:'cv',id});
  tinKenh2('k:'+o,`${ai.map(u=>'@'+tenNg(u)).join(' ')} Công ty yêu cầu bổ sung phản hồi công văn ${c.so}: ${ly}`,ai);
  ghiCV(c,`Yêu cầu ${tenNgan(O(o))} bổ sung: ${ly}`); lamMoiCV(id); }); }

/* công văn đến: bút phê */
let BP={};
function moButPhe(id){ const c=CVv(id); BP={id,nguoi:null,han:c.hanTL?ngayCong(c.hanTL,-1):ngayCong(homNay(),5),y:''}; veButPhe(); }
function veButPhe(){ const c=CVv(BP.id); const ds0=S.users.filter(u=>['gd','tp'].includes(u.role)), ds1=[...new Set(ds0.filter(u=>soCua(u.org)===(c.soDV||'PT')).concat(S.users.filter(u=>u.trangThai!=='khoa'&&kiemNhiem(u.id).some(k=>soCua(k.o.id)===(c.soDV||'PT')))))], ds=ds1.length?ds1:ds0;
  const chip=(n,l)=>{ const v=ngayCong(homNay(),n); return `<button class="nut ${BP.han===v?'chinh':''}" onclick="BP.y=$('#bp-y').value;BP.han='${v}';veButPhe()">${l}</button>`; };
  hopNho(`<div class="hoi-noi"><b>Bút phê công văn đến số ${c.soDen}</b><div>${esc(c.noiGui)} – ${esc(c.trich)}</div></div>
    <label class="nhan-o">1. Ý kiến bút phê</label><textarea id="bp-y" class="o-lon" rows="2" style="font-size:15px" placeholder="Ví dụ: Giao P.TCKT chuẩn bị, trình tôi ký trả lời">${esc(BP.y)}</textarea>
    <label class="nhan-o">2. Ai chủ trì?</label><select class="o-nhap" onchange="BP.y=$('#bp-y').value;BP.nguoi=this.value;veButPhe()"><option value="">— chọn người —</option>${ds.map(u=>`<option value="${u.id}" ${BP.nguoi===u.id?'selected':''}>${esc(u.name)} – ${esc(u.title)}</option>`).join('')}</select>
    <label class="nhan-o">3. Hạn xử lý</label><div class="hang">${chip(1,'Ngày mai')}${chip(3,'3 ngày')}${chip(7,'1 tuần')}<input type="date" value="${BP.han}" onchange="BP.han=this.value" style="border:1px solid var(--vien);border-radius:6px;padding:6px"></div>
    ${c.hanTL?`<div style="margin-top:4px">Nơi gửi yêu cầu trả lời trước <b>${ngayVN(c.hanTL)}</b>.</div>`:''}
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" onclick="xongButPhe()">Giao xử lý</button></div>`); }
function xongButPhe(){ BP.y=$('#bp-y').value.trim(); if(!BP.nguoi){ toast('Chọn người chủ trì'); return; } if(typeof choGiaoNghi==='function'&&!choGiaoNghi([BP.nguoi],BP.han,null)) return; if(!BP.y){ toast('Ghi ý kiến bút phê'); return; }
  const c=CVv(BP.id); dongHopNho(); c.butPhe={u:S.me,y:BP.y,at:bayGio()}; c.chuTri=BP.nguoi; c.han=BP.han; c.status='dagiao';
  const [tid]=taoViec(`Xử lý CV đến ${c.soGoc}: ${c.trich}`.slice(0,140),[{t:'u',id:BP.nguoi}],BP.han,c.khan!=='thuong'?'cao':'tb',{desc:'Bút phê: '+BP.y});
  S.tasks.find(t=>t.id===tid).cv=c.id; c.task=tid; ghiCV(c,`Bút phê, giao ${tenNg(BP.nguoi)} chủ trì, hạn ${ngayVN(BP.han)}`); lamMoiCV(c.id); toast('Đã giao '+tenNg(BP.nguoi)); }
function baoXongDen(id){ hoiLyDo('Kết quả xử lý?', kq=>{ const c=CVv(id); c.ketQua={noi:kq,u:S.me,at:bayGio()}; c.status='xong'; baoTin([c.lanhDao],'cv',`${tenNg(S.me)} đã xử lý xong CV đến ${c.soGoc}`,{k:'cv',id}); if(c.task) datViec(c.task,'xong'); ghiCV(c,'Báo đã xử lý xong'); lamMoiCV(id); }); }
function traLoiDen(id){ const c=CVv(id); dongNgan(); moSoanCV('di',null,{traLoi:id,noiNhan:c.noiGui,trich:`V/v trả lời Công văn số ${c.soGoc} về ${c.trich.replace(/^V\/v\s*/i,'')}`}); }

/* văn thư vào sổ công văn đến */
let VS={};
function moVaoSo(){ const so=soDangXem(); VS={so,loai:'CV',noiGui:'',soGoc:'',ngayGoc:homNay(),trich:'',khan:'thuong',hanTL:'',lanhDao:(lanhDaoSo(so)[0]||{}).id||'u1',files:[],hlTu:'',hlDen:'',noiLuu:'',hanLuu:'',dienGiai:''}; veVaoSo(); }
function docVaoSo(){ ['noiGui','soGoc','ngayGoc','trich','hanTL','lanhDao','hlTu','hlDen','noiLuu','hanLuu','dienGiai'].forEach(k=>{ const e=$('#vs-'+k); if(e) VS[k]=e.value.trim(); }); }
function veVaoSo(){ const o=(k,l,type='text',ph='')=>`<label class="nhan-o">${l}</label><input id="vs-${k}" type="${type}" class="o-nhap" value="${esc(VS[k])}" placeholder="${ph}">`;
  moHop(`<div class="dau"><h2 style="margin:0">📥 Vào sổ công văn đến – ${esc(O(VS.so).name)}</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">
    ${o('noiGui','Nơi gửi','text','Ví dụ: Sở Tài chính tỉnh Gia Lai')}<div class="luoi luoi-2" style="gap:10px"><div>${o('soGoc','Số, ký hiệu','text','Ví dụ: 1234/STC-QLG')}</div><div>${o('ngayGoc','Ngày văn bản','date')}</div></div>
    <label class="nhan-o">Loại văn bản</label><select class="o-nhap" onchange="docVaoSo();VS.loai=this.value">${(typeof napLoaiVB==='function'&&napLoaiVB(),Object.entries(LOAI_CV)).map(([k,t])=>`<option value="${esc(k)}" ${VS.loai===k?'selected':''}>${esc(t)}</option>`).join('')}</select>
    <label class="nhan-o">Trích yếu</label><textarea id="vs-trich" class="o-nhap" rows="2">${esc(VS.trich)}</textarea>
    <label class="nhan-o">Diễn giải <span style="font-weight:400">– tóm tắt, lưu ý khi trình lãnh đạo</span></label><textarea id="vs-dienGiai" class="o-nhap" rows="2" placeholder="Ví dụ: Yêu cầu nộp báo cáo trước 15/12, liên quan phòng Kế toán">${esc(VS.dienGiai)}</textarea>
    <label class="nhan-o">Độ khẩn</label><div class="hang">${Object.entries(KHAN).map(([k,t])=>`<button class="nut ${VS.khan===k?'chinh':''}" onclick="docVaoSo();VS.khan='${k}';veVaoSo()">${t}</button>`).join('')}</div>
    <div class="luoi luoi-2" style="gap:10px"><div>${o('hanTL','Hạn trả lời (nếu có)','date')}</div><div><label class="nhan-o">Trình lãnh đạo</label><select id="vs-lanhDao" class="o-nhap">${lanhDaoSo(VS.so).map(u=>`<option value="${u.id}" ${VS.lanhDao===u.id?'selected':''}>${esc(u.name)} – ${esc(u.title)}</option>`).join('')}</select></div></div>
    <div class="luoi luoi-2" style="gap:10px"><div>${o('hlTu','Hiệu lực từ (nếu có)','date')}</div><div>${o('hlDen','Hiệu lực đến (nếu có)','date')}</div></div>
    <div class="luoi luoi-2" style="gap:10px"><div><label class="nhan-o">📦 Nơi lưu bản gốc (giấy)</label><input id="vs-noiLuu" class="o-nhap" list="dl-luu" value="${esc(VS.noiLuu)}" placeholder="Ví dụ: Kho VP · Tủ 2 · Kệ 3 · Hộp 05/2026">${dlLuu('dl-luu',VS.so)}</div>
      <div><label class="nhan-o">Thời hạn bảo quản</label><select id="vs-hanLuu" class="o-nhap">${optHanLuu(VS.hanLuu)}</select></div></div>
    <label class="nhan-o">Bản quét (PDF, ảnh)</label><div class="hang">${VS.files.map(f=>`<span class="nhan den">📎 ${esc(f.ten)}</span>`).join('')}<label class="nut">📎 Chọn tệp<input type="file" multiple class="an" onchange="docVaoSo();VS.files=VS.files.concat([...this.files].map(ganTep));veVaoSo()"></label></div>
    <div class="ghi-chu" style="margin-top:8px">Số đến tự cấp trong sổ ${esc(O(VS.so).name)}: <b>${soKe(VS.so,'den')}</b>. Bản thật: quét xong tải lên, hệ thống tự đọc số – ngày – nơi gửi.</div></div>
    <div class="chan"><button class="nut to" onclick="dongHop()">Huỷ</button><button class="nut chinh to" onclick="luuVaoSo()">📥 Vào sổ & trình</button></div>`); }
function luuVaoSo(){ docVaoSo(); if(!VS.noiGui||!VS.trich){ toast('Nhập nơi gửi và trích yếu'); return; }
  const c={id:uid('cv'),kind:'den',status:'trinh',loai:VS.loai||'CV',soDV:VS.so,soDen:soMoi(VS.so,'den'),ngayDen:homNay(),noiGui:VS.noiGui,soGoc:VS.soGoc||'—',ngayGoc:VS.ngayGoc,khan:VS.khan,trich:VS.trich,hanTL:VS.hanTL||null,lanhDao:VS.lanhDao,nguoiSoan:S.me,files:VS.files,dienGiai:(VS.dienGiai||'').slice(0,2000),log:[],hieuLuc:(VS.hlTu||VS.hlDen)?{tu:VS.hlTu||VS.ngayGoc||null,den:VS.hlDen||null,bai:null}:null,luu:(VS.noiLuu||VS.hanLuu)?{[VS.so]:{noi:VS.noiLuu,han:VS.hanLuu,u:S.me,at:bayGio()}}:{}};
  ghiCV(c,`Vào sổ đến số ${c.soDen}, trình ${tenNg(c.lanhDao)}${VS.noiLuu?' · lưu bản gốc: '+VS.noiLuu:''}`); S.cv.push(c); baoTin([c.lanhDao],'cv',`Công văn đến số ${c.soDen} – ${c.noiGui}: ${c.trich}`,{k:'cv',id:c.id}); dongHop(); UI.cvTab='ngoai'; UI.cvChieu='den'; UI.cvLoc='tatca'; luu(); ve(); moCV(c.id); toast('Đã vào sổ số '+c.soDen); }

/* soạn công văn (nội bộ hoặc đi) */
let SO={};
function moSoanCV(kind,id,pre){ const cu=id?CVv(id):null; const tu=(U(S.me)||{}).org;
  SO=cu?JSON.parse(JSON.stringify(cu)):Object.assign({id:null,kind,loai:'CV',trich:'',khan:'thuong',tuOrg:tu,nhan:[],canPH:kind==='noibo',hanPH:ngayCong(homNay(),7),chuTri:S.me,nguoiKy:donViPhatHanh(tu).head,files:[],noiNhan:'',traLoi:null},pre||{});
  SO_PDF=null; veSoan(); }
function docSoan(){ const t=$('#so-trich'); if(t) SO.trich=t.value; const dg=$('#so-dg'); if(dg) SO.dienGiai=dg.value; if(SO.hieuLuc){ const a=$('#so-hltu'), b=$('#so-hlden'), th=$('#so-thay'); if(a) SO.hieuLuc.tu=a.value; if(b) SO.hieuLuc.den=b.value; if(th) SO.thayThe=th.value?[th.value]:[]; } const n=$('#so-noinhan'); if(n) SO.noiNhan=n.value; const k=$('#so-ky'); if(k) SO.nguoiKy=k.value; }
function veSoan(){ const noibo=SO.kind==='noibo';
  const chip=(n,l)=>{ const v=ngayCong(homNay(),n); return `<button class="nut ${SO.hanPH===v?'chinh':''}" onclick="docSoan();SO.hanPH='${v}';veSoan()">${l}</button>`; };
  const soGui=soCua(SO.tuOrg), dsDV=thuTuCay('PT').filter(id=>id!=='CQ'&&(id!=='PT'||soGui!=='PT'));
  const kyCH=typeof kyCVCauHinh==='function'?kyCVCauHinh(SO):null;   /* bản 137: người ký theo luồng đơn vị cấu hình */
  const kyDS=[...new Set(kyCH||[...lanhDaoSo(soGui).map(u=>u.id),(O(SO.tuOrg)||{}).head,(O((U(S.me)||{}).org)||{}).head])].map(U).filter(Boolean);
  if(kyDS.length&&!kyDS.some(u=>u.id===SO.nguoiKy)) SO.nguoiKy=kyDS[0].id;
  moHop(`<div class="dau"><h2 style="margin:0">${noibo?'🏢 Soạn văn bản nội bộ':'📤 Soạn văn bản gửi ra ngoài'}</h2><button class="nut" style="margin-left:auto" onclick="dongHop()">Đóng</button></div><div class="than">
    <label class="nhan-o">1. Loại văn bản</label><div class="hang">${(typeof loaiCVDung==='function'?loaiCVDung(soGui,SO.loai):Object.entries(LOAI_CV)).map(([k,t])=>`<button class="nut ${SO.loai===k?'chinh':''}" onclick="docSoan();SO.loai='${k}';veSoan()">${esc(t)}</button>`).join('')}</div>
    ${SO.traLoi&&CVv(SO.traLoi)?`<div class="ghi-chu" style="margin-bottom:6px">📝 Trả lời công văn <b>${esc(CVv(SO.traLoi).so||CVv(SO.traLoi).soGoc)}</b> – gửi đi từ sổ <b>${esc(O(soGui).name)}</b>.</div>`:''}
    <label class="nhan-o">2. Trích yếu</label><textarea id="so-trich" class="o-nhap" rows="2" placeholder="Ví dụ: V/v báo cáo tồn kho cuối năm">${esc(SO.trich)}</textarea>
    <label class="nhan-o">Diễn giải <span style="font-weight:400">– ghi chú cho người ký, người nhận (không in vào văn bản)</span></label><textarea id="so-dg" class="o-nhap" rows="3" placeholder="Ví dụ: Lý do ban hành, căn cứ, điểm cần lưu ý, việc đơn vị phải làm…">${esc(SO.dienGiai||'')}</textarea>
    <label class="nhan-o">3. Nơi nhận</label>
    ${noibo?`<div class="hang" style="margin-bottom:6px">${soGui!=='PT'?`<button class="nut nho" onclick="docSoan();SO.nhan=['PT'];veSoan()">Tổng công ty (Ban TGĐ)</button>`:''}<button class="nut nho" onclick="docSoan();SO.nhan=S.org.filter(o=>o.loai==='Đơn vị'&&o.id!==soCua(SO.tuOrg)).map(o=>o.id);veSoan()">Tất cả đơn vị thành viên</button><button class="nut nho" onclick="docSoan();SO.nhan=con('CQ').map(o=>o.id);veSoan()">Các phòng Cơ quan Công ty</button><button class="nut nho" onclick="docSoan();SO.nhan=[];veSoan()">Bỏ chọn</button></div>
      <div class="ds-nhan">${dsDV.map(id=>{ const o=O(id); return `<label style="padding-left:${(capOrg(id)-1)*18}px"><input type="checkbox" ${SO.nhan.includes(id)?'checked':''} onchange="docSoan();SO.nhan=this.checked?[...SO.nhan,'${id}']:SO.nhan.filter(x=>x!=='${id}')"> ${id==='PT'?'Tổng công ty – Ban Tổng giám đốc':esc(o.name)} <span>(${esc(tenDauDV(o.head))})</span></label>`; }).join('')}</div>`
      :`<input id="so-noinhan" class="o-nhap" value="${esc(SO.noiNhan)}" placeholder="Ví dụ: Ngân hàng …, Sở …">`}
    ${noibo?`<label class="nhan-o">4. Có cần đơn vị phản hồi?</label><div class="hang"><button class="nut ${!SO.canPH?'chinh':''}" onclick="docSoan();SO.canPH=false;veSoan()">Không – chỉ để biết</button><button class="nut ${SO.canPH?'chinh':''}" onclick="docSoan();SO.canPH=true;veSoan()">Có – phải phản hồi</button></div>
      ${SO.canPH?`<div class="hang" style="margin-top:8px"><b>Hạn phản hồi:</b>${chip(3,'3 ngày')}${chip(7,'1 tuần')}${chip(14,'2 tuần')}<input type="date" value="${SO.hanPH}" onchange="SO.hanPH=this.value" style="border:1px solid var(--vien);border-radius:6px;padding:6px"></div>`:''}`:''}
    <label class="nhan-o">${noibo?5:4}. Độ khẩn</label><div class="hang">${Object.entries(KHAN).map(([k,t])=>`<button class="nut ${SO.khan===k?'chinh':''}" onclick="docSoan();SO.khan='${k}';veSoan()">${t}</button>`).join('')}</div>
    <label class="nhan-o">Hiệu lực văn bản</label>${(()=>{ if(SO.hieuLuc===undefined) SO.hieuLuc=LOAI_CO_HL.includes(SO.loai)?{tu:'',den:''}:null; const h=SO.hieuLuc;
      const ung=S.cv.filter(x=>x.id!==SO.id&&x.status==='phathanh'&&(x.kind==='noibo')===noibo&&!x.thayBoi).sort((a,b)=>(b.ngay||'').localeCompare(a.ngay||''));
      return `<div class="hang"><button class="nut ${!h?'chinh':''}" onclick="docSoan();SO.hieuLuc=null;veSoan()">Không áp dụng</button><button class="nut ${h?'chinh':''}" onclick="docSoan();SO.hieuLuc=SO.hieuLuc||{tu:'',den:''};veSoan()">Có hiệu lực</button></div>
      ${h?`<div class="luoi luoi-2" style="gap:10px;margin-top:6px"><div><label class="nhan-o">Từ ngày <span style="font-weight:400">(trống = ngày ký)</span></label><input id="so-hltu" type="date" class="o-nhap" value="${h.tu||''}"></div>
        <div><label class="nhan-o">Đến ngày <span style="font-weight:400">(trống = không thời hạn)</span></label><input id="so-hlden" type="date" class="o-nhap" value="${h.den||''}"></div></div>
        <label class="nhan-o">Thay thế văn bản</label><select id="so-thay" class="o-nhap"><option value="">— Không thay thế —</option>${ung.map(x=>`<option value="${x.id}" ${(SO.thayThe||[])[0]===x.id?'selected':''}>${esc(x.so)} – ${esc(x.trich.slice(0,70))}</option>`).join('')}</select>`:''}`; })()}
    ${typeof capCVHtml==='function'?capCVHtml(SO):''}
    <label class="nhan-o">${noibo?6:5}. Người ký</label><select id="so-ky" class="o-nhap">${kyDS.map(u=>`<option value="${u.id}" ${SO.nguoiKy===u.id?'selected':''}>${esc(u.name)} – ${esc(u.title)}</option>`).join('')}</select>
    <label class="nhan-o">${noibo?7:6}. Dự thảo, tệp đính kèm</label><div class="hang">${SO.files.map((f,i)=>`<span class="nhan den">📎 ${esc(f.ten)} <a onclick="docSoan();SO.files.splice(${i},1);veSoan()">✕</a></span>`).join('')}<label class="nut">📎 Chọn tệp<input type="file" multiple class="an" onchange="docSoan();SO.files=SO.files.concat([...this.files].map(nhanTepSoan));veSoan()"></label></div>
    <div class="ghi-pdf-cv">📌 <b>Bắt buộc có bản dự thảo PDF khi trình ký</b> – lãnh đạo ký và văn thư đóng số, ngày ban hành trực tiếp trên tệp PDF này. Tệp Word / Excel / ảnh gửi kèm thêm được.</div>
    ${typeof luongSoanHtml==='function'?luongSoanHtml(SO):''}
    <div class="ghi-chu" style="margin-top:8px">Lãnh đạo ký xong, <b>văn thư nhập số và ghi số vào văn bản</b> – số kế tiếp của sổ dự kiến <b>${esc(capSoThu())}</b>.</div></div>
    <div class="chan"><button class="nut to" onclick="luuSoan(false)">Lưu nháp</button>${SO.nguoiKy===S.me&&!(typeof tinhLuongCV==='function'&&tinhLuongCV(Object.assign({},SO,{nguoiSoan:S.me})).length)?'<button class="nut chinh to" onclick="luuSoan(\'ky\')">✍️ Ký & chuyển văn thư</button>':'<button class="nut chinh to" onclick="luuSoan(true)">📨 Trình ký</button>'}</div>`); }
function capSoThu(){ return maSo(SO, soKe(soCua(SO.tuOrg),'di')); }
function luuSoan(trinh){ docSoan(); SO.trich=SO.trich.trim(); SO.dienGiai=(SO.dienGiai||'').trim().slice(0,2000);
  if(!SO.trich){ toast('Nhập trích yếu'); return; }
  if(SO.hieuLuc&&SO.hieuLuc.tu&&SO.hieuLuc.den&&SO.hieuLuc.den<SO.hieuLuc.tu){ toast('Ngày hết hiệu lực phải sau ngày bắt đầu'); return; }
  if(SO.hieuLuc) SO.hieuLuc={tu:SO.hieuLuc.tu||null, den:SO.hieuLuc.den||null, bai:null}; if(!SO.hieuLuc) SO.thayThe=[];
  if(SO.kind==='noibo'&&!SO.nhan.length){ toast('Chọn nơi nhận'); return; }
  if(SO.kind==='di'&&!SO.noiNhan.trim()){ toast('Nhập nơi nhận'); return; }
  if(trinh&&!SO.files.some(laPdf)){ toast('Đính kèm bản dự thảo PDF trước khi trình ký – lãnh đạo ký trực tiếp trên tệp PDF'); return; }   /* bản 142 (UAT CV 01) */
  let c=SO.id?CVv(SO.id):null;
  if(!c){ c=Object.assign({},SO,{id:uid('cv'),status:'nhap',so:'',ngay:null,nguoiSoan:S.me,xl:{},log:[]}); S.cv.push(c); ghiCV(c,'Soạn dự thảo'); }
  else { Object.assign(c,SO,{log:c.log}); ghiCV(c,'Sửa dự thảo'); }
  if(SO.kind==='noibo') c.chuTri=c.chuTri||S.me;
  dongHop(); UI.cvTab=SO.kind==='noibo'?'noibo':'ngoai'; UI.cvChieu='di'; UI.cvSo=soCua(c.tuOrg)===soToi()||xemMoiSo()?soCua(c.tuOrg):UI.cvSo;
  if(PDF_TAM_CHO()) PDF_TAM[c.id]=PDF_TAM_CHO(true);
  if(trinh&&typeof batDauTrinhCV==='function'&&batDauTrinhCV(c)){ trinh='luong'; }
  else if(trinh==='ky'){ c.status='trinh'; luu(); ve(); moKySo(c.id); return; }
  else if(trinh){ c.status='trinh'; baoTin([c.nguoiKy],'cv',`${tenNg(S.me)} trình bạn ký: ${c.trich}`,{k:'cv',id:c.id}); ghiCV(c,'Trình ký – '+tenNg(c.nguoiKy)); toast('Đã trình '+tenNg(c.nguoiKy)+' ký'); } else toast('Đã lưu nháp');
  UI.cvLoc=trinh?'tatca':'nhap'; luu(); if(location.hash!=='#congvan'){ location.hash='#congvan'; setTimeout(()=>moCV(c.id),60); } else { ve(); moCV(c.id); } }

/* di trú (cờ S.cvSoV): tách sổ theo đơn vị, cấp số đến nội bộ cho CV đã phát hành, thêm mẫu XN Thắng Lợi trả lời TB 530 */
function cvDiTruSo(){ S.soDV=S.soDV||{}; const g0=S.soCV||{di:0,den:0};
  if(!S.soDV.PT) S.soDV.PT={di:g0.di||0,den:g0.den||0};
  dsSo().forEach((o,i)=>{ if(!S.soDV[o.id]) S.soDV[o.id]={di:6+i*4,den:38+i*11}; });
  S.cv.forEach(c=>{ if(c.kind==='den'&&!c.soDV) c.soDV='PT'; });
  S.cv.filter(c=>c.kind==='noibo'&&c.status==='phathanh'&&!c.soDen).sort((a,b)=>(a.ngay||'').localeCompare(b.ngay||'')).forEach(c=>{ c.soDen={}; soNhanCV(c).filter(so=>so!==soCua(c.tuOrg)).forEach(so=>c.soDen[so]=soMoi(so,'den')); });
  const g=CVv('cv1');
  if(g&&g.status==='phathanh'&&!CVv('cvtl1')&&O('XNTL')&&U('u6')&&U('u9')&&O(g.tuOrg)){ const ng=ngayCong(homNay(),-1), at=new Date(Date.now()-20*3600e3).toISOString();
    const c={id:'cvtl1',kind:'noibo',status:'phathanh',so:'',loai:'BC',ngay:ng,khan:'thuong',tuOrg:'XNTL',nguoiSoan:'u9',nguoiKy:'u6',
      trich:`Báo cáo kế hoạch đóng kỳ kế toán tháng 12/2026 và tồn kho cuối năm (trả lời Thông báo số ${g.so})`,nhan:[g.tuOrg],canPH:false,hanPH:null,chuTri:'u9',files:[],traLoi:'cv1',
      xl:{[g.tuOrg]:{buoc:'chuadoc'}},log:[]};
    c.so=maSo(c,soMoi('XNTL','di')); c.soDen={PT:soMoi('PT','den')};
    c.log=[{u:'u9',t:'Soạn dự thảo (trả lời TB '+g.so+')',at},{u:'u9',t:'Trình ký – '+tenNg('u6'),at},{u:'u6',t:'Ký & phát hành số '+c.so,at},{u:'u6',t:`Tự vào sổ đến ${O('PT').name}: số ${c.soDen.PT}`,at}];
    S.cv.push(c); }
}

/* bản 41: văn thư mẫu cho từng đơn vị thành viên (cấp số công văn đi) – chỉ thêm khi sổ chưa có văn thư */
function themVTMau(){ const t=bayGio();
  [['u25','Lê Thị Hoa','XNTL','PT1025','hoa.lt'],['u26','Ngô Thị Mai','NS','PT1026','mai.nt'],['u27','Trần Thị Bích','DBD','PT1027','bich.tt']].forEach(([id,name,org,ma,tk])=>{
    if(U(id)||!O(org)||coVTSo(org)) return;
    S.users.push({id,name,title:'Văn thư – '+O(org).name,org,role:'nv',ma,tk,dt:'',email:tk+'@mau.vanphongso.test',trangThai:'hoatdong',vai:['vt'],taoLuc:t,mkMacDinh:true}); }); }

/* bản 41: ⚙️ Quy tắc số — ký hiệu theo loại văn bản (quản trị / văn thư Công ty) + số kế tiếp từng sổ (văn thư sổ đó / quản trị) */
const suaMauSo = () => laQuanTri(toi())||laVTSo(S.me,'PT');
function moQuyTacSo(){ const qt=laQuanTri(toi()), sm=suaMauSo(), dsS=dsSo().filter(o=>qt||laVTSo(S.me,o.id)), vd=so=>so==='PT'?'CNTT':'VP';
  UI.qts=UI.qts||{mau:Object.assign({},S.kyHieuCV||{}), lai:soLaiNam(), dia:diaDanhVB()};
  const xem=(k,m)=>esc(apMauSo(m||KH_MAC_DINH, soKe(soToi(),'di'), k, soToi(), vd(soToi())));
  moHop(`<div class="dau"><h2 style="margin:0">⚙️ Quy tắc số công văn đi</h2><button class="nut" style="margin-left:auto" onclick="UI.qts=null;dongHop()">Đóng</button></div><div class="than">
    <label class="nhan-o">1. Ký hiệu theo loại văn bản</label>
    <div class="ghi-chu" style="margin-bottom:6px">Ghép từ: <b>{so}</b> số thứ tự · <b>{loai}</b> mã loại (CV, TB, QĐ…) · <b>{dv}</b> mã đơn vị (PT, XNTL…) · <b>{phong}</b> mã phòng soạn · <b>{nam}</b> năm. Để trống = mặc định <b>${KH_MAC_DINH}</b>.${sm?'':' <b>Chỉ quản trị hoặc văn thư Công ty sửa được.</b>'}</div>
    <table class="bang bang-qts"><thead><tr><th>Loại</th><th>Quy tắc</th><th>Ví dụ (sổ ${esc(O(soToi()).name)})</th></tr></thead><tbody>
    ${Object.entries(LOAI_CV).map(([k,t])=>`<tr><td><b>${esc(t)}</b> (${esc(k)})</td><td><input class="o-nhap" maxlength="40" ${sm?'':'disabled'} placeholder="${KH_MAC_DINH}" value="${esc(UI.qts.mau[k]||'')}" oninput="UI.qts.mau['${k}']=this.value.trim();this.closest('tr').querySelector('.vd').innerHTML=esc(apMauSo(this.value.trim()||KH_MAC_DINH,soKe(soToi(),'di'),'${k}',soToi(),'${vd(soToi())}'))"></td><td class="vd">${xem(k,UI.qts.mau[k])}</td></tr>`).join('')}
    </tbody></table>
    <label class="nhan-o">2. Địa danh ghi cạnh ngày ban hành</label>
    <div class="hang"><input class="o-nhap" maxlength="40" style="max-width:240px" ${sm?'':'disabled'} value="${esc(UI.qts.dia)}" oninput="UI.qts.dia=this.value.trim();$('#qts-ngay').textContent=(this.value.trim()||'Bình Định')+chuNgayBH().replace(/^.*?,/,',')"><span>Ví dụ: <i id="qts-ngay">${esc(chuNgayBH())}</i></span></div>
    <label class="nhan-o">3. Số thứ tự tự động</label>
    <label style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><input type="checkbox" ${UI.qts.lai?'checked':''} ${sm?'':'disabled'} onchange="UI.qts.lai=this.checked"> Đánh số lại từ 1 vào đầu mỗi năm (theo Nghị định 30/2020)</label>
    ${dsS.length?`<table class="bang bang-qts"><thead><tr><th>Sổ công văn đi</th><th>Số đã cấp gần nhất</th><th>Số kế tiếp</th></tr></thead><tbody>
    ${dsS.map(o=>{ const ke=soKe(o.id,'di'); return `<tr><td><b>${esc(o.name)}</b></td><td>${ke-1||'—'}</td><td><input class="o-nhap" type="number" min="1" step="1" inputmode="numeric" data-so="${o.id}" value="${ke}" style="max-width:110px"></td></tr>`; }).join('')}</tbody></table>
    <div class="ghi-chu" style="margin-top:6px">Số tự chạy tăng dần; văn thư vẫn sửa được số khi cấp cho từng văn bản. Đổi "Số kế tiếp" ở đây khi bắt đầu dùng app giữa năm (nối tiếp sổ giấy).</div>`:'<div class="ghi-chu">Bạn không quản sổ nào.</div>'}
    </div><div class="chan"><button class="nut to" onclick="UI.qts=null;dongHop()">Huỷ</button><button class="nut chinh to" onclick="luuQuyTacSo()">💾 Lưu quy tắc</button></div>`); }
function luuQuyTacSo(){ const q=UI.qts; if(!q) return;
  if(suaMauSo()){ const sai=Object.entries(q.mau).find(([k,m])=>m&&!m.includes('{so}')); if(sai){ toast(`Quy tắc của ${LOAI_CV[sai[0]]} phải có {so}`); return; }
    S.kyHieuCV={}; Object.entries(q.mau).forEach(([k,m])=>{ if(m) S.kyHieuCV[k]=m; }); S.soLaiNam=q.lai; S.diaDanh=q.dia||'Gia Lai'; }
  const nam=new Date().getFullYear(); let loi='';
  document.querySelectorAll('#hop input[data-so]').forEach(i=>{ const so=i.dataset.so, n=parseInt(i.value,10); if(!(n>=1)){ loi='Số kế tiếp phải là số nguyên dương'; return; }
    if(n===soKe(so,'di')) return;
    const max=Math.max(0,...S.cv.filter(x=>x.kind!=='den'&&x.so&&soCua(x.tuOrg)===so&&(!soLaiNam()||String(x.ngay||'').slice(0,4)===String(nam))).map(x=>x.soTT||parseInt(x.so,10)||0));
    if(n<=max){ loi=`${O(so).name}: số ${max} đã cấp – số kế tiếp phải lớn hơn ${max}`; return; }
    S.soDV=S.soDV||{}; const x=S.soDV[so]=S.soDV[so]||{di:0,den:0}; x.di=n-1; x.namDi=nam; if(so==='PT'&&S.soCV) S.soCV.di=x.di; });
  if(loi){ toast(loi); return; }
  UI.qts=null; luu(); dongHop(); ve(); toast('Đã lưu quy tắc số'); }
