/* =====================================================================
   ĐỒNG BỘ MÁY CHỦ (bản 89, anh duyệt 08/12/2026 – bước "đồng bộ thử" trên VPS)
   - Mở app trên VPS (có /api/trangthai) ⇒ chế độ đồng bộ: đăng nhập kiểm ở MÁY CHỦ, mọi máy dùng chung dữ liệu.
     GitHub Pages / claude.ai (không có máy chủ) ⇒ chạy y như cũ, dữ liệu trên từng máy.
   - Dữ liệu S tách thành "mục" (k, id): danh sách có id ⇒ từng bản ghi; đối tượng ⇒ từng khoá ('.khoá'); còn lại ⇒ cả giá trị ('$').
     So mã băm từng mục với lần đồng bộ trước ⇒ chỉ gửi mục đổi. Máy chủ báo qua kênh sự kiện ⇒ máy khác kéo về ngay.
   - Bản 90 (giai đoạn 2): máy chủ LỌC THEO QUYỀN – máy chỉ nhận phần người đăng nhập được thấy; mỗi mục mang số phiên bản (DB.sm),
     gửi kèm "goc" ⇒ hai người sửa cùng một bản ghi: người sau bị từ chối và nhận bản mới nhất (tin chat thì gộp "đã xem").
     Cấp số văn bản, đổi / quên mật khẩu làm ở máy chủ. Máy chủ từ chối mục nào ⇒ trả bản đúng, máy áp lại + báo.
   - Tệp (ảnh chat, PDF…) tải lên máy chủ; máy khác mở thì tự tải về và cất trong máy.
   - Bộ nhớ trình duyệt đầy ⇒ KHÔNG bỏ tin như bản mẫu; dữ liệu vẫn nằm trên máy chủ.
   - S.me / banApp / phienban là của riêng từng máy (vai đang xem), không đồng bộ.
   Thêm danh sách dữ liệu mới vào S: không phải làm gì – tự đồng bộ theo quy tắc trên.
   ===================================================================== */
const DB = { bat:false, daKiem:false, token:null, seq:0, may:null, doi:null, quyen:null, bam:{}, sm:{}, dangChay:false, lai:false, tt:'', loiLan:0,
             sk:null, choVe:false, day:false, ban:null, ss:null, hangTep:[] };
const DB_TOKEN = 'vanphongso_token', DB_TAB = 'vanphongso_tab';
let DB_TT = 'vanphongso_dongbo', DB_TEP = 'vanphongso_tep_cho';   // đổi theo tài khoản của tab (datKhoaDB)
const DB_RIENG = new Set(['me','banApp','phienban','_dbSeq']);

/* ---------- bản 99: MỖI TAB MỘT PHIÊN (anh chốt 08/12/2026 – bỏ "Xem với vai" ở bản máy chủ) ----------
   Phiên của tab nằm ở sessionStorage {uid, token} ⇒ mở nhiều tab đăng nhập nhiều tài khoản cùng lúc để thử vai.
   "Ghi nhớ đăng nhập" ⇒ localStorage giữ tài khoản ghi nhớ gần nhất; tab mới (không có ?moi=1) tự dùng tài khoản đó.
   Bộ nhớ đệm dữ liệu (KEY), trạng thái đồng bộ (DB_TT), hàng tệp chờ (DB_TEP) tách theo từng tài khoản ⇒ các tab không đè nhau. */
function docNhoDB(){ let r = null; try{ r = localStorage.getItem(DB_TOKEN); }catch(e){} if(!r) return null;
  try{ const o = JSON.parse(r); if(o && o.token && o.uid) return o; }catch(e){}
  let uid = null; try{ const p = JSON.parse(localStorage.getItem('vanphongso_phien') || 'null'); uid = p && p.u; }catch(e){}   // bản ≤98: token trần + phiên chung
  if(!uid) return null; const o = {uid, token:r}; try{ localStorage.setItem(DB_TOKEN, JSON.stringify(o)); }catch(e){}   // đổi sang dạng mới ngay lần đọc đầu
  return o; }
function datKhoaDB(uid){ DB.uid = uid || null; const h = uid ? '_u_' + uid : '';
  KEY = 'vanphongso_banmau' + h; DB_TT = 'vanphongso_dongbo' + h; DB_TEP = 'vanphongso_tep_cho' + h; }
function chonPhienDB(){ let p = null; try{ p = JSON.parse(sessionStorage.getItem(DB_TAB) || 'null'); }catch(e){}
  if(!(p && p.token) && !/[?&]moi=1/.test(location.search)){ p = docNhoDB(); if(p) try{ sessionStorage.setItem(DB_TAB, JSON.stringify(p)); }catch(e){} }
  return (p && p.token && p.uid) ? p : null; }
function ghiPhienDB(uid, token, nho){ try{ sessionStorage.setItem(DB_TAB, JSON.stringify({uid, token})); if(nho) localStorage.setItem(DB_TOKEN, JSON.stringify({uid, token})); }catch(e){} }
function boPhienDB(){ const t = DB.token; try{ sessionStorage.removeItem(DB_TAB); const n = docNhoDB(); if(n && n.token === t) localStorage.removeItem(DB_TOKEN); }catch(e){} DB.token = null; }
function datLaiTTDB(){ DB.seq = 0; DB.may = null; DB.doi = null; DB.quyen = null; DB.bam = {}; DB.sm = {}; DB.thay = new Set(); }
/* bản 207 (tin Bảng tin bị máy nhân viên tự xoá 14/12/2026): DB.thay = các mục từng CÓ trong S đang chạy (bộ đệm lúc mở + nhận từ máy chủ + đã gửi).
   guiDB chỉ gửi XOÁ cho mục thuộc DB.thay – mục có trong mã băm (DB_TT) nhưng chưa từng có trong S (bộ đệm S lệch với DB_TT do tab khác ghi đè
   hoặc bộ nhớ đầy) KHÔNG bị xoá trên máy chủ, mà tải lại toàn bộ để lấy về. */
const thayDB = key => { if(!DB.thay) DB.thay = new Set(); DB.thay.add(key); };
/* nạp bộ nhớ đệm của tài khoản đang dùng ở tab này; chưa có ⇒ seq 0 ⇒ kéo toàn bộ từ máy chủ */
function napCacheDB(){ let co = false; try{ const g = localStorage.getItem(KEY); co = g != null; if(co){ const x = JSON.parse(g); if(!x || !Array.isArray(x.users) || !x.users.length){ localStorage.removeItem(KEY); localStorage.removeItem(DB_TT); co = false; } } }catch(e){ co = false; }   // bản 213: bộ đệm hỏng ⇒ bỏ, kéo lại từ máy chủ
  datLaiTTDB(); if(!co) return false; docTTDB();
  /* bản 220 (máy u114 đẩy lại số công văn mẫu 14/12/2026): bộ đệm S ghi hỏng (bộ nhớ đầy) nhưng trạng thái đồng bộ vẫn ghi được ⇒ S cũ hơn mã băm ⇒ guiDB đẩy giá trị cũ đè máy chủ.
     Nay S lưu kèm _dbSeq; khác DB.seq ⇒ bỏ cả hai, kéo toàn bộ từ máy chủ. */
  try{ const x = JSON.parse(localStorage.getItem(KEY)); if(!x || x._dbSeq !== DB.seq){ localStorage.removeItem(KEY); localStorage.removeItem(DB_TT); datLaiTTDB(); return false; } }catch(e){ datLaiTTDB(); return false; }
  taiDuLieu(); try{ DB.thay = new Set(tachMucDB(S).keys()); }catch(e){} return true; }
/* dọn bộ nhớ cũ trên máy (anh dặn 08/12/2026: xoá cache đăng nhập để khỏi lỗi khi đăng nhập) – chỉ chạy ở bản máy chủ.
   Bỏ: phiên chung + bộ đệm chung bản ≤98, trạng thái đồng bộ chung, bản "trước cập nhật". GIỮ hàng tệp chờ gửi (chuyển sang tài khoản của tab). */
function donCuDB(p){ try{ const n = docNhoDB();
  if(n) localStorage.setItem(DB_TOKEN, JSON.stringify(n)); else localStorage.removeItem(DB_TOKEN);
  const cu = localStorage.getItem('vanphongso_tep_cho');
  if(cu && p){ const k = 'vanphongso_tep_cho_u_' + p.uid; let a = [], b = []; try{ a = JSON.parse(cu) || []; b = JSON.parse(localStorage.getItem(k) || '[]') || []; }catch(e){}
    localStorage.setItem(k, JSON.stringify([...new Set(b.concat(a))].slice(-500))); }
  if(!cu || p) localStorage.removeItem('vanphongso_tep_cho');
  ['vanphongso_phien', 'vanphongso_dongbo', 'vanphongso_banmau', 'vanphongso_banmau_truoc_capnhat'].forEach(k => localStorage.removeItem(k));
  sessionStorage.removeItem('vanphongso_phien'); }catch(e){} }
/* đăng nhập: bỏ bộ đệm cũ của chính tài khoản đó ⇒ luôn tải mới từ máy chủ */
function xoaCacheTKDB(){ try{ localStorage.removeItem(KEY); localStorage.removeItem(DB_TT); }catch(e){} }
function moTabDNKhac(){ if(typeof dongHop==='function') dongHop();
  const a = document.createElement('a'); a.href = location.pathname + '?moi=1'; a.target = '_blank'; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove(); }
