/* Văn phòng số – LỊCH SỬ CẬP NHẬT THEO LUỒNG (bản 52).
   Mỗi lần phát hành: thêm 1 dòng lên ĐẦU CAP_NHAT, mỗi mục gắn luồng (l) + kiểu (k: moi = tính năng mới · sua = điều chỉnh · loi = sửa lỗi).
   Quản trị xem ở Quản trị hệ thống → Hệ thống → Lịch sử cập nhật; có bản mới chưa xem thì Hôm nay hiện lời nhắc. */
const LUONG = {
  chat:['💬','Chat','chat.js'], viec:['✅','Giao việc','app.js'], cv:['📄','Công văn','congvan.js · hieuluc.js'], ky:['✍️','Ký & ghi số vào PDF','kyso.js'],
  tt:['💰','Đề nghị thanh toán','thanhtoan.js'], ttr:['📑','Tờ trình','totrinh.js'], lich:['📅','Lịch','lich.js'], tb:['🔔','Thông báo','thongbao.js'],
  bt:['📰','Bảng tin','bangtin.js'], kpi:['🎯','KPI','kpi.js'], qt:['🛠️','Quản trị & phân quyền','taikhoan.js · app.js'], chung:['⚙️','Chung (giao diện, đăng nhập, bảo mật)','app.js · style.css · dangnhap.js · sw.js'] };
