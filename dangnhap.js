/* Văn phòng số – ĐĂNG NHẬP (bản mẫu).
   - Đăng nhập bằng TÊN ĐĂNG NHẬP hoặc EMAIL (một ô), ghi nhớ trên máy, trình duyệt / điện thoại lưu được mật khẩu.
   - Mật khẩu lưu dạng BĂM (PBKDF2-SHA256, có muối) – không lưu mật khẩu gốc.
   - Lần đầu đăng nhập bằng mật khẩu tạm (quản trị cấp / đặt lại) ⇒ bắt đổi mật khẩu.
   - Quên mật khẩu ⇒ mã 6 số gửi về email (bản mẫu: hiện trong "hộp thư mô phỏng"; bản thật gửi qua email công ty).
   - Sai 5 lần ⇒ tạm khoá 5 phút. Tài khoản bị khoá không đăng nhập được.
   - Tài khoản thử: mật khẩu mặc định 123456 (anh chốt 05/12/2026, TẠM THỜI – bỏ trước khi chạy thật).
   - "Xem với vai" chỉ dành cho người ĐĂNG NHẬP có quyền Quản trị hệ thống khi bật Chế độ kiểm thử.
   LƯU Ý: bản mẫu chạy hoàn toàn trên trình duyệt nên đăng nhập này để thử luồng thao tác, chưa phải hàng rào bảo mật thật;
   bản thật (giai đoạn 2) xác thực trên máy chủ. */
const PHIEN_KEY = 'vanphongso_phien', MK_MAC_DINH = '123456', SAI_TOI_DA = 5, PHUT_KHOA = 5, PHUT_MA = 10;
let PHIEN = null;

/* ---------- phiên đăng nhập (không nằm trong dữ liệu S, không theo tệp xuất) ---------- */
function docPhien(){ try{ return JSON.parse(localStorage.getItem(PHIEN_KEY) || sessionStorage.getItem(PHIEN_KEY) || 'null'); }catch(e){ return null; } }
function ghiPhien(uid, nho){ PHIEN = {u:uid, luc:new Date().toISOString()};
  try{ (nho?localStorage:sessionStorage).setItem(PHIEN_KEY, JSON.stringify(PHIEN)); (nho?sessionStorage:localStorage).removeItem(PHIEN_KEY); }catch(e){} }
function xoaPhien(){ PHIEN = null; try{ localStorage.removeItem(PHIEN_KEY); sessionStorage.removeItem(PHIEN_KEY); }catch(e){} }
const nguoiDN = () => (PHIEN && S && Array.isArray(S.users)) ? S.users.find(u=>u.id===PHIEN.u) || null : null;
const duocDoiVai = () => {   // bản 160 (anh chốt 11/12/2026 "Mở trên VPS"): bản máy chủ cũng đổi vai được – chỉ Quản trị hệ thống khi bật chế độ kiểm thử; máy chủ xét quyền tệp theo vai (X-Vai-Thu, chỉ khi cheDoThu)
  const u = nguoiDN(); return !!(u && S.cheDoThu && laQTHT(u)); };

/* ---------- mật khẩu ---------- */
const b64 = a => btoa(String.fromCharCode(...a));
async function bamMK(mk, muoi, vong){ muoi = muoi || b64(crypto.getRandomValues(new Uint8Array(16))); vong = vong || 150000;
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(mk), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name:'PBKDF2', hash:'SHA-256', salt:new TextEncoder().encode(muoi), iterations:vong}, k, 256);
  return {muoi, vong, bam:b64(new Uint8Array(bits))}; }
async function khopMK(u, mk){ if(u.mk && u.mk.bam){ const x = await bamMK(mk, u.mk.muoi, u.mk.vong); return x.bam === u.mk.bam; }
  return !!u.mkMacDinh && mk === MK_MAC_DINH; }
/* giuDoi = true: mật khẩu tạm do quản trị cấp ⇒ vẫn bắt đổi ở lần đăng nhập tới */
async function datMK(u, mk, giuDoi){ u.mk = await bamMK(mk); delete u.mkMacDinh; u.doiMK = !!giuDoi; u.mkLuc = new Date().toISOString(); }
function loiMKMoi(u, mk, mk2){
  if(mk.length < 8) return 'Mật khẩu mới phải có ít nhất 8 ký tự';
  if(!/[A-Za-zÀ-ỹ]/.test(mk) || !/[0-9]/.test(mk)) return 'Mật khẩu mới phải có cả chữ và số';
  if(mk === MK_MAC_DINH || mk.toLowerCase() === (u.tk||'').toLowerCase()) return 'Mật khẩu quá dễ đoán – chọn mật khẩu khác';
  if(mk !== mk2) return 'Hai lần nhập mật khẩu mới không giống nhau';
  return ''; }
