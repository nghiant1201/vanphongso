/* Lưu sẵn giao diện để mở nhanh, mở được khi mạng chập chờn. */
const BAN = 'vps-banmau-101';
const TEP = ['./','index.html','style.css','data.js','app.js','kpi.js','chat.js','congvan.js','thongbao.js','kyso.js','kho.js','taikhoan.js','hieuluc.js','bangtin.js','lich.js','thuky.js','nghi.js','dexuat.js','maudenghi.js','thanhtoan.js','totrinh.js','capnhat.js','capnhat.json','dangnhap.js','trolyai.js','anhdaidien.js','thungrac.js','dongbo.js','manifest.json','icon-192.png','icon-512.png','icon-180.png','logo-phutai.png','logo-phutai-toi.png','xem.html'];
self.addEventListener('install', e => { e.waitUntil(caches.open(BAN).then(c => c.addAll(TEP))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== BAN).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => { if(new URL(e.request.url).pathname.includes('/api/')) return;   /* bản 89: dữ liệu máy chủ không cất vào bộ nhớ đệm */
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r => { const c = r.clone(); caches.open(BAN).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request))); });

self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({type:'window'}).then(ws => ws.length ? ws[0].focus() : clients.openWindow('./'))); });
