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
const KIEU_VB = {gy:['💬','Góp ý'], kn:['✒️','Ký nháy'], ky:['✍️','Ký'], td:['🔍','Thẩm định'], bq:['🗳️','Biểu quyết'], dy:['✅','Duyệt']};
/* bản 261 (anh 15/12/2026: "người soạn là người ký nháy được ko, mình thấy thiếu"): vai 'soan' = chính người soạn – bước Ký nháy / Ký của người soạn,
   bấm Trình là mở ngay màn ký nháy (công văn: kyBuocCV, tờ trình: kyThTTr). Các vai khác vẫn tự bỏ người soạn.
   bản 262 (anh: "trưởng bộ phận ký nháy mà người soạn là trưởng bộ phận thì vẫn để người đó ký nháy" – Đổi đi): bước kiểu Ký nháy GIỮ người soạn. */
const VAI_VB = {soan:'Người soạn (tự ký nháy khi trình)', tpSoan:'Trưởng phòng của người soạn', gdDV:'Giám đốc đơn vị (ở Công ty: Tổng giám đốc)', phoGD:'Phó Giám đốc đơn vị (ở Công ty: Phó TGĐ)',
  ktt:'Kế toán trưởng đơn vị', hcns:'Trưởng phòng Hành chính – Nhân sự đơn vị', phong:'Trưởng một phòng (chọn phòng)', nguoi:'Một người cụ thể (chọn người)',
  tgd:'Tổng giám đốc Công ty', ct:'Chủ tịch HĐQT', hdqt:'Các thành viên HĐQT'};
const VAI_KY_VB = ['gdDV','phoGD','tpSoan','ktt','hcns','phong','nguoi','tgd','ct'];
const LVB = id => (S.luongVB||[]).find(x=>x&&x.id===id);
/* bản 293: bản ghi chiDX = đơn vị chỉ đặt luồng ĐỀ XUẤT (Quản trị → Loại đề xuất), văn bản vẫn theo Mẫu chung */
const LVBvb = id => { const x=LVB(id); return x&&!x.chiDX?x:null; };
const cfgVB = so => LVBvb(so) || LVB('_mau') || {};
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

/* bản 141: máy chủ kiểm ai được ghi bước luồng công văn (luongTr) – không chỉ ẩn nút
   • bắt đầu luồng: người soạn, mọi bước còn trống · trả về null: người soạn / người ký / người ở bước đang chờ, hoặc luồng đã xong
   • đi bước: chỉ bước đang chờ đổi; người trong bước ghi xong của mình (Duyệt / góp ý…) hoặc phiếu của chính mình (biểu quyết) */
function loiLuongCV(v,vc,u){ const a=v&&v.luongTr||null, b=vc&&vc.luongTr||null;
  if(JSON.stringify(a)===JSON.stringify(b)) return '';
  const trong=L=>(L||[]).every(x=>!x.xong&&!Object.keys(x.phieu||{}).length);
  if(!a||!a.length){ const dang=(b||[]).find(x=>!x.xong);
    return !dang||[vc.nguoiSoan,vc.nguoiKy].includes(u)||dang.ds.includes(u) ? '' : 'Bạn không ở bước duyệt này của công văn'; }
  if(!b||!b.length) return (v.nguoiSoan===u||(vc&&vc.nguoiSoan===u)) && trong(a) ? '' : 'Chỉ người soạn được trình công văn theo luồng';
  if(a.length!==b.length) return 'Không được đổi luồng công văn đang trình';
  const i=b.findIndex(x=>!x.xong); if(i<0) return 'Luồng công văn đã xong';
  for(let j=0;j<a.length;j++) if(j!==i&&JSON.stringify(a[j])!==JSON.stringify(b[j])) return 'Chỉ được ghi bước đang chờ duyệt';
  const m=a[i], c=b[i]; if(!c.ds.includes(u)) return 'Chưa tới lượt bạn ở luồng công văn này';
  if(JSON.stringify([m.kieu,m.vai,m.ds])!==JSON.stringify([c.kieu,c.vai,c.ds])) return 'Không được đổi người ở bước duyệt';
  const pm=m.phieu||{}, pc=c.phieu||{};
  for(const k of new Set([...Object.keys(pm),...Object.keys(pc)])) if(k!==u&&JSON.stringify(pm[k])!==JSON.stringify(pc[k])) return 'Không ghi phiếu thay người khác được';
  if(m.xong){ if(m.kieu==='bq'){ if(!m.ds.every(x=>pm[x])) return 'Chưa đủ phiếu biểu quyết'; } else if(m.xong.u!==u) return 'Không ghi thay người khác được'; }
  return ''; }

/* ---------- loại văn bản ---------- */
function napLoaiVB(){ (S.loaiVB||[]).forEach(x=>{ if(x&&x.id&&!(x.id in LOAI_CV_GOC)){ LOAI_CV[x.id]=x.ten; if(x.hl&&typeof LOAI_CO_HL!=='undefined'&&!LOAI_CO_HL.includes(x.id)) LOAI_CO_HL.push(x.id); } }); }
function loaiBatVB(so,k,cfg){ cfg=cfg||cfgVB(so); if(cfg.loai&&k in cfg.loai) return !!cfg.loai[k];
  if(k in LOAI_CV_GOC) return true; const x=(S.loaiVB||[]).find(l=>l.id===k); if(!x) return false;
  if(x.chu!=='*') return x.chu===so; const m=LVB('_mau'); if(m&&m.loai&&k in m.loai) return !!m.loai[k];
  return (x.macDinh||[]).includes(so); }
const loaiCuaSoVB = so => [...Object.keys(LOAI_CV_GOC), ...(S.loaiVB||[]).filter(x=>x.chu==='*'||x.chu===so||so==='_mau'&&x.chu==='*').map(x=>x.id)];
/* nút loại ở màn Soạn công văn: chỉ loại đơn vị bật (+ loại đang chọn để không mất) */
/* bản 142 (UAT CV 00, anh chốt 10/12/2026): bỏ Tờ trình khỏi nút loại – tờ trình soạn ở phân hệ 📑 Tờ trình; nháp cũ loại TTr vẫn giữ */
function loaiCVDung(so, giu){ napLoaiVB(); const ds=loaiCuaSoVB(so).filter(k=>(k!=='TTr'&&loaiBatVB(so,k))||k===giu); return ds.map(k=>[k, LOAI_CV[k]||k]); }

