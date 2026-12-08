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
  if(!Array.isArray(S.thungRac)) return;
  const moc = Date.now() - TR_HAN*86400000;
  S.thungRac = S.thungRac.filter(x => new Date(x.at).getTime() >= moc);
}
/* quản trị thùng rác: người có quyền xem tất cả / quản trị hệ thống / sao lưu ⇒ thấy mục của mọi người */
const qtTR = u => !!u && (laQuanTri(u) || (typeof laQTHT==='function' && laQTHT(u)) || coQuyen(u,'saoLuu'));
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

function viecHuyTR(){ return (S.tasks || []).filter(t => t.status === 'huy' && giaoViec(t)).sort((a,b) => String(b.huyAt||'').localeCompare(String(a.huyAt||''))); }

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
    <div class="ghi-chu">Việc không xoá được, chỉ <b>Huỷ</b>. Người giao việc bấm <b>↺ Mở lại</b> để việc chạy tiếp, lý do ghi vào nhật ký việc.</div>
    ${vh.length ? vh.slice(0, 50).map(t => `<div class="tr-dong"><span class="tr-ic">✅</span><span class="tr-noi"><b class="tr-ten">${esc(t.title)}</b>
      <span>Người làm ${esc((U(t.assignee) || {}).name || '')} · huỷ ${t.huyAt ? ngayVN(t.huyAt) : ''}${t.huyLy ? ' · lý do: ' + esc(t.huyLy) : ''}</span></span>
      <button class="nut" onclick="moLaiViec('${t.id}')">↺ Mở lại</button></div>`).join('') : '<div class="ghi-chu">Không có việc đã huỷ do bạn giao.</div>'}</div>`;
}
/* gõ ô tìm không vẽ lại cả trang (giữ con trỏ) */
function veTRds(){ const b = $('#tr-ds'); if(!b){ ve(); return; } ve(); const o = document.querySelector('.tr-loc input[type=search]'); if(o){ o.focus(); o.setSelectionRange(o.value.length, o.value.length); } }

if(typeof TRANG === 'object') TRANG.thungrac = {ten:'Thùng rác', fn:() => trangThungRac()};

/* Xin trình duyệt giữ dữ liệu lâu dài (Safari iPhone/iPad không tự xoá sau 7 ngày không mở) */
try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => { if(!p) navigator.storage.persist().catch(() => {}); }).catch(() => {}); }catch(e){}
