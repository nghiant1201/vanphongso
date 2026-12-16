/* Văn phòng số – LỊCH SỬ CẬP NHẬT (bản 52, chuyển nguồn ở bản 56).
   Dữ liệu ở capnhat.json (nguồn chung): app đọc để nhắc quản trị khi lên bản mới; trang Quản trị máy chủ (Cockpit → 🆕 Cập nhật phiên bản)
   đọc cùng tệp để hiện chi tiết từng bản: luồng chịu tác động, dữ liệu thay đổi, việc cần kiểm tra, tệp mã đổi (git).
   Mỗi lần phát hành: thêm 1 bản lên ĐẦU "ban" trong capnhat.json. */
let LUONG = {}, KIEU_CN = { moi:'🆕 Mới', sua:'🔧 Điều chỉnh', loi:'🐞 Sửa lỗi' }, CAP_NHAT = [];
(function napCapNhat(){ try{ fetch('capnhat.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(d=>{ if(!d||!Array.isArray(d.ban)) return;
    LUONG=d.luong||{}; KIEU_CN=d.kieu||KIEU_CN; CAP_NHAT=d.ban;
    if(typeof S!=='undefined'&&S&&S.me&&['','#homnay','#quantri'].includes(location.hash)) try{ ve(); }catch(e){} }).catch(()=>{}); }catch(e){} })();
const tenLuongCN = k => LUONG[k] ? LUONG[k].bt+' '+LUONG[k].ten : k;
const banSo = b => typeof b==='number' ? b : 29;
const xemCapNhatDen = () => ((S.cnXem||{})[S.me]) || 51;   /* chưa từng xem: coi như đã biết tới bản 51 (bản có lịch sử cập nhật là 52) */
const laQTCapNhat = u => coQuyen(u,'saoLuu') || coQuyen(u,'taiKhoan') || coQuyen(u,'xemTatCa');
/* Quản trị hệ thống: chỉ ghi số phiên bản + tóm tắt ngắn (anh chốt 07/12/2026); chi tiết tác động từng luồng ở Cockpit */
const dongBanCN = b => `<div class="cn-dong"><b>Bản ${b.ban}</b> · ${/\//.test(b.ngay||'')?b.ngay:ngayVN(b.ngay)}${b.ban===PB_APP?' <span class="nhan xanh">đang chạy</span>':''} — ${esc(b.tom||b.muc.map(m=>m.t).join(' '))}</div>`;
function theCapNhat(){ const moi=CAP_NHAT.filter(b=>banSo(b.ban)>xemCapNhatDen()).length, ds=UI.cnTatCa?CAP_NHAT:CAP_NHAT.slice(0,5);
  return `<div class="the"><div class="dau-the"><h2>🆕 Phiên bản app: bản ${PB_APP}</h2><div class="phai">${moi?`<button class="nut" onclick="daXemCapNhat()">✓ Đã xem (${moi} bản mới)</button>`:''}</div></div>
    ${ds.map(dongBanCN).join('')}
    ${!UI.cnTatCa&&CAP_NHAT.length>5?`<a onclick="UI.cnTatCa=true;ve()">Xem tất cả ${CAP_NHAT.length} bản →</a>`:''}
    <div class="ghi-chu" style="margin-top:6px">Chi tiết từng thay đổi: <b>Quản trị máy chủ → 🆕 Cập nhật phiên bản</b>.</div></div>`; }
/* hộp xem nhanh những bản quản trị chưa xem: mỗi bản 1 dòng tóm tắt */
function xemCapNhatMoi(){ const ds=CAP_NHAT.filter(b=>banSo(b.ban)>xemCapNhatDen()); if(!ds.length){ toast('Không có bản mới'); return; }
  hopNho(`<div class="hoi-noi"><b>🆕 Có gì mới</b></div><div class="cn-hop">${ds.map(dongBanCN).join('')}</div>
    <div class="ghi-chu" style="margin:8px 0">Chi tiết: <b>Quản trị máy chủ → 🆕 Cập nhật phiên bản</b>.</div>
    <div class="hang phai-hang"><button class="nut to" onclick="dongHopNho()">Đóng</button><button class="nut to chinh" onclick="dongHopNho();daXemCapNhat()">✓ Đã xem</button></div>`); }
