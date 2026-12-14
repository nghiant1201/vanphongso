/* =====================================================================
   THÙNG RÁC (bản 88, anh chốt 08/12/2026): "lỡ xoá thì chọn trong danh sách để lấy lại,
   không ảnh hưởng phần đang vận hành".
   - Mọi nút xoá gọi boThungRac(loai, bản ghi, tên, thêm) TRƯỚC khi xoá ⇒ giữ bản sao 30 ngày.
   - Khôi phục chỉ trả lại ĐÚNG bản ghi đã chọn (theo mã); kiểm vướng trước, không ghi đè gì.
   - Việc không xoá được (chỉ Huỷ) ⇒ màn này liệt kê việc đã huỷ để người giao bấm ↺ Mở lại.
   Thêm nút xoá mới ⇒ thêm loại vào TR_LOAI + gọi boThungRac + toastHoanTac.
   ===================================================================== */
const TR_HAN = 30;   // ngày giữ trong thùng rác
const TR_LOAI = {
  lich:   {ten:'Lịch hẹn',                 ic:'📅', ds:'lichHen'},
  tin:    {ten:'Tin bảng tin',             ic:'📰', ds:'tin'},
  cv:     {ten:'Công văn (bản nháp)',      ic:'📄', ds:'cv'},
  dx:     {ten:'Đề xuất (bản nháp)',       ic:'📝', ds:'dx'},
  dntt:   {ten:'Đề nghị thanh toán (nháp)',ic:'💰', ds:'dntt'},
  ttr:    {ten:'Tờ trình (bản nháp)',      ic:'📑', ds:'ttr'},
  kpi:    {ten:'Dòng KPI',                 ic:'🎯'},
  dv:     {ten:'Đơn vị / phòng ban',       ic:'🏢', ds:'org'},
  vai:    {ten:'Vai trò',                  ic:'🛡️', ds:'vaiTro'},
  loaidx: {ten:'Loại đề xuất',             ic:'🗂️'},
  chuky:  {ten:'Chữ ký',                   ic:'✍️'}
};
const tenBG = x => x ? String(x.ten||x.tieuDe||x.title||x.trich||x.trichYeu||x.name||x.code||x.id||'') : '';

/* Giữ bản sao trước khi xoá. Trả về mã mục thùng rác (để Hoàn tác). */
function boThungRac(loai, ban, ten, them){
  if(!ban) return null;
  S.thungRac = S.thungRac || [];
  const id = 'tr' + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
  S.thungRac.unshift({ id, loai, ban: JSON.parse(JSON.stringify(ban)), ten: String(ten || tenBG(ban)).slice(0,200),
    u: S.me, dn: (typeof nguoiDN==='function' && nguoiDN()) ? nguoiDN().id : S.me, at: new Date().toISOString(), them: them || null });
  return id;
}
/* Dọn mục quá hạn – gọi trong taiDuLieu() */
function donThungRac(){
  if(!Array.isArray(S.thungRac)) S.thungRac = [];
  const moc = Date.now() - TR_HAN*86400000;
  S.thungRac = S.thungRac.filter(x => new Date(x.at).getTime() >= moc);
  if(!S.trMauV){ try{ mauThungRac(); }catch(e){ console.warn('trMauV', e); } S.trMauV = 1; }
}

/* Bản 92 (anh yêu cầu 08/12/2026 "thêm dữ liệu test về xoá huỷ để kiểm tra"): CHỈ THÊM 1 lần, không đụng dữ liệu đang có.
   16 mục thùng rác đủ loại / nhiều người xoá – có mục sắp hết hạn, mục vướng (đã có số, đơn vị cha không còn, đã có lại) – và 3 việc đã huỷ. */