const DB_SEP = '\u0001';

/* ---------- băm nhanh (cyrb53) ---------- */
function bamDB(s){ let h1=0xdeadbeef, h2=0x41c6ce57;
  for(let i=0;i<s.length;i++){ const c=s.charCodeAt(i); h1=Math.imul(h1^c,2654435761); h2=Math.imul(h2^c,1597334677); }
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909); h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
  return (h2>>>0).toString(36)+(h1>>>0).toString(36); }
const laDSid = v => Array.isArray(v) && v.length>0 && v.every(x => x && typeof x==='object' && !Array.isArray(x) && x.id!==undefined && x.id!==null);
const laDT = v => v && typeof v==='object' && !Array.isArray(v);

/* S ⇒ Map(khoá → {k,id,v,truoc,h}) – cùng quy tắc với tach_muc() ở máy chủ */
function tachMucDB(src){ const m = new Map();
  for(const k of Object.keys(src)){ if(DB_RIENG.has(k)) continue; const v = src[k]; if(v===undefined || typeof v==='function') continue;
    if(Array.isArray(v) && !v.length && BAO_VE_DB.has(k)) continue;   /* bản 241: không bao giờ sinh '$' = [] cho khoá lưu theo id */
    if(laDSid(v)){ let truoc=null; for(const x of v){ const id=String(x.id), j=JSON.stringify(x); m.set(k+DB_SEP+id,{k,id,v:x,truoc,h:bamDB(j)}); truoc=id; } }
    else if(laDT(v) && Object.keys(v).length){ for(const kk of Object.keys(v)){ const vv=v[kk]; if(vv===undefined) continue; const id='.'+kk; m.set(k+DB_SEP+id,{k,id,v:vv,truoc:null,h:bamDB(JSON.stringify(vv)??'null')}); } }
    else { const j=JSON.stringify(v); m.set(k+DB_SEP+'$',{k,id:'$',v,truoc:null,h:bamDB(j??'null')}); } }
  return m; }

/* Dựng S từ danh sách mục (thứ tự danh sách theo "đứng sau mục nào") */
function dungSDB(muc){ const nhom = {};
  muc.forEach((m,i) => { (nhom[m.k] = nhom[m.k] || []).push({...m, i}); });
  const S2 = {};
  for(const [k, ds] of Object.entries(nhom)){
    const ca = ds.find(m => m.id==='$'), dt = ds.filter(m => m.id.startsWith('.')), dsach = ds.filter(m => m.id!=='$' && !m.id.startsWith('.'));
    if(dsach.length){ const co = new Map(dsach.map(m => [m.id, m])), con = new Map(), goc = [], mo = [];
      dsach.forEach(m => { if(m.truoc===null || m.truoc===undefined) goc.push(m); else if(co.has(m.truoc)) { (con.get(m.truoc) || con.set(m.truoc,[]).get(m.truoc)).push(m); } else mo.push(m); });
      const ra = [], da = new Set(), lui = m => { if(da.has(m.id)) return; da.add(m.id); ra.push(m.v); (con.get(m.id)||[]).sort((a,b)=>b.i-a.i).forEach(lui); };
      goc.sort((a,b)=>b.i-a.i).forEach(lui); mo.sort((a,b)=>a.i-b.i).forEach(lui); dsach.forEach(lui);
      S2[k] = ra; }
    else if(dt.length){ S2[k] = {}; dt.forEach(m => { S2[k][m.id.slice(1)] = m.v; }); }
    else if(ca && !BAO_VE_DB.has(k)) S2[k] = ca.v; }   /* bản 241: khoá lưu theo id không bao giờ lấy bản '$' (mảng rỗng cũ từng xoá sạch luồng văn bản) */
  return S2; }

/* Áp 1 mục từ máy chủ vào S; trả true nếu S đổi */
function apMucDB(m){ const {k, id, v} = m;
  /* bản 241 (sự cố 15/12/2026: '$' = [] của luongVB ghi đè cả mảng ⇒ máy gửi xoá mọi sổ): khoá lưu theo id bỏ qua '$' */
  if(id==='$' && (BAO_VE_DB.has(k) || laDSid(S[k]))) return false;
  if(id==='$'){ if(v===null) return false; if(JSON.stringify(S[k])===JSON.stringify(v)) return false; S[k] = v; return true; }
  if(id.startsWith('.')){ const kk = id.slice(1); if(!laDT(S[k])) S[k] = {};
    if(v===null){ if(!(kk in S[k])) return false; delete S[k][kk]; return true; }
    if(JSON.stringify(S[k][kk])===JSON.stringify(v)) return false; S[k][kk] = v; return true; }
  if(!Array.isArray(S[k])) S[k] = [];
  const a = S[k], i = a.findIndex(x => x && String(x.id)===id);
  if(v===null){ if(i<0) return false; a.splice(i,1); return true; }
  if(i>=0){ if(JSON.stringify(a[i])===JSON.stringify(v)) return false; a[i] = v; return true; }
  if(m.truoc===null || m.truoc===undefined){ a.unshift(v); return true; }
  const j = a.findIndex(x => x && String(x.id)===String(m.truoc)); if(j>=0) a.splice(j+1,0,v); else a.push(v); return true; }

/* ---------- lưu trạng thái đồng bộ trên máy ---------- */
function docTTDB(){ try{ const t = JSON.parse(localStorage.getItem(DB_TT) || 'null'); if(t){ DB.seq=t.seq||0; DB.may=t.may||null; DB.doi=t.doi||null; DB.quyen=t.quyen||null; DB.bam=t.bam||{}; DB.sm=t.sm||{}; } }catch(e){} }
const laTinDB = key => key.startsWith('msgs'+DB_SEP);
const boTinDB = o => { const r = {}; for(const k in o) if(!laTinDB(k)) r[k] = o[k]; return r; };
function ghiTTDB(){ if(DB.ngung) return; try{ localStorage.setItem(DB_TT, JSON.stringify({seq:DB.seq, may:DB.may, doi:DB.doi, quyen:DB.quyen, bam:boTinDB(DB.bam), sm:boTinDB(DB.sm)})); }catch(e){} }
/* ghi số phiên bản máy chủ trả về cho từng mục */
function ghiPBDB(ds){ (ds||[]).forEach(x => { DB.sm[x.k+DB_SEP+x.id] = x.s; }); }
/* áp bản máy chủ trả về (mục bị từ chối / mục máy chủ đã chỉnh): cập nhật S, mã băm, phiên bản */
function apBanMayDB(ds){ let doi = false;
  (ds||[]).forEach(m => { const key = m.k+DB_SEP+m.id; if(DB_RIENG.has(m.k)) return;
    if(apMucDB(m)) doi = true;
    if(m.v===null){ delete DB.bam[key]; delete DB.sm[key]; } else { DB.bam[key] = bamDB(JSON.stringify(m.v)??'null'); DB.sm[key] = m.s; thayDB(key); } });
  return doi; }
/* bản 94: tin chat KHÔNG lưu vào bộ nhớ máy (localStorage ~5 MB sẽ đầy) – mở lại app thì tải cửa sổ tin gần đây từ máy chủ, cuộn lên tải tiếp */
function luuCucBoDB(){ if(DB.ngung) return; try{ localStorage.setItem(KEY, JSON.stringify(Object.assign({}, S, {msgs:[], _dbSeq:DB.seq}))); DB.day=false; }catch(e){ if(!DB.day){ DB.day=true; toast('Bộ nhớ máy đầy – dữ liệu vẫn được lưu an toàn trên máy chủ'); } } }

/* ---------- gọi máy chủ ---------- */
/* bản 157 (anh chốt 11/12/2026 – demo "Xem với vai"): quản trị bật chế độ kiểm thử, xem với vai người khác ⇒ API tệp gửi kèm vai (X-Vai-Thu).
   Máy chủ CHỈ nhận khi cheDoThu bật và người đăng nhập là quản trị hệ thống; dùng thật thì không có header này. */
function vaiThuDB(){ try{ const dn = typeof nguoiDN==='function' && nguoiDN(); return (DB.bat && dn && S.cheDoThu && typeof laQTHT==='function' && laQTHT(dn) && S.me && S.me!==dn.id) ? S.me : ''; }catch(e){ return ''; } }
const hdVaiDB = (h={}) => { const v = vaiThuDB(); if(v) h['X-Vai-Thu'] = v; return h; };
async function apiDB(duong, tuyChon={}){ const h = Object.assign({}, tuyChon.headers||{});
  if(/^\/api\/(tep|taitep)(\/|\?|$)/.test(duong)) hdVaiDB(h);
  if(DB.token && !tuyChon.khongTK) h.Authorization = 'Bearer ' + DB.token;
  let than = tuyChon.body; if(tuyChon.json!==undefined){ h['Content-Type']='application/json'; than=JSON.stringify(tuyChon.json); }
  const ctl = new AbortController(), hen = setTimeout(()=>ctl.abort(), tuyChon.han || 30000);
  try{ const r = await fetch(duong, {method: tuyChon.method || (than!==undefined?'POST':'GET'), headers:h, body:than, signal:ctl.signal, cache:'no-store'});
    if(r.status===401 && !tuyChon.khongTK){ hetPhienDB(); throw new Error('401'); }
    const d = await r.json().catch(()=>({})); if(!r.ok && d.ok===undefined) d.ok=false; d._ma = r.status; return d; }
  finally{ clearTimeout(hen); } }
