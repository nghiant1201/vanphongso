/* ===== LUỒNG VĂN BẢN CẤU HÌNH THEO ĐƠN VỊ (bản 137, anh chốt 10/12/2026) =====
   Anh: "20 đơn vị thì luồng duyệt của họ khác nhau" · "không thể mỗi lần yêu cầu chỉnh thì mình sửa code được"
        · "chỉ cần cấp quyền cho người đó được chỉnh, vd tại văn phòng thì trưởng phòng HCNS, tại đơn vị thì cấp cho ai chỉ gán quyền này vào".
   • Quyền "cauHinhVB" (vai "Cấu hình luồng văn bản", gán theo đơn vị): sửa luồng của SỔ MÌNH. Người có quyền ở sổ Công ty (PT)
     sửa thêm MẪU CHUNG ('_mau') và xem bảng tổng hợp mọi đơn vị. Quản trị hệ thống sửa mọi sổ.
   • Mỗi sổ (đơn vị phát hành) 1 bản ghi S.luongVB = {id:sổ|'_mau', loai:{K:bật?}, cv:{'*'|K:[bước]}, ky:{'*'|K:{vai,org,u}},
     ttrDV:[bước], ttrCty:[bước] (chỉ sổ PT), u, at, ls:[10 bản trước]}. Sổ chưa có bản ghi ⇒ dùng mẫu chung.
   • Bước = {kieu: gy góp ý | kn ký nháy | td thẩm định | bq biểu quyết, vai, org?, u?, tien?}. Người làm tìm THEO VỊ TRÍ
     (nguoiVaiVB) từ người soạn + sổ ⇒ đổi người ở sơ đồ tổ chức là luồng tự theo, không phải sửa luồng.
   • Loại văn bản thêm được (S.loaiVB = {id: ký hiệu, ten, chu:'*'|sổ, macDinh:[sổ]}) – Nghị quyết (NQ) là loại đầu tiên.
   • CỐ ĐỊNH, không cấu hình: người ký ban hành → VĂN THƯ CẤP SỐ (anh chốt 05/12); luồng CHỐT lúc trình (c.luongTr / d.luong).
   • Máy chủ: luongVB / loaiVB kiểm quyền ghi bằng loiGhiLVB (gọi từ loiTaoMuc). */
const LOAI_CV_GOC = Object.assign({}, LOAI_CV);
const KIEU_VB = {gy:['💬','Góp ý'], kn:['✒️','Ký nháy'], td:['🔍','Thẩm định'], bq:['🗳️','Biểu quyết'], dy:['✅','Duyệt']};
const VAI_VB = {tpSoan:'Trưởng phòng của người soạn', gdDV:'Giám đốc đơn vị (ở Công ty: Tổng giám đốc)', phoGD:'Phó Giám đốc đơn vị (ở Công ty: Phó TGĐ)',
  ktt:'Kế toán trưởng đơn vị', hcns:'Trưởng phòng Hành chính – Nhân sự đơn vị', phong:'Trưởng một phòng (chọn phòng)', nguoi:'Một người cụ thể (chọn người)',
  tgd:'Tổng giám đốc Công ty', ct:'Chủ tịch HĐQT', hdqt:'Các thành viên HĐQT'};
const VAI_KY_VB = ['gdDV','phoGD','tpSoan','ktt','hcns','phong','nguoi','tgd','ct'];
const LVB = id => (S.luongVB||[]).find(x=>x&&x.id===id);
const cfgVB = so => LVB(so) || LVB('_mau') || {};
const tenSoVB = so => so==='_mau' ? 'Mẫu chung (đơn vị chưa cấu hình riêng dùng mẫu này)' : so==='PT' ? 'Công ty (Cơ quan Công ty)' : ((O(so)||{}).name||so);

/* ---------- quyền ---------- */
const laQTVB = nd => !!nd && (laQuanTri(nd) || (typeof laQTHT==='function' && laQTHT(nd)));
function soSuaLVB(u=S.me){ const nd=U(u); if(!nd||nd.trangThai==='khoa') return [];
  if(laQTVB(nd)) return ['_mau', ...dsSo().map(o=>o.id)];
  if(!coQuyen(nd,'cauHinhVB')) return []; const s=soCua(nd.org); return s==='PT' ? ['_mau','PT'] : [s]; }
const xemHetLVB = (u=S.me) => { const nd=U(u); return laQTVB(nd) || (coQuyen(nd,'cauHinhVB') && soCua(nd.org)==='PT'); };
const coQuyenLVB = (u=S.me) => soSuaLVB(u).length>0;
/* máy chủ gọi qua loiTaoMuc: '' = cho ghi */
function loiGhiLVB(k,v,vc,u){ const x=v||vc; if(!x) return '';
  if(k==='luongVB'){ if(!soSuaLVB(u).includes(String(x.id))) return 'Bạn không có quyền sửa luồng văn bản của '+tenSoVB(x.id); return ''; }
  if(k==='loaiVB'){ const chu=(vc&&vc.chu)||x.chu; if(!soSuaLVB(u).includes(chu==='*'?'_mau':chu)) return 'Bạn không có quyền sửa loại văn bản này'; return ''; }
  return ''; }

/* ---------- loại văn bản ---------- */
function napLoaiVB(){ (S.loaiVB||[]).forEach(x=>{ if(x&&x.id&&!(x.id in LOAI_CV_GOC)){ LOAI_CV[x.id]=x.ten; if(x.hl&&typeof LOAI_CO_HL!=='undefined'&&!LOAI_CO_HL.includes(x.id)) LOAI_CO_HL.push(x.id); } }); }
function loaiBatVB(so,k,cfg){ cfg=cfg||cfgVB(so); if(cfg.loai&&k in cfg.loai) return !!cfg.loai[k];
  if(k in LOAI_CV_GOC) return true; const x=(S.loaiVB||[]).find(l=>l.id===k); if(!x) return false;
  if(x.chu!=='*') return x.chu===so; const m=LVB('_mau'); if(m&&m.loai&&k in m.loai) return !!m.loai[k];
  return (x.macDinh||[]).includes(so); }
const loaiCuaSoVB = so => [...Object.keys(LOAI_CV_GOC), ...(S.loaiVB||[]).filter(x=>x.chu==='*'||x.chu===so||so==='_mau'&&x.chu==='*').map(x=>x.id)];
/* nút loại ở màn Soạn công văn: chỉ loại đơn vị bật (+ loại đang chọn để không mất) */
function loaiCVDung(so, giu){ napLoaiVB(); const ds=loaiCuaSoVB(so).filter(k=>loaiBatVB(so,k)||k===giu); return ds.map(k=>[k, LOAI_CV[k]||k]); }

/* ---------- tìm người theo vị trí ---------- */
function nguoiVaiVB(b, soan, so){ const nd=U(soan)||{}, dv=O(so)||{};
  const truongPhong = re => S.org.filter(o=>o.loai==='Phòng'&&soCua(o.id)===so&&re.test(o.name||'')).map(o=>o.head);
  let ds=[];
  switch(b.vai){
    case 'tpSoan': { const o=O(nd.org); ds = o&&o.loai==='Phòng' ? [o.head] : []; break; }
    case 'gdDV': ds=[dv.head]; break;
    case 'phoGD': ds=S.users.filter(u=>u.role==='gd'&&soCua(u.org)===so&&u.id!==dv.head&&/^phó/i.test(u.title||'')).map(u=>u.id); break;
    case 'ktt': ds=truongPhong(/kế toán/i); break;
    case 'hcns': ds=truongPhong(/hành chính|nhân sự|tổ chức/i); break;
    case 'phong': ds=[(O(b.org)||{}).head]; break;
    case 'nguoi': ds=[b.u]; break;
    case 'tgd': ds=[(O('PT')||{}).head]; break;
    case 'ct': { const c=typeof chuTich==='function'?chuTich():null; ds=[c&&c.id]; break; }
    case 'hdqt': ds=S.users.filter(u=>(O(u.org)||{}).loai==='Hội đồng quản trị').map(u=>u.id); break;
  }
  return [...new Set(ds.filter(id=>{ const x=id&&U(id); return x&&x.id&&x.trangThai!=='khoa'; }))]; }