/* ---------- tìm người theo vị trí ---------- */
function nguoiVaiVB(b, soan, so){ const nd=U(soan)||{}, dv=O(so)||{};
  const truongPhong = re => S.org.filter(o=>o.loai==='Phòng'&&soCua(o.id)===so&&re.test(o.name||'')).map(o=>o.head);
  let ds=[];
  switch(b.vai){
    case 'soan': ds=[soan]; break;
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
const tenVaiVB = b => b.vai==='phong'&&O(b.org) ? 'Trưởng '+O(b.org).name.replace(/^Phòng /,'phòng ') : b.vai==='nguoi'&&U(b.u) ? tenNg(b.u) : (VAI_VB[b.vai]||b.vai);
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
/* bản 175 (anh 11/12/2026: "văn bản của Chủ tịch HĐQT phải có chữ ký thư ký HĐQT… không chỉ quyết định, có thể thông báo – cho tuỳ chỉnh"):
   mỗi bước có "Khi nào cần" (b.khi): '' luôn luôn · 'ct' chỉ khi văn bản Trình Chủ tịch HĐQT – đứng SAU Tổng giám đốc duyệt, sát trước Chủ tịch ký ·
   'chon' người soạn tick chọn khi soạn (c.chonThem[i]). Đặt ở "Mọi loại văn bản" là áp cho QĐ, TB, CV… */
const KHI_VB = {'':'Luôn luôn', ct:'Chỉ khi trình Chủ tịch HĐQT (sau Tổng giám đốc duyệt)', chon:'Người soạn chọn khi soạn (tick nếu cần)'};
const canBuocVB = (b,i,x) => !b.khi ? true : b.khi==='ct' ? (x.capTr==='ct'&&coCapCV(x)) : b.khi==='chon' ? !!(x.chonThem||{})[i] : true;
function tinhLuongCV(c){ const so=soCua(c.tuOrg), chon=c.chonBuoc||{}, cf=buocCfgCV(so,c.loai);
  const mot=(b,i)=>{ if(!canBuocVB(b,i,c)) return null; let ds=nguoiVaiVB(b,c.nguoiSoan||S.me,so).filter(u=>u!==c.nguoiKy&&(b.kieu==='bq'||b.kieu==='kn'||b.vai==='soan'||u!==(c.nguoiSoan||S.me)));
    if(b.kieu!=='bq'&&ds.length>1) ds=[ds.includes(chon[i])?chon[i]:ds[0]];
    return ds.length ? {kieu:b.kieu, vai:b.vai, ten:tenVaiVB(b), ds, xong:null, phieu:{}} : null; };
  const truoc=cf.map((b,i)=>b.khi==='ct'?null:mot(b,i)).filter(Boolean), sau=cf.map((b,i)=>b.khi==='ct'?mot(b,i):null).filter(Boolean);
  return truoc.concat(buocTGDCV(c)||[], sau); }
const buocCV = c => c && c.status==='trinh' && c.kind!=='den' ? (c.luongTr||[]).find(b=>!b.xong) || null : null;
const tenNguoiBuoc = b => b.ds.map(u=>(U(u)||{}).name||'').join(', ');
/* gọi khi trình: true = đã xử lý (có bước trước ký) */
function batDauTrinhCV(c){ c.luongTr=tinhLuongCV(c); c.status='trinh'; const b=buocCV(c); if(!b){ c.luongTr=null; return false; }
  ghiCV(c,`Trình – ${KIEU_VB[b.kieu][1].toLowerCase()}: ${tenNguoiBuoc(b)} (luồng ${c.luongTr.length} bước trước khi ${tenNg(c.nguoiKy)} ký)`);
  baoBuocCV(c); toast(`Đã trình – chờ ${tenNguoiBuoc(b)} ${KIEU_VB[b.kieu][1].toLowerCase()}`); return true; }
function baoBuocCV(c){ const b=buocCV(c); if(b) baoTin(b.ds.filter(u=>!(b.phieu||{})[u]),'cv',`${tenNg(S.me)} chuyển bạn ${KIEU_VB[b.kieu][1].toLowerCase()}: ${c.trich}`,{k:'cv',id:c.id});
  else baoTin([c.nguoiKy],'cv',`${tenNg(c.nguoiSoan)} trình bạn ký: ${c.trich}`,{k:'cv',id:c.id}); }
function chuoiLuongCV(c){ const L=c.luongTr||[]; if(!L.length) return '';
  return `<div class="lvb-chuoi">${L.map(b=>`<span class="lvb-mat ${b.xong?'xong':b===buocCV(c)?'dang':''}">${b.xong?'✓':KIEU_VB[b.kieu][0]} ${esc(KIEU_VB[b.kieu][1])}: ${esc(tenNguoiBuoc(b))}${b.kieu==='bq'?` (${demPhieu(b)})`:''}</span>`).join('<span>›</span>')}<span>›</span><span class="lvb-mat ${buocCV(c)?'':'dang'}">✍️ Ký: ${esc(tenNg(c.nguoiKy))}</span><span>›</span><span class="lvb-mat">🔢 Văn thư cấp số</span></div>`; }
const PHIEU = {tt:['✅','Tán thành'], ktt:['⛔','Không tán thành'], yk:['💬','Ý kiến khác']};
const demPhieu = b => Object.entries(PHIEU).map(([k,[ic]])=>ic+' '+Object.values(b.phieu||{}).filter(p=>p.kq===k).length).join(' · ')+` / ${b.ds.length}`;
/* khối "Việc của bạn" */
function hdBuocCV(c){ const b=buocCV(c), me=S.me; if(!b) return '';
  const ykCu=Object.values(c.luongTr).filter(x=>x.xong&&x.xong.yk).map(x=>`<div>• <b>${esc(KIEU_VB[x.kieu][1])} – ${esc(tenNg(x.xong.u))}:</b> ${esc(x.xong.yk)}</div>`).join('');
  const dau=chuoiLuongCV(c)+(ykCu?`<div class="lvb-yk">${ykCu}</div>`:'');
  if(b.ds.includes(me)&&!(b.phieu||{})[me]){
    if(b.kieu==='bq') return `${dau}<div><b>Biểu quyết</b> văn bản này – đã có ${demPhieu(b)}.</div><textarea id="lvb-yk" class="o-lon" rows="2" placeholder="Ý kiến (không bắt buộc)"></textarea>
      <div class="hang">${Object.entries(PHIEU).map(([k,[ic,t]])=>`<button class="nut ${k==='tt'?'chinh':''} to" onclick="phieuCV('${c.id}','${k}')">${ic} ${t}</button>`).join('')}</div>`;
    return `${dau}<div><b>${esc(tenNg(c.nguoiSoan))}</b> chuyển bạn <b>${esc(KIEU_VB[b.kieu][1].toLowerCase())}</b> trước khi trình <b>${esc(tenNg(c.nguoiKy))}</b> ký.</div>
      <textarea id="lvb-yk" class="o-lon" rows="2" placeholder="Ý kiến${b.kieu==='td'?' thẩm định':''} (không bắt buộc)"></textarea>
      <div class="hang"><button class="nut chinh to" onclick="${['kn','ky'].includes(b.kieu)?'kyBuocCV':'xongBuocCV'}('${c.id}')">${b.kieu==='kn'?'✒️ Ký nháy vào văn bản & chuyển tiếp':b.kieu==='ky'?'✍️ Ký vào văn bản & chuyển tiếp':b.kieu==='dy'?'✅ Duyệt & trình '+esc(tenNg(c.nguoiKy))+' ký':'✔ Đồng ý & chuyển tiếp'}</button><button class="nut to" onclick="traBuocCV('${c.id}')">↩ Trả lại người soạn</button></div>`; }
  if([c.nguoiSoan,c.nguoiKy].includes(me)||b.ds.includes(me)) return `${dau}<div>Đang chờ <b>${esc(tenNguoiBuoc(b))}</b> ${esc(KIEU_VB[b.kieu][1].toLowerCase())}${b.kieu==='bq'?` (${demPhieu(b)})`:''}.</div>${c.nguoiSoan===me?`<button class="nut to" onclick="nhacBuocCV('${c.id}')">🔔 Nhắc</button>`:''}`;
  return ''; }
/* người ký thấy ý kiến các bước trước */
function ykTruocKyCV(c){ const L=(c.luongTr||[]).filter(b=>b.xong); if(!L.length) return '';
  return chuoiLuongCV(c)+`<div class="lvb-yk">${L.map(b=>`<div>• <b>${esc(KIEU_VB[b.kieu][1])} – ${esc(tenNguoiBuoc(b))}:</b> ${b.kieu==='bq'?esc(demPhieu(b)):'đồng ý'}${b.xong.yk&&b.kieu!=='bq'?' – '+esc(b.xong.yk):''}</div>`).join('')}</div>`; }
function sauBuocCV(c){ const b=buocCV(c); if(b){ baoBuocCV(c); return 'Đã chuyển '+tenNguoiBuoc(b); }
  ghiCV(c,'Xong các bước trước ký – trình '+tenNg(c.nguoiKy)+' ký'); baoBuocCV(c); return 'Đã chuyển '+tenNg(c.nguoiKy)+' ký'; }
function xongBuocCV(id,them){ const c=CVv(id), b=buocCV(c); if(!b||!b.ds.includes(S.me)) return; const yk=((them&&them.yk!=null?them.yk:($('#lvb-yk')||{}).value)||'').trim().slice(0,500);
  b.xong={u:S.me,at:bayGio(),yk}; if(them&&them.tep) b.xong.tep=them.tep; ghiCV(c,`${KIEU_VB[b.kieu][1]}: đồng ý${them&&them.tep?' (đã ký trên '+them.tep+')':''}${yk?' – '+yk:''}`); const t=sauBuocCV(c); lamMoiCV(id); toast(t); }
/* bản 175 (anh 11/12/2026: "cho ký nháy thật… ký nháy thì kéo nhỏ để ở trên ô ký; ký thật thì để lớn bỏ vào ô ký của thư ký"):
   bước Ký nháy / Ký ⇒ đóng chữ ký thật lên PDF dự thảo (bản mới nhất), lưu tệp *_nhay.pdf vào công văn; người ký ban hành ký tiếp trên chính tệp đó.
   Ký nháy: chữ ký nhỏ, đặt sẵn phía trên ô ký ban hành · Ký: chữ ký cỡ thường, kéo vào ô ký của mình (vd thư ký HĐQT). Không có PDF ⇒ chỉ ghi nhận như cũ. */
const pdfMoiCV = c => (c.files||[]).filter(f=>f.kho&&laPdf(f)&&!/_daky\.pdf$/i.test(f.ten)&&!(c.boTep||[]).includes(f.kho)).pop() || null;   /* bản 266: c.boTep = bản ký đã huỷ */
/* bản 266 (anh 15/12/2026: "mặc định ai ký rồi xem lại nếu sai có thể huỷ để ký lại"): người vừa ký / đồng ý ở bước trước, khi người kế tiếp
   CHƯA xử lý, tự huỷ chữ ký của mình để ký lại – luồng lùi về đúng bước đó, báo người kế tiếp. */
function buocKyLaiCV(c){ if(!c||c.status!=='trinh') return -1; const a=c.luongTr||[], j=a.findIndex(b=>!b.xong), i=(j<0?a.length:j)-1; if(i<0) return -1;
  const b=a[i]; if(!b.xong||b.xong.u!==S.me||b.kieu==='bq') return -1; if(j>=0&&Object.keys(a[j].phieu||{}).length) return -1; return i; }
function kyLaiBuocCV(id){ hoi('Huỷ chữ ký / ý kiến của bạn ở bước này để làm lại? Người kế tiếp chưa xử lý nên chưa ảnh hưởng ai.',()=>{ const c=CVv(id), i=buocKyLaiCV(c); if(i<0) return; const b=c.luongTr[i];
  if(b.xong.tep){ const f=(c.files||[]).filter(x=>x.ten===b.xong.tep&&x.kho).pop(); if(f) c.boTep=[...new Set([...(c.boTep||[]),f.kho])]; }
  const sau=c.luongTr[i+1], cho=sau?sau.ds:[c.nguoiKy]; b.xong=null; b.phieu={};
  baoTin((cho||[]).filter(u=>u&&u!==S.me),'cv',`${tenNg(S.me)} huỷ ${KIEU_VB[b.kieu][1].toLowerCase()} để làm lại – tạm chưa tới lượt bạn: ${c.trich}`,{k:'cv',id});
  ghiCV(c,`Huỷ ${KIEU_VB[b.kieu][1].toLowerCase()} để làm lại`); lamMoiCV(id); toast('Đã huỷ – làm lại ở bước của bạn'); }); }
function kyBuocCV(id){ const c=CVv(id), b=buocCV(c); if(!b||!b.ds.includes(S.me)) return; const yk=(($('#lvb-yk')||{}).value||'').trim().slice(0,500), nhay=b.kieu==='kn';
  const p=pdfMoiCV(c);
  if(!p){ hoi(`Văn bản chưa có tệp PDF nên không đóng được chữ ký – chỉ ghi nhận bạn đã ${nhay?'ký nháy':'ký'} và chuyển tiếp?`,()=>xongBuocCV(id,{yk})); return; }
  moKyChung({key:'nhay:'+id, vb:{trich:c.trich,dienGiai:c.dienGiai}, canPdf:true, mau:MAU_CHO_PDF, pdfKho:p.kho, pdfTen:p.ten, duoi:'_nhay',
    tieuDe:nhay?'✒️ Ký nháy văn bản':'✍️ Ký văn bản (trước khi trình ký ban hành)', nut:nhay?'Ký nháy':'Ký',
    w:nhay?.07:.2, viTri:nhay?{x:.6,y:.6}:null,
    goi:nhay?'Chữ ký nháy để <b>nhỏ</b> – kéo tới <b>ngay phía trên ô ký</b> của người ký ban hành (thường cuối trang, bên phải). Kéo góc ◢ để to / nhỏ.'
      :'Kéo chữ ký vào <b>ô ký của bạn</b> trên văn bản (vd “THƯ KÝ HĐQT”). Kéo góc ◢ để to / nhỏ.',
    xong:dat=>{ const c2=CVv(id); if(dat.tep) c2.files=(c2.files||[]).concat([dat.tep]);   /* bản 176: chỉ nối thêm – giữ bản ký nháy của người trước */ if(PDF_TAM&&PDF_TAM[id]) delete PDF_TAM[id];
      xongBuocCV(id,{yk, tep:dat.tep&&(dat.tep.ten+chuTrangKy(dat))}); }}); }
function phieuCV(id,kq){ const c=CVv(id), b=buocCV(c); if(!b||b.kieu!=='bq'||!b.ds.includes(S.me)) return; const yk=(($('#lvb-yk')||{}).value||'').trim().slice(0,500);
  if(kq==='yk'&&!yk){ toast('Ghi ý kiến khác'); return; }
  b.phieu=b.phieu||{}; b.phieu[S.me]={kq,yk,at:bayGio()}; ghiCV(c,`Biểu quyết: ${PHIEU[kq][1]}${yk?' – '+yk:''}`);
  let t='Đã ghi phiếu'; if(b.ds.every(u=>b.phieu[u])){ b.xong={u:S.me,at:bayGio(),yk:'Kết quả biểu quyết: '+demPhieu(b)}; ghiCV(c,b.xong.yk); t=sauBuocCV(c); }
  lamMoiCV(id); toast(t); }
function traBuocCV(id){ hoiLyDo('Lý do trả lại người soạn?', ly=>{ const c=CVv(id); c.status='nhap'; c.luongTr=null;
  baoTin([c.nguoiSoan],'cv',`${tenNg(S.me)} trả lại dự thảo: ${ly}`,{k:'cv',id}); ghiCV(c,'Trả lại dự thảo: '+ly); lamMoiCV(id); }); }
function nhacBuocCV(id){ const c=CVv(id); baoBuocCV(c); ghiCV(c,'Nhắc '+tenNguoiBuoc(buocCV(c))); lamMoiCV(id); toast('Đã nhắc'); }
/* xem trước luồng ở màn Soạn – chọn người khi 1 vị trí có nhiều người */
function luongSoanHtml(x){ const so=soCua(x.tuOrg), cf=buocCfgCV(so,x.loai); x.chonBuoc=x.chonBuoc||{};
  x.chonThem=x.chonThem||{};
  const dong1=(b,i)=>{ if(b.khi==='ct'&&!canBuocVB(b,i,x)) return ''; const ds=nguoiVaiVB(b,S.me,so).filter(u=>u!==x.nguoiKy&&(b.kieu==='bq'||u!==S.me));
    if(!ds.length) return '';
    const tick=b.khi==='chon'?`<label style="margin-right:6px"><input type="checkbox" ${x.chonThem[i]?'checked':''} onchange="docSoan();SO.chonThem=SO.chonThem||{};SO.chonThem[${i}]=this.checked;veSoan()"> Qua bước</label>`:'';
    const chon=b.kieu!=='bq'&&ds.length>1?`<select class="o-nhap" style="max-width:260px;display:inline-block;margin-left:6px" onchange="docSoan();SO.chonBuoc[${i}]=this.value">${ds.map(u=>`<option value="${u}" ${x.chonBuoc[i]===u?'selected':''}>${esc(tenNg(u))}</option>`).join('')}</select>`:` <b>${esc(ds.map(u=>tenNg(u)).join(', '))}</b>`;
    const tat=b.khi==='chon'&&!x.chonThem[i];
    return `<div ${tat?'style="text-decoration:line-through"':''}>${tick}#. ${KIEU_VB[b.kieu][0]} ${esc(KIEU_VB[b.kieu][1])} – ${esc(tenVaiVB(b))}:${chon}${b.khi==='chon'?' <i>(tuỳ chọn)</i>':''}</div>`; };
  const dong=cf.map((b,i)=>b.khi==='ct'?'':dong1(b,i)).filter(Boolean);
  const tg=buocTGDCV(Object.assign({},x,{nguoiSoan:S.me})); if(tg) dong.push(`<div>#. ✅ Duyệt – Tổng giám đốc: <b>${esc(tenNg(tg.ds[0]))}</b></div>`);
  cf.forEach((b,i)=>{ if(b.khi==='ct'){ const h=dong1(b,i); if(h) dong.push(h); } });
  dong.forEach((h,k)=>{ dong[k]=h.replace('#.',(k+1)+'.'); });
  return `<div class="lvb-soan"><b>Luồng duyệt của ${esc(tenSoVB(so))}${dong.length?'':': trình thẳng người ký'}</b>${dong.join('')}<div>${dong.length+1}. ✍️ Ký ban hành: <b>${esc((U(x.nguoiKy)||{}).name||'')}</b> → 🔢 văn thư cấp số</div></div>`; }

/* ---------- TỜ TRÌNH: bước thêm trong đơn vị / ở Công ty ---------- */
function buocThemTTr(d,doan){ const so=doan==='dv'?d.dv:'PT', cf=(doan==='cty'?cfgVB('PT').ttrCty:doan==='ct'?cfgVB('PT').ttrCT:cfgVB(d.dv).ttrDV)||[], chon=d.chonBuoc||{};
  return cf.filter(b=>!b.tien||(+d.kinhPhi||0)>=+b.tien).map((b,i)=>{ let ds=nguoiVaiVB(b,d.nguoiTao,so).filter(u=>(b.vai==='soan'||b.kieu==='kn'||u!==d.nguoiTao)&&(doan!=='dv'||u!==d.nguoiKy));
    if(!ds.length) return null; const k=doan+i, u=ds.includes(chon[k])?chon[k]:ds[0];
    return {vai:'th', kieu:b.kieu==='bq'?'gy':b.kieu, u, ten:tenVaiVB(b), ky:null}; }).filter(Boolean); }
function hdThTTr(d,b,tl,nutTL,tenSau){ return `${tl}<div><b>${esc(KIEU_VB[b.kieu][1])}</b> tờ trình (${esc(b.ten)}), xong chuyển <b>${esc(tenSau)}</b>.</div>
  <textarea id="tr-yk" class="o-lon" rows="2" placeholder="Ý kiến (không bắt buộc)"></textarea>
  <div class="hang"><button class="nut chinh to" onclick="${['kn','ky'].includes(b.kieu)?'kyThTTr':'xongThTTr'}('${d.id}')">${b.kieu==='kn'?'✒️ Ký nháy vào tờ trình & chuyển':b.kieu==='ky'?'✍️ Ký vào tờ trình & chuyển':'✔ Đồng ý & chuyển'} ${esc(tenSau)}</button>${nutTL}</div>`; }
async function kyThTTr(id){ const d=TR(id), b=buocTr(d); if(!b||b.vai!=='th'||b.u!==S.me){ toast('Chưa tới lượt bạn'); return; }
  const yk=(($('#tr-yk')||{}).value||'').trim().slice(0,300), nhay=b.kieu==='kn', p=await pdfKyTTr(d); if(!p) return;
  moKyChung({key:'trnhay:'+id, vb:{trich:d.trich,dienGiai:d.noiDung}, canPdf:true, mau:MAU_CHO_PDF, pdfKho:p.kho, pdfTen:p.ten, nut:nhay?'Ký nháy':'Ký',
    tieuDe:nhay?'✒️ Ký nháy tờ trình':'✍️ Ký tờ trình', w:nhay?.07:.2, viTri:nhay?{x:.6,y:.6}:null,
    goi:nhay?'Chữ ký nháy để <b>nhỏ</b> – kéo tới <b>ngay phía trên ô ký</b>. Kéo góc ◢ để to / nhỏ.':'Kéo chữ ký vào <b>ô ký của bạn</b> trên tờ trình. Kéo góc ◢ để to / nhỏ.',
    xong:dat=>{ if(dat.tep){ d.tepKy=dat.tep; d.files.daKy=(d.files.daKy||[]).concat([dat.tep]); }
      tienTTr(d,{at:dat.at,anh:dat.anh,yk,tep:dat.tep||null}); const sau=buocTr(d);
      ghiTTr(d,`${KIEU_VB[b.kieu][1]}${dat.tep?' trên '+dat.tep.ten+chuTrangKy(dat):''}${yk?' – '+yk:''}${sau?' – chuyển '+tenBuocDai(sau):''}`); sauKy(id,'Đã ký, chuyển '+(sau?tenBuocDai(sau):'')); }}); }
function xongThTTr(id){ const d=TR(id), b=buocTr(d); if(!b||b.vai!=='th'||b.u!==S.me){ toast('Chưa tới lượt bạn'); return; }
  const yk=(($('#tr-yk')||{}).value||'').trim().slice(0,300); tienTTr(d,{at:bayGio(),anh:null,yk}); const sau=buocTr(d);
  ghiTTr(d,`${KIEU_VB[b.kieu][1]}: đồng ý${yk?' – '+yk:''}${sau?' – chuyển '+tenBuocDai(sau):''}`); sauKy(id,'Đã chuyển '+(sau?tenBuocDai(sau):'')); }

/* bản 140 (anh dặn 10/12/2026): tờ trình + đề xuất cũng tự chỉnh luồng theo đơn vị */
function kyTTrCauHinh(dv,org){ const k=(cfgVB(dv)||{}).ttrKy; if(!k||!k.vai) return null;
  const ds=nguoiVaiVB(k,S.me,dv).map(U).filter(Boolean); return ds.length?ds:null; }
/* đề xuất: chỉ luồng RIÊNG của đơn vị (không lấy mẫu chung – loại đề xuất đã có luồng chung ở Quản trị) */
/* bản 240: người thực hiện đề xuất theo đơn vị – vai, 'u:<id>' hoặc '-' (không cần); không đặt = theo loại đề xuất */
function xlCuaDVLVB(dv,id){ const x=LVB(dv); return (x&&x.dxXL&&x.dxXL[id])||null; }
function datXLLVB(id,v){ const n=UI.ldx.nhap; n.dxXL=n.dxXL||{}; if(v) n.dxXL[id]=v; else delete n.dxXL[id]; doiLDX(); }
function dxCuaDVLVB(dv,id){ const x=LVB(dv); const a=x&&x.dx&&x.dx[id]; return Array.isArray(a)?a:null; }
const tenVaiDXLVB = v => String(v).startsWith('u:') ? ((U(v.slice(2))||{}).name||'?')+' (chỉ định)' : (typeof VAI_DX!=='undefined'&&VAI_DX[v])||v;
function dsDXLVB(id){ const n=UI.ldx.nhap; n.dx=n.dx||{}; return n.dx[id]; }
function datDXLVB(id,bat){ const n=UI.ldx.nhap; n.dx=n.dx||{}; if(bat){ const l=LDX(id); n.dx[id]=((l.luongDV||{})[UI.ldx.so]||l.luong||[]).slice(); } else delete n.dx[id]; doiLDX(); }
function themDXLVB(id,v){ if(!v) return; const a=dsDXLVB(id); if(a&&!a.includes(v)) a.push(v); doiLDX(); }
function xoaDXLVB(id,i){ dsDXLVB(id).splice(i,1); doiLDX(); }
function doiDXLVB(id,i,d){ const a=dsDXLVB(id), j=i+d; if(j<0||j>=a.length) return; [a[i],a[j]]=[a[j],a[i]]; doiLDX(); }
/* ---------- MÀN CẤU HÌNH ---------- */
const sao = x => JSON.parse(JSON.stringify(x||{}));
function moLVB(so,khongVe){ const ds=soSuaLVB(); if(!ds.length&&!xemHetLVB()){ toast('Bạn chưa được cấp quyền Cấu hình luồng văn bản'); return; }
  so=so||(ds.includes(soCua(toi().org))?soCua(toi().org):ds[0]||'_mau'); const goc=LVBvb(so);
  UI.lvb={so, rieng:!!goc||so==='_mau', nhap:sao(goc||LVB('_mau')||{}), tab:'*', thu:null, doi:false};
  ['loai','cv','ky'].forEach(k=>UI.lvb.nhap[k]=UI.lvb.nhap[k]||{}); ['ttrDV','ttrCty','ttrCT'].forEach(k=>UI.lvb.nhap[k]=UI.lvb.nhap[k]||[]);
  if(!goc&&so!=='_mau'){ delete UI.lvb.nhap.dx; delete UI.lvb.nhap.ttrKy; delete UI.lvb.nhap.dxXL; }   /* mẫu chung không mang luồng đề xuất / người ký riêng */
  delete UI.lvb.nhap.ls; if(khongVe) return; if(location.hash!=='#luongvb') location.hash='#luongvb'; else ve(); }
const suaDuocLVB = () => UI.lvb && soSuaLVB().includes(UI.lvb.so);
function dsBuocLVB(p){ const n=UI.lvb.nhap; if(p==='ttrDV'||p==='ttrCty'||p==='ttrCT') return n[p]=n[p]||[]; const k=p.slice(3); return n.cv[k]=n.cv[k]||[]; }
function doiLVB(){ UI.lvb.doi=true; ve(); }
function themBuocLVB(p){ dsBuocLVB(p).push({kieu:'gy',vai:'tpSoan'}); doiLVB(); }
function suaBuocLVB(p,i,k,v){ const b=dsBuocLVB(p)[i]; b[k]=k==='tien'?(Math.max(0,Math.round(+String(v).replace(/\D/g,'')||0))||null):v;
  if(k==='vai'){ delete b.org; delete b.u; } doiLVB(); }
function doiChoBuocLVB(p,i,d){ const a=dsBuocLVB(p), j=i+d; if(j<0||j>=a.length) return; [a[i],a[j]]=[a[j],a[i]]; doiLVB(); }
function xoaBuocLVB(p,i){ dsBuocLVB(p).splice(i,1); doiLVB(); }
const nguoiSoVB = so => S.users.filter(u=>u.trangThai!=='khoa'&&!laTKHT(u)&&(so==='_mau'||soCua(u.org)===so)).sort((a,b)=>a.name.localeCompare(b.name,'vi'));
const phongSoVB = so => S.org.filter(o=>o.loai==='Phòng'&&o.head&&(so==='_mau'||soCua(o.id)===so));
/* ---------- bản 141 (anh: "phần điều chỉnh luồng làm sao để dễ sử dụng, hiện nhìn vào thấy rối"):
   màn chia 4 thẻ Công văn / Tờ trình / Đề xuất / Loại văn bản – mỗi lần 1 luồng, vẽ thành SƠ ĐỒ từ trên xuống,
   mỗi bước ghi tên người thật (theo người soạn mẫu), sửa bước trong hộp nhỏ. ---------- */
/* bản 293 (anh 16/12/2026): Luồng văn bản chỉ cho văn bản CÓ SỐ (công văn, tờ trình); luồng đề xuất (không số) chỉnh ở Quản trị → 📝 Loại đề xuất */
const MANG_LVB = {cv:['📄','Văn bản'], ttr:['📑','Tờ trình'], loai:['🗂️','Loại văn bản']};
const KY_TTR_LVB = ['gdDV','phoGD','ktt','hcns','phong','nguoi'];
const tenNguoiLVB = ds => ds.map(u=>(U(u)||{}).name).filter(Boolean).join(', ');
/* 1 ô trên sơ đồ */
function oLVB(ic, ten, ai, o){ o=o||{};
  return `<div class="lvb-n ${o.sua?'':'co-dinh'} ${o.thieu?'thieu':''}"><span class="lvb-ic">${ic}</span><div class="lvb-nd"><div><b>${ten}</b>${o.phu?` <span>· ${o.phu}</span>`:''}</div>
    ${ai!=null?`<div class="lvb-ai">${o.thieu?'⚠️ Đơn vị không có người ở vị trí này – bước sẽ bị bỏ qua':ai?'→ '+esc(ai):''}</div>`:''}${o.ghi?`<div class="lvb-ghi">${o.ghi}</div>`:''}</div>${o.nut||''}</div>`; }
const muiLVB = '<div class="lvb-mui">↓</div>';
const ghepLVB = a => a.filter(Boolean).join(muiLVB);
function nutBuocLVB(fnSua,fnLen,fnXuong,fnBo,dau,cuoi){ return `<span class="lvb-nut"><button class="nut nho" onclick="${fnSua}">✏️ Sửa</button><button class="nut nho" title="Lên" ${dau?'disabled':''} onclick="${fnLen}">↑</button><button class="nut nho" title="Xuống" ${cuoi?'disabled':''} onclick="${fnXuong}">↓</button><button class="nut nho" title="Bỏ bước" onclick="${fnBo}">✕</button></span>`; }
/* các bước sửa được của 1 đoạn luồng (công văn / tờ trình) */
function buocTlLVB(p, sua, soNguoi){ const so=UI.lvb.so, a=dsBuocLVB(p), thu=UI.lvb.thu, pt=p==='ttrCty'||p==='ttrCT', soT=pt?'PT':so;
  const o=a.map((b,i)=>{ const ds=so==='_mau'?null:nguoiVaiVB(b,thu,soT).filter(u=>b.kieu==='bq'||u!==thu), thieu=ds&&!ds.length&&b.vai!=='tpSoan';
    return oLVB((KIEU_VB[b.kieu]||KIEU_VB.gy)[0], esc((KIEU_VB[b.kieu]||KIEU_VB.gy)[1]), ds?tenNguoiLVB(ds):null,
      {sua, thieu, phu:esc(tenVaiVB(b)), ghi:b.tien?`Chỉ khi kinh phí từ <b>${Number(b.tien).toLocaleString('vi-VN')} đ</b>`:b.khi==='ct'?'Chỉ khi <b>trình Chủ tịch HĐQT</b> – đứng sau Tổng giám đốc duyệt, ngay trước Chủ tịch ký':b.khi==='chon'?'<b>Tuỳ chọn</b> – người soạn tick khi cần':'',
       nut:sua?nutBuocLVB(`moBuocLVB('${p}',${i})`,`doiChoBuocLVB('${p}',${i},-1)`,`doiChoBuocLVB('${p}',${i},1)`,`xoaBuocLVB('${p}',${i})`,!i,i===a.length-1):''}); });
  if(sua) o.push(`<button class="lvb-them" onclick="moBuocLVB('${p}',-1)">＋ Thêm bước${soNguoi?' '+soNguoi:''}</button>`);
  return o; }
/* hộp sửa 1 bước */
function moBuocLVB(p,i){ const a=dsBuocLVB(p); UI.lvb.bb={p,i,b:i<0?{kieu:'gy',vai:'tpSoan'}:sao(a[i])}; veBuocLVB(); }
function veBuocLVB(){ const {p,i,b}=UI.lvb.bb, so=UI.lvb.so, pt=p==='ttrCty'||p==='ttrCT', soT=pt?'PT':so;
  const kieu=p.startsWith('cv:')?Object.keys(KIEU_VB):['gy','kn','ky','td','dy'];
  const ds=so==='_mau'?null:nguoiVaiVB(b,UI.lvb.thu,soT);
  hopNho(`<div class="hoi-noi"><b>${i<0?'＋ Thêm bước':'✏️ Sửa bước'}</b></div>
    <label class="nhan-o">Việc ở bước này</label><div class="hang" style="gap:6px;flex-wrap:wrap">${kieu.map(k=>`<button class="nut ${b.kieu===k?'chinh':''}" onclick="UI.lvb.bb.b.kieu='${k}';if('${k}'!=='bq'&&UI.lvb.bb.b.vai==='hdqt')UI.lvb.bb.b.vai='tpSoan';veBuocLVB()">${KIEU_VB[k][0]} ${KIEU_VB[k][1]}</button>`).join('')}</div>
    <label class="nhan-o">Ai làm</label><select class="o-nhap" onchange="UI.lvb.bb.b.vai=this.value;delete UI.lvb.bb.b.org;delete UI.lvb.bb.b.u;veBuocLVB()">${Object.entries(VAI_VB).filter(([k])=>(b.kieu==='bq'||k!=='hdqt')&&(k!=='soan'||(!pt&&b.kieu!=='bq'))).map(([k,t])=>`<option value="${k}" ${b.vai===k?'selected':''}>${esc(t)}</option>`).join('')}</select>
    ${b.vai==='phong'?`<select class="o-nhap" style="margin-top:6px" onchange="UI.lvb.bb.b.org=this.value;veBuocLVB()"><option value="">— Chọn phòng —</option>${phongSoVB(soT).map(o=>`<option value="${o.id}" ${b.org===o.id?'selected':''}>${esc(o.name)}</option>`).join('')}</select>`:''}
    ${b.vai==='nguoi'?`<select class="o-nhap" style="margin-top:6px" onchange="UI.lvb.bb.b.u=this.value;veBuocLVB()"><option value="">— Chọn người —</option>${nguoiSoVB(soT).map(u=>`<option value="${u.id}" ${b.u===u.id?'selected':''}>${esc(u.name)} – ${esc(u.title||'')}</option>`).join('')}</select>`:''}
    ${p.startsWith('cv:')?`<label class="nhan-o">Khi nào cần bước này</label><select class="o-nhap" onchange="UI.lvb.bb.b.khi=this.value||undefined;veBuocLVB()">${Object.entries(KHI_VB).filter(([k])=>k!=='ct'||so==='PT'||so==='_mau').map(([k,t])=>`<option value="${k}" ${(b.khi||'')===k?'selected':''}>${esc(t)}</option>`).join('')}</select>`:''}
    ${p.startsWith('ttr')?`<label class="nhan-o">Chỉ khi kinh phí từ (đồng) – để trống = tờ trình nào cũng qua</label><input class="o-nhap" inputmode="numeric" value="${b.tien?Number(b.tien).toLocaleString('vi-VN'):''}" placeholder="mọi mức" onchange="UI.lvb.bb.b.tien=Math.max(0,Math.round(+String(this.value).replace(/\\D/g,'')||0))||null;veBuocLVB()">`:''}
    ${ds?`<div style="margin-top:8px">${ds.length?'Hiện là: <b>'+esc(tenNguoiLVB(ds))+'</b>':'<b class="chu-do">⚠️ Đơn vị không có người ở vị trí này – bước sẽ bị bỏ qua.</b>'}</div>`:''}
    <div class="hang" style="justify-content:flex-end;margin-top:10px"><button class="nut" onclick="dongHopNho()">Huỷ</button><button class="nut chinh" onclick="xongBuocLVB()">✔ Xong</button></div>`); }
function xongBuocLVB(){ const {p,i,b}=UI.lvb.bb; if(b.vai==='phong'&&!b.org){ toast('Chọn phòng'); return; } if(b.vai==='nguoi'&&!b.u){ toast('Chọn người'); return; }
  const a=dsBuocLVB(p); if(i<0) a.push(b); else a[i]=b; dongHopNho(); doiLVB(); }
/* hộp chọn người ký (công văn theo loại / tờ trình đơn vị) */
function moKyLVB(loai){ UI.lvb.kk={loai, k:sao(loai==='ttr'?UI.lvb.nhap.ttrKy:(UI.lvb.nhap.ky||{})[loai])}; veKyLVB(); }
function veKyLVB(){ const {loai,k}=UI.lvb.kk, so=UI.lvb.so, vs=loai==='ttr'?KY_TTR_LVB:VAI_KY_VB;
  hopNho(`<div class="hoi-noi"><b>✍️ ${loai==='ttr'?'Người ký tờ trình của đơn vị':'Người ký ban hành'}</b></div>
    <select class="o-nhap" onchange="UI.lvb.kk.k=this.value?{vai:this.value}:{};veKyLVB()"><option value="">${loai==='*'||loai==='ttr'?'Theo mặc định – lãnh đạo đơn vị, người soạn chọn':'Như “Mọi loại văn bản”'}</option>${vs.map(v=>`<option value="${v}" ${k.vai===v?'selected':''}>${esc(VAI_VB[v])}</option>`).join('')}</select>
    ${k.vai==='phong'?`<select class="o-nhap" style="margin-top:6px" onchange="UI.lvb.kk.k.org=this.value;veKyLVB()"><option value="">— Chọn phòng —</option>${phongSoVB(so).map(o=>`<option value="${o.id}" ${k.org===o.id?'selected':''}>${esc(o.name)}</option>`).join('')}</select>`:''}
    ${k.vai==='nguoi'?`<select class="o-nhap" style="margin-top:6px" onchange="UI.lvb.kk.k.u=this.value;veKyLVB()"><option value="">— Chọn người —</option>${nguoiSoVB(so).map(u=>`<option value="${u.id}" ${k.u===u.id?'selected':''}>${esc(u.name)} – ${esc(u.title||'')}</option>`).join('')}</select>`:''}
    <div class="hang" style="justify-content:flex-end;margin-top:10px"><button class="nut" onclick="dongHopNho()">Huỷ</button><button class="nut chinh" onclick="xongKyLVB()">✔ Xong</button></div>`); }
function xongKyLVB(){ const {loai,k}=UI.lvb.kk, n=UI.lvb.nhap; if(k.vai==='phong'&&!k.org){ toast('Chọn phòng'); return; } if(k.vai==='nguoi'&&!k.u){ toast('Chọn người'); return; }
  if(loai==='ttr'){ if(k.vai) n.ttrKy=k; else delete n.ttrKy; } else { n.ky=n.ky||{}; if(k.vai) n.ky[loai]=k; else delete n.ky[loai]; }
  dongHopNho(); doiLVB(); }
const datKyLVB = v => { const n=UI.lvb.nhap; n.ky=n.ky||{}; if(v) n.ky[UI.lvb.tab]={vai:v}; else delete n.ky[UI.lvb.tab]; doiLVB(); };
/* --- thẻ Công văn --- */
function manCVLVB(so,n,sua,bat){ const L=UI.lvb, tab=L.tab, rieng=tab!=='*'&&n.cv[tab]!==undefined, thu=L.thu;
  const kyCfg=(n.ky||{})[tab]||(tab!=='*'?(n.ky||{})['*']:null);
  const kyDs=so==='_mau'?null:kyCfg?nguoiVaiVB(kyCfg,thu,so):lanhDaoSo(so).map(u=>u.id);
  const chon=`<div class="hang lvb-chon"><span>Áp dụng cho:</span><select class="o-nhap" onchange="UI.lvb.tab=this.value;ve()">${['*',...bat].map(k=>`<option value="${k}" ${tab===k?'selected':''}>${k==='*'?'Mọi loại văn bản':esc(LOAI_CV[k]||k)+(n.cv[k]!==undefined?' – luồng riêng':'')}</option>`).join('')}</select>
    ${tab!=='*'&&sua?(rieng?`<button class="nut" onclick="delete UI.lvb.nhap.cv['${tab}'];doiLVB()">↺ Dùng luồng chung</button>`:`<button class="nut chinh" onclick="UI.lvb.nhap.cv['${tab}']=sao(UI.lvb.nhap.cv['*']||[]);doiLVB()">✏️ Đặt luồng riêng cho ${esc(LOAI_CV[tab])}</button>`):''}</div>`;
  const buoc=tab==='*'||rieng?buocTlLVB('cv:'+tab,sua):(buocCfgFromLVB(n,'*').map(b=>oLVB(KIEU_VB[b.kieu][0],esc(KIEU_VB[b.kieu][1]),so==='_mau'?null:tenNguoiLVB(nguoiVaiVB(b,thu,so)),{phu:esc(tenVaiVB(b))})));
  return `${chon}${tab!=='*'&&!rieng?`<div class="lvb-goi">${esc(LOAI_CV[tab])} đang đi theo luồng chung của mọi loại (bên dưới).</div>`:''}
    <div class="lvb-tl">${ghepLVB([oLVB('📝','Người soạn',so==='_mau'?null:(U(thu)||{}).name||''), ...buoc,
      oLVB('✍️','Ký ban hành',kyDs?tenNguoiLVB(kyDs):null,{sua, phu:kyCfg?esc(tenVaiVB(kyCfg)):'lãnh đạo đơn vị, người soạn chọn', nut:sua?`<span class="lvb-nut"><button class="nut nho" onclick="moKyLVB('${tab}')">✏️ Đổi người ký</button></span>`:''}),
      oLVB('🔢','Văn thư cấp số, phát hành',null,{phu:'cố định'})])}</div>
    ${so==='PT'?'<div class="lvb-goi">Văn bản Công ty: người soạn chọn thêm <b>Trình Chủ tịch HĐQT (qua TGĐ)</b> ở màn Soạn – khi đó Tổng giám đốc duyệt trước, Chủ tịch ký.</div>':''}`; }
const buocCfgFromLVB = (n,k) => (n.cv||{})[k]||[];
/* --- thẻ Tờ trình --- */
function manTTrLVB(so,n,sua){ const thu=UI.lvb.thu, pt=so==='PT', cty=cfgVB('PT'), mau=so==='_mau';
  const kyDs=mau?null:pt?[(O((U(thu)||{}).org)||{}).head].filter(Boolean):n.ttrKy?nguoiVaiVB(n.ttrKy,thu,so):lanhDaoSo(so).map(u=>u.id);
  const tgd=(O('PT')||{}).head, ct=typeof chuTich==='function'&&chuTich();
  const ctyFix=(cty.ttrCty||[]).map(b=>oLVB(KIEU_VB[b.kieu][0],esc(KIEU_VB[b.kieu][1]),tenNguoiLVB(nguoiVaiVB(b,thu,'PT')),{phu:esc(tenVaiVB(b))+' · Công ty đặt'}));
  const dau=[oLVB('📝','Người soạn',mau?null:(U(thu)||{}).name||''), ...buocTlLVB('ttrDV',sua),
    oLVB('✍️',pt?'Trưởng phòng ký tờ trình':'Ký tờ trình của đơn vị',kyDs?tenNguoiLVB(kyDs):null,{sua:sua&&!pt&&!mau, phu:pt?'trưởng phòng của người soạn':n.ttrKy?esc(tenVaiVB(n.ttrKy)):'lãnh đạo đơn vị, người soạn chọn',
      nut:sua&&!pt&&!mau?`<span class="lvb-nut"><button class="nut nho" onclick="moKyLVB('ttr')">✏️ Đổi người ký</button></span>`:''})];
  const giua=[oLVB('🏢','Phòng tham mưu Công ty',null,{phu:'văn thư Công ty chọn phòng chủ trì'}), ...(pt?buocTlLVB('ttrCty',sua,'ở Công ty'):ctyFix),
    oLVB('👔','Tổng giám đốc duyệt',tgd?(U(tgd)||{}).name:null)];
  const ctNhanh=pt?[...buocTlLVB('ttrCT',sua,'trước Chủ tịch'), oLVB('👔','Chủ tịch HĐQT ký duyệt',ct?ct.name:null)]
    :[...(cty.ttrCT||[]).map(b=>oLVB(KIEU_VB[b.kieu][0],esc(KIEU_VB[b.kieu][1]),tenNguoiLVB(nguoiVaiVB(b,thu,'PT')),{phu:esc(tenVaiVB(b))+' · Công ty đặt'})), oLVB('👔','Chủ tịch HĐQT ký duyệt',ct?ct.name:null)];
  return `<div class="lvb-tl">${ghepLVB([...dau, ...giua])}</div>
    <div class="lvb-nhanh"><div class="lvb-goi"><b>Nếu tờ trình trình Chủ tịch HĐQT</b> – sau Tổng giám đốc:</div><div class="lvb-tl">${ghepLVB(ctNhanh)}</div></div>
    <div class="lvb-tl" style="margin-top:6px">${oLVB('🔢','Văn thư Công ty cấp số, ban hành',null,{phu:'cố định'})}</div>
    ${!pt&&!mau?'<div class="lvb-goi">Các bước <b>ở Công ty</b> (sau phòng tham mưu, trước Chủ tịch) do Công ty đặt – ở đây chỉ xem.</div>':''}`; }
/* --- thẻ Đề xuất --- */
/* bản 292 (anh 16/12/2026 "nó có cho làm theo luồng giống bên kia để dễ điều chỉnh ko" – "Làm đi"): bảng TẤT CẢ loại đề xuất của đơn vị
   (mỗi dòng: các cấp duyệt + người cụ thể, người thực hiện, nút Sửa) và "Đổi một cấp duyệt cho mọi loại" (VD Giám đốc đơn vị → Phó TGĐ phụ trách).
   Lưu vào luongVB[sổ].dx như cũ ⇒ quyền = Cấu hình luồng văn bản của sổ đó, máy chủ kiểm bằng loiGhiLVB. */
const chuoiDXLVB = (l,so,n) => { const a=(n.dx||{})[l.id]; return Array.isArray(a)?a:((l.luongDV||{})[so]||l.luong||[]); };
function bangDXLVB(so,n,sua){ if(typeof loaiDXds!=='function') return ''; const ds=loaiDXds().filter(l=>!l.tat), thu=UI.ldx.thu, d0={dv:so, org:(U(thu)||{}).org, nguoiTao:thu, f:{}};
  const dong=ds.map(l=>{ const rieng=Array.isArray((n.dx||{})[l.id]), ch=chuoiDXLVB(l,so,n);
    const buoc=ch.map((v,i)=>{ let u=nguoiVaiDX(v,d0); if((!u||!U(u))&&v==='hcns') u=nguoiVaiDX('gd',d0); return `<span class="nhan ${u&&U(u)?'den':'do'}">${i+1}. ${esc(tenVaiDXLVB(v))}${u&&U(u)?' – <b>'+esc(tenNg(u))+'</b>':' – chưa có người'}</span>`; }).join(' ')||'<span>Không qua duyệt</span>';
    return `<tr class="${UI.ldx.dxLoai===l.id?'lvb-dx-on':''}"><td><b>${l.ic||'📝'} ${esc(l.ten)}</b><div>${rieng?'<b>Luồng riêng của đơn vị</b>':'Luồng chung'}</div></td><td><div class="hang" style="gap:4px">${buoc}</div></td>
      <td><button class="nut nho" onclick="UI.ldx.dxLoai='${l.id}';ve();setTimeout(()=>document.getElementById('lvb-dx-sua')?.scrollIntoView({block:'start'}),60)">${sua?'✏️ Sửa':'👁 Xem'}</button></td></tr>`; }).join('');
  const vaiOpt=(bo)=>Object.entries(VAI_DX).map(([k,t])=>`<option value="${k}">${esc(t)}</option>`).join('');
  return `<table class="bang lvb-dx-bang"><thead><tr><th>Loại đề xuất</th><th>Các cấp duyệt (người cụ thể theo người lập thử: ${esc((U(thu)||{}).name||'')})</th><th></th></tr></thead><tbody>${dong}</tbody></table>
    ${sua?`<div class="the" style="margin-top:10px;padding:10px"><b>🔁 Đổi một cấp duyệt cho mọi loại</b>
      <div class="hang" style="margin-top:6px;gap:6px"><span>Thay</span><select id="lvb-dx-tu" class="o-nhap" style="width:auto">${vaiOpt()}</select><span>bằng</span>
      <select id="lvb-dx-thanh" class="o-nhap" style="width:auto"><option value="">✕ Bỏ cấp này</option>${vaiOpt()}<optgroup label="Một người cụ thể">${nguoiSoVB(so).map(u=>`<option value="u:${u.id}">${esc(u.name)} – ${esc(u.title||'')}</option>`).join('')}</optgroup></select>
      <button class="nut chinh" onclick="doiHetDXLVB($('#lvb-dx-tu').value,$('#lvb-dx-thanh').value)">Áp cho mọi loại</button></div>
      <div class="lvb-goi">Chỉ đổi các loại có cấp đó; loại đang dùng luồng chung sẽ thành luồng riêng của đơn vị. Bấm <b>💾 Lưu luồng đề xuất</b> để áp dụng – đề xuất đã gửi giữ nguyên luồng cũ.</div></div>`:''}`; }
function doiHetDXLVB(tu,thanh){ if(!tu||tu===thanh) return; const n=UI.ldx.nhap, so=UI.ldx.so; n.dx=n.dx||{}; let dem=0;
  loaiDXds().filter(l=>!l.tat).forEach(l=>{ const ch=chuoiDXLVB(l,so,n); if(!ch.includes(tu)) return; dem++;
    let m=ch.map(v=>v===tu?thanh:v).filter(Boolean); m=m.filter((v,i)=>m.indexOf(v)===i); n.dx[l.id]=m; });
  if(!dem){ toast('Không loại nào có cấp “'+tenVaiDXLVB(tu)+'”'); return; } doiLDX(); toast(`Đã đổi ở ${dem} loại – bấm 💾 Lưu luồng đề xuất để áp dụng`); }
function manDXLVB(so,n,sua){ if(typeof loaiDXds!=='function') return ''; const L=UI.ldx, ds=loaiDXds().filter(l=>!l.tat);
  if(!ds.some(l=>l.id===L.dxLoai)) L.dxLoai=(ds[0]||{}).id; const l=LDX(L.dxLoai), a=(n.dx||{})[l.id], rieng=Array.isArray(a), thu=L.thu;
  const chain=rieng?a:((l.luongDV||{})[so]||l.luong||[]), d0={dv:so, org:(U(thu)||{}).org, nguoiTao:thu, f:{}};
  const oB=chain.map((v,i)=>{ let u=nguoiVaiDX(v,d0), thay=''; if((!u||!U(u))&&v==='hcns'){ u=nguoiVaiDX('gd',d0); thay=' (Giám đốc duyệt thay – đơn vị không có phòng HC-NS)'; }
    return oLVB('✅',esc(tenVaiDXLVB(v)),u&&U(u)?tenNg(u)+thay:'',{sua:rieng&&sua, thieu:!u||!U(u),
    nut:rieng&&sua?`<span class="lvb-nut"><button class="nut nho" title="Lên" ${i?'':'disabled'} onclick="doiDXLVB('${l.id}',${i},-1)">↑</button><button class="nut nho" title="Xuống" ${i<chain.length-1?'':'disabled'} onclick="doiDXLVB('${l.id}',${i},1)">↓</button><button class="nut nho" title="Bỏ" onclick="xoaDXLVB('${l.id}',${i})">✕</button></span>`:''}); });
  if(rieng&&sua) oB.push(`<select class="o-nhap lvb-them" onchange="themDXLVB('${l.id}',this.value)"><option value="">＋ Thêm cấp duyệt…</option>${Object.entries(VAI_DX).filter(([k])=>!a.includes(k)).map(([k,t])=>`<option value="${k}">${esc(t)}</option>`).join('')}<optgroup label="Một người cụ thể">${nguoiSoVB(so).filter(u=>!a.includes('u:'+u.id)).map(u=>`<option value="u:${u.id}">${esc(u.name)} – ${esc(u.title||'')}</option>`).join('')}</optgroup></select>`);
  const xlV=(n.dxXL||{})[l.id]||'', vXL=xlV==='-'?'':(xlV||l.xuLy||''), xl=vXL?nguoiVaiDX(vXL,Object.assign({loai:l.id},d0)):null;
  const chonXL=sua?`<select class="o-nhap lvb-them" title="Đổi người thực hiện cho đơn vị" onchange="datXLLVB('${l.id}',this.value)"><option value="">Theo loại đề xuất – ${esc(l.xuLy?tenVaiDXLVB(l.xuLy):'không cần')}</option><option value="-" ${xlV==='-'?'selected':''}>Không cần – duyệt xong là hoàn tất</option>${Object.entries(VAI_DX).map(([k,t])=>`<option value="${k}" ${xlV===k?'selected':''}>${esc(t)}</option>`).join('')}<optgroup label="Một người cụ thể">${nguoiSoVB(so).map(u=>`<option value="u:${u.id}" ${xlV==='u:'+u.id?'selected':''}>${esc(u.name)} – ${esc(u.title||'')}</option>`).join('')}${xlV.startsWith('u:')&&!nguoiSoVB(so).some(u=>'u:'+u.id===xlV)?`<option value="${esc(xlV)}" selected>${esc(tenVaiDXLVB(xlV))}</option>`:''}</optgroup></select>`:'';
  return bangDXLVB(so,n,sua)+`<h3 id="lvb-dx-sua" style="margin:14px 0 6px">${sua?'✏️ Sửa':'👁 Xem'} chi tiết một loại</h3><div class="hang lvb-chon"><span>Loại đề xuất:</span><select class="o-nhap" onchange="UI.ldx.dxLoai=this.value;ve()">${ds.map(x=>`<option value="${x.id}" ${x.id===l.id?'selected':''}>${x.ic} ${esc(x.ten)}${(n.dx||{})[x.id]?' – luồng riêng':''}</option>`).join('')}</select>
    ${sua?(rieng?`<button class="nut" onclick="datDXLVB('${l.id}',false)">↺ Dùng luồng chung</button>`:`<button class="nut chinh" onclick="datDXLVB('${l.id}',true)">✏️ Đặt luồng riêng cho đơn vị</button>`):''}</div>
    ${rieng?'':`<div class="lvb-goi">Đang dùng <b>luồng chung</b>${(l.luongDV||{})[so]?' (Quản trị đặt riêng cho đơn vị)':''}. Bấm “Đặt luồng riêng” để sửa cho đơn vị mình.</div>`}
    <div class="lvb-tl">${ghepLVB([oLVB(l.ic||'📝','Người lập đề xuất',(U(thu)||{}).name||''), ...(oB.length?oB:[oLVB('➡️','Không qua duyệt – gửi thẳng người thực hiện',null)]), oLVB('🛠️','Người thực hiện',vXL?(xl&&U(xl)?tenNg(xl):''):'Không cần',{phu:xlV?(xlV==='-'?'đơn vị đặt: không cần':'đơn vị đặt: '+esc(tenVaiDXLVB(xlV))):'theo loại đề xuất'+(vXL?' – '+esc(tenVaiDXLVB(vXL)):''), thieu:!!vXL&&!(xl&&U(xl)), sua:!!sua, nut:chonXL?`<span class="lvb-nut">${chonXL}</span>`:''})])}</div>
    ${sua?'<div class="lvb-goi">🛠️ <b>Người thực hiện</b>: chọn vai hoặc đích danh người (VD người đi mua thiết bị) – áp cho đề xuất của đơn vị này gửi từ lúc lưu. Người đang thực hiện vẫn bấm <b>↪ Giao người thực hiện</b> trong đề xuất để chuyển cho người khác.</div>':''}`; }
/* ---------- bản 293: MÀN LUỒNG DUYỆT ĐỀ XUẤT THEO ĐƠN VỊ (ở Quản trị → Loại đề xuất) ----------
   anh 16/12/2026: "tách những văn bản có số công văn thì làm trong luồng văn bản, loại đề xuất để chỉnh cho những đề xuất ko có số cv".
   Dữ liệu vẫn ở luongVB[sổ].dx / dxXL ⇒ quyền = Cấu hình luồng văn bản của đơn vị đó (Quản trị: mọi đơn vị), máy chủ kiểm bằng loiGhiLVB.
   Đơn vị chưa có luồng văn bản riêng ⇒ lưu bản ghi chiDX (văn bản vẫn theo Mẫu chung). */
const dvXemLDX = () => (xemHetLVB()||(typeof quanLyLoaiDX==='function'&&quanLyLoaiDX())) ? dsSo().map(o=>o.id) : soSuaLVB().filter(s=>s!=='_mau');
const suaDuocLDX = () => !!UI.ldx && soSuaLVB().includes(UI.ldx.so);
function doiLDX(){ UI.ldx.doi=true; ve(); }
function moLDX(so){ const ds=dvXemLDX(), cua=soCua(toi().org); so=so||(ds.includes(cua)?cua:ds[0]); const x=LVB(so);
  UI.ldx={so, nhap:{dx:sao((x&&x.dx)||{}), dxXL:sao((x&&x.dxXL)||{})}, thu:null, dxLoai:(UI.ldx||{}).dxLoai, doi:false}; }
function theLuongDXDV(){ const ds=dvXemLDX(); if(!ds.length) return '';
  if(!UI.ldx||!ds.includes(UI.ldx.so)) moLDX(null); const L=UI.ldx, so=L.so, n=L.nhap, sua=suaDuocLDX(), x=LVB(so), sua1=soSuaLVB();
  const dsU=nguoiSoVB(so); if(!L.thu||!dsU.some(u=>u.id===L.thu)) L.thu=(dsU.find(u=>u.role==='nv')||dsU[0]||{}).id||null;
  const nRieng=Object.keys(n.dx||{}).length;
  return `<div class="the lvb" id="ldx-dau"><div class="hang lvb-dau"><h2 style="margin:0">📐 Luồng duyệt đề xuất theo đơn vị</h2>
      <select class="o-nhap" onchange="if(!UI.ldx.doi||confirm('Bỏ các thay đổi chưa lưu?')){ moLDX(this.value); ve(); } else this.value=UI.ldx.so">${ds.map(s=>`<option value="${s}" ${s===so?'selected':''}>📒 ${esc(tenSoVB(s))}${sua1.includes(s)?'':' (chỉ xem)'}</option>`).join('')}</select></div>
    <div style="margin-top:6px">Cho đề xuất <b>không có số công văn</b> (văn bản có số chỉnh ở <a href="#luongvb">📐 Luồng văn bản</a>). ${nRieng?`Đơn vị có <b>${nRieng} loại luồng riêng</b>`:'Đơn vị <b>đang dùng luồng chung</b> cho mọi loại'}${x&&x.dx&&x.u?` – sửa lần cuối: <b>${esc((U(x.u)||{}).name||'')}</b>, ${gioVN(x.at)}`:''}.${sua?'':' <b>Chỉ xem</b> – cần vai Cấu hình luồng văn bản của đơn vị này.'}</div>
    <div class="hang lvb-chon" style="margin-top:8px"><span>Xem tên người duyệt khi người lập là:</span><select class="o-nhap" onchange="UI.ldx.thu=this.value;ve()">${dsU.map(u=>`<option value="${u.id}" ${u.id===L.thu?'selected':''}>${esc(u.name)} – ${esc(u.title||'')}</option>`).join('')}</select></div>
    ${manDXLVB(so,n,sua)}
    ${sua?`<div class="lvb-luu">${L.doi?'<span class="lvb-doi">● Có thay đổi chưa lưu</span>':''}<button class="nut to" onclick="if(!UI.ldx.doi||confirm('Bỏ các thay đổi chưa lưu?')){ moLDX(UI.ldx.so); ve(); }">Huỷ thay đổi</button><button class="nut chinh to" ${L.doi?'':'disabled'} onclick="luuLDX()">💾 Lưu luồng đề xuất</button></div>`:''}</div>`; }
function luuLDX(){ if(!suaDuocLDX()) return; const L=UI.ldx, so=L.so, n=sao(L.nhap), cu=LVB(so);
  const dx=n.dx||{}, xl=Object.keys(n.dxXL||{}).length?n.dxXL:null;
  const moi=cu?Object.assign(sao(cu),{dx,u:S.me,at:bayGio()}):{id:so,chiDX:true,dx,u:S.me,at:bayGio()};
  if(xl) moi.dxXL=xl; else delete moi.dxXL;
  if(cu&&!cu.chiDX) moi.ls=[{u:cu.u,at:cu.at,cfg:{loai:cu.loai,cv:cu.cv,ky:cu.ky,ttrDV:cu.ttrDV,ttrCty:cu.ttrCty,ttrCT:cu.ttrCT||[],ttrKy:cu.ttrKy||null,dx:cu.dx||{},dxXL:cu.dxXL||{}}}].concat(cu.ls||[]).slice(0,10);
  S.luongVB=(S.luongVB||[]).filter(x=>x.id!==so).concat([moi]); ghiNK(`Sửa luồng đề xuất – ${tenSoVB(so)}`); L.doi=false; luu(); ve();
  toast('Đã lưu luồng đề xuất – áp dụng cho đề xuất gửi từ bây giờ (đề xuất đã gửi giữ luồng cũ)'); }
/* --- thẻ Loại văn bản --- */
function manLoaiLVB(so,n,sua,loaiDs){ return `<div class="hang" style="gap:8px;flex-wrap:wrap">${loaiDs.map(k=>{ const x=(S.loaiVB||[]).find(l=>l.id===k), on=loaiBatVB(so,k,n);
      return `<label class="lvb-loai ${on?'on':''}"><input type="checkbox" ${on?'checked':''} ${sua?'':'disabled'} onchange="UI.lvb.nhap.loai['${k}']=this.checked;doiLVB()"> ${esc(LOAI_CV[k]||k)} <span>(${esc(k)})</span>${x&&sua&&soSuaLVB().includes(x.chu==='*'?'_mau':x.chu)?` <a title="Sửa tên" onclick="event.preventDefault();moLoaiVB('${k}')">✏️</a>`:''}</label>`; }).join('')}</div>
    ${sua?`<button class="nut" style="margin-top:8px" onclick="moLoaiVB()">＋ Thêm loại văn bản</button>`:''}
    <div class="lvb-goi">Bỏ tích = nút loại đó không hiện ở màn Soạn văn bản của đơn vị. Ký hiệu số của loại mới sửa ở ⚙️ Quy tắc số (mặc định <b>${esc(KH_MAC_DINH)}</b>, ví dụ 12/NQPT).</div>`; }
const GOI_LVB = {cv:'Các bước từ lúc người soạn bấm Trình ký tới khi văn thư cấp số. Bấm ✏️ để sửa, ＋ để thêm bước.',
  ttr:'Đường đi của tờ trình từ đơn vị lên Công ty. Các ô viền xanh là phần đơn vị tự chỉnh.',
  loai:'Loại văn bản hiện ở màn Soạn văn bản của đơn vị.'};
function trangLuongVB(){ const ds=soSuaLVB(), xh=xemHetLVB();
  if(!ds.length&&!xh) return '<div class="the">Bạn chưa được cấp quyền <b>Cấu hình luồng văn bản</b>. Nhờ Quản trị hệ thống gán vai này trong Tài khoản & phân quyền.</div>';
  if(!UI.lvb||(!ds.includes(UI.lvb.so)&&!xh)) moLVB(null,true);
  napLoaiVB(); const L=UI.lvb, so=L.so, n=L.nhap, sua=suaDuocLVB(), goc=LVBvb(so); if(!MANG_LVB[L.mang]) L.mang='cv';
  const soXem=xh?['_mau',...dsSo().map(o=>o.id)]:ds, loaiDs=loaiCuaSoVB(so), bat=loaiDs.filter(k=>loaiBatVB(so,k,n));
  if(L.tab!=='*'&&!bat.includes(L.tab)) L.tab='*';
  const dsU=so==='_mau'?[]:nguoiSoVB(so); if(so!=='_mau'&&(!L.thu||!dsU.some(u=>u.id===L.thu))) L.thu=(dsU.find(u=>u.role==='nv')||dsU[0]||{}).id||null;
  const than=L.mang==='cv'?manCVLVB(so,n,sua,bat):L.mang==='ttr'?manTTrLVB(so,n,sua):L.mang==='dx'?manDXLVB(so,n,sua):manLoaiLVB(so,n,sua,loaiDs);
  return `<div class="the lvb">
    <div class="hang lvb-dau"><h2 style="margin:0">📐 Luồng duyệt</h2>
      <select class="o-nhap" onchange="if(!UI.lvb.doi||confirm('Bỏ các thay đổi chưa lưu?')){ const m=UI.lvb.mang; moLVB(this.value,true); UI.lvb.mang=m; ve(); } else this.value=UI.lvb.so">${soXem.map(s=>`<option value="${s}" ${s===so?'selected':''}>${s==='_mau'?'📋 ':'📒 '}${esc(tenSoVB(s))}${ds.includes(s)?'':' (chỉ xem)'}</option>`).join('')}</select></div>
    <div style="margin-top:6px">${so==='_mau'?'Mẫu chung dùng cho mọi đơn vị <b>chưa có luồng riêng</b>.'
      :goc?`Đơn vị đang dùng <b>luồng riêng</b>${goc.u?` – sửa lần cuối: <b>${esc((U(goc.u)||{}).name||'')}</b>, ${gioVN(goc.at)}`:''}.`:'Đơn vị <b>đang dùng Mẫu chung</b> – sửa rồi bấm Lưu là thành luồng riêng của đơn vị.'}</div>
    <div class="hang lvb-phu">${sua?`<select class="o-nhap" onchange="if(this.value) chepLVB(this.value)"><option value="">📄 Chép luồng từ đơn vị khác…</option>${['_mau',...dsSo().map(o=>o.id)].filter(s=>s!==so&&LVB(s)).map(s=>`<option value="${s}">${esc(tenSoVB(s))}</option>`).join('')}</select>
      ${(goc&&goc.ls||[]).length?`<button class="nut nho" onclick="moLichSuLVB()">🕘 Bản trước (${goc.ls.length})</button>`:''}${goc&&so!=='_mau'?'<button class="nut nho" onclick="veMauLVB()">↺ Dùng lại Mẫu chung</button>':''}`:''}
      ${xh?`<button class="nut nho" onclick="UI.lvb.tong=!UI.lvb.tong;ve()">📊 ${L.tong?'Ẩn':'Xem'} tổng hợp các đơn vị</button>`:''}</div>
  </div>
  ${xh&&L.tong?bangTongLVB():''}
  <div class="lvb-goi" style="margin:0 0 6px">📝 Luồng duyệt <b>đề xuất</b> (không có số công văn) chỉnh ở <a href="#loaidx">Quản trị → Loại đề xuất</a>.</div>
  <div class="lvb-the">${Object.entries(MANG_LVB).map(([k,[ic,t]])=>`<button class="${L.mang===k?'chon':''}" onclick="UI.lvb.mang='${k}';ve()">${ic} ${t}</button>`).join('')}</div>
  <div class="the lvb">
    <div class="lvb-goi" style="margin-top:0">${GOI_LVB[L.mang]}</div>
    ${so!=='_mau'&&L.mang!=='loai'?`<div class="hang lvb-chon"><span>Xem tên người duyệt khi người soạn là:</span><select class="o-nhap" onchange="UI.lvb.thu=this.value;ve()">${dsU.map(u=>`<option value="${u.id}" ${u.id===L.thu?'selected':''}>${esc(u.name)} – ${esc(u.title||'')}</option>`).join('')}</select></div>`:''}
    ${than}
  </div>
  ${sua?`<div class="lvb-luu">${L.doi?'<span class="lvb-doi">● Có thay đổi chưa lưu</span>':''}<button class="nut to" onclick="if(!UI.lvb.doi||confirm('Bỏ các thay đổi chưa lưu?')){ const m=UI.lvb.mang; moLVB(UI.lvb.so,true); UI.lvb.mang=m; ve(); }">Huỷ thay đổi</button><button class="nut chinh to" onclick="UI.lvb.doi?luuLVB():toast('Chưa có thay đổi nào')">💾 Lưu luồng</button></div>`:''}`; }
function luuLVB(){ if(!suaDuocLVB()) return; const L=UI.lvb, so=L.so, n=sao(L.nhap), cu=LVB(so);
  const thieu=[...Object.values(n.cv||{}).flat(),...(n.ttrDV||[]),...(n.ttrCty||[]),...(n.ttrCT||[])].find(b=>(b.vai==='phong'&&!b.org)||(b.vai==='nguoi'&&!b.u));
  if(thieu){ toast('Còn bước chưa chọn phòng / người'); return; }
  Object.values(n.ky||{}).forEach(k=>{ if((k.vai==='phong'&&!k.org)||(k.vai==='nguoi'&&!k.u)) k.vai=''; }); Object.keys(n.ky||{}).forEach(k=>{ if(!n.ky[k].vai) delete n.ky[k]; });
  if(so!=='PT'){ n.ttrCty=[]; n.ttrCT=[]; } if(so==='PT'||so==='_mau'){ delete n.ttrKy; } if(so==='_mau') delete n.dx;   /* bản 292: Công ty (PT) cũng đặt luồng đề xuất riêng – trước đây lưu là mất */ if(so==='_mau') delete n.dxXL;
  if(n.ttrKy&&((n.ttrKy.vai==='phong'&&!n.ttrKy.org)||(n.ttrKy.vai==='nguoi'&&!n.ttrKy.u))){ toast('Người ký tờ trình: chưa chọn phòng / người'); return; }
  n.dx=(cu&&cu.dx)||{}; if(cu&&cu.dxXL&&Object.keys(cu.dxXL).length) n.dxXL=cu.dxXL; else delete n.dxXL;   /* bản 293 */
  const ls=cu&&!cu.chiDX?[{u:cu.u,at:cu.at,cfg:{loai:cu.loai,cv:cu.cv,ky:cu.ky,ttrDV:cu.ttrDV,ttrCty:cu.ttrCty,ttrCT:cu.ttrCT||[],ttrKy:cu.ttrKy||null,dx:cu.dx||{},dxXL:cu.dxXL||{}}}].concat(cu.ls||[]).slice(0,10):[];
  const moi=Object.assign({id:so},{loai:n.loai||{},cv:n.cv||{},ky:n.ky||{},ttrDV:n.ttrDV||[],ttrCty:n.ttrCty||[],ttrCT:n.ttrCT||[],dx:n.dx||{}},n.ttrKy?{ttrKy:n.ttrKy}:{},n.dxXL&&Object.keys(n.dxXL).length?{dxXL:n.dxXL}:{},{u:S.me,at:bayGio(),ls});
  S.luongVB=(S.luongVB||[]).filter(x=>x.id!==so).concat([moi]); ghiNK(`Sửa luồng văn bản – ${tenSoVB(so)}`); L.doi=false; luu(); ve();
  toast('Đã lưu luồng – áp dụng cho văn bản trình từ bây giờ (văn bản đang trình giữ luồng cũ)'); }
function chepLVB(tu){ const x=LVB(tu); if(!x) return; const n=sao(x); delete n.id; delete n.ls; delete n.u; delete n.at;
  if(UI.lvb.so!=='PT'){ n.ttrCty=[]; n.ttrCT=[]; } ['loai','cv','ky','dx'].forEach(k=>n[k]=n[k]||{}); ['ttrDV','ttrCty','ttrCT'].forEach(k=>n[k]=n[k]||[]);
  Object.keys(n.dx).forEach(k=>{ n.dx[k]=n.dx[k].filter(v=>!String(v).startsWith('u:')||((U(v.slice(2))&&soCua((U(v.slice(2))||{}).org))===UI.lvb.so)); });
  /* bước "người cụ thể" / "phòng" của đơn vị khác không dùng được ⇒ bỏ chọn để người cấu hình chọn lại */
  const lam=b=>{ if(b.vai==='phong'&&b.org&&soCua(b.org)!==UI.lvb.so) b.org=''; if(b.vai==='nguoi'&&b.u&&U(b.u)&&soCua((U(b.u)||{}).org)!==UI.lvb.so) b.u=''; };
  [...Object.values(n.cv).flat(),...n.ttrDV,...n.ttrCty,...n.ttrCT,...Object.values(n.ky),...(n.ttrKy?[n.ttrKy]:[])].forEach(lam);
  UI.lvb.nhap=n; doiLVB(); toast('Đã chép luồng của '+tenSoVB(tu)+' – xem lại rồi bấm Lưu'); }
function veMauLVB(){ hoi('Bỏ luồng riêng của đơn vị này và dùng lại Mẫu chung? (bản hiện tại vẫn lấy lại được ở Thùng rác)',()=>{ const so=UI.lvb.so, cu=LVB(so); if(!cu) return;
  if(typeof boThungRac==='function') boThungRac('luongVB',cu);
  if(Object.keys(cu.dx||{}).length||Object.keys(cu.dxXL||{}).length){ const g=Object.assign({id:so,chiDX:true,dx:cu.dx||{}},cu.dxXL?{dxXL:cu.dxXL}:{},{u:S.me,at:bayGio()}); S.luongVB=S.luongVB.filter(x=>x.id!==so).concat([g]); }   /* bản 293: giữ luồng đề xuất */
  else { if(typeof xoaChuDong==='function') xoaChuDong('luongVB',so); S.luongVB=S.luongVB.filter(x=>x.id!==so); } ghiNK(`Bỏ luồng riêng – ${tenSoVB(so)}, dùng Mẫu chung`); luu(); moLVB(so); toast('Đơn vị dùng lại Mẫu chung'); }); }
function moLichSuLVB(){ const cu=LVBvb(UI.lvb.so); if(!cu) return;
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
  const hang=so.map(o=>{ const x=LVBvb(o.id), cf=cfgVB(o.id), cv=(cf.cv||{})['*']||[], riengLoai=Object.keys(cf.cv||{}).filter(k=>k!=='*');
    const ky=(cf.ky||{})['*'], nv=nguoiSoVB(o.id).find(u=>u.role==='nv')||{};
    const thieu=[...cv,...(cf.ttrDV||[])].filter(b=>b.vai!=='tpSoan'&&!nguoiVaiVB(b,nv.id,o.id).length).length;
    const nLoai=loaiCuaSoVB(o.id).filter(k=>loaiBatVB(o.id,k,cf)).length;
    return `<tr onclick="moLVB('${o.id}')" style="cursor:pointer"><td><b>${esc(tenSoVB(o.id))}</b></td><td>${x?'Luồng riêng':'<span class="chu-do">Mẫu chung</span>'}</td><td>${nLoai}</td>
      <td>${cv.length} bước${riengLoai.length?' · riêng: '+riengLoai.map(k=>esc(k)).join(', '):''}</td><td>${ky?esc(VAI_VB[ky.vai]||''):'Mặc định'}</td><td>${(cf.ttrDV||[]).length} bước${x&&x.ttrKy?' · ký: '+esc(VAI_VB[x.ttrKy.vai]||''):''}</td><td>${x&&x.dx&&Object.keys(x.dx).length?Object.keys(x.dx).length+' loại riêng':'Chung'}</td>
      <td>${thieu?`<span class="chu-do">⚠️ ${thieu} bước không có người</span>`:'✓'}</td></tr>`; }).join('');
  return `<div class="the lvb"><h3 style="margin-top:0">📊 Tổng hợp luồng ${so.length} đơn vị</h3><div class="lvb-cuon"><table class="bang"><thead><tr><th>Đơn vị</th><th>Đang dùng</th><th>Số loại VB</th><th>Văn bản – bước trước ký</th><th>Người ký</th><th>Tờ trình – bước trong ĐV</th><th>Đề xuất</th><th>Kiểm tra</th></tr></thead><tbody>${hang}</tbody></table></div>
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

/* ---------- bản 265 (anh 15/12/2026: "thêm phần chat trong mọi luồng văn bản tờ trình – giống như luồng công việc, luồng vb cũng có chat riêng
   cho từng tờ trình"): 💬 TRAO ĐỔI ngay trong từng công văn / tờ trình / đề nghị thanh toán / đề xuất. Lưu trong chính văn bản: d.traoDoi=[{u,t,at}]
   ⇒ ai xem được văn bản thì thấy trao đổi (đúng quyền xem của văn bản, máy chủ lọc); máy chủ chỉ cho THÊM, mỗi người chỉ thêm tin của mình.
   Gửi ⇒ báo người trong luồng + người đã trao đổi (ai còn xem được văn bản). ---------- */
const TD_VB = {
  cv:  {tb:'cv', lay:id=>CVv(id), thay:(d,u)=>thayCV(d,u),  ten:d=>d.trich,   lm:id=>lamMoiCV(id)},
  ttr: {tb:'tr', lay:id=>TR(id),  thay:(d,u)=>thayTTr(d,u), ten:d=>d.trich,   lm:id=>lamMoiTTr(id)},
  dntt:{tb:'tt', lay:id=>DN(id),  thay:(d,u)=>thayTT(d,u),  ten:d=>d.noiDung, lm:id=>lamMoiTT(id)},
  dx:  {tb:'dx', lay:id=>DXr(id), thay:(d,u)=>thayDX(d,u),  ten:d=>d.tieuDe,  lm:id=>lamMoiDX(id)} };
function nguoiTDVB(k,d){ const a=[d.nguoiTao,d.nguoiSoan,d.nguoiKy];
  if(k==='cv') (d.luongTr||[]).forEach(b=>a.push(...(b.ds||[])));
  if(k==='ttr') (d.luong||[]).forEach(b=>a.push(b.vai==='tm'?(O(b.org)||{}).head:b.u));
  if(k==='dntt') (d.luong||[]).forEach(b=>a.push(b.u));
  if(k==='dx'){ (d.duyet||[]).forEach(b=>a.push(b.u)); a.push(d.xuLy); }
  return a; }
function htmlTDVB(k,d){ if(!d||(d.status==='nhap'&&!(d.traoDoi||[]).length)) return ''; const ds=d.traoDoi||[];
  return `<h3 style="margin-top:14px">💬 Trao đổi (${ds.length})</h3>${ds.map(c=>`<div class="binh-luan"><span class="ai">${esc(tenNg(c.u))}</span> · ${gioVN(c.at)}<div class="td-noi">${esc(c.t)}</div></div>`).join('')||'<div>Chưa có trao đổi. Nhắn ở đây – mọi người trong luồng văn bản đều thấy và được báo.</div>'}
    <div class="hang o-bl" style="margin:8px 0 14px"><input id="td-vb" autocomplete="off" maxlength="2000" placeholder="Viết trao đổi về văn bản này…" style="flex:1;min-width:0;border:1px solid var(--vien);border-radius:6px;padding:6px 8px" onkeydown="if(event.key==='Enter'&&!event.isComposing){event.preventDefault();guiTDVB('${k}','${d.id}')}"><button class="nut chinh" onclick="guiTDVB('${k}','${d.id}')">Gửi</button></div>`; }
function guiTDVB(k,id){ const o=$('#td-vb'), t=(o&&o.value||'').trim().slice(0,2000); if(!t) return; const x=TD_VB[k], d=x&&x.lay(id);
  if(!d||!x.thay(d,S.me)){ toast('Bạn không xem được văn bản này'); return; }
  d.traoDoi=(d.traoDoi||[]).concat([{u:S.me,t,at:bayGio()}]);
  const ai=[...new Set([...nguoiTDVB(k,d), ...d.traoDoi.map(c=>c.u)])].filter(u=>u&&u!==S.me&&U(u)&&U(u).trangThai!=='khoa'&&x.thay(d,u));
  if(ai.length) baoTin(ai,x.tb,`💬 ${tenNg(S.me)} trao đổi về “${String(x.ten(d)||'văn bản').slice(0,60)}”: ${t.slice(0,90)}`,{k:x.tb,id});
  x.lm(id); setTimeout(()=>$('#td-vb')?.focus(),40); }