function datTTDB(t){ DB.tt = t; const e = document.getElementById('db-tt'); if(e){ e.textContent = t==='ok'?'☁️':t==='gui'?'⏳':t==='mat'?'⚠️':''; e.title = t==='ok'?'Đã đồng bộ với máy chủ':t==='gui'?'Đang đồng bộ…':t==='mat'?'Mất kết nối máy chủ – thay đổi đang chờ gửi lại':''; e.classList.toggle('mat', t==='mat'); } }

/* ---------- vòng đồng bộ: gửi thay đổi của mình rồi kéo thay đổi người khác ---------- */
function henDB(ms){ if(!DB.bat || !DB.token || DB.ngung) return; clearTimeout(DB._hen); DB._hen = setTimeout(chuKyDB, ms===undefined?400:ms); }
async function chuKyDB(){ if(!DB.bat || !DB.token || DB.ngung) return; if(DB.dangChay){ DB.lai=true; return; } DB.dangChay=true;
  try{ await guiDB(); await keoDB(); DB.loiLan=0; datTTDB('ok'); }
  catch(e){ if(String(e.message)!=='401'){ DB.loiLan++; datTTDB('mat'); henDB(Math.min(30000, 2000*DB.loiLan)); } }
  finally{ DB.dangChay=false; if(DB.lai){ DB.lai=false; henDB(50); } } }
/* bản 213 (sự cố 14/12/2026: 1 máy xoá 79 tài khoản thật + 22 đơn vị, tạo lại tài khoản mẫu):
   (a) KHÔNG BAO GIỜ gửi xoá users / org / vaiTro – trừ đúng mục vừa xoá tường minh (choPhepXoaDB, xoá đơn vị / vai trò).
   (b) CHẶN LÔ LỚN: quá 20 lệnh xoá hoặc quá 50 mục tạo mới / sửa (không kể thông báo, đã đọc, tin chat, thùng rác) trong 1 lần ⇒ KHÔNG gửi,
       tải lại toàn bộ từ máy chủ; lặp lại lần 2 trong 2 phút ⇒ khoá gửi hẳn, báo tải lại trang. */
/* bản 241 (anh 15/12/2026 "cứ báo đã lưu nhưng vài giây sau bị máy khác xoá"): mở rộng danh sách bảo vệ – cấu hình (luồng / loại văn bản,
   loại đề xuất, thư ký) cũng chỉ xoá khi NGƯỜI DÙNG BẤM NÚT XOÁ: nút đó gọi xoaChuDong(k,id) ⇒ lệnh xoá gửi kèm chuDong:true;
   máy chủ (bản 242) từ chối mọi lệnh xoá các khoá này không có chuDong. Thêm nút xoá mới cho các khoá này ⇒ PHẢI gọi xoaChuDong. */
const BAO_VE_DB = new Set(['users','org','vaiTro','luongVB','loaiVB','loaiDX','thuKy']), NHE_DB = new Set(['tb','daDoc','msgs','thungRac']);
DB.choXoa = new Set();
function choPhepXoaDB(k, id){ DB.choXoa.add(k+DB_SEP+id); }
const xoaChuDong = (k, id) => choPhepXoaDB(k, String(id));
function chanLoDB(ly){ const now = Date.now(); console.error('guiDB chặn:', ly);
  if(DB.chanLuc && now - DB.chanLuc < 120000){ DB.khoaGui = true; toast('⚠ Đã dừng đồng bộ để bảo vệ dữ liệu – tải lại trang (F5). Nếu lặp lại, báo P.CNTT.'); }
  else toast('⚠ Thay đổi bất thường (' + ly + ') – không gửi, đang tải lại dữ liệu từ máy chủ');
  DB.chanLuc = now; DB.canTaiLai = true; }
async function guiDB(){ if(DB.khoaGui || !DB.seq) return;   /* chưa kéo toàn bộ từ máy chủ lần nào ⇒ không gửi gì */ const cur = tachMucDB(S), ds = [];
  cur.forEach((m,key) => { if(DB.bam[key]!==m.h) ds.push({k:m.k, id:m.id, v:m.v, truoc:m.truoc, goc:DB.sm[key]||0}); });
  Object.keys(DB.bam).forEach(key => { if(!cur.has(key) && !laTinDB(key)){ if(!(DB.thay && DB.thay.has(key))){ DB.canTaiLai = true; return; }   // bản 207: chưa từng có trên máy ⇒ không xoá, tải lại
      const [k,id] = key.split(DB_SEP);
      if(id==='$' && BAO_VE_DB.has(k)) return;   /* bản 241: '$' cũ của khoá theo id – không gửi gì, không tải lại */
      if(BAO_VE_DB.has(k) && !DB.choXoa.has(key)){ DB.canTaiLai = true; console.error('guiDB: bỏ lệnh xoá', k, id); return; }   // bản 213
      ds.push(Object.assign({k, id, v:null, goc:DB.sm[key]||0}, DB.choXoa.has(key)?{chuDong:true}:{})); } });
  if(!ds.length) return;
  const nXoa = ds.filter(m => m.v===null && !NHE_DB.has(m.k)).length, nSua = ds.filter(m => m.v!==null && !NHE_DB.has(m.k)).length;
  if(nXoa > 20 || nSua > 50){ chanLoDB(nXoa > 20 ? nXoa + ' mục bị xoá' : nSua + ' mục thay đổi'); return; }
  datTTDB('gui'); let veLai = false;
  for(let i=0;i<ds.length;i+=400){ const lo = ds.slice(i,i+400);
    const r = await apiDB('/api/gui', {json:{muc:lo, pb:PB_APP}}); if(!r.ok){ if(r.banCu || /bản cũ/i.test(r.loi||'')) banCuDB(r.loi); throw new Error(r.loi || 'gửi lỗi'); }
    lo.forEach(m => { const key = m.k+DB_SEP+m.id; if(m.v===null){ DB.choXoa.delete(key); delete DB.bam[key]; delete DB.sm[key]; DB.thay && DB.thay.delete(key); } else { DB.bam[key] = cur.get(key).h; thayDB(key); } });
    ghiPBDB(r.phienban);
    if(apBanMayDB(r.doi)) veLai = true;
    if((r.tuchoi||[]).length){ if(apBanMayDB(r.tuchoi)) veLai = true;
      const ly = r.tuchoi.filter(x => !['tb','thungRac','daDoc'].includes(x.k)).map(x => x.ly);
      if(ly.length) toast('⚠ ' + [...new Set(ly)].slice(0,2).join(' · ')); }
    if(r.quyen && DB.quyen && r.quyen!==DB.quyen) DB.canTaiLai = true; }
  ghiTTDB(); if(veLai){ luuCucBoDB(); lamMoiDB(); } }
/* bản 222 (14/12/2026: tab admin mở từ trước bản 213 đẩy lại state cũ, ghi đè việc gỡ vai nghia.nt): mỗi lô gửi kèm pb = PB_APP;
   máy chủ từ chối cả lô nếu thiếu / thấp hơn bản tối thiểu ⇒ máy này ngừng gửi, cập nhật app và tải lại trang (chống lặp: tối đa 1 lần / 60 giây). */
function banCuDB(loi){ DB.khoaGui = true; toast('⚠ ' + (loi || 'App trên máy này là bản cũ') + ' – đang tải lại bản mới…');
  let lan = 0; try{ lan = +sessionStorage.getItem('vps_tailai_bancu') || 0; }catch(e){}
  if(Date.now() - lan < 60000) return; try{ sessionStorage.setItem('vps_tailai_bancu', Date.now()); }catch(e){}
  const tai = () => location.reload();
  try{ (navigator.serviceWorker && navigator.serviceWorker.getRegistration ? navigator.serviceWorker.getRegistration() : Promise.resolve(null))
    .then(g => g && g.update()).catch(()=>{}).then(() => setTimeout(tai, 1500)); }catch(e){ setTimeout(tai, 1500); } }
async function keoDB(){ const r = await apiDB('/api/thaydoi?tu='+DB.seq); if(!r.ok) throw new Error(r.loi||'kéo lỗi');
  if(r.doi!==DB.doi || DB.canTaiLai || (r.quyen && DB.quyen && r.quyen!==DB.quyen)){ DB.canTaiLai = false; await keoToanBoDB(); lamMoiDB(); return; }   // khôi phục toàn bộ / đổi tổ chức, quyền ⇒ lấy lại cả bộ
  let doi = false;
  (r.muc||[]).forEach(m => { const key = m.k+DB_SEP+m.id; if(m.v===null){ delete DB.bam[key]; delete DB.sm[key]; } else { DB.bam[key] = bamDB(JSON.stringify(m.v)??'null'); DB.sm[key] = m.s; thayDB(key); } if(!DB_RIENG.has(m.k) && apMucDB(m)) doi = true; });
  const seqDoi = DB.seq !== r.seq; DB.seq = r.seq; ghiTTDB(); if(doi || seqDoi) luuCucBoDB(); if(doi) lamMoiDB();
  if(DB.canNapTin){ DB.canNapTin = false; await napTinDB(); } }   // mở app lúc mất mạng ⇒ có mạng lại thì tải cửa sổ tin chat