const KIEU_CN = { moi:'🆕 Mới', sua:'🔧 Điều chỉnh', loi:'🐞 Sửa lỗi' };
const CAP_NHAT = [
  {ban:55, ngay:'2026-12-07', muc:[{l:'qt', k:'moi', t:'Kiêm nhiệm: 1 người giữ thêm vị trí Trưởng / Phó ở đơn vị khác (VD Phó TGĐ kiêm Giám đốc công ty, phụ trách 1 ngành). Cấu hình ở Tài khoản → Sửa tài khoản → 🔁 Kiêm nhiệm hoặc Sơ đồ tổ chức → ✏️ Sửa.'},{l:'chung', k:'sua', t:'Giao việc, duyệt, công văn, kênh chat, danh bạ, nhắn tin tự hiểu người kiêm nhiệm là lãnh đạo đơn vị kiêm.'}]},
  {ban:54, ngay:'2026-12-07', muc:[{l:'viec', k:'moi', t:'Một việc giao cho nhiều đơn vị / người được gom thành 1 dòng “👥 Giao N nơi” có tiến độ chung (xong / quá hạn / chưa làm); bấm vào thấy danh sách từng nơi được giao, nhắc các nơi chưa xong 1 lần.'}]},
  {ban:53, ngay:'2026-12-07', muc:[{l:'chat', k:'moi', t:'Bấm “N người” ở đầu kênh / nhóm để xem danh sách thành viên ở khung bên cạnh: nhóm theo phòng, ghi Trưởng / Phó, tìm theo tên, bấm tên để nhắn riêng.'}]},
  {ban:52, ngay:'2026-12-07', muc:[
    {l:'chat', k:'loi', t:'Chat gửi lại được tệp / ảnh (nút 📎 và dán ảnh). Lỗi có từ bản 37: luồng Đề nghị thanh toán khai báo trùng tên hàm chọn tệp, ghi đè hàm của Chat.'},
    {l:'chat', k:'loi', t:'Nút 📍 Ghim tin nhắn trong chat chạy lại (bị hàm ghim của Bảng tin ghi đè).'},
    {l:'chung', k:'sua', t:'Thêm công cụ kiểm tra tên trùng giữa các luồng, chạy trước mỗi lần phát hành để không còn luồng này làm hỏng luồng khác.'},
    {l:'qt', k:'moi', t:'Lịch sử cập nhật theo luồng (màn này) + lời nhắc trên Hôm nay cho quản trị khi app lên bản mới.'}]},
  {ban:51, ngay:'2026-12-07', muc:[
    {l:'qt', k:'moi', t:'Quản trị → Tài khoản & phân quyền → 💬 Kênh chat: chọn ai thấy kênh của từng cấp (Khoá / Điều hành / Mọi người), xem danh sách người thấy.'},
    {l:'chat', k:'sua', t:'Mặc định: khoá kênh Công ty CP Phú Tài; kênh Ngành cho trưởng/phó phòng các đơn vị; kênh Cơ quan Công ty chỉ người trong Cơ quan Công ty.'}]},
  {ban:50, ngay:'2026-12-07', muc:[{l:'chat', k:'sua', t:'Kênh chat cấp trên thành kênh điều hành – nhân viên không còn thấy tin của Công ty.'}]},
  {ban:49, ngay:'2026-12-07', muc:[{l:'qt', k:'moi', t:'Màn Vai trò dễ dùng: theo vai trò, tra quyền theo người, bảng tổng; thêm quyền Kế toán thanh toán.'}]},
  {ban:48, ngay:'2026-12-07', muc:[{l:'tt', k:'moi', t:'Lưu trữ đề nghị đã chi: lọc năm / tháng / ngày chi / loại, xuất Excel bảng kê đối chiếu.'}]},
  {ban:47, ngay:'2026-12-05', muc:[{l:'ky', k:'moi', t:'Bước ghi ngày ban hành tự dò ngày có sẵn trong PDF; cho tự nhập dòng ngày.'}]},
  {ban:46, ngay:'2026-12-05', muc:[{l:'cv', k:'moi', t:'Ô Diễn giải cho công văn và vào sổ công văn đến.'},{l:'tt', k:'moi', t:'Ô Diễn giải cho đề nghị thanh toán.'},{l:'ttr', k:'sua', t:'Đổi nhãn ô tóm tắt thành Diễn giải – tóm tắt nội dung.'}]},
  {ban:45, ngay:'2026-12-05', muc:[{l:'viec', k:'moi', t:'Việc đã xong / huỷ: tìm theo tên, lọc năm / tháng / khoảng ngày.'}]},
  {ban:44, ngay:'2026-12-05', muc:[{l:'chat', k:'moi', t:'Rời nhóm, giải tán nhóm chat.'},{l:'cv', k:'moi', t:'Lưu trữ bản gốc khi vào sổ (nơi lưu, thời hạn bảo quản); tìm công văn trên cả sổ.'}]},
  {ban:43, ngay:'2026-12-05', muc:[{l:'ttr', k:'sua', t:'Văn thư cấp số quyết định theo tờ trình dùng chung luồng văn thư công văn nội bộ.'}]},
  {ban:42, ngay:'2026-12-05', muc:[{l:'ky', k:'moi', t:'Ghi số và ngày ban hành có dấu vào PDF bằng phông Unicode.'}]},
  {ban:41, ngay:'2026-12-05', muc:[{l:'cv', k:'moi', t:'Văn thư cấp số và ghi số vào PDF, quy tắc số theo loại văn bản, thanh giai đoạn.'}]},
  {ban:40, ngay:'2026-12-05', muc:[{l:'chung', k:'loi', t:'Sửa nút "Tất cả đơn vị thành viên"; bấm nút trong hộp không nhảy về đầu.'}]},
  {ban:39, ngay:'2026-12-05', muc:[{l:'ttr', k:'moi', t:'Tờ trình 2 loại (TGĐ / Chủ tịch), phòng tham mưu chủ trì, trả lại cấp trước, văn thư cấp số ban hành.'}]},
  {ban:38, ngay:'2026-12-05', muc:[{l:'ttr', k:'sua', t:'Phòng thuộc Cơ quan Công ty soạn được tờ trình.'}]},
  {ban:37, ngay:'2026-12-05', muc:[{l:'tt', k:'moi', t:'Đề nghị thanh toán từ đơn vị thành viên.'},{l:'ttr', k:'moi', t:'Tờ trình từ đơn vị thành viên.'}]},
  {ban:36, ngay:'2026-12-05', muc:[{l:'chung', k:'sua', t:'Thư viện Excel tự phục vụ (SheetJS 0.20.3), không tải từ ngoài.'}]},
  {ban:35, ngay:'2026-12-05', muc:[{l:'chung', k:'moi', t:'Màn hình đăng nhập + vá bảo mật.'}]},
  {ban:34, ngay:'2026-12-04', muc:[{l:'cv', k:'moi', t:'Công văn nội bộ Đến / Đi theo sổ từng đơn vị, số đi / số đến riêng, trả lời bằng công văn.'}]},
  {ban:33, ngay:'2026-12-04', muc:[{l:'tb', k:'moi', t:'Trang Thông báo tìm theo tháng / năm / khoảng ngày.'},{l:'qt', k:'sua', t:'Quản trị gộp 1 mục, 3 tab.'},{l:'chung', k:'sua', t:'Hôm nay có Lịch tuần này.'}]},
  {ban:32, ngay:'2026-12-04', muc:[{l:'chung', k:'loi', t:'Hộp xác nhận luôn hỏi lại, không bỏ qua ở lần bấm sau.'}]},
  {ban:31, ngay:'2026-12-04', muc:[{l:'chat', k:'moi', t:'Liên hệ làm việc – kết nối người đơn vị khác như kết bạn.'}]},
  {ban:30, ngay:'2026-12-04', muc:[{l:'chat', k:'moi', t:'Tìm tin, kho lưu trữ trong chat.'},{l:'lich', k:'moi', t:'Mời người bằng tìm @ / đơn vị; họp trực tiếp / trực tuyến.'},{l:'tb', k:'sua', t:'Thông báo có lịch sử.'}]},
  {ban:'1–29', ngay:'2026-12-04', muc:[{l:'chung', k:'moi', t:'Bản mẫu đầu tiên: menu, Hôm nay, điện thoại / iPad, logo.'},{l:'chat', k:'moi', t:'Chat công việc theo sơ đồ tổ chức, chỉ đạo, theo dõi chỉ đạo.'},
    {l:'viec', k:'moi', t:'Giao việc nhiều người (chủ trì + phối hợp), Người tôi quản lý.'},{l:'cv', k:'moi', t:'Công văn: lọc năm / tháng, hiệu lực văn bản.'},{l:'bt', k:'moi', t:'Bảng tin nội bộ.'},
    {l:'lich', k:'moi', t:'Lịch của tôi.'},{l:'qt', k:'moi', t:'Tài khoản & phân quyền.'},{l:'ky', k:'moi', t:'Ký văn bản PDF.'},{l:'kpi', k:'moi', t:'KPI rã theo BrainMark.'}]},
];
const banSo = b => typeof b==='number' ? b : 29;
const xemCapNhatDen = () => ((S.cnXem||{})[S.me]) || 51;   /* chưa từng xem: coi như đã biết tới bản 51 (bản có lịch sử cập nhật là 52) */
const laQTCapNhat = u => coQuyen(u,'saoLuu') || coQuyen(u,'taiKhoan') || coQuyen(u,'xemTatCa');
function dongCapNhat(b){ const moi=banSo(b.ban)>xemCapNhatDen(), loc=UI.cnLuong;
  const muc=b.muc.filter(m=>!loc||m.l===loc); if(!muc.length) return '';
  return `<div class="cn-ban ${moi?'cn-moi':''}"><div class="cn-dau"><b>Bản ${b.ban}</b> · ${ngayVN(b.ngay)}${b.ban===PB_APP?' <span class="nhan xanh">đang chạy</span>':''}${moi?' <span class="nhan lam">mới</span>':''}</div>
    ${muc.map(m=>`<div class="cn-muc"><span class="nhan">${KIEU_CN[m.k]}</span> <b>${LUONG[m.l][0]} ${LUONG[m.l][1]}</b> — ${esc(m.t)}</div>`).join('')}</div>`; }