function mauThungRac(){
  const coU = id => (S.users || []).some(u => u.id === id), now = Date.now();
  const luc = (ngay, gio) => new Date(now - ngay*86400000 - (gio || 0)*3600000).toISOString();
  const ngayTu = n => { const d = new Date(now + n*86400000); return d.toISOString().slice(0,10); };
  const sao = x => x ? JSON.parse(JSON.stringify(x)) : null;
  const ds = [];
  const them = (loai, ban, ten, u, ngay, gio, th) => { if(!coU(u)) return;
    ds.push({ id: 'trmau' + (ds.length + 1), loai, ban, ten: ten || tenBG(ban), u, dn: u, at: luc(ngay, gio), them: th || null }); };
  // Lịch
  them('lich', {id:'lhtr1', u:'u1', ten:'Họp giao ban khối kinh doanh (đã huỷ)', loai:'hop', ngay:ngayTu(2), gio:'14:00', den:'15:30', noi:'Phòng họp tầng 3', moi:['u7','u12'], nhac:15, hinhThuc:'tructiep'}, null, 'u28', 1, 2);
  them('lich', {id:'lhtr2', u:'u3', ten:'Khám răng định kỳ', loai:'canhan', ngay:ngayTu(3), gio:'17:00', den:'18:00', nhac:30}, null, 'u3', 3, 1);
  them('lich', {id:'lhtr3', u:'u6', ten:'Đi kiểm tra kho bãi Phù Cát', loai:'canhan', ngay:ngayTu(-25), gio:'08:00', den:'11:00', noi:'Kho Phù Cát'}, null, 'u6', 29, 3);   // sắp hết hạn 30 ngày
  const lhCo = (S.lichHen || [])[0]; if(lhCo) them('lich', sao(lhCo), null, 'u1', 2, 5);   // vướng: đã có lại trong dữ liệu
  // Bảng tin
  them('tin', {id:'bttr1', u:'u2', pham:'PT', tieuDe:'Thông báo lịch cắt điện ngày 14/12', noiDung:'Cắt điện toàn khu văn phòng từ 7:00–11:00 để bảo trì trạm biến áp.', at:luc(7)}, 'Thông báo lịch cắt điện ngày 14/12', 'u22', 6, 4);
  // Công văn nháp + công văn đã có số (vướng)
  const cvMau = sao((S.cv || []).find(c => c.status === 'nhap')) || {kind:'noibo', loai:'CV', khan:'thuong', nhan:[], files:[], xl:{}, log:[]};
  them('cv', Object.assign(sao(cvMau), {id:'cvtr1', status:'nhap', so:'', soTT:undefined, tuOrg:'CQ-TCKT', nguoiSoan:'u15', nguoiKy:'u1', trich:'V/v điều chỉnh kế hoạch kiểm kê cuối năm 2026', nhan:['XNTL','DBD'], log:[{u:'u15', t:'Soạn dự thảo', at:luc(5)}]}), null, 'u15', 2, 6);
  them('cv', Object.assign(sao(cvMau), {id:'cvtr2', status:'phathanh', so:'531/CVPT', soTT:531, tuOrg:'CQ-HCNS', nguoiSoan:'u22', nguoiKy:'u1', trich:'V/v tổ chức tất niên năm 2026', nhan:['XNTL','NS','DBD'], log:[{u:'u22', t:'Soạn dự thảo', at:luc(9)}]}), null, 'uadmin', 4, 2);
  // Đề nghị thanh toán / tờ trình / đề xuất – bản nháp
  them('dntt', {id:'tttr1', loai:'tu', so:'', dv:'XNTL', org:'XNTL-KD', nguoiTao:'u8', noiDung:'Tạm ứng công tác phí đi Hà Nội gặp khách hàng IKEA', soTien:8500000, hanTT:ngayTu(5), status:'nhap', buoc:0, luong:[], files:{deNghi:[], hoaDon:[], chungTu:[]}, log:[{u:'u8', t:'Tạo bản nháp', at:luc(10)}]}, 'Tạm ứng công tác phí đi Hà Nội gặp khách hàng IKEA – 8.500.000 đ', 'u8', 9, 1);
  them('ttr', {id:'trtr1', loai:'tgd', dv:'DBD', org:'DBD-KT', nguoiTao:'u14', nguoiKy:'u13', so:'', trich:'V/v mua xe nâng 3 tấn cho kho thành phẩm', noiDung:'Xe nâng hiện có đã hết khấu hao, hỏng thường xuyên.', kinhPhi:520000000, khan:'thuong', status:'nhap', files:{toTrinh:[], kem:[]}, yKien:[], log:[{u:'u14', t:'Soạn tờ trình', at:luc(13)}]}, null, 'u13', 12, 3);
  them('dx', {id:'dxtr1', f:{}, bang:[{ten:'Găng tay chống cắt', dvt:'đôi', sl:120, gia:45000},{ten:'Kính bảo hộ', dvt:'cái', sl:40, gia:60000}], noiDung:'', files:[], han:ngayTu(7), lienKet:'', theoDoi:[], ketQua:null, log:[{u:'u10', t:'Tạo bản nháp', at:luc(21)}], taoLuc:luc(21), capNhat:luc(21), loai:'vpp', dv:'XNTL', org:'XNTL-PX', nguoiTao:'u10', tieuDe:'Mua bảo hộ lao động quý I/2027 – PX Tinh chế', so:'', duyet:[], xuLy:null, buoc:0, status:'nhap'}, null, 'u10', 20, 2);
  // Đơn vị (có 1 mục vướng vì đơn vị cha không còn) + vai trò + loại đề xuất
  them('dv', {id:'XNTL-QA', name:'Phòng Quản lý chất lượng', loai:'Phòng', parent:'XNTL', head:null}, 'Phòng Quản lý chất lượng', 'uadmin', 15, 1);
  them('dv', {id:'XNTL-QA-KH', name:'Tổ kiểm hàng xuất khẩu', loai:'Tổ', parent:'XNTL-QA', head:null}, 'Tổ kiểm hàng xuất khẩu', 'uadmin', 15, 0);
  them('vai', {id:'kiemsoatnb', ten:'Kiểm soát nội bộ (xem báo cáo)', quyen:[], dv:true}, 'Kiểm soát nội bộ (xem báo cáo)', 'uadmin', 7, 2, {users:['u15','u9'].filter(coU)});
  them('loaidx', {id:'congtacnn', ic:'✈️', ten:'Đề nghị đi công tác nước ngoài', nhom:'Hành chính', moTa:'Đi công tác nước ngoài (hộ chiếu, visa, công tác phí)', luong:['tp','gd'], xuLy:'hcns',
    truong:[{k:'f1', ten:'Nơi đến', kieu:'text', bb:true},{k:'f2', ten:'Từ ngày – đến ngày', kieu:'text', bb:true},{k:'f3', ten:'Dự trù chi phí', kieu:'tien'}]}, 'Đề nghị đi công tác nước ngoài', 'uadmin', 5, 3);
  // Chữ ký + dòng KPI
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="80"><path d="M10 60 C 40 10, 70 10, 90 50 S 150 80, 180 30 S 220 20, 230 50" stroke="#0b3d91" stroke-width="3" fill="none"/></svg>';
  them('chuky', 'data:image/svg+xml,' + encodeURIComponent(svg), 'Chữ ký của ' + ((U('u6') || {}).name || 'u6'), 'u6', 11, 2, {uid:'u6'});
  const the = (S.cards || []).find(c => !c.khoa && (c.rows || []).length);
  if(the){ const r = sao(the.rows[0]); r.id = 'kpitr1'; r.w = 5; them('kpi', r, ((typeof K === 'function' ? K(r.code).name : r.code) || r.code) + ' (thẻ ' + the.id + ')', 'u7', 8, 1, {cid:the.id}); }
  // không thêm mục trùng mã đã có trong thùng rác
  const da = new Set((S.thungRac || []).map(x => x.id));
  S.thungRac = (S.thungRac || []).concat(ds.filter(x => !da.has(x.id)));
  // 3 việc đã huỷ (người giao bấm ↺ Mở lại để thử)
  S.tasks = S.tasks || [];
  const viec = (id, title, creator, assignee, ngayHuy, ly) => { if(!coU(creator) || !coU(assignee) || S.tasks.some(x => x.id === id)) return;
    S.tasks.push({id, title, desc:'', creator, assignee, assigneeOrg:null, due:ngayTu(-ngayHuy + 3), status:'huy', priority:'tb', parent:null, kpi:null, repeat:null,
      doneAt:null, huyAt:ngayTu(-ngayHuy), huyLy:ly, created:luc(ngayHuy + 4), comments:[{u:creator, t:'Huỷ việc: ' + ly, at:luc(ngayHuy)}],
      log:[{u:creator, t:'Giao việc', at:luc(ngayHuy + 4)},{u:creator, t:'Huỷ việc: ' + ly, at:luc(ngayHuy)}], tuChat:null, nhan:null}); };
  viec('whuy1', 'Khảo sát phần mềm chấm công mới', 'u3', 'u5', 2, 'Tạm dừng, chờ ngân sách 2027');
  viec('whuy2', 'Chuẩn bị hồ sơ dự thầu lô bàn ghế Úc', 'u6', 'u8', 5, 'Khách hàng huỷ đơn đặt hàng');
  viec('whuy3', 'Tổng hợp ý kiến góp ý quy chế lương', 'u1', 'u22', 9, 'Giao trùng với Ban KPI – chuyển Ban KPI làm');
}
/* quản trị thùng rác: người có quyền xem tất cả / quản trị hệ thống / sao lưu ⇒ thấy mục của mọi người */
/* bản 236: sửa / gỡ / xoá mục của NGƯỜI KHÁC chỉ Quản trị hệ thống (laQTHT) – xemTatCa (BGĐ) chỉ để xem, điều hành; máy chủ cũng chặn */ 
const qtTR = u => !!u && ((typeof laQTHT==='function' && laQTHT(u)) || coQuyen(u,'saoLuu'));
const conNgayTR = x => Math.max(0, TR_HAN - Math.floor((Date.now() - new Date(x.at).getTime())/86400000));
const xemDuocTR = x => qtTR(toi()) || x.u === S.me || x.dn === S.me;
const dsThungRac = () => (S.thungRac || []).filter(xemDuocTR);