/* tin chat: cửa sổ gần đây (máy vừa mở lại) và tin cũ của 1 hội thoại khi cuộn lên */
function apTinDB(ds){ let n = 0; S.msgs = S.msgs || [];
  (ds||[]).forEach(m => { if(m.v===null) return; const key = 'msgs'+DB_SEP+m.id; if(apMucDB(m)) n++; DB.bam[key] = bamDB(JSON.stringify(m.v)??'null'); DB.sm[key] = m.s; thayDB(key); });
  return n; }
async function napTinDB(){ const r = await apiDB('/api/tin', {han:60000}); if(!r.ok) return 0; const n = apTinDB(r.muc); if(n) lamMoiDB(); return n; }
DB.tinHet = {};
async function taiTinCuDB(ch){ if(!DB.bat || !DB.token || !ch || DB.tinHet[ch]) return 0;
  const cu = (S.msgs||[]).filter(m => m.ch===ch).reduce((a,m) => (!a || m.at < a) ? m.at : a, '');
  const r = await apiDB('/api/tin?ch='+encodeURIComponent(ch)+'&truoc='+encodeURIComponent(cu||'')+'&n=50', {han:60000}).catch(()=>({ok:false}));
  if(!r.ok) return 0; if(r.het) DB.tinHet[ch] = true;
  const n = apTinDB(r.muc); if(n) lamMoiDB(); return n; }
/* bản 198 (anh 14/12/2026: tin lặp lúc máy chủ đổi quyền / khởi động lại): mục MỚI tạo trên máy mà chưa lên máy chủ (tin vừa gõ, việc vừa giao)
   KHÔNG bị bỏ khi tải lại toàn bộ – trước đây S bị thay bằng bản máy chủ nên tin vừa gõ biến mất, người dùng tưởng chưa gửi và gõ lại */
function mucChoGuiDB(){ const ra = []; if(!S || !DB.seq || !Object.keys(DB.bam).length) return ra;   // máy chưa từng đồng bộ (đăng nhập lần đầu) ⇒ không giữ gì
  const moi = x => { const t = Date.parse((x && (x.at || x.created)) || ''); return !isNaN(t) && Date.now() - t < 1800e3; };   // chỉ mục vừa tạo trong 30 phút
  try{ tachMucDB({msgs:S.msgs||[], tasks:S.tasks||[]}).forEach((m,key) => { if(DB.bam[key]===undefined && !DB.sm[key] && moi(m.v)) ra.push(m); }); }catch(e){}
  return ra; }
async function keoToanBoDB(){ const r = await apiDB('/api/toanbo', {han:120000}); if(!r.ok) throw new Error(r.loi||'kéo lỗi');
  const S2 = dungSDB(r.muc||[]), tt = await apiDB('/api/trangthai', {khongTK:true}).catch(()=>({}));
  const cho = mucChoGuiDB().filter(m => !(r.muc||[]).some(x => x.k===m.k && String(x.id)===m.id));
  DB.bam = {}; tachMucDB(S2).forEach((m,key) => { DB.bam[key] = m.h; }); DB.thay = new Set(Object.keys(DB.bam));
  DB.sm = {}; (r.muc||[]).forEach(m => { DB.sm[m.k+DB_SEP+m.id] = m.s; });
  DB_RIENG.forEach(k => { if(S && S[k]!==undefined) S2[k] = S[k]; });
  DB.seq = r.seq; DB.doi = r.doi; DB.quyen = r.quyen || null; DB.may = tt.may || DB.may; ghiTTDB();
  const tin = S2.msgs || [];
  taiDuLieu(S2);   // bản 213: di trú chạy THẲNG trên bản máy chủ (không đọc lại bộ nhớ máy – từng rơi về DU_LIEU_MAU); dữ liệu mẫu không bao giờ thêm vào
  S.msgs = tin; luuCucBoDB();
  cho.forEach(m => { try{ apMucDB(m); }catch(e){} });   // bản 198: giữ mục chưa gửi – DB.bam không có ⇒ guiDB tự gửi lên
  henDB(300); }

/* vẽ lại khi có thay đổi từ máy khác – hoãn nếu người dùng đang gõ trong trang */
function lamMoiDB(){ if(typeof nguoiDN!=='function' || !nguoiDN()) return;
  const a = document.activeElement, noi = document.getElementById('noidung');
  /* bản 242 (anh 15/12/2026: "mình gửi cứ báo đang gửi hoài trong khi bài test thì báo nhận rất nhanh"): gửi xong con trỏ quay lại ô chat ⇒
     trước đây hoãn vẽ mãi (tin mình "⏳ Đang gửi…", tin người khác không hiện) cho tới khi bấm ra ngoài. Ô chat: vẽ lại ngay, giữ chữ đang gõ + vị trí con trỏ. */
  if(a && a.id==='chat-o' && noi && noi.contains(a)){ const gt=a.value, d=a.selectionStart, c=a.selectionEnd; clearTimeout(DB._ve); DB.choVe = false;
    try{ ve(); }catch(e){ console.error('ve', e); }
    const b=document.getElementById('chat-o'); if(b){ b.value=gt; try{ b.focus({preventScroll:true}); b.setSelectionRange(d,c); }catch(e){} if(gt) b.dispatchEvent(new Event('input')); }
    return; }
  if(a && noi && noi.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type!=='checkbox'){ DB.choVe = true; clearTimeout(DB._ve); DB._ve = setTimeout(lamMoiDB, 1500);
    /* bản 224: đang gõ thì hoãn vẽ trang nhưng chuông + thông báo hệ thống vẫn báo ngay */
    try{ const n=soTB(), c=document.getElementById('nut-tb'); if(c) c.innerHTML='🔔'+(n?`<span class="so-tb">${n}</span>`:''); baoHeThong(); }catch(e){} return; }
  DB.choVe = false; try{ ve(); }catch(e){ console.error('ve', e); } }

/* ---------- kênh sự kiện (fetch đọc luồng – token đi trong header, không lộ trong nhật ký) ---------- */
async function moSuKienDB(){ if(!DB.bat || !DB.token || DB.sk || DB.ngung) return; const ctl = new AbortController(); DB.sk = ctl;
  try{ const r = await fetch('/api/sukien', {headers:{Authorization:'Bearer '+DB.token}, signal:ctl.signal, cache:'no-store'});
    if(r.status===401){ hetPhienDB(); return; }
    if(!r.ok || !r.body) throw new Error('sk');
    const doc = r.body.getReader(), giai = new TextDecoder(); let dem = '';
    datTTDB('ok');
    for(;;){ const {value, done} = await doc.read(); if(done) break; dem += giai.decode(value, {stream:true});
      let i; while((i = dem.indexOf('\n\n')) >= 0){ const khoi = dem.slice(0,i); dem = dem.slice(i+2);
        if(/^event: du$/m.test(khoi)){ DB.skDu = true; continue; }   // tài khoản đã mở quá nhiều tab / máy: máy chủ nhường luồng cho tab mới
        const d = (khoi.match(/^data: (.*)$/m) || [])[1]; if(d && Number(d) > DB.seq) henDB(150); } } }
  catch(e){ if(ctl.signal.aborted) return; }
  finally{ if(DB.sk===ctl){ DB.sk = null; if(DB.bat && DB.token){ const du = DB.skDu; DB.skDu = false; if(!du) datTTDB('mat');
    setTimeout(()=>{ moSuKienDB(); henDB(0); }, du ? 60000 : 3000); } } } }
function dongSuKienDB(){ if(DB.sk){ const c = DB.sk; DB.sk = null; c.abort(); } }

/* ---------- tệp: cất trên máy + tải lên máy chủ; máy khác thiếu thì tải về ---------- */
function hangTepDB(){ try{ return JSON.parse(localStorage.getItem(DB_TEP) || '[]'); }catch(e){ return []; } }
function ghiHangTepDB(a){ try{ localStorage.setItem(DB_TEP, JSON.stringify([...new Set(a)].slice(-500))); }catch(e){} }
async function taiLenTepDB(id, blob){ if(!DB.bat || !DB.token || !blob) return false;
  try{ const r = await fetch('/api/tep/'+encodeURIComponent(id), {method:'PUT', headers:hdVaiDB({Authorization:'Bearer '+DB.token, 'Content-Type': blob.type || 'application/octet-stream', 'X-Ten-Tep': encodeURIComponent(blob.name || '')}), body:blob});
    if(r.ok || r.status===409){ ghiHangTepDB(hangTepDB().filter(x => x!==id)); return true; } }catch(e){}
  ghiHangTepDB(hangTepDB().concat([id])); return false; }
async function guiTepChoDB(){ for(const id of hangTepDB()){ const b = await _layTepGoc(id); if(b) await taiLenTepDB(id, b); else ghiHangTepDB(hangTepDB().filter(x => x!==id)); } }
async function guiMoiTepDB(){ try{ const db = await moKho(); const ks = await new Promise((ok,loi)=>{ const q = db.transaction('tep').objectStore('tep').getAllKeys(); q.onsuccess=()=>ok(q.result||[]); q.onerror=()=>loi(q.error); });
    for(const id of ks){ const b = await _layTepGoc(id); if(b) await taiLenTepDB(String(id), b); } }catch(e){ console.warn('guiMoiTepDB', e); } }
