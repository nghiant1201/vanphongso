/* Lưu sẵn giao diện để mở nhanh, mở được khi mạng chập chờn. */
const BAN = 'vps-banmau-307';
const TEP = ['./','index.html','style.css','data.js','app.js','kpi.js','chat.js','congvan.js','thongbao.js','kyso.js','kho.js','taikhoan.js','hieuluc.js','bangtin.js','lich.js','thuky.js','nghi.js','dexuat.js','maudenghi.js','taitep.js','thanhtoan.js','totrinh.js','luongvb.js','capnhat.js','capnhat.json','dangnhap.js','trolyai.js','ptb.js','ptb_ai.js','ptb.svg','anhdaidien.js','huongdan.js','huongdan.json','thungrac.js','dongbo.js','manifest.json','icon-192.png','icon-512.png','icon-180.png','icon-maskable-512.png','logo-phutai.png','logo-phutai-toi.png','xem.html'];
self.addEventListener('install', e => { e.waitUntil(caches.open(BAN).then(c => c.addAll(TEP))); self.skipWaiting(); });
/* bản 271 (anh 16/12/2026 số trên biểu tượng "lúc mất lúc hiện"): cửa sổ app cũ đang chạy NGẦM (ẩn) không tự lên bản ⇒ bản mới vừa nhận thì
   tải lại các cửa sổ đang ẩn (không ai đang dùng); cửa sổ đang hiện để app tự tải lại khi an toàn. iPhone / iPad bỏ qua (tải lại lúc ẩn gây màn trắng). */
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== BAN).map(k => caches.delete(k))))
  .then(() => self.clients.claim()).then(() => /iP(hone|ad|od)|Macintosh/.test((self.navigator && self.navigator.userAgent) || '') ? null
    : clients.matchAll({type: 'window'}).then(ws => Promise.all(ws.filter(w => w.visibilityState === 'hidden' && w.navigate).map(w => w.navigate(w.url).catch(() => {}))))).catch(() => {})); });
self.addEventListener('fetch', e => { if(new URL(e.request.url).pathname.includes('/api/')) return;   /* bản 89: dữ liệu máy chủ không cất vào bộ nhớ đệm */
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r => { const c = r.clone(); caches.open(BAN).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request))); });

/* bản 104: THÔNG BÁO ĐẨY từ máy chủ (Web Push) – hiện ra màn hình khoá kể cả khi đã tắt app; số đỏ trên biểu tượng app */
self.addEventListener('push', e => { let d = {}; try{ d = e.data ? e.data.json() : {}; }catch(x){ d = {noi: e.data ? e.data.text() : ''}; }
  /* bản 290 (anh 16/12/2026 "số thông báo ảo chưa giải quyết" – Win+N Xoá tất cả thì số mất): mỗi thông báo 1 tag riêng ⇒ xếp chồng trong khung thông báo
     Windows, Windows tự đếm thành số trên biểu tượng (app không đóng được hết). Nay MỌI thông báo dùng chung tag 'vps': cái mới THAY cái cũ, luôn chỉ còn 1. */
  const tag = 'vps', soCD = typeof d.so === 'number' ? d.so : 0;
  /* bản 264 (anh 15/12/2026: "sao lâu lâu hiện 3 thông báo … trong khi ko có"): app còn đang mở trên màn hình (dù cửa sổ không được chọn) thì
     app tự đánh dấu đã đọc tin đang xem – số máy chủ gửi kèm có thể đã cũ ⇒ KHÔNG đặt số theo máy chủ, nhờ app tự đếm lại theo quả chuông. */
  e.waitUntil(clients.matchAll({type:'window', includeUncontrolled:true}).then(ws => { const mo = ws.filter(w => w.visibilityState === 'visible');
    mo.forEach(w => { try{ w.postMessage({demTB: 1}); }catch(x){} });
    return Promise.all([
      self.registration.showNotification(d.tieu || 'Văn phòng số', {body: (d.noi || 'Bạn có thông báo mới') + (soCD > 1 ? `\n(${soCD} thông báo chưa đọc – mở app để xem)` : ''), icon: 'icon-192.png', badge: 'icon-192.png', tag, renotify: true, data: {di: d.di || null}}),
      (!mo.length && d.so != null && self.navigator && self.navigator.setAppBadge) ? self.navigator.setAppBadge(d.so).catch(() => {}) : null ])
      /* bản 269: thông báo cũ đã đọc ở máy khác còn nằm trong trung tâm thông báo cũng làm hiện số ⇒ chỉ giữ đúng d.so thông báo mới nhất */
      .then(() => (!mo.length && typeof d.so === 'number' && d.so >= 0 && self.registration.getNotifications) ? self.registration.getNotifications().then(ds =>
        ds.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)).slice(1).forEach(x => { try{ x.close(); }catch(y){} })) : null).catch(() => {}); })); });
/* bấm thông báo ⇒ mở app đúng mục (công văn, đề xuất, tin chat…) */
self.addEventListener('notificationclick', e => { e.notification.close(); const di = e.notification.data && e.notification.data.di;
  e.waitUntil(clients.matchAll({type:'window', includeUncontrolled:true}).then(ws => {
    if(ws.length){ const w = ws.find(x => x.focused) || ws[0]; return Promise.resolve(w.focus ? w.focus() : null).catch(() => {}).then(() => { if(di) w.postMessage({mo: di}); }); }   /* Firefox / Safari có lúc không cho focus ⇒ vẫn chuyển tới mục */
    return clients.openWindow('./' + (di ? '?mo=' + encodeURIComponent(JSON.stringify(di)) : '')); })); });