/* Thông báo "Đã xoá … ↩ Hoàn tác" (7 giây) */
function toastHoanTac(chu, trId){
  document.querySelectorAll('.toast-ht').forEach(x => x.remove());
  const d = document.createElement('div'); d.className = 'toast toast-nen toast-ht';
  d.innerHTML = `🗑️ ${esc(chu)} <a>↩ Hoàn tác</a>`;
  d.querySelector('a').onclick = () => { d.remove(); if(trId) khoiPhucTR([trId]); };
  document.body.appendChild(d); setTimeout(() => d.remove(), 7000);
}

/* Vướng mắc khi khôi phục: '' = khôi phục được */
function vuongTR(x){
  const L = TR_LOAI[x.loai], b = x.ban, th = x.them || {};
  if(!L) return 'Loại dữ liệu không còn hỗ trợ';
  if(L.ds && (S[L.ds] || []).some(y => y.id === b.id)) return 'Đã có lại trong dữ liệu (không cần khôi phục)';
  if(x.loai === 'kpi'){ const c = C(th.cid); if(!c) return 'Thẻ KPI chứa dòng này không còn';
    if(c.khoa) return 'Thẻ KPI đã khoá phiên bản – phải điều chỉnh qua phiếu'; if(c.rows.some(r => r.id === b.id)) return 'Đã có lại trong dữ liệu'; }
  if(x.loai === 'dv' && b.parent && !O(b.parent)) return 'Đơn vị cấp trên không còn – khôi phục đơn vị cấp trên trước';
  if(x.loai === 'loaidx' && typeof sauLoaiDX === 'function' && sauLoaiDX().some(l => l.id === b.id)) return 'Đã có lại trong dữ liệu';
  if(x.loai === 'chuky' && (S.chuKy || {})[th.uid]) return 'Người này đã có chữ ký mới – xoá chữ ký mới trước nếu muốn lấy lại chữ ký cũ';
  if(x.loai === 'cv' && b.soTT) return 'Văn bản đã có số – không khôi phục để tránh trùng số';
  return '';
}