function theCapNhat(){ const moi=CAP_NHAT.filter(b=>banSo(b.ban)>xemCapNhatDen()).length, loc=UI.cnLuong, tat=UI.cnTatCa||!!loc;
  const dem=k=>CAP_NHAT.reduce((s,b)=>s+b.muc.filter(m=>m.l===k).length,0);
  const ds=CAP_NHAT.map(dongCapNhat).filter(Boolean);
  return `<div class="the"><div class="dau-the"><h2>🆕 Lịch sử cập nhật</h2><div class="phai">${moi?`<button class="nut" onclick="daXemCapNhat()">✓ Đã xem (${moi} bản mới)</button>`:''}</div></div>
    <div>Đang chạy: <b>Văn phòng số – bản ${PB_APP}</b> (bản mẫu). Mỗi bản ghi rõ cập nhật <b>luồng nào</b>, kiểu <b>mới / điều chỉnh / sửa lỗi</b>.</div>
    <div class="cn-loc"><button class="nut nho ${loc?'':'chinh'}" onclick="UI.cnLuong='';ve()">Tất cả luồng</button>${Object.entries(LUONG).filter(([k])=>dem(k)).map(([k,[ic,t]])=>`<button class="nut nho ${loc===k?'chinh':''}" onclick="UI.cnLuong='${k}';ve()" title="Tệp mã: ${esc(LUONG[k][2])}">${ic} ${t} (${dem(k)})</button>`).join('')}</div>
    ${loc?`<div class="ghi-chu">Luồng <b>${LUONG[loc][1]}</b> — tệp mã: <code>${esc(LUONG[loc][2])}</code></div>`:''}
    ${(tat?ds:ds.slice(0,4)).join('')||'<div>Chưa có cập nhật cho luồng này.</div>'}
    ${!tat&&ds.length>4?`<button class="nut" style="margin-top:8px" onclick="UI.cnTatCa=true;ve()">Xem tất cả ${ds.length} bản</button>`:''}
    <div class="cach"></div><div class="ghi-chu">Bản thật: bấm <b>Kiểm tra cập nhật</b> → có bản mới thì bấm <b>Cập nhật</b>; hệ thống tự sao lưu trước, lỗi thì tự quay về bản cũ.</div>
    <button class="nut" ${coQuyen(toi(),'saoLuu')?'':'disabled'} onclick="toast('Đang là bản mới nhất')">Kiểm tra cập nhật</button></div>`; }
function daXemCapNhat(){ S.cnXem=S.cnXem||{}; S.cnXem[S.me]=PB_APP; luu(); ve(); toast('Đã đánh dấu xem bản '+PB_APP); }
/* Hôm nay: nhắc quản trị khi app vừa lên bản mới mà chưa xem */
function theCapNhatMoi(){ if(!laQTCapNhat(toi())) return ''; const ds=CAP_NHAT.filter(b=>banSo(b.ban)>xemCapNhatDen()); if(!ds.length) return '';
  const luong=[...new Set(ds.flatMap(b=>b.muc.map(m=>m.l)))].map(k=>LUONG[k][0]+' '+LUONG[k][1]).join(' · ');
  return `<div class="kiem cn-nhac">🆕 <b>App đã lên bản ${PB_APP}</b>${ds.length>1?` (${ds.length} bản bạn chưa xem)`:''} — cập nhật: ${luong}. <a onclick="location.hash='#quantri'">Xem có gì mới →</a> · <a onclick="daXemCapNhat()">Đã xem</a></div>`; }