const _catTepGoc = catTep, _layTepGoc = layTep;
catTep = async function(id, blob){ await _catTepGoc(id, blob); if(DB.bat) taiLenTepDB(id, blob); };
layTep = async function(id){
  /* bản 151: máy chủ che tệp bảo mật cao (khoaBM) với người không có tên ⇒ xoá luôn bản đã cất trên máy (lỡ tải trước khi khoá), không đưa ra */
  const mBM = DB.bat && typeof timMucTep==='function' ? timMucTep(id) : null;
  if(mBM && mBM.khoaBM){ if(typeof boTepMayTai==='function') boTepMayTai(id); return null; }
  /* bản 157: đang xem với vai (chế độ thử) – máy chủ không che cho quản trị nữa ⇒ hỏi quyền theo vai; tệp bảo mật lấy thẳng máy chủ, không dùng / không cất bản trên máy */
  if(vaiThuDB() && typeof ttTepTai==='function'){ const tt = await ttTepTai(id);
    if(tt.khongXem) return null;
    if(tt.chiXem){ try{ const r = await fetch('/api/tep/'+encodeURIComponent(id), {headers:hdVaiDB({Authorization:'Bearer '+DB.token}), cache:'no-store'}); return r.ok ? await r.blob() : null; }catch(e){ return null; } } }
  const b = await _layTepGoc(id); if(b || !DB.bat || !DB.token) return b;
  /* bản 129: tệp cũ có thể nằm ở kho Google Drive – máy chủ lấy về mất vài giây ⇒ báo cho người dùng khỏi tưởng treo */
  const hen = setTimeout(()=>toast('⏳ Đang lấy tệp từ kho lưu trữ…'), 900);
  try{ const r = await fetch('/api/tep/'+encodeURIComponent(id), {headers:hdVaiDB({Authorization:'Bearer '+DB.token}), cache:'no-cache'}); clearTimeout(hen);   /* bản 170: luôn hỏi lại máy chủ – tệp đã thu hồi / mất quyền không lấy từ bản đệm cũ */
    if(r.ok){ const x = await r.blob(); await _catTepGoc(id, x); return x; }
    if(r.status===503) toast('Chưa lấy được tệp từ kho lưu trữ – thử lại sau ít phút'); }catch(e){ clearTimeout(hen); }
  return null; };

/* ---------- lưu: không bỏ tin khi bộ nhớ đầy, hẹn gửi lên máy chủ ---------- */
const _luuGocDB = luu;
/* bản 273 (anh 16/12/2026 ảnh "Bộ nhớ bản mẫu đầy – tệp quá lớn" + màn trắng trên app VPS): lúc mở app, taiDuLieu() lưu khi CHƯA biết có máy chủ
   (DB.bat còn false) ⇒ chạy lưu kiểu bản mẫu: ghi cả S kèm tin chat vào localStorage ⇒ tràn bộ nhớ, còn bỏ mất 1 tin (S.msgs.pop).
   Chưa kiểm xong máy chủ thì KHÔNG lưu – đồng bộ (luuCucBoDB) hoặc bản mẫu sẽ lưu ở lần kế. */
luu = function(){ if(!DB.bat){ if(!DB.daKiem) return true; return _luuGocDB(); } luuCucBoDB(); henDB(); return true; };

/* ---------- khởi động: kiểm có máy chủ không ---------- */
const _batDauGocDB = batDauPhien;
batDauPhien = function(){ if(!DB.daKiem){ khoiDongDB(); return false; }
  if(DB.bat && !DB.token){ xoaPhien(); veDN(); return false; }
  return _batDauGocDB(); };
function chayAppDB(){ if(!batDauPhien()) return; if(location.hash!=='#homnay') history.replaceState(null,'',location.pathname+location.search+'#homnay'); ve(); setTimeout(kiemNhacLich,1500); }
/* bản 180 (anh 12/12/2026: "trên server, thu hồi ông thành cũng ko thấy"): tab mở đúng lúc máy chủ khởi động lại từng rơi IM LẶNG về bản mẫu
   ngay trên địa chỉ máy chủ ⇒ mọi thao tác chỉ ghi vào máy. Nay chế độ bản mẫu quyết theo ĐỊA CHỈ: chỉ file:, *.github.io, claude, localhost / 127.0.0.1.
   Địa chỉ máy chủ thật mà chưa gọi được /api/trangthai ⇒ màn "Đang kết nối máy chủ…", tự thử lại giãn dần, KHÔNG BAO GIỜ chạy bản mẫu. */
const laDiaChiMauDB = () => !location.protocol.startsWith('http') || /(^|\.)github\.io$|claude|^localhost$|^127\.0\.0\.1$|^\[::1\]$/i.test(location.hostname);
DB.lanNoi = 0;
function choNoiDB(){ DB.lanNoi++; const giay = Math.min(30, 2*DB.lanNoi); let e = document.getElementById('db-noi');
  if(!e){ e = document.createElement('div'); e.id = 'db-noi'; document.body.appendChild(e); }
  e.innerHTML = `<div class="db-noi-hop"><div style="font-size:40px">⏳</div><h2>Đang kết nối máy chủ…</h2>
    <p>Máy chủ đang khởi động lại hoặc mạng chập chờn. App <b>tự thử lại sau ${giay} giây</b> (lần ${DB.lanNoi}).</p>
    <p>Chưa nối được thì chưa làm việc được – để tránh thao tác chỉ lưu trên máy mà không gửi lên máy chủ.</p>
    <button class="nut" onclick="clearTimeout(DB._noi);khoiDongDB()">🔄 Thử lại ngay</button></div>`;
  clearTimeout(DB._noi); DB._noi = setTimeout(khoiDongDB, giay*1000); }
function xongNoiDB(){ clearTimeout(DB._noi); DB.lanNoi = 0; document.getElementById('db-noi')?.remove(); }
/* bản 208 (anh 14/12/2026: "1 tài khoản chỉ được mở 1 tab trong trình duyệt"): 2 tab cùng tài khoản trên CÙNG trình duyệt dùng chung bộ nhớ máy
   (localStorage) nên ghi đè lẫn nhau ⇒ từng làm máy gửi lệnh xoá nhầm (tin Bảng tin bị xoá). Nay mỗi trình duyệt chỉ 1 tab chạy / tài khoản
   (Web Locks 'vps-tab-<uid>'); tab sau hiện màn "Đang mở ở tab khác" + nút "Dùng ở tab này" (tab cũ dừng hẳn, không gửi gì nữa).
   Máy khác / trình duyệt khác (Chrome máy tính + Chrome iPhone) có bộ nhớ riêng ⇒ dùng song song bình thường. */
const KENH_TAB_DB = (typeof BroadcastChannel==='function') ? new BroadcastChannel('vps-tab') : null;
function giuTabDB(uid, cho){ if(!navigator.locks || !uid) return Promise.resolve(true);
  return new Promise(ok => { let xong = false; const tg = cho ? setTimeout(() => { if(!xong){ xong = true; ok(true); } }, 5000) : 0;   // tab cũ ngủ (điện thoại) không trả khoá ⇒ 5 giây vẫn vào
    navigator.locks.request('vps-tab-'+uid, cho ? {} : {ifAvailable:true}, lock => { if(!lock){ if(!xong){ xong = true; ok(false); } return; }
      clearTimeout(tg); if(!xong){ xong = true; ok(true); } return new Promise(tha => { DB.thaTab = tha; }); }).catch(() => { if(!xong){ xong = true; ok(true); } }); }); }
function ngungTabDB(){ DB.ngung = true; clearTimeout(DB._hen); dongSuKienDB(); if(DB.thaTab){ DB.thaTab(); DB.thaTab = null; } }
function veTabKhacDB(uid, biLay){ let e = document.getElementById('db-noi'); if(!e){ e = document.createElement('div'); e.id = 'db-noi'; document.body.appendChild(e); }
  e.innerHTML = `<div class="db-noi-hop"><div style="font-size:40px">🗂️</div><h2>${biLay?'Đã chuyển sang tab khác':'Tài khoản đang mở ở tab khác'}</h2>
    <p>Mỗi trình duyệt chỉ dùng <b>1 tab</b> cho một tài khoản để dữ liệu không ghi đè nhau. Máy khác (điện thoại, máy tính khác) vẫn dùng song song bình thường.</p>
    <button class="nut chinh" onclick="layTabDB('${uid}')">Dùng ở tab này</button></div>`; }
async function layTabDB(uid){ ngungTabDB(); if(KENH_TAB_DB) KENH_TAB_DB.postMessage({lay:uid}); const b = document.querySelector('#db-noi .nut'); if(b){ b.disabled = true; b.textContent = 'Đang chuyển…'; }
  await giuTabDB(uid, true); if(DB.thaTab){ DB.thaTab(); DB.thaTab = null; } location.reload(); }