const tenVaiVB = b => b.vai==='phong'&&O(b.org) ? 'Trưởng '+O(b.org).name.replace(/^Phòng /,'phòng ') : b.vai==='nguoi'&&U(b.u) ? U(b.u).name : (VAI_VB[b.vai]||b.vai);
const nhanBuocVB = b => `${(KIEU_VB[b.kieu]||KIEU_VB.gy)[1]} – ${tenVaiVB(b)}`;

/* ---------- CÔNG VĂN: luồng trước khi ký ---------- */
const buocCfgCV = (so,loai) => { const c=cfgVB(so).cv||{}; return c[loai]||c['*']||[]; };
/* người ký theo cấu hình (danh sách ứng viên); null = giữ cách cũ */
/* bản 139 (anh dặn 10/12/2026): công văn Công ty trình Chủ tịch HĐQT như tờ trình – TGĐ duyệt trước, Chủ tịch ký */
const CAP_CV = {bgd:['🏢','Ban Tổng giám đốc ký'], ct:['👔','Trình Chủ tịch HĐQT (qua TGĐ)']};
const chuTichCV = () => { const c=typeof chuTich==='function'?chuTich():null; return c&&c.id||null; };
const coCapCV = x => soCua(x.tuOrg)==='PT' && !!chuTichCV();
function capMacDinhCV(x){ const k=(cfgVB('PT').ky||{}), b=k[x.loai]||k['*']; return b&&b.vai==='ct'?'ct':'bgd'; }
function capCVHtml(x){ if(!coCapCV(x)) return ''; x.capTr=x.capTr||capMacDinhCV(x);
  return `<label class="nhan-o">Cấp trình</label><div class="hang">${Object.entries(CAP_CV).map(([k,[ic,t]])=>`<button class="nut ${x.capTr===k?'chinh':''}" onclick="docSoan();SO.capTr='${k}';SO.nguoiKy='';veSoan()">${ic} ${t}</button>`).join('')}</div>`; }
function buocTGDCV(c){ if(c.capTr!=='ct'||!coCapCV(c)) return null; const t=(O('PT')||{}).head, soan=c.nguoiSoan||S.me;
  return t&&t!==soan&&t!==c.nguoiKy ? {kieu:'dy', vai:'tgd', ten:'Tổng giám đốc', ds:[t], xong:null, phieu:{}} : null; }
function kyCVCauHinh(x){ if(coCapCV(x)){ x.capTr=x.capTr||capMacDinhCV(x); if(x.capTr==='ct') return [chuTichCV()]; }
  const so=soCua(x.tuOrg), k=(cfgVB(so).ky||{}), b=k[x.loai]||k['*']; if(!b||!b.vai||(b.vai==='ct'&&coCapCV(x)&&x.capTr==='bgd')) return null;
  const ds=nguoiVaiVB(b, x.nguoiSoan||S.me, so); return ds.length?ds:null; }
/* chốt luồng lúc trình: bỏ bước không có người, bỏ người soạn / người ký (ký là đủ) */
function tinhLuongCV(c){ const so=soCua(c.tuOrg), chon=c.chonBuoc||{};
  return buocCfgCV(so,c.loai).map((b,i)=>{ let ds=nguoiVaiVB(b,c.nguoiSoan||S.me,so).filter(u=>u!==c.nguoiKy&&(b.kieu==='bq'||u!==(c.nguoiSoan||S.me)));
    if(b.kieu!=='bq'&&ds.length>1) ds=[ds.includes(chon[i])?chon[i]:ds[0]];
    return ds.length ? {kieu:b.kieu, vai:b.vai, ten:tenVaiVB(b), ds, xong:null, phieu:{}} : null; }).filter(Boolean).concat(buocTGDCV(c)||[]); }
const buocCV = c => c && c.status==='trinh' && c.kind!=='den' ? (c.luongTr||[]).find(b=>!b.xong) || null : null;
const tenNguoiBuoc = b => b.ds.map(u=>(U(u)||{}).name||'').join(', ');
/* gọi khi trình: true = đã xử lý (có bước trước ký) */
function batDauTrinhCV(c){ c.luongTr=tinhLuongCV(c); c.status='trinh'; const b=buocCV(c); if(!b){ c.luongTr=null; return false; }
  ghiCV(c,`Trình – ${KIEU_VB[b.kieu][1].toLowerCase()}: ${tenNguoiBuoc(b)} (luồng ${c.luongTr.length} bước trước khi ${U(c.nguoiKy).name} ký)`);
  baoBuocCV(c); toast(`Đã trình – chờ ${tenNguoiBuoc(b)} ${KIEU_VB[b.kieu][1].toLowerCase()}`); return true; }
function baoBuocCV(c){ const b=buocCV(c); if(b) baoTin(b.ds.filter(u=>!(b.phieu||{})[u]),'cv',`${U(S.me).name} chuyển bạn ${KIEU_VB[b.kieu][1].toLowerCase()}: ${c.trich}`,{k:'cv',id:c.id});
  else baoTin([c.nguoiKy],'cv',`${U(c.nguoiSoan).name} trình bạn ký: ${c.trich}`,{k:'cv',id:c.id}); }
function chuoiLuongCV(c){ const L=c.luongTr||[]; if(!L.length) return '';
  return `<div class="lvb-chuoi">${L.map(b=>`<span class="lvb-mat ${b.xong?'xong':b===buocCV(c)?'dang':''}">${b.xong?'✓':KIEU_VB[b.kieu][0]} ${esc(KIEU_VB[b.kieu][1])}: ${esc(tenNguoiBuoc(b))}${b.kieu==='bq'?` (${demPhieu(b)})`:''}</span>`).join('<span>›</span>')}<span>›</span><span class="lvb-mat ${buocCV(c)?'':'dang'}">✍️ Ký: ${esc(U(c.nguoiKy).name)}</span><span>›</span><span class="lvb-mat">🔢 Văn thư cấp số</span></div>`; }
const PHIEU = {tt:['✅','Tán thành'], ktt:['⛔','Không tán thành'], yk:['💬','Ý kiến khác']};
const demPhieu = b => Object.entries(PHIEU).map(([k,[ic]])=>ic+' '+Object.values(b.phieu||{}).filter(p=>p.kq===k).length).join(' · ')+` / ${b.ds.length}`;
/* khối "Việc của bạn" */
function hdBuocCV(c){ const b=buocCV(c), me=S.me; if(!b) return '';
  const ykCu=Object.values(c.luongTr).filter(x=>x.xong&&x.xong.yk).map(x=>`<div>• <b>${esc(KIEU_VB[x.kieu][1])} – ${esc(U(x.xong.u).name)}:</b> ${esc(x.xong.yk)}</div>`).join('');
  const dau=chuoiLuongCV(c)+(ykCu?`<div class="lvb-yk">${ykCu}</div>`:'');
  if(b.ds.includes(me)&&!(b.phieu||{})[me]){
    if(b.kieu==='bq') return `${dau}<div><b>Biểu quyết</b> văn bản này – đã có ${demPhieu(b)}.</div><textarea id="lvb-yk" class="o-lon" rows="2" placeholder="Ý kiến (không bắt buộc)"></textarea>
      <div class="hang">${Object.entries(PHIEU).map(([k,[ic,t]])=>`<button class="nut ${k==='tt'?'chinh':''} to" onclick="phieuCV('${c.id}','${k}')">${ic} ${t}</button>`).join('')}</div>`;
    return `${dau}<div><b>${esc(U(c.nguoiSoan).name)}</b> chuyển bạn <b>${esc(KIEU_VB[b.kieu][1].toLowerCase())}</b> trước khi trình <b>${esc(U(c.nguoiKy).name)}</b> ký.</div>
      <textarea id="lvb-yk" class="o-lon" rows="2" placeholder="Ý kiến${b.kieu==='td'?' thẩm định':''} (không bắt buộc)"></textarea>
      <div class="hang"><button class="nut chinh to" onclick="xongBuocCV('${c.id}')">${b.kieu==='kn'?'✒️ Ký nháy & chuyển tiếp':b.kieu==='dy'?'✅ Duyệt & trình '+esc(U(c.nguoiKy).name)+' ký':'✔ Đồng ý & chuyển tiếp'}</button><button class="nut to" onclick="traBuocCV('${c.id}')">↩ Trả lại người soạn</button></div>`; }
  if([c.nguoiSoan,c.nguoiKy].includes(me)||b.ds.includes(me)) return `${dau}<div>Đang chờ <b>${esc(tenNguoiBuoc(b))}</b> ${esc(KIEU_VB[b.kieu][1].toLowerCase())}${b.kieu==='bq'?` (${demPhieu(b)})`:''}.</div>${c.nguoiSoan===me?`<button class="nut to" onclick="nhacBuocCV('${c.id}')">🔔 Nhắc</button>`:''}`;
  return ''; }