const timTK = x => { x = String(x||'').trim().toLowerCase(); if(!x) return null;
  return S.users.find(u => (u.tk||'').toLowerCase() === x || ((u.email||'').toLowerCase() === x && x.includes('@'))) || null; };
const anEmail = e => { const [a, d] = String(e).split('@'); return (a||'').slice(0,1) + '•••' + (a&&a.length>2 ? a.slice(-1) : '') + '@' + (d||''); };

/* ---------- màn hình ---------- */
const htmlDauDN = (tieu) => `<div class="dn-dau"><img src="logo-phutai.png" class="dn-logo" alt="Phú Tài"><h1>Văn phòng số</h1><p>${tieu}</p></div>`;
const nutMat = id => `<button type="button" class="nut" onclick="hienAnMK('${id}',this)" aria-label="Hiện mật khẩu">👁 Hiện</button>`;
function hienAnMK(id, b){ const i = document.getElementById(id); if(!i) return; const hien = i.type === 'password'; i.type = hien ? 'text' : 'password'; b.textContent = hien ? '🙈 Ẩn' : '👁 Hiện'; }
function khungDN(html){ let m = document.getElementById('man-dn');
  if(!m){ m = document.createElement('div'); m.id = 'man-dn'; document.body.appendChild(m); }
  document.body.classList.add('chua-dn'); if(typeof anPTB === 'function') anPTB();   /* bản 307: rời tài khoản ⇒ đóng PTB, xoá hội thoại */
  m.innerHTML = html; const o = m.querySelector('input:not([type=hidden]):not([type=checkbox])'); if(o) setTimeout(()=>o.focus(), 50); }
function dongKhungDN(){ const m = document.getElementById('man-dn'); if(m) m.remove(); document.body.classList.remove('chua-dn'); }
const loiDN = t => { const e = document.getElementById('dn-loi'); if(e){ e.className = 'dn-loi'; e.textContent = t; } };

function veDN(){ khungDN(`<form class="dn-the" id="f-dn" autocomplete="on" onsubmit="event.preventDefault();xuLyDN()">
  ${htmlDauDN('Công ty CP Phú Tài')}
  <label for="dn-tk">Tên đăng nhập hoặc email</label>
  <input type="text" id="dn-tk" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required>
  <label for="dn-mk">Mật khẩu</label>
  <div class="dn-mk"><input type="password" id="dn-mk" name="password" autocomplete="current-password" required>${nutMat('dn-mk')}</div>
  <label class="dn-nho"><input type="checkbox" id="dn-nho" checked> Ghi nhớ đăng nhập trên máy này</label>
  <div class="dn-loi" id="dn-loi" role="alert"></div>
  <button class="nut to chinh dn-nut" type="submit" id="dn-nut">Đăng nhập</button>
  <a class="dn-link" onclick="veQuenMK()">Quên mật khẩu?</a>
  <div class="dn-ghi">Bản mẫu – dữ liệu giả. Máy dùng chung thì <b>bỏ chọn</b> "Ghi nhớ" và bấm Đăng xuất khi xong.</div>
</form>`); }

async function xuLyDN(){ const tk = $('#dn-tk').value, mk = $('#dn-mk').value, nho = $('#dn-nho').checked, nut = $('#dn-nut');
  const u = timTK(tk); const sai = 'Tên đăng nhập / email hoặc mật khẩu không đúng';
  if(!u){ loiDN(sai); return; }
  if(u.trangThai === 'khoa'){ loiDN('Tài khoản đã bị khoá. Liên hệ quản trị đơn vị hoặc P.CNTT.'); return; }
  if(u.khoaDen && new Date(u.khoaDen) > new Date()){ loiDN(`Nhập sai quá ${SAI_TOI_DA} lần – thử lại sau ${Math.ceil((new Date(u.khoaDen)-new Date())/60000)} phút, hoặc bấm "Quên mật khẩu?"`); return; }
  nut.disabled = true; nut.textContent = 'Đang kiểm tra…';
  let ok = false; try{ ok = await khopMK(u, mk); }catch(e){ loiDN('Trình duyệt không hỗ trợ mã hoá – mở bằng Chrome / Safari bản mới qua https'); }
  nut.disabled = false; nut.textContent = 'Đăng nhập';
  if(!ok){ u.saiMK = (u.saiMK||0) + 1; const con = SAI_TOI_DA - u.saiMK;
    if(con <= 0){ u.saiMK = 0; u.khoaDen = new Date(Date.now() + PHUT_KHOA*60000).toISOString(); luu(); loiDN(`Sai ${SAI_TOI_DA} lần – tài khoản tạm khoá ${PHUT_KHOA} phút.`); }
    else { luu(); if(document.getElementById('dn-loi')) loiDN(`${sai}. Còn ${con} lần thử.`); }
    return; }
  u.saiMK = 0; delete u.khoaDen; u.dnLuc = new Date().toISOString(); luu(); ghiPhien(u.id, nho);
  if(u.doiMK){ veDoiMKBatBuoc(); return; }
  vaoApp(); }

