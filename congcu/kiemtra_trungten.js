/* Văn phòng số – kiểm tra TÊN TRÙNG giữa các luồng (chạy trước mỗi lần phát hành):
     node congcu/kiemtra_trungten.js
   Các tệp *.js nạp chung một phạm vi toàn cục: hai tệp cùng khai báo `function abc` thì tệp nạp SAU ghi đè tệp TRƯỚC,
   không báo lỗi gì (bản 37 thanhtoan.js ghi đè chonTep của chat ⇒ chat không gửi được tệp tới bản 52).
   Thoát mã 1 nếu có tên trùng. data.js bọc trong (function(){…})() nên bỏ qua. */
const fs = require('fs'), path = require('path');
const goc = path.join(__dirname, '..');
const thuTu = [...fs.readFileSync(path.join(goc, 'index.html'), 'utf8').matchAll(/<script src="([^"]+\.js)"/g)].map(m => m[1]).filter(f => f !== 'data.js');
const ten = {};
for (const f of thuTu) {
  const s = fs.readFileSync(path.join(goc, f), 'utf8'), re = /^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)|^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/gm;
  let x; while ((x = re.exec(s))) { const n = x[1] || x[2]; (ten[n] = ten[n] || []).push(f + ':' + s.slice(0, x.index).split('\n').length); }
}
const trung = Object.entries(ten).filter(([, a]) => a.length > 1);
if (!trung.length) { console.log(`OK – ${thuTu.length} tệp, ${Object.keys(ten).length} tên, không trùng.`); process.exit(0); }
console.log('❌ TÊN TRÙNG GIỮA CÁC LUỒNG (tệp nạp sau sẽ ghi đè):');
trung.forEach(([n, a]) => console.log('  ' + n + ': ' + a.join('  ')));
process.exit(1);
