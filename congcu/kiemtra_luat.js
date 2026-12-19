/* Kiểm LUẬT ĐÃ CHỐT – chạy mỗi lần phát hành: node congcu/kiemtra_luat.js
   Anh dặn 16/12/2026: "những phần thay đổi mình đã đồng ý thì nên đưa vào luật để các bản cập nhật sau ko sai sót".
   Mỗi luật = 1 điều anh đã đồng ý + cách dò trong mã. Sai 1 luật ⇒ thoát mã 1, KHÔNG được phát hành.
   Thêm luật mới: thêm 1 dòng vào LUAT (ban, noi = lời anh, tep, phai = các đoạn / regex bắt buộc có, cam = bắt buộc KHÔNG có). */
const fs = require('fs'), path = require('path');
const GOC = path.join(__dirname, '..'), MC = path.join(GOC, '..', 'TrienKhai_Server', 'maychu', 'vanphongso_maychu.js');
const doc = t => { const p = t === 'maychu' ? MC : path.join(GOC, t); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; };
const ham = (s, ten) => { const i = s.search(new RegExp('(function\\s+' + ten + '\\s*\\(|const\\s+' + ten + '\\s*=)')); if (i < 0) return '';
  const j = s.indexOf('\nfunction ', i + 10), k = s.indexOf('\nconst ', i + 10); const e = Math.min(j < 0 ? s.length : j, k < 0 ? s.length : k); return s.slice(i, e); };