function vaoApp(){ dongKhungDN(); S.me = PHIEN.u; UI.chatKenh = null; UI.chamCard = null; luu();
  if(location.hash !== '#homnay') history.replaceState(null, '', location.pathname + location.search + '#homnay');
  ve(); setTimeout(()=>{ if(typeof kiemNhacLich === 'function') kiemNhacLich(); }, 1500); }

/* lần đầu đăng nhập bằng mật khẩu tạm ⇒ bắt đổi */
function veDoiMKBatBuoc(){ const u = nguoiDN(); khungDN(`<form class="dn-the" autocomplete="on" onsubmit="event.preventDefault();luuDoiMKBatBuoc()">
  ${htmlDauDN('Đổi mật khẩu lần đầu')}
  <div class="dn-thu">Xin chào <b>${esc(u.name)}</b>. Bạn đang dùng mật khẩu tạm – hãy đặt mật khẩu riêng để tiếp tục.</div>
  <input type="text" name="username" autocomplete="username" value="${esc(u.tk)}" hidden>
  <label for="dn-moi">Mật khẩu mới (ít nhất 8 ký tự, có chữ và số)</label>
  <div class="dn-mk"><input type="password" id="dn-moi" autocomplete="new-password" required>${nutMat('dn-moi')}</div>
  <label for="dn-moi2">Nhập lại mật khẩu mới</label>
  <input type="password" id="dn-moi2" autocomplete="new-password" required>
  <div class="dn-loi" id="dn-loi" role="alert"></div>
  <button class="nut to chinh dn-nut" type="submit">Lưu và vào app</button>
  <a class="dn-link" onclick="xoaPhien();veDN()">Huỷ – quay lại đăng nhập</a>
</form>`); }
async function luuDoiMKBatBuoc(){ const u = nguoiDN(); if(!u){ veDN(); return; }
  const mk = $('#dn-moi').value, mk2 = $('#dn-moi2').value, l = loiMKMoi(u, mk, mk2); if(l){ loiDN(l); return; }
  await datMK(u, mk, false); luu(); if(typeof ghiNK === 'function'){ const me = S.me; S.me = u.id; ghiNK('Đổi mật khẩu lần đầu: ' + u.name); S.me = me; }
  vaoApp(); toast('Đã đổi mật khẩu'); }

/* đổi mật khẩu chủ động (menu) */
function moDoiMK(){ const u = nguoiDN(); if(!u) return; dongHop && dongHop();
  hopNho(`<form class="dn-hop" autocomplete="on" onsubmit="event.preventDefault();luuDoiMK()"><b style="font-size:17px">🔑 Đổi mật khẩu – ${esc(u.name)}</b>
  <input type="text" name="username" autocomplete="username" value="${esc(u.tk)}" hidden>
  <label for="dm-cu">Mật khẩu hiện tại</label><div class="dn-mk"><input type="password" id="dm-cu" autocomplete="current-password" required>${nutMat('dm-cu')}</div>
  <label for="dn-moi">Mật khẩu mới (ít nhất 8 ký tự, có chữ và số)</label><div class="dn-mk"><input type="password" id="dn-moi" autocomplete="new-password" required>${nutMat('dn-moi')}</div>
  <label for="dn-moi2">Nhập lại mật khẩu mới</label><input type="password" id="dn-moi2" autocomplete="new-password" required>
  <div class="dn-loi" id="dn-loi" role="alert"></div>
  <div class="hang phai-hang"><button type="button" class="nut to" onclick="dongHopNho()">Huỷ</button><button type="submit" class="nut to chinh">Lưu mật khẩu</button></div></form>`); }