/* Trả từng bản ghi về đúng chỗ; trả về true nếu được */
function traVeTR(x){
  const b = JSON.parse(JSON.stringify(x.ban)), th = x.them || {}, L = TR_LOAI[x.loai];
  if(x.loai === 'kpi'){ C(th.cid).rows.push(b); return true; }
  if(x.loai === 'loaidx'){ S.loaiDX = (typeof sauLoaiDX === 'function' ? sauLoaiDX() : (S.loaiDX || [])).concat([b]); return true; }
  if(x.loai === 'chuky'){ S.chuKy = S.chuKy || {}; S.chuKy[th.uid] = b; return true; }
  if(x.loai === 'vai'){ S.vaiTro.push(b); (th.users || []).forEach(id => { const u = U(id); if(u){ u.vai = u.vai || []; if(!u.vai.includes(b.id)) u.vai.push(b.id); } }); return true; }
  S[L.ds] = S[L.ds] || []; S[L.ds].push(b);
  if(x.loai === 'lich' && (b.moi || []).length) baoTin(b.moi, 'lich', `📅 ${toi().name} đã khôi phục lịch: ${b.ten}`, {k:'lich', ngay:b.ngay, id:b.id});
  return true;
}

function khoiPhucTR(ids){
  const ok = [], loi = [];
  ids.forEach(id => { const x = (S.thungRac || []).find(y => y.id === id); if(!x || !xemDuocTR(x)) return;
    const v = vuongTR(x); if(v){ loi.push(`${x.ten}: ${v}`); return; }
    try{ traVeTR(x); ok.push(x); }catch(e){ console.error('khoiPhucTR', e); loi.push(`${x.ten}: lỗi khi trả về`); } });
  if(ok.length){ const da = new Set(ok.map(x => x.id)); S.thungRac = S.thungRac.filter(x => !da.has(x.id));
    if(typeof ghiNK === 'function') ok.forEach(x => ghiNK(`Khôi phục từ thùng rác: ${TR_LOAI[x.loai].ten} “${x.ten}”`));
    luu(); }
  UI.trChon = {};
  ve();
  if(loi.length) hopNho(`<div class="hoi-noi"><b>${ok.length ? 'Đã khôi phục ' + ok.length + ' mục. ' : ''}Không khôi phục được ${loi.length} mục:</b><ul style="margin:8px 0 0 18px;padding:0">${loi.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div><div class="hang phai-hang"><button class="nut to chinh" onclick="dongHopNho()">Đóng</button></div>`);
  else if(ok.length) toast(`↩ Đã khôi phục ${ok.length} mục`);
}
function xoaHanTR(ids){
  const ds = (S.thungRac || []).filter(x => ids.includes(x.id) && xemDuocTR(x)); if(!ds.length) return;
  hoi(`Xoá hẳn ${ds.length} mục khỏi thùng rác? Sau bước này KHÔNG khôi phục được trong app (chỉ còn bản sao lưu máy chủ).`, () => {
    const da = new Set(ds.map(x => x.id)); S.thungRac = S.thungRac.filter(x => !da.has(x.id));
    if(typeof ghiNK === 'function') ghiNK(`Xoá hẳn ${ds.length} mục khỏi thùng rác`);
    UI.trChon = {}; luu(); ve(); toast('Đã xoá hẳn'); });
}