/* người ký thấy ý kiến các bước trước */
function ykTruocKyCV(c){ const L=(c.luongTr||[]).filter(b=>b.xong); if(!L.length) return '';
  return chuoiLuongCV(c)+`<div class="lvb-yk">${L.map(b=>`<div>• <b>${esc(KIEU_VB[b.kieu][1])} – ${esc(tenNguoiBuoc(b))}:</b> ${b.kieu==='bq'?esc(demPhieu(b)):'đồng ý'}${b.xong.yk&&b.kieu!=='bq'?' – '+esc(b.xong.yk):''}</div>`).join('')}</div>`; }
function sauBuocCV(c){ const b=buocCV(c); if(b){ baoBuocCV(c); return 'Đã chuyển '+tenNguoiBuoc(b); }
  ghiCV(c,'Xong các bước trước ký – trình '+U(c.nguoiKy).name+' ký'); baoBuocCV(c); return 'Đã chuyển '+U(c.nguoiKy).name+' ký'; }
function xongBuocCV(id){ const c=CVv(id), b=buocCV(c); if(!b||!b.ds.includes(S.me)) return; const yk=(($('#lvb-yk')||{}).value||'').trim().slice(0,500);
  b.xong={u:S.me,at:bayGio(),yk}; ghiCV(c,`${KIEU_VB[b.kieu][1]}: đồng ý${yk?' – '+yk:''}`); const t=sauBuocCV(c); lamMoiCV(id); toast(t); }
function phieuCV(id,kq){ const c=CVv(id), b=buocCV(c); if(!b||b.kieu!=='bq'||!b.ds.includes(S.me)) return; const yk=(($('#lvb-yk')||{}).value||'').trim().slice(0,500);
  if(kq==='yk'&&!yk){ toast('Ghi ý kiến khác'); return; }
  b.phieu=b.phieu||{}; b.phieu[S.me]={kq,yk,at:bayGio()}; ghiCV(c,`Biểu quyết: ${PHIEU[kq][1]}${yk?' – '+yk:''}`);
  let t='Đã ghi phiếu'; if(b.ds.every(u=>b.phieu[u])){ b.xong={u:S.me,at:bayGio(),yk:'Kết quả biểu quyết: '+demPhieu(b)}; ghiCV(c,b.xong.yk); t=sauBuocCV(c); }
  lamMoiCV(id); toast(t); }
function traBuocCV(id){ hoiLyDo('Lý do trả lại người soạn?', ly=>{ const c=CVv(id); c.status='nhap'; c.luongTr=null;
  baoTin([c.nguoiSoan],'cv',`${U(S.me).name} trả lại dự thảo: ${ly}`,{k:'cv',id}); ghiCV(c,'Trả lại dự thảo: '+ly); lamMoiCV(id); }); }
function nhacBuocCV(id){ const c=CVv(id); baoBuocCV(c); ghiCV(c,'Nhắc '+tenNguoiBuoc(buocCV(c))); lamMoiCV(id); toast('Đã nhắc'); }
/* xem trước luồng ở màn Soạn – chọn người khi 1 vị trí có nhiều người */
function luongSoanHtml(x){ const so=soCua(x.tuOrg), cf=buocCfgCV(so,x.loai); x.chonBuoc=x.chonBuoc||{};
  const dong=cf.map((b,i)=>{ const ds=nguoiVaiVB(b,S.me,so).filter(u=>u!==x.nguoiKy&&(b.kieu==='bq'||u!==S.me));
    if(!ds.length) return '';
    const chon=b.kieu!=='bq'&&ds.length>1?`<select class="o-nhap" style="max-width:260px;display:inline-block;margin-left:6px" onchange="docSoan();SO.chonBuoc[${i}]=this.value">${ds.map(u=>`<option value="${u}" ${x.chonBuoc[i]===u?'selected':''}>${esc(U(u).name)}</option>`).join('')}</select>`:` <b>${esc(ds.map(u=>U(u).name).join(', '))}</b>`;
    return `<div>${i+1}. ${KIEU_VB[b.kieu][0]} ${esc(KIEU_VB[b.kieu][1])} – ${esc(tenVaiVB(b))}:${chon}</div>`; }).filter(Boolean);
  const tg=buocTGDCV(Object.assign({},x,{nguoiSoan:S.me})); if(tg) dong.push(`<div>${dong.length+1}. ✅ Duyệt – Tổng giám đốc: <b>${esc(U(tg.ds[0]).name)}</b></div>`);
  return `<div class="lvb-soan"><b>Luồng duyệt của ${esc(tenSoVB(so))}${dong.length?'':': trình thẳng người ký'}</b>${dong.join('')}<div>${dong.length+1}. ✍️ Ký ban hành: <b>${esc((U(x.nguoiKy)||{}).name||'')}</b> → 🔢 văn thư cấp số</div></div>`; }

/* ---------- TỜ TRÌNH: bước thêm trong đơn vị / ở Công ty ---------- */
function buocThemTTr(d,doan){ const so=doan==='dv'?d.dv:'PT', cf=(doan==='cty'?cfgVB('PT').ttrCty:doan==='ct'?cfgVB('PT').ttrCT:cfgVB(d.dv).ttrDV)||[], chon=d.chonBuoc||{};
  return cf.filter(b=>!b.tien||(+d.kinhPhi||0)>=+b.tien).map((b,i)=>{ let ds=nguoiVaiVB(b,d.nguoiTao,so).filter(u=>u!==d.nguoiTao&&(doan!=='dv'||u!==d.nguoiKy));
    if(!ds.length) return null; const k=doan+i, u=ds.includes(chon[k])?chon[k]:ds[0];
    return {vai:'th', kieu:b.kieu==='bq'?'gy':b.kieu, u, ten:tenVaiVB(b), ky:null}; }).filter(Boolean); }
function hdThTTr(d,b,tl,nutTL,tenSau){ return `${tl}<div><b>${esc(KIEU_VB[b.kieu][1])}</b> tờ trình (${esc(b.ten)}), xong chuyển <b>${esc(tenSau)}</b>.</div>
  <textarea id="tr-yk" class="o-lon" rows="2" placeholder="Ý kiến (không bắt buộc)"></textarea>
  <div class="hang"><button class="nut chinh to" onclick="xongThTTr('${d.id}')">${b.kieu==='kn'?'✒️ Ký nháy & chuyển':'✔ Đồng ý & chuyển'} ${esc(tenSau)}</button>${nutTL}</div>`; }
function xongThTTr(id){ const d=TR(id), b=buocTr(d); if(!b||b.vai!=='th'||b.u!==S.me){ toast('Chưa tới lượt bạn'); return; }
  const yk=(($('#tr-yk')||{}).value||'').trim().slice(0,300); tienTTr(d,{at:bayGio(),anh:null,yk}); const sau=buocTr(d);
  ghiTTr(d,`${KIEU_VB[b.kieu][1]}: đồng ý${yk?' – '+yk:''}${sau?' – chuyển '+tenBuocDai(sau):''}`); sauKy(id,'Đã chuyển '+(sau?tenBuocDai(sau):'')); }