async function luuDoiMK(){ const u = nguoiDN(); if(!u) return;
  if(!(await khopMK(u, $('#dm-cu').value))){ loiDN('Mật khẩu hiện tại không đúng'); return; }
  const mk = $('#dn-moi').value, l = loiMKMoi(u, mk, $('#dn-moi2').value); if(l){ loiDN(l); return; }
  await datMK(u, mk, false); const me = S.me; S.me = u.id; if(typeof ghiNK === 'function') ghiNK('Đổi mật khẩu: ' + u.name); S.me = me; luu(); dongHopNho(); toast('Đã đổi mật khẩu'); }

/* quên mật khẩu: mã 6 số gửi email */
function veQuenMK(){ const tk = ($('#dn-tk')||{}).value || '';
  khungDN(`<form class="dn-the" autocomplete="on" onsubmit="event.preventDefault();guiMaQuen()">
  ${htmlDauDN('Quên mật khẩu')}
  <div>Nhập tên đăng nhập hoặc email. Hệ thống gửi <b>mã xác nhận 6 số</b> về email của tài khoản (hiệu lực ${PHUT_MA} phút).</div>
  <label for="dn-tk">Tên đăng nhập hoặc email</label>
  <input type="text" id="dn-tk" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(tk)}" required>
  <div class="dn-loi" id="dn-loi" role="alert"></div>
  <button class="nut to chinh dn-nut" type="submit">📧 Gửi mã về email</button>
  <a class="dn-link" onclick="veDN()">Quay lại đăng nhập</a>
</form>`); }
function guiMaQuen(){ const x = $('#dn-tk').value, u = timTK(x);
  if(u && u.trangThai !== 'khoa' && !u.email){ loiDN('Tài khoản chưa khai báo email – liên hệ quản trị đơn vị hoặc P.CNTT để đặt lại mật khẩu.'); return; }
  let thu = '';
  if(u && u.trangThai !== 'khoa'){ const a = new Uint32Array(1); crypto.getRandomValues(a); const ma = String(100000 + a[0] % 900000);
    u.maQuen = {ma, han:new Date(Date.now() + PHUT_MA*60000).toISOString(), sai:0}; luu(); PHIEN_QUEN = u.id;
    thu = `<div class="dn-thu"><b>📬 Hộp thư mô phỏng</b> – bản mẫu không gửi email thật.<br>Email tới <b>${esc(anEmail(u.email))}</b>:<br>
      "Mã xác nhận đặt lại mật khẩu Văn phòng số của bạn là <span class="dn-ma">${ma.slice(0,3)} ${ma.slice(3)}</span>, hiệu lực ${PHUT_MA} phút. Không chia sẻ mã này cho ai."</div>`; }
  else PHIEN_QUEN = null;
  khungDN(`<form class="dn-the" autocomplete="on" onsubmit="event.preventDefault();datLaiQuaMa()">
  ${htmlDauDN('Đặt lại mật khẩu')}
  <div class="dn-ok">Nếu thông tin đúng, mã xác nhận đã được gửi về email của tài khoản.</div>${thu}
  <input type="text" name="username" autocomplete="username" value="${esc(u?u.tk:x)}" hidden>
  <label for="dn-ma">Mã xác nhận (6 số)</label>
  <input type="text" id="dn-ma" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required>
  <label for="dn-moi">Mật khẩu mới (ít nhất 8 ký tự, có chữ và số)</label>
  <div class="dn-mk"><input type="password" id="dn-moi" autocomplete="new-password" required>${nutMat('dn-moi')}</div>
  <label for="dn-moi2">Nhập lại mật khẩu mới</label>
  <input type="password" id="dn-moi2" autocomplete="new-password" required>
  <div class="dn-loi" id="dn-loi" role="alert"></div>
  <button class="nut to chinh dn-nut" type="submit">Đặt lại mật khẩu</button>
  <a class="dn-link" onclick="veQuenMK()">Gửi lại mã</a> <a class="dn-link" onclick="veDN()">Quay lại đăng nhập</a>
</form>`); }
let PHIEN_QUEN = null;
async function datLaiQuaMa(){ const u = PHIEN_QUEN && S.users.find(x=>x.id===PHIEN_QUEN), ma = $('#dn-ma').value.replace(/\D/g,'');
  const q = u && u.maQuen;
  if(!q){ loiDN('Mã không đúng hoặc đã hết hạn – bấm "Gửi lại mã"'); return; }
  if(new Date(q.han) < new Date()){ delete u.maQuen; luu(); loiDN('Mã đã hết hạn – bấm "Gửi lại mã"'); return; }
  if(ma !== q.ma){ q.sai++; if(q.sai >= SAI_TOI_DA){ delete u.maQuen; luu(); loiDN('Nhập sai mã quá nhiều lần – bấm "Gửi lại mã"'); return; } luu(); loiDN(`Mã không đúng. Còn ${SAI_TOI_DA - q.sai} lần thử.`); return; }
  const mk = $('#dn-moi').value, l = loiMKMoi(u, mk, $('#dn-moi2').value); if(l){ loiDN(l); return; }
  await datMK(u, mk, false); delete u.maQuen; u.saiMK = 0; delete u.khoaDen; luu();
  const me = S.me; S.me = u.id; if(typeof ghiNK === 'function') ghiNK('Đặt lại mật khẩu qua email: ' + u.name); S.me = me; luu();
  veDN(); const t = $('#dn-tk'); if(t) t.value = u.tk; const e = document.getElementById('dn-loi'); if(e){ e.className = 'dn-ok'; e.textContent = 'Đã đặt lại mật khẩu – đăng nhập bằng mật khẩu mới.'; } }