/* ---------- Người liên quan của 1 mục: chủ mục (người tạo / sở hữu) + người xoá – để quản trị lọc "khôi phục cho ai" ---------- */
const TR_KHOA_NGUOI = ['u','uid','nguoiTao','creator','nguoiSoan','nguoiKy','tao','assignee','chuTri','sep','tk','users','tv','moi','phoiHop'];
function chuTR(x){ const b = x.ban || {}, th = x.them || {};
  const c = [b.u, b.nguoiTao, b.creator, b.nguoiSoan, b.tao, b.uid, th.uid].find(v => typeof v === 'string' && U(v));
  return c || null; }
function nguoiTR(x){ const r = new Set([x.u, x.dn].filter(Boolean)); const b = x.ban || {}, th = x.them || {};
  const them = v => { if(typeof v === 'string'){ if(U(v)) r.add(v); } else if(Array.isArray(v)) v.forEach(them); };
  TR_KHOA_NGUOI.forEach(k => { them(b[k]); them(th[k]); });
  return r; }
const tenTK = u => u ? `${u.name}${u.tk ? ' (' + u.tk + ')' : ''}` : '';

/* ---------- Trang #thungrac ---------- */
function locTR(){
  const q = UI.trTim || '';
  return dsThungRac().filter(x => (!UI.trLoai || x.loai === UI.trLoai) && (!UI.trNguoi || nguoiTR(x).has(UI.trNguoi))
    && (!UI.trTu || x.at.slice(0,10) >= UI.trTu) && (!UI.trDen || x.at.slice(0,10) <= UI.trDen)
    && (!q || khopTim(x.ten + ' ' + (TR_LOAI[x.loai] || {}).ten + ' ' + [...nguoiTR(x)].map(id => tenTK(U(id))).join(' '), q)));
}
function chonTR(id, on){ UI.trChon = UI.trChon || {}; if(on) UI.trChon[id] = 1; else delete UI.trChon[id]; ve(); }
function chonHetTR(on){ UI.trChon = {}; if(on) locTR().forEach(x => UI.trChon[x.id] = 1); ve(); }
const dsChonTR = () => Object.keys(UI.trChon || {}).filter(id => locTR().some(x => x.id === id));