/* bản 140 (anh dặn 10/12/2026): tờ trình + đề xuất cũng tự chỉnh luồng theo đơn vị */
function kyTTrCauHinh(dv,org){ const k=(cfgVB(dv)||{}).ttrKy; if(!k||!k.vai) return null;
  const ds=nguoiVaiVB(k,S.me,dv).map(U).filter(Boolean); return ds.length?ds:null; }
/* đề xuất: chỉ luồng RIÊNG của đơn vị (không lấy mẫu chung – loại đề xuất đã có luồng chung ở Quản trị) */
function dxCuaDVLVB(dv,id){ const x=LVB(dv); const a=x&&x.dx&&x.dx[id]; return Array.isArray(a)?a:null; }
const tenVaiDXLVB = v => String(v).startsWith('u:') ? ((U(v.slice(2))||{}).name||'?')+' (chỉ định)' : (typeof VAI_DX!=='undefined'&&VAI_DX[v])||v;
function dsDXLVB(id){ const n=UI.lvb.nhap; n.dx=n.dx||{}; return n.dx[id]; }
function datDXLVB(id,bat){ const n=UI.lvb.nhap; n.dx=n.dx||{}; if(bat){ const l=LDX(id); n.dx[id]=((l.luongDV||{})[UI.lvb.so]||l.luong||[]).slice(); } else delete n.dx[id]; doiLVB(); }
function themDXLVB(id,v){ if(!v) return; const a=dsDXLVB(id); if(a&&!a.includes(v)) a.push(v); doiLVB(); }
function xoaDXLVB(id,i){ dsDXLVB(id).splice(i,1); doiLVB(); }
function doiDXLVB(id,i,d){ const a=dsDXLVB(id), j=i+d; if(j<0||j>=a.length) return; [a[i],a[j]]=[a[j],a[i]]; doiLVB(); }
function phanDXLVB(so,n,sua){ if(so==='_mau') return '<div class="lvb-trong">Luồng đề xuất đặt riêng từng đơn vị – chọn một đơn vị ở trên. Luồng chung của từng loại do Quản trị đặt ở <b>Đề nghị, Đề xuất → Loại đề xuất</b>.</div>';
  if(typeof loaiDXds!=='function') return '';
  const nguoi=nguoiSoVB(so);
  return loaiDXds().filter(l=>!l.tat).map(l=>{ const a=(n.dx||{})[l.id], rieng=Array.isArray(a), ds=rieng?a:((l.luongDV||{})[so]||l.luong||[]);
    const chip=ds.map((v,i)=>`<span class="lvb-mat ${rieng?'dang':''}">${i+1}. ${esc(tenVaiDXLVB(v))}${rieng&&sua?` <a title="Lên" onclick="doiDXLVB('${l.id}',${i},-1)">↑</a> <a title="Xuống" onclick="doiDXLVB('${l.id}',${i},1)">↓</a> <a title="Bỏ" onclick="xoaDXLVB('${l.id}',${i})">✕</a>`:''}</span>`).join('<span>›</span>')||'<span>Gửi thẳng người thực hiện, không qua duyệt</span>';
    const them=rieng&&sua?`<select class="o-nhap" style="max-width:300px" onchange="themDXLVB('${l.id}',this.value)"><option value="">＋ Thêm cấp duyệt…</option>${Object.entries(VAI_DX).filter(([k])=>!a.includes(k)).map(([k,t])=>`<option value="${k}">${esc(t)}</option>`).join('')}<optgroup label="Một người cụ thể">${nguoi.filter(u=>!a.includes('u:'+u.id)).map(u=>`<option value="u:${u.id}">${esc(u.name)} – ${esc(u.title||'')}</option>`).join('')}</optgroup></select>`:'';
    return `<div class="lvb-b lvb-dx"><div class="hang" style="gap:8px;flex-wrap:wrap;width:100%"><b>${l.ic} ${esc(l.ten)}</b>${rieng?'<span class="nhan">luồng riêng đơn vị</span>':(l.luongDV||{})[so]?'<span>(Quản trị đặt riêng)</span>':'<span>(luồng chung)</span>'}
      ${sua?`<button class="nut nho" style="margin-left:auto" onclick="datDXLVB('${l.id}',${!rieng})">${rieng?'↺ Dùng luồng chung':'✏️ Đặt luồng riêng'}</button>`:''}</div>
      <div class="lvb-chuoi" style="width:100%">${chip}<span>›</span><span class="lvb-mat">🛠️ Người thực hiện</span></div>${them}</div>`; }).join(''); }
const KY_TTR_LVB = ['gdDV','phoGD','ktt','hcns','phong','nguoi'];
function kyTTrHtmlLVB(so,n,sua){ if(so==='PT'||so==='_mau') return ''; const k=n.ttrKy||{}, dis=sua?'':'disabled';
  return `<div class="lvb-b co-dinh"><b class="lvb-so">✍️</b><span><b>Người ký tờ trình của đơn vị:</b></span><select class="o-nhap" ${dis} onchange="const v=this.value; if(v) UI.lvb.nhap.ttrKy={vai:v}; else delete UI.lvb.nhap.ttrKy; doiLVB()"><option value="">Theo mặc định (lãnh đạo đơn vị, người soạn chọn)</option>${KY_TTR_LVB.map(v=>`<option value="${v}" ${k.vai===v?'selected':''}>${esc(VAI_VB[v])}</option>`).join('')}</select>
    ${k.vai==='phong'?`<select class="o-nhap" ${dis} onchange="UI.lvb.nhap.ttrKy.org=this.value;doiLVB()"><option value="">— Chọn phòng —</option>${phongSoVB(so).map(o=>`<option value="${o.id}" ${k.org===o.id?'selected':''}>${esc(o.name)}</option>`).join('')}</select>`:''}
    ${k.vai==='nguoi'?`<select class="o-nhap" ${dis} onchange="UI.lvb.nhap.ttrKy.u=this.value;doiLVB()"><option value="">— Chọn người —</option>${nguoiSoVB(so).map(u=>`<option value="${u.id}" ${k.u===u.id?'selected':''}>${esc(u.name)} – ${esc(u.title||'')}</option>`).join('')}</select>`:''}</div>`; }

/* ---------- MÀN CẤU HÌNH ---------- */
const sao = x => JSON.parse(JSON.stringify(x||{}));
function moLVB(so,khongVe){ const ds=soSuaLVB(); if(!ds.length&&!xemHetLVB()){ toast('Bạn chưa được cấp quyền Cấu hình luồng văn bản'); return; }
  so=so||(ds.includes(soCua(toi().org))?soCua(toi().org):ds[0]||'_mau'); const goc=LVB(so);
  UI.lvb={so, rieng:!!goc||so==='_mau', nhap:sao(goc||LVB('_mau')||{}), tab:'*', thu:null, doi:false};
  ['loai','cv','ky'].forEach(k=>UI.lvb.nhap[k]=UI.lvb.nhap[k]||{}); ['ttrDV','ttrCty','ttrCT'].forEach(k=>UI.lvb.nhap[k]=UI.lvb.nhap[k]||[]);
  if(!goc&&so!=='_mau'){ delete UI.lvb.nhap.dx; delete UI.lvb.nhap.ttrKy; }   /* mẫu chung không mang luồng đề xuất / người ký riêng */
  delete UI.lvb.nhap.ls; if(khongVe) return; if(location.hash!=='#luongvb') location.hash='#luongvb'; else ve(); }