function dangXuat(){ dongHop && dongHop(); hoi('Đăng xuất khỏi máy này?', async ()=>{ if(typeof huyDayTB==='function') await huyDayTB();   /* bản 104: đăng xuất ⇒ máy này thôi nhận thông báo đẩy của tài khoản */
  xoaPhien(); veDN(); }); }

/* gọi lúc mở app: true = đã đăng nhập (vẽ app), false = đang hiện màn đăng nhập */
function batDauPhien(){ PHIEN = docPhien(); const u = nguoiDN();
  if(!u || u.trangThai === 'khoa'){ xoaPhien(); veDN(); return false; }
  if(u.doiMK){ veDoiMKBatBuoc(); return false; }
  if(!duocDoiVai()) S.me = u.id;
  return true; }

/* bật / tắt chế độ kiểm thử (Quản trị hệ thống → Hệ thống) */
function doiCheDoThu(bat){ const u = nguoiDN(); if(!u || !laQTHT(u)){ toast('Chỉ Quản trị hệ thống được đổi'); ve(); return; }
  S.cheDoThu = !!bat; if(!bat) S.me = u.id; if(typeof ghiNK === 'function') ghiNK((bat?'Bật':'Tắt') + ' chế độ kiểm thử (đổi vai không cần mật khẩu)'); luu(); ve();
  toast(bat ? 'Đã bật chế độ kiểm thử' : 'Đã tắt – mỗi người chỉ xem với tài khoản của mình'); }
const theDangNhap = () => { const u = nguoiDN(); if(!u || !laQTHT(u)) return '';
  return `<div class="the"><h2>🔐 Đăng nhập & chế độ kiểm thử</h2>
  ${(typeof DB!=='undefined' && DB.bat) ? `<div><b>Thử với vai người khác:</b> bấm <b>Đăng xuất</b> rồi đăng nhập tài khoản đó, hoặc mở <b>tab mới</b> – mỗi tab đăng nhập 1 tài khoản riêng, chạy song song. Tài khoản chưa đổi mật khẩu dùng mật khẩu mặc định <b>${MK_MAC_DINH}</b>.</div>
  <div class="hang" style="margin-top:8px"><button class="nut" onclick="moTabDNKhac()">➕ Mở tab đăng nhập tài khoản khác</button></div>
  <label class="hang" style="margin-top:8px"><input type="checkbox" ${S.cheDoThu?'checked':''} onchange="doiCheDoThu(this.checked)"> <b>Quản trị nhận toàn bộ dữ liệu</b> (chỉ để soát lỗi) – nên TẮT để mỗi tài khoản thấy đúng phạm vi của mình</label>`
  : `<label class="hang"><input type="checkbox" ${S.cheDoThu?'checked':''} onchange="doiCheDoThu(this.checked)"> <b>Chế độ kiểm thử</b> – Quản trị hệ thống được "Xem với vai" người khác, không cần mật khẩu của họ</label>`}
  <div class="ghi-chu" style="margin-top:8px">Đăng nhập bằng <b>tên đăng nhập hoặc email</b>. Mật khẩu lưu dạng băm (PBKDF2). Sai ${SAI_TOI_DA} lần tạm khoá ${PHUT_KHOA} phút. Tạo / đặt lại tài khoản ⇒ mật khẩu tạm, bắt đổi khi đăng nhập lần đầu. Quên mật khẩu ⇒ mã 6 số gửi email.<br>
  <b>Tài khoản thử đang dùng mật khẩu mặc định ${MK_MAC_DINH}: ${S.users.filter(x=>x.mkMacDinh).length} tài khoản</b> – phải bỏ trước khi dùng thật.</div></div>`; };