if(KENH_TAB_DB) KENH_TAB_DB.onmessage = ev => { const d = ev.data || {}; if(d.lay && DB.uid === d.lay && !DB.ngung){ ngungTabDB(); veTabKhacDB(d.lay, true); } };
async function khoiDongDB(){ let tt = null;
  if(location.protocol.startsWith('http')){ try{ tt = await apiDB('/api/trangthai', {khongTK:true, han:4000}); }catch(e){ tt = null; } }
  const p = location.protocol.startsWith('http') ? chonPhienDB() : null;
  if(p && !laDiaChiMauDB() && !(await giuTabDB(p.uid))){ DB.uid = p.uid; DB.ngung = true; veTabKhacDB(p.uid); return; }   // bản 208: 1 tab / tài khoản / trình duyệt
  if(!tt || !tt.dongbo){
    if(p){ datKhoaDB(p.uid); napCacheDB(); DB.token = p.token; }   // nạp trước để biết DB.may (máy này từng đồng bộ chưa)
    if(!laDiaChiMauDB() && !(p && DB.may)){ if(p){ datKhoaDB(null); DB.token = null; } choNoiDB(); return; }   // bản 180–181: địa chỉ máy chủ ⇒ chờ nối, không rơi về bản mẫu
    xongNoiDB();
    if(!(p && DB.may)){ if(p){ datKhoaDB(null); DB.token = null; datLaiTTDB(); taiDuLieu(); } DB.daKiem = true; chayAppDB(); return; }   // không có máy chủ ⇒ chạy như bản mẫu
    PHIEN = {u:p.uid}; DB.bat = true; DB.daKiem = true; DB.canNapTin = true; datTTDB('mat'); chayAppDB(); henDB(5000); return; }   // từng đồng bộ, đang mất mạng ⇒ dùng bản trên máy, gửi sau
  xongNoiDB(); DB.bat = true; DB.ban = tt; document.body.classList.add('che-do-dongbo'); donCuDB(p);
  if(!p){ DB.daKiem = true; xoaPhien(); veDN(); return; }
  datKhoaDB(p.uid); DB.token = p.token; napCacheDB();
  try{ if(DB.may!==tt.may || DB.doi!==tt.doi || !DB.seq) await keoToanBoDB(); else { await guiDB(); await keoDB(); await napTinDB(); } datTTDB('ok'); }
  catch(e){ if(String(e.message)==='401'){ DB.daKiem = true; boPhienDB(); xoaPhien(); veDN(); return; } datTTDB('mat'); }
  DB.daKiem = true; chayAppDB(); moSuKienDB(); guiTepChoDB(); }
function hetPhienDB(){ boPhienDB(); dongSuKienDB(); if(typeof PHIEN!=='undefined' && PHIEN){ xoaPhien(); veDN(); setTimeout(()=>loiDN('Phiên đăng nhập đã hết hạn – đăng nhập lại'), 80); } }

/* ---------- đăng nhập / đăng xuất qua máy chủ ---------- */
const _xuLyDNGocDB = xuLyDN;
xuLyDN = async function(){ if(!DB.bat) return _xuLyDNGocDB();
  const tk = $('#dn-tk').value, mk = $('#dn-mk').value, nho = $('#dn-nho').checked, nut = $('#dn-nut');
  nut.disabled = true; nut.textContent = 'Đang kiểm tra…';
  let r; try{ r = await apiDB('/api/dangnhap', {json:{tk, mk, nho}, khongTK:true}); }catch(e){ r = {ok:false, loi:'Không kết nối được máy chủ – kiểm tra mạng'}; }
  nut.disabled = false; nut.textContent = 'Đăng nhập';
  if(r.khoiTao) return khoiTaoDB(tk, mk, nho);
  if(!r.ok){ loiDN(r.loi || 'Không đăng nhập được'); return; }
  if(!(await giuTabDB(r.uid))){ if(KENH_TAB_DB) KENH_TAB_DB.postMessage({lay:r.uid}); await giuTabDB(r.uid, true); }   // bản 208: đăng nhập ở tab này ⇒ tab cũ cùng tài khoản dừng
  DB.token = r.token; datKhoaDB(r.uid); ghiPhienDB(r.uid, r.token, nho); datLaiTTDB(); xoaCacheTKDB();
  try{ nut.disabled = true; nut.textContent = 'Đang tải dữ liệu…'; await keoToanBoDB(); }catch(e){ DB.token = null; datLaiTTDB(); nut.disabled = false; nut.textContent = 'Đăng nhập'; loiDN('Tải dữ liệu lỗi – thử lại'); return; }
  ghiPhien(r.uid, nho); moSuKienDB(); guiTepChoDB(); datTTDB('ok');
  const u = nguoiDN(); if(u && u.doiMK){ veDoiMKBatBuoc(); return; }
  vaoApp(); };
/* Máy chủ còn trống: quản trị đưa bộ dữ liệu đang có trên máy này lên làm dữ liệu chung (1 lần) */
async function khoiTaoDB(tk, mk, nho){ const u = timTK(tk);
  if(!u || !(await khopMK(u, mk)) || !laQTHT(u)){ loiDN('Máy chủ chưa có dữ liệu – cần tài khoản Quản trị hệ thống đăng nhập lần đầu để khởi tạo'); return; }
  if(!hoi('Máy chủ chưa có dữ liệu. Đưa toàn bộ dữ liệu đang có trên máy này lên làm DỮ LIỆU CHUNG cho mọi người?', ()=>khoiTaoDB2(tk, mk, nho))) return;
  khoiTaoDB2(tk, mk, nho); }
async function khoiTaoDB2(tk, mk, nho){ const S2 = {}; Object.keys(S).forEach(k => { if(!DB_RIENG.has(k)) S2[k] = S[k]; });
  const r = await apiDB('/api/khoitao', {json:{tk, mk, S:S2}, khongTK:true, han:120000}).catch(()=>({ok:false, loi:'Không kết nối được máy chủ'}));
  if(!r.ok){ loiDN(r.loi || 'Khởi tạo lỗi'); return; }
  DB.token = r.token; datKhoaDB(r.uid); ghiPhienDB(r.uid, r.token, nho); datLaiTTDB(); xoaCacheTKDB();
  await keoToanBoDB(); ghiPhien(r.uid, nho); moSuKienDB(); guiMoiTepDB(); datTTDB('ok'); toast('Đã khởi tạo máy chủ – từ giờ mọi máy dùng chung dữ liệu'); vaoApp(); }
const _docPhienGocDB = docPhien, _ghiPhienGocDB = ghiPhien;
docPhien = function(){ if(!DB.bat) return _docPhienGocDB(); return (DB.uid && DB.token) ? {u:DB.uid} : null; };
ghiPhien = function(uid, nho){ if(!DB.bat) return _ghiPhienGocDB(uid, nho); PHIEN = {u:uid, luc:new Date().toISOString()}; };
const _xoaPhienGocDB = xoaPhien;
/* bản 130: đăng xuất (bản máy chủ) ⇒ xoá các tệp đã mở còn lưu trong trình duyệt (máy dùng chung, điện thoại mất) – trừ khi còn tệp chưa gửi lên máy chủ */
function xoaTepMayDB(){ try{ if(hangTepDB().length) return; KHO_MEM.clear(); moKho().then(db=>{ const t=db.transaction('tep','readwrite'); t.objectStore('tep').clear(); }).catch(()=>{}); }catch(e){} }
xoaPhien = function(){ if(DB.bat && DB.token){ const t = DB.token; xoaTepMayDB(); fetch('/api/dangxuat', {method:'POST', headers:{Authorization:'Bearer '+t}}).catch(()=>{});
    boPhienDB(); dongSuKienDB(); }
  return _xoaPhienGocDB(); };

/* ---------- mật khẩu ở máy chủ: đổi (lần đầu / chủ động), quên mật khẩu (mã 6 số gửi email) ---------- */
const _luuDoiMKBBGocDB = luuDoiMKBatBuoc, _luuDoiMKGocDB = luuDoiMK, _guiMaQuenGocDB = guiMaQuen, _datLaiQuaMaGocDB = datLaiQuaMa;
luuDoiMKBatBuoc = async function(){ if(!DB.bat) return _luuDoiMKBBGocDB(); const u = nguoiDN(); if(!u){ veDN(); return; }
  const mk = $('#dn-moi').value, l = loiMKMoi(u, mk, $('#dn-moi2').value); if(l){ loiDN(l); return; }
  const r = await apiDB('/api/doimk', {json:{moi:mk}}).catch(()=>({ok:false, loi:'Không kết nối được máy chủ'}));
  if(!r.ok){ loiDN(r.loi || 'Không đổi được mật khẩu'); return; }
  await keoDB().catch(()=>{}); vaoApp(); toast('Đã đổi mật khẩu'); };
luuDoiMK = async function(){ if(!DB.bat) return _luuDoiMKGocDB(); const u = nguoiDN(); if(!u) return;
  const mk = $('#dn-moi').value, l = loiMKMoi(u, mk, $('#dn-moi2').value); if(l){ loiDN(l); return; }
  const r = await apiDB('/api/doimk', {json:{cu:$('#dm-cu').value, moi:mk}}).catch(()=>({ok:false, loi:'Không kết nối được máy chủ'}));
  if(!r.ok){ loiDN(r.loi || 'Không đổi được mật khẩu'); return; }
  await keoDB().catch(()=>{}); dongHopNho(); toast('Đã đổi mật khẩu – các máy khác đang đăng nhập tài khoản này phải đăng nhập lại'); };