const suaDuocLVB = () => UI.lvb && soSuaLVB().includes(UI.lvb.so);
function dsBuocLVB(p){ const n=UI.lvb.nhap; if(p==='ttrDV'||p==='ttrCty'||p==='ttrCT') return n[p]=n[p]||[]; const k=p.slice(3); return n.cv[k]=n.cv[k]||[]; }
function doiLVB(){ UI.lvb.doi=true; ve(); }
function themBuocLVB(p){ dsBuocLVB(p).push({kieu:'gy',vai:'tpSoan'}); doiLVB(); }
function suaBuocLVB(p,i,k,v){ const b=dsBuocLVB(p)[i]; b[k]=k==='tien'?(Math.max(0,Math.round(+String(v).replace(/\D/g,'')||0))||null):v;
  if(k==='vai'){ delete b.org; delete b.u; } doiLVB(); }
function doiChoBuocLVB(p,i,d){ const a=dsBuocLVB(p), j=i+d; if(j<0||j>=a.length) return; [a[i],a[j]]=[a[j],a[i]]; doiLVB(); }
function xoaBuocLVB(p,i){ dsBuocLVB(p).splice(i,1); doiLVB(); }
const nguoiSoVB = so => S.users.filter(u=>u.trangThai!=='khoa'&&(so==='_mau'||soCua(u.org)===so)).sort((a,b)=>a.name.localeCompare(b.name,'vi'));
const phongSoVB = so => S.org.filter(o=>o.loai==='Phòng'&&o.head&&(so==='_mau'||soCua(o.id)===so));
function dongBuocLVB(p,b,i,n,sua){ const so=UI.lvb.so, dis=sua?'':'disabled', kieu=p.startsWith('cv:')?Object.keys(KIEU_VB):['gy','kn','td','dy'], pt=p==='ttrCty'||p==='ttrCT';
  const thieu=so!=='_mau'&&!['tpSoan'].includes(b.vai)&&!nguoiVaiVB(b,null,so).length;
  return `<div class="lvb-b ${thieu?'thieu':''}"><b class="lvb-so">${i+1}</b>
    <select class="o-nhap" ${dis} onchange="suaBuocLVB('${p}',${i},'kieu',this.value)">${kieu.map(k=>`<option value="${k}" ${b.kieu===k?'selected':''}>${KIEU_VB[k][0]} ${KIEU_VB[k][1]}</option>`).join('')}</select>
    <select class="o-nhap" ${dis} onchange="suaBuocLVB('${p}',${i},'vai',this.value)">${Object.entries(VAI_VB).filter(([k])=>b.kieu==='bq'||k!=='hdqt'||b.vai==='hdqt').map(([k,t])=>`<option value="${k}" ${b.vai===k?'selected':''}>${esc(t)}</option>`).join('')}</select>
    ${b.vai==='phong'?`<select class="o-nhap" ${dis} onchange="suaBuocLVB('${p}',${i},'org',this.value)"><option value="">— Chọn phòng —</option>${phongSoVB(pt?'PT':so).map(o=>`<option value="${o.id}" ${b.org===o.id?'selected':''}>${esc(o.name)}${so==='_mau'?' – '+esc(tenNgan(donViPhatHanh(o.id))):''}</option>`).join('')}</select>`:''}
    ${b.vai==='nguoi'?`<select class="o-nhap" ${dis} onchange="suaBuocLVB('${p}',${i},'u',this.value)"><option value="">— Chọn người —</option>${nguoiSoVB(pt?'PT':so).map(u=>`<option value="${u.id}" ${b.u===u.id?'selected':''}>${esc(u.name)} – ${esc(u.title||'')}</option>`).join('')}</select>`:''}
    ${p.startsWith('ttr')?`<label class="lvb-tien">chỉ khi kinh phí từ <input class="o-nhap" inputmode="numeric" ${dis} value="${b.tien?Number(b.tien).toLocaleString('vi-VN'):''}" placeholder="mọi mức" onchange="suaBuocLVB('${p}',${i},'tien',this.value)"> đ</label>`:''}
    ${sua?`<span class="lvb-nut"><button class="nut nho" title="Lên" onclick="doiChoBuocLVB('${p}',${i},-1)" ${i?'':'disabled'}>↑</button><button class="nut nho" title="Xuống" onclick="doiChoBuocLVB('${p}',${i},1)" ${i<n-1?'':'disabled'}>↓</button><button class="nut nho" title="Bỏ bước" onclick="xoaBuocLVB('${p}',${i})">✕ Bỏ</button></span>`:''}
    ${thieu?'<div class="lvb-canh">⚠️ Đơn vị này không có người ở vị trí này – bước sẽ bị bỏ qua. Chọn vị trí khác hoặc người cụ thể.</div>':''}</div>`; }
function khoiBuocLVB(p,sua,cuoi){ const a=dsBuocLVB(p);
  return `<div class="lvb-ds">${a.map((b,i)=>dongBuocLVB(p,b,i,a.length,sua)).join('')||'<div class="lvb-trong">Không có bước nào – đi thẳng bước kế tiếp.</div>'}
    ${sua?`<button class="nut" onclick="themBuocLVB('${p}')">＋ Thêm bước</button>`:''}${cuoi||''}</div>`; }