function viecHuyTR(){ const qt = qtTR(toi()), n = UI.trNguoi;
  return (S.tasks || []).filter(t => t.status === 'huy' && (giaoViec(t) || qt) && (!n || t.creator === n || t.assignee === n || (t.phoiHop || []).includes(n))).sort((a,b) => String(b.huyAt||'').localeCompare(String(a.huyAt||''))); }

function trangThungRac(){
  const tat = dsThungRac(), ds = locTR(), chon = dsChonTR(), qt = qtTR(toi());
  const nguoi = [...new Set(tat.flatMap(x => [...nguoiTR(x)]))].map(U).filter(Boolean).sort((a,b) => a.name.localeCompare(b.name,'vi'));
  const demNg = id => tat.filter(x => nguoiTR(x).has(id)).length;
  const loaiCo = [...new Set(tat.map(x => x.loai))];
  const vh = viecHuyTR();
  const dong = x => { const v = vuongTR(x), L = TR_LOAI[x.loai] || {ic:'❔', ten:x.loai};
    return `<label class="tr-dong${UI.trChon && UI.trChon[x.id] ? ' on' : ''}"><input type="checkbox" ${UI.trChon && UI.trChon[x.id] ? 'checked' : ''} onchange="chonTR('${x.id}',this.checked)">
      <span class="tr-ic">${L.ic}</span><span class="tr-noi"><b class="tr-ten">${esc(x.ten || '(không tên)')}</b>
      <span>${esc(L.ten)}${chuTR(x) && chuTR(x) !== x.u ? ' · của <b>' + esc(tenTK(U(chuTR(x)))) + '</b>' : ''} · xoá bởi ${esc(tenTK(U(x.u)) || x.u)} · ${gioVN(x.at)} · còn <b>${conNgayTR(x)}</b> ngày</span>
      ${v ? `<span class="tr-vuong">⚠️ <b>${esc(v)}</b></span>` : ''}</span>
      <button class="nut" onclick="event.preventDefault();khoiPhucTR(['${x.id}'])" ${v ? 'disabled' : ''}>↩ Khôi phục</button></label>`; };
  return `<div class="the"><h2 style="margin:0 0 6px">🗑️ Thùng rác</h2>
    <div class="ghi-chu">Mục bị xoá được giữ <b>${TR_HAN} ngày</b>. Tích chọn rồi bấm <b>Khôi phục</b>: app chỉ trả lại đúng mục đã chọn, không đụng dữ liệu khác đang chạy.
    ${qt ? 'Bạn là quản trị nên thấy mục của mọi người – chọn <b>👤 người / tài khoản</b> để xem mục của ai (do người đó tạo, của người đó hoặc do người đó xoá).' : 'Bạn thấy các mục do mình xoá.'} Quá ${TR_HAN} ngày thì quản trị lấy lại từ bản sao lưu máy chủ.</div>
    <div class="hang tr-loc" style="margin-top:10px">
      <input class="o" type="search" data-tim placeholder="🔍 Tìm tên mục" value="${esc(UI.trTim || '')}" oninput="UI.trTim=this.value;veTRds()">
      <select class="o" onchange="UI.trLoai=this.value;ve()"><option value="">Mọi loại (${tat.length})</option>${loaiCo.map(k => `<option value="${k}" ${UI.trLoai === k ? 'selected' : ''}>${TR_LOAI[k] ? TR_LOAI[k].ic + ' ' + TR_LOAI[k].ten : k} (${tat.filter(x => x.loai === k).length})</option>`).join('')}</select>
      ${qt ? `<select class="o" title="Mục của người này hoặc do người này xoá" onchange="UI.trNguoi=this.value;ve()"><option value="">👤 Mọi người / tài khoản</option>${nguoi.map(u => `<option value="${u.id}" ${UI.trNguoi === u.id ? 'selected' : ''}>${esc(tenTK(u))} – ${demNg(u.id)} mục</option>`).join('')}</select>` : ''}
      <label class="tr-ngay">Từ <input class="o" type="date" value="${UI.trTu || ''}" onchange="UI.trTu=this.value;ve()"></label>
      <label class="tr-ngay">đến <input class="o" type="date" value="${UI.trDen || ''}" onchange="UI.trDen=this.value;ve()"></label>
    </div>
    <div class="hang tr-nut" style="margin-top:10px">
      <button class="nut chinh" onclick="khoiPhucTR(dsChonTR())" ${chon.length ? '' : 'disabled'}>↩ Khôi phục mục đã chọn (${chon.length})</button>
      <button class="nut" onclick="chonHetTR(${chon.length < ds.length})">${chon.length && chon.length >= ds.length ? '☐ Bỏ chọn' : '☑ Chọn tất cả'}</button>
      <button class="nut" onclick="xoaHanTR(dsChonTR())" ${chon.length ? '' : 'disabled'}>🗑️ Xoá hẳn</button>
    </div>
    <div id="tr-ds" style="margin-top:10px">${ds.length ? ds.map(dong).join('') : `<div class="ghi-chu">${tat.length ? 'Không có mục khớp bộ lọc.' : 'Thùng rác trống.'}</div>`}</div></div>
  <div class="the" style="margin-top:12px"><h3 style="margin:0 0 6px">✅ Việc đã huỷ (${vh.length})</h3>
    <div class="ghi-chu">Việc không xoá được, chỉ <b>Huỷ</b>. Người giao việc bấm <b>↺ Mở lại</b> để việc chạy tiếp, lý do ghi vào nhật ký việc.${qtTR(toi()) ? ' Quản trị thấy việc huỷ của mọi người (lọc theo ô 👤 ở trên); chỉ người giao mở lại được.' : ''}</div>
    ${vh.length ? vh.slice(0, 50).map(t => `<div class="tr-dong tr-vh"><span class="tr-ic">✅</span><span class="tr-noi"><b class="tr-ten">${esc(t.title)}</b>
      <span>Giao bởi ${esc(tenTK(U(t.creator)) || t.creator)} · người làm ${esc(tenTK(U(t.assignee)) || '')} · huỷ ${t.huyAt ? ngayVN(t.huyAt) : ''}${t.huyLy ? ' · lý do: ' + esc(t.huyLy) : ''}</span></span>
      ${giaoViec(t) ? `<button class="nut" onclick="moLaiViec('${t.id}')">↺ Mở lại</button>` : `<span class="ghi-chu">Chỉ người giao mở lại được</span>`}</div>`).join('') : `<div class="ghi-chu">${qtTR(toi()) ? 'Không có việc đã huỷ' + (UI.trNguoi ? ' của người đang lọc.' : '.') : 'Không có việc đã huỷ do bạn giao.'}</div>`}</div>`;
}
/* gõ ô tìm không vẽ lại cả trang (giữ con trỏ) */
function veTRds(){ const b = $('#tr-ds'); if(!b){ ve(); return; } ve(); const o = document.querySelector('.tr-loc input[type=search]'); if(o){ o.focus(); o.setSelectionRange(o.value.length, o.value.length); } }

if(typeof TRANG === 'object') TRANG.thungrac = {ten:'Thùng rác', fn:() => trangThungRac()};

/* Xin trình duyệt giữ dữ liệu lâu dài (Safari iPhone/iPad không tự xoá sau 7 ngày không mở) */
try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => { if(!p) navigator.storage.persist().catch(() => {}); }).catch(() => {}); }catch(e){}