function daXemCapNhat(){ S.cnXem=S.cnXem||{}; S.cnXem[S.me]=PB_APP; luu(); ve(); toast('Đã đánh dấu xem bản '+PB_APP); }
/* Hôm nay: nhắc quản trị khi app vừa lên bản mới mà chưa xem – BỎ từ bản 100 (anh chốt 08/12/2026); xem bản mới ở Quản trị hệ thống → Phiên bản app */
function theCapNhatMoi(){ return ''; if(!laQTCapNhat(toi())) return ''; const ds=CAP_NHAT.filter(b=>banSo(b.ban)>xemCapNhatDen()); if(!ds.length) return '';
  return `<div class="kiem cn-nhac">🆕 <b>App đã lên bản ${PB_APP}</b>${ds.length>1?` (${ds.length} bản bạn chưa xem)`:` — ${esc(ds[0].tom||'')}`} <a onclick="xemCapNhatMoi()">Xem có gì mới →</a> · <a onclick="daXemCapNhat()">Đã xem</a></div>`; }
/* bản 112: APP ĐANG MỞ TỰ LÊN BẢN MỚI (anh báo 08/12/2026 "người đề nghị vẫn chưa ký được": máy mở app từ trước lúc phát hành vẫn chạy mã cũ hàng giờ –
   app cài ra màn hình chính chạy ngầm cả ngày). Định kỳ đọc capnhat.json; có bản mới hơn PB_APP ⇒ tự tải lại khi AN TOÀN: app đang ẩn, hoặc đang hiện mà
   không mở hộp / màn ký, không đang gõ, không có ô soạn còn chữ, dữ liệu đã đồng bộ xong. Không hiện dòng thông báo (anh bỏ ở bản 100). Chống lặp: 1 lần / bản / 10 phút. */
let CN_MOI = 0;
function anToanTaiLaiCN(){ if(document.querySelector('#man-hop,#man-nho,#ky-man')) return false;
  const a=document.activeElement; if(a&&(a.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return false;
  if([...document.querySelectorAll('textarea')].some(t=>t.value.trim())) return false;
  if(typeof DB!=='undefined'&&DB.bat&&DB.tt&&DB.tt!=='ok') return false;
  return true; }
const laIOSCN = () => /iP(hone|ad|od)/.test(navigator.userAgent||'') || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
function taiLaiBanMoiCN(){ if(!CN_MOI||CN_MOI<=PB_APP) return;
  let g={}; try{ g=JSON.parse(sessionStorage.getItem('vanphongso_tailai')||'{}'); }catch(e){}
  if(g.ban===CN_MOI&&Date.now()-g.at<600000) return;
  /* bản 229 (anh 14/12/2026 "lúc back lại app hay trắng màn hình và đứng luôn, phải thoát ra mở lại"): iPhone / iPad treo trang khi
     tải lại lúc app đang ẩn (mở link, chuyển app) ⇒ trở về gặp màn trắng. Trên iOS chỉ tải lại khi app đang hiện và an toàn. */
  if(document.visibilityState==='hidden'&&laIOSCN()) return;
  if(document.visibilityState!=='hidden'&&!anToanTaiLaiCN()) return;
  try{ sessionStorage.setItem('vanphongso_tailai',JSON.stringify({ban:CN_MOI,at:Date.now()})); }catch(e){}
  try{ if(typeof luu==='function'&&typeof S!=='undefined'&&S) luu(); }catch(e){}
  const di=()=>location.reload();
  try{ navigator.serviceWorker&&navigator.serviceWorker.getRegistration ? navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{}).then(di) : di(); }catch(e){ di(); } }
function kiemBanMoiCN(){ if(typeof fetch!=='function'||location.protocol==='file:') return;
  fetch('capnhat.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{ const b=d&&Array.isArray(d.ban)&&d.ban[0]&&+d.ban[0].ban;
    if(b&&b>PB_APP){ CN_MOI=b; taiLaiBanMoiCN(); } }).catch(()=>{}); }
if(typeof document!=='undefined'&&document.addEventListener&&typeof setInterval!=='undefined'){
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') kiemBanMoiCN(); else taiLaiBanMoiCN(); });
  /* bản 271 (anh 16/12/2026 số trên biểu tượng "lúc mất lúc hiện"): cửa sổ / tab app chạy NGẦM trước đây không bao giờ dò bản mới ⇒ chạy mã cũ cả ngày,
     cứ đồng bộ là đặt lại số cũ lên biểu tượng, giành với cửa sổ bản mới. Nay app ẩn cũng dò (10 phút / lần) và tự tải lại khi ẩn (trừ iPhone / iPad). */
  let demAnCN=0;
  setInterval(()=>{ if(CN_MOI) taiLaiBanMoiCN(); else if(document.visibilityState==='visible') kiemBanMoiCN(); else if(++demAnCN%5===0) kiemBanMoiCN(); }, 120000);
  setTimeout(kiemBanMoiCN, 20000); }
