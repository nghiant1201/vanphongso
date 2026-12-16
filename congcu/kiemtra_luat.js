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
  { ban: 264, noi: 'App đang mở thì không lấy số máy chủ gửi kèm push', tep: 'sw.js', phai: [/demTB/] },
  { ban: 265, noi: 'Trao đổi trong văn bản: chỉ thêm, không sửa / xoá', tep: 'maychu', phai: [/Không sửa \/ xoá được trao đổi đã gửi/] },
  { ban: 262, noi: 'Bước ký nháy (kn) giữ người soạn trong luồng', tep: 'luongvb.js', phai: [/kieu\s*===\s*'kn'/] },
  { ban: 238, noi: 'Chặn báo xong khi còn việc con – chỉnh được ở cấu hình', tep: 'app.js', ham: 'chanViecConMo', phai: [/cauHinhQT/] },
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