function trangLuongVB(){ const ds=soSuaLVB(), xh=xemHetLVB();
  if(!ds.length&&!xh) return '<div class="the">Bạn chưa được cấp quyền <b>Cấu hình luồng văn bản</b>. Nhờ Quản trị hệ thống gán vai này trong Tài khoản & phân quyền.</div>';
  if(!UI.lvb||(!ds.includes(UI.lvb.so)&&!xh)) moLVB(null,true);
  napLoaiVB(); const L=UI.lvb, so=L.so, n=L.nhap, sua=suaDuocLVB(), goc=LVB(so);
  const soXem=xh?['_mau',...dsSo().map(o=>o.id)]:ds;
  const loaiDs=loaiCuaSoVB(so), bat=loaiDs.filter(k=>loaiBatVB(so,k,n));
  if(L.tab!=='*'&&!bat.includes(L.tab)) L.tab='*';
  const kyCur=(n.ky||{})[L.tab];
  const kySel=`<div class="lvb-b co-dinh"><b class="lvb-so">✍️</b><span><b>Người ký ban hành:</b></span><select class="o-nhap" ${sua?'':'disabled'} onchange="datKyLVB(this.value)"><option value="">${L.tab==='*'?'Theo mặc định (lãnh đạo đơn vị, người soạn chọn)':'Như “Mọi loại”'}</option>${VAI_KY_VB.map(k=>`<option value="${k}" ${kyCur&&kyCur.vai===k?'selected':''}>${esc(VAI_VB[k])}</option>`).join('')}</select>
      ${kyCur&&kyCur.vai==='phong'?`<select class="o-nhap" ${sua?'':'disabled'} onchange="UI.lvb.nhap.ky['${L.tab}'].org=this.value;doiLVB()"><option value="">— Chọn phòng —</option>${phongSoVB(so).map(o=>`<option value="${o.id}" ${kyCur.org===o.id?'selected':''}>${esc(o.name)}</option>`).join('')}</select>`:''}
      ${kyCur&&kyCur.vai==='nguoi'?`<select class="o-nhap" ${sua?'':'disabled'} onchange="UI.lvb.nhap.ky['${L.tab}'].u=this.value;doiLVB()"><option value="">— Chọn người —</option>${nguoiSoVB(so).map(u=>`<option value="${u.id}" ${kyCur.u===u.id?'selected':''}>${esc(u.name)} – ${esc(u.title||'')}</option>`).join('')}</select>`:''}</div>
    <div class="lvb-b co-dinh"><b class="lvb-so">🔢</b><span><b>Văn thư cấp số, phát hành</b> – cố định, không bỏ được</span></div>`;
  const rieng=L.tab!=='*'&&n.cv[L.tab]!==undefined;
  return `${xh?bangTongLVB():''}
  <div class="the lvb">
    <div class="hang" style="gap:10px;flex-wrap:wrap"><h2 style="margin:0">📐 Luồng văn bản</h2>
      <select class="o-nhap" style="max-width:420px" onchange="if(!UI.lvb.doi||confirm('Bỏ các thay đổi chưa lưu?')) moLVB(this.value)">${soXem.map(s=>`<option value="${s}" ${s===so?'selected':''}>${s==='_mau'?'📋 ':'📒 '}${esc(tenSoVB(s))}${ds.includes(s)?'':' (chỉ xem)'}</option>`).join('')}</select></div>
    <div style="margin-top:8px">${so==='_mau'?'Mẫu chung áp dụng cho mọi đơn vị <b>chưa có luồng riêng</b>. Đơn vị bấm “Lưu” một lần là có luồng riêng, sửa tự do.'
      :goc?`Đơn vị đang dùng <b>luồng riêng</b>${goc.u?` – sửa lần cuối: <b>${esc((U(goc.u)||{}).name||'')}</b>, ${gioVN(goc.at)}`:''}.`:'Đơn vị <b>chưa có luồng riêng – đang dùng Mẫu chung</b>. Sửa rồi bấm Lưu là thành luồng riêng của đơn vị.'}</div>
    ${sua?`<div class="hang" style="margin-top:8px;gap:8px;flex-wrap:wrap"><select class="o-nhap" style="max-width:320px" onchange="if(this.value) chepLVB(this.value)"><option value="">📄 Chép luồng từ đơn vị khác…</option>${['_mau',...dsSo().map(o=>o.id)].filter(s=>s!==so&&LVB(s)).map(s=>`<option value="${s}">${esc(tenSoVB(s))}</option>`).join('')}</select>
      ${goc&&so!=='_mau'?'<button class="nut" onclick="veMauLVB()">↺ Bỏ luồng riêng, dùng lại Mẫu chung</button>':''}${(goc&&goc.ls||[]).length?`<button class="nut" onclick="moLichSuLVB()">🕘 Bản trước (${goc.ls.length})</button>`:''}</div>`:''}
  </div>
  <div class="the lvb"><h3 style="margin-top:0">1. Loại văn bản đơn vị dùng</h3>
    <div class="hang" style="gap:8px;flex-wrap:wrap">${loaiDs.map(k=>{ const x=(S.loaiVB||[]).find(l=>l.id===k), on=loaiBatVB(so,k,n);
      return `<label class="lvb-loai ${on?'on':''}"><input type="checkbox" ${on?'checked':''} ${sua?'':'disabled'} onchange="UI.lvb.nhap.loai['${k}']=this.checked;doiLVB()"> ${esc(LOAI_CV[k]||k)} <span>(${esc(k)})</span>${x&&sua&&soSuaLVB().includes(x.chu==='*'?'_mau':x.chu)?` <a title="Sửa tên" onclick="event.preventDefault();moLoaiVB('${k}')">✏️</a>`:''}</label>`; }).join('')}</div>
    ${sua?`<button class="nut" style="margin-top:8px" onclick="moLoaiVB()">＋ Thêm loại văn bản</button>`:''}
    <div class="ghi-chu" style="margin-top:6px">Bỏ tích = nút loại đó không hiện ở màn Soạn công văn của đơn vị. Ký hiệu số của loại mới sửa ở ⚙️ Quy tắc số (mặc định <b>${esc(KH_MAC_DINH)}</b>, ví dụ 12/NQPT).</div></div>
  <div class="the lvb"><h3 style="margin-top:0">2. Luồng công văn</h3>
    <div class="hang hang-loc" style="gap:6px">${['*',...bat].map(k=>`<button class="nut nho ${L.tab===k?'chinh':''}" onclick="UI.lvb.tab='${k}';ve()">${k==='*'?'Mọi loại':esc(LOAI_CV[k]||k)}${k!=='*'&&n.cv[k]!==undefined?' •':''}</button>`).join('')}</div>
    ${L.tab!=='*'?`<label style="display:block;margin:8px 0"><input type="checkbox" ${rieng?'checked':''} ${sua?'':'disabled'} onchange="if(this.checked) UI.lvb.nhap.cv['${L.tab}']=sao(UI.lvb.nhap.cv['*']||[]); else delete UI.lvb.nhap.cv['${L.tab}'];doiLVB()"> <b>${esc(LOAI_CV[L.tab])}</b> dùng luồng riêng (bỏ tích = giống “Mọi loại”)</label>`:'<div style="margin:8px 0">Các bước <b>trước khi người ký ký</b> (góp ý, ký nháy, thẩm định, biểu quyết). Áp dụng cho mọi loại chưa đặt luồng riêng.</div>'}
    ${L.tab==='*'||rieng?khoiBuocLVB('cv:'+L.tab,sua,kySel):`<div class="lvb-ds"><div class="lvb-trong">Dùng luồng “Mọi loại”.</div>${kySel}</div>`}</div>
  <div class="the lvb"><h3 style="margin-top:0">3. Luồng tờ trình</h3>
    <div>${so==='PT'?'Tờ trình của các <b>phòng Cơ quan Công ty</b>: các bước trước khi trưởng phòng ký:':'Các bước <b>trong đơn vị</b> trước khi người ký của đơn vị ký tờ trình:'}</div>
    ${khoiBuocLVB('ttrDV',sua,`<div class="lvb-b co-dinh"><b class="lvb-so">✍️</b><span><b>${so==='PT'?'Trưởng phòng':n.ttrKy&&n.ttrKy.vai?esc(VAI_VB[n.ttrKy.vai]):'Lãnh đạo đơn vị'} ký tờ trình</b> → ${so==='PT'?'':'phòng tham mưu Công ty → '}Tổng giám đốc → văn thư Công ty cấp số</span></div>`)}
    ${so!=='PT'&&so!=='_mau'?kyTTrHtmlLVB(so,n,sua):''}
    ${so==='PT'||so==='_mau'?`<div style="margin-top:10px">Các bước <b>ở Công ty</b> sau phòng tham mưu, trước Tổng giám đốc (áp dụng cho tờ trình của mọi đơn vị):</div>${so==='PT'?khoiBuocLVB('ttrCty',sua,''):'<div class="lvb-trong">Đặt ở sổ “Công ty (Cơ quan Công ty)”.</div>'}
      ${so==='PT'?`<div style="margin-top:10px">Tờ trình <b>trình Chủ tịch HĐQT</b>: các bước sau Tổng giám đốc, trước Chủ tịch ký:</div>${khoiBuocLVB('ttrCT',sua,'<div class="lvb-b co-dinh"><b class="lvb-so">👔</b><span><b>Chủ tịch HĐQT ký duyệt</b> → văn thư Công ty cấp số</span></div>')}`:''}`:''}</div>
  <div class="the lvb"><h3 style="margin-top:0">4. Luồng đề xuất</h3>
    <div style="margin-bottom:8px">Cấp duyệt từng loại đề xuất của đơn vị (sau cùng là người thực hiện). Chưa đặt riêng thì dùng luồng chung Quản trị đặt.</div>
    <div class="lvb-ds">${phanDXLVB(so,n,sua)}</div></div>
  <div class="the lvb"><h3 style="margin-top:0">5. Xem thử luồng</h3>${xemThuLVB()}</div>
  ${sua?`<div class="lvb-luu"><button class="nut to" onclick="if(!UI.lvb.doi||confirm('Bỏ các thay đổi chưa lưu?')) moLVB(UI.lvb.so)">Huỷ thay đổi</button><button class="nut chinh to" onclick="luuLVB()">💾 Lưu luồng${UI.lvb.doi?' (có thay đổi)':''}</button></div>`:''}`; }