guiMaQuen = async function(){ if(!DB.bat) return _guiMaQuenGocDB(); const x = $('#dn-tk').value.trim(); if(!x){ loiDN('Nhập tên đăng nhập hoặc email'); return; }
  const r = await apiDB('/api/quenmk', {json:{tk:x}, khongTK:true}).catch(()=>({ok:false, loi:'Không kết nối được máy chủ'}));
  if(!r.ok){ loiDN(r.loi || 'Không gửi được mã'); return; }
  DB.tkQuen = x;
  khungDN(`<form class="dn-the" autocomplete="on" onsubmit="event.preventDefault();datLaiQuaMa()">
  ${htmlDauDN('Đặt lại mật khẩu')}
  <div class="dn-ok">${esc(r.tb || 'Nếu thông tin đúng, mã xác nhận đã được gửi về email của tài khoản.')}</div>
  ${r.chuaEmail?'<div class="dn-thu"><b>Máy chủ chưa gửi được email.</b> Liên hệ Quản trị hệ thống (P.CNTT) để lấy mã, hoặc nhờ đặt lại mật khẩu.</div>':''}
  <input type="text" name="username" autocomplete="username" value="${esc(x)}" hidden>
  <label for="dn-ma">Mã xác nhận (6 số)</label>
  <input type="text" id="dn-ma" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required>
  <label for="dn-moi">Mật khẩu mới (ít nhất 8 ký tự, có chữ và số)</label>
  <div class="dn-mk"><input type="password" id="dn-moi" autocomplete="new-password" required>${nutMat('dn-moi')}</div>
  <label for="dn-moi2">Nhập lại mật khẩu mới</label>
  <input type="password" id="dn-moi2" autocomplete="new-password" required>
  <div class="dn-loi" id="dn-loi" role="alert"></div>
  <button class="nut to chinh dn-nut" type="submit">Đặt lại mật khẩu</button>
  <a class="dn-link" onclick="veQuenMK()">Gửi lại mã</a> <a class="dn-link" onclick="veDN()">Quay lại đăng nhập</a>
</form>`); };
datLaiQuaMa = async function(){ if(!DB.bat) return _datLaiQuaMaGocDB(); const ma = $('#dn-ma').value.replace(/\D/g,''), mk = $('#dn-moi').value;
  if(mk !== $('#dn-moi2').value){ loiDN('Hai lần nhập mật khẩu mới không giống nhau'); return; }
  const r = await apiDB('/api/datlaimk', {json:{tk:DB.tkQuen, ma, moi:mk}, khongTK:true}).catch(()=>({ok:false, loi:'Không kết nối được máy chủ'}));
  if(!r.ok){ loiDN(r.loi || 'Không đặt lại được'); return; }
  const tk = DB.tkQuen; veDN(); const t = $('#dn-tk'); if(t) t.value = tk; const e = document.getElementById('dn-loi'); if(e){ e.className = 'dn-ok'; e.textContent = 'Đã đặt lại mật khẩu – đăng nhập bằng mật khẩu mới.'; } };

/* ---------- cấp số văn bản ở máy chủ (1 giao dịch – hai người bấm cùng lúc không bị trùng số) ---------- */
function goiNgayDB(duong, json){ const x = new XMLHttpRequest();
  try{ x.open('POST', duong, false); x.setRequestHeader('Content-Type','application/json'); x.setRequestHeader('Authorization','Bearer '+DB.token); x.send(JSON.stringify(json));
    if(x.status===401){ setTimeout(hetPhienDB, 0); return {ok:false, loi:'Phiên đăng nhập đã hết hạn'}; }
    return JSON.parse(x.responseText || '{}'); }
  catch(e){ return {ok:false, loi:'Không kết nối được máy chủ – cần có mạng để lấy số văn bản'}; } }
function datSoDVDB(so, x, pb){ S.soDV = S.soDV || {}; S.soDV[so] = x; const key = 'soDV'+DB_SEP+'.'+so; DB.bam[key] = bamDB(JSON.stringify(x)); thayDB(key); ghiPBDB(pb); }
const _soMoiGocDB = soMoi;
soMoi = function(so, k){ if(!DB.bat || !DB.token) return _soMoiGocDB(so, k);
  const r = goiNgayDB('/api/capso', {so, k});
  if(!r.ok){ toast('⚠ ' + (r.loi || 'Không lấy được số văn bản')); throw new Error('Không lấy được số: ' + (r.loi||'')); }
  datSoDVDB(so, r.x, r.phienban);
  if(so==='PT' && S.soCV && (k==='di' || k==='den')){ S.soCV[k] = r.n; DB.bam['soCV'+DB_SEP+'.'+k] = bamDB(JSON.stringify(r.n)); }
  ghiTTDB(); return r.n; };
const _xongNhapSoGocDB = xongNhapSo;
xongNhapSo = function(id){ if(!DB.bat || !DB.token) return _xongNhapSoGocDB(id);
  const c = CVv(id), n = parseInt(($('#cs-n')||{}).value, 10);
  if(c && c.status !== 'chocapso') return _xongNhapSoGocDB(id);   /* bản 266: người ký vừa huỷ ⇒ không giữ số */
  if(c && n >= 1){ const so = soCua(c.tuOrg), r = goiNgayDB('/api/giuso', {so, n, id});
    if(!r.ok){ toast('⚠ ' + (r.loi || 'Không giữ được số')); return; }
    if(r.x) datSoDVDB(so, r.x, r.phienban); ghiTTDB(); }
  return _xongNhapSoGocDB(id); };

/* ---------- chặn thao tác ghi đè dữ liệu chung ---------- */
const _nhapJsonGocDB = nhapJson;
nhapJson = function(inp){ if(!DB.bat) return _nhapJsonGocDB(inp);
  if(!qtTR(toi())){ toast('Chỉ Quản trị hệ thống được nhập dữ liệu'); inp.value=''; return; }
  if(!hoi('Nhập tệp này sẽ THAY dữ liệu chung của MỌI NGƯỜI trên máy chủ (bản cũ vẫn lấy lại được từ bản sao lưu). Tiếp tục?', ()=>_nhapJsonGocDB(inp))) return;
  _nhapJsonGocDB(inp); };
const _khoiPhucTCNGocDB = khoiPhucTruocCapNhat;
khoiPhucTruocCapNhat = function(){ if(DB.bat){ toast('Bản đồng bộ: lấy lại dữ liệu bằng Thùng rác hoặc bản sao lưu máy chủ'); return; } return _khoiPhucTCNGocDB(); };

