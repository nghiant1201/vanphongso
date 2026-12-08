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
const dongBanCN = b => `<div class="cn-dong"><b>Bản ${b.ban}</b> · ${ngayVN(b.ngay)}${b.ban===PB_APP?' <span class="nhan xanh">đang chạy</span>':''} — ${esc(b.tom||b.muc.map(m=>m.t).join(' '))}</div>`;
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