const LUAT = [
  { ban: 162, noi: 'Công văn gửi ra (chat, phản hồi) không dùng c.files trực tiếp', tep: 'congvan.js', ham: 'phoBien', phai: [/tepGuiCV\(c\)/] },
  { ban: 267, noi: 'Khi gửi lên chat thì chỉ đưa file ký thôi', tep: 'congvan.js', ham: 'tepGuiCV', phai: [/cuoi\s*\?\s*\[\s*cuoi\s*\]/] },
  { ban: 266, noi: 'Bản ký đã huỷ (boTep) không dùng để ký tiếp', tep: 'luongvb.js', ham: 'pdfMoiCV', phai: [/boTep/] },
  { ban: 266, noi: 'Văn thư đang cấp số mà người ký huỷ ⇒ không cấp số', tep: 'congvan.js', ham: 'phatHanhCV', phai: [/baoHuyCapSoCV/] },
  { ban: 270, noi: 'Huỷ để ký lại tờ trình ⇒ bản ký cũ gạch xoá', tep: 'totrinh.js', ham: 'kyLaiTTr', phai: [/huyBanKy\(/] },
  { ban: 270, noi: 'Huỷ để ký lại đề nghị thanh toán ⇒ bản ký cũ gạch xoá', tep: 'thanhtoan.js', ham: 'kyLaiTT', phai: [/huyBanKy\(/] },
  { ban: 270, noi: 'Huỷ để ký lại công văn ⇒ bản ký cũ vào boTep', tep: 'congvan.js', ham: 'kyLaiCV', phai: [/boTep/] },
  { ban: 270, noi: 'Bản ký đã huỷ hiện gạch xoá trong danh sách', tep: 'totrinh.js', phai: [/dsBanKy\(daKyTTr\(d\)\)/] },
  { ban: 270, noi: 'Tệp công văn đã huỷ hiện gạch xoá', tep: 'congvan.js', phai: [/boTep\|\|\[\]\)\.includes\(f\.kho\)\?tepHuyCV/] },
  { ban: 268, noi: 'Giờ thu hồi tin nhắn chỉnh ở cấu hình, không cứng trong mã', tep: 'chat.js', ham: 'thuHoiDuocTin', phai: [/gioThuHoiTin\(\)/], cam: [/GIO_THU_HOI_TIN/] },
  { ban: 268, noi: 'Máy chủ chặn thu hồi tin quá hạn theo cauHinhQT.gioThuHoiTin', tep: 'maychu', phai: [/gioThuHoiTin/] },
  { ban: 269, noi: 'Số trên biểu tượng app đếm theo người đăng nhập', tep: 'thongbao.js', ham: 'capHuyHieuTB', phai: [/soTBDN\(\)/] },
  { ban: 269, noi: 'Dọn thông báo hệ thống cũ, chỉ giữ đúng số chưa đọc', tep: 'sw.js', phai: [/getNotifications/, /d\.so/] },
  { ban: 289, noi: 'Bấm ảnh đại diện ⇒ xem to bằng CHÍNH ảnh đã lưu (anhNhe), không lưu thêm bản lớn; dòng chọn người / danh sách kênh bấm như cũ', tep: 'app.js', phai: [/function xemAnhDD\(uid\)\{ const u=U\(uid\); const a=u&&anhNhe\(u\.anhDD\)/, /data-u="\$\{esc\(u\.id\|\|''\)\}"/, /closest\('img\.anh-dd\[data-u\]'\)/] },
  { ban: 288, noi: 'Ảnh đại diện hiển thị qua anhNhe (data:image → blob: một lần, dùng lại) – trang không nhúng lại hàng trăm KB base64 mỗi lần chuyển', tep: 'app.js', phai: [/const ANH_NHE = new Map\(\);/, /const a=u&&anhNhe\(u\.anhDD\);/] },
  { ban: 288, noi: 'Ảnh trong tin chat / kho ảnh hiển thị qua anhNhe', tep: 'chat.js', phai: [/<img class="anh-tin" src="\$\{anhNhe\(f\.url\)\}"/, /<img src="\$\{anhNhe\(x\.f\.url\)\}"/] },
  { ban: 287, noi: 'Quản trị → Hệ thống: người không có quyền quản trị thấy thông báo 🔒 (không lỗi map); S.saoluu có thể chưa có', tep: 'app.js', phai: [/function trangQuanTri\(\)\{ if\(!duocQTHeThong\(\)\) return khongQuyenQT\(\);/, /\(S\.saoluu\|\|\[\]\)\.map/] },
  { ban: 286, noi: 'Màn chọn người nhận khoá ô tick người / đơn vị ngoài phạm vi (cấp trên, BGĐ / HĐQT) kèm lý do', tep: 'app.js', phai: [/function chonNguoiNhan\(dsBanDau, cb, tieuDe, chan\)/, /lyChanChon\('u',u\.id\)/, /'Giao cho ai\?',chanGiaoGV/] },
  { ban: 286, noi: 'Chỉ đạo: khoá ô tick ngoài phạm vi; tài khoản quản trị không giữ chức KHÔNG chỉ đạo BGĐ / HĐQT trừ khi bật cfgCD().qtLD', tep: 'chat.js', phai: [/'Chỉ đạo cho ai\?',chanChiDaoCD/, /laQuanTri\(U\(uidv\)\)&&cfgCD\(\)\.qtLD===true/, /qtLD:false/] },
  { ban: 285, noi: 'Quản trị hệ thống hoặc văn thư sổ đó huỷ tờ trình chưa ban hành, bắt buộc lý do: giữ số (tờ trình khác thay thế dùng lại số) hoặc không giữ số (số đánh dấu đã huỷ); không xoá tờ trình', tep: 'totrinh.js', phai: [/laVTSo\(toi\(\), d\.dv\)/, /ly\.length<5/, /giuSo:giu/, /d\.thaySo&&soGiuTTr\(d\.dv,d\.id\)/, /id="lr-thayso"/] },
  { ban: 280, noi: 'LUÔN quay về trang đang xem: đóng hộp mở từ ngăn chi tiết / ký xong ⇒ mở lại đúng ngăn, không về màn hình chính', tep: 'app.js', phai: [/function veLaiNgan/, /function dongHop\(\)\{.*veLaiNgan\(fn\)/, /function dongNgan\(\)\{ if\(\$\('#ngan'\)/] },
  { ban: 280, noi: 'Ngăn chi tiết nhớ cách mở lại', tep: 'totrinh.js', phai: [/nhoNgan\(\(\)=>moTTr\(id\)\)/] },
  { ban: 280, noi: 'Ngăn công văn nhớ cách mở lại', tep: 'congvan.js', phai: [/nhoNgan\(\(\)=>moCV\(id\)\)/] },
  { ban: 280, noi: 'Ngăn đề nghị nhớ cách mở lại', tep: 'thanhtoan.js', phai: [/nhoNgan\(\(\)=>moTT\(id\)\)/] },
  { ban: 280, noi: 'Ký xong / huỷ ký mở lại ngăn', tep: 'kyso.js', phai: [/veLaiNgan\(fn\)/] },
  { ban: 279, noi: 'Bấm ký rồi ✕ đóng không ký ⇒ quay về ngăn chi tiết (màn ký chỉ ẩn ngăn, không đóng)', tep: 'kyso.js', phai: [/function anNganKy/, /function huyKy/, /onclick="huyKy\(\)" title="Đóng – không ký"/], cam: [/dongNgan\(\); veManKy\(\)/] },
  { ban: 276, noi: 'Màn ký: PDF không mở được / quá 20 giây ⇒ báo Không tải được + nút 🔄 Tải lại file từ máy chủ, không treo ở Đang mở file PDF', tep: 'kyso.js', phai: [/function choPdfKy/, /function thuLaiPdfKy/, /thuLaiPdfKy\(\)/] },
  { ban: 274, noi: 'Tờ trình có lựa chọn Trình Phó Tổng giám đốc – người soạn chọn Phó TGĐ duyệt', tep: 'totrinh.js', ham: 'luongTTr', phai: [/d\.loai==='pt'&&U\(d\.ptgd\)/] },
  { ban: 273, noi: 'Chưa kiểm xong máy chủ thì không lưu kiểu bản mẫu (tràn bộ nhớ, mất tin)', tep: 'dongbo.js', phai: [/if\(!DB\.bat\)\{ if\(!DB\.daKiem\) return true;/] },
  { ban: 272, noi: 'Chỉ 1 cửa sổ (được chọn gần nhất) đặt số trên biểu tượng – nhiều nơi mở không đè nhau', tep: 'thongbao.js', ham: 'capHuyHieuTB', phai: [/chuHHTB\(\)/] },
  { ban: 271, noi: 'App chạy ngầm cũng dò bản mới (không chạy mã cũ cả ngày, giành số trên biểu tượng)', tep: 'capnhat.js', phai: [/demAnCN/] },
  { ban: 271, noi: 'Bản mới vừa nhận thì tải lại các cửa sổ app cũ đang ẩn (trừ iPhone / iPad)', tep: 'sw.js', phai: [/visibilityState === 'hidden'/, /navigate\(w\.url\)/] },
  { ban: 264, noi: 'App đang mở thì không lấy số máy chủ gửi kèm push', tep: 'sw.js', phai: [/demTB/] },
  { ban: 265, noi: 'Trao đổi trong văn bản: chỉ thêm, không sửa / xoá', tep: 'maychu', phai: [/Không sửa \/ xoá được trao đổi đã gửi/] },
  { ban: 262, noi: 'Bước ký nháy (kn) giữ người soạn trong luồng', tep: 'luongvb.js', phai: [/kieu\s*===\s*'kn'/] },
  /* các điều anh chốt 14–15/12/2026 (bản 219–256) */
  { ban: 219, noi: 'Quản trị (tài khoản, sao lưu): chỉ người được gán vai trong đơn vị giữ quyền hệ thống + admin', tep: 'app.js', ham: 'coQuyen', phai: [/Q_HT\.includes\(k\)/, /trongDVQTHT\(u\)/, /laTKAdmin\(u\)/] },
  { ban: 219, noi: 'Quyền hệ thống chỉ gồm tài khoản + sao lưu (BGĐ vẫn xem toàn hệ thống)', tep: 'app.js', phai: [/const Q_HT = \['taiKhoan','saoLuu'\]/] },
  { ban: 219, noi: 'Máy chủ: cấu hình quản trị / triển khai chỉ Quản trị hệ thống ghi', tep: 'maychu', phai: [/CHI_QT_GHI[^\n]*'cauHinhQT'[^\n]*'cauHinhCD'/] },
  { ban: 221, noi: 'Trên máy chủ không được nhập / đặt lại cả bộ dữ liệu mẫu', tep: 'app.js', ham: 'nhapJson', phai: [/DB\.bat/] },
  { ban: 221, noi: 'Thẻ dữ liệu bản mẫu ẩn khi chạy máy chủ', tep: 'style.css', phai: [/\.che-do-dongbo \.chi-mau\{display:none\}/] },
  { ban: 222, noi: 'App gửi kèm số bản; tab bản cũ bị máy chủ chặn thì tự tải lại', tep: 'dongbo.js', phai: [/pb:PB_APP/, /banCuDB\(/] },
  { ban: 222, noi: 'Máy chủ chặn app cũ ghi đè dữ liệu (pb tối thiểu)', tep: 'maychu', phai: [/PB_TOI_THIEU/, /banCu: true/] },
  { ban: 224, noi: 'Thông báo tức thì: báo máy chủ đang mở app chỉ khi cửa sổ được chọn, rời cửa sổ báo ngay (keepalive)', tep: 'thongbao.js', phai: [/keepalive:true/, /document\.hasFocus\(\)/] },
  { ban: 225, noi: 'Trưởng / phó phòng văn phòng Công ty triển khai cho đơn vị – bật / tắt ở cấu hình', tep: 'chat.js', ham: 'moRongTK', phai: [/cfgCD\(\)/] },
  { ban: 233, noi: 'Băng tin ghim thu gọn được, nhớ trạng thái trên máy', tep: 'chat.js', phai: [/vps_ghimMo/] },
  { ban: 234, noi: 'Người khác bỏ ghim tin được (có hỏi lại)', tep: 'chat.js', ham: 'boGhimCT', phai: [/hoi\(/, /pin=false/] },
  { ban: 236, noi: 'Thu hồi chỉ đạo của người khác: chỉ người giao / Quản trị hệ thống', tep: 'chat.js', phai: [/const duocThuHoiCD = [^\n]*laQTHT\(/] },
  { ban: 236, noi: 'Gỡ tin bảng tin của người khác: chỉ người đăng / Quản trị hệ thống', tep: 'bangtin.js', phai: [/const goDuocTin = [^\n]*laQTHT\(/] },
  { ban: 236, noi: 'Quản trị thùng rác / khôi phục: Quản trị hệ thống hoặc quyền sao lưu (BGĐ không tự có)', tep: 'thungrac.js', phai: [/const qtTR = [^\n]*laQTHT\(u\)[^\n]*coQuyen\(u,'saoLuu'\)/] },
  { ban: 252, noi: 'Số đỏ trên biểu tượng cập nhật mỗi lần vẽ chuông', tep: 'thongbao.js', ham: 'baoHeThong', phai: [/capHuyHieuTB\(\)/] },
  { ban: 256, noi: 'Biểu tượng app nền trắng bo góc mềm, có bản maskable cho Android', tep: 'manifest.json', phai: [/"background_color": "#ffffff"/, /icon-maskable-512\.png[^\n]*"purpose": "maskable"/] },
  { ban: 256, noi: 'Biểu tượng maskable được lưu cho chạy không mạng', tep: 'sw.js', phai: [/'icon-maskable-512\.png'/] },
  { ban: 275, noi: 'Đọc hết / Xoá số đỏ: đánh dấu cả thông báo loại ẩn (loại tắt, hội thoại tắt tiếng) để số trên biểu tượng không còn ảo', tep: 'thongbao.js', ham: 'docHetTB', phai: [/tbConChuaDocTB\(\)/, /xoaSoBieuTuongTB\(\)/] },
  { ban: 300, noi: 'Điện thoại: tắt "kéo xuống để tải lại" của trình duyệt (cuộn tin chat lên đầu không tải lại trang)', tep: 'style.css', phai: [/html,body\{margin:0;height:100%;overscroll-behavior-y:none\}/] },
  { ban: 300, noi: 'Tải lại trang ⇒ ở lại trang đang xem + kênh chat đang mở (chỉ đăng nhập mới / đổi vai / trang không tồn tại mới về Hôm nay)', tep: 'app.js', phai: [/function giuTrangKD\(\)/, /function nhoKenhKD\(\)/, /if\(!batDauPhien\(\)\) return; giuTrangKD\(\); ve\(\);/, /sauKhiVeChat\(\); nhoKenhKD\(\);/] },
  { ban: 300, noi: 'Máy chủ: mở app / tải lại cũng giữ trang đang xem', tep: 'dongbo.js', phai: [/function chayAppDB\(\)\{ if\(!batDauPhien\(\)\) return; giuTrangKD\(\); ve\(\);/] },
  { ban: 299, noi: 'Chữ đậm giữa câu ghi chú .lt-ten không tách dòng (chỉ tiêu đề >b là khối)', tep: 'style.css', phai: [/\.lt-ten>b\{display:block/, /\.lt-ten>span b\{display:inline/], cam: [/\.lt-ten b\{display:block/] },
  { ban: 298, noi: 'Bỏ nhóm đã giải tán khỏi danh sách = ẩn phía mình (không sửa g.tv – máy chủ từ chối)', tep: 'chat.js', ham: 'roiNhom', phai: [/if\(tan\)\{ hoi\(hoiT,\(\)=>\{ anChatCT\(\)\['n:'\+g\.id\]=/] },
  { ban: 298, noi: 'Nhóm đã giải tán đã bỏ không hiện lại: số chưa đọc', tep: 'chat.js', ham: 'soChuaDoc', phai: [/boNhomTanCT\(ch\)/] },
  { ban: 298, noi: 'Danh sách nhóm lọc nhóm đã bỏ + không mở lại', tep: 'chat.js', ham: 'trangChat', phai: [/!boNhomTanCT\(c\)/, /boNhomTanCT\(UI\.chatKenh\)/] },
  { ban: 288, noi: 'Chat: bấm vào kênh là mất số chưa đọc – đánh dấu đọc TRƯỚC khi vẽ danh sách', tep: 'chat.js', ham: 'trangChat', phai: [/docKenhCT\(UI\.chatKenh\)/] },
  { ban: 288, noi: 'docKenhCT ghi daDoc + seen', tep: 'chat.js', ham: 'docKenhCT', phai: [/S\.daDoc\[S\.me\]/, /m\.seen\.push\(S\.me\)/] },
  { ban: 284, noi: 'Thử lại xem PDF chỉ bỏ bản lưu trên máy khi có máy chủ và tệp không còn chờ gửi', tep: 'kho.js', ham: 'thuLaiTepKho', phai: [/DB\.bat&&DB\.token/, /!hangTepDB\(\)\.includes\(id\)/, /boTepMayTai\(id\)/] },
  { ban: 282, noi: 'Mở PDF không được treo nền xám: có hẹn giờ, báo lỗi rõ, nút Thử lại', tep: 'kho.js', ham: 'moTepTai', phai: [/Đang mở PDF/, /Promise\.race\(\[task\.promise,hen\]\)/, /pdfLoiXemKho\(/] },
  { ban: 238, noi: 'Chặn báo xong khi còn việc con – chỉnh được ở cấu hình', tep: 'app.js', ham: 'chanViecConMo', phai: [/cauHinhQT/] },
  { ban: 280, noi: 'Màn bị lỗi khi vẽ không làm treo app: vẫn vẽ menu + thanh dưới, báo lỗi + Tải lại, ghi nhật ký lỗi', tep: 'app.js', ham: 've', phai: [/try\{ veGocApp\(\); \}catch\(e\)/, /veLoiTrang\(e\)/] },
  { ban: 283, noi: 'Lỗi app gửi về máy chủ (POST /api/loi), Quản trị hệ thống xem lỗi mọi máy', tep: 'app.js', phai: [/apiDB\('\/api\/loi'/, /function moLoiMayChuApp/] },
  { ban: 294, noi: 'Người lập chọn lãnh đạo trình ký (TGĐ / Phó TGĐ, GĐ / Phó GĐ) – đề xuất + đề nghị thanh toán, danh sách + bật tắt ở cấu hình', tep: 'thanhtoan.js', phai: [/function dsKyChon\(dv\)/, /const kyHopLe = \(k,d\)/, /function loiKyChon\(k,v,vc,u\)/, /const kc=kyHopLe\('tt',d\); them\('gd',kc\|\|O\(dv\)\.head\)/] },
  { ban: 294, noi: 'Đề xuất: bước Giám đốc = người lập chọn; máy chủ kiểm loiKyChon; quản trị đặt danh sách ở Loại đề xuất', tep: 'dexuat.js', phai: [/if\(vai==='gd'\)\{ const kc=typeof kyHopLe==='function'\?kyHopLe\('dx',d\)/, /\(k==='dx'\|\|k==='dntt'\)&&typeof loiKyChon==='function'/, /function theKyChonDV\(qt\)/] },
  { ban: 292, noi: 'Luồng văn bản → Đề xuất: Công ty (PT) lưu được luồng đề xuất riêng (không xoá n.dx khi so===PT)', tep: 'luongvb.js', phai: [/if\(so==='PT'\|\|so==='_mau'\)\{ delete n\.ttrKy; \} if\(so==='_mau'\) delete n\.dx;/] },
  { ban: 292, noi: 'Bảng mọi loại đề xuất của đơn vị + Đổi một cấp duyệt cho mọi loại', tep: 'luongvb.js', phai: [/function bangDXLVB\(so,n,sua\)/, /function doiHetDXLVB\(tu,thanh\)/, /return bangDXLVB\(so,n,sua\)\+/] },
  { ban: 291, noi: 'Tin sau dòng thu hồi / thẻ chỉ đạo của cùng người không bị gộp – vẫn hiện ảnh đại diện + tên', tep: 'chat.js', phai: [/const lienTiep=truoc&&truoc\.u===m\.u&&!m\.chidao&&!truoc\.he&&!truoc\.chidao&&/] },
  { ban: 297, noi: 'Bước người lập xác nhận đã gửi hồ sơ gốc cho phòng kế toán, ngay TRƯỚC kế toán – bật / tắt theo đơn vị (o.guiGocTT, mặc định bật), không đặt hạn cho kế toán', tep: 'thanhtoan.js', phai: [/r\.splice\(iKT,0,\{vai:'goc',u:d\.nguoiTao,ky:null\}\)/, /const canGuiGoc = dv => \{ const o=O\(dv\); return !!o&&o\.guiGocTT!==false; \}/, /function guiGocTT\(id\)/, /goc:\['📦','Chưa nhận hồ sơ gốc',1\]/] },
  { ban: 296, noi: 'Thống kê đọc hoá đơn PDF theo MST người bán (chỉ tên ô sai, không lưu nội dung) – ghi khi xác nhận, quản trị xem ở ⚙️ Luồng duyệt ĐNTT', tep: 'thanhtoan.js', phai: [/if\(h\.nguon==='pdf'\) ghiTKHD\(h\)/, /function ghiTKHD\(h\)/, /function moTKHD\(\)/, /onclick="moTKHD\(\)"/] },
  { ban: 295, noi: 'Hoá đơn PDF: app đọc thử, điền sẵn, người lập phải kiểm + xác nhận (tích đã đối chiếu theo cấu hình); XML tự đối chiếu; PDF scan nhập tay', tep: 'thanhtoan.js', phai: [/function docHoaDonPDF\(txt\)/, /function moXacNhanHD\(d,i,sau\)/, /PDF – app chỉ đọc thử/, /const cfgHD = \(\) => Object\.assign\(\{tich:true, tuDien:true\}/] },
  { ban: 295, noi: 'Còn hoá đơn chưa xác nhận thì không trình ký được (lập mới + trình lại); dòng hoá đơn ghi nguồn XML / PDF – ai kiểm / Nhập tay, ô đã sửa có ✏️', tep: 'thanhtoan.js', phai: [/if\(trinh&&chuaXNHD\(LT\)>=0\)/, /if\(chuaXNHD\(d\)>=0\)\{ toast\('Còn hoá đơn chưa kiểm/, /function nhanNguonHD\(h\)/, /chưa có XML gốc/] },
  { ban: 290, noi: 'Thông báo hệ thống dùng chung 1 tag – cái mới thay cái cũ, khung thông báo Windows không xếp chồng thành số ảo', tep: 'sw.js', phai: [/const tag = 'vps'/], cam: [/JSON\.stringify\(d\.di\)\.slice/] },
  { ban: 301, noi: 'Nút trong Thông báo luôn ghi ✓ Đọc hết cho mọi tài khoản', tep: 'thongbao.js', phai: [/✓ Đọc hết<\/button>/], cam: [/🧹 Xoá số đỏ<\/button>/] },
  { ban: 301, noi: 'Trang Đề nghị, Đề xuất gọn trên điện thoại / iPad dọc: 1 hàng Tìm · Lọc · Tạo, dòng đỏ khi bị trả lại', tep: 'dexuat.js', ham: 'trangDeXuat', phai: [/dx-trang/, /dx-an-dt/, /dx-chi-dt/, /dx-bitra/] },
  { ban: 301, noi: 'CSS ẩn phần thừa của trang Đề xuất ở màn ≤ 900px', tep: 'style.css', phai: [/\.dx-an-dt\{display:none!important\}/] },
  { ban: 302, noi: 'PTB có AI: chỉ gọi khi máy chủ bật; câu quen PTB tự trả lời, không gọi AI', tep: 'trolyai.js', phai: [/AI_PTB\.bat&&!quenPTB\(q\)\) return hoiAIPTB\(q\)/, /\$\{nguonTL\(x\)\}/] },
  { ban: 302, noi: 'PTB chỉ gửi câu hỏi lên máy chủ – không gửi danh sách việc / văn bản / tin chat', tep: 'ptb_ai.js', ham: 'hoiAIPTB', phai: [/apiDB\('\/api\/ai\/hoi',\{json:\{cau:q\}/], cam: [/json:\{[^}]*S\./] },
  { ban: 302, noi: 'Câu trả lời tra cứu quy định luôn kèm nguồn + nhắc kiểm tra văn bản gốc', tep: 'ptb_ai.js', ham: 'nguonTL', phai: [/linkAnToan\(n\.url\)/, /AI tóm tắt, có thể sai/] },
  { ban: 302, noi: 'Quản trị chỉnh được AI: bật tắt, số câu, trần chi, từ cấm, trang được tra, từng người', tep: 'ptb_ai.js', phai: [/moiNguoi/, /tranThang/, /tuCam/, /nguonLuat/, /function tatNguoiAI\(/] },
  { ban: 302, noi: 'Máy chủ chặn nội dung trước khi gọi AI, AI mặc định TẮT, 50 câu / ngày, trần 20 USD', tep: '../TrienKhai_Server/maychu/ai_ptb.js', phai: [/bat: false, moiNguoi: 50, tranThang: 20/, /const cam = locTai\(cau, c\)/, /const TU_CHOI = \{/, /allowed_domains: nguon/] },
  { ban: 303, noi: 'AI của PTB có 3 mức Tắt / Chỉ bật cho tôi / Mọi người; bật cho mọi người phải hỏi lại', tep: 'ptb_ai.js', ham: 'datCheDoAI', phai: [/khacToiAI\(\)/, /hoi\(`Bật AI cho mọi người/] },
  { ban: 304, noi: 'Dải luồng tờ trình: bước tự thêm hiện đúng việc đã chọn (Ký nháy, Góp ý…), không hiện mã nội bộ', tep: 'totrinh.js', phai: [/const nhanNganTTr = b =>.*b\.vai==='th'\?\(KIEU_VB\[b\.kieu\]/, /vai:nhanNganTTr\(b\)/], cam: [/VAI_NGAN_TTR\[b\.vai\]\|\|b\.vai/] },
  { ban: 305, noi: 'Tim đỏ, like vàng vẽ riêng (mẫu B), nút tròn ở góc dưới tin', tep: 'chat.js', phai: [/class="cx-h cx-tim"/, /class="cx-h cx-like"/, /\$\{nutCxCT\(m\)\}/], cam: [/CX_CT = \{tim:'❤️'/] },
  { ban: 305, noi: 'Tra luật của PTB không khai user_location (API Claude không nhận VN, báo lỗi 400)', tep: '../TrienKhai_Server/maychu/ai_ptb.js', phai: [/allowed_domains: nguon/], cam: [/user_location: \{/] },
  { ban: 306, noi: 'Khung PTB chỉ 1 phần giới thiệu; nhắc không nhập thông tin mật luôn hiện trên ô nhập khi AI bật', tep: 'trolyai.js', phai: [/id="tl-mat">\$\{nhacMatPTB\(\)\}/, /anh\/chị cần tra gì\?/], cam: [/ptb-anh lon/] },
  { ban: 306, noi: 'Không hiện số câu AI kiểu 50/50; còn 5 câu trở xuống mới báo bằng chữ', tep: 'ptb_ai.js', phai: [/AI_PTB\.con>5 \? ''/, /Hôm nay còn hỏi AI được/], cam: [/<\/b>\/\$\{AI_PTB\.moiNguoi\}/] },
  { ban: 307, noi: 'Rời tài khoản (đăng xuất, hết phiên) ⇒ đóng PTB và xoá hội thoại', tep: 'dangnhap.js', ham: 'khungDN', phai: [/anPTB\(\)/] },
  { ban: 307, noi: 'PTB theo đúng người đăng nhập: mỗi lần vẽ trang kiểm lại, chưa đăng nhập thì không có nút', tep: 'app.js', ham: 'veGocApp', phai: [/dongBoPTB\(\)/] },
  { ban: 307, noi: 'Đổi người dùng ⇒ xoá hội thoại PTB', tep: 'trolyai.js', ham: 'dongBoPTB', phai: [/!sanSangPTB\(\)/, /xoaHoiThoaiTL\(S\.me\)/] },
  { ban: 308, noi: 'PTB tra thuế quan nước ngoài: chỉ nhận trang .gov và trungtamwto.vn, danh sách chỉnh ở quản trị', tep: '../TrienKhai_Server/maychu/ai_ptb.js', phai: [/const NGOAI_OK = /, /!NGOAI_OK\.test\(x\)/, /'traNgoai'\]/, /Trả lời bằng tiếng Việt/] },
  { ban: 308, noi: 'Trả lời thuế nước ngoài luôn kèm câu gốc và nhắc đối chiếu mức thuế chưa thấy trong câu gốc', tep: 'ptb_ai.js', ham: 'nguonTL', phai: [/Câu gốc:/, /mucChuaDoi/] },
  { ban: 308, noi: 'PTB không đọc mức thuế từ biểu thuế hts.usitc.gov (từng nhầm cột) và không nêu thuế cơ bản theo mã HS', tep: '../TrienKhai_Server/maychu/ai_ptb.js', phai: [/x !== 'hts\.usitc\.gov'/, /KHÔNG nêu thuế suất cơ bản/, /HOI_HS\.test\(cau\)/] },
  { ban: 308, noi: 'PTB tra quy định ưu tiên các ngành của Tổng công ty: đá, gỗ, viên nén, bất động sản, Toyota', tep: '../TrienKhai_Server/maychu/ai_ptb.js', phai: [/const NGANH = '[^']*đá[^']*gỗ[^']*viên nén[^']*bất động sản[^']*Toyota/, /Các ngành của Công ty: \$\{NGANH\}/] },
];

let loi = 0;
for (const l of LUAT) {
  let s = doc(l.tep); const ten = `[bản ${l.ban}] ${l.noi}`;
  if (s == null) { console.log('⚠ bỏ qua (không có tệp ' + l.tep + '): ' + ten); continue; }
  if (l.ham) { const h = ham(s, l.ham); if (!h) { console.log('✗ ' + ten + ' – không thấy hàm ' + l.ham); loi++; continue; } s = h; }
  const thieu = (l.phai || []).filter(r => !r.test(s)), co = (l.cam || []).filter(r => r.test(s));
  if (thieu.length || co.length) { loi++; console.log('✗ ' + ten + ` (${l.tep}${l.ham ? ' › ' + l.ham : ''})` + (thieu.length ? ' – thiếu ' + thieu.join(', ') : '') + (co.length ? ' – không được có ' + co.join(', ') : '')); }
}
console.log(loi ? `SAI ${loi}/${LUAT.length} luật đã chốt – sửa trước khi phát hành.` : `OK – ${LUAT.length} luật đã chốt vẫn giữ.`);
process.exit(loi ? 1 : 0);