/* ---------- Quản trị → Hệ thống: thẻ đồng bộ; bỏ nút "Đặt lại dữ liệu mẫu" ---------- */
(function(){ const T = TRANG.quantri, goc = T.fn;
  T.fn = () => { let h = goc(); if(!DB.bat || !duocQTHeThong()) return h;
    h = h.replace(/<button class="nut do" onclick="hoi\('Đặt lại toàn bộ dữ liệu mẫu[\s\S]*?<\/button>/, '');
    h = h.replace(/<div class="the"><div class="dau-the"><h2>Sao lưu & khôi phục<\/h2>[\s\S]*?<\/table><\/div>/, '');   // thẻ minh hoạ của bản mẫu – bản máy chủ dùng phần ở Thùng rác
    return theDongBoDB() + h; }; })();
function theDongBoDB(){ const tep = hangTepDB().length;
  return `<div class="the"><h2>☁️ Đồng bộ máy chủ</h2>
    <div>Trạng thái: <b>${DB.tt==='ok'?'Đã đồng bộ':DB.tt==='gui'?'Đang gửi…':DB.tt==='mat'?'Mất kết nối – thay đổi chờ gửi lại':'—'}</b> · lần thay đổi số <b>${DB.seq}</b>${tep?` · <b>${tep} tệp chờ tải lên</b>`:''}${DB.day?' · <b>bộ nhớ máy đầy</b> (dữ liệu vẫn trên máy chủ)':''}</div>
    <div class="ghi-chu" style="margin-top:6px">Mọi máy tính, điện thoại, iPad đăng nhập đều dùng chung dữ liệu này. Máy chủ <b>lọc dữ liệu theo quyền</b>: mỗi người chỉ nhận phần mình được thấy; ký, cấp số, mật khẩu đều kiểm ở máy chủ.</div>
    <div class="hang" style="margin-top:8px"><button class="nut" onclick="keoLaiDB()">🔄 Tải lại toàn bộ từ máy chủ</button><a class="nut" href="#thungrac">🗄️ Sao lưu & khôi phục</a></div></div>`; }
async function keoLaiDB(){ try{ await guiDB(); await keoToanBoDB(); ve(); toast('Đã tải lại toàn bộ'); }catch(e){ toast('Không kết nối được máy chủ'); } }

/* ---------- Thùng rác: thêm phần khôi phục từ bản sao lưu máy chủ (quản trị) ---------- */
const TEN_K_DB = {tasks:'Việc', msgs:'Tin nhắn chat', cv:'Công văn', lichHen:'Lịch', tin:'Bảng tin', dntt:'Đề nghị thanh toán', ttr:'Tờ trình', dx:'Đề xuất',
  users:'Tài khoản', org:'Đơn vị', vaiTro:'Vai trò', cards:'Thẻ KPI', nghi:'Đơn nghỉ phép', nhom:'Nhóm chat', loaiDX:'Loại đề xuất', chuKy:'Chữ ký', kpi:'Từ điển KPI',
  dkGap:'Đăng ký làm việc', thuKy:'Uỷ quyền thư ký', lienHe:'Liên hệ', soDV:'Sổ công văn'};
const tenKDB = k => TEN_K_DB[k] || k;
(function(){ const T = TRANG.thungrac; if(!T) return; const goc = T.fn;
  T.fn = () => goc() + (DB.bat && qtTR(toi()) ? theSaoLuuDB() : ''); })();
function theSaoLuuDB(){ if(!DB.dsBan && !DB._taiBan){ DB._taiBan = true; apiDB('/api/saoluu').then(r => { DB._taiBan = false; DB.dsBan = r.ok ? r.ban : []; lamMoiDB(); }).catch(()=>{ DB._taiBan = false; DB.dsBan = []; }); }
  const ss = DB.ss, chon = UI.ssChon || {}, loc = UI.ssLoc || '';
  const ngM = m => (m.nguoi||[]).concat(m.boi?[m.boi]:[]);
  const ds = ss ? ss.muc.filter(m => (!loc || m.k===loc) && (!UI.ssLoai || m.loai===UI.ssLoai) && (!UI.ssNguoi || ngM(m).includes(UI.ssNguoi))
    && (!UI.ssTim || khopTim(m.ten+' '+tenKDB(m.k)+' '+ngM(m).map(id=>tenTK(U(id))).join(' '), UI.ssTim))) : [];
  const dsNg = ss ? [...new Set(ss.muc.flatMap(ngM))].map(U).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name,'vi')) : [];
  const nChon = Object.keys(chon).length, kCo = ss ? [...new Set(ss.muc.map(m => m.k))] : [];
  return `<div class="the" style="margin-top:12px"><h3 style="margin:0 0 6px">🗄️ Khôi phục từ bản sao lưu máy chủ</h3>
    <div class="ghi-chu">Máy chủ tự sao lưu mỗi giờ / mỗi đêm. Chọn 1 bản → <b>So sánh</b> để xem mục <b>đã bị xoá</b> hoặc <b>đã bị sửa</b> kể từ lúc đó → tích mục cần lấy lại → <b>Khôi phục</b>.
    Chỉ những mục được chọn bị ghi lại; mọi người vẫn làm việc bình thường. Bản đang có trước khi khôi phục vẫn nằm trong nhật ký máy chủ.</div>
    <div class="hang tr-loc" style="margin-top:10px">
      <select class="o" id="ss-ban">${(DB.dsBan||[]).map(b => `<option value="${esc(b.ban)}" ${ss&&ss.ban===b.ban?'selected':''}>${esc(gioVN(b.luc))} · ${esc(b.ban.split('/')[0])} · ${Math.round(b.co/1024)} KB</option>`).join('') || '<option value="">(chưa có bản sao lưu)</option>'}</select>
      <button class="nut chinh" onclick="soSanhDB($('#ss-ban').value)" ${(DB.dsBan||[]).length?'':'disabled'}>🔍 So sánh với dữ liệu đang chạy</button>
      <button class="nut" onclick="saoLuuNgayDB()">💾 Sao lưu ngay</button></div>
    ${ss ? `<div style="margin-top:10px"><b>${ss.tong}</b> mục khác so với bản ${esc(ss.ban)}${ss.tong>ss.muc.length?' (hiện '+ss.muc.length+')':''}.</div>
      <div class="hang tr-loc" style="margin-top:8px">
        <input class="o" type="search" data-tim placeholder="🔍 Tìm tên mục" value="${esc(UI.ssTim||'')}" onchange="UI.ssTim=this.value;ve()">
        <select class="o" onchange="UI.ssLoc=this.value;ve()"><option value="">Mọi loại dữ liệu</option>${kCo.map(k => `<option value="${esc(k)}" ${loc===k?'selected':''}>${esc(tenKDB(k))} (${ss.muc.filter(m=>m.k===k).length})</option>`).join('')}</select>
        <select class="o" title="Mục của người này hoặc do người này sửa / xoá" onchange="UI.ssNguoi=this.value;ve()"><option value="">👤 Mọi người / tài khoản</option>${dsNg.map(u => `<option value="${u.id}" ${UI.ssNguoi===u.id?'selected':''}>${esc(tenTK(u))} – ${ss.muc.filter(m=>ngM(m).includes(u.id)).length} mục</option>`).join('')}</select>
        <select class="o" onchange="UI.ssLoai=this.value;ve()"><option value="">Đã xoá + đã sửa</option><option value="daxoa" ${UI.ssLoai==='daxoa'?'selected':''}>Chỉ mục đã xoá</option><option value="dasua" ${UI.ssLoai==='dasua'?'selected':''}>Chỉ mục đã sửa</option></select></div>
      <div class="hang tr-nut" style="margin-top:8px"><button class="nut chinh" onclick="khoiPhucDB()" ${nChon?'':'disabled'}>↩ Khôi phục mục đã chọn (${nChon})</button>
        <button class="nut" onclick="UI.ssChon={};${ds.length?`${JSON.stringify(ds.slice(0,500).map(m=>m.k+DB_SEP+m.id)).replace(/"/g,'&quot;')}.forEach(x=>UI.ssChon[x]=1);`:''}ve()">☑ Chọn tất cả đang lọc</button>
        <button class="nut" onclick="UI.ssChon={};ve()">☐ Bỏ chọn</button></div>
      <div style="margin-top:8px">${ds.slice(0,500).map(m => { const key = m.k+DB_SEP+m.id;
        return `<label class="tr-dong${chon[key]?' on':''}"><input type="checkbox" ${chon[key]?'checked':''} onchange="UI.ssChon=UI.ssChon||{};if(this.checked)UI.ssChon[this.dataset.k]=1;else delete UI.ssChon[this.dataset.k];ve()" data-k="${esc(key)}">
          <span class="tr-ic">${m.loai==='daxoa'?'🗑️':'✏️'}</span><span class="tr-noi"><b class="tr-ten">${esc(m.ten||m.id)}</b>
          <span>${esc(tenKDB(m.k))}${m.chu&&U(m.chu)&&m.chu!==m.boi?' · của <b>'+esc(tenTK(U(m.chu)))+'</b>':''} · <b>${m.loai==='daxoa'?'đã bị xoá':'đã bị sửa'}</b>${m.luc?' lúc '+esc(gioVN(m.luc)):''}${m.boi&&U(m.boi)?' bởi '+esc(tenTK(U(m.boi))):''}</span></span></label>`; }).join('') || '<div class="ghi-chu">Không có mục khớp.</div>'}</div>` : ''}</div>`; }
async function soSanhDB(ban){ if(!ban) return; toast('Đang so sánh…'); const r = await apiDB('/api/saoluu/sosanh?ban='+encodeURIComponent(ban)).catch(()=>({ok:false}));
  if(!r.ok){ toast(r.loi || 'Không so sánh được'); return; } DB.ss = {ban, muc:r.muc, tong:r.tong}; UI.ssChon = {}; UI.ssNguoi = UI.ssNguoi || ''; ve(); }
function khoiPhucDB(){ const ds = Object.keys(UI.ssChon||{}).map(x => x.split(DB_SEP)); if(!ds.length || !DB.ss) return;
  hoi(`Khôi phục ${ds.length} mục từ bản sao lưu ${DB.ss.ban}? Mục được chọn sẽ trở lại như lúc sao lưu; các dữ liệu khác giữ nguyên.`, async ()=>{
    const r = await apiDB('/api/saoluu/khoiphuc', {json:{ban:DB.ss.ban, muc:ds}}).catch(()=>({ok:false}));
    if(!r.ok){ toast(r.loi || 'Khôi phục lỗi'); return; }
    if(typeof ghiNK==='function') ghiNK(`Khôi phục ${r.so} mục từ bản sao lưu ${DB.ss.ban}`);
    UI.ssChon = {}; await chuKyDB(); await soSanhDB(DB.ss.ban); toast(`↩ Đã khôi phục ${r.so} mục`); }); }
async function saoLuuNgayDB(){ const r = await apiDB('/api/saoluu/ngay', {json:{}}).catch(()=>({ok:false}));
  if(!r.ok){ toast(r.loi || 'Không sao lưu được'); return; } DB.dsBan = null; toast('Đã sao lưu: '+r.ban); ve(); }

/* ---------- chạy nền ---------- */
/* 4 giây/lần: gửi thay đổi không đi qua luu() (VD nén ảnh). Kênh sự kiện đang mở ⇒ chỉ gửi, không kéo (máy chủ báo khi có mới);
   mất kênh sự kiện ⇒ kéo định kỳ 12 giây/lần. Giữ số lần gọi thấp để Fail2ban không chặn nhầm. */
setInterval(async () => { if(!DB.bat || !DB.token || DB.dangChay) return;
  if(DB.sk && DB.tt!=='mat'){ DB.dangChay = true; try{ await guiDB(); }catch(e){ if(String(e.message)!=='401') datTTDB('mat'); } finally{ DB.dangChay = false; } }
  else if(Date.now() - (DB._keoLuc||0) > 12000){ DB._keoLuc = Date.now(); henDB(0); } }, 4000);
document.addEventListener('visibilitychange', () => { if(document.visibilityState==='visible' && DB.bat && DB.token){ henDB(0); if(!DB.sk) moSuKienDB(); } });
window.addEventListener('online', () => { if(DB.bat && DB.token){ henDB(0); if(!DB.sk) moSuKienDB(); guiTepChoDB(); } });
window.addEventListener('DOMContentLoaded', () => { const tb = document.getElementById('nut-tb');
  if(tb && !document.getElementById('db-tt')){ const s = document.createElement('span'); s.id = 'db-tt'; s.className = 'db-tt'; tb.parentNode.insertBefore(s, tb); } });