function datKyLVB(v){ const n=UI.lvb.nhap; n.ky=n.ky||{}; if(v) n.ky[UI.lvb.tab]={vai:v}; else delete n.ky[UI.lvb.tab]; doiLVB(); }
function xemThuLVB(){ const L=UI.lvb, so=L.so; if(so==='_mau') return '<div>Chọn một đơn vị ở trên để xem thử (mẫu chung chưa gắn với người cụ thể).</div>';
  const dsU=nguoiSoVB(so); if(!L.thu||!U(L.thu)||soCua(U(L.thu).org)!==so) L.thu=(dsU.find(u=>u.role==='nv')||dsU[0]||{}).id;
  if(!L.thu) return '<div>Đơn vị chưa có tài khoản.</div>';
  const luu=S.luongVB; S.luongVB=(S.luongVB||[]).filter(x=>x.id!==so).concat([Object.assign({id:so},L.nhap)]);
  let h=''; try{
    const loai=L.tab, gia={tuOrg:U(L.thu).org, loai, nguoiSoan:L.thu, nguoiKy:null, chonBuoc:{}};
    const ky=kyCVCauHinh(gia)||lanhDaoSo(so).map(u=>u.id); gia.nguoiKy=ky[0];
    const cf=buocCfgCV(so,loai), tl=tinhLuongCV(gia);
    const dong=cf.map((b,i)=>{ const ds=nguoiVaiVB(b,L.thu,so).filter(u=>u!==gia.nguoiKy&&(b.kieu==='bq'||u!==L.thu));
      return `<div class="${ds.length?'':'chu-do'}">${i+1}. ${KIEU_VB[b.kieu][0]} ${esc(nhanBuocVB(b))}: <b>${ds.length?esc(ds.map(u=>U(u).name).join(', ')):'không có người – bỏ qua'}</b></div>`; });
    const d0={dv:so, org:U(L.thu).org, nguoiTao:L.thu, nguoiKy:(so==='PT'?(O(U(L.thu).org)||{}).head:(lanhDaoSo(so)[0]||{}).id), loai:'tgd', chuTri:'CQ-KH', kinhPhi:Infinity, chonBuoc:{}};
    const lt=typeof luongTTr==='function'?luongTTr(d0):[];
    h=`<div class="hang" style="gap:8px;flex-wrap:wrap"><span>Người soạn thử:</span><select class="o-nhap" style="max-width:360px" onchange="UI.lvb.thu=this.value;ve()">${dsU.map(u=>`<option value="${u.id}" ${u.id===L.thu?'selected':''}>${esc(u.name)} – ${esc(u.title||'')}</option>`).join('')}</select></div>
      <div style="margin-top:8px"><b>Công văn – ${esc(loai==='*'?'Công văn':LOAI_CV[loai])}</b> (${tl.length} bước trước ký):</div>${dong.join('')}
      <div>${cf.length+1}. ✍️ Ký: <b>${gia.nguoiKy?esc(U(gia.nguoiKy).name):'<span class="chu-do">không tìm được người ký</span>'}</b> → 🔢 văn thư cấp số</div>
      <div style="margin-top:8px"><b>Tờ trình</b> (kinh phí lớn nhất – mọi bước có điều kiện đều hiện):</div><div>${lt.map((b,i)=>`${i+1}. ${esc(b.vai==='th'?KIEU_VB[b.kieu][1]+' – '+b.ten:BUOC_TR[b.vai])}${b.vai==='vt'?'':': <b>'+esc(b.vai==='tm'?O(b.org).name:(U(b.u)||{}).name||'')+'</b>'}`).join('<br>')}</div>`;
  }catch(e){ h='<div class="chu-do">Không xem thử được: '+esc(e.message)+'</div>'; } finally{ S.luongVB=luu; }
  return h; }
function luuLVB(){ if(!suaDuocLVB()) return; const L=UI.lvb, so=L.so, n=sao(L.nhap), cu=LVB(so);
  const thieu=[...Object.values(n.cv||{}).flat(),...(n.ttrDV||[]),...(n.ttrCty||[]),...(n.ttrCT||[])].find(b=>(b.vai==='phong'&&!b.org)||(b.vai==='nguoi'&&!b.u));
  if(thieu){ toast('Còn bước chưa chọn phòng / người'); return; }
  Object.values(n.ky||{}).forEach(k=>{ if((k.vai==='phong'&&!k.org)||(k.vai==='nguoi'&&!k.u)) k.vai=''; }); Object.keys(n.ky||{}).forEach(k=>{ if(!n.ky[k].vai) delete n.ky[k]; });
  if(so!=='PT'){ n.ttrCty=[]; n.ttrCT=[]; } if(so==='PT'||so==='_mau'){ delete n.ttrKy; delete n.dx; }
  if(n.ttrKy&&((n.ttrKy.vai==='phong'&&!n.ttrKy.org)||(n.ttrKy.vai==='nguoi'&&!n.ttrKy.u))){ toast('Người ký tờ trình: chưa chọn phòng / người'); return; }
  const ls=cu?[{u:cu.u,at:cu.at,cfg:{loai:cu.loai,cv:cu.cv,ky:cu.ky,ttrDV:cu.ttrDV,ttrCty:cu.ttrCty,ttrCT:cu.ttrCT||[],ttrKy:cu.ttrKy||null,dx:cu.dx||{}}}].concat(cu.ls||[]).slice(0,10):[];
  const moi=Object.assign({id:so},{loai:n.loai||{},cv:n.cv||{},ky:n.ky||{},ttrDV:n.ttrDV||[],ttrCty:n.ttrCty||[],ttrCT:n.ttrCT||[],dx:n.dx||{}},n.ttrKy?{ttrKy:n.ttrKy}:{},{u:S.me,at:bayGio(),ls});
  S.luongVB=(S.luongVB||[]).filter(x=>x.id!==so).concat([moi]); ghiNK(`Sửa luồng văn bản – ${tenSoVB(so)}`); L.doi=false; luu(); ve();
  toast('Đã lưu luồng – áp dụng cho văn bản trình từ bây giờ (văn bản đang trình giữ luồng cũ)'); }
function chepLVB(tu){ const x=LVB(tu); if(!x) return; const n=sao(x); delete n.id; delete n.ls; delete n.u; delete n.at;
  if(UI.lvb.so!=='PT'){ n.ttrCty=[]; n.ttrCT=[]; } ['loai','cv','ky','dx'].forEach(k=>n[k]=n[k]||{}); ['ttrDV','ttrCty','ttrCT'].forEach(k=>n[k]=n[k]||[]);
  Object.keys(n.dx).forEach(k=>{ n.dx[k]=n.dx[k].filter(v=>!String(v).startsWith('u:')||((U(v.slice(2))&&soCua(U(v.slice(2)).org))===UI.lvb.so)); });
  /* bước "người cụ thể" / "phòng" của đơn vị khác không dùng được ⇒ bỏ chọn để người cấu hình chọn lại */
  const lam=b=>{ if(b.vai==='phong'&&b.org&&soCua(b.org)!==UI.lvb.so) b.org=''; if(b.vai==='nguoi'&&b.u&&U(b.u)&&soCua(U(b.u).org)!==UI.lvb.so) b.u=''; };
  [...Object.values(n.cv).flat(),...n.ttrDV,...n.ttrCty,...n.ttrCT,...Object.values(n.ky),...(n.ttrKy?[n.ttrKy]:[])].forEach(lam);
  UI.lvb.nhap=n; doiLVB(); toast('Đã chép luồng của '+tenSoVB(tu)+' – xem lại rồi bấm Lưu'); }
function veMauLVB(){ hoi('Bỏ luồng riêng của đơn vị này và dùng lại Mẫu chung? (bản hiện tại vẫn lấy lại được ở Thùng rác)',()=>{ const so=UI.lvb.so, cu=LVB(so); if(!cu) return;
  if(typeof boThungRac==='function') boThungRac('luongVB',cu); S.luongVB=S.luongVB.filter(x=>x.id!==so); ghiNK(`Bỏ luồng riêng – ${tenSoVB(so)}, dùng Mẫu chung`); luu(); moLVB(so); toast('Đơn vị dùng lại Mẫu chung'); }); }
function moLichSuLVB(){ const cu=LVB(UI.lvb.so); if(!cu) return;
  hopNho(`<div class="hoi-noi"><b>🕘 Các bản trước – ${esc(tenSoVB(UI.lvb.so))}</b></div>${(cu.ls||[]).map((x,i)=>`<div class="hang" style="justify-content:space-between;border-bottom:1px solid var(--vien);padding:6px 0"><span>${gioVN(x.at)} – <b>${esc((U(x.u)||{}).name||'')}</b></span><button class="nut nho" onclick="layBanLVB(${i})">Lấy lại bản này</button></div>`).join('')}
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Đóng</button></div>`); }
function layBanLVB(i){ const x=(LVB(UI.lvb.so).ls||[])[i]; if(!x) return; dongHopNho(); UI.lvb.nhap=Object.assign({loai:{},cv:{},ky:{},ttrDV:[],ttrCty:[],ttrCT:[],dx:{}},sao(x.cfg)); if(!UI.lvb.nhap.ttrKy) delete UI.lvb.nhap.ttrKy; doiLVB(); toast('Đã lấy lại bản '+gioVN(x.at)+' – bấm Lưu để áp dụng'); }
/* thêm / sửa loại văn bản */
function moLoaiVB(k){ const x=k?(S.loaiVB||[]).find(l=>l.id===k):null, so=UI.lvb.so;
  hopNho(`<div class="hoi-noi"><b>${x?'✏️ Sửa loại văn bản':'＋ Thêm loại văn bản'}</b></div>
    <label class="nhan-o">Tên loại</label><input id="lv-ten" class="o-nhap" maxlength="40" value="${esc(x?x.ten:'')}" placeholder="Ví dụ: Nghị quyết, Biên bản, Chỉ thị">
    <label class="nhan-o">Ký hiệu viết tắt (chữ in hoa, ghép vào số văn bản)</label><input id="lv-kh" class="o-nhap" maxlength="8" value="${esc(x?x.id:'')}" ${x?'disabled':''} placeholder="Ví dụ: NQ, BB, CT" oninput="this.value=this.value.toUpperCase().replace(/[^A-ZĐ0-9]/g,'')">
    <label style="display:block;margin-top:8px"><input id="lv-hl" type="checkbox" ${x&&x.hl?'checked':''}> Văn bản loại này có hiệu lực (từ ngày – đến ngày)</label>
    <div class="ghi-chu" style="margin-top:6px">${so==='_mau'?'Loại thêm ở Mẫu chung: mọi đơn vị thấy, mỗi đơn vị tự bật / tắt.':'Loại chỉ dùng cho <b>'+esc(tenSoVB(so))+'</b>.'}</div>
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Huỷ</button><button class="nut to chinh" onclick="luuLoaiVB(${x?`'${x.id}'`:'null'})">Lưu</button></div>`); }
function luuLoaiVB(k){ const ten=$('#lv-ten').value.trim(), id=k||$('#lv-kh').value.trim(), hl=$('#lv-hl').checked, so=UI.lvb.so;
  if(ten.length<2){ toast('Nhập tên loại'); return; } if(!k&&!/^[A-ZĐ][A-ZĐ0-9]{0,7}$/.test(id)){ toast('Ký hiệu từ 1–8 chữ in hoa / số'); return; }
  if(!k&&(id in LOAI_CV_GOC||(S.loaiVB||[]).some(l=>l.id===id))){ toast('Ký hiệu '+id+' đã có'); return; }
  S.loaiVB=S.loaiVB||[];
  if(k){ const x=S.loaiVB.find(l=>l.id===k); x.ten=ten; x.hl=hl; LOAI_CV[k]=ten; }
  else { S.loaiVB.push({id,ten,hl,chu:so==='_mau'?'*':so,macDinh:[]}); UI.lvb.nhap.loai[id]=true; UI.lvb.doi=true; }
  if(hl&&!LOAI_CO_HL.includes(id)) LOAI_CO_HL.push(id);
  ghiNK(`${k?'Sửa':'Thêm'} loại văn bản ${ten} (${id})`); luu(); dongHopNho(); napLoaiVB(); ve(); toast(k?'Đã sửa':'Đã thêm '+ten+(k?'':' – bấm Lưu luồng để bật cho đơn vị')); }
/* bảng tổng hợp mọi đơn vị (Công ty / quản trị) */
function bangTongLVB(){ const so=dsSo();
  const hang=so.map(o=>{ const x=LVB(o.id), cf=cfgVB(o.id), cv=(cf.cv||{})['*']||[], riengLoai=Object.keys(cf.cv||{}).filter(k=>k!=='*');
    const ky=(cf.ky||{})['*'], nv=nguoiSoVB(o.id).find(u=>u.role==='nv')||{};
    const thieu=[...cv,...(cf.ttrDV||[])].filter(b=>b.vai!=='tpSoan'&&!nguoiVaiVB(b,nv.id,o.id).length).length;
    const nLoai=loaiCuaSoVB(o.id).filter(k=>loaiBatVB(o.id,k,cf)).length;
    return `<tr onclick="moLVB('${o.id}')" style="cursor:pointer"><td><b>${esc(tenSoVB(o.id))}</b></td><td>${x?'Luồng riêng':'<span class="chu-do">Mẫu chung</span>'}</td><td>${nLoai}</td>
      <td>${cv.length} bước${riengLoai.length?' · riêng: '+riengLoai.map(k=>esc(k)).join(', '):''}</td><td>${ky?esc(VAI_VB[ky.vai]||''):'Mặc định'}</td><td>${(cf.ttrDV||[]).length} bước${x&&x.ttrKy?' · ký: '+esc(VAI_VB[x.ttrKy.vai]||''):''}</td><td>${x&&x.dx&&Object.keys(x.dx).length?Object.keys(x.dx).length+' loại riêng':'Chung'}</td>
      <td>${thieu?`<span class="chu-do">⚠️ ${thieu} bước không có người</span>`:'✓'}</td></tr>`; }).join('');
  return `<div class="the lvb"><h3 style="margin-top:0">📊 Tổng hợp luồng ${so.length} đơn vị</h3><div class="lvb-cuon"><table class="bang"><thead><tr><th>Đơn vị</th><th>Đang dùng</th><th>Số loại VB</th><th>Công văn – bước trước ký</th><th>Người ký</th><th>Tờ trình – bước trong ĐV</th><th>Đề xuất</th><th>Kiểm tra</th></tr></thead><tbody>${hang}</tbody></table></div>
    <div class="ghi-chu" style="margin-top:6px">Bấm 1 dòng để xem / sửa luồng đơn vị đó.</div></div>`; }

/* ---------- di trú (cờ S.lvbV2): vai + quyền, Nghị quyết, trưởng phòng HCNS Công ty được cấu hình ---------- */
function diTruLuongVB(){ S.vaiTro=S.vaiTro||[]; S.loaiVB=S.loaiVB||[]; S.luongVB=S.luongVB||[];
  if(!S.vaiTro.some(v=>v.id==='cauhinhvb')) S.vaiTro.push({id:'cauhinhvb',ten:'Cấu hình luồng văn bản',quyen:['cauHinhVB'],he:true,dv:true});
  if(!S.loaiVB.some(x=>x.id==='NQ')) S.loaiVB.push({id:'NQ',ten:'Nghị quyết',hl:true,chu:'*',macDinh:['PT']});
  const hc=O('CQ-HCNS'), u=hc&&S.users.find(x=>x.id===hc.head); if(u){ u.vai=u.vai||[]; if(!u.vai.includes('cauhinhvb')) u.vai.push('cauhinhvb'); } }
try{ napLoaiVB(); }catch(e){}
/* nạp lại loại văn bản thêm (đồng bộ từ máy khác) trước mỗi lần vẽ */
if(typeof ve==='function'){ const _veLVB=ve; ve=function(){ try{ napLoaiVB(); }catch(e){} return _veLVB.apply(this,arguments); }; }
if(typeof TRANG==='object') TRANG.luongvb = {ten:'Luồng văn bản', fn:()=>trangLuongVB()};
